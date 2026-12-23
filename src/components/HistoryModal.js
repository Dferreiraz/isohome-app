import { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  StyleSheet,
} from 'react-native'
import {
  X,
  Calendar,
  CheckCircle2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MonthlyCalendar } from './MonthlyCalendar'
import { getCalendarMonth, shiftMonth } from '../utils/calendar'
import { formatDate, formatDuration } from '../utils/format'
import { colors } from '../theme/colors'

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export function HistoryModal({
  visible,
  sessions = [],
  onClose,
  onClearHistory,
}) {
  const insets = useSafeAreaInsets()
  const [monthOffset, setMonthOffset] = useState(0)
  const calendarMonth = shiftMonth(getCalendarMonth(sessions), monthOffset)

  const handleClose = () => {
    setMonthOffset(0)
    onClose()
  }

  const handleClearPress = () => {
    Alert.alert(
      'Limpar histórico?',
      'Todas as sessões salvas serão apagadas e o ciclo será reiniciado na Semana 1.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: () => {
            setMonthOffset(0)
            onClearHistory()
          },
        },
      ]
    )
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Calendar size={20} color={colors.primary} />
              <Text style={styles.title}>Histórico de Treinos</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fechar histórico"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {sessions.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                Nenhum treino finalizado ainda.
              </Text>
              <Text style={styles.emptySub}>
                Complete suas séries e toque em &quot;Finalizar Treino&quot;.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.calendarHeader}>
                <TouchableOpacity
                  style={styles.monthBtn}
                  onPress={() => setMonthOffset((prev) => prev - 1)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Mês anterior"
                >
                  <ChevronLeft size={16} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.calendarTitle}>
                  {MONTH_NAMES[calendarMonth.month]} {calendarMonth.year}
                </Text>
                <TouchableOpacity
                  style={styles.monthBtn}
                  onPress={() => setMonthOffset((prev) => prev + 1)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Próximo mês"
                >
                  <ChevronRight size={16} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <MonthlyCalendar sessions={sessions} reference={calendarMonth} />

              <FlatList
                data={sessions}
                keyExtractor={(item) => String(item.id)}
                style={styles.listView}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => (
                  <View
                    style={styles.item}
                    accessible
                    accessibilityLabel={`Treino ${item.workout_type}, semana ${item.week_number}, ${item.total_sets} séries, concluído em ${formatDate(item.completed_at)}`}
                  >
                    <View style={styles.itemLeft}>
                      <CheckCircle2 size={18} color={colors.accent} />
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemTitle}>
                          Treino {item.workout_type} • Semana {item.week_number}
                        </Text>
                        <Text style={styles.itemDate}>
                          {formatDate(item.completed_at)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.itemRight}>
                      <Text style={styles.itemSets}>
                        {item.total_sets} séries
                      </Text>
                      {item.duration_seconds !== null &&
                        item.duration_seconds !== undefined && (
                          <View style={styles.itemDuration}>
                            <Clock size={11} color={colors.textSecondary} />
                            <Text style={styles.itemDurationText}>
                              {formatDuration(item.duration_seconds)}
                            </Text>
                          </View>
                        )}
                    </View>
                  </View>
                )}
              />
            </>
          )}

          {sessions.length > 0 && onClearHistory && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClearPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Limpar histórico de treinos"
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={styles.clearBtnText}>Limpar histórico</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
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
  empty: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calendarTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  monthBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: 10,
    paddingBottom: 16,
  },
  listView: {
    flexShrink: 1,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
  },
  clearBtnText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  itemInfo: {
    flexShrink: 1,
  },
  itemTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  itemDate: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: 2,
    paddingLeft: 8,
  },
  itemSets: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  itemDuration: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemDurationText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
})
