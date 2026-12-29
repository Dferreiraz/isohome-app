import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'isohome.auth.token'
const USER_KEY = 'isohome.auth.user'

let cache = {
  loaded: false,
  token: null,
  user: null,
}

const listeners = new Set()

function getSnapshot() {
  return {
    token: cache.token,
    user: cache.user,
  }
}

function notifyListeners() {
  const snapshot = getSnapshot()
  listeners.forEach((listener) => {
    try {
      listener(snapshot)
    } catch (error) {
      console.warn('Falha ao notificar alteração de autenticação', error)
    }
  })
}

function parseStoredUser(value) {
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

async function readSecureItem(key) {
  try {
    return await SecureStore.getItemAsync(key)
  } catch (error) {
    console.warn('Falha ao ler armazenamento seguro', key, error)
    return null
  }
}

async function writeSecureItem(key, value) {
  try {
    await SecureStore.setItemAsync(key, value)
    return true
  } catch (error) {
    console.warn('Falha ao gravar armazenamento seguro', key, error)
    return false
  }
}

async function deleteSecureItem(key) {
  try {
    await SecureStore.deleteItemAsync(key)
  } catch (error) {
    console.warn('Falha ao remover item do armazenamento seguro', key, error)
  }
}

export async function getAuthSession() {
  if (!cache.loaded) {
    const [token, rawUser] = await Promise.all([
      readSecureItem(TOKEN_KEY),
      readSecureItem(USER_KEY),
    ])
    cache = {
      loaded: true,
      token: token || null,
      user: parseStoredUser(rawUser),
    }
  }

  return getSnapshot()
}

export async function getAuthToken() {
  if (!cache.loaded) {
    const session = await getAuthSession()
    return session.token
  }
  return cache.token
}

export async function getStoredUser() {
  const session = await getAuthSession()
  return session.user
}

export async function saveAuthSession({ token, user = null }) {
  const normalizedToken = token ? String(token) : null
  if (!normalizedToken) {
    throw new Error('Token de autenticação ausente.')
  }

  cache = {
    loaded: true,
    token: normalizedToken,
    user: user ?? null,
  }

  const writes = [writeSecureItem(TOKEN_KEY, normalizedToken)]
  if (user) {
    writes.push(writeSecureItem(USER_KEY, JSON.stringify(user)))
  } else {
    writes.push(deleteSecureItem(USER_KEY))
  }
  await Promise.all(writes)
  notifyListeners()
  return getSnapshot()
}

export async function updateStoredUser(user) {
  if (!cache.loaded) {
    await getAuthSession()
  }

  cache = {
    ...cache,
    user: user ?? null,
  }

  if (user) {
    await writeSecureItem(USER_KEY, JSON.stringify(user))
  } else {
    await deleteSecureItem(USER_KEY)
  }
  notifyListeners()
  return getSnapshot()
}

export async function setAuthToken(token) {
  const session = await getAuthSession()
  return saveAuthSession({ token, user: session.user })
}

export async function setStoredUser(user) {
  return updateStoredUser(user)
}

export async function clearAuthSession() {
  cache = {
    loaded: true,
    token: null,
    user: null,
  }

  await Promise.all([deleteSecureItem(TOKEN_KEY), deleteSecureItem(USER_KEY)])
  notifyListeners()
  return getSnapshot()
}

export function subscribeAuth(listener) {
  if (typeof listener !== 'function') return () => {}
  listeners.add(listener)
  return () => listeners.delete(listener)
}
