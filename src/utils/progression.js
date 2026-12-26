function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function normalizeLog(log = {}) {
  return {
    sessionId: log.sessionId ?? log.session_id ?? null,
    completedAt: log.completedAt ?? log.completed_at ?? null,
    weightKg: toNumber(log.weightKg ?? log.weight_kg),
    reps: toNumber(log.reps),
    durationSeconds: toNumber(log.durationSeconds ?? log.duration_seconds),
  }
}

export function getProgressionMetric(logs = []) {
  const normalized = logs.map(normalizeLog)
  const hasPositive = (key) =>
    normalized.some((log) => log[key] !== null && log[key] > 0)

  if (hasPositive('weightKg')) return 'weight'
  if (hasPositive('durationSeconds')) return 'duration'
  return 'reps'
}

export function computePersonalRecords(logs = []) {
  let weightBest = null
  let repsBest = null
  let durationBest = null

  for (const rawLog of logs) {
    const log = normalizeLog(rawLog)

    if (
      log.weightKg !== null &&
      (weightBest === null || log.weightKg > weightBest.weightKg)
    ) {
      weightBest = log
    }

    if (log.reps !== null && (repsBest === null || log.reps > repsBest.reps)) {
      repsBest = log
    }

    if (
      log.durationSeconds !== null &&
      (durationBest === null ||
        log.durationSeconds > durationBest.durationSeconds)
    ) {
      durationBest = log
    }
  }

  return {
    maxWeight: weightBest?.weightKg ?? null,
    maxWeightReps: weightBest?.reps ?? null,
    maxWeightDate: weightBest?.completedAt ?? null,
    maxReps: repsBest?.reps ?? null,
    maxRepsWeight: repsBest?.weightKg ?? null,
    maxRepsDate: repsBest?.completedAt ?? null,
    maxDurationSeconds: durationBest?.durationSeconds ?? null,
    maxDurationDate: durationBest?.completedAt ?? null,
  }
}

function buildSessionGroups(normalizedLogs) {
  const groups = new Map()

  normalizedLogs.forEach((log, index) => {
    let key = `log:${index}`

    if (log.sessionId !== null && log.sessionId !== undefined) {
      key = `session:${log.sessionId}`
    } else if (log.completedAt) {
      key = `date:${log.completedAt}`
    }

    if (!groups.has(key)) {
      groups.set(key, {
        sessionId: log.sessionId,
        completedAt: log.completedAt,
        order: index,
        maxWeight: null,
        maxReps: null,
        maxDurationSeconds: null,
      })
    }

    const group = groups.get(key)

    if (!group.completedAt && log.completedAt) {
      group.completedAt = log.completedAt
    }

    if (
      log.weightKg !== null &&
      (group.maxWeight === null || log.weightKg > group.maxWeight)
    ) {
      group.maxWeight = log.weightKg
    }

    if (
      log.reps !== null &&
      (group.maxReps === null || log.reps > group.maxReps)
    ) {
      group.maxReps = log.reps
    }

    if (
      log.durationSeconds !== null &&
      (group.maxDurationSeconds === null ||
        log.durationSeconds > group.maxDurationSeconds)
    ) {
      group.maxDurationSeconds = log.durationSeconds
    }
  })

  return Array.from(groups.values())
}

function getSessionValue(group, metric) {
  if (metric === 'weight') return group.maxWeight ?? 0
  if (metric === 'duration') return group.maxDurationSeconds ?? 0
  return group.maxReps ?? 0
}

export function computeExerciseProgression(logs = []) {
  const normalizedLogs = logs.map(normalizeLog)
  const metric = getProgressionMetric(logs)
  const personalRecords = computePersonalRecords(logs)

  const groups = buildSessionGroups(normalizedLogs).sort((a, b) => {
    const aTime = a.completedAt ? Date.parse(a.completedAt) : Number.NaN
    const bTime = b.completedAt ? Date.parse(b.completedAt) : Number.NaN
    const aValue = Number.isFinite(aTime) ? aTime : Number.POSITIVE_INFINITY
    const bValue = Number.isFinite(bTime) ? bTime : Number.POSITIVE_INFINITY

    if (aValue !== bValue) return aValue - bValue
    return a.order - b.order
  })

  const maxValue = groups.reduce(
    (acc, group) => Math.max(acc, getSessionValue(group, metric)),
    0
  )

  const entries = groups.map((group) => {
    const value = getSessionValue(group, metric)
    const barPercent = maxValue > 0 ? Math.round((value / maxValue) * 100) : 0

    return {
      sessionId: group.sessionId,
      completedAt: group.completedAt,
      maxWeight: group.maxWeight,
      maxReps: group.maxReps,
      maxDurationSeconds: group.maxDurationSeconds,
      value,
      barPercent,
      isPr: maxValue > 0 && value === maxValue,
    }
  })

  return {
    metric,
    maxValue,
    entries,
    personalRecords,
  }
}

export function formatProgressionValue(value, metric = 'reps') {
  const number = toNumber(value)
  if (number === null) return '—'

  const formatted = String(number).replace('.', ',')

  if (metric === 'weight') return `${formatted} kg`
  if (metric === 'duration') return `${formatted}s`
  return `${formatted} reps`
}

export function getProgressionMetricLabel(metric) {
  if (metric === 'weight') return 'Carga'
  if (metric === 'duration') return 'Tempo sustentado'
  return 'Repetições'
}
