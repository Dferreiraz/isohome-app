import { useCallback, useMemo, useState } from 'react'
import { saveWorkoutSession } from '../services/database'

function getSlotId(exercise) {
  return exercise.slotId ?? exercise.id
}

export function useWorkoutSession({
  exercises = [],
  workoutType,
  weekNumber,
  defaultRestSeconds = 60,
}) {
  const [completedSets, setCompletedSets] = useState({})
  const [setDetails, setSetDetails] = useState({})
  const [restTimer, setRestTimer] = useState(null)
  const [sessionStartedAt, setSessionStartedAt] = useState(null)

  const doneSets = useMemo(
    () =>
      exercises.reduce(
        (acc, exercise) =>
          acc + (completedSets[getSlotId(exercise)]?.length || 0),
        0
      ),
    [exercises, completedSets]
  )

  const ensureSessionStarted = useCallback(() => {
    setSessionStartedAt((prev) => prev ?? Date.now())
  }, [])

  const toggleSet = useCallback(
    (exerciseId, setNumber) => {
      const exercise = exercises.find((item) => getSlotId(item) === exerciseId)
      const current = completedSets[exerciseId] || []
      const isCompleting = !current.includes(setNumber)

      setCompletedSets((prev) => {
        const list = prev[exerciseId] || []
        const updated = list.includes(setNumber)
          ? list.filter((number) => number !== setNumber)
          : [...list, setNumber]

        return { ...prev, [exerciseId]: updated }
      })

      if (isCompleting) {
        ensureSessionStarted()

        if (exercise) {
          setRestTimer({
            key: Date.now(),
            seconds: exercise.restSeconds || defaultRestSeconds,
            exerciseName: exercise.name,
          })
        }
      } else {
        setSetDetails((prev) => {
          const exerciseDetails = prev[exerciseId]
          if (!exerciseDetails?.[setNumber]) return prev

          const nextExerciseDetails = { ...exerciseDetails }
          delete nextExerciseDetails[setNumber]
          return { ...prev, [exerciseId]: nextExerciseDetails }
        })
      }
    },
    [completedSets, exercises, ensureSessionStarted, defaultRestSeconds]
  )

  const changeSetDetail = useCallback((exerciseId, setNumber, field, value) => {
    setSetDetails((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setNumber]: {
          ...(prev[exerciseId]?.[setNumber] || {}),
          [field]: value,
        },
      },
    }))
  }, [])

  const dismissRest = useCallback(() => setRestTimer(null), [])

  const resetSession = useCallback(() => {
    setCompletedSets({})
    setSetDetails({})
    setRestTimer(null)
    setSessionStartedAt(null)
  }, [])

  const saveSession = useCallback(async () => {
    const currentSetsMap = {}
    for (const exercise of exercises) {
      const slotId = getSlotId(exercise)
      if (completedSets[slotId]?.length) {
        currentSetsMap[slotId] = completedSets[slotId]
      }
    }

    const durationSeconds = sessionStartedAt
      ? Math.max(1, Math.round((Date.now() - sessionStartedAt) / 1000))
      : null

    const sessionId = await saveWorkoutSession({
      workoutType,
      weekNumber,
      completedSetsMap: currentSetsMap,
      setDetailsMap: setDetails,
      durationSeconds,
    })

    resetSession()

    return { sessionId, durationSeconds }
  }, [
    exercises,
    completedSets,
    sessionStartedAt,
    setDetails,
    workoutType,
    weekNumber,
    resetSession,
  ])

  return {
    completedSets,
    setDetails,
    restTimer,
    sessionStartedAt,
    doneSets,
    ensureSessionStarted,
    toggleSet,
    changeSetDetail,
    dismissRest,
    resetSession,
    saveSession,
  }
}
