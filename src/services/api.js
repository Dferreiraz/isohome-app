const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://isohome-api.onrender.com'

const REQUEST_TIMEOUT = 60000

async function request(path, options = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const text = await response.text()
    let data = null

    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }

    if (!response.ok) {
      throw new Error(data?.error || `Erro ${response.status} na API`)
    }

    return data
  } finally {
    clearTimeout(timeout)
  }
}

export function checkHealth() {
  return request('/health')
}

export function getRemoteState() {
  return request('/api/state')
}

export function updateRemoteWeek(week) {
  return request('/api/state/week', {
    method: 'PATCH',
    body: JSON.stringify({ week }),
  })
}

export function getRemoteWorkouts(limit = 30) {
  return request(`/api/workouts?limit=${limit}`)
}

export function getRemoteWorkoutDetail(id) {
  return request(`/api/workouts/${id}`)
}

export function createRemoteWorkout({
  workoutType,
  weekNumber,
  completedSetsMap,
  clientId,
  completedAt,
  durationSeconds,
  setDetails,
}) {
  const body = { workoutType, weekNumber, completedSetsMap }

  if (clientId) body.clientId = clientId
  if (completedAt) body.completedAt = completedAt
  if (durationSeconds !== null && durationSeconds !== undefined) {
    body.durationSeconds = durationSeconds
  }
  if (setDetails?.length) body.setDetails = setDetails

  return request('/api/workouts', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

function exercisePayload(exercise) {
  return {
    name: exercise.name,
    muscle_group: exercise.muscleGroup ?? null,
    equipment: exercise.equipment ?? null,
    default_sets: exercise.defaultSets ?? null,
    default_reps_or_time: exercise.defaultRepsOrTime ?? null,
    is_isometric: Boolean(exercise.isIsometric),
    notes: exercise.notes ?? null,
  }
}

export function getRemoteExercises() {
  return request('/api/exercises')
}

export function createRemoteExercise(exercise) {
  return request('/api/exercises', {
    method: 'POST',
    body: JSON.stringify({ id: exercise.id, ...exercisePayload(exercise) }),
  })
}

export function updateRemoteExercise(id, exercise) {
  return request(`/api/exercises/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(exercisePayload(exercise)),
  })
}

export function archiveRemoteExercise(id) {
  return request(`/api/exercises/${id}`, { method: 'DELETE' })
}

export function getRemoteExerciseAlternatives(id) {
  return request(`/api/exercises/${id}/alternatives`)
}

export function setRemoteExerciseAlternatives(id, alternativeIds) {
  return request(`/api/exercises/${id}/alternatives`, {
    method: 'PUT',
    body: JSON.stringify({ alternativeIds }),
  })
}

export function getRemoteLastExerciseLog(id) {
  return request(`/api/exercises/${id}/last`)
}

export function resetRemote() {
  return request('/api/reset', { method: 'POST' })
}

export function deleteRemoteWorkout(remoteId) {
  return request(`/api/workouts/${remoteId}`, { method: 'DELETE' })
}
