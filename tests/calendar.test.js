import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMonthCells,
  getCalendarMonth,
  getWorkoutDays,
  shiftMonth,
} from '../src/utils/calendar.js'

function isoOf(year, month, day) {
  return new Date(year, month, day, 12).toISOString()
}

test('shiftMonth navega para frente, para trás e entre anos', () => {
  assert.deepEqual(shiftMonth({ year: 2026, month: 0 }, -1), {
    year: 2025,
    month: 11,
  })
  assert.deepEqual(shiftMonth({ year: 2026, month: 11 }, 1), {
    year: 2027,
    month: 0,
  })
  assert.deepEqual(shiftMonth({ year: 2026, month: 5 }, 12), {
    year: 2027,
    month: 5,
  })
})

test('getCalendarMonth usa a sessão mais recente ou a data de fallback', () => {
  const sessions = [
    { completed_at: isoOf(2026, 1, 5) },
    { completed_at: isoOf(2025, 11, 20) },
  ]

  assert.deepEqual(getCalendarMonth(sessions), { year: 2026, month: 1 })
  assert.deepEqual(getCalendarMonth([], new Date(2026, 4, 10)), {
    year: 2026,
    month: 4,
  })
})

test('getWorkoutDays marca apenas os dias do mês de referência', () => {
  const sessions = [
    { completed_at: isoOf(2026, 0, 15) },
    { completed_at: isoOf(2026, 1, 2) },
    { completed_at: isoOf(2026, 0, 15) },
  ]

  assert.deepEqual(
    [...getWorkoutDays(sessions, { year: 2026, month: 0 })],
    [15]
  )
  assert.deepEqual([...getWorkoutDays(sessions, { year: 2026, month: 1 })], [2])
  assert.equal(getWorkoutDays(sessions, { year: 2026, month: 2 }).size, 0)
})

test('buildMonthCells posiciona o primeiro dia após os espaços vazios', () => {
  // Janeiro de 2026 começa numa quinta-feira (índice 4).
  const january = buildMonthCells(2026, 0)
  assert.equal(january.length, 35)
  assert.deepEqual(january.slice(0, 4), [null, null, null, null])
  assert.equal(january[4], 1)
  assert.equal(january[january.length - 1], 31)
})

test('buildMonthCells respeita anos bissextos', () => {
  const february = buildMonthCells(2024, 1)
  assert.ok(february.includes(29))
  assert.equal(february.filter((day) => day !== null).length, 29)
})
