-- Additive migration: preserves existing agents, policies, keys and events.
alter table public.api_keys add column if not exists label text not null default 'Existing key';
alter table public.api_keys add column if not exists key_prefix text not null default 'legacy';
alter table public.api_keys add column if not exists created_at timestamptz not null default now();
create index if not exists api_keys_agent_id_idx on public.api_keys(agent_id);
-- Key hashes remain inaccessible to browser roles. Management runs on the backend.
revoke all on public.api_keys from anon, authenticated;
