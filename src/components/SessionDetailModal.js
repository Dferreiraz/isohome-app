import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Dumbbell,
  X,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../theme/colors'
import { formatDate, formatDuration } from '../utils/format'
import { formatWorkoutTitle } from '../utils/routine'
import { buildSessionDetail, formatSetMetrics } from '../utils/sessionDetail'

export function SessionDetailModal({
  visible,
  session,
  detail,
  loading = false,
  error = null,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const info = detail ?? buildSessionDetail(session ?? {}, [])
  const exercises = detail?.exercises ?? []
  const hasDuration =
    info.durationSeconds !== null && info.durationSeconds !== undefined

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
              <ClipboardList size={20} color={colors.primary} />
              <View style={styles.titleInfo}>
                <Text style={styles.title}>Detalhes do treino</Text>
                <Text style={styles.subtitle}>
                  {formatWorkoutTitle(info.workoutType)} • Semana{' '}
                  {info.weekNumber ?? '—'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fechar detalhes da sessão"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.summaryGrid}>
            <View
              style={styles.summaryCard}
              accessible
              accessibilityLabel={`Data: ${
                info.completedAt ? formatDate(info.completedAt) : 'indisponível'
              }`}
            >
              <Calendar size={14} color={colors.textSecondary} />
              <Text style={styles.summaryLabel}>Data</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {info.completedAt ? formatDate(info.completedAt) : '—'}
              </Text>
            </View>
            <View
              style={styles.summaryCard}
              accessible
              accessibilityLabel={`Semana: ${
                info.weekNumber ?? 'indisponível'
              }`}
            >
              <CheckCircle2 size={14} color={colors.accent} />
              <Text style={styles.summaryLabel}>Semana</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {info.weekNumber !== null && info.weekNumber !== undefined
                  ? `Semana ${info.weekNumber}`
                  : '—'}
              </Text>
            </View>
            <View
              style={styles.summaryCard}
              accessible
              accessibilityLabel={`Duração: ${
                hasDuration
                  ? formatDuration(info.durationSeconds)
                  : 'indisponível'
              }`}
            >
              <Clock size={14} color={colors.primary} />
              <Text style={styles.summaryLabel}>Duração</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {hasDuration ? formatDuration(info.durationSeconds) : '—'}
              </Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.stateText}>
                Carregando detalhes da sessão...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
            >
              {exercises.length === 0 ? (
                <View style={styles.stateBox}>
                  <Text style={styles.emptyTitle}>Séries não disponíveis</Text>
                  <Text style={styles.stateText}>
                    Não há séries detalhadas registradas para esta sessão.
                  </Text>
                </View>
              ) : (
                exercises.map((exercise, index) => (
                  <View
                    key={`${exercise.exerciseId ?? 'exercise'}-${index}`}
                    style={styles.exerciseBlock}
                    accessible
                    accessibilityLabel={`${exercise.name}, ${exercise.sets.length} séries registradas`}
                  >
                    <View style={styles.exerciseHeader}>
                      <View style={styles.exerciseTitleRow}>
                        <Dumbbell size={14} color={colors.accent} />
                        <Text style={styles.exerciseName}>{exercise.name}</Text>
                      </View>
                      <Text style={styles.exerciseCount}>
                        {exercise.sets.length}{' '}
                        {exercise.sets.length === 1 ? 'série' : 'séries'}
                      </Text>
                    </View>

                    {exercise.sets.map((set, setIndex) => {
                      const metrics = formatSetMetrics(set)
                      return (
                        <View
                          key={set.id ?? `${set.setNumber}-${setIndex}`}
                          style={styles.setRow}
                          accessible
                          accessibilityLabel={`Série ${set.setNumber}: ${metrics}`}
                        >
                          <View style={styles.setBadge}>
                            <Text style={styles.setBadgeText}>
                              S{set.setNumber}
                            </Text>
                          </View>
                          <Text style={styles.setMetrics}>{metrics}</Text>
                        </View>
                      )
                    })}
                  </View>
                ))
              )}
            </ScrollView>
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
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  summaryLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 8,
  },
  exerciseBlock: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  exerciseTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  exerciseName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  exerciseCount: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  setBadge: {
    minWidth: 30,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  setBadgeText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  setMetrics: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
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
