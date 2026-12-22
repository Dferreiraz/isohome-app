import { useCallback } from 'react'
import * as Haptics from 'expo-haptics'
import { useAudioPlayer } from 'expo-audio'

const timerEndSound = require('../../assets/sounds/timer-end.wav')

export function fireTimerHaptics() {
  Haptics.notificationAsync(
    Haptics.NotificationFeedbackType.Success
  ).catch(() => {})
  setTimeout(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }, 150)
}

export function useTimerFeedback(soundEnabled = true) {
  const player = useAudioPlayer(timerEndSound)

  return useCallback(() => {
    fireTimerHaptics()

    if (!soundEnabled) return

    async function replay() {
      try {
        await player.seekTo(0)
        player.play()
      } catch (error) {
        console.warn('Falha ao reproduzir o aviso sonoro', error)
      }
    }

    replay()
  }, [player, soundEnabled])
}
