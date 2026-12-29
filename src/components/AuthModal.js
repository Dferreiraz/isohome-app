import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import {
  Check,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../theme/colors'

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function AuthModal({
  visible,
  user = null,
  loading = false,
  submitting = false,
  error = null,
  onLogin,
  onRegister,
  onLogout,
  onClearError,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)

  const displayError = localError || error
  const isConnected = Boolean(user) && !loading

  const resetForm = () => {
    setPassword('')
    setLocalError(null)
    onClearError?.()
  }

  const handleClose = () => {
    resetForm()
    onClose?.()
  }

  const switchTab = (nextTab) => {
    setTab(nextTab)
    resetForm()
  }

  const handleSubmit = async () => {
    if (submitting || loading) return

    setLocalError(null)
    onClearError?.()

    const cleanEmail = email.trim()
    if (!isValidEmail(cleanEmail)) {
      setLocalError('Informe um e-mail válido.')
      return
    }
    if (password.length < 6) {
      setLocalError('Informe uma senha com pelo menos 6 caracteres.')
      return
    }

    try {
      if (tab === 'login') {
        await onLogin({ email: cleanEmail, password })
      } else {
        await onRegister({ name: name.trim(), email: cleanEmail, password })
      }
      setPassword('')
      setLocalError(null)
    } catch (submitError) {
      setLocalError(
        submitError?.message || 'Não foi possível concluir a operação.'
      )
    }
  }

  const handleLogout = async () => {
    if (loggingOut) return

    setLocalError(null)
    setLoggingOut(true)

    try {
      await onLogout()
      resetForm()
      onClose?.()
    } catch (logoutError) {
      setLocalError(logoutError?.message || 'Não foi possível sair da conta.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <UserCircle size={20} color={colors.primary} />
              <Text style={styles.title}>Conta IsoHome</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Fechar conta"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.stateText}>Carregando conta...</Text>
            </View>
          ) : isConnected ? (
            <View style={styles.connected}>
              <View style={styles.avatar}>
                <Check size={26} color={colors.background} />
              </View>
              <Text style={styles.connectedTitle}>Conectado</Text>
              <Text style={styles.connectedName}>
                {user.name || user.email || 'Conta IsoHome'}
              </Text>
              {user.name && user.email && (
                <Text style={styles.connectedEmail}>{user.email}</Text>
              )}
              <View style={styles.secureBadge}>
                <ShieldCheck size={14} color={colors.accent} />
                <Text style={styles.secureBadgeText}>
                  Sessão protegida com JWT
                </Text>
              </View>
              <Text style={styles.connectedHint}>
                Seus treinos continuam salvos no aparelho. A conta é opcional e
                serve para backup quando houver conexão.
              </Text>

              {displayError && (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {displayError}
                </Text>
              )}

              <TouchableOpacity
                style={[styles.logoutBtn, loggingOut && styles.buttonDisabled]}
                onPress={handleLogout}
                disabled={loggingOut}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Sair da conta"
                accessibilityState={{ disabled: loggingOut }}
              >
                <LogOut size={16} color={colors.danger} />
                <Text style={styles.logoutBtnText}>
                  {loggingOut ? 'Saindo...' : 'Sair'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.tabs}>
                <TouchableOpacity
                  style={[styles.tab, tab === 'login' && styles.tabActive]}
                  onPress={() => switchTab('login')}
                  activeOpacity={0.8}
                  accessibilityRole="tab"
                  accessibilityLabel="Entrar"
                  accessibilityState={{ selected: tab === 'login' }}
                >
                  <Text
                    style={[
                      styles.tabText,
                      tab === 'login' && styles.tabTextActive,
                    ]}
                  >
                    Entrar
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tab, tab === 'register' && styles.tabActive]}
                  onPress={() => switchTab('register')}
                  activeOpacity={0.8}
                  accessibilityRole="tab"
                  accessibilityLabel="Criar conta"
                  accessibilityState={{ selected: tab === 'register' }}
                >
                  <Text
                    style={[
                      styles.tabText,
                      tab === 'register' && styles.tabTextActive,
                    ]}
                  >
                    Criar conta
                  </Text>
                </TouchableOpacity>
              </View>

              {tab === 'register' && (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Nome (opcional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Como quer ser chamado?"
                    placeholderTextColor={colors.textSecondary}
                    value={name}
                    onChangeText={(value) => {
                      setName(value)
                      setLocalError(null)
                    }}
                    autoCapitalize="words"
                    accessibilityLabel="Nome opcional"
                  />
                </View>
              )}

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>E-mail</Text>
                <View style={styles.inputRow}>
                  <Mail size={15} color={colors.textSecondary} />
                  <TextInput
                    style={styles.inputInline}
                    placeholder="voce@email.com"
                    placeholderTextColor={colors.textSecondary}
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value)
                      setLocalError(null)
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="E-mail"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Senha</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Mínimo de 6 caracteres"
                  placeholderTextColor={colors.textSecondary}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value)
                    setLocalError(null)
                  }}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Senha"
                />
              </View>

              {displayError && (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {displayError}
                </Text>
              )}

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={
                  tab === 'login' ? 'Entrar na conta' : 'Criar conta'
                }
                accessibilityState={{ disabled: submitting }}
              >
                <LogIn size={17} color={colors.textPrimary} />
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? 'Aguarde...'
                    : tab === 'login'
                      ? 'Entrar'
                      : 'Criar conta'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.footerHint}>
                A conta é opcional. Você pode treinar offline sem cadastro e
                entrar depois apenas para backup.
              </Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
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
    marginBottom: 16,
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  field: {
    gap: 6,
    marginBottom: 12,
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    color: colors.textPrimary,
    fontSize: 14,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  inputInline: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    height: '100%',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.primary,
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  footerHint: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 14,
  },
  stateBox: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 10,
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  connected: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  connectedTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  connectedName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  connectedEmail: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  secureBadgeText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  connectedHint: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    marginTop: 6,
  },
  logoutBtnText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '800',
  },
})
