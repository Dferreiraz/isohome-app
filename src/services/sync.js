import { createRemoteWorkout, resetRemote } from './api'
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
          clientId: session.client_id,
          completedAt: session.completed_at,
          durationSeconds: session.durationSeconds,
          setDetails: session.setDetails,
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

export async function resetRemoteWorkouts() {
  try {
    await resetRemote()
  } catch (error) {
    console.warn('Falha ao resetar treinos na API', error)
  }
}
