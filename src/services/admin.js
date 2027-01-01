// What only an admin can ask. The database knows the devices of the admin
// (supabase/devotional_visits.sql); this file only carries the key of this device.
import { computed, ref } from 'vue'
import { browser, device } from '../composables/device.js'
import { RefusedError, call, hasServer, post } from './supabase.js'

const STORAGE_KEY = 'devotional-admin-device'

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const pass = ref(load(STORAGE_KEY)) // { key, id, number, allowed }
export const isAllowed = computed(() => Boolean(pass.value?.allowed))
/** The number that shows on both screens while this device waits, or null */
export const waitingNumber = computed(() => (pass.value && !pass.value.allowed ? pass.value.number : null))

window.addEventListener('storage', ({ key }) => {
  if (key === STORAGE_KEY) pass.value = load(STORAGE_KEY)
})

function keep(newPass) {
  pass.value = newPass
  try {
    if (newPass) localStorage.setItem(STORAGE_KEY, JSON.stringify(newPass))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Private browsing can refuse storage; the page then opens until the app closes
  }
}

async function enter({ ask = true, name = '', token } = {}) {
  const key = pass.value?.key ?? crypto.randomUUID()
  const answer = await call('admin_enter', { p_key: key, p_ask: ask, p_name: name, p_device: device, p_browser: browser }, { token })
  keep(answer.id ? { key, ...answer } : null)
}

/** Ask the admin's other devices to let this one in */
export const askToEnter = (name) => enter({ name })
/** Look whether one of them did. Nobody waits any more when they said no, or after 15 minutes. */
export const lookAgain = () => enter({ ask: false })

// ---- With the account of the admin: for the first device, or when no other device is at hand ----

/** Send an email with a code and a link. It never makes a new account. */
export const sendCode = (email) => {
  const back = encodeURIComponent(location.origin + location.pathname)
  return post(`auth/v1/otp?redirect_to=${back}`, { email, create_user: false })
}

// The account lets the device in, and then it is not needed any more
async function enterWithAccount({ access_token: token }) {
  await enter({ token })
  post('auth/v1/logout?scope=local', {}, { token }).catch(() => {})
}

export const signIn = async (email, code) => enterWithAccount(await post('auth/v1/verify', { type: 'email', email, token: code }))

/** The link in the email comes back to the app with the session in the address */
export const signInWithLink = (answer) => enterWithAccount(Object.fromEntries(new URLSearchParams(answer)))

// Before January 2027 a device kept the session of the account. It comes in without a new email.
const OLD_KEY = 'devotional-admin'
const oldSession = load(OLD_KEY)
if (hasServer && oldSession && !pass.value) {
  post('auth/v1/token?grant_type=refresh_token', { refresh_token: oldSession.refresh })
    .then(enterWithAccount)
    .then(() => localStorage.removeItem(OLD_KEY))
    .catch((error) => { if (error.status >= 400 && error.status < 500 && error.status !== 429) localStorage.removeItem(OLD_KEY) })
}

// ---- The page ----

async function ask(name, body) {
  try {
    return await call(name, { ...body, p_key: pass.value?.key })
  } catch (error) {
    if (error instanceof RefusedError && name !== 'admin_decide') keep(null) // removed on another device
    throw error
  }
}

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone

export const loadOverview = (from) => ask('admin_overview', { p_from: from, p_zone: zone })
export const loadPerson = (id, before = null) => ask('admin_person', { p_person: id, p_before: before })

/** The devices that ask and those that can open the page: { asking, allowed } */
export const loadDevices = () => ask('admin_devices_list', {})
/** Let a device in, or turn it away for good */
export const decide = (id, allow) => ask('admin_decide', { p_device: id, p_allow: allow })

export const isThisDevice = (id) => id === pass.value?.id
export async function removeThisDevice() {
  const { id } = pass.value
  await decide(id, false).catch((error) => { if (!(error instanceof RefusedError)) throw error })
  keep(null)
}
