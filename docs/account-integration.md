# Account integration release

The account workspace uses Supabase email/password sessions. Agent integrations
continue to use their own bearer keys with the existing `/v1/*` routes.

## Deployment

1. Apply `supabase/migrations/20261212070204_account_key_management.sql`.
   This has already been applied to the existing AgentSheild project.
2. Deploy the backend revision containing `accounts.py` and the account router.
3. Keep the existing Render `DATABASE_URL`. The database connection must have
   permission to manage organizations, membership, agents, policies and API keys.
   Do not place this URL in the frontend.
4. The default Supabase project URL and publishable key are public configuration
   for AgentSheild. They can be overridden using `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY`. No service-role key is needed in the browser.
5. Set `FLOWERROOT_ALLOWED_ORIGINS` to a comma-separated list of exact frontend
   origins. Defaults: `https://flowerroot.ai.studio,http://localhost:3000`.
   Add the actual AI Studio preview origin only if browser access there is needed.
6. In Supabase Auth URL Configuration, set Site URL to
   `https://flowerroot.ai.studio` and allow redirects to
   `https://flowerroot.ai.studio/dashboard` and `http://localhost:3000/dashboard`.
   Keep email confirmation enabled. Verify email delivery before opening signup
   to judges; default mail service restrictions may require an SMTP setup.
7. Update the AI Studio frontend from the `web` source in this branch. Run
   `npm ci`, `npm run lint` and `npm run build` before publishing.

## User flow

Open Dashboard, create an account, confirm email and sign in. Create an agent
with a name, mailbox and optional approved draft recipients. Generate a key,
copy it into the workflow's secret credentials, and make a `/v1/scan` request.
Use the agent NAME as `agent_id` in engine requests. Refresh saved activity.
Revoking a key prevents subsequent authentication with that key.

The public Playground and its browser-session activity remain available through
Demo activity. Public demo calls do not become account history.

## Account endpoints

All require a verified Supabase user access token in `Authorization: Bearer …`.
Agent keys cannot access these management endpoints.

| Method | Path | Purpose |
|---|---|---|
| GET | /account/agents | List the signed-in user's agents |
| POST | /account/agents | Create agent and initial policy |
| GET | /account/agents/{uuid}/keys | Read key metadata only |
| POST | /account/agents/{uuid}/keys | Return a new secret exactly once |
| DELETE | /account/agents/{uuid}/keys/{key_uuid} | Revoke a key |
| GET | /account/agents/{uuid}/events?limit=100 | Latest persisted events |

Agent creation accepts `{name, mailbox, allowed_recipients}`. Key creation
accepts `{label}`. Unknown request fields are rejected. Agent ownership always
comes from the server-verified user, never a client-supplied user ID.

## Scope and limits

- Five agents per account; five active keys per agent, 100 issued keys total.
- Existing scanning and output rules remain unchanged.
- Authorization supports `create_draft` with exact mailbox and recipient rules.
  Other tools, including arbitrary invoice database writes, are blocked.
- Initial policies are configured at agent creation; a policy editor is deferred.
- No billing, team invitations or background approval queue.
- History shows the latest 100 records; raw input/output content is not stored.
- Account endpoints return `Cache-Control: no-store`; only key hashes are saved.
- Free Render instances can sleep; frontend requests allow 75 seconds to wake.

## Release checks

Run `python -m pytest -q`. Test two separate accounts, a real sign-in and email
confirmation, agent/key creation, authenticated engine calls, refreshed history,
revocation, and denial of cross-account reads/writes before declaring it live.
Unit tests use a mocked database and do not replace the live end-to-end check.
