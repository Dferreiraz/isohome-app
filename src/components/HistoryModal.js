import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  StyleSheet,
} from 'react-native'
import { X, Calendar, CheckCircle2, Trash2 } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../theme/colors'

function formatDate(isoString) {
  const date = new Date(isoString)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function HistoryModal({
  visible,
  sessions = [],
  onClose,
  onClearHistory,
}) {
  const insets = useSafeAreaInsets()

  const handleClearPress = () => {
    Alert.alert(
      'Limpar histórico?',
      'Todas as sessões salvas serão apagadas e o ciclo será reiniciado na Semana 1.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Limpar', style: 'destructive', onPress: onClearHistory },
      ]
    )
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Calendar size={20} color={colors.primary} />
              <Text style={styles.title}>Histórico de Treinos</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.8}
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
            <FlatList
              data={sessions}
              keyExtractor={(item) => String(item.id)}
              style={styles.listView}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <View style={styles.item}>
                  <View style={styles.itemLeft}>
                    <CheckCircle2 size={18} color={colors.accent} />
                    <View>
                      <Text style={styles.itemTitle}>
                        Treino {item.workout_type} • Semana {item.week_number}
                      </Text>
                      <Text style={styles.itemDate}>
                        {formatDate(item.completed_at)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.itemSets}>{item.total_sets} séries</Text>
                </View>
              )}
            />
          )}

          {sessions.length > 0 && onClearHistory && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClearPress}
              activeOpacity={0.8}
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
    maxHeight: '75%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  itemSets: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
})