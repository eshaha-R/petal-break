/**
 * Optional cloud sync through Supabase (free tier is plenty). It is only switched on
 * when the build has VITE_SUPABASE_URL and VITE_SUPABASE_KEY; otherwise none of this
 * code is even downloaded and the app stays fully local.
 *
 * Sign-in is email + password (see signIn below for why).
 *
 * Model: localStorage stays the source of truth on each device (offline-first). On
 * sign-in, on app focus and shortly after each change, the device pulls the cloud
 * copy, merges it with `mergeSaves`, and writes the merged result back.
 * One row per user in `public.saves`, protected by row-level security
 * (see docs/SYNC_SETUP.md for the SQL).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SaveData } from './storage'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_KEY

export const cloudEnabled = Boolean(URL && KEY)

let clientPromise: Promise<SupabaseClient> | null = null

export function cloudClient(): Promise<SupabaseClient> {
  if (!cloudEnabled) return Promise.reject(new Error('Cloud sync is not configured'))
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL as string, KEY as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    }),
  )
  return clientPromise
}

/**
 * Email + password. Chosen over magic links on purpose: an app installed to the
 * iPhone home screen has its own storage, so a link opened from the Mail app would
 * sign in Safari, not the app. A password works the same everywhere.
 */
export async function signIn(email: string, password: string): Promise<void> {
  const sb = await cloudClient()
  const { error } = await sb.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** Returns true when the project asks for email confirmation before the first sign-in. */
export async function signUp(email: string, password: string): Promise<boolean> {
  const sb = await cloudClient()
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  })
  if (error) throw error
  return !data.session
}

export async function signOut(): Promise<void> {
  const sb = await cloudClient()
  await sb.auth.signOut({ scope: 'local' })
}

export interface CloudUser {
  id: string
  email: string
}

export async function watchUser(cb: (user: CloudUser | null) => void): Promise<() => void> {
  const sb = await cloudClient()
  const { data } = sb.auth.onAuthStateChange((_event, session) => {
    const u = session?.user
    cb(u ? { id: u.id, email: u.email ?? '' } : null)
  })
  return () => data.subscription.unsubscribe()
}

export async function pullSave(userId: string): Promise<SaveData | null> {
  const sb = await cloudClient()
  const { data, error } = await sb.from('saves').select('data').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return (data?.data as SaveData | undefined) ?? null
}

export async function pushSave(userId: string, save: SaveData): Promise<void> {
  const sb = await cloudClient()
  const { error } = await sb
    .from('saves')
    .upsert({ user_id: userId, data: save, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) throw error
}
