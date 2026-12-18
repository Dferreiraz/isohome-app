import {
  createRemoteWorkout,
  deleteRemoteWorkout,
  updateRemoteWeek,
} from './api'
import { getPendingWorkouts, markWorkoutSynced } from './database'

let isSyncing = false

export async function syncPendingWorkouts() {
  if (isSyncing) return

  isSyncing = true

  try {
    const pending = await getPendingWorkouts()

    for (const session of pending) {
      try {
        const remote = await createRemoteWorkout({
          workoutType: session.workoutType,
          weekNumber: session.weekNumber,
          completedSetsMap: session.completedSetsMap,
        })

        await markWorkoutSynced(session.id, remote.id)
      } catch (error) {
        console.warn('Falha ao sincronizar treino', session.id, error)
        break
      }
    }
  } catch (error) {
    console.warn('Falha ao sincronizar treinos pendentes', error)
  } finally {
    isSyncing = false
  }
}

export async function resetRemoteWorkouts(remoteIds = []) {
  const validIds = remoteIds.filter((id) => {
    const numericId = Number(id)
    return Number.isInteger(numericId) && numericId > 0
  })

  const results = await Promise.allSettled(
    validIds.map((id) => deleteRemoteWorkout(id))
  )

  for (const result of results) {
    if (result.status === 'rejected') {
      console.warn('Falha ao remover treino da API', result.reason)
    }
  }

  try {
    await updateRemoteWeek(1)
  } catch (error) {
    console.warn('Falha ao resetar a semana na API', error)
  }
}
