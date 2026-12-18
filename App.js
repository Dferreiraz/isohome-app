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
import { Minus, Plus, History, CheckCircle2 } from 'lucide-react-native'
import { Logo } from './src/components/Logo'
import { ExerciseCard } from './src/components/ExerciseCard'
import { RestTimerBar } from './src/components/RestTimerBar'
import { HistoryModal } from './src/components/HistoryModal'
import { WORKOUTS, CYCLE_PHASES } from './src/data/workouts'
import {
  initDatabase,
  getCycleState,
  updateCurrentWeek,
  saveWorkoutSession,
  getWorkoutHistory,
  clearWorkoutHistory,
} from './src/services/database'
import { updateRemoteWeek } from './src/services/api'
import { resetRemoteWorkouts, syncPendingWorkouts } from './src/services/sync'
import { colors } from './src/theme/colors'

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
  const [completedSets, setCompletedSets] = useState({})
  const [restTimer, setRestTimer] = useState(null)
  const [historyVisible, setHistoryVisible] = useState(false)
  const [history, setHistory] = useState([])

  useEffect(() => {
    async function bootstrap() {
      await initDatabase()
      const state = await getCycleState()
      setWeek(state.current_week)
      if (state.last_workout) {
        setActiveWorkout(state.last_workout === 'A' ? 'B' : 'A')
      }
      const sessions = await getWorkoutHistory()
      setHistory(sessions)

      syncPendingWorkouts()
    }
    bootstrap()
  }, [])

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

    if (isCompleting && exercise && exercise.restSeconds > 0) {
      setRestTimer({
        key: Date.now(),
        seconds: exercise.restSeconds,
        exerciseName: exercise.name,
      })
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

    await saveWorkoutSession({
      workoutType: activeWorkout,
      weekNumber: week,
      completedSetsMap: currentSetsMap,
    })

    const sessions = await getWorkoutHistory()
    setHistory(sessions)
    setCompletedSets({})
    setRestTimer(null)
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
      const remoteIds = await clearWorkoutHistory()

      setWeek(1)
      setActiveWorkout('A')
      setHistory([])
      setCompletedSets({})
      setRestTimer(null)
      setHistoryVisible(false)

      resetRemoteWorkouts(remoteIds)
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
            paddingBottom: (restTimer ? 110 : 40) + insets.bottom,
          },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Logo size={40} />
            <TouchableOpacity
              style={styles.historyBtn}
              onPress={() => setHistoryVisible(true)}
              activeOpacity={0.8}
            >
              <History size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.cycleTag}>ABA / BAB • Ciclo de 12 Semanas</Text>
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
  historyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleTag: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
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