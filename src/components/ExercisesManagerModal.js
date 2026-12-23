import { useState } from 'react'
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StyleSheet,
} from 'react-native'
import {
  X,
  Plus,
  Search,
  Pencil,
  Archive,
  Check,
  Dumbbell,
  Repeat,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  filterExercises,
  toggleAlternative,
  validateExerciseInput,
} from '../utils/exercise'
import { colors } from '../theme/colors'

const EMPTY_FORM = {
  name: '',
  muscleGroup: '',
  equipment: '',
  defaultSets: '',
  defaultRepsOrTime: '',
  isIsometric: false,
  notes: '',
}

function getMetaText(exercise) {
  const parts = []
  if (exercise.muscleGroup) parts.push(exercise.muscleGroup)
  if (exercise.defaultSets) {
    parts.push(
      `${exercise.defaultSets} séries${
        exercise.defaultRepsOrTime ? ` × ${exercise.defaultRepsOrTime}` : ''
      }`
    )
  } else if (exercise.defaultRepsOrTime) {
    parts.push(exercise.defaultRepsOrTime)
  }
  return parts.join(' • ')
}

export function ExercisesManagerModal({
  visible,
  exercises = [],
  alternativesMap = {},
  onClose,
  onCreate,
  onUpdate,
  onArchive,
  onSetAlternatives,
}) {
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [selectedAlternatives, setSelectedAlternatives] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const filteredExercises = filterExercises(exercises, query)
  const isEditing = editingId !== null

  const resetForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setSelectedAlternatives([])
    setErrors({})
  }

  const handleClose = () => {
    resetForm()
    setQuery('')
    onClose()
  }

  const openCreate = () => {
    setEditingId('new')
    setForm(EMPTY_FORM)
    setSelectedAlternatives([])
    setErrors({})
  }

  const openEdit = (exercise) => {
    setEditingId(exercise.id)
    setForm({
      name: exercise.name ?? '',
      muscleGroup: exercise.muscleGroup ?? '',
      equipment: exercise.equipment ?? '',
      defaultSets:
        exercise.defaultSets === null || exercise.defaultSets === undefined
          ? ''
          : String(exercise.defaultSets),
      defaultRepsOrTime: exercise.defaultRepsOrTime ?? '',
      isIsometric: Boolean(exercise.isIsometric),
      notes: exercise.notes ?? '',
    })
    setSelectedAlternatives(alternativesMap[exercise.id] || [])
    setErrors({})
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSave = async () => {
    const validation = validateExerciseInput(form)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setSaving(true)

    try {
      const payload = {
        ...form,
        defaultSets: form.defaultSets === '' ? null : Number(form.defaultSets),
      }

      const saved =
        editingId === 'new'
          ? await onCreate(payload)
          : await onUpdate(editingId, payload)

      if (saved?.id && onSetAlternatives) {
        await onSetAlternatives(saved.id, selectedAlternatives)
      }

      resetForm()
    } catch (error) {
      console.warn('Falha ao salvar exercício', error)
      Alert.alert('Erro', 'Não foi possível salvar o exercício.')
    } finally {
      setSaving(false)
    }
  }

  const handleArchive = (exercise) => {
    Alert.alert(
      'Arquivar exercício?',
      `${exercise.name} deixará de aparecer na lista e nos treinos. O histórico é mantido.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Arquivar',
          style: 'destructive',
          onPress: async () => {
            try {
              await onArchive(exercise.id)
              if (editingId === exercise.id) resetForm()
            } catch (error) {
              console.warn('Falha ao arquivar exercício', error)
              Alert.alert('Erro', 'Não foi possível arquivar o exercício.')
            }
          },
        },
      ]
    )
  }

  const renderTextField = (field, label, placeholder, keyboardType) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType}
        value={String(form[field] ?? '')}
        onChangeText={(value) => updateField(field, value)}
        accessibilityLabel={label}
      />
      {errors[field] && <Text style={styles.fieldError}>{errors[field]}</Text>}
    </View>
  )

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Dumbbell size={20} color={colors.primary} />
              <Text style={styles.title}>Exercícios</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fechar gerenciador de exercícios"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Search size={16} color={colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar exercício"
                placeholderTextColor={colors.textSecondary}
                value={query}
                onChangeText={setQuery}
                accessibilityLabel="Buscar exercício"
              />
            </View>
            <TouchableOpacity
              style={styles.newBtn}
              onPress={openCreate}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Criar novo exercício"
            >
              <Plus size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {isEditing && (
              <View style={styles.form}>
                <Text style={styles.formTitle}>
                  {editingId === 'new' ? 'Novo exercício' : 'Editar exercício'}
                </Text>

                {renderTextField(
                  'name',
                  'Nome',
                  'Ex.: Flexão de braço',
                  'default'
                )}
                {renderTextField(
                  'muscleGroup',
                  'Grupo muscular',
                  'Ex.: Peito, tríceps',
                  'default'
                )}
                {renderTextField(
                  'equipment',
                  'Equipamento',
                  'Ex.: Peso corporal',
                  'default'
                )}
                {renderTextField(
                  'defaultSets',
                  'Séries padrão',
                  'Ex.: 4',
                  'number-pad'
                )}
                {renderTextField(
                  'defaultRepsOrTime',
                  'Repetições ou tempo padrão',
                  'Ex.: 10 a 12 ou 30',
                  'default'
                )}
                {renderTextField(
                  'notes',
                  'Observações',
                  'Dicas de execução (opcional)',
                  'default'
                )}

                <TouchableOpacity
                  style={[
                    styles.toggleRow,
                    form.isIsometric && styles.toggleRowActive,
                  ]}
                  onPress={() => updateField('isIsometric', !form.isIsometric)}
                  activeOpacity={0.8}
                  accessibilityRole="switch"
                  accessibilityLabel="Exercício isométrico"
                  accessibilityState={{ checked: form.isIsometric }}
                >
                  <View
                    style={[
                      styles.toggleDot,
                      form.isIsometric && styles.toggleDotActive,
                    ]}
                  >
                    {form.isIsometric && (
                      <Check size={12} color={colors.background} />
                    )}
                  </View>
                  <Text style={styles.toggleText}>
                    Exercício isométrico (tempo sustentado)
                  </Text>
                </TouchableOpacity>

                <Text style={styles.fieldLabel}>Alternativas</Text>
                <View style={styles.alternativesRow}>
                  {exercises
                    .filter((exercise) => exercise.id !== editingId)
                    .map((exercise) => {
                      const selected = selectedAlternatives.includes(
                        exercise.id
                      )
                      return (
                        <TouchableOpacity
                          key={exercise.id}
                          style={[
                            styles.altChip,
                            selected && styles.altChipActive,
                          ]}
                          onPress={() =>
                            setSelectedAlternatives((prev) =>
                              toggleAlternative(prev, exercise.id)
                            )
                          }
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Alternativa ${exercise.name}`}
                          accessibilityState={{ selected }}
                        >
                          <Repeat
                            size={12}
                            color={
                              selected
                                ? colors.textPrimary
                                : colors.textSecondary
                            }
                          />
                          <Text
                            style={[
                              styles.altChipText,
                              selected && styles.altChipTextActive,
                            ]}
                            numberOfLines={1}
                          >
                            {exercise.name}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                </View>

                <View style={styles.formActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={resetForm}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar edição"
                  >
                    <Text style={styles.cancelBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                    onPress={handleSave}
                    activeOpacity={0.8}
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel="Salvar exercício"
                    accessibilityState={{ disabled: saving }}
                  >
                    <Check size={16} color={colors.textPrimary} />
                    <Text style={styles.saveBtnText}>
                      {saving ? 'Salvando...' : 'Salvar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {filteredExercises.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>
                  Nenhum exercício encontrado.
                </Text>
              </View>
            ) : (
              filteredExercises.map((exercise) => {
                const alternativeIds = alternativesMap[exercise.id] || []
                const alternativeNames = alternativeIds
                  .map((id) => exercises.find((item) => item.id === id)?.name)
                  .filter(Boolean)

                return (
                  <View key={exercise.id} style={styles.item}>
                    <View style={styles.itemInfo}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {exercise.name}
                        </Text>
                        {exercise.isIsometric && (
                          <View style={styles.isoBadge}>
                            <Text style={styles.isoBadgeText}>ISO</Text>
                          </View>
                        )}
                      </View>
                      {getMetaText(exercise) !== '' && (
                        <Text style={styles.itemMeta} numberOfLines={1}>
                          {getMetaText(exercise)}
                        </Text>
                      )}
                      {alternativeNames.length > 0 && (
                        <Text style={styles.itemAlternatives} numberOfLines={1}>
                          Alternativas: {alternativeNames.join(', ')}
                        </Text>
                      )}
                    </View>

                    <View style={styles.itemActions}>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => openEdit(exercise)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar ${exercise.name}`}
                      >
                        <Pencil size={15} color={colors.textPrimary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => handleArchive(exercise)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`Arquivar ${exercise.name}`}
                      >
                        <Archive size={15} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                )
              })
            )}
          </ScrollView>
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
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
  },
  newBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primary,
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
  form: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 4,
  },
  formTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    color: colors.textPrimary,
    fontSize: 13,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 11,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleRowActive: {
    borderColor: colors.primary,
  },
  toggleDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleDotActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  toggleText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  alternativesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  altChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  altChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  altChipText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  altChipTextActive: {
    color: colors.textPrimary,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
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
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  empty: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemTitle: {
    color: colors.textPrimary,
    fontSize: 14,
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
  itemMeta: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  itemAlternatives: {
    color: colors.textSecondary,
    fontSize: 10,
    fontStyle: 'italic',
  },
  itemActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
