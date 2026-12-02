"""Serve the course and bounded local Agent workflow on loopback."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, StrictBool

from runtime.workflow import MODEL, RepairRun

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
root = Path(__file__).resolve().parent.parent
runs = {}
runs_lock = Lock()
pool = ThreadPoolExecutor(max_workers=2)
allowed_hosts = {"127.0.0.1:8766", "localhost:8766"}
allowed_origins = {f"http://{host}" for host in allowed_hosts}


class RunInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    fault: StrictBool = False


class DecisionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    approved: StrictBool


@app.middleware("http")
async def loopback_only(request: Request, call_next):
    if request.headers.get("host") not in allowed_hosts or (
        request.headers.get("origin") and request.headers["origin"] not in allowed_origins
    ):
        return JSONResponse({"detail": "仅供本机同源课堂访问。"}, status_code=403)
    return await call_next(request)


@app.get("/")
@app.get("/index.html")
def course():
    built = root / "dist" / "index.html"
    return FileResponse(built if built.is_file() else root / "index.html", media_type="text/html")


@app.get("/api/health")
def health():
    return {"status": "ok", "model": MODEL, "runtime": "LangGraph"}


def get_run(run_id: str):
    with runs_lock:
        run = runs.get(run_id)
    if run is None:
        raise HTTPException(404, "运行编号不存在。")
    return run


@app.post("/api/runs", status_code=202)
def start_run(data: RunInput):
    with runs_lock:
        if sum(run.snapshot()["status"] == "running" for run in runs.values()) >= 2:
            raise HTTPException(429, "当前已有两次运行。")
        if len(runs) >= 32:
            expired = next((run_id for run_id, run in runs.items() if run.snapshot()["status"] in {"accepted", "returned", "failed"}), None)
            if expired is None:
                raise HTTPException(429, "请先完成等待审批的运行。")
            del runs[expired]
        run = RepairRun(data.fault)
        runs[run.id] = run
    pool.submit(run.start)
    return {"id": run.id}


@app.get("/api/runs/{run_id}")
def run_snapshot(run_id: str):
    return get_run(run_id).snapshot()


@app.post("/api/runs/{run_id}/decision")
def decide(run_id: str, data: DecisionInput):
    run = get_run(run_id)
    if not run.resume(data.approved):
        raise HTTPException(409, "当前阶段不能审批。")
    return run.snapshot()
