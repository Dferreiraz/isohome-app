import React, { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { Timer, X, Plus } from 'lucide-react-native'
import { colors } from '../theme/colors'

export function RestTimerBar({ restKey, seconds = 60, exerciseName, onDismiss }) {
  const insets = useSafeAreaInsets()
  const [secondsLeft, setSecondsLeft] = useState(seconds)
  const [prevRestKey, setPrevRestKey] = useState(restKey)

  if (restKey !== prevRestKey) {
    setPrevRestKey(restKey)
    setSecondsLeft(seconds)
  }

  useEffect(() => {
    if (secondsLeft <= 0) return

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [secondsLeft])

  const isFinished = secondsLeft === 0

  return (
    <View
      style={[
        styles.bar,
        isFinished && styles.barFinished,
        { bottom: 20 + insets.bottom },
      ]}
    >
      <View style={styles.left}>
        <Timer
          size={20}
          color={isFinished ? colors.accent : colors.primary}
        />
        <View>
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

        {!isFinished && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setSecondsLeft((prev) => prev + 15)}
            activeOpacity={0.8}
          >
            <Plus size={16} color={colors.textPrimary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.iconButton}
          onPress={onDismiss}
          activeOpacity={0.8}
        >
          <X size={16} color={colors.textSecondary} />
        </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
  },
  barFinished: {
    borderColor: colors.accent,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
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
})