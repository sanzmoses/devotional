// The server behind shared ticks and visits (see the files in supabase/).
// The publishable key is meant to be public; the database only allows the functions the app calls.
const BASE_URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const hasServer = Boolean(BASE_URL && KEY)

/** The server answered and refused, with a message written for the reader */
export class RefusedError extends Error {}

export async function post(path, body, { token, keepalive } = {}) {
  const response = await fetch(`${BASE_URL}/${path}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
    keepalive, // finishes even when the page closes
    signal: AbortSignal.timeout?.(20_000), // not available on iOS 15
  })
  const result = response.status === 204 ? null : await response.json()

  // P0001 is a message our own database functions raise
  if (result?.code === 'P0001') throw new RefusedError(result.message)
  if (!response.ok) throw Object.assign(new Error(`Request failed: ${response.status}`), { status: response.status })
  return result
}

/** Call one of our database functions */
export const call = (name, body, options) => post(`rest/v1/rpc/devotional_${name}`, body, options)
