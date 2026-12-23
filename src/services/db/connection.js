import * as SQLite from 'expo-sqlite'

let dbPromise = null

export async function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('isohome.db')
  }

  try {
    return await dbPromise
  } catch (error) {
    dbPromise = null
    throw error
  }
}
