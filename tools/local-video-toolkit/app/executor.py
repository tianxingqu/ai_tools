import json
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from typing import Any, Callable, Dict, List, Optional

from app.edit_exporter import plan_export_commands, prepare_export_workspace
from app.edit_plan import write_edit_plan
from app.edit_rules import EditRuleSettings, build_edit_plan_from_blocks
from app.ffmpeg_path import ffmpeg_path as resolve_ffmpeg, ffprobe_path as resolve_ffprobe
from app.ffmpeg_runner import (
    build_concat_command,
    build_extract_frames_command,
    build_split_command,
    calculate_segments,
)
from app.job_store import JobStore
from app.reports import write_reports
from app.video_analyzer import TimelineBlock, analyze_video_blocks


CommandRunner = Callable[[List[str], str, "ProcessRegistry"], None]
DurationProbe = Callable[[Path], float]
EditAnalyzer = Callable[[Path, float], List[TimelineBlock]]


class ProcessRegistry:
    def __init__(self) -> None:
        self._lock = Lock()
        self._processes: Dict[str, List[subprocess.Popen]] = {}

    def register(self, job_id: str, process: subprocess.Popen) -> None:
        with self._lock:
            self._processes.setdefault(job_id, []).append(process)

    def unregister(self, job_id: str, process: subprocess.Popen) -> None:
        with self._lock:
            processes = self._processes.get(job_id, [])
            if process in processes:
                processes.remove(process)
            if not processes and job_id in self._processes:
                del self._processes[job_id]

    def terminate(self, job_id: str) -> None:
        with self._lock:
            processes = list(self._processes.get(job_id, []))
        for process in processes:
            if process.poll() is None:
                process.terminate()


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_command(command: List[str], job_id: str, registry: ProcessRegistry) -> None:
    if command[0] == "ffmpeg":
        exe = resolve_ffmpeg() or "ffmpeg"
        command = [exe] + command[1:]
    process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    registry.register(job_id, process)
    try:
        stdout, stderr = process.communicate()
    finally:
        registry.unregister(job_id, process)

    if process.returncode != 0:
        message = stderr.strip() or stdout.strip() or f"Command failed with exit code {process.returncode}"
        raise RuntimeError(message)


def get_video_duration(source: Path) -> float:
    ffprobe = resolve_ffprobe() or "ffprobe"
    command = [
        ffprobe,
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "json",
        str(source),
    ]
    completed = subprocess.run(command, capture_output=True, check=True, text=True)
    payload = json.loads(completed.stdout)
    return float(payload["format"]["duration"])


def write_concat_manifest(path: Path, segment_paths: List[Path]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for segment_path in segment_paths:
        escaped = str(segment_path).replace("'", r"'\''")
        lines.append(f"file '{escaped}'")
    path.write_text("\n".join(lines), encoding="utf-8")


def is_cancelled(store: JobStore, job_id: str) -> bool:
    current = store.get(job_id)
    return bool(current and current.get("status") == "cancelled")


def update_job(store: JobStore, job_id: str, **fields: Any) -> Dict[str, Any]:
    return store.upsert({"id": job_id, "updatedAt": utc_now(), **fields})


def progress_for(completed_units: int, total_units: int) -> int:
    if total_units <= 0:
        return 0
    return min(99, int((completed_units / total_units) * 100))


def default_edit_analyzer(source: Path, interval_seconds: float) -> List[TimelineBlock]:
    return analyze_video_blocks(source, interval_seconds)


def run_edit_job(
    job: Dict[str, Any],
    store: JobStore,
    registry: ProcessRegistry,
    analyzer: EditAnalyzer = default_edit_analyzer,
    command_runner: CommandRunner = run_command,
) -> None:
    job_id = job["id"]
    source = Path(job["inputPath"])
    output_dir = Path(job["outputDir"])

    def raise_if_cancelled() -> None:
        if is_cancelled(store, job_id):
            raise RuntimeError("Job cancelled")

    try:
        if is_cancelled(store, job_id):
            update_job(store, job_id, status="cancelled", stage="cancelled", message="Cancelled")
            return

        output_dir.mkdir(parents=True, exist_ok=True)
        update_job(store, job_id, status="running", stage="analyzing", progress=10, message="Analyzing recording")
        blocks = analyzer(source, float(job["analysisIntervalSeconds"]))
        raise_if_cancelled()
        settings = EditRuleSettings(
            staticSpeed=float(job["staticSpeed"]),
            motionSpeed=float(job["motionSpeed"]),
            preserveContextSeconds=float(job["preserveContextSeconds"]),
        )
        plan = build_edit_plan_from_blocks(str(source), str(job["preset"]), blocks, settings)
        plan_path = write_edit_plan(output_dir, plan)
        raise_if_cancelled()

        update_job(store, job_id, stage="exporting", progress=60, message="Exporting compressed video")
        commands = plan_export_commands(source, plan, output_dir)
        prepare_export_workspace(output_dir, commands["segment_paths"], commands["concat_file"])
        raise_if_cancelled()
        for command in commands["segments"]:
            raise_if_cancelled()
            command_runner(command, job_id, registry)
            raise_if_cancelled()
        raise_if_cancelled()
        command_runner(commands["concat"], job_id, registry)
        raise_if_cancelled()

        outputs = [
            {"kind": "edit_plan", "path": str(plan_path)},
            {"kind": "compressed_video", "path": str(commands["final_output"])},
        ]
        raise_if_cancelled()
        update_job(
            store,
            job_id,
            status="completed",
            stage="completed",
            progress=100,
            message="Completed",
            outputs=outputs,
        )
    except Exception as error:
        if is_cancelled(store, job_id):
            update_job(store, job_id, status="cancelled", stage="cancelled", message="Cancelled")
        else:
            update_job(store, job_id, status="failed", stage="failed", message=str(error))


def run_video_job(
    job: Dict[str, Any],
    store: JobStore,
    registry: ProcessRegistry,
    command_runner: CommandRunner = run_command,
    duration_probe: DurationProbe = get_video_duration,
) -> None:
    job_id = job["id"]
    source = Path(job["inputPath"])
    output_dir = Path(job["outputDir"])
    segments_dir = output_dir / "segments"
    frames_dir = output_dir / "frames"
    concat_file = output_dir / "concat.txt"
    merged_output = output_dir / "merged.mp4"
    segment_paths: List[Path] = []
    completed_units = 0

    try:
        output_dir.mkdir(parents=True, exist_ok=True)
        segments_dir.mkdir(parents=True, exist_ok=True)
        frames_dir.mkdir(parents=True, exist_ok=True)
        update_job(store, job_id, status="running", stage="probing", progress=1, message="Reading video duration")
        duration = duration_probe(source)
        segments = calculate_segments(duration, int(job["segmentCount"]))
        total_units = len(segments) * 2 + (1 if job.get("concatSegments") else 0)
        update_job(
            store,
            job_id,
            stage="splitting_frames",
            completedUnits=0,
            totalUnits=total_units,
            progress=1,
            message=f"Processing 0/{total_units} units",
        )

        def process_segment(segment) -> Path:
            if is_cancelled(store, job_id):
                raise RuntimeError("Job cancelled")
            segment_path = segments_dir / f"segment_{segment.index:03d}.mp4"
            frame_pattern = frames_dir / f"segment_{segment.index:03d}_frame_%06d.jpg"
            command_runner(build_split_command(source, segment, segment_path), job_id, registry)
            command_runner(build_extract_frames_command(segment_path, float(job["frameIntervalSeconds"]), frame_pattern), job_id, registry)
            return segment_path

        with ThreadPoolExecutor(max_workers=int(job["concurrency"])) as executor:
            futures = [executor.submit(process_segment, segment) for segment in segments]
            for future in as_completed(futures):
                if is_cancelled(store, job_id):
                    raise RuntimeError("Job cancelled")
                segment_paths.append(future.result())
                completed_units += 2
                update_job(
                    store,
                    job_id,
                    stage="splitting_frames",
                    completedUnits=completed_units,
                    totalUnits=total_units,
                    progress=progress_for(completed_units, total_units),
                    message=f"Processing {completed_units}/{total_units} units",
                )

        outputs = [
            {"kind": "segments_dir", "path": str(segments_dir)},
            {"kind": "frames_dir", "path": str(frames_dir)},
        ]

        if job.get("concatSegments"):
            segment_paths = sorted(segment_paths)
            write_concat_manifest(concat_file, segment_paths)
            update_job(
                store,
                job_id,
                stage="merging",
                completedUnits=completed_units,
                totalUnits=total_units,
                progress=progress_for(completed_units, total_units),
                message="Merging segments",
            )
            command_runner(build_concat_command(concat_file, merged_output), job_id, registry)
            completed_units += 1
            outputs.append({"kind": "merged_video", "path": str(merged_output)})

        update_job(
            store,
            job_id,
            stage="reporting",
            completedUnits=completed_units,
            totalUnits=total_units,
            progress=progress_for(completed_units, total_units),
            message="Writing reports",
        )
        report_job = update_job(
            store,
            job_id,
            status="completed",
            stage="completed",
            progress=100,
            completedUnits=total_units,
            totalUnits=total_units,
            message="Completed",
            outputs=outputs,
        )
        reports = write_reports(output_dir, report_job)
        update_job(
            store,
            job_id,
            outputs=outputs
            + [
                {"kind": "report_json", "path": str(reports["json"])},
                {"kind": "report_markdown", "path": str(reports["markdown"])},
            ],
        )
    except Exception as error:
        if is_cancelled(store, job_id):
            update_job(store, job_id, status="cancelled", stage="cancelled", message="Cancelled")
        else:
            update_job(store, job_id, status="failed", stage="failed", message=str(error))
