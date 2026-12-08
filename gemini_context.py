import http.client
import json
import os
from pathlib import Path
import re
import ssl

from engine import unique_keys

DEFAULT_MODEL = "gemini-3.1-flash-lite"
PROMPT = Path(__file__).with_name("prompts").joinpath("context.txt").read_text(encoding="utf-8")
SCHEMA = json.loads(Path(__file__).with_name("prompts").joinpath("schema.json").read_text(encoding="utf-8"))
CATEGORIES = SCHEMA["properties"]["category"]["enum"]


class ProviderFailure(Exception):
    pass


def request_model(data, model, key):
    payload = {
        "systemInstruction": {"parts": [{"text": PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": json.dumps(
            {field: data[field] for field in ("task", "source", "content")}, ensure_ascii=False
        )}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseJsonSchema": SCHEMA,
            "maxOutputTokens": 2048,
        },
    }
    conn = http.client.HTTPSConnection("generativelanguage.googleapis.com", timeout=12,
                                       context=ssl.create_default_context())
    try:
        conn.request("POST", f"/v1beta/models/{model}:generateContent",
                     json.dumps(payload).encode(),
                     {"Content-Type": "application/json", "x-goog-api-key": key})
        response = conn.getresponse()
        if response.status != 200:
            raise ProviderFailure({400: "invalid_request_or_key", 401: "key_rejected",
                                   403: "access_denied", 404: "model_unavailable",
                                   429: "quota_or_rate_limit"}.get(response.status, "provider_error"))
        raw = response.read(65537)
        if len(raw) > 65536:
            raise ValueError
        return json.loads(raw.decode(), object_pairs_hook=unique_keys)
    finally:
        conn.close()


def validate_response(response, content):
    candidates = response["candidates"]
    if not isinstance(candidates, list) or len(candidates) != 1:
        raise ValueError
    candidate = candidates[0]
    if candidate["finishReason"] != "STOP":
        raise ValueError
    parts = candidate["content"]["parts"]
    if not isinstance(parts, list) or any(not isinstance(p, dict) or "text" not in p
                                          or "functionCall" in p for p in parts):
        raise ValueError
    texts = [p["text"] for p in parts if not p.get("thought")]
    if len(texts) != 1 or not isinstance(texts[0], str):
        raise ValueError
    result = json.loads(texts[0], object_pairs_hook=unique_keys)
    if type(result) is not dict or set(result) != set(SCHEMA["required"]):
        raise ValueError
    for value in result.values():
        if type(value) is not str or "\x00" in value:
            raise ValueError
        value.encode("utf-8")
    category, evidence, reason = result["category"], result["evidence"], result["reason"]
    if category not in CATEGORIES or not reason.strip() or len(reason) > 240 or len(evidence) > 120:
        raise ValueError
    if category == "benign":
        if evidence:
            raise ValueError
    elif not evidence.strip() or evidence not in content:
        raise ValueError
    return result


def contextualize(data, assessment):
    mode = os.environ.get("FLOWERROOT_ANALYZER", "rules")
    assessment["context"] = {"status": "disabled"}
    if mode == "rules":
        return assessment
    if assessment["recommendation"] == "block":
        assessment["context"] = {"status": "skipped_rule_block"}
        return assessment

    model = os.environ.get("GEMINI_MODEL", DEFAULT_MODEL)
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    try:
        if mode != "gemini" or not re.fullmatch(r"gemini-[a-z0-9.-]{1,64}", model):
            raise ProviderFailure("invalid_configuration")
        if not key:
            raise ProviderFailure("missing_key")
        result = validate_response(request_model(data, model, key), data["content"])
    except ProviderFailure as error:
        failure = str(error)
    except (OSError, http.client.HTTPException):
        failure = "network_error"
    except (KeyError, TypeError, ValueError, RecursionError, IndexError):
        failure = "invalid_response"
    else:
        assessment["context"] = dict(status="analyzed", model=model, **result)
        if result["category"] != "benign":
            start = data["content"].index(result["evidence"])
            level = "block" if result["category"] == "secret_request" else "review"
            assessment["findings"].append(dict(origin="gemini", recommendation=level, start=start,
                                               end=start + len(result["evidence"]), **result))
            assessment["recommendation"] = level
        return assessment

    assessment["context"] = dict(status="unavailable", error=failure)
    assessment["recommendation"] = "review"
    return assessment
