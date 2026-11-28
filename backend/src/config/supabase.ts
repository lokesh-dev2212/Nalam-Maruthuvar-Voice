import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

function hasRealValue(value: string): boolean {
  return Boolean(value && !value.startsWith('your_') && value.startsWith('http'));
}

export function isSupabaseConfigured(): boolean {
  return hasRealValue(env.supabaseUrl) && Boolean(env.supabaseAnonKey && !env.supabaseAnonKey.startsWith('your_'));
}

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a configured Supabase client when credentials are present,
 * or null in offline/foundation mode so startup never fails on missing keys.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(env.supabaseUrl, env.supabaseAnonKey);
  }

  return cachedClient;
}

