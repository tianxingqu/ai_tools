from pathlib import Path
from typing import Any, Dict, List

from app.edit_plan import EditPlan, EditPlanItem
from app.ffmpeg_runner import build_concat_command


def build_filter_speed_expression(speed: float) -> str:
    return f"setpts=PTS/{speed:g}"


def build_extract_edit_segment_command(source: Path, item: EditPlanItem, output: Path) -> List[str]:
    duration = item.end - item.start
    command = [
        "ffmpeg",
        "-y",
        "-ss",
        f"{item.start:g}",
        "-i",
        str(source),
        "-t",
        f"{duration:g}",
    ]
    if item.speed != 1:
        command.extend(["-filter:v", build_filter_speed_expression(item.speed)])
    command.extend(["-an", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p"])
    command.append(str(output))
    return command


def plan_export_commands(source: Path, plan: EditPlan, output_dir: Path) -> Dict[str, Any]:
    segments_dir = output_dir / "edit-segments"
    concat_file = output_dir / "edit-concat.txt"
    final_output = output_dir / "compressed.mp4"
    segment_commands: List[List[str]] = []
    segment_paths: List[Path] = []
    segment_index = 1
    for item in plan.items:
        if item.action == "drop":
            continue
        segment_output = segments_dir / f"edit_segment_{segment_index:03d}.mp4"
        segment_paths.append(segment_output)
        segment_commands.append(build_extract_edit_segment_command(source, item, segment_output))
        segment_index += 1
    return {
        "segments": segment_commands,
        "concat": build_concat_command(concat_file, final_output),
        "segments_dir": segments_dir,
        "concat_file": concat_file,
        "final_output": final_output,
        "segment_paths": segment_paths,
    }


def prepare_export_workspace(output_dir: Path, segment_paths: List[Path], concat_file: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "edit-segments").mkdir(parents=True, exist_ok=True)
    concat_file.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for segment_path in segment_paths:
        escaped = str(segment_path).replace("'", r"'\''")
        lines.append(f"file '{escaped}'")
    concat_file.write_text("\n".join(lines), encoding="utf-8")
