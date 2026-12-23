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
      'SELECT sound_enabled, default_rest_seconds FROM app_state WHERE id = 1'
    )

    return {
      soundEnabled: row ? row.sound_enabled !== 0 : true,
      defaultRestSeconds: row?.default_rest_seconds ?? 60,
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
