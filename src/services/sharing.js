// Shared progress, see supabase/devotional_progress.sql
import { RefusedError, call, hasServer } from './supabase.js'

export { RefusedError }
export const canShare = hasServer

export const startGroup = (name) => call('start', { p_name: name })
export const joinGroup = (code, name) => call('join', { p_code: code, p_name: name })
export const syncGroup = ({ code, readerId }, changes, since) =>
  call('sync', { p_code: code, p_reader: readerId, p_changes: changes, p_since: since })
