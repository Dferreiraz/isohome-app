import { toNullableInteger } from '../../utils/metrics'
import { generateUuid } from '../../utils/uuid'
import { getDb } from './connection'

function mapExercise(row) {
  if (!row) return null

  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group,
    equipment: row.equipment,
    defaultSets: row.default_sets,
    defaultRepsOrTime: row.default_reps_or_time,
    isIsometric: row.is_isometric === 1,
    isArchived: row.is_archived === 1,
    notes: row.notes,
    updatedAt: row.updated_at,
    syncedAt: row.synced_at,
  }
}

function normalizeExerciseInput(input = {}) {
  return {
    name: String(input.name ?? '').trim(),
    muscleGroup: input.muscleGroup ? String(input.muscleGroup).trim() : null,
    equipment: input.equipment ? String(input.equipment).trim() : null,
    defaultSets: toNullableInteger(input.defaultSets),
    defaultRepsOrTime: input.defaultRepsOrTime
      ? String(input.defaultRepsOrTime).trim()
      : null,
    isIsometric: input.isIsometric ? 1 : 0,
    notes: input.notes ? String(input.notes).trim() : null,
  }
}

export async function listActiveExercises() {
  try {
    const db = await getDb()
    const rows = await db.getAllAsync(
      'SELECT * FROM exercises WHERE is_archived = 0 ORDER BY name COLLATE NOCASE ASC'
    )
    return rows.map(mapExercise)
  } catch (error) {
    console.error('Falha ao listar exercícios', error)
    throw error
  }
}

export async function getExerciseById(id) {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync('SELECT * FROM exercises WHERE id = ?', [
      id,
    ])
    return mapExercise(row)
  } catch (error) {
    console.error('Falha ao buscar exercício', error)
    throw error
  }
}

export async function createExercise(input = {}) {
  try {
    const db = await getDb()
    const id = input.id || generateUuid()
    const data = normalizeExerciseInput(input)
    const updatedAt = new Date().toISOString()

    await db.runAsync(
      `INSERT INTO exercises
        (id, name, muscle_group, equipment, default_sets, default_reps_or_time, is_isometric, is_archived, notes, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)`,
      [
        id,
        data.name,
        data.muscleGroup,
        data.equipment,
        data.defaultSets,
        data.defaultRepsOrTime,
        data.isIsometric,
        data.notes,
        updatedAt,
      ]
    )

    return getExerciseById(id)
  } catch (error) {
    console.error('Falha ao criar exercício', error)
    throw error
  }
}

export async function updateExercise(id, input = {}) {
  try {
    const db = await getDb()
    const updates = []
    const values = []

    if ('name' in input) {
      updates.push('name = ?')
      values.push(String(input.name ?? '').trim())
    }
    if ('muscleGroup' in input) {
      updates.push('muscle_group = ?')
      values.push(input.muscleGroup ? String(input.muscleGroup).trim() : null)
    }
    if ('equipment' in input) {
      updates.push('equipment = ?')
      values.push(input.equipment ? String(input.equipment).trim() : null)
    }
    if ('defaultSets' in input) {
      updates.push('default_sets = ?')
      values.push(toNullableInteger(input.defaultSets))
    }
    if ('defaultRepsOrTime' in input) {
      updates.push('default_reps_or_time = ?')
      values.push(
        input.defaultRepsOrTime ? String(input.defaultRepsOrTime).trim() : null
      )
    }
    if ('isIsometric' in input) {
      updates.push('is_isometric = ?')
      values.push(input.isIsometric ? 1 : 0)
    }
    if ('notes' in input) {
      updates.push('notes = ?')
      values.push(input.notes ? String(input.notes).trim() : null)
    }

    if (updates.length === 0) {
      return getExerciseById(id)
    }

    updates.push('updated_at = ?')
    values.push(new Date().toISOString())
    values.push(id)

    await db.runAsync(
      `UPDATE exercises SET ${updates.join(', ')} WHERE id = ?`,
      values
    )

    return getExerciseById(id)
  } catch (error) {
    console.error('Falha ao atualizar exercício', error)
    throw error
  }
}

export async function archiveExercise(id) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE exercises SET is_archived = 1, updated_at = ? WHERE id = ?',
      [new Date().toISOString(), id]
    )
    return getExerciseById(id)
  } catch (error) {
    console.error('Falha ao arquivar exercício', error)
    throw error
  }
}

export async function listAlternatives(exerciseId) {
  try {
    const db = await getDb()
    const rows = await db.getAllAsync(
      `SELECT e.*
       FROM exercise_alternatives ea
       JOIN exercises e ON e.id = ea.alternative_id
       WHERE ea.exercise_id = ? AND e.is_archived = 0
       ORDER BY e.name COLLATE NOCASE ASC`,
      [exerciseId]
    )
    return rows.map(mapExercise)
  } catch (error) {
    console.error('Falha ao listar alternativas', error)
    throw error
  }
}

export async function listAllAlternatives() {
  try {
    const db = await getDb()
    const rows = await db.getAllAsync(
      'SELECT exercise_id, alternative_id FROM exercise_alternatives'
    )
    return rows.map((row) => ({
      exerciseId: row.exercise_id,
      alternativeId: row.alternative_id,
    }))
  } catch (error) {
    console.error('Falha ao listar vínculos de alternativas', error)
    throw error
  }
}

export async function setAlternatives(exerciseId, alternativeIds = []) {
  try {
    const db = await getDb()
    const uniqueIds = [...new Set(alternativeIds)].filter(
      (id) => id && id !== exerciseId
    )

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'DELETE FROM exercise_alternatives WHERE exercise_id = ?',
        [exerciseId]
      )

      for (const alternativeId of uniqueIds) {
        await db.runAsync(
          'INSERT OR IGNORE INTO exercise_alternatives (exercise_id, alternative_id) VALUES (?, ?)',
          [exerciseId, alternativeId]
        )
      }
    })

    return listAlternatives(exerciseId)
  } catch (error) {
    console.error('Falha ao salvar alternativas', error)
    throw error
  }
}

export async function getLastExerciseLog(exerciseId) {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync(
      `SELECT sl.weight_kg, sl.reps, sl.duration_seconds, ws.completed_at
       FROM set_logs sl
       JOIN workout_sessions ws ON ws.id = sl.session_id
       WHERE sl.exercise_id = ?
       ORDER BY ws.completed_at DESC, sl.id DESC
       LIMIT 1`,
      [exerciseId]
    )

    if (!row) return null

    return {
      weightKg: row.weight_kg,
      reps: row.reps,
      durationSeconds: row.duration_seconds,
      completedAt: row.completed_at,
    }
  } catch (error) {
    console.error('Falha ao buscar o último registro do exercício', error)
    throw error
  }
}

export async function getExerciseHistory(exerciseId, limit = 30) {
  try {
    const db = await getDb()
    const rows = await db.getAllAsync(
      `SELECT sl.id, sl.session_id, sl.exercise_id, sl.set_number, sl.weight_kg, sl.reps, sl.duration_seconds, ws.completed_at
       FROM set_logs sl
       JOIN workout_sessions ws ON ws.id = sl.session_id
       WHERE sl.exercise_id = ?
       ORDER BY ws.completed_at DESC, sl.id DESC
       LIMIT ?`,
      [exerciseId, limit]
    )

    return rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      exerciseId: row.exercise_id,
      setNumber: row.set_number,
      weightKg: row.weight_kg,
      reps: row.reps,
      durationSeconds: row.duration_seconds,
      completedAt: row.completed_at,
    }))
  } catch (error) {
    console.error('Falha ao carregar o histórico do exercício', error)
    throw error
  }
}

export async function markExerciseSynced(id) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE exercises SET synced_at = ? WHERE id = ?', [
      new Date().toISOString(),
      id,
    ])
  } catch (error) {
    console.error('Falha ao marcar exercício como sincronizado', error)
    throw error
  }
}
