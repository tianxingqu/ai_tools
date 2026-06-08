import json
import math
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import List


ALLOWED_ACTIONS = {"keep", "speed_up", "collapse", "drop"}


@dataclass(frozen=True)
class EditPlanItem:
    start: float
    end: float
    action: str
    speed: float
    reason: str
    confidence: float


@dataclass(frozen=True)
class EditPlan:
    sourcePath: str
    preset: str
    items: List[EditPlanItem]
    createdAt: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


def validate_edit_plan(plan: EditPlan) -> None:
    previous_end = None
    for item in sorted(plan.items, key=lambda value: value.start):
        for field_name in ("start", "end", "speed", "confidence"):
            if not math.isfinite(getattr(item, field_name)):
                raise ValueError(f"Plan item {field_name} must be finite")
        if item.start < 0:
            raise ValueError("Plan item start must be greater than or equal to 0")
        if item.end <= item.start:
            raise ValueError("Plan item end must be greater than start")
        if item.action not in ALLOWED_ACTIONS:
            raise ValueError(f"Unsupported action: {item.action}")
        if item.speed < 1:
            raise ValueError("Plan item speed must be greater than or equal to 1")
        if not 0 <= item.confidence <= 1:
            raise ValueError("Plan item confidence must be between 0 and 1")
        if previous_end is not None and item.start < previous_end:
            raise ValueError("Plan items must not overlap")
        previous_end = item.end


def estimate_output_duration(plan: EditPlan) -> float:
    total = 0.0
    for item in plan.items:
        if item.action == "drop":
            continue
        total += (item.end - item.start) / item.speed
    return round(total, 3)


def write_edit_plan(output_dir: Path, plan: EditPlan) -> Path:
    validate_edit_plan(plan)
    output_dir.mkdir(parents=True, exist_ok=True)
    path = output_dir / "edit-plan.json"
    payload = asdict(plan)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
    return path
