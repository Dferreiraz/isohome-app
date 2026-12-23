import { useEffect, useState } from 'react'
import { getRemoteLastExerciseLog } from '../services/api'
import { getLastExerciseLog } from '../services/database'

function normalizeRemoteLog(payload) {
  if (!payload) return null
  if (payload.lastLog) return normalizeRemoteLog(payload.lastLog)

  const log = {
    weightKg: payload.weightKg ?? payload.weight_kg ?? null,
    reps: payload.reps ?? null,
    durationSeconds:
      payload.durationSeconds ?? payload.duration_seconds ?? null,
  }

  if (
    log.weightKg === null &&
    log.reps === null &&
    log.durationSeconds === null
  ) {
    return null
  }

  return log
}

export function useExerciseProgression(exerciseIds = [], refreshKey = 0) {
  const [lastLogs, setLastLogs] = useState({})
  const idsKey = exerciseIds.join(',')

  useEffect(() => {
    let cancelled = false
    const ids = idsKey ? [...new Set(idsKey.split(','))] : []

    async function load() {
      const localLogs = {}

      for (const id of ids) {
        try {
          const log = await getLastExerciseLog(id)
          if (log) localLogs[id] = log
        } catch (error) {
          console.warn('Falha ao ler o último registro local', id, error)
        }
      }

      if (!cancelled) setLastLogs(localLogs)

      const remoteResults = await Promise.allSettled(
        ids.map(async (id) => ({
          id,
          log: normalizeRemoteLog(await getRemoteLastExerciseLog(id)),
        }))
      )

      if (cancelled) return

      setLastLogs((prev) => {
        const next = { ...prev }

        for (const result of remoteResults) {
          if (result.status === 'fulfilled' && result.value.log) {
            next[result.value.id] = result.value.log
          }
        }

        return next
      })
    }

    load()

    return () => {
      cancelled = true
    }
  }, [idsKey, refreshKey])

  return lastLogs
}
