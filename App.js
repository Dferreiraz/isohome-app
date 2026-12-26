import { useState, useEffect, useCallback } from 'react'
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
} from 'lucide-react-native'
import { Logo } from './src/components/Logo'
import { ExerciseCard } from './src/components/ExerciseCard'
import { RestTimerBar } from './src/components/RestTimerBar'
import { HistoryModal } from './src/components/HistoryModal'
import { SessionTimer } from './src/components/SessionTimer'
import { ExercisesManagerModal } from './src/components/ExercisesManagerModal'
import { ExerciseProgressionModal } from './src/components/ExerciseProgressionModal'
import { WORKOUTS, CYCLE_PHASES } from './src/data/workouts'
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
} from './src/services/database'
import { updateRemoteWeek } from './src/services/api'
import {
  resetRemoteWorkouts,
  syncPendingWorkouts,
  pushExerciseToRemote,
  pushExerciseArchiveToRemote,
  pushExerciseAlternativesToRemote,
} from './src/services/sync'
import { useAppSettings } from './src/hooks/useAppSettings'
import { useWorkoutSession } from './src/hooks/useWorkoutSession'
import { useExerciseProgression } from './src/hooks/useExerciseProgression'
import { useExerciseProgressionView } from './src/hooks/useExerciseProgressionView'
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
  const [activeWorkout, setActiveWorkout] = useState('A')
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

  const {
    soundEnabled,
    defaultRestSeconds,
    notifyTimerEnd,
    loadSettings,
    toggleSound,
    changeDefaultRest,
  } = useAppSettings()

  const workout = WORKOUTS[activeWorkout]
  const phase = getPhaseForWeek(week)

  const sessionExercises = workout.exercises.map((exercise) => {
    const swap = exerciseSwaps[exercise.id]

    if (!swap) {
      return { ...exercise, slotId: exercise.id }
    }

    return {
      ...exercise,
      ...swap,
      id: swap.id,
      slotId: exercise.id,
      sets: swap.defaultSets || exercise.sets,
      targetLabel: swap.defaultRepsOrTime || exercise.targetLabel,
      type: swap.isIsometric ? 'isometric' : 'dynamic',
      targetSeconds: swap.isIsometric
        ? Number(swap.defaultRepsOrTime) || exercise.targetSeconds
        : undefined,
      instructions: swap.notes || exercise.instructions,
      restSeconds: exercise.restSeconds,
    }
  })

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
    workoutType: activeWorkout,
    weekNumber: week,
    defaultRestSeconds,
  })

  const totalSets = workout.exercises.reduce((acc, ex) => acc + ex.sets, 0)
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

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      try {
        await initDatabase()
        const state = await getCycleState()

        if (!isMounted) return

        setWeek(state.current_week)
        if (state.last_workout) {
          setActiveWorkout(state.last_workout === 'A' ? 'B' : 'A')
        }

        await loadSettings()
        const sessions = await getWorkoutHistory()
        setHistory(sessions)
        await loadExerciseCatalog()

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
  }, [retryTick, loadSettings, loadExerciseCatalog])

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
      await saveSession()
      const sessions = await getWorkoutHistory()
      setHistory(sessions)
      setExerciseSwaps({})
      setProgressionRefresh((prev) => prev + 1)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

      const nextWorkout = activeWorkout === 'A' ? 'B' : 'A'
      setActiveWorkout(nextWorkout)

      syncPendingWorkouts()

      Alert.alert(
        'Treino finalizado!',
        `Sessão salva no histórico. Próximo sugerido: Treino ${nextWorkout}.`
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
      setActiveWorkout('A')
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
            <Logo size={40} />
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
                  <Volume2 size={20} color={colors.textPrimary} />
                ) : (
                  <VolumeX size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setManagerVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Gerenciar exercícios"
              >
                <Dumbbell size={20} color={colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setHistoryVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Abrir histórico de treinos"
              >
                <History size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.headerMeta}>
            <Text style={styles.cycleTag}>ABA / BAB • Ciclo de 12 Semanas</Text>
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

        <View style={styles.tabs}>
          {['A', 'B'].map((key) => {
            const isActive = activeWorkout === key
            return (
              <TouchableOpacity
                key={key}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => setActiveWorkout(key)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityLabel={WORKOUTS[key].title}
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {WORKOUTS[key].title}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.workoutSubtitle}>{workout.subtitle}</Text>
            <Text style={styles.progressText}>
              {doneSets}/{totalSets} séries ({progressPercent}%)
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>
        </View>

        {sessionExercises.map((exercise) => (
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
        ))}

        <TouchableOpacity
          style={[styles.finishBtn, doneSets === 0 && styles.finishBtnDisabled]}
          onPress={handleFinishWorkout}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Finalizar treino ${activeWorkout}`}
          accessibilityState={{ disabled: doneSets === 0 }}
        >
          <CheckCircle2 size={20} color={colors.textPrimary} />
          <Text style={styles.finishBtnText}>
            Finalizar Treino {activeWorkout}
          </Text>
        </TouchableOpacity>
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
    </SafeAreaView>
  )
}
