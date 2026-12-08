from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from typing import Literal
from walkthrough import page
from starlette.concurrency import run_in_threadpool
from decision_store import authorize_and_record
from engine import EXAMPLE

app = FastAPI(title="ShieldFlow", version="0.1.0")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/v1/authorize", openapi_extra={"requestBody": {"required": True, "content": {
    "application/json": {"schema": {"type": "object"}, "example": EXAMPLE}
}}})
async def authorize(request: Request):
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        return JSONResponse({"error": "Use application/json"}, status_code=415)
    scheme, _, key = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not key or len(key) > 512 or any(c.isspace() for c in key):
        return JSONResponse({"error": "Agent bearer key required"}, status_code=401)
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > 16384:
            break
    status, result = await run_in_threadpool(authorize_and_record, raw, key)
    return JSONResponse(result, status_code=status, headers={"Cache-Control": "no-store"})


@app.get("/", response_class=HTMLResponse)
@app.get("/how-it-works", response_class=HTMLResponse)
def demo_page(sample: Literal["ordinary", "external"] = "ordinary"):
    return page(sample)
