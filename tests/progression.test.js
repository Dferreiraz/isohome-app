import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeExerciseProgression,
  computePersonalRecords,
  formatProgressionValue,
  getProgressionMetricLabel,
} from '../src/utils/progression.js'

test('computeExerciseProgression calcula PR de carga e barras proporcionais', () => {
  const logs = [
    {
      sessionId: 2,
      completedAt: '2026-12-20T10:00:00.000Z',
      weightKg: 12,
      reps: 8,
    },
    {
      sessionId: 2,
      completedAt: '2026-12-20T10:00:00.000Z',
      weightKg: 10,
      reps: 10,
    },
    {
      sessionId: 1,
      completedAt: '2026-12-18T10:00:00.000Z',
      weightKg: 8,
      reps: 12,
    },
    {
      sessionId: 3,
      completedAt: '2026-12-22T10:00:00.000Z',
      reps: 15,
    },
  ]

  const progression = computeExerciseProgression(logs)

  assert.equal(progression.metric, 'weight')
  assert.equal(progression.maxValue, 12)
  assert.deepEqual(
    progression.entries.map(({ sessionId, value, barPercent, isPr }) => ({
      sessionId,
      value,
      barPercent,
      isPr,
    })),
    [
      { sessionId: 1, value: 8, barPercent: 67, isPr: false },
      { sessionId: 2, value: 12, barPercent: 100, isPr: true },
      { sessionId: 3, value: 0, barPercent: 0, isPr: false },
    ]
  )
  assert.deepEqual(progression.personalRecords, {
    maxWeight: 12,
    maxWeightReps: 8,
    maxWeightDate: '2026-12-20T10:00:00.000Z',
    maxReps: 15,
    maxRepsWeight: null,
    maxRepsDate: '2026-12-22T10:00:00.000Z',
    maxDurationSeconds: null,
    maxDurationDate: null,
  })
})

test('computeExerciseProgression prioriza tempo sustentado quando não há carga', () => {
  const logs = [
    {
      session_id: 'a',
      completed_at: '2026-12-18T10:00:00.000Z',
      duration_seconds: 30,
      reps: 10,
    },
    {
      session_id: 'b',
      completed_at: '2026-12-20T10:00:00.000Z',
      duration_seconds: 45,
      reps: 12,
    },
    {
      session_id: 'b',
      completed_at: '2026-12-20T10:00:00.000Z',
      duration_seconds: 40,
      reps: 15,
    },
  ]

  const progression = computeExerciseProgression(logs)

  assert.equal(progression.metric, 'duration')
  assert.equal(progression.personalRecords.maxDurationSeconds, 45)
  assert.equal(progression.personalRecords.maxReps, 15)
  assert.deepEqual(
    progression.entries.map((entry) => ({
      sessionId: entry.sessionId,
      maxDurationSeconds: entry.maxDurationSeconds,
      value: entry.value,
      barPercent: entry.barPercent,
      isPr: entry.isPr,
    })),
    [
      {
        sessionId: 'a',
        maxDurationSeconds: 30,
        value: 30,
        barPercent: 67,
        isPr: false,
      },
      {
        sessionId: 'b',
        maxDurationSeconds: 45,
        value: 45,
        barPercent: 100,
        isPr: true,
      },
    ]
  )
})

test('computeExerciseProgression usa repetições quando não há carga nem tempo', () => {
  const progression = computeExerciseProgression([
    { sessionId: 1, completedAt: '2026-12-18T10:00:00.000Z', reps: 10 },
    { sessionId: 2, completedAt: '2026-12-20T10:00:00.000Z', reps: 12 },
  ])

  assert.equal(progression.metric, 'reps')
  assert.equal(progression.personalRecords.maxReps, 12)
  assert.deepEqual(
    progression.entries.map((entry) => entry.value),
    [10, 12]
  )
  assert.equal(progression.entries[1].isPr, true)
  assert.equal(progression.entries[1].barPercent, 100)
})

test('computeExerciseProgression lida com histórico vazio', () => {
  assert.deepEqual(computeExerciseProgression([]), {
    metric: 'reps',
    maxValue: 0,
    entries: [],
    personalRecords: {
      maxWeight: null,
      maxWeightReps: null,
      maxWeightDate: null,
      maxReps: null,
      maxRepsWeight: null,
      maxRepsDate: null,
      maxDurationSeconds: null,
      maxDurationDate: null,
    },
  })
})

test('computePersonalRecords ignora métricas ausentes', () => {
  const records = computePersonalRecords([
    { weightKg: null, reps: 8, durationSeconds: null },
    { weight_kg: 14.5, reps: null, duration_seconds: 20 },
  ])

  assert.equal(records.maxWeight, 14.5)
  assert.equal(records.maxWeightReps, null)
  assert.equal(records.maxReps, 8)
  assert.equal(records.maxDurationSeconds, 20)
})

test('formatProgressionValue e getProgressionMetricLabel formatam a exibição', () => {
  assert.equal(formatProgressionValue(12.5, 'weight'), '12,5 kg')
  assert.equal(formatProgressionValue(45, 'duration'), '45s')
  assert.equal(formatProgressionValue(10, 'reps'), '10 reps')
  assert.equal(formatProgressionValue(null, 'weight'), '—')

  assert.equal(getProgressionMetricLabel('weight'), 'Carga')
  assert.equal(getProgressionMetricLabel('duration'), 'Tempo sustentado')
  assert.equal(getProgressionMetricLabel('reps'), 'Repetições')
})
