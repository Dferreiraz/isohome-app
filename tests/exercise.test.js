import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterExercises,
  formatLastLog,
  toggleAlternative,
  validateExerciseInput,
} from '../src/utils/exercise.js'

test('formatLastLog exibe carga e repetições', () => {
  assert.equal(formatLastLog({ weightKg: 12, reps: 10 }), 'Último: 12 kg × 10')
  assert.equal(
    formatLastLog({ weightKg: 12.5, reps: 8 }),
    'Último: 12,5 kg × 8'
  )
})

test('formatLastLog exibe tempo sustentado', () => {
  assert.equal(formatLastLog({ durationSeconds: 45 }), 'Último: 45s')
  assert.equal(
    formatLastLog({ weightKg: 10, reps: 12, durationSeconds: 30 }),
    'Último: 10 kg × 12 • 30s'
  )
})

test('formatLastLog lida com métricas isoladas e ausentes', () => {
  assert.equal(formatLastLog({ weightKg: 20 }), 'Último: 20 kg')
  assert.equal(formatLastLog({ reps: 15 }), 'Último: 15 reps')
  assert.equal(formatLastLog({}), null)
  assert.equal(formatLastLog(null), null)
})

test('validateExerciseInput exige nome', () => {
  const result = validateExerciseInput({ name: '   ' })
  assert.equal(result.valid, false)
  assert.ok(result.errors.name)
})

test('validateExerciseInput valida séries padrão', () => {
  const result = validateExerciseInput({ name: 'Flexão', defaultSets: '0' })
  assert.equal(result.valid, false)
  assert.ok(result.errors.defaultSets)

  const valid = validateExerciseInput({ name: 'Flexão', defaultSets: '4' })
  assert.deepEqual(valid, { valid: true, errors: {} })
})

test('filterExercises busca por nome, grupo muscular e equipamento', () => {
  const exercises = [
    {
      id: '1',
      name: 'Flexão',
      muscleGroup: 'Peito',
      equipment: 'Peso corporal',
    },
    { id: '2', name: 'Remada', muscleGroup: 'Costas', equipment: 'Halteres' },
  ]

  assert.deepEqual(
    filterExercises(exercises, 'flex').map((item) => item.id),
    ['1']
  )
  assert.deepEqual(
    filterExercises(exercises, 'halteres').map((item) => item.id),
    ['2']
  )
  assert.deepEqual(
    filterExercises(exercises, 'costas').map((item) => item.id),
    ['2']
  )
  assert.equal(filterExercises(exercises, '').length, 2)
})

test('toggleAlternative adiciona e remove sem duplicar', () => {
  assert.deepEqual(toggleAlternative([], 'a1'), ['a1'])
  assert.deepEqual(toggleAlternative(['a1'], 'b1'), ['a1', 'b1'])
  assert.deepEqual(toggleAlternative(['a1', 'b1'], 'a1'), ['b1'])
  assert.deepEqual(toggleAlternative(['a1'], null), ['a1'])
})
