// Names and shared progress, see supabase/devotional_progress.sql
import { RefusedError, call, hasServer } from './supabase.js'

export { RefusedError }
export const canShare = hasServer

/** Answers { taken } when somebody already reads with that name, until the reader says it is them */
export const enterName = (name, isMe, code = null) => call('enter', { p_name: name, p_is_me: isMe, p_code: code })
export const readAlone = ({ code, readerId }) => call('read_alone', { p_code: code, p_reader: readerId })
export const syncGroup = ({ code, readerId }, changes, since) =>
  call('sync', { p_code: code, p_reader: readerId, p_changes: changes, p_since: since })
