function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function formatNumber(value) {
  return String(value).replace('.', ',')
}

export function formatLastLog(log) {
  if (!log) return null

  const weight = toNumber(log.weightKg)
  const reps = toNumber(log.reps)
  const duration = toNumber(log.durationSeconds)
  const parts = []

  if (weight !== null && reps !== null) {
    parts.push(`${formatNumber(weight)} kg × ${reps}`)
  } else {
    if (weight !== null) parts.push(`${formatNumber(weight)} kg`)
    if (reps !== null) parts.push(`${reps} reps`)
  }

  if (duration !== null) parts.push(`${duration}s`)
  if (parts.length === 0) return null

  return `Último: ${parts.join(' • ')}`
}

export function validateExerciseInput(input = {}) {
  const errors = {}

  if (!input.name || !String(input.name).trim()) {
    errors.name = 'Informe o nome do exercício.'
  }

  if (
    input.defaultSets !== undefined &&
    input.defaultSets !== null &&
    input.defaultSets !== ''
  ) {
    const sets = Number(input.defaultSets)
    if (!Number.isInteger(sets) || sets <= 0) {
      errors.defaultSets = 'Séries deve ser um número inteiro maior que zero.'
    }
  }

  return { valid: Object.keys(errors).length === 0, errors }
}

export function filterExercises(exercises = [], query = '') {
  const term = String(query).trim().toLowerCase()
  if (!term) return exercises

  return exercises.filter((exercise) =>
    [exercise.name, exercise.muscleGroup, exercise.equipment].some((value) =>
      String(value ?? '')
        .toLowerCase()
        .includes(term)
    )
  )
}

export function toggleAlternative(alternativeIds = [], id) {
  if (!id) return alternativeIds
  return alternativeIds.includes(id)
    ? alternativeIds.filter((item) => item !== id)
    : [...alternativeIds, id]
}
