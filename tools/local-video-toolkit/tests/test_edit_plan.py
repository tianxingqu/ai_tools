import json
import math

import pytest

from app.edit_plan import EditPlan, EditPlanItem, estimate_output_duration, validate_edit_plan, write_edit_plan


def test_validate_edit_plan_rejects_overlapping_items():
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="codex_workflow",
        items=[
            EditPlanItem(start=0, end=10, action="keep", speed=1, reason="input", confidence=0.8),
            EditPlanItem(start=9, end=20, action="speed_up", speed=4, reason="motion", confidence=0.7),
        ],
    )

    with pytest.raises(ValueError, match="overlap"):
        validate_edit_plan(plan)


def test_validate_edit_plan_rejects_invalid_time_range():
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[EditPlanItem(start=5, end=5, action="keep", speed=1, reason="bad", confidence=0.5)],
    )

    with pytest.raises(ValueError, match="end must be greater"):
        validate_edit_plan(plan)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("start", math.nan),
        ("end", math.inf),
        ("speed", -math.inf),
        ("confidence", math.nan),
    ],
)
def test_validate_edit_plan_rejects_non_finite_numbers(field, value):
    item_values = {
        "start": 0,
        "end": 10,
        "action": "keep",
        "speed": 1,
        "reason": "input",
        "confidence": 0.8,
    }
    item_values[field] = value
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[EditPlanItem(**item_values)],
    )

    with pytest.raises(ValueError, match="must be finite"):
        validate_edit_plan(plan)


def test_validate_edit_plan_rejects_negative_start():
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[EditPlanItem(start=-1, end=5, action="keep", speed=1, reason="bad", confidence=0.5)],
    )

    with pytest.raises(ValueError, match="start must be greater than or equal to 0"):
        validate_edit_plan(plan)


def test_estimate_output_duration_accounts_for_speed():
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="quick_shrink",
        items=[
            EditPlanItem(start=0, end=10, action="keep", speed=1, reason="keep", confidence=1),
            EditPlanItem(start=10, end=30, action="speed_up", speed=4, reason="static", confidence=1),
        ],
    )

    assert estimate_output_duration(plan) == 15


def test_write_edit_plan_outputs_json(tmp_path):
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="codex_workflow",
        items=[EditPlanItem(start=0, end=10, action="keep", speed=1, reason="input", confidence=0.8)],
    )

    path = write_edit_plan(tmp_path, plan)
    payload = json.loads(path.read_text(encoding="utf-8"))

    assert path.name == "edit-plan.json"
    assert payload["preset"] == "codex_workflow"
    assert payload["items"][0]["reason"] == "input"


def test_write_edit_plan_rejects_non_standard_json_numbers(tmp_path):
    plan = EditPlan(
        sourcePath="source.mp4",
        preset="codex_workflow",
        items=[EditPlanItem(start=0, end=10, action="keep", speed=1, reason="input", confidence=math.nan)],
    )

    with pytest.raises(ValueError, match="must be finite"):
        write_edit_plan(tmp_path, plan)
