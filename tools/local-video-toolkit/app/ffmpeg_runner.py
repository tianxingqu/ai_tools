from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class SegmentPlan:
    index: int
    start_seconds: float
    duration_seconds: float


def calculate_segments(duration_seconds: float, segment_count: int) -> list:
    segment_duration = duration_seconds / segment_count
    return [
        SegmentPlan(
            index=index + 1,
            start_seconds=round(index * segment_duration, 3),
            duration_seconds=round(segment_duration, 3),
        )
        for index in range(segment_count)
    ]


def build_split_command(source: Path, segment: SegmentPlan, output: Path) -> list:
    return [
        "ffmpeg",
        "-y",
        "-ss",
        f"{segment.start_seconds:g}",
        "-i",
        str(source),
        "-t",
        f"{segment.duration_seconds:g}",
        "-c",
        "copy",
        str(output),
    ]


def build_extract_frames_command(segment_path: Path, frame_interval_seconds: float, output_pattern: Path) -> list:
    return [
        "ffmpeg",
        "-y",
        "-i",
        str(segment_path),
        "-vf",
        f"fps=1/{frame_interval_seconds:g}",
        str(output_pattern),
    ]


def build_concat_command(concat_file: Path, output: Path) -> list:
    return ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(output)]
