import { useState, useEffect, useCallback, useRef } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native'
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { setAudioModeAsync } from 'expo-audio'
import {
  Minus,
  Plus,
  History,
  CheckCircle2,
  Volume2,
  VolumeX,
  AlertTriangle,
  RefreshCw,
  Dumbbell,
  ListChecks,
  User,
} from 'lucide-react-native'
import { Logo } from './src/components/Logo'
import { ExerciseCard } from './src/components/ExerciseCard'
import { RestTimerBar } from './src/components/RestTimerBar'
import { HistoryModal } from './src/components/HistoryModal'
import { SessionTimer } from './src/components/SessionTimer'
import { ExercisesManagerModal } from './src/components/ExercisesManagerModal'
import { ExerciseProgressionModal } from './src/components/ExerciseProgressionModal'
import { RoutinesManagerModal } from './src/components/RoutinesManagerModal'
import { OnboardingModal } from './src/components/OnboardingModal'
import { AuthModal } from './src/components/AuthModal'
import { CYCLE_PHASES } from './src/data/workouts'
import {
  initDatabase,
  getCycleState,
  updateCurrentWeek,
  getWorkoutHistory,
  clearWorkoutHistory,
  listActiveExercises,
  listAllAlternatives,
  createExercise,
  updateExercise,
  archiveExercise,
  setAlternatives,
  listActiveRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  archiveRoutine,
  duplicateRoutine,
  loadDefaultRoutineModel,
  setDisplayName,
  setOnboardingCompleted as persistOnboardingCompleted,
  setActiveRoutineId,
} from './src/services/database'
import { updateRemoteWeek } from './src/services/api'
import {
  resetRemoteWorkouts,
  syncPendingWorkouts,
  pushExerciseToRemote,
  pushExerciseArchiveToRemote,
  pushExerciseAlternativesToRemote,
  pushRoutineToRemote,
  pushRoutineArchiveToRemote,
} from './src/services/sync'
import { useAppSettings } from './src/hooks/useAppSettings'
import { useWorkoutSession } from './src/hooks/useWorkoutSession'
import { useExerciseProgression } from './src/hooks/useExerciseProgression'
import { useExerciseProgressionView } from './src/hooks/useExerciseProgressionView'
import { useAuth } from './src/hooks/useAuth'
import { shouldShowOnboarding } from './src/utils/onboarding'
import {
  DEFAULT_ROUTINE_IDS,
  buildRoutineSessionExercises,
  getNextRoutine,
  getRoutineWorkoutType,
} from './src/utils/routine'
import { colors } from './src/theme/colors'
import { homeStyles as styles } from './src/theme/homeStyles'

function getPhaseForWeek(week) {
  if (week <= 4) return CYCLE_PHASES[0]
  if (week <= 8) return CYCLE_PHASES[1]
  return CYCLE_PHASES[2]
}

export default function App() {
  return (
    <SafeAreaProvider>
      <IsoHomeScreen />
    </SafeAreaProvider>
  )
}

function IsoHomeScreen() {
  const insets = useSafeAreaInsets()
  const [week, setWeek] = useState(1)
  const [historyVisible, setHistoryVisible] = useState(false)
  const [history, setHistory] = useState([])
  const [initError, setInitError] = useState(null)
  const [retryTick, setRetryTick] = useState(0)
  const [managerVisible, setManagerVisible] = useState(false)
  const [exerciseCatalog, setExerciseCatalog] = useState([])
  const [alternativeMap, setAlternativeMap] = useState({})
  const [exerciseSwaps, setExerciseSwaps] = useState({})
  const [progressionRefresh, setProgressionRefresh] = useState(0)
  const [routines, setRoutines] = useState([])
  const [activeRoutineId, setActiveRoutineIdState] = useState(null)
  const activeRoutineIdRef = useRef(null)
  const [routineManagerVisible, setRoutineManagerVisible] = useState(false)
  const [routineCreateMode, setRoutineCreateMode] = useState(false)
  const [onboardingCompleted, setOnboardingCompleted] = useState(null)
  const [displayName, setDisplayNameState] = useState('')
  const [authVisible, setAuthVisible] = useState(false)

  const {
    soundEnabled,
    defaultRestSeconds,
    notifyTimerEnd,
    loadSettings,
    toggleSound,
    changeDefaultRest,
  } = useAppSettings()

  const {
    user,
    loading: authLoading,
    submitting: authSubmitting,
    error: authError,
    login: loginAccount,
    register: registerAccount,
    logout: logoutAccount,
    clearError: clearAuthError,
  } = useAuth()

  const activeRoutine =
    routines.find((routine) => routine.id === activeRoutineId) ||
    routines[0] ||
    null
  const phase = getPhaseForWeek(week)
  const sessionExercises = buildRoutineSessionExercises(
    activeRoutine,
    exerciseSwaps
  )
  const displayedExerciseIds = sessionExercises.map((exercise) => exercise.id)
  const lastLogs = useExerciseProgression(
    displayedExerciseIds,
    progressionRefresh
  )

  const {
    progressionExercise,
    progressionLogs,
    progressionLoading,
    progressionError,
    openProgression,
    closeProgression,
  } = useExerciseProgressionView()

  const {
    completedSets,
    setDetails,
    restTimer,
    sessionStartedAt,
    doneSets,
    ensureSessionStarted,
    toggleSet,
    changeSetDetail,
    dismissRest,
    resetSession,
    saveSession,
  } = useWorkoutSession({
    exercises: sessionExercises,
    workoutType: getRoutineWorkoutType(activeRoutine),
    weekNumber: week,
    defaultRestSeconds,
  })

  const totalSets = sessionExercises.reduce((acc, ex) => acc + ex.sets, 0)
  const progressPercent =
    totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0

  const loadExerciseCatalog = useCallback(async () => {
    const [list, pairs] = await Promise.all([
      listActiveExercises(),
      listAllAlternatives(),
    ])

    const map = {}
    for (const pair of pairs) {
      if (!map[pair.exerciseId]) map[pair.exerciseId] = []
      map[pair.exerciseId].push(pair.alternativeId)
    }

    setExerciseCatalog(list)
    setAlternativeMap(map)
    return list
  }, [])

  const refreshRoutines = useCallback(async (preferredId = null) => {
    const summaries = await listActiveRoutines()
    const fullRoutines = (
      await Promise.all(summaries.map((summary) => getRoutineById(summary.id)))
    ).filter(Boolean)

    setRoutines(fullRoutines)

    const currentId = activeRoutineIdRef.current
    let nextId = null

    if (preferredId && fullRoutines.some((item) => item.id === preferredId)) {
      nextId = preferredId
    } else if (
      currentId &&
      fullRoutines.some((item) => item.id === currentId)
    ) {
      nextId = currentId
    } else {
      nextId = fullRoutines[0]?.id ?? null
    }

    activeRoutineIdRef.current = nextId
    setActiveRoutineIdState(nextId)

    try {
      await setActiveRoutineId(nextId)
    } catch (error) {
      console.warn('Falha ao salvar a ficha ativa', error)
    }

    return fullRoutines
  }, [])

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      try {
        await initDatabase()
        const state = await getCycleState()
        const settings = await loadSettings()

        if (!isMounted) return

        setWeek(state.current_week)
        setDisplayNameState(settings.displayName ?? '')
        setOnboardingCompleted(Boolean(settings.onboardingCompleted))

        let preferredRoutineId = settings.activeRoutineId
        if (!preferredRoutineId) {
          if (state.last_workout === 'A') {
            preferredRoutineId = DEFAULT_ROUTINE_IDS.B
          } else if (state.last_workout === 'B') {
            preferredRoutineId = DEFAULT_ROUTINE_IDS.A
          }
        }

        await refreshRoutines(preferredRoutineId)
        if (!isMounted) return

        const sessions = await getWorkoutHistory()
        if (!isMounted) return
        setHistory(sessions)

        await loadExerciseCatalog()
        if (!isMounted) return

        try {
          await setAudioModeAsync({ playsInSilentMode: true })
        } catch (error) {
          console.warn('Falha ao configurar o modo de áudio', error)
        }

        syncPendingWorkouts()
      } catch (error) {
        console.error('Falha ao inicializar o aplicativo', error)
        if (isMounted) {
          setInitError(
            'Não foi possível carregar seus dados locais. Verifique o armazenamento do dispositivo e tente novamente.'
          )
        }
      }
    }

    bootstrap()

    return () => {
      isMounted = false
    }
  }, [retryTick, loadSettings, loadExerciseCatalog, refreshRoutines])

  const handleRetry = () => {
    setInitError(null)
    setRetryTick((prev) => prev + 1)
  }

  const handleChangeWeek = async (delta) => {
    const nextWeek = Math.max(1, Math.min(12, week + delta))
    setWeek(nextWeek)
    await updateCurrentWeek(nextWeek)

    try {
      await updateRemoteWeek(nextWeek)
    } catch (error) {
      console.warn('Falha ao atualizar a semana na API', error)
    }
  }

  const openRoutinesManager = (initialCreate = false) => {
    setRoutineCreateMode(Boolean(initialCreate))
    setRoutineManagerVisible(true)
  }

  const closeRoutinesManager = () => {
    setRoutineManagerVisible(false)
    setRoutineCreateMode(false)
  }

  const handleSelectRoutine = useCallback(
    async (routineId) => {
      if (!routineId || routineId === activeRoutineIdRef.current) return

      activeRoutineIdRef.current = routineId
      setActiveRoutineIdState(routineId)
      resetSession()
      setExerciseSwaps({})

      try {
        await setActiveRoutineId(routineId)
      } catch (error) {
        console.warn('Falha ao salvar a ficha ativa', error)
      }
    },
    [resetSession]
  )

  const handleCreateRoutine = async (input) => {
    const created = await createRoutine({
      name: input.name,
      description: input.description,
      exercises: input.exercises,
    })

    resetSession()
    setExerciseSwaps({})
    const loaded = await refreshRoutines(created.id)
    const fullRoutine = loaded.find((item) => item.id === created.id) || created
    pushRoutineToRemote(fullRoutine)
    return fullRoutine
  }

  const handleUpdateRoutine = async (id, input) => {
    const wasSynced = Boolean(routines.find((item) => item.id === id)?.syncedAt)
    const updated = await updateRoutine(id, {
      name: input.name,
      description: input.description,
      exercises: input.exercises,
    })

    resetSession()
    setExerciseSwaps({})
    const loaded = await refreshRoutines(id)
    const fullRoutine = loaded.find((item) => item.id === id) || updated
    pushRoutineToRemote(fullRoutine, { isUpdate: wasSynced })
    return fullRoutine
  }

  const handleArchiveRoutine = async (id) => {
    await archiveRoutine(id)
    resetSession()
    setExerciseSwaps({})
    await refreshRoutines()
    pushRoutineArchiveToRemote(id)
  }

  const handleDuplicateRoutine = async (id) => {
    const duplicated = await duplicateRoutine(id)
    await refreshRoutines(activeRoutineIdRef.current)
    pushRoutineToRemote(duplicated)
    return duplicated
  }

  const handleLoadDefaultModel = async () => {
    await loadDefaultRoutineModel()
    resetSession()
    setExerciseSwaps({})
    const preferred = activeRoutineIdRef.current ? null : DEFAULT_ROUTINE_IDS.A
    return refreshRoutines(preferred)
  }

  const persistDisplayName = async (rawName) => {
    const cleanName = String(rawName ?? '').trim()
    await setDisplayName(cleanName || null)
    setDisplayNameState(cleanName)
  }

  const handleOnboardingDefault = async (rawName) => {
    await persistDisplayName(rawName)
    await loadDefaultRoutineModel()
    resetSession()
    setExerciseSwaps({})
    await refreshRoutines(DEFAULT_ROUTINE_IDS.A)
    await persistOnboardingCompleted(true)
    setOnboardingCompleted(true)
  }

  const handleOnboardingCustom = async (rawName) => {
    await persistDisplayName(rawName)
    await persistOnboardingCompleted(true)
    setOnboardingCompleted(true)
    openRoutinesManager(true)
  }

  const handleCreateExercise = async (input) => {
    const created = await createExercise(input)
    await loadExerciseCatalog()
    pushExerciseToRemote(created)
    return created
  }

  const handleUpdateExercise = async (id, input) => {
    const updated = await updateExercise(id, input)
    await loadExerciseCatalog()
    pushExerciseToRemote(updated)
    return updated
  }

  const handleArchiveExercise = async (id) => {
    const archived = await archiveExercise(id)
    await loadExerciseCatalog()
    pushExerciseArchiveToRemote(id)
    return archived
  }

  const handleSetExerciseAlternatives = async (id, alternativeIds) => {
    await setAlternatives(id, alternativeIds)
    await loadExerciseCatalog()
    pushExerciseAlternativesToRemote(id, alternativeIds)
  }

  const handleSwapAlternative = (slotId, alternative) => {
    setExerciseSwaps((prev) => {
      const current = prev[slotId]

      if (current?.id === alternative.id) {
        const next = { ...prev }
        delete next[slotId]
        return next
      }

      return { ...prev, [slotId]: alternative }
    })
  }

  const getAlternativesFor = (exercise) => {
    const slotId = exercise.slotId ?? exercise.id
    const ids = alternativeMap[slotId] || []

    return ids
      .map((id) => exerciseCatalog.find((item) => item.id === id))
      .filter(Boolean)
  }

  const handleFinishWorkout = async () => {
    if (doneSets === 0) {
      Alert.alert(
        'Nenhuma série marcada',
        'Marque pelo menos uma série antes de finalizar o treino.'
      )
      return
    }

    try {
      const currentRoutineId = activeRoutine?.id ?? null
      await saveSession()
      const sessions = await getWorkoutHistory()
      setHistory(sessions)
      setExerciseSwaps({})
      setProgressionRefresh((prev) => prev + 1)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

      const nextRoutine = getNextRoutine(routines, currentRoutineId)
      if (nextRoutine && nextRoutine.id !== activeRoutineIdRef.current) {
        activeRoutineIdRef.current = nextRoutine.id
        setActiveRoutineIdState(nextRoutine.id)
        try {
          await setActiveRoutineId(nextRoutine.id)
        } catch (error) {
          console.warn('Falha ao salvar a próxima ficha sugerida', error)
        }
      }

      syncPendingWorkouts()

      Alert.alert(
        'Treino finalizado!',
        nextRoutine
          ? `Sessão salva no histórico. Próximo sugerido: ${nextRoutine.name}.`
          : 'Sessão salva no histórico.'
      )
    } catch (error) {
      console.warn('Falha ao finalizar o treino', error)
      Alert.alert('Erro', 'Não foi possível salvar o treino. Tente novamente.')
    }
  }

  const handleClearHistory = async () => {
    try {
      await clearWorkoutHistory()

      setWeek(1)
      setHistory([])
      resetSession()
      setExerciseSwaps({})
      setProgressionRefresh((prev) => prev + 1)
      setHistoryVisible(false)

      resetRemoteWorkouts()
    } catch (error) {
      console.warn('Falha ao limpar o histórico', error)
      Alert.alert('Erro', 'Não foi possível limpar o histórico.')
    }
  }

  const showOnboarding = shouldShowOnboarding({
    onboardingCompleted,
    authVisible,
  })
  const hasExercises = sessionExercises.length > 0

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingBottom: (restTimer ? 200 : 40) + insets.bottom,
          },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Logo size={36} />
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={toggleSound}
                activeOpacity={0.8}
                accessibilityRole="switch"
                accessibilityLabel="Som do cronômetro"
                accessibilityState={{ checked: soundEnabled }}
              >
                {soundEnabled ? (
                  <Volume2 size={18} color={colors.textPrimary} />
                ) : (
                  <VolumeX size={18} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setManagerVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Gerenciar exercícios"
              >
                <Dumbbell size={18} color={colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setHistoryVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Abrir histórico de treinos"
              >
                <History size={18} color={colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setAuthVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={
                  user
                    ? `Conta de ${user.name || user.email || 'usuário'}`
                    : 'Entrar ou criar conta'
                }
              >
                <User
                  size={18}
                  color={user ? colors.accent : colors.textPrimary}
                />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.headerMeta}>
            <Text style={styles.cycleTag} numberOfLines={1}>
              {displayName
                ? `Olá, ${displayName} • Ciclo de 12 semanas`
                : 'Treinos em casa • Ciclo de 12 semanas'}
            </Text>
            {sessionStartedAt !== null && (
              <SessionTimer startedAt={sessionStartedAt} />
            )}
          </View>
        </View>

        {initError && (
          <View style={styles.errorCard}>
            <AlertTriangle size={18} color={colors.danger} />
            <View style={styles.errorInfo}>
              <Text style={styles.errorTitle}>Falha ao carregar</Text>
              <Text style={styles.errorText}>{initError}</Text>
            </View>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={handleRetry}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Tentar carregar novamente"
            >
              <RefreshCw size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.weekCard}>
          <View>
            <Text style={styles.weekLabel}>Semana {week} de 12</Text>
            <Text style={[styles.phaseLabel, { color: phase.color }]}>
              {phase.name}
            </Text>
          </View>

          <View style={styles.weekControls}>
            <TouchableOpacity
              style={styles.weekBtn}
              onPress={() => handleChangeWeek(-1)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Semana anterior"
            >
              <Minus size={16} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.weekBtn}
              onPress={() => handleChangeWeek(1)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Próxima semana"
            >
              <Plus size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.routineBar}>
          {routines.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.routineTabs}
              contentContainerStyle={styles.routineTabsContent}
            >
              {routines.map((routine) => {
                const isActive = routine.id === activeRoutine?.id
                return (
                  <TouchableOpacity
                    key={routine.id}
                    style={[
                      styles.routineTab,
                      isActive && styles.routineTabActive,
                    ]}
                    onPress={() => handleSelectRoutine(routine.id)}
                    activeOpacity={0.8}
                    accessibilityRole="tab"
                    accessibilityLabel={routine.name}
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text
                      style={[
                        styles.routineTabText,
                        isActive && styles.routineTabTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {routine.name}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          ) : (
            <View style={styles.routineBarSpacer} />
          )}
          <TouchableOpacity
            style={styles.routineManageBtn}
            onPress={() => openRoutinesManager(false)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Gerenciar fichas de treino"
          >
            <ListChecks size={19} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {activeRoutine ? (
          <>
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.workoutSubtitle}>
                  {activeRoutine.description ||
                    `${sessionExercises.length} exercícios • ${totalSets} séries`}
                </Text>
                <Text style={styles.progressText}>
                  {doneSets}/{totalSets} séries ({progressPercent}%)
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercent}%` },
                  ]}
                />
              </View>
            </View>

            {hasExercises ? (
              sessionExercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.slotId}
                  exercise={exercise}
                  completedSets={completedSets[exercise.slotId] || []}
                  onToggleSet={toggleSet}
                  setDetails={setDetails[exercise.slotId] || {}}
                  onChangeSetDetail={changeSetDetail}
                  onTimerStart={ensureSessionStarted}
                  onTimerEnd={notifyTimerEnd}
                  lastLog={lastLogs[exercise.id]}
                  alternatives={getAlternativesFor(exercise)}
                  onSwapAlternative={handleSwapAlternative}
                  onOpenProgression={openProgression}
                />
              ))
            ) : (
              <View style={styles.emptyRoutineCard}>
                <Text style={styles.emptyRoutineTitle}>
                  Ficha sem exercícios
                </Text>
                <Text style={styles.emptyRoutineText}>
                  Adicione exercícios a “{activeRoutine.name}” para começar a
                  treinar.
                </Text>
                <TouchableOpacity
                  style={styles.emptyRoutineBtn}
                  onPress={() => openRoutinesManager(false)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ficha ${activeRoutine.name}`}
                >
                  <Text style={styles.emptyRoutineBtnText}>Editar ficha</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.finishBtn,
                (doneSets === 0 || !hasExercises) && styles.finishBtnDisabled,
              ]}
              onPress={handleFinishWorkout}
              disabled={doneSets === 0 || !hasExercises}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Finalizar ${activeRoutine.name}`}
              accessibilityState={{
                disabled: doneSets === 0 || !hasExercises,
              }}
            >
              <CheckCircle2 size={20} color={colors.textPrimary} />
              <Text style={styles.finishBtnText}>
                Finalizar {activeRoutine.name}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.emptyRoutineCard}>
            <Text style={styles.emptyRoutineTitle}>Nenhuma ficha ativa</Text>
            <Text style={styles.emptyRoutineText}>
              Crie uma ficha personalizada ou use o modelo pronto com Treino A e
              Treino B.
            </Text>
            <TouchableOpacity
              style={styles.emptyRoutineBtn}
              onPress={() => openRoutinesManager(false)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Abrir gerenciador de fichas"
            >
              <Text style={styles.emptyRoutineBtnText}>Gerenciar fichas</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {restTimer && (
        <RestTimerBar
          restKey={restTimer.key}
          seconds={restTimer.seconds}
          exerciseName={restTimer.exerciseName}
          onDismiss={dismissRest}
          onTimerEnd={notifyTimerEnd}
          defaultRestSeconds={defaultRestSeconds}
          onChangeDefaultRest={changeDefaultRest}
        />
      )}

      <HistoryModal
        visible={historyVisible}
        sessions={history}
        onClose={() => setHistoryVisible(false)}
        onClearHistory={handleClearHistory}
      />

      <ExercisesManagerModal
        visible={managerVisible}
        exercises={exerciseCatalog}
        alternativesMap={alternativeMap}
        onClose={() => setManagerVisible(false)}
        onCreate={handleCreateExercise}
        onUpdate={handleUpdateExercise}
        onArchive={handleArchiveExercise}
        onSetAlternatives={handleSetExerciseAlternatives}
      />

      <ExerciseProgressionModal
        visible={progressionExercise !== null}
        exercise={progressionExercise}
        logs={progressionLogs}
        loading={progressionLoading}
        error={progressionError}
        onClose={closeProgression}
      />

      {routineManagerVisible && (
        <RoutinesManagerModal
          visible
          routines={routines}
          activeRoutineId={activeRoutine?.id ?? null}
          exercises={exerciseCatalog}
          initialCreate={routineCreateMode}
          onClose={closeRoutinesManager}
          onSelectRoutine={handleSelectRoutine}
          onCreateRoutine={handleCreateRoutine}
          onUpdateRoutine={handleUpdateRoutine}
          onArchiveRoutine={handleArchiveRoutine}
          onDuplicateRoutine={handleDuplicateRoutine}
          onLoadDefaultModel={handleLoadDefaultModel}
        />
      )}

      {showOnboarding && (
        <OnboardingModal
          visible
          initialName={displayName}
          onCompleteDefault={handleOnboardingDefault}
          onCreateCustom={handleOnboardingCustom}
          onOpenAuth={() => setAuthVisible(true)}
        />
      )}

      <AuthModal
        visible={authVisible}
        user={user}
        loading={authLoading}
        submitting={authSubmitting}
        error={authError}
        onLogin={loginAccount}
        onRegister={registerAccount}
        onLogout={logoutAccount}
        onClearError={clearAuthError}
        onClose={() => setAuthVisible(false)}
      />
    </SafeAreaView>
  )
}
