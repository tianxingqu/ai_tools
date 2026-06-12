import os
import shutil
from datetime import datetime, timezone
from pathlib import Path
from threading import Thread
from typing import Any, Dict, Optional
from uuid import uuid4

from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.executor import ProcessRegistry, run_edit_job, run_video_job
from app.job_store import JobStore
from app.schemas import EditJobRequest, JobRequest, validate_edit_job_request, validate_job_request
from app.video_analyzer import is_opencv_available


DEFAULT_STORE_PATH = Path(".local-video-toolkit") / "jobs.json"
STATIC_DIR = Path(__file__).parent / "static"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def build_job(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now()
    return {
        "id": f"job_{uuid4().hex[:12]}",
        "status": "queued",
        "createdAt": now,
        "updatedAt": now,
        "inputPath": payload["inputPath"],
        "outputDir": payload["outputDir"],
        "segmentCount": payload["segmentCount"],
        "concurrency": payload["concurrency"],
        "frameIntervalSeconds": payload["frameIntervalSeconds"],
        "concatSegments": bool(payload.get("concatSegments", False)),
        "stage": "queued",
        "progress": 0,
        "completedUnits": 0,
        "totalUnits": 0,
        "message": "Job queued",
    }


def build_edit_job(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now()
    return {
        "id": f"edit_job_{uuid4().hex[:12]}",
        "status": "queued",
        "createdAt": now,
        "updatedAt": now,
        "inputPath": payload["inputPath"],
        "outputDir": payload["outputDir"],
        "preset": payload["preset"],
        "analysisIntervalSeconds": payload["analysisIntervalSeconds"],
        "staticSpeed": payload["staticSpeed"],
        "motionSpeed": payload["motionSpeed"],
        "preserveContextSeconds": payload["preserveContextSeconds"],
        "enableOcr": bool(payload.get("enableOcr", False)),
        "stage": "queued",
        "progress": 0,
        "message": "Edit job queued",
    }


def parse_job_request(payload: Dict[str, Any]) -> JobRequest:
    try:
        return JobRequest(**payload)
    except TypeError as error:
        raise ValueError(str(error)) from error


def parse_edit_job_request(payload: Dict[str, Any]) -> EditJobRequest:
    try:
        return EditJobRequest(**payload)
    except TypeError as error:
        raise ValueError(str(error)) from error


def create_app(job_store_path: Optional[Path] = None) -> FastAPI:
    app = FastAPI(title="Local Video Toolkit", version="0.1.0")
    store = JobStore(job_store_path or DEFAULT_STORE_PATH)
    registry = ProcessRegistry()

    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

    @app.get("/api/health")
    def health() -> Dict[str, Any]:
        return {
            "status": "ok",
            "ffmpeg": shutil.which("ffmpeg") is not None,
            "ffprobe": shutil.which("ffprobe") is not None,
        }

    @app.get("/api/jobs")
    def list_jobs() -> Dict[str, Any]:
        return {"items": store.list_recent()}

    @app.get("/api/jobs/{job_id}")
    def get_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        return job

    @app.post("/api/jobs", status_code=202)
    def create_job(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
        try:
            request = parse_job_request(payload)
            validate_job_request(request, cpu_count=os.cpu_count() or 1)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error)) from error

        job = store.upsert(build_job(payload))
        Thread(target=run_video_job, args=(job, store, registry), daemon=True).start()
        return job

    @app.post("/api/jobs/{job_id}/cancel")
    def cancel_job(job_id: str) -> Dict[str, Any]:
        registry.terminate(job_id)
        job = store.cancel(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        return job

    @app.get("/api/edit-jobs/{job_id}")
    def get_edit_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        return job

    @app.post("/api/edit-jobs", status_code=202)
    def create_edit_job(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
        try:
            request = parse_edit_job_request(payload)
            validate_edit_job_request(
                request,
                ocr_available=False,
                opencv_available=is_opencv_available(),
            )
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error)) from error

        job = store.upsert(build_edit_job(payload))
        Thread(target=run_edit_job, args=(job, store, registry), daemon=True).start()
        return job

    @app.post("/api/edit-jobs/{job_id}/export")
    def export_edit_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        queued_job = store.upsert(
            {**job, "status": "queued", "stage": "queued", "progress": 0, "message": "Export queued"}
        )
        Thread(target=run_edit_job, args=(queued_job, store, registry), daemon=True).start()
        return queued_job

    @app.post("/api/edit-jobs/{job_id}/cancel")
    def cancel_edit_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        registry.terminate(job_id)
        return store.cancel(job_id)

    @app.post("/api/files/pick")
    def pick_file() -> Dict[str, str]:
        raise HTTPException(status_code=503, detail="File picker is not available yet")

    @app.get("/")
    def index() -> HTMLResponse:
        index_path = STATIC_DIR / "index.html"
        if index_path.exists():
            return FileResponse(index_path)
        return HTMLResponse("<h1>Local Video Toolkit</h1><p>Static UI is not built yet.</p>")

    return app


app = create_app()
