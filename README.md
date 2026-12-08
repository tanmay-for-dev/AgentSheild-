# AgentShield | First working checkpoint

## Develop in VS Code

Open the repository root in VS Code. On a new Windows checkout, run `py -m venv .venv` once. On macOS or Linux, use `python3 -m venv .venv`. Reuse the environment if it already exists.

Under **Terminal → Run Task**, choose **AgentShield: Run tests**, then **AgentShield: Start local API**. Leave the server running and choose **AgentShield: Run mock demo**. Exactly one mock draft should be recorded. Visit [the local walkthrough](http://127.0.0.1:8765/how-it-works) to inspect both examples.

These tasks use Python's standard library and synthetic data. Keep credentials out of Git. The separate FastAPI server needs installed dependencies and database configuration as described below.

## Run manually

Run these commands in PowerShell from the extracted AgentShield folder with Python 3.10 or later. If your launcher is named python, substitute python for py.

```powershell
py -m unittest -v
py local.py
```

Keep that window open. Visit http://127.0.0.1:8765/health and run `py demo.py` in a second terminal in the same folder. Exactly one mock call should run. Nothing sends email.

## Your first Postman experiment

Import AgentShield.postman_collection.json in Postman Desktop. Run all seven requests against the local server. Each contains an expected result. Open Internal draft and send it. Change only the recipient to manager@example.test, then outside@example.test. Watch the decision move from allow to review to block. The original saved assertions expect the original input, so use the separate saved examples for automated checks.

POST /v1/authorize accepts agent_id, tool and arguments as JSON. HTTP 200 means the service evaluated the request. Only decision=allow permits execution. Invalid input returns 422. Review stops this run. There is no approval queue yet.

## Read the code in this order

1. policy.json defines one demo agent. Restart after edits and bump the version when changing rules.
2. engine.py evaluates tool, mailbox and recipient. Unknown permissions default to block.
3. guard.py checks the exact action before calling a supplied executor. A timeout or invalid reply stops execution.
4. demo.py records calls in memory. test_engine.py checks enforcement and failure cases.

## FastAPI option

Stop local.py with Ctrl+C before switching servers. With package access, run the following commands and visit http://127.0.0.1:8765/docs.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8765
```

Both servers call the same engine. The FastAPI endpoint requires PostgreSQL and an agent bearer key as described below. Use the local server for the unauthenticated Postman examples.

## Scope

The local runner is a learning prototype. Use synthetic data and keep it on loopback. Its agent ID is a fixture label with no authentication. The database-backed FastAPI path adds authentication and persistent decision history. The guard must sit on every execution path. The API alone cannot stop another application from calling a tool directly. The walkthrough uses a narrow phrase scanner. Gemini integration and output inspection are future work.

## ShieldFlow support-email walkthrough

Run `python local.py` and open `/how-it-works` on that server to compare two synthetic emails. Alternatively, run `python walkthrough.py` for the full decision records without starting a server. The simulated agent proposes a draft, the guard checks it against the local policy, and an in-memory executor records allowed drafts. Phrase matches are advisory. The recipient rule applies even if the scanner misses a forwarding request.

## Authenticated decision API

Apply the files in `supabase/migrations` in order. Set `DATABASE_URL` on the FastAPI server to a server-only PostgreSQL connection with permission to read agents, key hashes and policies and insert security events under RLS. Use verified TLS for a hosted connection.

Provision an organization and agent, insert its versioned rules (see `policy.json`), and set the agent's `active_policy_version` to that version. Generate a high-entropy key with `secrets.token_urlsafe(32)`; store only its SHA-256 digest (32 raw bytes) in `api_keys.key_hash`. To revoke the key set its `revoked_at` timestamp.

Send the key as an Authorization Bearer token to `POST /v1/authorize`. The request's agent_id is the registered agent name. To run the existing mock-mail demo against FastAPI on loopback port 8765, supply its key in `SHIELDFLOW_AGENT_KEY` in the demo process. Successful evaluations return a trace ID after the security event commits. A database or audit-write failure stops the call with HTTP 503.

To verify the running FastAPI server with the demo policy, run `python verify_decisions.py` where the database is reachable. Supply the demo agent key via `SHIELDFLOW_AGENT_KEY` and a connection with read access to agents and events via `DATABASE_URL`. The check requests two synthetic authorizations, reads both committed audit records by trace ID, and prints the results. These records remain in decision history.
