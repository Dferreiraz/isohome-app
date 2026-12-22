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

export function resetRemote() {
  return request('/api/reset', { method: 'POST' })
}

export function deleteRemoteWorkout(remoteId) {
  return request(`/api/workouts/${remoteId}`, { method: 'DELETE' })
}
