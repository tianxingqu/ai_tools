import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from threading import Thread
from typing import Any, Dict, Optional
from uuid import uuid4

from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.executor import ProcessRegistry, run_edit_job, run_video_job
from app.ffmpeg_path import ffmpeg_path, ffprobe_path
from app.job_store import JobStore
from app.schemas import EditJobRequest, JobRequest, validate_edit_job_request, validate_job_request
from app.video_analyzer import is_opencv_available


DEFAULT_STORE_PATH = Path(".local-video-toolkit") / "jobs.json"
STATIC_DIR = Path(__file__).parent / "static"
OPENCV_PACKAGE = "opencv-python-headless>=4.9"
OPENCV_PACKAGE_FALLBACK = "opencv-python>=4.9"
PIP_INDEX_URLS = [
    (None, None),
    ("https://pypi.tuna.tsinghua.edu.cn/simple", "pypi.tuna.tsinghua.edu.cn"),
    ("https://mirrors.aliyun.com/pypi/simple", "mirrors.aliyun.com"),
]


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


def pip_environment() -> Dict[str, str]:
    env = dict(os.environ)
    for key in [
        "HTTP_PROXY",
        "HTTPS_PROXY",
        "FTP_PROXY",
        "ALL_PROXY",
        "PIP_PROXY",
        "http_proxy",
        "https_proxy",
        "ftp_proxy",
        "all_proxy",
        "pip_proxy",
    ]:
        env[key] = ""
    env["NO_PROXY"] = "*"
    env["no_proxy"] = "*"
    return env


def install_python_package(package: str, timeout_seconds: int = 180) -> subprocess.CompletedProcess[str]:
    failures = []
    for candidate_package in [package, OPENCV_PACKAGE_FALLBACK]:
        for index_url, trusted_host in PIP_INDEX_URLS:
            command = [
                sys.executable,
                "-m",
                "pip",
                "install",
                candidate_package,
                "--disable-pip-version-check",
                "--proxy=",
            ]
            if index_url:
                command.extend(["-i", index_url])
            if trusted_host:
                command.extend(["--trusted-host", trusted_host])
            try:
                return subprocess.run(
                    command,
                    capture_output=True,
                    text=True,
                    timeout=timeout_seconds,
                    check=True,
                    env=pip_environment(),
                )
            except subprocess.CalledProcessError as exc:
                failures.append(exc.stderr.strip() or exc.stdout.strip() or "Unknown pip error")
            except subprocess.TimeoutExpired:
                failures.append(f"pip install timed out after {timeout_seconds}s")

    detail = failures[-1] if failures else "Unknown pip error"
    raise RuntimeError(detail)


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
            "ffmpeg": ffmpeg_path() is not None,
            "ffprobe": ffprobe_path() is not None,
            "opencv": is_opencv_available(),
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

    @app.post("/api/ffmpeg/install")
    def install_ffmpeg() -> Dict[str, Any]:
        if ffmpeg_path() is not None and ffprobe_path() is not None:
            return {"status": "already_installed", "ffmpeg": ffmpeg_path(), "ffprobe": ffprobe_path()}

        script = (Path(__file__).parent.parent / "install_ffmpeg.ps1").resolve()
        if not script.exists():
            raise HTTPException(status_code=500, detail="Install script not found")

        try:
            result = subprocess.run(
                [
                    "powershell",
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    str(script),
                ],
                capture_output=True,
                text=True,
                timeout=120,
                check=True,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(status_code=500, detail="FFmpeg install timed out after 120s")
        except subprocess.CalledProcessError as exc:
            detail = exc.stderr.strip() or exc.stdout.strip() or "Unknown error"
            raise HTTPException(status_code=500, detail=f"Install failed: {detail}")

        return {
            "status": "ok",
            "ffmpeg": ffmpeg_path() or "not found",
            "ffprobe": ffprobe_path() or "not found",
            "output": result.stdout.strip().splitlines(),
        }

    @app.post("/api/opencv/install")
    def install_opencv() -> Dict[str, Any]:
        if is_opencv_available():
            return {"status": "already_installed", "opencv": True}

        try:
            result = install_python_package(OPENCV_PACKAGE)
        except RuntimeError as error:
            raise HTTPException(status_code=500, detail=f"OpenCV install failed: {error}") from error

        return {
            "status": "ok",
            "opencv": is_opencv_available(),
            "package": OPENCV_PACKAGE,
            "output": result.stdout.strip().splitlines(),
        }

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
