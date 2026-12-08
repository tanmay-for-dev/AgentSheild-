create table public.organizations (
    id uuid primary key default gen_random_uuid(),
    name text not null
);
create table public.organization_members (
    organization_id uuid references public.organizations,
    user_id uuid references auth.users on delete cascade,
    primary key (organization_id, user_id)
);
create index organization_members_user on public.organization_members(user_id);
create table public.agents (
    id uuid primary key default gen_random_uuid(),
    organization_id uuid not null references public.organizations,
    name text not null,
    unique (organization_id, name)
);
create table public.api_keys (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references public.agents,
    key_hash bytea not null unique check (octet_length(key_hash) = 32),
    revoked_at timestamptz
);
create table public.policies (
    agent_id uuid references public.agents,
    version text,
    rules jsonb not null check (jsonb_typeof(rules) = 'object'),
    primary key (agent_id, version)
);
create table public.security_events (
    trace_id uuid primary key,
    created_at timestamptz not null default now(),
    agent_id uuid not null,
    policy_version text not null,
    tool text not null,
    decision text not null check (decision in ('allow','review','block')),
    matched_rule text not null,
    reason_code text not null,
    scanner_category text,
    foreign key (agent_id, policy_version) references public.policies
);
create index security_events_agent_time on public.security_events(agent_id, created_at desc);

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.agents enable row level security;
alter table public.api_keys enable row level security;
alter table public.policies enable row level security;
alter table public.security_events enable row level security;

revoke all on public.organizations, public.organization_members, public.agents,
    public.api_keys, public.policies, public.security_events from public, anon, authenticated;
grant select on public.organizations, public.organization_members, public.agents,
    public.policies, public.security_events to authenticated;

create policy own_memberships on public.organization_members for select to authenticated
    using (user_id = (select auth.uid()));
create policy member_organizations on public.organizations for select to authenticated
    using (id in (select organization_id from public.organization_members));
create policy member_agents on public.agents for select to authenticated
    using (organization_id in (select organization_id from public.organization_members));
create policy member_policies on public.policies for select to authenticated
    using (agent_id in (select id from public.agents));
create policy member_events on public.security_events for select to authenticated
    using (agent_id in (select id from public.agents));
