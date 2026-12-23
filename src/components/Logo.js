import { View, Text, StyleSheet } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { colors } from '../theme/colors'

export function Logo({ size = 44, showText = true }) {
  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 56 56" fill="none">
        <Path
          d="M28 4L49 16V40L28 52L7 40V16L28 4Z"
          fill={colors.surface}
          stroke={colors.primary}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Linha de tensão isométrica */}
        <Path
          d="M14 28H22L26 20L30 36L34 28H42"
          stroke={colors.accent}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      {showText && (
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            Iso<Text style={styles.titleAccent}>Home</Text>
          </Text>
          <View style={styles.dot} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  titleAccent: {
    color: colors.primary,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
    marginLeft: 3,
    marginBottom: 2,
  },
})
