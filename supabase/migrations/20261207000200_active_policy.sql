alter table public.agents add column active_policy_version text;
alter table public.agents add constraint agent_active_policy_fk
    foreign key (id, active_policy_version) references public.policies(agent_id, version);
