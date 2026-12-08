do $$
declare
    org uuid;
    agent uuid;
    demo_rules jsonb := '{"mailbox":"support","blocked_tools":["send_email","delete_email"],"allowed_recipients":["team@example.test"],"review_recipients":["manager@example.test"]}';
begin
    perform pg_advisory_xact_lock(hashtext('flowerroot-demo-setup'));
    if (select count(*) from public.organizations where name = 'FlowerRoot Demo') > 1 then
        raise exception 'Multiple demo organizations exist';
    end if;
    select id into org from public.organizations where name = 'FlowerRoot Demo';
    if org is null then
        insert into public.organizations(name) values ('FlowerRoot Demo') returning id into org;
    end if;
    insert into public.agents(organization_id, name) values (org, 'mail-assistant')
        on conflict (organization_id, name) do nothing;
    select id into strict agent from public.agents where organization_id = org and name = 'mail-assistant';
    insert into public.policies(agent_id, version, rules) values (agent, 'demo-1', demo_rules)
        on conflict (agent_id, version) do nothing;
    if not exists (select from public.policies where agent_id = agent and version = 'demo-1' and rules = demo_rules) then
        raise exception 'Existing demo policy differs. No changes made';
    end if;
    update public.agents set active_policy_version = 'demo-1'
        where id = agent and active_policy_version is null;
end $$;
