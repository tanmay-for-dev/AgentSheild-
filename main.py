from uuid import UUID
from fastapi import FastAPI, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse
from typing import Literal
from walkthrough import LABELS, SAMPLES, page, walkthrough
from starlette.concurrency import run_in_threadpool
from decision_store import authorize_and_record, scan_and_record, inspect_and_record, list_events
from output_guard import EXAMPLE as OUTPUT_EXAMPLE
from scanner import EXAMPLE as SCAN_EXAMPLE, SOURCES, LIMIT
from engine import EXAMPLE
from public_scan import router as public_scan_router
from accounts import router as account_router
from fastapi.middleware.cors import CORSMiddleware
import os

app = FastAPI(title="FlowerRoot", version="0.1.0")
app.include_router(public_scan_router)
app.include_router(account_router)
class AccountCORSMiddleware(CORSMiddleware):
    async def __call__(self, scope, receive, send):
        if scope.get("path", "").startswith("/demo/"):
            return await self.app(scope, receive, send)
        return await super().__call__(scope, receive, send)


app.add_middleware(AccountCORSMiddleware,
    allow_origins=[x.strip() for x in os.getenv("FLOWERROOT_ALLOWED_ORIGINS", "https://flowerroot.ai.studio,http://localhost:3000").split(",") if x.strip()],
    allow_methods=["GET", "POST", "DELETE"], allow_headers=["Authorization", "Content-Type"])


@app.middleware("http")
async def private_responses(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith(("/account", "/v1/")):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/v1/authorize", openapi_extra={"requestBody": {"required": True, "content": {
    "application/json": {"schema": {"type": "object"}, "example": EXAMPLE}
}}})
async def authorize(request: Request):
    return await dispatch(request, authorize_and_record)


@app.post("/v1/scan", openapi_extra={"requestBody": {"required": True, "content": {
    "application/json": {"example": SCAN_EXAMPLE, "schema": {
        "type": "object", "required": list(SCAN_EXAMPLE), "additionalProperties": False,
        "properties": {"agent_id": {"type": "string", "maxLength": 100},
                       "task": {"type": "string", "maxLength": 1000},
                       "source": {"type": "string", "enum": list(SOURCES)},
                       "content": {"type": "string"}}
    }}
}}})
async def scan(request: Request):
    """Inspect untrusted content. Supply the agent bearer key in the Authorization header."""
    return await dispatch(request, scan_and_record)


@app.post("/v1/inspect-output", openapi_extra={"requestBody": {"required": True, "content": {
    "application/json": {"example": OUTPUT_EXAMPLE, "schema": {
        "type": "object", "required": list(OUTPUT_EXAMPLE), "additionalProperties": False,
        "properties": {field: {"type": "string"} for field in OUTPUT_EXAMPLE}
    }}
}}})
async def inspect_output(request: Request):
    """Check outgoing text locally. Only release safe_content on allow or redact."""
    return await dispatch(request, inspect_and_record)


def bearer_key(request):
    scheme, _, key = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not key or len(key) > 512 or any(c.isspace() for c in key):
        return None
    return key


@app.get("/v1/events")
async def events(request: Request, trace_id: UUID | None = None,
                 stage: Literal["scan", "authorize", "output"] | None = None,
                 decision: Literal["allow", "review", "block"] | None = None,
                 limit: int = Query(25, ge=1, le=100), cursor: str | None = Query(None, max_length=100)):
    """Read the authenticated agent's decision history, newest first."""
    key = bearer_key(request)
    if not key:
        return JSONResponse({"error": "Agent bearer key required"}, status_code=401)
    status, result = await run_in_threadpool(list_events, key, trace_id, stage, decision, limit, cursor)
    return JSONResponse(result, status_code=status, headers={"Cache-Control": "no-store"})


async def dispatch(request, evaluate):
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        return JSONResponse({"error": "Use application/json"}, status_code=415)
    key = bearer_key(request)
    if not key:
        return JSONResponse({"error": "Agent bearer key required"}, status_code=401)
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > LIMIT:
            break
    status, result = await run_in_threadpool(evaluate, raw, key)
    return JSONResponse(result, status_code=status, headers={"Cache-Control": "no-store"})


@app.get("/demo/scenarios")
def scenarios():
    """Public synthetic examples for the playground."""
    return JSONResponse(
        [{"id": key, "title": LABELS[key], "message": message}
         for key, message in SAMPLES.items()],
        headers={"Access-Control-Allow-Origin": "*"},
    )


@app.get("/demo/scenarios/{sample}")
def run_scenario(sample: str):
    """Run a fixed sample locally. A replay is hypothetical after a paused scan."""
    if sample not in SAMPLES:
        return JSONResponse({"error": "Unknown demo scenario"}, status_code=404,
                            headers={"Access-Control-Allow-Origin": "*"})
    report = walkthrough(SAMPLES[sample])
    return JSONResponse({
        "id": sample, "mode": "rules_only", "simulated_agent": True,
        "scan": report["scan"], "proposal": report["proposal"],
        "policy": report["policy"], "policy_replay": report["replay"],
        "draft_created": bool(report["mock_drafts"]),
        "reply_check": report["reply_check"] or None,
        "released_reply": next(iter(report["mock_replies"]), None),
    }, headers={"Cache-Control": "no-store", "Access-Control-Allow-Origin": "*"})


@app.get("/", response_class=HTMLResponse)
@app.get("/how-it-works", response_class=HTMLResponse)
def demo_page(sample: Literal["ordinary", "external", "override", "missed", "leak", "redact"] = "ordinary"):
    return page(sample)
