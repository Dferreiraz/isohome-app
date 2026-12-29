function toCount(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

export function planLegacyOnboardingMigration({
  workoutSessionsCount = 0,
  setLogsCount = 0,
  routineCount = 0,
} = {}) {
  const hasWorkoutHistory =
    toCount(workoutSessionsCount) > 0 || toCount(setLogsCount) > 0

  return {
    hasWorkoutHistory,
    shouldSeedDefaultRoutines: hasWorkoutHistory && toCount(routineCount) === 0,
    shouldMarkOnboardingCompleted: hasWorkoutHistory,
  }
}

export function shouldShowOnboarding({
  onboardingCompleted,
  authVisible = false,
} = {}) {
  return onboardingCompleted === false && !authVisible
}
