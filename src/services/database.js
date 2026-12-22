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

async function ensureColumn(db, table, column, definition) {
  const columns = await db.getAllAsync(`PRAGMA table_info(${table})`)

  if (!columns.some((item) => item.name === column)) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}

function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') return null

  const parsed = Number(String(value).replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function toNullableInteger(value) {
  const parsed = toNullableNumber(value)
  return parsed === null ? null : Math.round(parsed)
}

async function migrateDatabase(db) {
  await ensureColumn(db, 'workout_sessions', 'remote_id', 'INTEGER')
  await ensureColumn(db, 'workout_sessions', 'synced_at', 'TEXT')
  await ensureColumn(db, 'workout_sessions', 'client_id', 'TEXT')
  await ensureColumn(db, 'workout_sessions', 'duration_seconds', 'INTEGER')

  await ensureColumn(db, 'set_logs', 'weight_kg', 'REAL')
  await ensureColumn(db, 'set_logs', 'reps', 'INTEGER')
  await ensureColumn(db, 'set_logs', 'duration_seconds', 'INTEGER')

  await ensureColumn(
    db,
    'app_state',
    'sound_enabled',
    'INTEGER NOT NULL DEFAULT 1'
  )
  await ensureColumn(
    db,
    'app_state',
    'default_rest_seconds',
    'INTEGER NOT NULL DEFAULT 60'
  )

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
      last_workout TEXT,
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      default_rest_seconds INTEGER NOT NULL DEFAULT 60
    );

    INSERT OR IGNORE INTO app_state (id, current_week, last_workout)
    VALUES (1, 1, NULL);

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_type TEXT NOT NULL,
      week_number INTEGER NOT NULL,
      total_sets INTEGER NOT NULL,
      completed_at TEXT NOT NULL,
      duration_seconds INTEGER,
      client_id TEXT,
      remote_id INTEGER,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS set_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      exercise_id TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      weight_kg REAL,
      reps INTEGER,
      duration_seconds INTEGER,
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

export async function getAppSettings() {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync(
      'SELECT sound_enabled, default_rest_seconds FROM app_state WHERE id = 1'
    )

    return {
      soundEnabled: row ? row.sound_enabled !== 0 : true,
      defaultRestSeconds: row?.default_rest_seconds ?? 60,
    }
  } catch (error) {
    console.error('Falha ao ler as preferências do app', error)
    throw error
  }
}

export async function setSoundEnabled(enabled) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE app_state SET sound_enabled = ? WHERE id = 1', [
      enabled ? 1 : 0,
    ])
  } catch (error) {
    console.error('Falha ao salvar a preferência de som', error)
    throw error
  }
}

export async function setDefaultRestSeconds(seconds) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE app_state SET default_rest_seconds = ? WHERE id = 1',
      [seconds]
    )
  } catch (error) {
    console.error('Falha ao salvar o descanso padrão', error)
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
  setDetailsMap = {},
  durationSeconds = null,
}) {
  try {
    const db = await getDb()
    const entries = Object.entries(completedSetsMap)
    const totalSets = entries.reduce((acc, [, list]) => acc + list.length, 0)
    const completedAt = new Date().toISOString()
    const clientId = generateUuid()
    const sessionDuration = toNullableInteger(durationSeconds)
    let sessionId = null

    await db.withTransactionAsync(async () => {
      const result = await db.runAsync(
        'INSERT INTO workout_sessions (client_id, workout_type, week_number, total_sets, completed_at, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
        [
          clientId,
          workoutType,
          weekNumber,
          totalSets,
          completedAt,
          sessionDuration,
        ]
      )

      sessionId = result.lastInsertRowId

      for (const [exerciseId, setNumbers] of entries) {
        for (const setNumber of setNumbers) {
          const detail = setDetailsMap[exerciseId]?.[setNumber] || {}

          await db.runAsync(
            'INSERT INTO set_logs (session_id, exercise_id, set_number, weight_kg, reps, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
            [
              sessionId,
              exerciseId,
              setNumber,
              toNullableNumber(detail.weightKg),
              toNullableInteger(detail.reps),
              toNullableInteger(detail.durationSeconds),
            ]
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
      'SELECT id, workout_type, week_number, total_sets, completed_at, duration_seconds FROM workout_sessions ORDER BY id DESC LIMIT ?',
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
      'SELECT id, workout_type, week_number, client_id, completed_at, duration_seconds FROM workout_sessions WHERE remote_id IS NULL ORDER BY id ASC'
    )

    const pending = []

    for (const session of sessions) {
      const setRows = await db.getAllAsync(
        'SELECT exercise_id, set_number, weight_kg, reps, duration_seconds FROM set_logs WHERE session_id = ? ORDER BY exercise_id, set_number',
        [session.id]
      )

      const completedSetsMap = {}
      const setDetails = []

      for (const row of setRows) {
        if (!completedSetsMap[row.exercise_id]) {
          completedSetsMap[row.exercise_id] = []
        }
        completedSetsMap[row.exercise_id].push(row.set_number)

        if (
          row.weight_kg !== null ||
          row.reps !== null ||
          row.duration_seconds !== null
        ) {
          setDetails.push({
            exerciseId: row.exercise_id,
            setNumber: row.set_number,
            weightKg: row.weight_kg,
            reps: row.reps,
            durationSeconds: row.duration_seconds,
          })
        }
      }

      pending.push({
        id: session.id,
        workoutType: session.workout_type,
        weekNumber: session.week_number,
        client_id: session.client_id,
        completed_at: session.completed_at,
        durationSeconds: session.duration_seconds,
        completedSetsMap,
        setDetails,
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