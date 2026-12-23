import * as Haptics from 'expo-haptics'

export function fireTimerHaptics() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {}
  )
  setTimeout(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }, 150)
}
