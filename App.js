import { useState, useEffect } from 'react'
import {
  StyleSheet,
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
  Clock,
  Volume2,
  VolumeX,
} from 'lucide-react-native'
import { Logo } from './src/components/Logo'
import { ExerciseCard } from './src/components/ExerciseCard'
import { RestTimerBar } from './src/components/RestTimerBar'
import { HistoryModal } from './src/components/HistoryModal'
import { WORKOUTS, CYCLE_PHASES } from './src/data/workouts'
import {
  initDatabase,
  getCycleState,
  getAppSettings,
  setSoundEnabled,
  setDefaultRestSeconds,
  updateCurrentWeek,
  saveWorkoutSession,
  getWorkoutHistory,
  clearWorkoutHistory,
} from './src/services/database'
import { updateRemoteWeek } from './src/services/api'
import { resetRemoteWorkouts, syncPendingWorkouts } from './src/services/sync'
import { useTimerFeedback } from './src/services/feedback'
import { colors } from './src/theme/colors'

function getPhaseForWeek(week) {
  if (week <= 4) return CYCLE_PHASES[0]
  if (week <= 8) return CYCLE_PHASES[1]
  return CYCLE_PHASES[2]
}

function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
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
  const [completedSets, setCompletedSets] = useState({})
  const [restTimer, setRestTimer] = useState(null)
  const [historyVisible, setHistoryVisible] = useState(false)
  const [history, setHistory] = useState([])
  const [soundEnabled, setSoundEnabledState] = useState(true)
  const [defaultRestSeconds, setDefaultRestSecondsState] = useState(60)
  const [sessionStartedAt, setSessionStartedAt] = useState(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [setDetails, setSetDetails] = useState({})
  const notifyTimerEnd = useTimerFeedback(soundEnabled)

  useEffect(() => {
    async function bootstrap() {
      await initDatabase()
      const state = await getCycleState()
      const settings = await getAppSettings()
      setWeek(state.current_week)
      setSoundEnabledState(settings.soundEnabled)
      setDefaultRestSecondsState(settings.defaultRestSeconds)
      if (state.last_workout) {
        setActiveWorkout(state.last_workout === 'A' ? 'B' : 'A')
      }
      const sessions = await getWorkoutHistory()
      setHistory(sessions)

      try {
        await setAudioModeAsync({ playsInSilentMode: true })
      } catch (error) {
        console.warn('Falha ao configurar o modo de áudio', error)
      }

      syncPendingWorkouts()
    }
    bootstrap()
  }, [])

  useEffect(() => {
    if (!sessionStartedAt) {
      setElapsedSeconds(0)
      return undefined
    }

    const updateElapsed = () => {
      setElapsedSeconds(
        Math.floor((Date.now() - sessionStartedAt) / 1000)
      )
    }

    updateElapsed()
    const interval = setInterval(updateElapsed, 1000)

    return () => clearInterval(interval)
  }, [sessionStartedAt])

  const workout = WORKOUTS[activeWorkout]
  const phase = getPhaseForWeek(week)

  const totalSets = workout.exercises.reduce((acc, ex) => acc + ex.sets, 0)
  const doneSets = workout.exercises.reduce(
    (acc, ex) => acc + (completedSets[ex.id]?.length || 0),
    0
  )
  const progressPercent =
    totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0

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

  const ensureSessionStarted = () => {
    setSessionStartedAt((prev) => prev ?? Date.now())
  }

  const handleToggleSet = (exerciseId, setNumber) => {
    const exercise = workout.exercises.find((ex) => ex.id === exerciseId)
    const current = completedSets[exerciseId] || []
    const isCompleting = !current.includes(setNumber)

    setCompletedSets((prev) => {
      const list = prev[exerciseId] || []
      const updated = list.includes(setNumber)
        ? list.filter((n) => n !== setNumber)
        : [...list, setNumber]

      return { ...prev, [exerciseId]: updated }
    })

    if (isCompleting) {
      ensureSessionStarted()

      if (exercise) {
        setRestTimer({
          key: Date.now(),
          seconds: exercise.restSeconds || defaultRestSeconds,
          exerciseName: exercise.name,
        })
      }
    } else {
      setSetDetails((prev) => {
        const exerciseDetails = prev[exerciseId]
        if (!exerciseDetails?.[setNumber]) return prev

        const nextExerciseDetails = { ...exerciseDetails }
        delete nextExerciseDetails[setNumber]
        return { ...prev, [exerciseId]: nextExerciseDetails }
      })
    }
  }

  const handleChangeSetDetail = (exerciseId, setNumber, field, value) => {
    setSetDetails((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setNumber]: {
          ...(prev[exerciseId]?.[setNumber] || {}),
          [field]: value,
        },
      },
    }))
  }

  const handleToggleSound = async () => {
    const nextValue = !soundEnabled
    setSoundEnabledState(nextValue)

    try {
      await setSoundEnabled(nextValue)
    } catch (error) {
      console.warn('Falha ao salvar a preferência de som', error)
      setSoundEnabledState(!nextValue)
    }
  }

  const handleChangeDefaultRest = async (value) => {
    setDefaultRestSecondsState(value)

    try {
      await setDefaultRestSeconds(value)
    } catch (error) {
      console.warn('Falha ao salvar o descanso padrão', error)
    }
  }

  const handleFinishWorkout = async () => {
    if (doneSets === 0) {
      Alert.alert(
        'Nenhuma série marcada',
        'Marque pelo menos uma série antes de finalizar o treino.'
      )
      return
    }

    const currentSetsMap = {}
    for (const ex of workout.exercises) {
      if (completedSets[ex.id]?.length) {
        currentSetsMap[ex.id] = completedSets[ex.id]
      }
    }

    const durationSeconds = sessionStartedAt
      ? Math.max(1, Math.round((Date.now() - sessionStartedAt) / 1000))
      : null

    await saveWorkoutSession({
      workoutType: activeWorkout,
      weekNumber: week,
      completedSetsMap: currentSetsMap,
      setDetailsMap: setDetails,
      durationSeconds,
    })

    const sessions = await getWorkoutHistory()
    setHistory(sessions)
    setCompletedSets({})
    setSetDetails({})
    setRestTimer(null)
    setSessionStartedAt(null)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

    const nextWorkout = activeWorkout === 'A' ? 'B' : 'A'
    setActiveWorkout(nextWorkout)

    syncPendingWorkouts()

    Alert.alert(
      'Treino finalizado!',
      `Sessão salva no histórico. Próximo sugerido: Treino ${nextWorkout}.`
    )
  }

  const handleClearHistory = async () => {
    try {
      await clearWorkoutHistory()

      setWeek(1)
      setActiveWorkout('A')
      setHistory([])
      setCompletedSets({})
      setSetDetails({})
      setRestTimer(null)
      setSessionStartedAt(null)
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
                onPress={handleToggleSound}
                activeOpacity={0.8}
              >
                {soundEnabled ? (
                  <Volume2 size={20} color={colors.textPrimary} />
                ) : (
                  <VolumeX size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setHistoryVisible(true)}
                activeOpacity={0.8}
              >
                <History size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.headerMeta}>
            <Text style={styles.cycleTag}>ABA / BAB • Ciclo de 12 Semanas</Text>
            {sessionStartedAt !== null && (
              <View style={styles.sessionTimer}>
                <Clock size={12} color={colors.accent} />
                <Text style={styles.sessionTimerText}>
                  {formatClock(elapsedSeconds)}
                </Text>
              </View>
            )}
          </View>
        </View>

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
            >
              <Minus size={16} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.weekBtn}
              onPress={() => handleChangeWeek(1)}
              activeOpacity={0.8}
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
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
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

        {workout.exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            completedSets={completedSets[exercise.id] || []}
            onToggleSet={handleToggleSet}
            setDetails={setDetails[exercise.id] || {}}
            onChangeSetDetail={handleChangeSetDetail}
            onTimerStart={ensureSessionStarted}
            onTimerEnd={notifyTimerEnd}
          />
        ))}

        <TouchableOpacity
          style={[
            styles.finishBtn,
            doneSets === 0 && styles.finishBtnDisabled,
          ]}
          onPress={handleFinishWorkout}
          activeOpacity={0.85}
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
          onDismiss={() => setRestTimer(null)}
          onTimerEnd={notifyTimerEnd}
          defaultRestSeconds={defaultRestSeconds}
          onChangeDefaultRest={handleChangeDefaultRest}
        />
      )}

      <HistoryModal
        visible={historyVisible}
        sessions={history}
        onClose={() => setHistoryVisible(false)}
        onClearHistory={handleClearHistory}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
    gap: 6,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cycleTag: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  sessionTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sessionTimerText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  weekCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  weekLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  phaseLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  weekControls: {
    flexDirection: 'row',
    gap: 8,
  },
  weekBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  progressSection: {
    marginBottom: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  workoutSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    flex: 1,
    paddingRight: 8,
  },
  progressText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  finishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
  },
  finishBtnDisabled: {
    opacity: 0.45,
  },
  finishBtnText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
})