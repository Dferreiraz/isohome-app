import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native'
import { Timer } from './Timer'
import { colors } from '../theme/colors'

export function ExerciseCard({ exercise, completedSets = [], onToggleSet }) {
  const [expanded, setExpanded] = useState(false)

  const setsArray = Array.from({ length: exercise.sets }, (_, i) => i + 1)
  const isAllDone = completedSets.length === exercise.sets
  const isIsometric = exercise.type === 'isometric'

  return (
    <View style={[styles.card, isAllDone && styles.cardDone]}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded((prev) => !prev)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                isIsometric ? styles.badgeIso : styles.badgeDyn,
              ]}
            >
              <Text style={styles.badgeText}>
                {isIsometric ? 'ISOMETRIA' : 'DINÂMICO'}
              </Text>
            </View>
            <Text style={styles.target}>
              {exercise.sets}x • {exercise.targetLabel}
            </Text>
          </View>
          <Text style={[styles.title, isAllDone && styles.titleDone]}>
            {exercise.name}
          </Text>
        </View>

        {expanded ? (
          <ChevronUp size={20} color={colors.textSecondary} />
        ) : (
          <ChevronDown size={20} color={colors.textSecondary} />
        )}
      </TouchableOpacity>

      {expanded && (
        <Text style={styles.instructions}>{exercise.instructions}</Text>
      )}

      {isIsometric && (
        <Timer
          initialSeconds={exercise.targetSeconds}
          label="Tempo alvo da série"
        />
      )}

      <View style={styles.setsRow}>
        {setsArray.map((setNumber) => {
          const done = completedSets.includes(setNumber)
          return (
            <TouchableOpacity
              key={setNumber}
              style={[styles.setButton, done && styles.setButtonDone]}
              onPress={() => onToggleSet(exercise.id, setNumber)}
              activeOpacity={0.8}
            >
              {done ? (
                <Check size={16} color={colors.textPrimary} />
              ) : (
                <Text style={styles.setButtonText}>S{setNumber}</Text>
              )}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardDone: {
    borderColor: colors.accent,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flex: 1,
    paddingRight: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeIso: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
  },
  badgeDyn: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  badgeText: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  target: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  titleDone: {
    color: colors.accent,
  },
  instructions: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
  setsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  setButton: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setButtonDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  setButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
})