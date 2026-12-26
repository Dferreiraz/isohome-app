import { toNullableInteger, toNullableNumber } from '../../utils/metrics'
import { buildSessionDetail } from '../../utils/sessionDetail'
import { generateUuid } from '../../utils/uuid'
import { getDb } from './connection'

export async function saveWorkoutSession({
  workoutType,
  weekNumber,
  completedSetsMap,
  setDetailsMap = {},
  durationSeconds = null,
}) {
  try {
    const db = await getDb()
    const entries = Object.entries(completedSetsMap)
    const totalSets = entries.reduce((acc, [, list]) => acc + list.length, 0)
    const completedAt = new Date().toISOString()
    const clientId = generateUuid()
    const sessionDuration = toNullableInteger(durationSeconds)
    let sessionId = null

    await db.withTransactionAsync(async () => {
      const result = await db.runAsync(
        'INSERT INTO workout_sessions (client_id, workout_type, week_number, total_sets, completed_at, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
        [
          clientId,
          workoutType,
          weekNumber,
          totalSets,
          completedAt,
          sessionDuration,
        ]
      )

      sessionId = result.lastInsertRowId

      for (const [exerciseId, setNumbers] of entries) {
        for (const setNumber of setNumbers) {
          const detail = setDetailsMap[exerciseId]?.[setNumber] || {}

          await db.runAsync(
            'INSERT INTO set_logs (session_id, exercise_id, set_number, weight_kg, reps, duration_seconds) VALUES (?, ?, ?, ?, ?, ?)',
            [
              sessionId,
              exerciseId,
              setNumber,
              toNullableNumber(detail.weightKg),
              toNullableInteger(detail.reps),
              toNullableInteger(detail.durationSeconds),
            ]
          )
        }
      }

      await db.runAsync(
        'UPDATE app_state SET last_workout = ?, current_week = ? WHERE id = 1',
        [workoutType, weekNumber]
      )
    })

    return sessionId
  } catch (error) {
    console.error('Falha ao salvar a sessão de treino', error)
    throw error
  }
}

export async function getWorkoutHistory(limit = 30) {
  try {
    const db = await getDb()
    return await db.getAllAsync(
      'SELECT id, workout_type, week_number, total_sets, completed_at, duration_seconds, remote_id FROM workout_sessions ORDER BY id DESC LIMIT ?',
      [limit]
    )
  } catch (error) {
    console.error('Falha ao carregar o histórico de treinos', error)
    throw error
  }
}

export async function getWorkoutSessionDetail(sessionId) {
  try {
    const db = await getDb()
    const session = await db.getFirstAsync(
      'SELECT id, workout_type, week_number, total_sets, completed_at, duration_seconds, remote_id FROM workout_sessions WHERE id = ?',
      [sessionId]
    )

    if (!session) return null

    const setLogs = await db.getAllAsync(
      `SELECT sl.id, sl.exercise_id, sl.set_number, sl.weight_kg, sl.reps, sl.duration_seconds, e.name AS exercise_name
       FROM set_logs sl
       LEFT JOIN exercises e ON e.id = sl.exercise_id
       WHERE sl.session_id = ?
       ORDER BY sl.id ASC`,
      [sessionId]
    )

    return buildSessionDetail(session, setLogs)
  } catch (error) {
    console.error('Falha ao carregar os detalhes da sessão', error)
    throw error
  }
}

export async function getPendingWorkouts() {
  try {
    const db = await getDb()
    const sessions = await db.getAllAsync(
      'SELECT id, workout_type, week_number, client_id, completed_at, duration_seconds FROM workout_sessions WHERE remote_id IS NULL ORDER BY id ASC'
    )

    const pending = []

    for (const session of sessions) {
      const setRows = await db.getAllAsync(
        'SELECT exercise_id, set_number, weight_kg, reps, duration_seconds FROM set_logs WHERE session_id = ? ORDER BY exercise_id, set_number',
        [session.id]
      )

      const completedSetsMap = {}
      const setDetails = []

      for (const row of setRows) {
        if (!completedSetsMap[row.exercise_id]) {
          completedSetsMap[row.exercise_id] = []
        }
        completedSetsMap[row.exercise_id].push(row.set_number)

        if (
          row.weight_kg !== null ||
          row.reps !== null ||
          row.duration_seconds !== null
        ) {
          setDetails.push({
            exerciseId: row.exercise_id,
            setNumber: row.set_number,
            weightKg: row.weight_kg,
            reps: row.reps,
            durationSeconds: row.duration_seconds,
          })
        }
      }

      pending.push({
        id: session.id,
        workoutType: session.workout_type,
        weekNumber: session.week_number,
        client_id: session.client_id,
        completed_at: session.completed_at,
        durationSeconds: session.duration_seconds,
        completedSetsMap,
        setDetails,
      })
    }

    return pending
  } catch (error) {
    console.error('Falha ao buscar treinos pendentes de sincronização', error)
    throw error
  }
}

export async function markWorkoutSynced(localId, remoteId) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE workout_sessions SET remote_id = ?, synced_at = ? WHERE id = ?',
      [remoteId, new Date().toISOString(), localId]
    )
  } catch (error) {
    console.error('Falha ao marcar treino como sincronizado', error)
    throw error
  }
}

export async function clearWorkoutHistory() {
  try {
    const db = await getDb()
    const remoteIds = []

    await db.withTransactionAsync(async () => {
      const rows = await db.getAllAsync(
        'SELECT remote_id FROM workout_sessions WHERE remote_id IS NOT NULL'
      )

      for (const row of rows) {
        remoteIds.push(row.remote_id)
      }

      await db.runAsync('DELETE FROM set_logs')
      await db.runAsync('DELETE FROM workout_sessions')
      await db.runAsync(
        'UPDATE app_state SET current_week = 1, last_workout = NULL WHERE id = 1'
      )
    })

    return remoteIds
  } catch (error) {
    console.error('Falha ao limpar o histórico de treinos', error)
    throw error
  }
}
