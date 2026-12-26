import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSessionDetail,
  formatSetMetrics,
  hasCompleteSessionDetail,
  normalizeRemoteWorkoutDetail,
  pickRemoteSessionId,
} from '../src/utils/sessionDetail.js'

test('buildSessionDetail agrupa séries por exercício e ordena por série', () => {
  const detail = buildSessionDetail(
    {
      id: 7,
      remote_id: 55,
      workout_type: 'A',
      week_number: 3,
      total_sets: 3,
      completed_at: '2026-12-20T10:00:00.000Z',
      duration_seconds: 1800,
    },
    [
      {
        id: 1,
        exercise_id: 'a1',
        exercise_name: 'Cadeira',
        set_number: 2,
        weight_kg: null,
        reps: null,
        duration_seconds: 45,
      },
      {
        id: 2,
        exercise_id: 'a1',
        exercise_name: 'Cadeira',
        set_number: 1,
        weight_kg: 5,
        reps: null,
        duration_seconds: 30,
      },
      {
        id: 3,
        exercise_id: 'a4',
        exercise_name: 'Flexão',
        set_number: 1,
        weight_kg: 0,
        reps: 12,
        duration_seconds: null,
      },
    ],
    { a1: 'Cadeira Invisível na Parede' }
  )

  assert.deepEqual(detail, {
    id: 7,
    remoteId: 55,
    workoutType: 'A',
    weekNumber: 3,
    totalSets: 3,
    completedAt: '2026-12-20T10:00:00.000Z',
    durationSeconds: 1800,
    exercises: [
      {
        exerciseId: 'a1',
        name: 'Cadeira Invisível na Parede',
        sets: [
          {
            id: 2,
            setNumber: 1,
            weightKg: 5,
            reps: null,
            durationSeconds: 30,
          },
          {
            id: 1,
            setNumber: 2,
            weightKg: null,
            reps: null,
            durationSeconds: 45,
          },
        ],
      },
      {
        exerciseId: 'a4',
        name: 'Flexão',
        sets: [
          {
            id: 3,
            setNumber: 1,
            weightKg: 0,
            reps: 12,
            durationSeconds: null,
          },
        ],
      },
    ],
  })
})

test('normalizeRemoteWorkoutDetail converte respostas aninhadas e preserva fallback local', () => {
  const detail = normalizeRemoteWorkoutDetail(
    {
      workout: {
        id: 99,
        workout_type: 'B',
        week_number: 5,
        total_sets: 2,
        completed_at: '2026-12-21T12:00:00.000Z',
        duration_seconds: 900,
        exercises: [
          {
            id: 'b1',
            name: 'Suspensão na Barra',
            sets: [
              { id: 10, set_number: 1, duration_seconds: 25 },
              { id: 11, set_number: 2, duration_seconds: 30 },
            ],
          },
        ],
      },
    },
    { id: 3, remoteId: 99 }
  )

  assert.deepEqual(detail, {
    id: 3,
    remoteId: 99,
    workoutType: 'B',
    weekNumber: 5,
    totalSets: 2,
    completedAt: '2026-12-21T12:00:00.000Z',
    durationSeconds: 900,
    exercises: [
      {
        exerciseId: 'b1',
        name: 'Suspensão na Barra',
        sets: [
          {
            id: 10,
            setNumber: 1,
            weightKg: null,
            reps: null,
            durationSeconds: 25,
          },
          {
            id: 11,
            setNumber: 2,
            weightKg: null,
            reps: null,
            durationSeconds: 30,
          },
        ],
      },
    ],
  })
})

test('normalizeRemoteWorkoutDetail aceita lista plana de set_logs', () => {
  const detail = normalizeRemoteWorkoutDetail(
    {
      id: 12,
      workout_type: 'A',
      week_number: 2,
      total_sets: 1,
      completed_at: '2026-12-19T09:30:00.000Z',
      duration_seconds: 600,
      set_logs: [
        {
          id: 1,
          exercise_id: 'a4',
          exercise_name: 'Flexão de Braço',
          set_number: 1,
          weight_kg: 5,
          reps: 10,
          duration_seconds: null,
        },
      ],
    },
    { id: 8 }
  )

  assert.equal(detail.id, 8)
  assert.equal(detail.remoteId, 12)
  assert.equal(detail.exercises[0].name, 'Flexão de Braço')
  assert.deepEqual(detail.exercises[0].sets, [
    {
      id: 1,
      setNumber: 1,
      weightKg: 5,
      reps: 10,
      durationSeconds: null,
    },
  ])
})

test('hasCompleteSessionDetail exige séries para considerar o detalhe completo', () => {
  assert.equal(hasCompleteSessionDetail(null), false)
  assert.equal(hasCompleteSessionDetail({ totalSets: 2, exercises: [] }), false)
  assert.equal(
    hasCompleteSessionDetail({
      totalSets: 3,
      exercises: [{ sets: [{ setNumber: 1 }, { setNumber: 2 }] }],
    }),
    false
  )
  assert.equal(
    hasCompleteSessionDetail({
      totalSets: 2,
      exercises: [{ sets: [{ setNumber: 1 }] }, { sets: [{ setNumber: 1 }] }],
    }),
    true
  )
  assert.equal(
    hasCompleteSessionDetail({
      totalSets: null,
      exercises: [{ sets: [{ setNumber: 1 }] }],
    }),
    true
  )
})

test('pickRemoteSessionId usa apenas o id remoto sincronizado', () => {
  assert.equal(pickRemoteSessionId({ remote_id: 42 }), 42)
  assert.equal(pickRemoteSessionId({ remoteId: 0 }), 0)
  assert.equal(pickRemoteSessionId({ id: 1 }), null)
  assert.equal(pickRemoteSessionId(null), null)
})

test('formatSetMetrics exibe carga, repetições, tempo e fallback', () => {
  assert.equal(formatSetMetrics({ weightKg: 12.5, reps: 8 }), '12,5 kg × 8')
  assert.equal(formatSetMetrics({ durationSeconds: 45 }), '45s')
  assert.equal(
    formatSetMetrics({ weightKg: 10, reps: 12, durationSeconds: 30 }),
    '10 kg × 12 • 30s'
  )
  assert.equal(formatSetMetrics({ reps: 15 }), '15 reps')
  assert.equal(formatSetMetrics({ weight_kg: 20, reps: 6 }), '20 kg × 6')
  assert.equal(formatSetMetrics({}), 'Sem métricas')
})
