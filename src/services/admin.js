// Signing in as an admin, and what only an admin can ask. Who is an admin is up to
// the database (supabase/devotional_visits.sql); this file only carries the key.
import { computed, ref } from 'vue'
import { call, post } from './supabase.js'

const STORAGE_KEY = 'devotional-admin'

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

const session = ref(loadSession()) // { access, refresh, until }
export const isSignedIn = computed(() => Boolean(session.value))

// A session can be renewed only once, so every tab has to know the newest one
window.addEventListener('storage', ({ key }) => {
  if (key === STORAGE_KEY) session.value = loadSession()
})

function keep(answer) {
  session.value = answer && {
    access: answer.access_token,
    refresh: answer.refresh_token,
    until: Date.now() + Number(answer.expires_in) * 1000,
  }
  try {
    if (answer) localStorage.setItem(STORAGE_KEY, JSON.stringify(session.value))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Private browsing can refuse storage; the session then lasts until the app closes
  }
}

/** Send an email with a code and a link. It never makes a new account. */
export const sendCode = (email) => {
  const back = encodeURIComponent(location.origin + location.pathname)
  return post(`auth/v1/otp?redirect_to=${back}`, { email, create_user: false })
}

export const signIn = async (email, code) => keep(await post('auth/v1/verify', { type: 'email', email, token: code }))

/** The link in the email comes back to the app with the session in the address */
export const signInWithLink = (answer) => keep(Object.fromEntries(new URLSearchParams(answer)))

export function signOut() {
  const token = session.value?.access
  keep(null)
  if (token) post('auth/v1/logout?scope=local', {}, { token }).catch(() => {}) // signed out here in any case
}

let renewal
function renew() {
  renewal ??= post('auth/v1/token?grant_type=refresh_token', { refresh_token: session.value?.refresh })
    .then(keep)
    .catch((error) => {
      if (error.status >= 400 && error.status < 500 && error.status !== 429) keep(null) // the session has ended
      throw error
    })
    .finally(() => { renewal = null })
  return renewal
}

async function ask(name, body) {
  if (!(session.value?.until - Date.now() > 60_000)) await renew()
  try {
    return await call(name, body, { token: session.value.access })
  } catch (error) {
    if (error.status !== 401) throw error
    await renew()
    return call(name, body, { token: session.value.access })
  }
}

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone

export const loadOverview = (from) => ask('admin_overview', { p_from: from, p_zone: zone })
export const loadPerson = (id, before = null) => ask('admin_person', { p_person: id, p_before: before })
