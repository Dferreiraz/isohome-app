import test from 'node:test'
import assert from 'node:assert/strict'
import { toNullableInteger, toNullableNumber } from '../src/utils/metrics.js'

test('toNullableNumber converte números e aceita vírgula decimal', () => {
  assert.equal(toNullableNumber('10'), 10)
  assert.equal(toNullableNumber('10,5'), 10.5)
  assert.equal(toNullableNumber(7.2), 7.2)
})

test('toNullableNumber devolve null para valores vazios ou inválidos', () => {
  assert.equal(toNullableNumber(null), null)
  assert.equal(toNullableNumber(undefined), null)
  assert.equal(toNullableNumber(''), null)
  assert.equal(toNullableNumber('abc'), null)
})

test('toNullableInteger arredonda valores válidos', () => {
  assert.equal(toNullableInteger('10.6'), 11)
  assert.equal(toNullableInteger('10,4'), 10)
  assert.equal(toNullableInteger(8), 8)
})

test('toNullableInteger devolve null quando não há número', () => {
  assert.equal(toNullableInteger(null), null)
  assert.equal(toNullableInteger(''), null)
  assert.equal(toNullableInteger('abc'), null)
})
