import { createClient } from '@supabase/supabase-js';
import type { LetterSnapshot } from '../types/platform';

/**
 * Public Supabase connection (browser-safe).
 * Only the publishable key is used in the browser — NEVER a service_role / sb_secret key.
 * Every table is protected by PostgreSQL Row-Level Security on the server.
 */
export const SUPABASE_URL: string =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://zjddgzzdtbgpaufzwvmx.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY: string =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  'sb_publishable_hb2iSW-2dDUr6gs9UGILQw_yJIfs5NP';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    // Dedicated storage key so this app never collides with other apps on shared origins
    storageKey: 'irg-platform-auth',
  },
});

export interface PublishedRow {
  id: string;
  slug: string;
  title: string;
  snapshot: LetterSnapshot;
  is_published: boolean;
  owner_id?: string | null;
  recipient_name?: string;
  sender_name?: string;
  updated_at: string;
}

/**
 * Public readers ONLY ever query irg_published_greetings filtered by is_published = true.
 * RLS on Supabase independently enforces this even if a caller changes parameters.
 */
export async function fetchPublishedGreetingBySlug(slug: string) {
  const clean = slug.trim().toLowerCase();
  return supabase
    .from('irg_published_greetings')
    .select('id, slug, title, snapshot, is_published, owner_id, recipient_name, sender_name, updated_at')
    .eq('slug', clean)
    .eq('is_published', true)
    .maybeSingle();
}
