import {
  buildDefaultRoutines,
  getRoutineStats,
  normalizeRoutineExercises,
  sortRoutineExercises,
  validateRoutineInput,
} from '../../utils/routine'
import { generateUuid } from '../../utils/uuid'
import { getDb } from './connection'

function trimOrNull(value) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text === '' ? null : text
}

function mapRoutine(row) {
  if (!row) return null

  const routine = {
    id: row.id,
    name: row.name,
    description: row.description,
    sortOrder: row.sort_order,
    isArchived: row.is_archived === 1,
    updatedAt: row.updated_at,
    syncedAt: row.synced_at,
  }

  if (row.exercise_count !== undefined) {
    routine.exerciseCount = Number(row.exercise_count)
  }
  if (row.total_sets !== undefined) {
    routine.totalSets = Number(row.total_sets)
  }

  return routine
}

function mapRoutineExercise(row) {
  return {
    routineId: row.routine_id,
    exerciseId: row.exercise_id,
    sortOrder: row.sort_order,
    sets: row.sets,
    repsOrTime: row.reps_or_time,
    name: row.exercise_name || row.exercise_id,
    muscleGroup: row.muscle_group ?? null,
    equipment: row.equipment ?? null,
    defaultSets: row.default_sets ?? null,
    defaultRepsOrTime: row.default_reps_or_time ?? null,
    isIsometric: row.is_isometric === 1,
    notes: row.notes ?? null,
    isArchived: row.is_archived === 1,
  }
}

async function getRoutineExerciseRows(db, routineId) {
  return db.getAllAsync(
    `SELECT re.routine_id, re.exercise_id, re.sort_order, re.sets, re.reps_or_time,
            e.name AS exercise_name, e.muscle_group, e.equipment,
            e.default_sets, e.default_reps_or_time, e.is_isometric,
            e.is_archived, e.notes
     FROM routine_exercises re
     LEFT JOIN exercises e ON e.id = re.exercise_id
     WHERE re.routine_id = ?
     ORDER BY re.sort_order ASC, re.exercise_id ASC`,
    [routineId]
  )
}

export async function seedDefaultRoutines(db) {
  const defaults = buildDefaultRoutines()
  const updatedAt = new Date().toISOString()

  await db.withTransactionAsync(async () => {
    for (const routine of defaults) {
      await db.runAsync(
        `INSERT INTO routines
          (id, name, description, sort_order, is_archived, updated_at, synced_at)
         VALUES (
           ?, ?, ?,
           (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM routines),
           0, ?, NULL
         )
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           description = excluded.description,
           is_archived = 0,
           updated_at = excluded.updated_at,
           synced_at = NULL`,
        [routine.id, routine.name, routine.description, updatedAt]
      )

      await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', [
        routine.id,
      ])

      for (const exercise of routine.exercises) {
        await db.runAsync(
          `INSERT INTO routine_exercises
            (routine_id, exercise_id, sort_order, sets, reps_or_time)
           VALUES (?, ?, ?, ?, ?)`,
          [
            routine.id,
            exercise.exerciseId,
            exercise.sortOrder,
            exercise.sets,
            exercise.repsOrTime,
          ]
        )
      }
    }
  })
}

export async function listActiveRoutines() {
  try {
    const db = await getDb()
    const rows = await db.getAllAsync(
      `SELECT r.*,
              (SELECT COUNT(*) FROM routine_exercises re
                WHERE re.routine_id = r.id) AS exercise_count,
              (SELECT COALESCE(SUM(COALESCE(re.sets, e.default_sets, 0)), 0)
                 FROM routine_exercises re
                 LEFT JOIN exercises e ON e.id = re.exercise_id
                WHERE re.routine_id = r.id) AS total_sets
       FROM routines r
       WHERE r.is_archived = 0
       ORDER BY r.sort_order ASC, r.name COLLATE NOCASE ASC`
    )
    return rows.map(mapRoutine)
  } catch (error) {
    console.error('Falha ao listar fichas de treino', error)
    throw error
  }
}

export async function getRoutineById(id) {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync('SELECT * FROM routines WHERE id = ?', [
      id,
    ])

    if (!row) return null

    const exerciseRows = await getRoutineExerciseRows(db, id)
    const exercises = sortRoutineExercises(exerciseRows.map(mapRoutineExercise))
    const stats = getRoutineStats({ exercises })

    return {
      ...mapRoutine(row),
      exerciseCount: stats.exerciseCount,
      totalSets: stats.totalSets,
      exercises,
    }
  } catch (error) {
    console.error('Falha ao buscar ficha de treino', error)
    throw error
  }
}

export async function createRoutine(input = {}) {
  try {
    const validation = validateRoutineInput({ name: input.name })
    if (!validation.valid) {
      throw new Error(validation.errors.name)
    }

    const db = await getDb()
    const id = input.id || generateUuid()
    const name = String(input.name).trim()
    const description = trimOrNull(input.description)
    const updatedAt = new Date().toISOString()
    let sortOrder = Number(input.sortOrder)

    if (!Number.isFinite(sortOrder)) {
      const row = await db.getFirstAsync(
        'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM routines'
      )
      sortOrder = row?.next_order ?? 0
    }

    await db.runAsync(
      `INSERT INTO routines
        (id, name, description, sort_order, is_archived, updated_at, synced_at)
       VALUES (?, ?, ?, ?, 0, ?, NULL)`,
      [id, name, description, sortOrder, updatedAt]
    )

    if (Array.isArray(input.exercises) && input.exercises.length > 0) {
      await replaceRoutineExercises(id, input.exercises)
    }

    return getRoutineById(id)
  } catch (error) {
    console.error('Falha ao criar ficha de treino', error)
    throw error
  }
}

export async function updateRoutine(id, input = {}) {
  try {
    const db = await getDb()
    const updates = []
    const values = []

    if ('name' in input) {
      const validation = validateRoutineInput({ name: input.name })
      if (!validation.valid) {
        throw new Error(validation.errors.name)
      }
      updates.push('name = ?')
      values.push(String(input.name).trim())
    }

    if ('description' in input) {
      updates.push('description = ?')
      values.push(trimOrNull(input.description))
    }

    if ('sortOrder' in input) {
      const sortOrder = Number(input.sortOrder)
      if (Number.isFinite(sortOrder)) {
        updates.push('sort_order = ?')
        values.push(sortOrder)
      }
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?', 'synced_at = NULL')
      values.push(new Date().toISOString())
      values.push(id)

      await db.runAsync(
        `UPDATE routines SET ${updates.join(', ')} WHERE id = ?`,
        values
      )
    }

    if (Array.isArray(input.exercises)) {
      await replaceRoutineExercises(id, input.exercises)
    }

    return getRoutineById(id)
  } catch (error) {
    console.error('Falha ao atualizar ficha de treino', error)
    throw error
  }
}

export async function archiveRoutine(id) {
  try {
    const db = await getDb()
    await db.runAsync(
      `UPDATE routines
          SET is_archived = 1, updated_at = ?, synced_at = NULL
        WHERE id = ?`,
      [new Date().toISOString(), id]
    )
    return getRoutineById(id)
  } catch (error) {
    console.error('Falha ao arquivar ficha de treino', error)
    throw error
  }
}

export async function replaceRoutineExercises(routineId, exercises = []) {
  try {
    const db = await getDb()
    const routine = await db.getFirstAsync(
      'SELECT id FROM routines WHERE id = ?',
      [routineId]
    )

    if (!routine) {
      throw new Error('Ficha de treino não encontrada.')
    }

    const normalized = normalizeRoutineExercises(exercises)
    const updatedAt = new Date().toISOString()

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', [
        routineId,
      ])

      for (const exercise of normalized) {
        await db.runAsync(
          `INSERT INTO routine_exercises
            (routine_id, exercise_id, sort_order, sets, reps_or_time)
           VALUES (?, ?, ?, ?, ?)`,
          [
            routineId,
            exercise.exerciseId,
            exercise.sortOrder,
            exercise.sets,
            exercise.repsOrTime,
          ]
        )
      }

      await db.runAsync(
        `UPDATE routines
            SET updated_at = ?, synced_at = NULL
          WHERE id = ?`,
        [updatedAt, routineId]
      )
    })

    return getRoutineById(routineId)
  } catch (error) {
    console.error('Falha ao salvar exercícios da ficha', error)
    throw error
  }
}

export async function duplicateRoutine(id) {
  try {
    const original = await getRoutineById(id)
    if (!original) {
      throw new Error('Ficha de treino não encontrada.')
    }

    return createRoutine({
      name: `${original.name} (cópia)`,
      description: original.description,
      exercises: original.exercises,
    })
  } catch (error) {
    console.error('Falha ao duplicar ficha de treino', error)
    throw error
  }
}

export async function loadDefaultRoutineModel() {
  try {
    const db = await getDb()
    await seedDefaultRoutines(db)

    const defaults = buildDefaultRoutines()
    const loaded = []

    for (const routine of defaults) {
      const full = await getRoutineById(routine.id)
      if (full) loaded.push(full)
    }

    return loaded
  } catch (error) {
    console.error('Falha ao carregar o modelo padrão de fichas', error)
    throw error
  }
}

export async function loadDefaultRoutines() {
  return loadDefaultRoutineModel()
}

export async function markRoutineSynced(id) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE routines SET synced_at = ? WHERE id = ?', [
      new Date().toISOString(),
      id,
    ])
  } catch (error) {
    console.error('Falha ao marcar ficha como sincronizada', error)
    throw error
  }
}
