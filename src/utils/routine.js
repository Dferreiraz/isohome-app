import { WORKOUTS } from '../data/workouts.js'

export const DEFAULT_ROUTINE_IDS = {
  A: 'default-a',
  B: 'default-b',
}

function trimOrNull(value) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text === '' ? null : text
}

function toPositiveInteger(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function compareText(a, b) {
  return String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', {
    sensitivity: 'base',
  })
}

function getSortOrder(item) {
  const value = Number(item?.sortOrder)
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER
}

export function validateRoutineInput(input = {}) {
  const errors = {}

  if (!trimOrNull(input.name)) {
    errors.name = 'Informe o nome da ficha.'
  }

  if (input.exercises !== undefined && !Array.isArray(input.exercises)) {
    errors.exercises = 'Lista de exercícios inválida.'
  }

  return { valid: Object.keys(errors).length === 0, errors }
}

export function normalizeRoutineExercise(item = {}, sortOrder = 0) {
  const rawId =
    item.exerciseId ??
    item.exercise_id ??
    item.exercise?.id ??
    (typeof item.id === 'string' ? item.id : null)

  if (!rawId) return null

  const sets = toPositiveInteger(
    item.sets ?? item.defaultSets ?? item.default_sets
  )
  const repsOrTime = trimOrNull(
    item.repsOrTime ??
      item.reps_or_time ??
      item.defaultRepsOrTime ??
      item.default_reps_or_time
  )

  return {
    exerciseId: String(rawId),
    sortOrder,
    sets,
    repsOrTime,
  }
}

export function normalizeRoutineExercises(exercises = []) {
  if (!Array.isArray(exercises)) return []

  const seen = new Set()
  const normalized = []

  exercises.forEach((item) => {
    const next = normalizeRoutineExercise(item, normalized.length)
    if (!next || seen.has(next.exerciseId)) return
    seen.add(next.exerciseId)
    normalized.push(next)
  })

  return normalized
}

export function sortRoutines(routines = []) {
  return [...routines].sort((a, b) => {
    const diff = getSortOrder(a) - getSortOrder(b)
    if (diff !== 0) return diff
    const nameDiff = compareText(a?.name, b?.name)
    if (nameDiff !== 0) return nameDiff
    return compareText(a?.id, b?.id)
  })
}

export function sortRoutineExercises(exercises = []) {
  return [...exercises].sort((a, b) => {
    const diff = getSortOrder(a) - getSortOrder(b)
    if (diff !== 0) return diff
    return compareText(a?.exerciseId ?? a?.id, b?.exerciseId ?? b?.id)
  })
}

export function moveItem(items = [], fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items]
  }

  const next = [...items]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  return next
}

export function moveRoutineExercise(items = [], index, direction) {
  return moveItem(items, index, index + direction)
}

export function getRoutineStats(routine = {}) {
  const exercises = Array.isArray(routine?.exercises) ? routine.exercises : []
  const totalSets = exercises.reduce((acc, item) => {
    const sets = toPositiveInteger(
      item.sets ?? item.defaultSets ?? item.default_sets
    )
    return acc + (sets ?? 0)
  }, 0)

  return {
    exerciseCount: exercises.length,
    totalSets,
  }
}

export function getActiveRoutine(routines = [], activeRoutineId = null) {
  const active = sortRoutines(routines).filter((routine) => !routine.isArchived)
  if (active.length === 0) return null
  return active.find((routine) => routine.id === activeRoutineId) ?? active[0]
}

export function getNextRoutine(routines = [], currentId = null) {
  const active = sortRoutines(routines).filter((routine) => !routine.isArchived)
  if (active.length === 0) return null

  const currentIndex = active.findIndex((routine) => routine.id === currentId)
  if (currentIndex === -1) return active[0]

  return active[(currentIndex + 1) % active.length]
}

export function getRoutineWorkoutType(routine) {
  if (!routine) return 'A'
  if (routine.id === DEFAULT_ROUTINE_IDS.A) return 'A'
  if (routine.id === DEFAULT_ROUTINE_IDS.B) return 'B'

  return trimOrNull(routine.name) || trimOrNull(routine.id) || 'Ficha'
}

export function formatWorkoutTitle(workoutType) {
  const value = trimOrNull(workoutType)
  if (!value) return 'Treino'
  if (value === 'A' || value === 'B') return `Treino ${value}`
  if (/^treino(\s|$)/i.test(value)) return value
  return `Treino ${value}`
}

export function findWorkoutExercise(exerciseId) {
  for (const workout of Object.values(WORKOUTS)) {
    const found = workout.exercises.find(
      (exercise) => exercise.id === exerciseId
    )
    if (found) return found
  }
  return null
}

export function parseTargetSeconds(value, fallback = 30) {
  const match = String(value ?? '').match(/\d+/)
  if (match) {
    const parsed = Number(match[0])
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }

  const fallbackNumber = Number(fallback)
  return Number.isFinite(fallbackNumber) && fallbackNumber > 0
    ? fallbackNumber
    : 30
}

export function buildRoutineSessionExercises(routine, swaps = {}) {
  const exercises = sortRoutineExercises(routine?.exercises || [])

  return exercises.map((item) => {
    const fallback = findWorkoutExercise(item.exerciseId)
    const isIsometric =
      item.isIsometric !== undefined && item.isIsometric !== null
        ? Boolean(item.isIsometric)
        : fallback?.type === 'isometric'
    const name = item.name || fallback?.name || item.exerciseId
    const repsOrTime =
      trimOrNull(item.repsOrTime) ||
      trimOrNull(item.defaultRepsOrTime) ||
      fallback?.targetLabel ||
      ''
    const sets =
      toPositiveInteger(item.sets ?? item.defaultSets ?? fallback?.sets) ?? 3
    const targetSeconds = isIsometric
      ? parseTargetSeconds(repsOrTime, fallback?.targetSeconds ?? 30)
      : undefined
    const base = {
      id: item.exerciseId,
      slotId: item.exerciseId,
      name,
      sets,
      targetLabel: repsOrTime,
      type: isIsometric ? 'isometric' : 'dynamic',
      targetSeconds,
      instructions:
        item.notes || item.instructions || fallback?.instructions || '',
      restSeconds: fallback?.restSeconds ?? 60,
    }
    const swap = swaps?.[item.exerciseId]

    if (!swap) return base

    const swapIsometric = Boolean(swap.isIsometric)
    const swapReps =
      trimOrNull(swap.defaultRepsOrTime) ||
      trimOrNull(swap.repsOrTime) ||
      base.targetLabel

    return {
      ...base,
      ...swap,
      id: swap.id ?? base.id,
      slotId: item.exerciseId,
      name: swap.name || base.name,
      sets: toPositiveInteger(swap.defaultSets ?? swap.sets) ?? base.sets,
      targetLabel: swapReps,
      type: swapIsometric ? 'isometric' : 'dynamic',
      targetSeconds: swapIsometric
        ? parseTargetSeconds(swapReps, base.targetSeconds ?? 30)
        : undefined,
      instructions: swap.notes || swap.instructions || base.instructions,
      restSeconds: base.restSeconds,
    }
  })
}

export function buildDefaultRoutines() {
  return Object.values(WORKOUTS).map((workout, index) => ({
    id:
      workout.id === 'A'
        ? DEFAULT_ROUTINE_IDS.A
        : workout.id === 'B'
          ? DEFAULT_ROUTINE_IDS.B
          : `default-${String(workout.id).toLowerCase()}`,
    name: workout.title,
    description: workout.subtitle,
    sortOrder: index,
    isArchived: false,
    exercises: workout.exercises.map((exercise, exerciseIndex) => ({
      exerciseId: exercise.id,
      sortOrder: exerciseIndex,
      sets: exercise.sets,
      repsOrTime: exercise.targetLabel ?? null,
    })),
  }))
}

export function createRoutineItemFromExercise(exercise = {}) {
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    sets: String(exercise.defaultSets ?? exercise.sets ?? 3),
    repsOrTime: exercise.defaultRepsOrTime ?? exercise.repsOrTime ?? '',
    isIsometric: Boolean(exercise.isIsometric),
    notes: exercise.notes ?? '',
  }
}
