import {
  archiveRemoteExercise,
  archiveRemoteRoutine,
  createRemoteExercise,
  createRemoteRoutine,
  createRemoteWorkout,
  resetRemote,
  setRemoteExerciseAlternatives,
  updateRemoteExercise,
  updateRemoteRoutine,
} from './api'
import {
  getPendingWorkouts,
  markExerciseSynced,
  markRoutineSynced,
  markWorkoutSynced,
} from './database'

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

export async function pushExerciseToRemote(exercise) {
  if (!exercise?.id) return false

  try {
    if (exercise.syncedAt) {
      await updateRemoteExercise(exercise.id, exercise)
    } else {
      await createRemoteExercise(exercise)
    }
    await markExerciseSynced(exercise.id)
    return true
  } catch (error) {
    console.warn('Falha ao sincronizar exercício', exercise.id, error)
    return false
  }
}

export async function pushExerciseArchiveToRemote(id) {
  try {
    await archiveRemoteExercise(id)
    await markExerciseSynced(id)
    return true
  } catch (error) {
    console.warn('Falha ao arquivar exercício na API', id, error)
    return false
  }
}

export async function pushExerciseAlternativesToRemote(id, alternativeIds) {
  try {
    await setRemoteExerciseAlternatives(id, alternativeIds)
    return true
  } catch (error) {
    console.warn('Falha ao sincronizar alternativas do exercício', id, error)
    return false
  }
}

export async function pushRoutineToRemote(
  routine,
  { isUpdate = Boolean(routine?.syncedAt) } = {}
) {
  if (!routine?.id) return false

  try {
    if (isUpdate) {
      try {
        await updateRemoteRoutine(routine.id, routine)
      } catch (error) {
        if (error?.status === 404) {
          await createRemoteRoutine(routine)
        } else {
          throw error
        }
      }
    } else {
      try {
        await createRemoteRoutine(routine)
      } catch (error) {
        if (error?.status === 409) {
          await updateRemoteRoutine(routine.id, routine)
        } else {
          throw error
        }
      }
    }
    await markRoutineSynced(routine.id)
    return true
  } catch (error) {
    console.warn('Falha ao sincronizar ficha de treino', routine.id, error)
    return false
  }
}

export async function pushRoutineArchiveToRemote(id) {
  try {
    await archiveRemoteRoutine(id)
    await markRoutineSynced(id)
    return true
  } catch (error) {
    console.warn('Falha ao arquivar ficha na API', id, error)
    return false
  }
}

export async function resetRemoteWorkouts() {
  try {
    await resetRemote()
  } catch (error) {
    console.warn('Falha ao resetar treinos na API', error)
  }
}
