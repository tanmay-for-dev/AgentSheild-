import hashlib
import json
import os
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from main import app
from accounts import current_user


@pytest.fixture
def client():
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


@pytest.fixture
def db():
    with patch.dict(os.environ, {"DATABASE_URL": "stub"}), patch("accounts.psycopg.connect") as connect:
        yield connect.return_value.__enter__.return_value


def test_account_requires_session(client, db):
    for method, path in [("get", "/account/agents"), ("post", "/account/agents")]:
        response = getattr(client, method)(path)
        assert response.status_code == 401
        assert response.headers['cache-control'] == 'no-store'
    db.execute.assert_not_called()


def test_invalid_or_unconfirmed_session_cannot_access(client, db):
    with patch("accounts.urlopen") as remote:
        remote.return_value.__enter__.return_value.read.return_value = json.dumps({"id": str(uuid4()), "is_anonymous": True}).encode()
        assert client.get('/account/agents', headers={'Authorization': 'Bearer fake-session'}).status_code == 403
        db.execute.assert_not_called()


def test_foreign_agent_cannot_list_issue_revoke_or_read(client, db):
    user, agent, key = uuid4(), uuid4(), uuid4()
    app.dependency_overrides[current_user] = lambda: user
    db.execute.return_value.fetchone.return_value = None
    for method, path, kwargs in [
        ('get', f'/account/agents/{agent}/keys', {}),
        ('get', f'/account/agents/{agent}/events', {}),
        ('post', f'/account/agents/{agent}/keys', {'json': {'label': 'test'}}),
        ('delete', f'/account/agents/{agent}/keys/{key}', {}),
    ]:
        db.reset_mock()
        response = getattr(client, method)(path, **kwargs)
        assert response.status_code == 404
        assert db.execute.call_count == 1
        assert db.execute.call_args.args[1] == (agent, user)


def test_generated_key_saved_only_as_hash(client, db):
    user, agent = uuid4(), uuid4()
    app.dependency_overrides[current_user] = lambda: user
    db.execute.return_value.fetchone.side_effect = [(agent, 'test', 'account-1'), (0, 0)]
    response = client.post(f'/account/agents/{agent}/keys', json={'label': 'n8n'})
    assert response.status_code == 201
    secret = response.json()['key']
    assert secret.startswith('fr_live_') and len(secret) >= 50
    params = db.execute.call_args.args[1]
    assert params[2] == hashlib.sha256(secret.encode()).digest()
    assert secret not in params
    assert response.headers['cache-control'] == 'no-store'


def test_active_key_limit(client, db):
    agent = uuid4()
    app.dependency_overrides[current_user] = uuid4
    db.execute.return_value.fetchone.side_effect = [(agent, 'test', 'account-1'), (5, 5)]
    assert client.post(f'/account/agents/{agent}/keys', json={}).status_code == 409
    assert db.execute.call_count == 2


def test_agent_creation_uses_verified_owner_and_default_deny(client, db):
    user = uuid4()
    app.dependency_overrides[current_user] = lambda: user
    db.execute.return_value.fetchone.side_effect = [(0,), None]
    response = client.post('/account/agents', json={'name': 'invoice-processor'})
    assert response.status_code == 201
    calls = db.execute.call_args_list
    membership = next(c for c in calls if 'insert into public.organization_members' in c.args[0])
    assert membership.args[1][1] == user
    policy = next(c for c in calls if 'insert into public.policies' in c.args[0]).args[1][1].obj
    assert policy['allowed_recipients'] == []
    assert 'send_email' in policy['blocked_tools']


def test_client_cannot_choose_owner(client, db):
    app.dependency_overrides[current_user] = uuid4
    assert client.post('/account/agents', json={'name': 'test', 'user_id': str(uuid4())}).status_code == 422
    db.execute.assert_not_called()


def test_browser_cors_and_private_errors(client):
    response = client.options('/account/agents', headers={'Origin': 'https://flowerroot.ai.studio',
        'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type'})
    assert response.status_code == 200
    assert response.headers['access-control-allow-origin'] == 'https://flowerroot.ai.studio'
    response = client.options('/account/agents', headers={'Origin': 'https://unrelated.example', 'Access-Control-Request-Method': 'POST'})
    assert response.status_code == 400
