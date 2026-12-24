// Shared progress lives in Supabase (see supabase/devotional_progress.sql).
// The publishable key is meant to be public; the database only allows these three calls.
const BASE_URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const canShare = Boolean(BASE_URL && KEY)

/** The server answered and refused, with a message written for the reader */
export class RefusedError extends Error {}

async function call(name, body) {
  const response = await fetch(`${BASE_URL}/rest/v1/rpc/devotional_${name}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout?.(20_000), // not available on iOS 15
  })
  const result = await response.json()

  // P0001 is a message our own database functions raise
  if (result?.code === 'P0001') throw new RefusedError(result.message)
  if (!response.ok) throw new Error(`Sharing request failed: ${response.status}`)
  return result
}

export const startGroup = (name) => call('start', { p_name: name })
export const joinGroup = (code, name) => call('join', { p_code: code, p_name: name })
export const syncGroup = ({ code, readerId }, changes, since) =>
  call('sync', { p_code: code, p_reader: readerId, p_changes: changes, p_since: since })
