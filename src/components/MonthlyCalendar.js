import { View, Text, StyleSheet } from 'react-native'
import { colors } from '../theme/colors'
import { buildMonthCells, getWorkoutDays } from '../utils/calendar'

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export function MonthlyCalendar({ sessions = [], reference }) {
  const workoutDays = getWorkoutDays(sessions, reference)
  const cells = buildMonthCells(reference.year, reference.month)

  return (
    <View style={styles.calendar}>
      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((label, index) => (
          <Text key={`${label}-${index}`} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      <View style={styles.daysGrid}>
        {cells.map((day, index) => (
          <View
            key={day === null ? `empty-${index}` : `day-${day}`}
            style={styles.dayCell}
          >
            {day !== null && (
              <View
                style={[
                  styles.dayInner,
                  workoutDays.has(day) && styles.dayWorkout,
                ]}
                accessible
                accessibilityLabel={`Dia ${day}${
                  workoutDays.has(day) ? ', treino concluído' : ''
                }`}
              >
                <Text
                  style={[
                    styles.dayText,
                    workoutDays.has(day) && styles.dayTextWorkout,
                  ]}
                >
                  {day}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  calendar: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayWorkout: {
    backgroundColor: colors.accent,
  },
  dayText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  dayTextWorkout: {
    color: colors.background,
    fontWeight: '800',
  },
})
