import math
from dataclasses import dataclass
from typing import Iterable

from app.edit_plan import EditPlan, EditPlanItem, validate_edit_plan
from app.video_analyzer import TimelineBlock


@dataclass(frozen=True)
class EditRuleSettings:
    staticSpeed: float
    motionSpeed: float
    preserveContextSeconds: float


def validate_rule_settings(settings: EditRuleSettings) -> None:
    speeds = (settings.staticSpeed, settings.motionSpeed)
    if not all(math.isfinite(speed) for speed in speeds):
        raise ValueError("Rule speeds must be finite")
    if any(speed < 1 for speed in speeds):
        raise ValueError("Rule speeds must be greater than or equal to 1")


def item_for_block(block: TimelineBlock, preset: str, settings: EditRuleSettings) -> EditPlanItem:
    if preset == "codex_workflow" and block.kind == "localized_input":
        return EditPlanItem(block.start, block.end, "keep", 1, "localized_input_activity", block.confidence)
    if preset == "codex_workflow" and block.kind == "continuous_motion":
        return EditPlanItem(
            block.start,
            block.end,
            "speed_up",
            settings.motionSpeed,
            "continuous_log_motion",
            block.confidence,
        )
    if block.kind == "transition":
        return EditPlanItem(block.start, block.end, "keep", 1, "major_transition", block.confidence)
    if block.kind == "static":
        return EditPlanItem(block.start, block.end, "collapse", settings.staticSpeed, "static_period", block.confidence)
    if block.kind == "continuous_motion":
        return EditPlanItem(block.start, block.end, "speed_up", settings.motionSpeed, "continuous_motion", block.confidence)
    return EditPlanItem(block.start, block.end, "speed_up", max(1, settings.motionSpeed / 2), "low_motion", block.confidence)


def build_edit_plan_from_blocks(
    source_path: str,
    preset: str,
    blocks: Iterable[TimelineBlock],
    settings: EditRuleSettings,
) -> EditPlan:
    validate_rule_settings(settings)
    items = [item_for_block(block, preset, settings) for block in blocks]
    plan = EditPlan(sourcePath=source_path, preset=preset, items=items)
    validate_edit_plan(plan)
    return plan
