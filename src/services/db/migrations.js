import { WORKOUTS } from '../../data/workouts'
import { generateUuid } from '../../utils/uuid'
import { getDb } from './connection'
import { seedDefaultRoutines } from './routinesRepository'

async function ensureColumn(db, table, column, definition) {
  const columns = await db.getAllAsync(`PRAGMA table_info(${table})`)

  if (!columns.some((item) => item.name === column)) {
    await db.execAsync(
      `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`
    )
  }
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
  await ensureColumn(db, 'app_state', 'display_name', 'TEXT')
  await ensureColumn(
    db,
    'app_state',
    'onboarding_completed',
    'INTEGER DEFAULT 0'
  )
  await ensureColumn(db, 'app_state', 'active_routine_id', 'TEXT')

  const missingClientIds = await db.getAllAsync(
    'SELECT id FROM workout_sessions WHERE client_id IS NULL'
  )

  for (const row of missingClientIds) {
    await db.runAsync(
      'UPDATE workout_sessions SET client_id = ? WHERE id = ?',
      [generateUuid(), row.id]
    )
  }
}

async function seedExercises(db) {
  const updatedAt = new Date().toISOString()

  for (const workout of Object.values(WORKOUTS)) {
    for (const exercise of workout.exercises) {
      const isIsometric = exercise.type === 'isometric'
      const defaultRepsOrTime = isIsometric
        ? String(exercise.targetSeconds)
        : exercise.targetLabel

      await db.runAsync(
        `INSERT OR IGNORE INTO exercises
          (id, name, muscle_group, equipment, default_sets, default_reps_or_time, is_isometric, is_archived, notes, updated_at, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)`,
        [
          exercise.id,
          exercise.name,
          null,
          null,
          exercise.sets,
          defaultRepsOrTime,
          isIsometric ? 1 : 0,
          null,
          updatedAt,
        ]
      )
    }
  }
}

export async function initDatabase() {
  try {
    const db = await getDb()

    const existingAppState = await db.getFirstAsync(
      `SELECT name FROM sqlite_master
        WHERE type = 'table' AND name = 'app_state'`
    )
    let isLegacyUpgrade = false

    if (existingAppState) {
      const existingColumns = await db.getAllAsync(
        'PRAGMA table_info(app_state)'
      )
      isLegacyUpgrade =
        existingColumns.length > 0 &&
        !existingColumns.some(
          (column) => column.name === 'onboarding_completed'
        )
    }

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

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      muscle_group TEXT,
      equipment TEXT,
      default_sets INTEGER,
      default_reps_or_time TEXT,
      is_isometric INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      updated_at TEXT,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS exercise_alternatives (
      exercise_id TEXT NOT NULL,
      alternative_id TEXT NOT NULL,
      PRIMARY KEY (exercise_id, alternative_id),
      FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE,
      FOREIGN KEY (alternative_id) REFERENCES exercises (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS routine_exercises (
      routine_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      sets INTEGER,
      reps_or_time TEXT,
      PRIMARY KEY (routine_id, exercise_id),
      FOREIGN KEY (routine_id) REFERENCES routines (id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
    );
  `)
    await migrateDatabase(db)
    await seedExercises(db)

    if (isLegacyUpgrade) {
      const routineCount = await db.getFirstAsync(
        'SELECT COUNT(*) AS total FROM routines'
      )
      if ((routineCount?.total ?? 0) === 0) {
        await seedDefaultRoutines(db)
      }
      await db.runAsync(
        'UPDATE app_state SET onboarding_completed = 1 WHERE id = 1'
      )
    }
  } catch (error) {
    console.error('Falha ao inicializar o banco de dados', error)
    throw error
  }
}
