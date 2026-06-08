from pathlib import Path

from app.edit_exporter import build_extract_edit_segment_command, build_filter_speed_expression, plan_export_commands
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
