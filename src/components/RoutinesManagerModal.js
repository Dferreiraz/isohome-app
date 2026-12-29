import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  Copy,
  Dumbbell,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { filterExercises } from '../utils/exercise'
import {
  createRoutineItemFromExercise,
  getRoutineStats,
  moveRoutineExercise,
  sortRoutines,
  validateRoutineInput,
} from '../utils/routine'
import { colors } from '../theme/colors'

const EMPTY_FORM = {
  name: '',
  description: '',
}

function routineToForm(routine) {
  return {
    name: routine?.name ?? '',
    description: routine?.description ?? '',
  }
}

function routineToItems(routine) {
  return (routine?.exercises || []).map((item) => ({
    exerciseId: item.exerciseId,
    name: item.name || item.exerciseId,
    sets: String(item.sets ?? item.defaultSets ?? 3),
    repsOrTime: item.repsOrTime ?? item.defaultRepsOrTime ?? '',
    isIsometric: Boolean(item.isIsometric),
    notes: item.notes ?? '',
  }))
}

export function RoutinesManagerModal({
  visible,
  routines = [],
  activeRoutineId = null,
  exercises = [],
  initialCreate = false,
  onClose,
  onSelectRoutine,
  onCreateRoutine,
  onUpdateRoutine,
  onArchiveRoutine,
  onDuplicateRoutine,
  onLoadDefaultModel,
}) {
  const insets = useSafeAreaInsets()
  const [mode, setMode] = useState(initialCreate ? 'form' : 'list')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [items, setItems] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadingDefault, setLoadingDefault] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')

  const orderedRoutines = sortRoutines(routines)
  const selectedIds = new Set(items.map((item) => item.exerciseId))
  const availableExercises = filterExercises(
    exercises.filter((exercise) => !selectedIds.has(exercise.id)),
    pickerQuery
  )

  const handleClose = () => {
    setMode('list')
    setShowPicker(false)
    setErrors({})
    onClose?.()
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setItems([])
    setErrors({})
    setShowPicker(false)
    setPickerQuery('')
    setMode('form')
  }

  const openEdit = (routine) => {
    setEditingId(routine.id)
    setForm(routineToForm(routine))
    setItems(routineToItems(routine))
    setErrors({})
    setShowPicker(false)
    setPickerQuery('')
    setMode('form')
  }

  const backToList = () => {
    setMode('list')
    setEditingId(null)
    setForm(EMPTY_FORM)
    setItems([])
    setErrors({})
    setShowPicker(false)
    setPickerQuery('')
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const updateItem = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    )
    setErrors((prev) => ({ ...prev, exercises: undefined }))
  }

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
  }

  const moveItemAt = (index, direction) => {
    setItems((prev) => moveRoutineExercise(prev, index, direction))
  }

  const addExercise = (exercise) => {
    setItems((prev) => {
      if (prev.some((item) => item.exerciseId === exercise.id)) return prev
      return [...prev, createRoutineItemFromExercise(exercise)]
    })
    setShowPicker(false)
    setPickerQuery('')
    setErrors((prev) => ({ ...prev, exercises: undefined }))
  }

  const handleSave = async () => {
    const validation = validateRoutineInput({
      name: form.name,
      exercises: items,
    })

    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    const invalidItem = items.find((item) => {
      const sets = Number(item.sets)
      return !Number.isInteger(sets) || sets <= 0
    })

    if (invalidItem) {
      setErrors({
        exercises: `Informe um número de séries maior que zero para ${invalidItem.name}.`,
      })
      return
    }

    setSaving(true)
    setErrors({})

    const payload = {
      name: form.name,
      description: form.description,
      exercises: items.map((item, index) => ({
        exerciseId: item.exerciseId,
        sortOrder: index,
        sets: Number(item.sets),
        repsOrTime: item.repsOrTime.trim() || null,
      })),
    }

    try {
      if (editingId) {
        await onUpdateRoutine(editingId, payload)
        backToList()
      } else {
        await onCreateRoutine(payload)
        handleClose()
      }
    } catch (error) {
      console.warn('Falha ao salvar ficha de treino', error)
      Alert.alert('Erro', 'Não foi possível salvar a ficha. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleSelect = (routine) => {
    onSelectRoutine?.(routine.id)
    handleClose()
  }

  const handleArchive = (routine) => {
    Alert.alert(
      'Arquivar ficha?',
      `"${routine.name}" deixará de aparecer nas fichas ativas. O histórico de treinos é mantido.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Arquivar',
          style: 'destructive',
          onPress: async () => {
            try {
              await onArchiveRoutine(routine.id)
              if (editingId === routine.id) backToList()
            } catch (error) {
              console.warn('Falha ao arquivar ficha', error)
              Alert.alert('Erro', 'Não foi possível arquivar a ficha.')
            }
          },
        },
      ]
    )
  }

  const handleDuplicate = async (routine) => {
    try {
      await onDuplicateRoutine(routine.id)
    } catch (error) {
      console.warn('Falha ao duplicar ficha', error)
      Alert.alert('Erro', 'Não foi possível duplicar a ficha.')
    }
  }

  const handleLoadDefault = async () => {
    if (loadingDefault) return
    setLoadingDefault(true)

    try {
      await onLoadDefaultModel()
    } catch (error) {
      console.warn('Falha ao carregar modelo padrão', error)
      Alert.alert(
        'Erro',
        'Não foi possível carregar o modelo padrão. Tente novamente.'
      )
    } finally {
      setLoadingDefault(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={mode === 'form' ? backToList : handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              {mode === 'form' && (
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={backToList}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Voltar para lista de fichas"
                >
                  <ChevronLeft size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              )}
              <Layers size={20} color={colors.primary} />
              <Text style={styles.title}>
                {mode === 'form'
                  ? editingId
                    ? 'Editar ficha'
                    : 'Nova ficha'
                  : 'Minhas fichas'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fechar gerenciador de fichas"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {mode === 'list' ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.topActions}>
                <TouchableOpacity
                  style={styles.newBtn}
                  onPress={openCreate}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Criar nova ficha"
                >
                  <Plus size={16} color={colors.textPrimary} />
                  <Text style={styles.newBtnText}>Nova ficha</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.defaultBtn,
                    loadingDefault && styles.btnDisabled,
                  ]}
                  onPress={handleLoadDefault}
                  disabled={loadingDefault}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Carregar modelo padrão (Treino A e B)"
                  accessibilityState={{ disabled: loadingDefault }}
                >
                  {loadingDefault ? (
                    <ActivityIndicator color={colors.accent} size="small" />
                  ) : (
                    <RotateCcw size={15} color={colors.accent} />
                  )}
                  <Text style={styles.defaultBtnText}>Modelo padrão</Text>
                </TouchableOpacity>
              </View>

              {orderedRoutines.length === 0 ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>Nenhuma ficha ativa</Text>
                  <Text style={styles.emptyText}>
                    Crie sua primeira ficha ou carregue o modelo pronto com
                    Treino A e Treino B.
                  </Text>
                </View>
              ) : (
                orderedRoutines.map((routine) => {
                  const isActive = routine.id === activeRoutineId
                  const stats = getRoutineStats(routine)
                  const exerciseCount =
                    routine.exerciseCount ?? stats.exerciseCount
                  const totalSets = routine.totalSets ?? stats.totalSets

                  return (
                    <View
                      key={routine.id}
                      style={[
                        styles.routineCard,
                        isActive && styles.routineCardActive,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.routineSelect}
                        onPress={() => handleSelect(routine)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`Usar ficha ${routine.name}`}
                        accessibilityState={{ selected: isActive }}
                      >
                        <View style={styles.routineInfo}>
                          <View style={styles.routineTitleRow}>
                            <Text style={styles.routineName} numberOfLines={1}>
                              {routine.name}
                            </Text>
                            {isActive && (
                              <View style={styles.activeBadge}>
                                <Check size={10} color={colors.background} />
                                <Text style={styles.activeBadgeText}>
                                  Ativa
                                </Text>
                              </View>
                            )}
                          </View>
                          {routine.description ? (
                            <Text
                              style={styles.routineDescription}
                              numberOfLines={2}
                            >
                              {routine.description}
                            </Text>
                          ) : null}
                          <Text style={styles.routineMeta}>
                            {exerciseCount}{' '}
                            {exerciseCount === 1 ? 'exercício' : 'exercícios'} •{' '}
                            {totalSets} séries
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <View style={styles.routineActions}>
                        <TouchableOpacity
                          style={styles.iconBtn}
                          onPress={() => openEdit(routine)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Editar ficha ${routine.name}`}
                        >
                          <Pencil size={15} color={colors.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconBtn}
                          onPress={() => handleDuplicate(routine)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Duplicar ficha ${routine.name}`}
                        >
                          <Copy size={15} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconBtn}
                          onPress={() => handleArchive(routine)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Arquivar ficha ${routine.name}`}
                        >
                          <Archive size={15} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )
                })
              )}

              <Text style={styles.listHint}>
                Toque em uma ficha para ativá-la na tela principal. O modelo
                padrão pode ser recarregado a qualquer momento.
              </Text>
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Nome da ficha</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex.: Peito e Tríceps"
                  placeholderTextColor={colors.textSecondary}
                  value={form.name}
                  onChangeText={(value) => updateField('name', value)}
                  accessibilityLabel="Nome da ficha"
                />
                {errors.name && (
                  <Text style={styles.fieldError}>{errors.name}</Text>
                )}
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Descrição (opcional)</Text>
                <TextInput
                  style={[styles.input, styles.descriptionInput]}
                  placeholder="Ex.: Empurrar, foco em peito e tríceps"
                  placeholderTextColor={colors.textSecondary}
                  value={form.description}
                  onChangeText={(value) => updateField('description', value)}
                  multiline
                  accessibilityLabel="Descrição da ficha"
                />
              </View>

              <View style={styles.exercisesHeader}>
                <Text style={styles.sectionLabel}>
                  Exercícios da ficha ({items.length})
                </Text>
              </View>

              {errors.exercises && (
                <Text style={styles.fieldError}>{errors.exercises}</Text>
              )}

              {items.length === 0 ? (
                <View style={styles.emptySmall}>
                  <Dumbbell size={18} color={colors.textSecondary} />
                  <Text style={styles.emptySmallText}>
                    Nenhum exercício adicionado ainda.
                  </Text>
                </View>
              ) : (
                items.map((item, index) => (
                  <View key={item.exerciseId} style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <View style={styles.itemTitleInfo}>
                        <Text style={styles.itemOrder}>{index + 1}.</Text>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        {item.isIsometric && (
                          <View style={styles.isoBadge}>
                            <Text style={styles.isoBadgeText}>ISO</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.itemActions}>
                        <TouchableOpacity
                          style={[
                            styles.orderBtn,
                            index === 0 && styles.btnDisabled,
                          ]}
                          onPress={() => moveItemAt(index, -1)}
                          disabled={index === 0}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Mover ${item.name} para cima`}
                          accessibilityState={{ disabled: index === 0 }}
                        >
                          <ArrowUp size={14} color={colors.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.orderBtn,
                            index === items.length - 1 && styles.btnDisabled,
                          ]}
                          onPress={() => moveItemAt(index, 1)}
                          disabled={index === items.length - 1}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Mover ${item.name} para baixo`}
                          accessibilityState={{
                            disabled: index === items.length - 1,
                          }}
                        >
                          <ArrowDown size={14} color={colors.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.orderBtn}
                          onPress={() => removeItem(index)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Remover ${item.name} da ficha`}
                        >
                          <Trash2 size={14} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.itemFields}>
                      <View style={styles.smallField}>
                        <Text style={styles.smallFieldLabel}>Séries</Text>
                        <TextInput
                          style={styles.smallInput}
                          value={item.sets}
                          onChangeText={(value) =>
                            updateItem(index, 'sets', value)
                          }
                          keyboardType="number-pad"
                          accessibilityLabel={`Séries de ${item.name}`}
                        />
                      </View>
                      <View style={styles.wideField}>
                        <Text style={styles.smallFieldLabel}>
                          Repetições ou tempo
                        </Text>
                        <TextInput
                          style={styles.smallInput}
                          placeholder="Ex.: 30s ou 10 a 12"
                          placeholderTextColor={colors.textSecondary}
                          value={item.repsOrTime}
                          onChangeText={(value) =>
                            updateItem(index, 'repsOrTime', value)
                          }
                          accessibilityLabel={`Repetições ou tempo de ${item.name}`}
                        />
                      </View>
                    </View>
                  </View>
                ))
              )}

              <TouchableOpacity
                style={styles.addExerciseBtn}
                onPress={() => setShowPicker((prev) => !prev)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Adicionar exercício à ficha"
                accessibilityState={{ expanded: showPicker }}
              >
                <Plus size={16} color={colors.primary} />
                <Text style={styles.addExerciseBtnText}>
                  Adicionar exercício
                </Text>
              </TouchableOpacity>

              {showPicker && (
                <View style={styles.picker}>
                  <View style={styles.searchBox}>
                    <Search size={15} color={colors.textSecondary} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Buscar no catálogo"
                      placeholderTextColor={colors.textSecondary}
                      value={pickerQuery}
                      onChangeText={setPickerQuery}
                      accessibilityLabel="Buscar exercício para adicionar"
                    />
                  </View>

                  {availableExercises.length === 0 ? (
                    <Text style={styles.pickerEmpty}>
                      Nenhum exercício disponível. Cadastre novos exercícios no
                      gerenciador de exercícios.
                    </Text>
                  ) : (
                    availableExercises.map((exercise) => (
                      <TouchableOpacity
                        key={exercise.id}
                        style={styles.pickerItem}
                        onPress={() => addExercise(exercise)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`Adicionar exercício ${exercise.name}`}
                      >
                        <Text style={styles.pickerItemName} numberOfLines={1}>
                          {exercise.name}
                        </Text>
                        <Plus size={15} color={colors.primary} />
                      </TouchableOpacity>
                    ))
                  )}
                </View>
              )}

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={backToList}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Cancelar edição da ficha"
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && styles.btnDisabled]}
                  onPress={handleSave}
                  disabled={saving}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Salvar ficha"
                  accessibilityState={{ disabled: saving }}
                >
                  {saving ? (
                    <ActivityIndicator
                      color={colors.textPrimary}
                      size="small"
                    />
                  ) : (
                    <Check size={16} color={colors.textPrimary} />
                  )}
                  <Text style={styles.saveBtnText}>
                    {saving ? 'Salvando...' : 'Salvar ficha'}
                  </Text>
                </TouchableOpacity>
              </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    maxHeight: '92%',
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
    flex: 1,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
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
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 8,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 2,
  },
  newBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  newBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  defaultBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  defaultBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.45,
  },
  empty: {
    paddingVertical: 34,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  routineCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  routineCardActive: {
    borderColor: colors.accent,
  },
  routineSelect: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routineInfo: {
    flex: 1,
    gap: 3,
  },
  routineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  routineName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.accent,
  },
  activeBadgeText: {
    color: colors.background,
    fontSize: 9,
    fontWeight: '800',
  },
  routineDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  routineMeta: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  routineActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHint: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 4,
  },
  field: {
    gap: 5,
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 11,
  },
  input: {
    height: 42,
    borderRadius: 9,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    color: colors.textPrimary,
    fontSize: 13,
  },
  descriptionInput: {
    height: 68,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  exercisesHeader: {
    marginTop: 2,
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  emptySmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  emptySmallText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  itemCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 10,
    gap: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  itemOrder: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  itemName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  isoBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
  },
  isoBadgeText: {
    color: colors.textPrimary,
    fontSize: 9,
    fontWeight: '800',
  },
  itemActions: {
    flexDirection: 'row',
    gap: 5,
  },
  orderBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemFields: {
    flexDirection: 'row',
    gap: 8,
  },
  smallField: {
    width: 72,
    gap: 3,
  },
  wideField: {
    flex: 1,
    gap: 3,
  },
  smallFieldLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  smallInput: {
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    color: colors.textPrimary,
    fontSize: 12,
  },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.5)',
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  addExerciseBtnText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  picker: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 10,
    gap: 8,
    maxHeight: 240,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
  },
  pickerEmpty: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    paddingVertical: 10,
    textAlign: 'center',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerItemName: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    height: 42,
    borderRadius: 9,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
})
