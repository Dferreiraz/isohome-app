import React, { useState, useEffect, useRef } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Play, Pause, RotateCcw } from 'lucide-react-native'
import { colors } from '../theme/colors'

export function Timer({
  initialSeconds,
  label = 'Cronômetro',
  onComplete,
  onStart,
  onTimerEnd,
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const [prevInitialSeconds, setPrevInitialSeconds] = useState(initialSeconds)
  const finishedRef = useRef(false)

  if (initialSeconds !== prevInitialSeconds) {
    setPrevInitialSeconds(initialSeconds)
    setSecondsLeft(initialSeconds)
    setIsRunning(false)
  }

  useEffect(() => {
    finishedRef.current = false
  }, [initialSeconds])

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) return undefined

    const timeout = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => clearTimeout(timeout)
  }, [isRunning, secondsLeft])

  useEffect(() => {
    if (secondsLeft > 0) {
      finishedRef.current = false
      return
    }

    if (!isRunning || finishedRef.current) return

    finishedRef.current = true
    setIsRunning(false)
    if (onTimerEnd) onTimerEnd()
    if (onComplete) onComplete()
  }, [secondsLeft, isRunning, onComplete, onTimerEnd])

  const handleToggle = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(initialSeconds)
      finishedRef.current = false
    }

    if (!isRunning && onStart) onStart()
    setIsRunning((prev) => !prev)
  }

  const handleReset = () => {
    setIsRunning(false)
    setSecondsLeft(initialSeconds)
    finishedRef.current = false
  }

  const isFinished = secondsLeft === 0

  return (
    <View style={[styles.container, isFinished && styles.containerFinished]}>
      <View>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.time, isFinished && styles.timeFinished]}>
          {secondsLeft}s
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.button,
            isRunning ? styles.buttonPause : styles.buttonPlay,
          ]}
          onPress={handleToggle}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            isRunning ? 'Pausar cronômetro' : 'Iniciar cronômetro'
          }
        >
          {isRunning ? (
            <Pause size={18} color={colors.textPrimary} />
          ) : (
            <Play size={18} color={colors.textPrimary} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.buttonReset}
          onPress={handleReset}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Reiniciar cronômetro"
        >
          <RotateCcw size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 12,
  },
  containerFinished: {
    borderColor: colors.accent,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  time: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timeFinished: {
    color: colors.accent,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPlay: {
    backgroundColor: colors.primary,
  },
  buttonPause: {
    backgroundColor: colors.accent,
  },
  buttonReset: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
})
