import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_ROUTINE_IDS,
  buildDefaultRoutines,
  buildRoutineSessionExercises,
  createRoutineItemFromExercise,
  formatWorkoutTitle,
  getActiveRoutine,
  getNextRoutine,
  getRoutineStats,
  getRoutineWorkoutType,
  moveItem,
  moveRoutineExercise,
  normalizeRoutineExercises,
  parseTargetSeconds,
  sortRoutineExercises,
  sortRoutines,
  validateRoutineInput,
} from '../src/utils/routine.js'

test('validateRoutineInput exige nome e lista válida de exercícios', () => {
  const missingName = validateRoutineInput({ name: '   ' })
  assert.equal(missingName.valid, false)
  assert.ok(missingName.errors.name)

  const invalidList = validateRoutineInput({
    name: 'Peito e Tríceps',
    exercises: 'a4',
  })
  assert.equal(invalidList.valid, false)
  assert.ok(invalidList.errors.exercises)

  const valid = validateRoutineInput({
    name: 'Peito e Tríceps',
    description: 'Treino de empurrar',
    exercises: [{ exerciseId: 'a4', sets: 4, repsOrTime: '12' }],
  })
  assert.deepEqual(valid, { valid: true, errors: {} })
})

test('normalizeRoutineExercises limpa, deduplica e reordena os itens', () => {
  const normalized = normalizeRoutineExercises([
    { exerciseId: 'a4', sets: '4', repsOrTime: ' 10 a 12 reps ' },
    { exercise_id: 'a4', sets: 2, reps_or_time: '8' },
    { exerciseId: 'a1', sets: 0, repsOrTime: '  ' },
    { exerciseId: '' },
    { id: 'b1', sets: 4, repsOrTime: '25 a 45s' },
  ])

  assert.deepEqual(normalized, [
    {
      exerciseId: 'a4',
      sortOrder: 0,
      sets: 4,
      repsOrTime: '10 a 12 reps',
    },
    { exerciseId: 'a1', sortOrder: 1, sets: null, repsOrTime: null },
    { exerciseId: 'b1', sortOrder: 2, sets: 4, repsOrTime: '25 a 45s' },
  ])
})

test('sortRoutines e sortRoutineExercises ordenam sem mutar as listas', () => {
  const routines = [
    { id: 'c', name: 'Pernas', sortOrder: 2 },
    { id: 'a', name: 'Peito', sortOrder: 0 },
    { id: 'b', name: 'Costas', sortOrder: 1 },
    { id: 'd', name: 'Core', sortOrder: 1 },
  ]
  const original = routines.map((item) => item.id)

  assert.deepEqual(
    sortRoutines(routines).map((item) => item.id),
    ['a', 'd', 'b', 'c']
  )
  assert.deepEqual(
    routines.map((item) => item.id),
    original
  )

  const exercises = [
    { exerciseId: 'b1', sortOrder: 1 },
    { exerciseId: 'a4', sortOrder: 0 },
    { exerciseId: 'a1', sortOrder: 0 },
  ]
  assert.deepEqual(
    sortRoutineExercises(exercises).map((item) => item.exerciseId),
    ['a1', 'a4', 'b1']
  )
})

test('moveItem e moveRoutineExercise reordenam itens com segurança', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b'])
  assert.deepEqual(moveItem(['a', 'b'], 0, 5), ['a', 'b'])
  assert.deepEqual(moveItem(['a', 'b'], -1, 1), ['a', 'b'])

  assert.deepEqual(moveRoutineExercise(['a', 'b', 'c'], 1, -1), ['b', 'a', 'c'])
  assert.deepEqual(moveRoutineExercise(['a', 'b', 'c'], 1, 1), ['a', 'c', 'b'])
})

test('buildDefaultRoutines cria Treino A e Treino B a partir de workouts', () => {
  const routines = buildDefaultRoutines()

  assert.equal(routines.length, 2)
  assert.deepEqual(
    routines.map((routine) => routine.id),
    [DEFAULT_ROUTINE_IDS.A, DEFAULT_ROUTINE_IDS.B]
  )
  assert.equal(routines[0].name, 'Treino A')
  assert.equal(routines[0].description, 'Pernas, Core e Empurrar')
  assert.equal(routines[0].exercises.length, 7)
  assert.deepEqual(routines[0].exercises[0], {
    exerciseId: 'a1',
    sortOrder: 0,
    sets: 4,
    repsOrTime: '25 a 45s',
  })
  assert.equal(routines[1].exercises[0].exerciseId, 'b1')
})

test('buildRoutineSessionExercises mapeia ficha customizada e alternativas', () => {
  const routine = {
    id: 'routine-1',
    name: 'Peito e Tríceps',
    exercises: [
      {
        exerciseId: 'a4',
        sortOrder: 0,
        name: 'Flexão de Braço',
        sets: 4,
        repsOrTime: '8 a 15 reps',
        isIsometric: false,
        notes: 'Desça devagar',
      },
      {
        exerciseId: 'a1',
        sortOrder: 1,
        sets: 3,
        repsOrTime: '40s',
        isIsometric: true,
      },
    ],
  }

  const session = buildRoutineSessionExercises(routine, {
    a4: {
      id: 'b3',
      name: 'Remada Curvada com Halteres',
      defaultSets: 3,
      defaultRepsOrTime: '12 a 15 reps',
      isIsometric: false,
      notes: 'Puxe os cotovelos para trás',
    },
  })

  assert.equal(session.length, 2)
  assert.equal(session[0].id, 'b3')
  assert.equal(session[0].slotId, 'a4')
  assert.equal(session[0].name, 'Remada Curvada com Halteres')
  assert.equal(session[0].sets, 3)
  assert.equal(session[0].targetLabel, '12 a 15 reps')
  assert.equal(session[0].type, 'dynamic')
  assert.equal(session[0].instructions, 'Puxe os cotovelos para trás')
  assert.equal(session[0].restSeconds, 60)

  assert.equal(session[1].id, 'a1')
  assert.equal(session[1].type, 'isometric')
  assert.equal(session[1].targetSeconds, 40)
  assert.equal(
    session[1].instructions,
    'Costas totalmente encostadas na parede, coxas paralelas ao chão (90°). Respire o tempo todo. Quando passar de 45s fácil, apoie os 2 halteres de 5 kg nas coxas ou a mochila.'
  )
})

test('parseTargetSeconds extrai o primeiro número e usa fallback', () => {
  assert.equal(parseTargetSeconds('25 a 45s'), 25)
  assert.equal(parseTargetSeconds('30'), 30)
  assert.equal(parseTargetSeconds('', 45), 45)
  assert.equal(parseTargetSeconds('sem número', 0), 30)
})

test('getNextRoutine alterna entre fichas ativas em ciclo', () => {
  const routines = [
    { id: 'b', name: 'Treino B', sortOrder: 1, isArchived: false },
    { id: 'a', name: 'Treino A', sortOrder: 0, isArchived: false },
    { id: 'c', name: 'Arquivada', sortOrder: 2, isArchived: true },
  ]

  assert.equal(getNextRoutine(routines, 'a').id, 'b')
  assert.equal(getNextRoutine(routines, 'b').id, 'a')
  assert.equal(getNextRoutine(routines, 'inexistente').id, 'a')
  assert.equal(getNextRoutine([], 'a'), null)
})

test('getActiveRoutine prioriza a ficha ativa e cai para a primeira ativa', () => {
  const routines = [
    { id: 'b', name: 'B', sortOrder: 1, isArchived: false },
    { id: 'a', name: 'A', sortOrder: 0, isArchived: false },
    { id: 'c', name: 'C', sortOrder: 2, isArchived: true },
  ]

  assert.equal(getActiveRoutine(routines, 'b').id, 'b')
  assert.equal(getActiveRoutine(routines, 'c').id, 'a')
  assert.equal(getActiveRoutine(routines, 'nao-existe').id, 'a')
  assert.equal(getActiveRoutine([], 'a'), null)
})

test('getRoutineWorkoutType e formatWorkoutTitle preservam compatibilidade', () => {
  assert.equal(
    getRoutineWorkoutType({ id: DEFAULT_ROUTINE_IDS.A, name: 'Pernas' }),
    'A'
  )
  assert.equal(
    getRoutineWorkoutType({ id: DEFAULT_ROUTINE_IDS.B, name: 'Costas' }),
    'B'
  )
  assert.equal(
    getRoutineWorkoutType({ id: 'r1', name: 'Peito e Tríceps' }),
    'Peito e Tríceps'
  )

  assert.equal(formatWorkoutTitle('A'), 'Treino A')
  assert.equal(formatWorkoutTitle('B'), 'Treino B')
  assert.equal(formatWorkoutTitle('Peito e Tríceps'), 'Treino Peito e Tríceps')
  assert.equal(formatWorkoutTitle('Treino de Pernas'), 'Treino de Pernas')
  assert.equal(formatWorkoutTitle(null), 'Treino')
})

test('getRoutineStats e createRoutineItemFromExercise apoiam o gerenciador', () => {
  assert.deepEqual(
    getRoutineStats({
      exercises: [{ sets: 4 }, { sets: '3' }, { sets: null, defaultSets: 2 }],
    }),
    { exerciseCount: 3, totalSets: 9 }
  )
  assert.deepEqual(getRoutineStats({}), {
    exerciseCount: 0,
    totalSets: 0,
  })

  assert.deepEqual(
    createRoutineItemFromExercise({
      id: 'a1',
      name: 'Cadeira Invisível na Parede',
      defaultSets: 4,
      defaultRepsOrTime: '30',
      isIsometric: true,
      notes: 'Respire',
    }),
    {
      exerciseId: 'a1',
      name: 'Cadeira Invisível na Parede',
      sets: '4',
      repsOrTime: '30',
      isIsometric: true,
      notes: 'Respire',
    }
  )
})
