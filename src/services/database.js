import * as SQLite from 'expo-sqlite'

let dbPromise = null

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
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS set_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      exercise_id TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES workout_sessions (id) ON DELETE CASCADE
    );
  `)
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
    let sessionId = null

    await db.withTransactionAsync(async () => {
      const result = await db.runAsync(
        'INSERT INTO workout_sessions (workout_type, week_number, total_sets, completed_at) VALUES (?, ?, ?, ?)',
        [workoutType, weekNumber, totalSets, completedAt]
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