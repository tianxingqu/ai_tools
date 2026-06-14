from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import app.main as main_module
from app.job_store import JobStore
from app.main import create_app
from app.schemas import EditJobRequest, JobRequest, validate_edit_job_request, validate_job_request


def test_validate_job_rejects_missing_input(tmp_path):
    request = JobRequest(
        inputPath=str(tmp_path / "missing.mp4"),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=5,
    )

    with pytest.raises(ValueError, match="Input file does not exist"):
        validate_job_request(request, cpu_count=8)


def test_validate_job_rejects_invalid_frame_interval(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=0,
    )

    with pytest.raises(ValueError, match="Frame interval must be greater than 0"):
        validate_job_request(request, cpu_count=8)


def test_validate_job_rejects_invalid_concurrency(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=99,
        frameIntervalSeconds=5,
    )

    with pytest.raises(ValueError, match="Concurrency must be between 1 and 8"):
        validate_job_request(request, cpu_count=8)


def test_validate_job_rejects_long_video_without_confirmation(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=5,
    )

    with pytest.raises(ValueError, match="Long videos require confirmation"):
        validate_job_request(request, cpu_count=8, duration_seconds=13 * 60 * 60)


def test_validate_job_accepts_valid_request(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=5,
    )

    validate_job_request(request, cpu_count=8)
    assert Path(request.outputDir).exists()


def test_health_endpoint_reports_status(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/health")

    assert response.status_code == 200
    assert "ffmpeg" in response.json()
    assert "ffprobe" in response.json()
    assert "opencv" in response.json()


def test_opencv_install_returns_already_installed_when_available(tmp_path, monkeypatch):
    monkeypatch.setattr(main_module, "is_opencv_available", lambda: True)
    calls = []
    monkeypatch.setattr(main_module.subprocess, "run", lambda *args, **kwargs: calls.append(args))
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.post("/api/opencv/install")

    assert response.status_code == 200
    assert response.json() == {"status": "already_installed", "opencv": True}
    assert calls == []


def test_opencv_install_runs_pip_when_missing(tmp_path, monkeypatch):
    availability = iter([False, True])
    monkeypatch.setattr(main_module, "is_opencv_available", lambda: next(availability))
    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")
    calls = []
    envs = []

    def fake_run(command, **kwargs):
        calls.append(command)
        envs.append(kwargs.get("env", {}))
        return SimpleNamespace(stdout="installed", stderr="")

    monkeypatch.setattr(main_module.subprocess, "run", fake_run)
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.post("/api/opencv/install")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["opencv"] is True
    assert calls[0][:4] == [main_module.sys.executable, "-m", "pip", "install"]
    assert "opencv-python-headless>=4.9" in calls[0]
    assert "--proxy=" in calls[0]
    assert any(key.upper() == "PATH" for key in envs[0])
    assert envs[0]["HTTPS_PROXY"] == ""
    assert envs[0]["NO_PROXY"] == "*"


def test_jobs_endpoint_lists_recent_jobs(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/jobs")

    assert response.status_code == 200
    assert response.json() == {"items": []}


def test_create_job_rejects_invalid_payload(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.post(
        "/api/jobs",
        json={
            "inputPath": str(tmp_path / "missing.mp4"),
            "outputDir": str(tmp_path / "out"),
            "segmentCount": 4,
            "concurrency": 1,
            "frameIntervalSeconds": 5,
        },
    )

    assert response.status_code == 400
    assert "Input file does not exist" in response.json()["detail"]


def test_validate_edit_job_rejects_missing_input(tmp_path):
    request = EditJobRequest(
        inputPath=str(tmp_path / "missing.mp4"),
        outputDir=str(tmp_path / "out"),
        preset="quick_shrink",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    with pytest.raises(ValueError, match="Input file does not exist"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_rejects_unsupported_preset(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="unknown",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    with pytest.raises(ValueError, match="Preset must be one of"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_rejects_ocr_when_unavailable(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="codex_workflow",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=True,
    )

    with pytest.raises(ValueError, match="OCR is not available"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_rejects_output_dir_that_is_file(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    output_file = tmp_path / "output-file"
    output_file.write_text("not a directory", encoding="utf-8")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(output_file),
        preset="codex_workflow",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    with pytest.raises(ValueError, match="Output directory is not writable"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_accepts_valid_request(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="codex_workflow",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    validate_edit_job_request(request, ocr_available=False, opencv_available=True)
    assert Path(request.outputDir).exists()


def test_create_edit_job_rejects_invalid_payload(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.post(
        "/api/edit-jobs",
        json={
            "inputPath": str(tmp_path / "missing.mp4"),
            "outputDir": str(tmp_path / "out"),
            "preset": "quick_shrink",
            "analysisIntervalSeconds": 1,
            "staticSpeed": 16,
            "motionSpeed": 6,
            "preserveContextSeconds": 3,
            "enableOcr": False,
        },
    )

    assert response.status_code == 400
    assert "Input file does not exist" in response.json()["detail"]


def test_edit_job_not_found_returns_404(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/edit-jobs/missing")

    assert response.status_code == 404


def test_cancel_edit_job_rejects_ordinary_job_without_cancelling_it(tmp_path):
    store_path = tmp_path / "jobs.json"
    ordinary_job_id = "job_ordinary"
    JobStore(store_path).upsert(
        {
            "id": ordinary_job_id,
            "status": "running",
            "createdAt": "2026-01-01T00:00:00+00:00",
            "updatedAt": "2026-01-01T00:00:00+00:00",
        }
    )
    client = TestClient(create_app(job_store_path=store_path))

    response = client.post(f"/api/edit-jobs/{ordinary_job_id}/cancel")

    assert response.status_code == 404
    assert JobStore(store_path).get(ordinary_job_id)["status"] == "running"


def test_export_edit_job_queues_cancelled_job_before_starting_worker(tmp_path, monkeypatch):
    store_path = tmp_path / "jobs.json"
    edit_job_id = "edit_job_cancelled"
    JobStore(store_path).upsert(
        {
            "id": edit_job_id,
            "status": "cancelled",
            "createdAt": "2026-01-01T00:00:00+00:00",
            "updatedAt": "2026-01-01T00:00:00+00:00",
            "inputPath": str(tmp_path / "source.mp4"),
            "outputDir": str(tmp_path / "out"),
            "preset": "codex_workflow",
            "analysisIntervalSeconds": 1,
            "staticSpeed": 16,
            "motionSpeed": 6,
            "preserveContextSeconds": 3,
            "enableOcr": False,
            "stage": "cancelled",
            "progress": 25,
            "message": "Cancelled",
        }
    )
    started_jobs = []

    class RecordingThread:
        def __init__(self, target, args, daemon):
            self.args = args

        def start(self):
            started_jobs.append(self.args[0])

    monkeypatch.setattr(main_module, "Thread", RecordingThread)
    client = TestClient(create_app(job_store_path=store_path))

    response = client.post(f"/api/edit-jobs/{edit_job_id}/export")

    assert response.status_code == 200
    assert response.json()["status"] == "queued"
    assert response.json()["stage"] == "queued"
    assert response.json()["progress"] == 0
    assert response.json()["message"] == "Export queued"
    assert started_jobs[0]["status"] == "queued"
