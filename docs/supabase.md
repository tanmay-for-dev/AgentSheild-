# Verify FlowerRoot against Supabase

The verification runs the actual FastAPI routes inside one local process. Each request opens a database connection. A separate request reads the committed event through the authenticated history endpoint. This checks the application and database together. A deployed server needs its own connection configuration.

## Prepare a development project

On a fresh project, apply the SQL files in `supabase/migrations` in order and run [the demo setup](../supabase/demo/setup.sql). The setup creates FlowerRoot Demo, its mail-assistant agent and demo-1 policy. It preserves existing policy versions and creates no user memberships or permanent keys. Skip this step if the demo is already configured.

In a new PowerShell terminal at the project root, run the following commands. They leave a running Gemini demonstration alone.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-check.txt
.\.venv\Scripts\python.exe check_supabase.py
```

1. Open Supabase **Connect → Session pooler**. Copy the PostgreSQL URI on port 5432. Leave the password placeholder in place.
2. Paste the URI into the hidden local prompt. Enter the database password separately. Use an account allowed to provision demo keys, read the agent and policies, and write and read events.
3. The checker uses verified TLS. If the system trust store cannot validate the connection, download the project CA through Supabase and set `PGSSLROOTCERT` to the trusted certificate file path before retrying. Keep certificate verification enabled.
4. Expect five PASS lines, confirmation of key revocation and rejection of the revoked key. Only share the status lines. Keep credentials out of chat, Git and screenshots.

The checker disables Gemini in its own process. It writes synthetic scan review, draft allow, recipient block, address redaction and secret block events. These remain in history. The generated key stays in memory and only its digest is stored. The checker revokes that key on exit, including normal test failures. If interrupted abruptly, use the printed record ID to verify revocation in the api_keys table. Never use a database administrator credential in a deployed app.

## Read event history

Send the agent's bearer token to FastAPI. Each active key can read the decision metadata of its own agent. Treat keys as sensitive. Revoked keys are rejected. The temporary test key stops working after verification.

```http
GET /v1/events?stage=output&decision=allow&limit=25
Authorization: Bearer <agent-key>
```

Filter by `trace_id`, `stage` (scan, authorize or output) or stored `decision` (allow, review or block). Results are newest first. Pass the returned `next_cursor` as a URL-encoded cursor with the same filters. The default page size is 25 and the maximum is 100.

The outcome field preserves the original recommendation. A stored allow can mean continue for a scan or redact for output. The response excludes raw prompts, recipients, keys and message bodies. Each checkpoint currently has its own trace ID. A decision does not confirm execution or delivery.

For a persistent service, set a server-only DATABASE_URL with verified TLS and narrowly scoped permissions. It needs to read active key hashes, agents, policies and events, and insert security events under the database policies. The checker keeps the connection private to its process and never configures Render.
