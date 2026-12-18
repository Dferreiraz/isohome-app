import * as SQLite from 'expo-sqlite'

let dbPromise = null

function generateUuid() {
  const cryptoApi = globalThis.crypto

  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0
    const value = char === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

async function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('isohome.db')
  }

  try {
    return await dbPromise
  } catch (error) {
    dbPromise = null
    throw error
  }
}

async function migrateDatabase(db) {
  const columns = await db.getAllAsync('PRAGMA table_info(workout_sessions)')
  const names = columns.map((column) => column.name)

  if (!names.includes('remote_id')) {
    await db.execAsync(
      'ALTER TABLE workout_sessions ADD COLUMN remote_id INTEGER'
    )
  }

  if (!names.includes('synced_at')) {
    await db.execAsync('ALTER TABLE workout_sessions ADD COLUMN synced_at TEXT')
  }

  if (!names.includes('client_id')) {
    await db.execAsync('ALTER TABLE workout_sessions ADD COLUMN client_id TEXT')
  }

  const missingClientIds = await db.getAllAsync(
    'SELECT id FROM workout_sessions WHERE client_id IS NULL'
  )

  for (const row of missingClientIds) {
    await db.runAsync('UPDATE workout_sessions SET client_id = ? WHERE id = ?', [
      generateUuid(),
      row.id,
    ])
  }
}

export async function initDatabase() {
  try {
    const db = await getDb()

    await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS app_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      current_week INTEGER NOT NULL DEFAULT 1,
      last_workout TEXT
    );

    INSERT OR IGNORE INTO app_state (id, current_week, last_workout)
    VALUES (1, 1, NULL);

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_type TEXT NOT NULL,
      week_number INTEGER NOT NULL,
      total_sets INTEGER NOT NULL,
      completed_at TEXT NOT NULL,
      client_id TEXT,
      remote_id INTEGER,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS set_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      exercise_id TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES workout_sessions (id) ON DELETE CASCADE
    );
  `)
    await migrateDatabase(db)
  } catch (error) {
    console.error('Falha ao inicializar o banco de dados', error)
    throw error
  }
}

export async function getCycleState() {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync(
      'SELECT current_week, last_workout FROM app_state WHERE id = 1'
    )
    return row || { current_week: 1, last_workout: null }
  } catch (error) {
    console.error('Falha ao ler o estado do ciclo', error)
    throw error
  }
}

export async function updateCurrentWeek(week) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE app_state SET current_week = ? WHERE id = 1', [
      week,
    ])
  } catch (error) {
    console.error('Falha ao atualizar a semana atual', error)
    throw error
  }
}

export async function saveWorkoutSession({
  workoutType,
  weekNumber,
  completedSetsMap,
}) {
  try {
    const db = await getDb()
    const entries = Object.entries(completedSetsMap)
    const totalSets = entries.reduce((acc, [, list]) => acc + list.length, 0)
    const completedAt = new Date().toISOString()
    const clientId = generateUuid()
    let sessionId = null

    await db.withTransactionAsync(async () => {
      const result = await db.runAsync(
        'INSERT INTO workout_sessions (client_id, workout_type, week_number, total_sets, completed_at) VALUES (?, ?, ?, ?, ?)',
        [clientId, workoutType, weekNumber, totalSets, completedAt]
      )

      sessionId = result.lastInsertRowId

      for (const [exerciseId, setNumbers] of entries) {
        for (const setNumber of setNumbers) {
          await db.runAsync(
            'INSERT INTO set_logs (session_id, exercise_id, set_number) VALUES (?, ?, ?)',
            [sessionId, exerciseId, setNumber]
          )
        }
      }

      await db.runAsync(
        'UPDATE app_state SET last_workout = ?, current_week = ? WHERE id = 1',
        [workoutType, weekNumber]
      )
    })

    return sessionId
  } catch (error) {
    console.error('Falha ao salvar a sessão de treino', error)
    throw error
  }
}

export async function getWorkoutHistory(limit = 30) {
  try {
    const db = await getDb()
    return await db.getAllAsync(
      'SELECT id, workout_type, week_number, total_sets, completed_at FROM workout_sessions ORDER BY id DESC LIMIT ?',
      [limit]
    )
  } catch (error) {
    console.error('Falha ao carregar o histórico de treinos', error)
    throw error
  }
}

export async function getPendingWorkouts() {
  try {
    const db = await getDb()
    const sessions = await db.getAllAsync(
      'SELECT id, workout_type, week_number, client_id, completed_at FROM workout_sessions WHERE remote_id IS NULL ORDER BY id ASC'
    )

    const pending = []

    for (const session of sessions) {
      const setRows = await db.getAllAsync(
        'SELECT exercise_id, set_number FROM set_logs WHERE session_id = ? ORDER BY exercise_id, set_number',
        [session.id]
      )

      const completedSetsMap = {}
      for (const row of setRows) {
        if (!completedSetsMap[row.exercise_id]) {
          completedSetsMap[row.exercise_id] = []
        }
        completedSetsMap[row.exercise_id].push(row.set_number)
      }

      pending.push({
        id: session.id,
        workoutType: session.workout_type,
        weekNumber: session.week_number,
        client_id: session.client_id,
        completed_at: session.completed_at,
        completedSetsMap,
      })
    }

    return pending
  } catch (error) {
    console.error('Falha ao buscar treinos pendentes de sincronização', error)
    throw error
  }
}

export async function markWorkoutSynced(localId, remoteId) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE workout_sessions SET remote_id = ?, synced_at = ? WHERE id = ?',
      [remoteId, new Date().toISOString(), localId]
    )
  } catch (error) {
    console.error('Falha ao marcar treino como sincronizado', error)
    throw error
  }
}

export async function clearWorkoutHistory() {
  try {
    const db = await getDb()
    const remoteIds = []

    await db.withTransactionAsync(async () => {
      const rows = await db.getAllAsync(
        'SELECT remote_id FROM workout_sessions WHERE remote_id IS NOT NULL'
      )

      for (const row of rows) {
        remoteIds.push(row.remote_id)
      }

      await db.runAsync('DELETE FROM set_logs')
      await db.runAsync('DELETE FROM workout_sessions')
      await db.runAsync(
        'UPDATE app_state SET current_week = 1, last_workout = NULL WHERE id = 1'
      )
    })

    return remoteIds
  } catch (error) {
    console.error('Falha ao limpar o histórico de treinos', error)
    throw error
  }
}