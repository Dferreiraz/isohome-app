import { useCallback, useState } from 'react'
import {
  getAppSettings,
  setDefaultRestSeconds,
  setSoundEnabled,
} from '../services/database'
import { useTimerFeedback } from './useTimerFeedback'

export function useAppSettings() {
  const [soundEnabled, setSoundEnabledState] = useState(true)
  const [defaultRestSeconds, setDefaultRestSecondsState] = useState(60)
  const notifyTimerEnd = useTimerFeedback(soundEnabled)

  const loadSettings = useCallback(async () => {
    const settings = await getAppSettings()
    setSoundEnabledState(settings.soundEnabled)
    setDefaultRestSecondsState(settings.defaultRestSeconds)
    return settings
  }, [])

  const toggleSound = useCallback(async () => {
    const nextValue = !soundEnabled
    setSoundEnabledState(nextValue)

    try {
      await setSoundEnabled(nextValue)
    } catch (error) {
      console.warn('Falha ao salvar a preferência de som', error)
      setSoundEnabledState(!nextValue)
    }
  }, [soundEnabled])

  const changeDefaultRest = useCallback(async (value) => {
    setDefaultRestSecondsState(value)

    try {
      await setDefaultRestSeconds(value)
    } catch (error) {
      console.warn('Falha ao salvar o descanso padrão', error)
    }
  }, [])

  return {
    soundEnabled,
    defaultRestSeconds,
    notifyTimerEnd,
    loadSettings,
    toggleSound,
    changeDefaultRest,
  }
}
