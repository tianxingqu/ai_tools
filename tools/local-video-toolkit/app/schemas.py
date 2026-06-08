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


EDIT_PRESETS = {"quick_shrink", "codex_workflow"}


@dataclass
class EditJobRequest:
    inputPath: str
    outputDir: str
    preset: str
    analysisIntervalSeconds: float
    staticSpeed: float
    motionSpeed: float
    preserveContextSeconds: float
    enableOcr: bool = False


def validate_edit_job_request(
    request: EditJobRequest,
    ocr_available: bool,
    opencv_available: bool,
) -> None:
    input_path = Path(request.inputPath)
    if not input_path.exists() or not input_path.is_file():
        raise ValueError("Input file does not exist")

    if request.preset not in EDIT_PRESETS:
        allowed = ", ".join(sorted(EDIT_PRESETS))
        raise ValueError(f"Preset must be one of: {allowed}")

    if request.analysisIntervalSeconds <= 0:
        raise ValueError("Analysis interval must be greater than 0")

    if request.staticSpeed < 1 or request.motionSpeed < 1:
        raise ValueError("Speed values must be greater than or equal to 1")

    if request.preserveContextSeconds < 0:
        raise ValueError("Preserve context seconds must be greater than or equal to 0")

    if not opencv_available:
        raise ValueError("OpenCV is not available")

    if request.enableOcr and not ocr_available:
        raise ValueError("OCR is not available")

    output_dir = Path(request.outputDir)
    probe_file = None
    try:
        output_dir.mkdir(parents=True, exist_ok=True)
        probe_file = output_dir / ".write-test"
        probe_file.write_text("ok", encoding="utf-8")
    except OSError as error:
        raise ValueError("Output directory is not writable") from error
    finally:
        if probe_file is not None:
            try:
                if probe_file.exists():
                    probe_file.unlink()
            except OSError:
                pass
