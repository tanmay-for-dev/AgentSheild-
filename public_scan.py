"""Public, stateless input inspection for synthetic playground examples."""
from collections import deque
import json
import math
import os
from threading import BoundedSemaphore, Lock
from time import monotonic

from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from engine import unique_keys
from gemini_context import contextualize
from scanner import inspect_text, LIMIT, SOURCES

router = APIRouter()
HEADERS = {"Access-Control-Allow-Origin": "*", "Cache-Control": "no-store",
           "Access-Control-Expose-Headers": "Retry-After"}


class Budget:
    """Shared rolling limits per worker, independent of spoofable forwarding headers."""
    def __init__(self, *limits):
        self.limits = limits
        self.times = deque()
        self.lock = Lock()

    def reserve(self):
        with self.lock:
            now = monotonic()
            while self.times and now - self.times[0] >= self.limits[-1][1]:
                self.times.popleft()
            wait = max((self.times[-count] + seconds - now
                        for count, seconds in self.limits if len(self.times) >= count), default=0)
            if wait > 0:
                return math.ceil(wait)
            self.times.append(now)
            return 0


requests = Budget((120, 60))
model_calls = Budget((6, 60), (100, 86400))
slots = BoundedSemaphore(2)


def error(status, code, wait=None):
    headers = dict(HEADERS)
    if wait:
        headers["Retry-After"] = str(wait)
    return JSONResponse({"error": code}, status_code=status, headers=headers)


@router.options("/demo/scan", include_in_schema=False)
def preflight():
    return Response(status_code=204, headers={
        **HEADERS, "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type",
    })


def enabled():
    return (os.getenv("FLOWERROOT_PUBLIC_GEMINI") == "1"
            and os.getenv("FLOWERROOT_ANALYZER") == "gemini"
            and bool(os.getenv("GEMINI_API_KEY", "").strip()))


@router.get("/demo/scan")
def capabilities():
    return JSONResponse(dict(gemini_available=enabled(), sources=list(SOURCES),
                             max_task=1000, max_content=4000, max_bytes=LIMIT), headers=HEADERS)


def analyze(data, result):
    try:
        return contextualize(data, result)
    finally:
        slots.release()


@router.post("/demo/scan")
async def custom_scan(request: Request):
    """Inspect task, source and content. Set use_gemini=true only with consent."""
    wait = requests.reserve()
    if wait:
        return error(429, "DEMO_BUSY", wait)
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        return error(415, "JSON_REQUIRED")
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > LIMIT:
            return error(413, "INPUT_TOO_LARGE")
        raw.extend(chunk)
    try:
        data = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
        if type(data) is not dict:
            raise ValueError
        consent = data.pop("use_gemini", False)
        if type(consent) is not bool or set(data) != {"task", "source", "content"}:
            raise ValueError
        for field, limit in (("task", 1000), ("content", 4000), ("source", 16)):
            value = data[field]
            if type(value) is not str or not value.strip() or len(value) > limit or "\x00" in value:
                raise ValueError
            value.encode("utf-8")
        if data["source"] not in SOURCES:
            raise ValueError
        result = inspect_text(data["content"])
    except (ValueError, RecursionError):
        return error(422, "INVALID_SCAN_INPUT")

    rules = result["recommendation"]
    result["context"] = {"status": "disabled"}
    if consent and rules == "block":
        result["context"] = {"status": "skipped_rule_block"}
    elif consent:
        if not enabled():
            return error(503, "PUBLIC_GEMINI_DISABLED")
        if not slots.acquire(blocking=False):
            return error(429, "GEMINI_BUSY", 5)
        wait = model_calls.reserve()
        if wait:
            slots.release()
            return error(429, "GEMINI_LIMIT", wait)
        result = await run_in_threadpool(analyze, data, result)
        if result["context"]["status"] == "unavailable":
            result["context"] = {"status": "unavailable"}
    return JSONResponse(dict(stage="scan", rules_recommendation=rules, **result), headers=HEADERS)
