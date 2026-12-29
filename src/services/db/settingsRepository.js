import { getDb } from './connection'

export async function getCycleState() {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync(
      'SELECT current_week, last_workout FROM app_state WHERE id = 1'
    )
    return row || { current_week: 1, last_workout: null }
  } catch (error) {
    console.error('Falha ao ler o estado do ciclo', error)
    throw error
  }
}

export async function getAppSettings() {
  try {
    const db = await getDb()
    const row = await db.getFirstAsync(
      `SELECT sound_enabled, default_rest_seconds, display_name,
              onboarding_completed, active_routine_id
         FROM app_state WHERE id = 1`
    )

    return {
      soundEnabled: row ? row.sound_enabled !== 0 : true,
      defaultRestSeconds: row?.default_rest_seconds ?? 60,
      displayName: row?.display_name ?? null,
      onboardingCompleted: row?.onboarding_completed === 1,
      activeRoutineId: row?.active_routine_id ?? null,
    }
  } catch (error) {
    console.error('Falha ao ler as preferências do app', error)
    throw error
  }
}

export async function setSoundEnabled(enabled) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE app_state SET sound_enabled = ? WHERE id = 1', [
      enabled ? 1 : 0,
    ])
  } catch (error) {
    console.error('Falha ao salvar a preferência de som', error)
    throw error
  }
}

export async function setDefaultRestSeconds(seconds) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE app_state SET default_rest_seconds = ? WHERE id = 1',
      [seconds]
    )
  } catch (error) {
    console.error('Falha ao salvar o descanso padrão', error)
    throw error
  }
}

export async function updateCurrentWeek(week) {
  try {
    const db = await getDb()
    await db.runAsync('UPDATE app_state SET current_week = ? WHERE id = 1', [
      week,
    ])
  } catch (error) {
    console.error('Falha ao atualizar a semana atual', error)
    throw error
  }
}

export async function setDisplayName(name) {
  try {
    const db = await getDb()
    const value =
      name === null || name === undefined ? null : String(name).trim()
    await db.runAsync('UPDATE app_state SET display_name = ? WHERE id = 1', [
      value || null,
    ])
  } catch (error) {
    console.error('Falha ao salvar o nome de exibição', error)
    throw error
  }
}

export async function setOnboardingCompleted(completed) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE app_state SET onboarding_completed = ? WHERE id = 1',
      [completed ? 1 : 0]
    )
  } catch (error) {
    console.error('Falha ao salvar o estado do onboarding', error)
    throw error
  }
}

export async function setActiveRoutineId(id) {
  try {
    const db = await getDb()
    await db.runAsync(
      'UPDATE app_state SET active_routine_id = ? WHERE id = 1',
      [id || null]
    )
  } catch (error) {
    console.error('Falha ao salvar a ficha ativa', error)
    throw error
  }
}
