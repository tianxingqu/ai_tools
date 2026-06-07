from pathlib import Path

import pytest

from app.schemas import JobRequest, validate_job_request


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
