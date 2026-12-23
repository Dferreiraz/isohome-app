import React, { useState, useEffect, useRef } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Timer, X, SkipForward } from 'lucide-react-native'
import { colors } from '../theme/colors'

const REST_OPTIONS = [30, 60, 90, 120]

export function RestTimerBar({
  restKey,
  seconds = 60,
  exerciseName,
  onDismiss,
  onTimerEnd,
  defaultRestSeconds = 60,
  onChangeDefaultRest,
}) {
  const insets = useSafeAreaInsets()
  const [secondsLeft, setSecondsLeft] = useState(seconds)
  const [prevRestKey, setPrevRestKey] = useState(restKey)
  const finishedRef = useRef(false)

  if (restKey !== prevRestKey) {
    setPrevRestKey(restKey)
    setSecondsLeft(seconds)
  }

  useEffect(() => {
    finishedRef.current = false
  }, [restKey])

  useEffect(() => {
    if (secondsLeft <= 0) return undefined

    const timeout = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => clearTimeout(timeout)
  }, [secondsLeft])

  useEffect(() => {
    if (secondsLeft > 0) {
      finishedRef.current = false
      return
    }

    if (finishedRef.current) return

    finishedRef.current = true
    if (onTimerEnd) onTimerEnd()
  }, [secondsLeft, onTimerEnd])

  const addSeconds = (amount) => {
    finishedRef.current = false
    setSecondsLeft((prev) => prev + amount)
  }

  const handleSelectDefault = (value) => {
    finishedRef.current = false
    setSecondsLeft(value)
    if (onChangeDefaultRest) onChangeDefaultRest(value)
  }

  const isFinished = secondsLeft === 0

  return (
    <View
      style={[
        styles.bar,
        isFinished && styles.barFinished,
        { bottom: 20 + insets.bottom },
      ]}
    >
      <View style={styles.mainRow}>
        <View style={styles.left}>
          <Timer
            size={20}
            color={isFinished ? colors.accent : colors.primary}
          />
          <View style={styles.info}>
            <Text style={styles.title}>
              {isFinished ? 'Descanso finalizado!' : 'Descanso'}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {exerciseName}
            </Text>
          </View>
        </View>

        <View style={styles.right}>
          <Text style={[styles.time, isFinished && styles.timeFinished]}>
            {secondsLeft}s
          </Text>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onDismiss}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Fechar cronômetro de descanso"
          >
            <X size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => addSeconds(15)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Adicionar 15 segundos de descanso"
        >
          <Text style={styles.controlText}>+15s</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => addSeconds(30)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Adicionar 30 segundos de descanso"
        >
          <Text style={styles.controlText}>+30s</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlButton, styles.skipButton]}
          onPress={onDismiss}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Pular descanso"
        >
          <SkipForward size={14} color={colors.textPrimary} />
          <Text style={styles.controlText}>Pular</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.settingsRow}>
        <Text style={styles.settingsLabel}>Descanso padrão</Text>
        <View style={styles.chipRow}>
          {REST_OPTIONS.map((value) => {
            const isActive = value === defaultRestSeconds
            return (
              <TouchableOpacity
                key={value}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => handleSelectDefault(value)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Descanso padrão de ${value} segundos`}
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[styles.chipText, isActive && styles.chipTextActive]}
                >
                  {value}s
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    elevation: 6,
  },
  barFinished: {
    borderColor: colors.accent,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  info: {
    flexShrink: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  time: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    minWidth: 42,
    textAlign: 'right',
  },
  timeFinished: {
    color: colors.accent,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  controlButton: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  skipButton: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderColor: colors.primary,
  },
  controlText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  settingsLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.textPrimary,
  },
})
