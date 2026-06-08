import pytest

from app.edit_rules import EditRuleSettings, build_edit_plan_from_blocks
from app.video_analyzer import TimelineBlock


def test_quick_shrink_accelerates_static_periods():
    plan = build_edit_plan_from_blocks(
        source_path="source.mp4",
        preset="quick_shrink",
        blocks=[TimelineBlock(start=0, end=20, kind="static", confidence=0.9)],
        settings=EditRuleSettings(staticSpeed=16, motionSpeed=6, preserveContextSeconds=3),
    )

    assert plan.items[0].action == "collapse"
    assert plan.items[0].speed == 16
    assert plan.items[0].reason == "static_period"


def test_codex_workflow_preserves_localized_input():
    plan = build_edit_plan_from_blocks(
        source_path="source.mp4",
        preset="codex_workflow",
        blocks=[TimelineBlock(start=0, end=12, kind="localized_input", confidence=0.74)],
        settings=EditRuleSettings(staticSpeed=16, motionSpeed=6, preserveContextSeconds=3),
    )

    assert plan.items[0].action == "keep"
    assert plan.items[0].speed == 1
    assert plan.items[0].reason == "localized_input_activity"


def test_codex_workflow_accelerates_continuous_motion():
    plan = build_edit_plan_from_blocks(
        source_path="source.mp4",
        preset="codex_workflow",
        blocks=[TimelineBlock(start=0, end=30, kind="continuous_motion", confidence=0.68)],
        settings=EditRuleSettings(staticSpeed=16, motionSpeed=6, preserveContextSeconds=3),
    )

    assert plan.items[0].action == "speed_up"
    assert plan.items[0].speed == 6
    assert plan.items[0].reason == "continuous_log_motion"


def test_low_confidence_blocks_are_not_dropped_by_default():
    plan = build_edit_plan_from_blocks(
        source_path="source.mp4",
        preset="quick_shrink",
        blocks=[TimelineBlock(start=0, end=10, kind="low_motion", confidence=0.2)],
        settings=EditRuleSettings(staticSpeed=16, motionSpeed=6, preserveContextSeconds=3),
    )

    assert plan.items[0].action != "drop"


def test_rule_settings_reject_nan_static_speed():
    with pytest.raises(ValueError, match="Rule speeds must be finite"):
        build_edit_plan_from_blocks(
            source_path="source.mp4",
            preset="quick_shrink",
            blocks=[TimelineBlock(start=0, end=20, kind="static", confidence=0.9)],
            settings=EditRuleSettings(staticSpeed=float("nan"), motionSpeed=6, preserveContextSeconds=3),
        )


def test_rule_settings_reject_infinite_motion_speed():
    with pytest.raises(ValueError, match="Rule speeds must be finite"):
        build_edit_plan_from_blocks(
            source_path="source.mp4",
            preset="quick_shrink",
            blocks=[TimelineBlock(start=0, end=20, kind="continuous_motion", confidence=0.9)],
            settings=EditRuleSettings(staticSpeed=16, motionSpeed=float("inf"), preserveContextSeconds=3),
        )


def test_rule_settings_reject_motion_speed_less_than_one():
    with pytest.raises(ValueError, match="Rule speeds must be greater than or equal to 1"):
        build_edit_plan_from_blocks(
            source_path="source.mp4",
            preset="quick_shrink",
            blocks=[TimelineBlock(start=0, end=20, kind="continuous_motion", confidence=0.9)],
            settings=EditRuleSettings(staticSpeed=16, motionSpeed=0, preserveContextSeconds=3),
        )
