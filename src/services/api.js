import { clearAuthSession, getAuthToken } from './authStorage'

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://isohome-api.onrender.com'

const REQUEST_TIMEOUT = 60000

async function request(path, options = {}) {
  const { auth = true, ...fetchOptions } = options
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  const token = auth ? await getAuthToken() : null
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(fetchOptions.headers || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      signal: controller.signal,
      credentials: 'omit',
      headers,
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
      const message =
        (data && typeof data === 'object' && (data.error || data.message)) ||
        `Erro ${response.status} na API`
      const error = new Error(message)
      error.status = response.status
      error.data = data

      if (response.status === 401 && token) {
        await clearAuthSession()
      }

      throw error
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

export function registerUser({ name, email, password } = {}) {
  const body = {
    email: String(email ?? '').trim(),
    password: String(password ?? ''),
  }
  const trimmedName = String(name ?? '').trim()
  if (trimmedName) body.name = trimmedName

  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
    auth: false,
  })
}

export function loginUser({ email, password } = {}) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: String(email ?? '').trim(),
      password: String(password ?? ''),
    }),
    auth: false,
  })
}

export function getMe() {
  return request('/api/auth/me')
}

function routineExercisePayload(item = {}, index = 0) {
  return {
    exercise_id: item.exerciseId ?? item.exercise_id ?? item.id ?? null,
    sort_order: item.sortOrder ?? item.sort_order ?? index,
    sets: item.sets ?? null,
    reps_or_time:
      item.repsOrTime ?? item.reps_or_time ?? item.defaultRepsOrTime ?? null,
  }
}

function routinePayload(routine = {}) {
  const payload = {
    id: routine.id,
    name: routine.name,
    description: routine.description ?? null,
    sort_order: routine.sortOrder ?? routine.sort_order ?? 0,
  }

  if (Array.isArray(routine.exercises)) {
    payload.exercises = routine.exercises.map(routineExercisePayload)
  }

  return payload
}

export function getRemoteRoutines() {
  return request('/api/routines')
}

export function getRemoteRoutine(id) {
  return request(`/api/routines/${id}`)
}

export function createRemoteRoutine(routine) {
  return request('/api/routines', {
    method: 'POST',
    body: JSON.stringify(routinePayload(routine)),
  })
}

export function updateRemoteRoutine(id, routine) {
  return request(`/api/routines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(routinePayload(routine)),
  })
}

export function archiveRemoteRoutine(id) {
  return request(`/api/routines/${id}`, { method: 'DELETE' })
}

export function setRemoteRoutineExercises(id, exercises = []) {
  return request(`/api/routines/${id}/exercises`, {
    method: 'PUT',
    body: JSON.stringify({
      exercises: exercises.map(routineExercisePayload),
    }),
  })
}

export function duplicateRemoteRoutine(id) {
  return request(`/api/routines/${id}/duplicate`, { method: 'POST' })
}

export function loadRemoteDefaultRoutines() {
  return request('/api/routines/default', { method: 'POST' })
}
