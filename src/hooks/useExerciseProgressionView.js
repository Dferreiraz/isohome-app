import { useCallback, useRef, useState } from 'react'
import { getExerciseHistory } from '../services/database'

export function useExerciseProgressionView() {
  const [progressionExercise, setProgressionExercise] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const requestRef = useRef(0)

  const openProgression = useCallback(async (exercise) => {
    if (!exercise?.id) return

    const requestId = requestRef.current + 1
    requestRef.current = requestId

    setProgressionExercise(exercise)
    setLogs([])
    setError(null)
    setLoading(true)

    try {
      const history = await getExerciseHistory(exercise.id)
      if (requestRef.current !== requestId) return
      setLogs(history || [])
    } catch (err) {
      if (requestRef.current !== requestId) return
      console.warn(
        'Falha ao carregar a progressão do exercício',
        exercise.id,
        err
      )
      setError('Não foi possível carregar a progressão deste exercício.')
    } finally {
      if (requestRef.current === requestId) setLoading(false)
    }
  }, [])

  const closeProgression = useCallback(() => {
    requestRef.current += 1
    setProgressionExercise(null)
    setLogs([])
    setLoading(false)
    setError(null)
  }, [])

  return {
    progressionExercise,
    progressionLogs: logs,
    progressionLoading: loading,
    progressionError: error,
    openProgression,
    closeProgression,
  }
}
