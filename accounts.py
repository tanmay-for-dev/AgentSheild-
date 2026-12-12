"""Account management uses verified Supabase sessions, never agent API keys."""
import hashlib
import json
import os
import secrets
from contextlib import contextmanager
from urllib.error import HTTPError, URLError
from urllib.request import Request as UrlRequest, urlopen
from uuid import UUID, uuid4

import psycopg
from psycopg.types.json import Jsonb
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from decision_store import event_record

router = APIRouter(prefix="/account", tags=["Account"])
SUPABASE_URL = "https://mvkmhrgxktmmysbomxig.supabase.co"
PUBLISHABLE_KEY = "sb_publishable_yE4U9EmLgo0LCWOqgW9Z4w_F8WD59eQ"


def current_user(request: Request):
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token or len(token) > 8192 or any(c.isspace() for c in token):
        raise HTTPException(401, "Sign in to your FlowerRoot account")
    req = UrlRequest(os.getenv("SUPABASE_URL", SUPABASE_URL).rstrip("/") + "/auth/v1/user",
                     headers={"apikey": os.getenv("SUPABASE_PUBLISHABLE_KEY", PUBLISHABLE_KEY),
                              "Authorization": "Bearer " + token})
    try:
        with urlopen(req, timeout=8) as response:
            user = json.load(response)
    except HTTPError as exc:
        raise HTTPException(401 if exc.code in (401, 403) else 503,
                            "Session expired. Sign in again." if exc.code in (401, 403) else "Authentication unavailable") from None
    except (URLError, TimeoutError, ValueError):
        raise HTTPException(503, "Authentication unavailable") from None
    if user.get("is_anonymous") or not user.get("email_confirmed_at"):
        raise HTTPException(403, "Confirm your email before creating agents or keys")
    try:
        return UUID(user["id"])
    except (KeyError, ValueError, TypeError):
        raise HTTPException(401, "Invalid session") from None


@contextmanager
def database():
    dsn = os.getenv("DATABASE_URL")
    if not dsn:
        raise HTTPException(503, "Account storage unavailable")
    try:
        with psycopg.connect(dsn, connect_timeout=4, prepare_threshold=None) as conn:
            yield conn
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "An agent with this name already exists") from None
    except psycopg.Error:
        raise HTTPException(503, "Account storage unavailable") from None


def owned_agent(conn, user_id, agent_id, *, lock=False):
    row = conn.execute("""select a.id, a.name, a.active_policy_version from public.agents a
        join public.organization_members m on m.organization_id = a.organization_id
        where a.id = %s and m.user_id = %s""" + (" for update of a" if lock else ""),
        (agent_id, user_id)).fetchone()
    if row is None:
        raise HTTPException(404, "Agent not found")
    return row


class AgentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=60, pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_-]*$")
    mailbox: str = Field(default="support", min_length=1, max_length=100)
    allowed_recipients: list[str] = Field(default_factory=list, max_length=20)


class KeyInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    label: str = Field(default="Workflow key", min_length=1, max_length=60)


@router.get("/agents")
def agents(user=Depends(current_user)):
    with database() as conn:
        rows = conn.execute("""select a.id, a.name, a.active_policy_version from public.agents a
            join public.organization_members m on m.organization_id=a.organization_id
            where m.user_id=%s order by a.name""", (user,)).fetchall()
    return {"agents": [dict(id=str(r[0]), name=r[1], policy_version=r[2]) for r in rows]}


@router.post("/agents", status_code=201)
def create_agent(body: AgentInput, user=Depends(current_user)):
    recipients = sorted(set(x.strip().lower() for x in body.allowed_recipients))
    if any(len(x) > 254 or x.count("@") != 1 or any(c.isspace() for c in x)
           or not all(x.split("@")) for x in recipients):
        raise HTTPException(422, "Enter valid recipient email addresses")
    with database() as conn:
        conn.execute("select pg_advisory_xact_lock(hashtextextended(%s, 0))", (str(user),))
        count = conn.execute("""select count(*) from public.agents a join public.organization_members m
            on m.organization_id=a.organization_id where m.user_id=%s""", (user,)).fetchone()[0]
        if count >= 5:
            raise HTTPException(409, "This MVP supports up to five agents per account")
        row = conn.execute("select organization_id from public.organization_members where user_id=%s order by organization_id limit 1", (user,)).fetchone()
        if row:
            organization = row[0]
        else:
            organization = uuid4()
            conn.execute("insert into public.organizations(id,name) values (%s,%s)", (organization, "Personal workspace"))
            conn.execute("insert into public.organization_members(organization_id,user_id) values (%s,%s)", (organization, user))
        agent_id = uuid4()
        conn.execute("insert into public.agents(id,organization_id,name) values (%s,%s,%s)", (agent_id, organization, body.name))
        policy = {"mailbox": body.mailbox, "allowed_recipients": recipients,
                  "review_recipients": [], "blocked_tools": ["send_email", "delete_email"]}
        conn.execute("insert into public.policies(agent_id,version,rules) values (%s,'account-1',%s)", (agent_id, Jsonb(policy)))
        conn.execute("update public.agents set active_policy_version='account-1' where id=%s", (agent_id,))
    return {"id": str(agent_id), "name": body.name, "policy_version": "account-1"}


@router.get("/agents/{agent_id}/keys")
def keys(agent_id: UUID, user=Depends(current_user)):
    with database() as conn:
        owned_agent(conn, user, agent_id)
        rows = conn.execute("select id,label,key_prefix,created_at,revoked_at from public.api_keys where agent_id=%s order by created_at desc", (agent_id,)).fetchall()
    return {"keys": [dict(id=str(r[0]), label=r[1], prefix=r[2], created_at=r[3], revoked_at=r[4]) for r in rows]}


@router.post("/agents/{agent_id}/keys", status_code=201)
def create_key(agent_id: UUID, body: KeyInput, user=Depends(current_user)):
    with database() as conn:
        owned_agent(conn, user, agent_id, lock=True)
        active, total = conn.execute("select count(*) filter(where revoked_at is null), count(*) from public.api_keys where agent_id=%s", (agent_id,)).fetchone()
        if active >= 5 or total >= 100:
            raise HTTPException(409, "Key limit reached: five active keys and 100 issued keys per agent")
        secret = "fr_live_" + secrets.token_urlsafe(32)
        key_id = uuid4()
        conn.execute("insert into public.api_keys(id,agent_id,key_hash,label,key_prefix) values (%s,%s,%s,%s,%s)",
                     (key_id, agent_id, hashlib.sha256(secret.encode()).digest(), body.label, secret[:16]))
    return {"id": str(key_id), "key": secret, "prefix": secret[:16], "message": "Copy this key now. It cannot be shown again."}


@router.delete("/agents/{agent_id}/keys/{key_id}")
def revoke_key(agent_id: UUID, key_id: UUID, user=Depends(current_user)):
    with database() as conn:
        owned_agent(conn, user, agent_id, lock=True)
        row = conn.execute("update public.api_keys set revoked_at=coalesce(revoked_at,now()) where id=%s and agent_id=%s returning id", (key_id, agent_id)).fetchone()
        if row is None:
            raise HTTPException(404, "Key not found")
    return {"revoked": True}


@router.get("/agents/{agent_id}/events")
def events(agent_id: UUID, limit: int = Query(50, ge=1, le=100), user=Depends(current_user)):
    with database() as conn:
        owned_agent(conn, user, agent_id)
        rows = conn.execute("""select trace_id,created_at,policy_version,tool,decision,matched_rule,reason_code,scanner_category
            from public.security_events where agent_id=%s order by created_at desc,trace_id desc limit %s""", (agent_id, limit)).fetchall()
    return {"events": [event_record(row) for row in rows]}
