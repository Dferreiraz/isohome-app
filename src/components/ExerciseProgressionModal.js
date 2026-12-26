import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Clock, Repeat, TrendingUp, Trophy, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../theme/colors'
import { formatDate } from '../utils/format'
import {
  computeExerciseProgression,
  formatProgressionValue,
  getProgressionMetricLabel,
} from '../utils/progression'

export function ExerciseProgressionModal({
  visible,
  exercise,
  logs = [],
  loading = false,
  error = null,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const progression = computeExerciseProgression(logs)
  const { personalRecords, entries, metric } = progression
  const exerciseName = exercise?.name ?? 'Exercício'

  const prCards = [
    {
      key: 'weight',
      label: 'Maior carga',
      icon: <Trophy size={14} color={colors.primary} />,
      value:
        personalRecords.maxWeight !== null
          ? `${formatProgressionValue(personalRecords.maxWeight, 'weight')}${
              personalRecords.maxWeightReps !== null
                ? ` × ${personalRecords.maxWeightReps}`
                : ''
            }`
          : '—',
    },
    {
      key: 'reps',
      label: 'Mais repetições',
      icon: <Repeat size={14} color={colors.accent} />,
      value: formatProgressionValue(personalRecords.maxReps, 'reps'),
    },
    {
      key: 'duration',
      label: 'Maior tempo',
      icon: <Clock size={14} color={colors.primary} />,
      value: formatProgressionValue(
        personalRecords.maxDurationSeconds,
        'duration'
      ),
    },
  ]

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <TrendingUp size={20} color={colors.primary} />
              <View style={styles.titleInfo}>
                <Text style={styles.title}>Progressão</Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {exerciseName}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Fechar progressão de ${exerciseName}`}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionLabel}>Recordes pessoais (PR)</Text>
          <View style={styles.prGrid}>
            {prCards.map((card) => (
              <View
                key={card.key}
                style={styles.prCard}
                accessible
                accessibilityLabel={`${card.label}: ${card.value}`}
              >
                <View style={styles.prHeader}>
                  {card.icon}
                  <Text style={styles.prLabel} numberOfLines={1}>
                    {card.label}
                  </Text>
                </View>
                <Text style={styles.prValue} numberOfLines={1}>
                  {card.value}
                </Text>
              </View>
            ))}
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.stateText}>
                Carregando evolução do exercício...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : entries.length === 0 ? (
            <View style={styles.stateBox}>
              <Text style={styles.emptyTitle}>Sem histórico ainda</Text>
              <Text style={styles.stateText}>
                Registre séries com carga, repetições ou tempo para acompanhar a
                sua evolução.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.listHeader}>
                <Text style={styles.sectionLabel}>
                  Evolução de {getProgressionMetricLabel(metric).toLowerCase()}
                </Text>
                <Text style={styles.listMeta}>
                  {entries.length} {entries.length === 1 ? 'sessão' : 'sessões'}
                </Text>
              </View>

              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
              >
                {entries.map((entry, index) => {
                  const dateLabel = entry.completedAt
                    ? formatDate(entry.completedAt)
                    : `Sessão ${index + 1}`
                  const valueLabel = formatProgressionValue(entry.value, metric)

                  return (
                    <View
                      key={`${entry.sessionId ?? 'session'}-${index}`}
                      style={styles.entry}
                      accessible
                      accessibilityLabel={`${dateLabel}: ${valueLabel}${
                        entry.isPr ? ', recorde pessoal' : ''
                      }`}
                    >
                      <View style={styles.entryHeader}>
                        <Text style={styles.entryDate} numberOfLines={1}>
                          {dateLabel}
                        </Text>
                        <View style={styles.entryValueRow}>
                          {entry.isPr && (
                            <View style={styles.prBadge}>
                              <Text style={styles.prBadgeText}>PR</Text>
                            </View>
                          )}
                          <Text style={styles.entryValue}>{valueLabel}</Text>
                        </View>
                      </View>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            { width: `${entry.barPercent}%` },
                            entry.isPr && styles.barFillPr,
                            entry.value > 0 &&
                              entry.barPercent < 4 &&
                              styles.barFillMin,
                          ]}
                        />
                      </View>
                    </View>
                  )
                })}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  titleInfo: {
    flexShrink: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  prGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  prCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  prHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  prLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    flexShrink: 1,
  },
  prValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  listMeta: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: 8,
    paddingBottom: 8,
  },
  entry: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryDate: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
  entryValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  prBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  prBadgeText: {
    color: colors.background,
    fontSize: 9,
    fontWeight: '800',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  barFillPr: {
    backgroundColor: colors.accent,
  },
  barFillMin: {
    minWidth: 4,
  },
  stateBox: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 8,
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
})
