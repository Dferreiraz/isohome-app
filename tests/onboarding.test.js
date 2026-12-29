import test from 'node:test'
import assert from 'node:assert/strict'
import {
  planLegacyOnboardingMigration,
  shouldShowOnboarding,
} from '../src/utils/onboarding.js'

test('instalação limpa (0 sessões) não conclui onboarding automaticamente', () => {
  const plan = planLegacyOnboardingMigration({
    workoutSessionsCount: 0,
    setLogsCount: 0,
    routineCount: 0,
  })

  assert.deepEqual(plan, {
    hasWorkoutHistory: false,
    shouldSeedDefaultRoutines: false,
    shouldMarkOnboardingCompleted: false,
  })
  assert.equal(shouldShowOnboarding({ onboardingCompleted: false }), true)
})

test('histórico de treinos existente pula o onboarding e semeia Treino A/B', () => {
  const plan = planLegacyOnboardingMigration({
    workoutSessionsCount: 1,
    setLogsCount: 0,
    routineCount: 0,
  })

  assert.deepEqual(plan, {
    hasWorkoutHistory: true,
    shouldSeedDefaultRoutines: true,
    shouldMarkOnboardingCompleted: true,
  })
  assert.equal(shouldShowOnboarding({ onboardingCompleted: true }), false)
})

test('set_logs existente também conta como histórico real do usuário', () => {
  const plan = planLegacyOnboardingMigration({
    workoutSessionsCount: 0,
    setLogsCount: 3,
    routineCount: 0,
  })

  assert.equal(plan.hasWorkoutHistory, true)
  assert.equal(plan.shouldSeedDefaultRoutines, true)
  assert.equal(plan.shouldMarkOnboardingCompleted, true)
})

test('não sobrescreve rotinas já existentes ao migrar usuário com histórico', () => {
  const plan = planLegacyOnboardingMigration({
    workoutSessionsCount: 2,
    setLogsCount: 8,
    routineCount: 1,
  })

  assert.equal(plan.hasWorkoutHistory, true)
  assert.equal(plan.shouldSeedDefaultRoutines, false)
  assert.equal(plan.shouldMarkOnboardingCompleted, true)
})

test('onboarding não aparece enquanto o estado está carregando ou com login aberto', () => {
  assert.equal(shouldShowOnboarding({ onboardingCompleted: null }), false)
  assert.equal(
    shouldShowOnboarding({ onboardingCompleted: false, authVisible: true }),
    false
  )
})
