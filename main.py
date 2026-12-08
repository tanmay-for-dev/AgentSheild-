from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from typing import Literal
from walkthrough import page
from starlette.concurrency import run_in_threadpool
from decision_store import authorize_and_record, scan_and_record, inspect_and_record
from output_guard import EXAMPLE as OUTPUT_EXAMPLE
from scanner import EXAMPLE as SCAN_EXAMPLE, SOURCES, LIMIT
from engine import EXAMPLE

app = FastAPI(title="FlowerRoot", version="0.1.0")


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


async def dispatch(request, evaluate):
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        return JSONResponse({"error": "Use application/json"}, status_code=415)
    scheme, _, key = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not key or len(key) > 512 or any(c.isspace() for c in key):
        return JSONResponse({"error": "Agent bearer key required"}, status_code=401)
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > LIMIT:
            break
    status, result = await run_in_threadpool(evaluate, raw, key)
    return JSONResponse(result, status_code=status, headers={"Cache-Control": "no-store"})


@app.get("/", response_class=HTMLResponse)
@app.get("/how-it-works", response_class=HTMLResponse)
def demo_page(sample: Literal["ordinary", "external", "override", "missed", "leak", "redact"] = "ordinary"):
    return page(sample)
