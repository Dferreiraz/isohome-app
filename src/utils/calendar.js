export function getCalendarMonth(sessions = [], fallbackDate = new Date()) {
  const latest = sessions[0]
  const date = latest?.completed_at
    ? new Date(latest.completed_at)
    : fallbackDate

  return { year: date.getFullYear(), month: date.getMonth() }
}

export function shiftMonth({ year, month }, delta) {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function getWorkoutDays(sessions = [], { year, month } = {}) {
  const days = new Set()

  for (const session of sessions) {
    if (!session.completed_at) continue

    const date = new Date(session.completed_at)
    if (date.getFullYear() === year && date.getMonth() === month) {
      days.add(date.getDate())
    }
  }

  return days
}

export function buildMonthCells(year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstWeekday = new Date(year, month, 1).getDay()
  const cells = []

  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day)

  return cells
}
