import asyncio
import logging
import time
from collections import deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from models import AnalyzeRequest, AnalyzeResponse
from analyzer import run_analysis
from repo_fetcher import fetch_repo_content

# ─── Paths ─────────────────────────────────────────────────────────────────
BASE_DIR      = Path(__file__).parent
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

# ─── In-memory telemetry ────────────────────────────────────────────────────
_startup_time    = time.time()
_analyses_total  = 0                        # lifetime counter for this process
_recent_durations: deque = deque(maxlen=50) # last 50 analysis durations (ms)
_recent_logs: deque = deque(maxlen=60)      # last 60 log lines


class _MemHandler(logging.Handler):
    """Captures log records into the in-memory ring-buffer."""
    def emit(self, record: logging.LogRecord):
        _recent_logs.append({
            "time":  datetime.now(timezone.utc).strftime("%H:%M:%S"),
            "level": record.levelname,
            "msg":   self.format(record),
        })


# ─── Logging ───────────────────────────────────────────────────────────────
_fmt = logging.Formatter("%(message)s")
_mem_handler = _MemHandler()
_mem_handler.setFormatter(_fmt)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)
logger = logging.getLogger(__name__)
logger.addHandler(_mem_handler)          # also write to ring-buffer


# ─── Lifespan ──────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    if FRONTEND_DIST.exists():
        logger.info(f"🌐 Frontend: {FRONTEND_DIST}")
    else:
        logger.warning("⚠️  Frontend not built — run: cd frontend && npm run build")
    logger.info("🚀 AI Tech Mentor & Decision Engine v2.0 starting up…")
    yield
    logger.info("🛑 Shutting down…")


# ─── App ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="AI Tech Mentor — Decision Engine API",
    description="Gemini 2.0 Flash powered CTO-level code, idea, and GitHub repo analysis.",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# ─── CORS ──────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Middleware — timing + telemetry ──────────────────────────────────────
@app.middleware("http")
async def timing_middleware(request: Request, call_next):
    start    = time.monotonic()
    response = await call_next(request)
    duration = (time.monotonic() - start) * 1000  # ms

    response.headers["X-Process-Time"] = f"{duration:.1f}ms"
    if not request.url.path.startswith("/assets"):
        logger.info(f"{request.method} {request.url.path} → {response.status_code} ({duration:.0f}ms)")
    return response


# ─── Request models ────────────────────────────────────────────────────────
class RepoAnalyzeRequest(BaseModel):
    repo_url:     str
    github_token: Optional[str] = None


# ══════════════════════════════════════════════════════════════════════════════
#  API Routes
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/api/health", tags=["System"])
async def health():
    uptime_s = int(time.time() - _startup_time)
    h, rem   = divmod(uptime_s, 3600)
    m, s     = divmod(rem, 60)
    return {
        "status":          "healthy",
        "service":         "AI Tech Mentor",
        "version":         "2.0.0",
        "uptime_seconds":  uptime_s,
        "uptime_str":      f"{h}h {m}m {s}s" if h else f"{m}m {s}s",
        "analyses_run":    _analyses_total,
        "model":           "gemini-2.0-flash",
    }


@app.get("/api/metrics", tags=["System"])
async def metrics():
    """Real-time server metrics — analyses count, avg duration, uptime."""
    uptime_s = int(time.time() - _startup_time)
    h, rem   = divmod(uptime_s, 3600)
    m, s     = divmod(rem, 60)

    durations = list(_recent_durations)
    avg_ms    = round(sum(durations) / len(durations)) if durations else 0
    last_dur  = durations[-1] if durations else None

    return {
        "analyses_run":     _analyses_total,
        "avg_analysis_ms":  avg_ms,
        "last_analysis_ms": last_dur,
        "uptime_seconds":   uptime_s,
        "uptime_str":       f"{h}h {m}m {s}s" if h else f"{m}m {s}s",
        "started_at":       datetime.fromtimestamp(_startup_time, tz=timezone.utc).isoformat(),
        "model":            "gemini-2.0-flash",
        "modules":          11,
        "status":           "healthy",
    }


@app.get("/api/logs", tags=["System"])
async def get_logs(limit: int = 30):
    """Return the most recent server log entries (ring-buffer)."""
    logs = list(_recent_logs)[-limit:]
    return {"logs": list(reversed(logs)), "total": len(_recent_logs)}


@app.get("/api/ping-services", tags=["System"])
async def ping_services():
    """
    Actively ping downstream services and return real latency + status.
    Uses asyncio to run all pings concurrently.
    """
    results = {}

    async def ping(name: str, url: str, timeout: float = 4.0):
        t0 = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                r = await client.get(url)
            ms = round((time.monotonic() - t0) * 1000)
            results[name] = {"status": "operational", "latency_ms": ms, "http_code": r.status_code}
        except Exception as exc:
            ms = round((time.monotonic() - t0) * 1000)
            results[name] = {"status": "unreachable", "latency_ms": ms, "error": str(exc)[:80]}

    await asyncio.gather(
        ping("self",    "http://localhost:8000/api/health", timeout=2.0),
        ping("gemini",  "https://generativelanguage.googleapis.com/", timeout=4.0),
        ping("github",  "https://api.github.com", timeout=4.0),
        ping("firebase","https://ieee-sou.firebaseapp.com", timeout=4.0),
    )
    return {"services": results, "checked_at": datetime.now(timezone.utc).isoformat()}


# ─── Analysis endpoints ────────────────────────────────────────────────────

@app.post("/api/analyze", response_model=AnalyzeResponse, tags=["Analysis"])
async def analyze(payload: AnalyzeRequest):
    global _analyses_total
    text = payload.input_text.strip()
    if len(text) < 10:
        raise HTTPException(status_code=422, detail="Input is too short (min 10 chars).")
    if len(text) > 50_000:
        raise HTTPException(status_code=413, detail="Input exceeds 50,000 character limit.")

    logger.info(f"→ Analysis | type={payload.input_type} | {len(text)} chars")
    t0     = time.monotonic()
    result = await run_analysis(text, payload.input_type)
    dur_ms = round((time.monotonic() - t0) * 1000)

    _analyses_total += 1
    _recent_durations.append(dur_ms)

    if result.success:
        logger.info(f"✓ Analysis complete | {dur_ms}ms | decision={result.final_decision} | confidence={result.confidence_score}%")
    else:
        logger.error(f"✗ Analysis failed: {result.error}")
    return result


@app.post("/api/analyze-repo", response_model=AnalyzeResponse, tags=["Analysis"])
async def analyze_repo(payload: RepoAnalyzeRequest):
    global _analyses_total
    if not payload.repo_url.strip():
        raise HTTPException(status_code=422, detail="repo_url is required.")

    logger.info(f"→ Repo analysis | url={payload.repo_url}")
    try:
        repo_data = await fetch_repo_content(payload.repo_url.strip(), token=payload.github_token)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        logger.error(f"✗ Repo fetch failed: {exc}", exc_info=True)
        raise HTTPException(status_code=502, detail=f"Failed to fetch repository: {exc}")

    repo_prompt = f"""
REPOSITORY: {repo_data['owner']}/{repo_data['repo']}
DESCRIPTION: {repo_data['description'] or 'None'}
PRIMARY LANGUAGE: {repo_data['language']}
STARS: {repo_data['stars']} | FORKS: {repo_data['forks']}
TOPICS: {', '.join(repo_data['topics']) or 'None'}
FILES ANALYZED: {repo_data['files_analyzed']} of {repo_data['total_files']} total

--- REPOSITORY SOURCE CODE ---

{repo_data['content']}
""".strip()

    logger.info(f"→ Sending {len(repo_prompt):,} chars ({repo_data['files_analyzed']} files) to Gemini…")
    t0     = time.monotonic()
    result = await run_analysis(repo_prompt, "code")
    dur_ms = round((time.monotonic() - t0) * 1000)

    _analyses_total += 1
    _recent_durations.append(dur_ms)

    if result.success:
        logger.info(f"✓ Repo analysis complete | {dur_ms}ms | decision={result.final_decision}")
    else:
        logger.error(f"✗ Repo analysis failed: {result.error}")
    return result


# ─── Global exception handler ──────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "An unexpected server error occurred.", "detail": str(exc)},
    )


# ══════════════════════════════════════════════════════════════════════════════
#  SPA Serving — MUST be last
# ══════════════════════════════════════════════════════════════════════════════

if FRONTEND_DIST.exists():
    _assets_dir = FRONTEND_DIST / "assets"
    if _assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(_assets_dir)), name="static-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path:
            target = FRONTEND_DIST / full_path
            if target.is_file():
                return FileResponse(str(target))
        return FileResponse(str(FRONTEND_DIST / "index.html"))

else:
    @app.get("/", tags=["System"])
    async def root():
        return {"status": "ok", "message": "Frontend not built. Run: cd frontend && npm run build"}
