import { useEffect, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Clock } from 'lucide-react-native'
import { formatClock } from '../utils/format'
import { colors } from '../theme/colors'

function getElapsedSeconds(startedAt) {
  return Math.floor((Date.now() - startedAt) / 1000)
}

export function SessionTimer({ startedAt }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    getElapsedSeconds(startedAt)
  )

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(getElapsedSeconds(startedAt))
    }, 1000)

    return () => clearInterval(interval)
  }, [startedAt])

  return (
    <View
      style={styles.sessionTimer}
      accessible
      accessibilityLabel={`Duração da sessão: ${formatClock(elapsedSeconds)}`}
    >
      <Clock size={12} color={colors.accent} />
      <Text style={styles.sessionTimerText}>{formatClock(elapsedSeconds)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  sessionTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sessionTimerText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
})
