import test from 'node:test'
import assert from 'node:assert/strict'
import { formatClock, formatDuration } from '../src/utils/format.js'

test('formatClock formata segundos como mm:ss', () => {
  assert.equal(formatClock(0), '00:00')
  assert.equal(formatClock(65), '01:05')
  assert.equal(formatClock(3599), '59:59')
  assert.equal(formatClock(3600), '60:00')
})

test('formatClock lida com valores inválidos ou negativos', () => {
  assert.equal(formatClock(-10), '00:00')
  assert.equal(formatClock(null), '00:00')
  assert.equal(formatClock('90'), '01:30')
})

test('formatDuration usa mm:ss abaixo de uma hora', () => {
  assert.equal(formatDuration(0), '00:00')
  assert.equal(formatDuration(59), '00:59')
  assert.equal(formatDuration(60), '01:00')
  assert.equal(formatDuration(3599), '59:59')
})

test('formatDuration usa horas e minutos a partir de uma hora', () => {
  assert.equal(formatDuration(3600), '1h 00min')
  assert.equal(formatDuration(3661), '1h 01min')
  assert.equal(formatDuration(7325), '2h 02min')
})

test('formatDuration arredonda e normaliza entradas', () => {
  assert.equal(formatDuration(90.6), '01:31')
  assert.equal(formatDuration('75'), '01:15')
  assert.equal(formatDuration(null), '00:00')
})
