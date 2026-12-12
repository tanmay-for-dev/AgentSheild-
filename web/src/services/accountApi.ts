import { createClient } from '@supabase/supabase-js';

export const apiBase = import.meta.env.VITE_FLOWERROOT_API_URL || 'https://flower-root.onrender.com';
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://mvkmhrgxktmmysbomxig.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_yE4U9EmLgo0LCWOqgW9Z4w_F8WD59eQ',
);

export interface Agent { id: string; name: string; policy_version: string }
export interface AgentKey { id: string; label: string; prefix: string; created_at: string; revoked_at: string | null }
export interface SecurityEvent { trace_id: string; created_at: string; stage: string; outcome: string; reason_code: string; category: string | null; policy_version: string }

export async function accountApi<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error('Sign in to continue.');
  const response = await fetch(`${apiBase}/account${path}`, {
    method, headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(75_000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : 'Request failed. Check your connection and try again.');
  return result as T;
}
