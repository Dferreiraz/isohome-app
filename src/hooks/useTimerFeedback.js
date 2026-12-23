import { useCallback } from 'react'
import { useAudioPlayer } from 'expo-audio'
import { fireTimerHaptics } from '../services/feedback'

const timerEndSound = require('../../assets/sounds/timer-end.wav')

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
