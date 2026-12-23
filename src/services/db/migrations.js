import { generateUuid } from '../../utils/uuid'
import { getDb } from './connection'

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
