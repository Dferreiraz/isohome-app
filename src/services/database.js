import * as SQLite from 'expo-sqlite'

let dbInstance = null

async function getDb() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('isohome.db')
  }
  return dbInstance
}

export async function initDatabase() {
  const db = await getDb()

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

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
}

export async function getCycleState() {
  const db = await getDb()
  const row = await db.getFirstAsync(
    'SELECT current_week, last_workout FROM app_state WHERE id = 1'
  )
  return row || { current_week: 1, last_workout: null }
}

export async function updateCurrentWeek(week) {
  const db = await getDb()
  await db.runAsync(
    'UPDATE app_state SET current_week = ? WHERE id = 1',
    [week]
  )
}

export async function saveWorkoutSession({
  workoutType,
  weekNumber,
  completedSetsMap,
}) {
  const db = await getDb()
  const entries = Object.entries(completedSetsMap)
  const totalSets = entries.reduce((acc, [, list]) => acc + list.length, 0)
  const completedAt = new Date().toISOString()

  const result = await db.runAsync(
    'INSERT INTO workout_sessions (workout_type, week_number, total_sets, completed_at) VALUES (?, ?, ?, ?)',
    [workoutType, weekNumber, totalSets, completedAt]
  )

  const sessionId = result.lastInsertRowId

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

  return sessionId
}

export async function getWorkoutHistory(limit = 30) {
  const db = await getDb()
  return db.getAllAsync(
    'SELECT id, workout_type, week_number, total_sets, completed_at FROM workout_sessions ORDER BY id DESC LIMIT ?',
    [limit]
  )
}