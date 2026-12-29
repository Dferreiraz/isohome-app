import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import {
  Dumbbell,
  LogIn,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Logo } from './Logo'
import { colors } from '../theme/colors'

export function OnboardingModal({
  visible,
  initialName = '',
  onCompleteDefault,
  onCreateCustom,
  onOpenAuth,
}) {
  const insets = useSafeAreaInsets()
  const [name, setName] = useState(initialName || '')
  const [busyAction, setBusyAction] = useState(null)
  const [error, setError] = useState(null)

  const handleDefault = async () => {
    if (busyAction) return
    setBusyAction('default')
    setError(null)

    try {
      await onCompleteDefault(name.trim())
    } catch (actionError) {
      setError(
        actionError?.message ||
          'Não foi possível preparar o modelo pronto. Tente novamente.'
      )
    } finally {
      setBusyAction(null)
    }
  }

  const handleCustom = async () => {
    if (busyAction) return
    setBusyAction('custom')
    setError(null)

    try {
      await onCreateCustom(name.trim())
    } catch (actionError) {
      setError(
        actionError?.message ||
          'Não foi possível iniciar seu treino. Tente novamente.'
      )
    } finally {
      setBusyAction(null)
    }
  }

  const isBusy = busyAction !== null

  return (
    <Modal
      visible={visible}
      animationType="fade"
      onRequestClose={() => {}}
      statusBarTranslucent
    >
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: 28 + insets.top,
              paddingBottom: 28 + insets.bottom,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <Logo size={64} showText={false} />
            <Text style={styles.title}>Bem-vindo ao IsoHome</Text>
            <Text style={styles.subtitle}>
              Monte sua ficha do seu jeito. O app funciona 100% offline e você
              não precisa criar conta para começar.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Como quer ser chamado?</Text>
            <TextInput
              style={styles.input}
              placeholder="Seu nome ou apelido (opcional)"
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={(value) => {
                setName(value)
                setError(null)
              }}
              autoCapitalize="words"
              maxLength={60}
              accessibilityLabel="Como quer ser chamado?"
            />
            <Text style={styles.cardHint}>
              Esse nome fica salvo apenas no seu aparelho.
            </Text>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                busyAction === 'custom' && styles.btnDisabled,
              ]}
              onPress={handleCustom}
              disabled={isBusy}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Criar meu primeiro treino"
              accessibilityState={{ disabled: isBusy }}
            >
              {busyAction === 'custom' ? (
                <ActivityIndicator color={colors.textPrimary} size="small" />
              ) : (
                <Plus size={18} color={colors.textPrimary} />
              )}
              <Text style={styles.primaryBtnText}>
                Criar meu primeiro treino
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                busyAction === 'default' && styles.btnDisabled,
              ]}
              onPress={handleDefault}
              disabled={isBusy}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Usar modelo pronto (Treino A/B em casa)"
              accessibilityState={{ disabled: isBusy }}
            >
              {busyAction === 'default' ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Dumbbell size={18} color={colors.accent} />
              )}
              <Text style={styles.secondaryBtnText}>
                Usar modelo pronto (Treino A/B em casa)
              </Text>
            </TouchableOpacity>

            <View style={styles.offlineRow}>
              <ShieldCheck size={14} color={colors.textSecondary} />
              <Text style={styles.offlineText}>
                Seus dados ficam no SQLite local. Nuvem é opcional.
              </Text>
            </View>
          </View>

          {error && (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          )}

          <View style={styles.tips}>
            <View style={styles.tipRow}>
              <Sparkles size={14} color={colors.primary} />
              <Text style={styles.tipText}>
                Crie fichas como “Peito e Tríceps” e ajuste séries, tempo e
                ordem dos exercícios.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.accountLink}
            onPress={onOpenAuth}
            disabled={isBusy}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Já tenho conta — Entrar"
          >
            <LogIn size={14} color={colors.textSecondary} />
            <Text style={styles.accountLinkText}>Já tenho conta — Entrar</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    gap: 18,
  },
  brand: {
    alignItems: 'center',
    gap: 10,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 340,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  cardLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    color: colors.textPrimary,
    fontSize: 14,
  },
  cardHint: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: -4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  offlineText: {
    color: colors.textSecondary,
    fontSize: 11,
    flexShrink: 1,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  tips: {
    paddingHorizontal: 6,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  tipText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  accountLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  accountLinkText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
})
