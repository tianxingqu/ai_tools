from pathlib import Path

from app.edit_exporter import (
    build_extract_edit_segment_command,
    build_filter_speed_expression,
    plan_export_commands,
    prepare_export_workspace,
)
from app.edit_plan import EditPlan, EditPlanItem


def test_build_extract_edit_segment_command_uses_argument_list(tmp_path):
    source = Path(r"C:\Users\Me\Videos\codex session.mp4")
    output = tmp_path / "segment 001.mp4"
    item = EditPlanItem(start=10, end=20, action="keep", speed=1, reason="input", confidence=1)

    command = build_extract_edit_segment_command(source, item, output)

    assert isinstance(command, list)
    assert command[0] == "ffmpeg"
    assert str(source) in command
    assert str(output) == command[-1]


def test_build_filter_speed_expression_for_four_x():
    assert build_filter_speed_expression(4) == "setpts=PTS/4"


def test_plan_export_commands_skips_drop_items(tmp_path):
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[
            EditPlanItem(start=0, end=10, action="keep", speed=1, reason="keep", confidence=1),
            EditPlanItem(start=10, end=20, action="drop", speed=1, reason="drop", confidence=1),
        ],
    )

    commands = plan_export_commands(Path("source.mp4"), plan, tmp_path)

    assert len(commands["segments"]) == 1
    assert commands["concat"][0] == "ffmpeg"


def test_plan_export_commands_returns_export_paths_for_non_drop_segments(tmp_path):
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[
            EditPlanItem(start=0, end=10, action="keep", speed=1, reason="keep", confidence=1),
            EditPlanItem(start=10, end=20, action="drop", speed=1, reason="drop", confidence=1),
            EditPlanItem(start=20, end=30, action="keep", speed=2, reason="speed", confidence=1),
        ],
    )

    commands = plan_export_commands(Path("source.mp4"), plan, tmp_path)

    assert commands["segments_dir"] == tmp_path / "edit-segments"
    assert commands["concat_file"] == tmp_path / "edit-concat.txt"
    assert commands["final_output"] == tmp_path / "compressed.mp4"
    assert commands["segment_paths"] == [
        tmp_path / "edit-segments" / "edit_segment_001.mp4",
        tmp_path / "edit-segments" / "edit_segment_002.mp4",
    ]


def test_prepare_export_workspace_creates_segment_dir_and_concat_manifest(tmp_path):
    segments_dir = tmp_path / "edit-segments"
    segment_paths = [segments_dir / "edit_segment_001.mp4"]
    concat_file = tmp_path / "edit-concat.txt"

    prepare_export_workspace(tmp_path, segment_paths, concat_file)

    assert segments_dir.is_dir()
    assert concat_file.read_text(encoding="utf-8") == f"file '{segment_paths[0]}'"


def test_keep_segment_command_reencodes_video_without_audio(tmp_path):
    source = Path("source.mp4")
    output = tmp_path / "segment.mp4"
    item = EditPlanItem(start=0, end=10, action="keep", speed=1, reason="keep", confidence=1)

    command = build_extract_edit_segment_command(source, item, output)

    assert "-an" in command
    assert command[command.index("-c:v") + 1] == "libx264"
    assert "-preset" in command
    assert command[command.index("-pix_fmt") + 1] == "yuv420p"
    assert "-c" not in command
    assert "copy" not in command
