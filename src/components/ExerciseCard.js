import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Repeat,
  TrendingUp,
} from 'lucide-react-native'
import { Timer } from './Timer'
import { formatLastLog } from '../utils/exercise'
import { colors } from '../theme/colors'

export function ExerciseCard({
  exercise,
  completedSets = [],
  onToggleSet,
  setDetails = {},
  onChangeSetDetail,
  onTimerStart,
  onTimerEnd,
  lastLog,
  alternatives = [],
  onSwapAlternative,
  onOpenProgression,
}) {
  const [expanded, setExpanded] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  const exerciseKey = exercise.slotId ?? exercise.id
  const setsArray = Array.from({ length: exercise.sets }, (_, i) => i + 1)
  const isAllDone = completedSets.length === exercise.sets
  const isIsometric = exercise.type === 'isometric'
  const sortedCompletedSets = [...completedSets].sort((a, b) => a - b)
  const lastLogText = formatLastLog(lastLog)

  const fieldLabels = {
    weightKg: 'carga em kg',
    reps: 'repetições',
    durationSeconds: 'tempo em segundos',
  }

  const renderDetailInput = (setNumber, field, placeholder, keyboardType) => {
    const detail = setDetails[setNumber] || {}

    return (
      <TextInput
        style={styles.detailInput}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType}
        value={detail[field] === undefined ? '' : String(detail[field])}
        onChangeText={(value) =>
          onChangeSetDetail(exerciseKey, setNumber, field, value)
        }
        accessibilityLabel={`Série ${setNumber}: ${fieldLabels[field]}`}
      />
    )
  }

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
          {lastLogText && (
            <Text style={styles.lastLog} numberOfLines={1}>
              {lastLogText}
            </Text>
          )}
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

      {onOpenProgression && (
        <TouchableOpacity
          style={styles.progressionBtn}
          onPress={() => onOpenProgression(exercise)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Ver progressão de ${exercise.name}`}
        >
          <TrendingUp size={13} color={colors.primary} />
          <Text style={styles.progressionBtnText}>Ver progressão</Text>
        </TouchableOpacity>
      )}

      {alternatives.length > 0 && onSwapAlternative && (
        <View style={styles.alternativesSection}>
          <Text style={styles.alternativesLabel}>Alternativas</Text>
          <View style={styles.alternativesRow}>
            {alternatives.map((alternative) => {
              const isActive = alternative.id === exercise.id
              return (
                <TouchableOpacity
                  key={alternative.id}
                  style={[styles.altChip, isActive && styles.altChipActive]}
                  onPress={() => onSwapAlternative(exerciseKey, alternative)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Usar ${alternative.name} nesta sessão`}
                  accessibilityState={{ selected: isActive }}
                >
                  <Repeat
                    size={12}
                    color={isActive ? colors.background : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.altChipText,
                      isActive && styles.altChipTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {alternative.name}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      )}

      {isIsometric && (
        <Timer
          initialSeconds={exercise.targetSeconds}
          label="Tempo alvo da série"
          onStart={onTimerStart}
          onTimerEnd={onTimerEnd}
        />
      )}

      <View style={styles.setsRow}>
        {setsArray.map((setNumber) => {
          const done = completedSets.includes(setNumber)
          return (
            <TouchableOpacity
              key={setNumber}
              style={[styles.setButton, done && styles.setButtonDone]}
              onPress={() => onToggleSet(exerciseKey, setNumber)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Série ${setNumber} de ${exercise.name}`}
              accessibilityState={{ selected: done }}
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

      {sortedCompletedSets.length > 0 && onChangeSetDetail && (
        <TouchableOpacity
          style={styles.detailsToggle}
          onPress={() => setShowDetails((prev) => !prev)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            showDetails
              ? 'Ocultar detalhes das séries'
              : 'Registrar carga, repetições ou tempo das séries'
          }
        >
          <Text style={styles.detailsToggleText}>
            {showDetails
              ? 'Ocultar detalhes das séries'
              : 'Registrar carga, reps ou tempo'}
          </Text>
          {showDetails ? (
            <ChevronUp size={14} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={14} color={colors.textSecondary} />
          )}
        </TouchableOpacity>
      )}

      {showDetails && onChangeSetDetail && (
        <View style={styles.detailsList}>
          {sortedCompletedSets.map((setNumber) => (
            <View key={setNumber} style={styles.detailRow}>
              <Text style={styles.detailSet}>S{setNumber}</Text>
              {renderDetailInput(setNumber, 'weightKg', 'kg', 'decimal-pad')}
              {renderDetailInput(setNumber, 'reps', 'reps', 'number-pad')}
              {renderDetailInput(
                setNumber,
                'durationSeconds',
                'segundos',
                'number-pad'
              )}
            </View>
          ))}
        </View>
      )}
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
  lastLog: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  alternativesSection: {
    marginTop: 12,
    gap: 6,
  },
  progressionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.4)',
  },
  progressionBtnText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  alternativesLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  alternativesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  altChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: '100%',
  },
  altChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  altChipText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  altChipTextActive: {
    color: colors.textPrimary,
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
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 6,
  },
  detailsToggleText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  detailsList: {
    gap: 8,
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailSet: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    width: 24,
  },
  detailInput: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    color: colors.textPrimary,
    fontSize: 12,
  },
})
