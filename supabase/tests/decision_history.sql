-- Run as database owner in a migrated development database.
begin;
do $$
declare
    tenant uuid;
    member uuid;
    agent uuid;
    trace uuid;
begin
    for i in 1..2 loop
        member := gen_random_uuid();
        trace := gen_random_uuid();
        insert into auth.users (id) values (member);
        insert into public.organizations (name) values ('Isolation fixture ' || i) returning id into tenant;
        insert into public.organization_members values (tenant, member);
        insert into public.agents (organization_id, name) values (tenant,'support') returning id into agent;
        insert into public.policies values (agent, 'v1', '{}');
        insert into public.security_events (trace_id, agent_id, policy_version, tool, decision, matched_rule, reason_code)
            values (trace, agent, 'v1', 'create_draft', 'block', 'default_deny', 'RECIPIENT_DENIED');
        perform set_config('fixture.user_' || i, member::text, true);
        perform set_config('fixture.trace_' || i, trace::text, true);
    end loop;
end $$;
set local role authenticated;
do $$
begin
    for i in 1..2 loop
        perform set_config('request.jwt.claim.sub',current_setting('fixture.user_' || i),true);
        if (select count(*) from public.security_events) <> 1 or not exists
            (select from public.security_events where trace_id = current_setting('fixture.trace_' || i)::uuid)
            or (select count(*) from public.agents) <> 1
            or (select count(*) from public.organizations) <> 1
            or (select count(*) from public.organization_members) <> 1
            or (select count(*) from public.policies) <> 1
        then raise exception 'Unexpected tenant visibility for fixture %', i; end if;
    end loop;
    if has_table_privilege(current_user, 'public.api_keys', 'SELECT')
        or has_table_privilege(current_user, 'public.security_events', 'INSERT')
        or has_table_privilege(current_user, 'public.organization_members', 'INSERT')
    then raise exception 'Unexpected client privileges'; end if;
end $$;
rollback;
