from dataclasses import dataclass
from pathlib import Path
from typing import Optional


MAX_SEGMENTS = 200
MAX_CONCURRENCY = 16
LONG_VIDEO_SECONDS = 12 * 60 * 60


@dataclass
class JobRequest:
    inputPath: str
    outputDir: str
    segmentCount: int
    concurrency: int
    frameIntervalSeconds: float
    concatSegments: bool = False
    confirmLongVideo: bool = False
    confirmDiskEstimate: bool = False


def validate_job_request(
    request: JobRequest,
    cpu_count: int,
    duration_seconds: Optional[float] = None,
    has_enough_disk_space: bool = True,
) -> None:
    input_path = Path(request.inputPath)
    if not input_path.exists() or not input_path.is_file():
        raise ValueError("Input file does not exist")

    if request.segmentCount < 1 or request.segmentCount > MAX_SEGMENTS:
        raise ValueError(f"Segment count must be between 1 and {MAX_SEGMENTS}")

    max_concurrency = max(1, min(cpu_count, MAX_CONCURRENCY))
    if request.concurrency < 1 or request.concurrency > max_concurrency:
        raise ValueError(f"Concurrency must be between 1 and {max_concurrency}")

    if request.frameIntervalSeconds <= 0:
        raise ValueError("Frame interval must be greater than 0")

    if duration_seconds is not None and duration_seconds > LONG_VIDEO_SECONDS and not request.confirmLongVideo:
        raise ValueError("Long videos require confirmation")

    if not has_enough_disk_space and not request.confirmDiskEstimate:
        raise ValueError("Insufficient disk space for estimated outputs")

    output_dir = Path(request.outputDir)
    output_dir.mkdir(parents=True, exist_ok=True)
    probe_file = output_dir / ".write-test"
    try:
        probe_file.write_text("ok", encoding="utf-8")
    except OSError as error:
        raise ValueError("Output directory is not writable") from error
    finally:
        if probe_file.exists():
            probe_file.unlink()
