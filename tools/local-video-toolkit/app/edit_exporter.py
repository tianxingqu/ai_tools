from pathlib import Path
from typing import Dict, List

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
    if item.speed == 1:
        command.extend(["-c", "copy"])
    else:
        command.extend(["-filter:v", build_filter_speed_expression(item.speed), "-an"])
    command.append(str(output))
    return command


def plan_export_commands(source: Path, plan: EditPlan, output_dir: Path) -> Dict[str, List[List[str]]]:
    segments_dir = output_dir / "edit-segments"
    concat_file = output_dir / "edit-concat.txt"
    final_output = output_dir / "compressed.mp4"
    segment_commands: List[List[str]] = []
    segment_index = 1
    for item in plan.items:
        if item.action == "drop":
            continue
        segment_output = segments_dir / f"edit_segment_{segment_index:03d}.mp4"
        segment_commands.append(build_extract_edit_segment_command(source, item, segment_output))
        segment_index += 1
    return {
        "segments": segment_commands,
        "concat": build_concat_command(concat_file, final_output),
    }
