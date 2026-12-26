function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function toInteger(value) {
  const parsed = toNumber(value)
  return parsed === null ? null : Math.round(parsed)
}

function formatNumber(value) {
  return String(value).replace('.', ',')
}

function normalizeSession(session = {}) {
  return {
    id: session.id ?? null,
    remoteId: session.remoteId ?? session.remote_id ?? null,
    workoutType: session.workoutType ?? session.workout_type ?? null,
    weekNumber: toInteger(session.weekNumber ?? session.week_number),
    totalSets: toInteger(session.totalSets ?? session.total_sets),
    completedAt: session.completedAt ?? session.completed_at ?? null,
    durationSeconds: toInteger(
      session.durationSeconds ?? session.duration_seconds
    ),
  }
}

export function normalizeSetLog(log = {}) {
  const exercise = log.exercise || {}

  return {
    id: log.id ?? null,
    exerciseId: log.exerciseId ?? log.exercise_id ?? exercise.id ?? null,
    exerciseName:
      log.exerciseName ?? log.exercise_name ?? exercise.name ?? null,
    setNumber:
      toInteger(log.setNumber ?? log.set_number ?? log.set ?? null) ?? 0,
    weightKg: toNumber(log.weightKg ?? log.weight_kg),
    reps: toInteger(log.reps),
    durationSeconds: toInteger(log.durationSeconds ?? log.duration_seconds),
  }
}

export function buildSessionDetail(
  session = {},
  setLogs = [],
  exerciseNames = {}
) {
  const info = normalizeSession(session)
  const groups = new Map()
  const order = []

  setLogs.forEach((rawLog, index) => {
    const log = normalizeSetLog(rawLog)
    const key =
      log.exerciseId !== null && log.exerciseId !== undefined
        ? `id:${log.exerciseId}`
        : `unknown:${index}`

    if (!groups.has(key)) {
      const mappedName =
        log.exerciseId !== null && log.exerciseId !== undefined
          ? exerciseNames[log.exerciseId]
          : null

      groups.set(key, {
        exerciseId: log.exerciseId,
        name: mappedName || log.exerciseName || log.exerciseId || 'Exercício',
        hasExplicitName: Boolean(mappedName || log.exerciseName),
        sets: [],
      })
      order.push(key)
    } else if (log.exerciseName && !groups.get(key).hasExplicitName) {
      groups.get(key).name = log.exerciseName
      groups.get(key).hasExplicitName = true
    }

    groups.get(key).sets.push({
      order: index,
      id: log.id,
      setNumber: log.setNumber,
      weightKg: log.weightKg,
      reps: log.reps,
      durationSeconds: log.durationSeconds,
    })
  })

  const exercises = order.map((key) => {
    const group = groups.get(key)
    const sets = [...group.sets]
      .sort((a, b) => a.setNumber - b.setNumber || a.order - b.order)
      .map(({ id, setNumber, weightKg, reps, durationSeconds }) => ({
        id,
        setNumber,
        weightKg,
        reps,
        durationSeconds,
      }))

    return {
      exerciseId: group.exerciseId,
      name: group.name,
      sets,
    }
  })

  return {
    ...info,
    exercises,
  }
}

export function normalizeRemoteWorkoutDetail(payload, fallback = {}) {
  if (!payload || typeof payload !== 'object') return null

  const root = payload.workout ?? payload.session ?? payload.data ?? payload
  const logs = []

  if (Array.isArray(root.exercises)) {
    root.exercises.forEach((exercise, exerciseIndex) => {
      const sets =
        exercise.sets ??
        exercise.setLogs ??
        exercise.set_logs ??
        exercise.logs ??
        []

      sets.forEach((set, setIndex) => {
        logs.push(
          normalizeSetLog({
            ...set,
            exerciseId:
              exercise.exerciseId ??
              exercise.exercise_id ??
              exercise.id ??
              `exercise-${exerciseIndex}`,
            exerciseName:
              exercise.name ??
              exercise.exerciseName ??
              exercise.exercise_name ??
              null,
            setNumber:
              set.setNumber ?? set.set_number ?? set.set ?? setIndex + 1,
          })
        )
      })
    })
  } else {
    const flatLogs =
      root.setLogs ?? root.set_logs ?? root.logs ?? root.sets ?? []

    if (Array.isArray(flatLogs)) {
      flatLogs.forEach((set, index) => {
        logs.push(
          normalizeSetLog({
            ...set,
            setNumber: set.setNumber ?? set.set_number ?? set.set ?? index + 1,
          })
        )
      })
    }
  }

  const session = {
    id: fallback.id ?? root.id ?? null,
    remoteId: root.id ?? fallback.remoteId ?? fallback.remote_id ?? null,
    workoutType:
      root.workoutType ??
      root.workout_type ??
      root.workout ??
      fallback.workoutType ??
      fallback.workout_type ??
      null,
    weekNumber:
      root.weekNumber ??
      root.week_number ??
      fallback.weekNumber ??
      fallback.week_number ??
      null,
    totalSets:
      root.totalSets ??
      root.total_sets ??
      fallback.totalSets ??
      fallback.total_sets ??
      null,
    completedAt:
      root.completedAt ??
      root.completed_at ??
      fallback.completedAt ??
      fallback.completed_at ??
      null,
    durationSeconds:
      root.durationSeconds ??
      root.duration_seconds ??
      fallback.durationSeconds ??
      fallback.duration_seconds ??
      null,
  }

  return buildSessionDetail(session, logs)
}

export function hasCompleteSessionDetail(detail) {
  if (!detail || !Array.isArray(detail.exercises)) return false

  const setCount = detail.exercises.reduce(
    (acc, exercise) =>
      acc + (Array.isArray(exercise.sets) ? exercise.sets.length : 0),
    0
  )

  if (setCount === 0) return false

  const totalSets = toInteger(detail.totalSets)
  if (totalSets !== null && totalSets > 0) return setCount >= totalSets

  return true
}

export function pickRemoteSessionId(session = {}) {
  if (!session) return null
  const remoteId = session.remoteId ?? session.remote_id ?? null
  return remoteId === undefined || remoteId === '' ? null : remoteId
}

export function formatSetMetrics(set = {}) {
  const weight = toNumber(set.weightKg ?? set.weight_kg)
  const reps = toInteger(set.reps)
  const duration = toInteger(set.durationSeconds ?? set.duration_seconds)
  const parts = []

  if (weight !== null && reps !== null) {
    parts.push(`${formatNumber(weight)} kg × ${reps}`)
  } else {
    if (weight !== null) parts.push(`${formatNumber(weight)} kg`)
    if (reps !== null) parts.push(`${reps} reps`)
  }

  if (duration !== null) parts.push(`${duration}s`)

  return parts.length > 0 ? parts.join(' • ') : 'Sem métricas'
}
