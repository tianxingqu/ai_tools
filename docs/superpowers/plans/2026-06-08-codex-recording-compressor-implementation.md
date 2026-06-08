# Codex 录屏压缩器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `tools/local-video-toolkit` 中新增 Codex 录屏压缩器，让用户能基于 OpenCV 视觉分析生成可复用剪辑方案，并用 FFmpeg 导出压缩后的复盘视频。

**Architecture:** 新增一条独立的本地剪辑管线，不改动现有拆分/抽帧/合并任务的行为。管线分为请求校验、视觉特征分析、规则引擎、剪辑方案校验/序列化、FFmpeg 导出、API/UI 集成六个边界。

**Tech Stack:** Python 3.9+, FastAPI, FFmpeg/FFprobe, OpenCV (`opencv-python`), pytest, 原生静态 HTML/CSS/JS。

---

## 文件结构

- Create: `tools/local-video-toolkit/app/edit_plan.py`
  - 负责剪辑方案数据结构、动作枚举、时间重叠校验、输出时长估算、JSON 写入。
- Create: `tools/local-video-toolkit/app/video_analyzer.py`
  - 负责定义视觉特征结构、OpenCV 视频采样、帧差异计算、特征分组规则、OpenCV 依赖检测。
- Create: `tools/local-video-toolkit/app/edit_rules.py`
  - 负责 `quick_shrink` 和 `codex_workflow` 两种预制模式的规则转换。
- Create: `tools/local-video-toolkit/app/edit_exporter.py`
  - 负责把剪辑方案转换为 FFmpeg 参数列表，并导出中间片段和最终 MP4。
- Modify: `tools/local-video-toolkit/app/schemas.py`
  - 新增 `EditJobRequest` 和 `validate_edit_job_request`。
- Modify: `tools/local-video-toolkit/app/executor.py`
  - 新增 `run_edit_job`，复用 `ProcessRegistry`、`run_command`、`update_job`。
- Modify: `tools/local-video-toolkit/app/main.py`
  - 新增 `/api/edit-jobs`、`/api/edit-jobs/{jobId}`、`/api/edit-jobs/{jobId}/export`、`/api/edit-jobs/{jobId}/cancel`。
- Modify: `tools/local-video-toolkit/requirements.txt`
  - 新增 `opencv-python>=4.9`。
- Modify: `tools/local-video-toolkit/app/static/index.html`
  - 新增剪辑工作流区域。
- Modify: `tools/local-video-toolkit/app/static/app.js`
  - 新增剪辑任务创建、轮询、导出交互。
- Modify: `tools/local-video-toolkit/app/static/styles.css`
  - 新增剪辑工作流和时间线表格样式。
- Create: `tools/local-video-toolkit/tests/test_edit_plan.py`
- Create: `tools/local-video-toolkit/tests/test_video_analyzer.py`
- Create: `tools/local-video-toolkit/tests/test_edit_rules.py`
- Create: `tools/local-video-toolkit/tests/test_edit_exporter.py`
- Create: `tools/local-video-toolkit/tests/test_edit_executor.py`
- Modify: `tools/local-video-toolkit/tests/test_api.py`

---

### Task 1: 剪辑任务请求校验

**Files:**
- Modify: `tools/local-video-toolkit/app/schemas.py`
- Modify: `tools/local-video-toolkit/tests/test_api.py`

- [ ] **Step 1: 写失败测试**

Append to `tools/local-video-toolkit/tests/test_api.py`:

```python
from app.schemas import EditJobRequest, validate_edit_job_request


def test_validate_edit_job_rejects_missing_input(tmp_path):
    request = EditJobRequest(
        inputPath=str(tmp_path / "missing.mp4"),
        outputDir=str(tmp_path / "out"),
        preset="quick_shrink",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    with pytest.raises(ValueError, match="Input file does not exist"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_rejects_unsupported_preset(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="unknown",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    with pytest.raises(ValueError, match="Preset must be one of"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_rejects_ocr_when_unavailable(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="codex_workflow",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=True,
    )

    with pytest.raises(ValueError, match="OCR is not available"):
        validate_edit_job_request(request, ocr_available=False, opencv_available=True)


def test_validate_edit_job_accepts_valid_request(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = EditJobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        preset="codex_workflow",
        analysisIntervalSeconds=1,
        staticSpeed=16,
        motionSpeed=6,
        preserveContextSeconds=3,
        enableOcr=False,
    )

    validate_edit_job_request(request, ocr_available=False, opencv_available=True)
    assert Path(request.outputDir).exists()
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_api.py -q
```

Expected: FAIL，错误包含 `ImportError: cannot import name 'EditJobRequest'`。

- [ ] **Step 3: 写最小实现**

Append to `tools/local-video-toolkit/app/schemas.py`:

```python
EDIT_PRESETS = {"quick_shrink", "codex_workflow"}


@dataclass
class EditJobRequest:
    inputPath: str
    outputDir: str
    preset: str
    analysisIntervalSeconds: float
    staticSpeed: float
    motionSpeed: float
    preserveContextSeconds: float
    enableOcr: bool = False


def validate_edit_job_request(
    request: EditJobRequest,
    ocr_available: bool,
    opencv_available: bool,
) -> None:
    input_path = Path(request.inputPath)
    if not input_path.exists() or not input_path.is_file():
        raise ValueError("Input file does not exist")

    if request.preset not in EDIT_PRESETS:
        allowed = ", ".join(sorted(EDIT_PRESETS))
        raise ValueError(f"Preset must be one of: {allowed}")

    if request.analysisIntervalSeconds <= 0:
        raise ValueError("Analysis interval must be greater than 0")

    if request.staticSpeed < 1 or request.motionSpeed < 1:
        raise ValueError("Speed values must be greater than or equal to 1")

    if request.preserveContextSeconds < 0:
        raise ValueError("Preserve context seconds must be greater than or equal to 0")

    if not opencv_available:
        raise ValueError("OpenCV is not available")

    if request.enableOcr and not ocr_available:
        raise ValueError("OCR is not available")

    output_dir = Path(request.outputDir)
    output_dir.mkdir(parents=True, exist_ok=True)
    probe_file = output_dir / ".write-test"
    try:
        probe_file.write_text("ok", encoding="utf-8")
    except OSError as error:
        raise ValueError("Output directory is not writable") from error
    finally:
        if probe_file.exists():
            probe_file.unlink()
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_api.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/schemas.py tools/local-video-toolkit/tests/test_api.py
git commit -m "feat: validate edit job requests"
```

---

### Task 2: 剪辑方案模型

**Files:**
- Create: `tools/local-video-toolkit/app/edit_plan.py`
- Create: `tools/local-video-toolkit/tests/test_edit_plan.py`

- [ ] **Step 1: 写失败测试**

Create `tools/local-video-toolkit/tests/test_edit_plan.py`:

```python
import json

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
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_plan.py -q
```

Expected: FAIL，错误包含 `ModuleNotFoundError: No module named 'app.edit_plan'`。

- [ ] **Step 3: 写最小实现**

Create `tools/local-video-toolkit/app/edit_plan.py`:

```python
import json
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
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return path
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_plan.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/edit_plan.py tools/local-video-toolkit/tests/test_edit_plan.py
git commit -m "feat: add edit plan model"
```

---

### Task 3: 视觉特征分组和 OpenCV 依赖检测

**Files:**
- Create: `tools/local-video-toolkit/app/video_analyzer.py`
- Create: `tools/local-video-toolkit/tests/test_video_analyzer.py`
- Modify: `tools/local-video-toolkit/requirements.txt`

- [ ] **Step 1: 写失败测试**

Create `tools/local-video-toolkit/tests/test_video_analyzer.py`:

```python
from pathlib import Path

from app.video_analyzer import FrameFeature, analyze_video_blocks, group_features, is_opencv_available


def test_group_features_classifies_static_frames():
    features = [
        FrameFeature(timestamp=0, frameDiff=0.01, motionRatio=0.01, localizedChangeRatio=0.01),
        FrameFeature(timestamp=1, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
        FrameFeature(timestamp=2, frameDiff=0.01, motionRatio=0.01, localizedChangeRatio=0.01),
    ]

    blocks = group_features(features)

    assert blocks[0].kind == "static"
    assert blocks[0].start == 0
    assert blocks[0].end == 2


def test_group_features_classifies_transition_spike():
    features = [
        FrameFeature(timestamp=0, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
        FrameFeature(timestamp=1, frameDiff=0.92, motionRatio=0.8, localizedChangeRatio=0.2),
        FrameFeature(timestamp=2, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
    ]

    blocks = group_features(features)

    assert any(block.kind == "transition" for block in blocks)


def test_group_features_classifies_localized_input_activity():
    features = [
        FrameFeature(timestamp=0, frameDiff=0.12, motionRatio=0.08, localizedChangeRatio=0.55),
        FrameFeature(timestamp=1, frameDiff=0.14, motionRatio=0.08, localizedChangeRatio=0.58),
    ]

    blocks = group_features(features)

    assert blocks[0].kind == "localized_input"


def test_opencv_available_returns_boolean():
    assert isinstance(is_opencv_available(), bool)


def test_analyze_video_blocks_rejects_missing_source():
    try:
        analyze_video_blocks(Path("missing.mp4"), interval_seconds=1)
    except ValueError as error:
        assert "Video source does not exist" in str(error)
    else:
        raise AssertionError("Expected missing source validation")
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_video_analyzer.py -q
```

Expected: FAIL，错误包含 `ModuleNotFoundError: No module named 'app.video_analyzer'`。

- [ ] **Step 3: 写最小实现**

Create `tools/local-video-toolkit/app/video_analyzer.py`:

```python
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, List


@dataclass(frozen=True)
class FrameFeature:
    timestamp: float
    frameDiff: float
    motionRatio: float
    localizedChangeRatio: float


@dataclass(frozen=True)
class TimelineBlock:
    start: float
    end: float
    kind: str
    confidence: float


def is_opencv_available() -> bool:
    try:
        import cv2  # noqa: F401
    except ImportError:
        return False
    return True


def classify_feature(feature: FrameFeature) -> str:
    if feature.frameDiff >= 0.75 or feature.motionRatio >= 0.7:
        return "transition"
    if feature.localizedChangeRatio >= 0.45 and feature.motionRatio <= 0.2:
        return "localized_input"
    if feature.motionRatio >= 0.35:
        return "continuous_motion"
    if feature.frameDiff <= 0.05 and feature.motionRatio <= 0.05:
        return "static"
    return "low_motion"


def confidence_for(kind: str) -> float:
    return {
        "static": 0.9,
        "transition": 0.85,
        "localized_input": 0.74,
        "continuous_motion": 0.68,
        "low_motion": 0.6,
    }[kind]


def group_features(features: Iterable[FrameFeature]) -> List[TimelineBlock]:
    ordered = sorted(features, key=lambda value: value.timestamp)
    if not ordered:
        return []

    blocks: List[TimelineBlock] = []
    current_kind = classify_feature(ordered[0])
    start = ordered[0].timestamp
    end = ordered[0].timestamp

    for feature in ordered[1:]:
        kind = classify_feature(feature)
        if kind != current_kind:
            blocks.append(TimelineBlock(start=start, end=end, kind=current_kind, confidence=confidence_for(current_kind)))
            start = feature.timestamp
            current_kind = kind
        end = feature.timestamp

    blocks.append(TimelineBlock(start=start, end=end, kind=current_kind, confidence=confidence_for(current_kind)))
    return blocks


def analyze_video_blocks(source: Path, interval_seconds: float) -> List[TimelineBlock]:
    if not source.exists():
        raise ValueError("Video source does not exist")

    try:
        import cv2
    except ImportError as error:
        raise ValueError("OpenCV is not available") from error

    capture = cv2.VideoCapture(str(source))
    if not capture.isOpened():
        raise ValueError("Video source cannot be opened")

    fps = capture.get(cv2.CAP_PROP_FPS) or 25
    frame_step = max(1, int(fps * interval_seconds))
    features: List[FrameFeature] = []
    previous_gray = None
    frame_index = 0

    while True:
        ok, frame = capture.read()
        if not ok:
            break
        if frame_index % frame_step != 0:
            frame_index += 1
            continue

        timestamp = round(frame_index / fps, 3)
        resized = cv2.resize(frame, (320, 180))
        gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
        if previous_gray is None:
            features.append(FrameFeature(timestamp, 0, 0, 0))
        else:
            diff = cv2.absdiff(previous_gray, gray)
            changed_pixels = diff > 24
            frame_diff = float(diff.mean() / 255)
            motion_ratio = float(changed_pixels.mean())
            center = changed_pixels[45:135, 80:240]
            localized_ratio = float(center.mean())
            features.append(FrameFeature(timestamp, frame_diff, motion_ratio, localized_ratio))
        previous_gray = gray
        frame_index += 1

    capture.release()
    return group_features(features)
```

Append to `tools/local-video-toolkit/requirements.txt`:

```text
opencv-python>=4.9
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_video_analyzer.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/video_analyzer.py tools/local-video-toolkit/tests/test_video_analyzer.py tools/local-video-toolkit/requirements.txt
git commit -m "feat: classify recording frame features"
```

---

### Task 4: 两种预制规则

**Files:**
- Create: `tools/local-video-toolkit/app/edit_rules.py`
- Create: `tools/local-video-toolkit/tests/test_edit_rules.py`

- [ ] **Step 1: 写失败测试**

Create `tools/local-video-toolkit/tests/test_edit_rules.py`:

```python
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
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_rules.py -q
```

Expected: FAIL，错误包含 `ModuleNotFoundError: No module named 'app.edit_rules'`。

- [ ] **Step 3: 写最小实现**

Create `tools/local-video-toolkit/app/edit_rules.py`:

```python
from dataclasses import dataclass
from typing import Iterable

from app.edit_plan import EditPlan, EditPlanItem, validate_edit_plan
from app.video_analyzer import TimelineBlock, analyze_video_blocks


@dataclass(frozen=True)
class EditRuleSettings:
    staticSpeed: float
    motionSpeed: float
    preserveContextSeconds: float


def item_for_block(block: TimelineBlock, preset: str, settings: EditRuleSettings) -> EditPlanItem:
    if preset == "codex_workflow" and block.kind == "localized_input":
        return EditPlanItem(block.start, block.end, "keep", 1, "localized_input_activity", block.confidence)
    if preset == "codex_workflow" and block.kind == "continuous_motion":
        return EditPlanItem(block.start, block.end, "speed_up", settings.motionSpeed, "continuous_log_motion", block.confidence)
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
    items = [item_for_block(block, preset, settings) for block in blocks]
    plan = EditPlan(sourcePath=source_path, preset=preset, items=items)
    validate_edit_plan(plan)
    return plan
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_rules.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/edit_rules.py tools/local-video-toolkit/tests/test_edit_rules.py
git commit -m "feat: add recording compression presets"
```

---

### Task 5: FFmpeg 导出命令规划

**Files:**
- Create: `tools/local-video-toolkit/app/edit_exporter.py`
- Create: `tools/local-video-toolkit/tests/test_edit_exporter.py`

- [ ] **Step 1: 写失败测试**

Create `tools/local-video-toolkit/tests/test_edit_exporter.py`:

```python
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
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_exporter.py -q
```

Expected: FAIL，错误包含 `ModuleNotFoundError: No module named 'app.edit_exporter'`。

- [ ] **Step 3: 写最小实现**

Create `tools/local-video-toolkit/app/edit_exporter.py`:

```python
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
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_exporter.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/edit_exporter.py tools/local-video-toolkit/tests/test_edit_exporter.py
git commit -m "feat: plan edit video export commands"
```

---

### Task 6: 本地剪辑任务执行器

**Files:**
- Modify: `tools/local-video-toolkit/app/executor.py`
- Create: `tools/local-video-toolkit/tests/test_edit_executor.py`

- [ ] **Step 1: 写失败测试**

Create `tools/local-video-toolkit/tests/test_edit_executor.py`:

```python
from app.executor import ProcessRegistry, run_edit_job
from app.job_store import JobStore
from app.video_analyzer import TimelineBlock


def test_run_edit_job_writes_plan_and_reports(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake video")
    output_dir = tmp_path / "out"
    store = JobStore(tmp_path / "jobs.json")
    commands = []
    job = store.upsert(
        {
            "id": "edit_job_test",
            "status": "queued",
            "inputPath": str(source),
            "outputDir": str(output_dir),
            "preset": "codex_workflow",
            "analysisIntervalSeconds": 1,
            "staticSpeed": 16,
            "motionSpeed": 6,
            "preserveContextSeconds": 3,
            "enableOcr": False,
        }
    )

    run_edit_job(
        job,
        store,
        ProcessRegistry(),
        analyzer=lambda path, interval: [TimelineBlock(start=0, end=10, kind="localized_input", confidence=0.8)],
        command_runner=lambda command, job_id, registry: commands.append(command),
    )

    saved = store.get("edit_job_test")
    assert saved["status"] == "completed"
    assert saved["stage"] == "completed"
    assert saved["progress"] == 100
    assert (output_dir / "edit-plan.json").exists()
    assert any(output["kind"] == "edit_plan" for output in saved["outputs"])
    assert any(output["kind"] == "compressed_video" for output in saved["outputs"])
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_executor.py -q
```

Expected: FAIL，错误包含 `ImportError: cannot import name 'run_edit_job'`。

- [ ] **Step 3: 写最小实现**

Append to `tools/local-video-toolkit/app/executor.py`:

```python
from app.edit_exporter import plan_export_commands
from app.edit_plan import write_edit_plan
from app.edit_rules import EditRuleSettings, build_edit_plan_from_blocks
from app.video_analyzer import TimelineBlock


EditAnalyzer = Callable[[Path, float], List[TimelineBlock]]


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

    try:
        output_dir.mkdir(parents=True, exist_ok=True)
        update_job(store, job_id, status="running", stage="analyzing", progress=10, message="Analyzing recording")
        blocks = analyzer(source, float(job["analysisIntervalSeconds"]))
        settings = EditRuleSettings(
            staticSpeed=float(job["staticSpeed"]),
            motionSpeed=float(job["motionSpeed"]),
            preserveContextSeconds=float(job["preserveContextSeconds"]),
        )
        plan = build_edit_plan_from_blocks(str(source), str(job["preset"]), blocks, settings)
        plan_path = write_edit_plan(output_dir, plan)

        update_job(store, job_id, stage="exporting", progress=60, message="Exporting compressed video")
        commands = plan_export_commands(source, plan, output_dir)
        for command in commands["segments"]:
            command_runner(command, job_id, registry)
        command_runner(commands["concat"], job_id, registry)

        outputs = [
            {"kind": "edit_plan", "path": str(plan_path)},
            {"kind": "compressed_video", "path": str(output_dir / "compressed.mp4")},
        ]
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
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_edit_executor.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/executor.py tools/local-video-toolkit/tests/test_edit_executor.py
git commit -m "feat: run recording compression jobs"
```

---

### Task 7: 本地 API 集成

**Files:**
- Modify: `tools/local-video-toolkit/app/main.py`
- Modify: `tools/local-video-toolkit/tests/test_api.py`

- [ ] **Step 1: 写失败测试**

Append to `tools/local-video-toolkit/tests/test_api.py`:

```python
def test_create_edit_job_rejects_invalid_payload(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.post(
        "/api/edit-jobs",
        json={
            "inputPath": str(tmp_path / "missing.mp4"),
            "outputDir": str(tmp_path / "out"),
            "preset": "quick_shrink",
            "analysisIntervalSeconds": 1,
            "staticSpeed": 16,
            "motionSpeed": 6,
            "preserveContextSeconds": 3,
            "enableOcr": False,
        },
    )

    assert response.status_code == 400
    assert "Input file does not exist" in response.json()["detail"]


def test_edit_job_not_found_returns_404(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/edit-jobs/missing")

    assert response.status_code == 404
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_api.py -q
```

Expected: FAIL，其中 `/api/edit-jobs/missing` 返回 `404` 之前可能是 FastAPI 路由不存在导致；`POST /api/edit-jobs` 必须因路由不存在或未校验失败。

- [ ] **Step 3: 写最小实现**

Modify imports in `tools/local-video-toolkit/app/main.py`:

```python
from app.executor import ProcessRegistry, run_edit_job, run_video_job
from app.schemas import EditJobRequest, JobRequest, validate_edit_job_request, validate_job_request
from app.video_analyzer import is_opencv_available
```

Append helper functions near `build_job`:

```python
def build_edit_job(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now()
    return {
        "id": f"edit_job_{uuid4().hex[:12]}",
        "status": "queued",
        "createdAt": now,
        "updatedAt": now,
        "inputPath": payload["inputPath"],
        "outputDir": payload["outputDir"],
        "preset": payload["preset"],
        "analysisIntervalSeconds": payload["analysisIntervalSeconds"],
        "staticSpeed": payload["staticSpeed"],
        "motionSpeed": payload["motionSpeed"],
        "preserveContextSeconds": payload["preserveContextSeconds"],
        "enableOcr": bool(payload.get("enableOcr", False)),
        "stage": "queued",
        "progress": 0,
        "message": "Edit job queued",
    }


def parse_edit_job_request(payload: Dict[str, Any]) -> EditJobRequest:
    try:
        return EditJobRequest(**payload)
    except TypeError as error:
        raise ValueError(str(error)) from error
```

Add routes inside `create_app`:

```python
    @app.get("/api/edit-jobs/{job_id}")
    def get_edit_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        return job

    @app.post("/api/edit-jobs", status_code=202)
    def create_edit_job(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
        try:
            request = parse_edit_job_request(payload)
            validate_edit_job_request(
                request,
                ocr_available=False,
                opencv_available=is_opencv_available(),
            )
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error)) from error

        job = store.upsert(build_edit_job(payload))
        Thread(target=run_edit_job, args=(job, store, registry), daemon=True).start()
        return job

    @app.post("/api/edit-jobs/{job_id}/export")
    def export_edit_job(job_id: str) -> Dict[str, Any]:
        job = store.get(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        Thread(target=run_edit_job, args=(job, store, registry), daemon=True).start()
        return store.upsert({**job, "status": "queued", "stage": "queued", "progress": 0, "message": "Export queued"})

    @app.post("/api/edit-jobs/{job_id}/cancel")
    def cancel_edit_job(job_id: str) -> Dict[str, Any]:
        registry.terminate(job_id)
        job = store.cancel(job_id)
        if not job or not job_id.startswith("edit_job_"):
            raise HTTPException(status_code=404, detail="Edit job not found")
        return job
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest tests\test_api.py -q
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/main.py tools/local-video-toolkit/tests/test_api.py
git commit -m "feat: expose recording compression API"
```

---

### Task 8: 本地页面集成

**Files:**
- Modify: `tools/local-video-toolkit/app/static/index.html`
- Modify: `tools/local-video-toolkit/app/static/app.js`
- Modify: `tools/local-video-toolkit/app/static/styles.css`

- [ ] **Step 1: 增加页面结构**

In `tools/local-video-toolkit/app/static/index.html`, add a second form after the existing split form:

```html
<section class="panel">
  <h2>录屏压缩</h2>
  <form id="editJobForm" class="form-grid">
    <label>
      源视频
      <input name="inputPath" required placeholder="D:\videos\codex-session.mp4" />
    </label>
    <label>
      输出目录
      <input name="outputDir" required placeholder="D:\video-output\codex-session" />
    </label>
    <label>
      预制模式
      <select name="preset">
        <option value="codex_workflow">Codex 工作流</option>
        <option value="quick_shrink">快速缩短</option>
      </select>
    </label>
    <label>
      分析间隔（秒）
      <input name="analysisIntervalSeconds" type="number" min="0.2" step="0.1" value="1" />
    </label>
    <label>
      静止加速倍数
      <input name="staticSpeed" type="number" min="1" step="1" value="16" />
    </label>
    <label>
      运动加速倍数
      <input name="motionSpeed" type="number" min="1" step="1" value="6" />
    </label>
    <label>
      上下文保留（秒）
      <input name="preserveContextSeconds" type="number" min="0" step="1" value="3" />
    </label>
    <label class="checkbox">
      <input name="enableOcr" type="checkbox" />
      启用 OCR（可选）
    </label>
    <button type="submit">开始分析并导出</button>
  </form>
  <div id="editNotice" class="notice"></div>
  <div id="editJobs" class="jobs"></div>
</section>
```

- [ ] **Step 2: 增加页面脚本**

Append to `tools/local-video-toolkit/app/static/app.js`:

```javascript
const editForm = document.querySelector("#editJobForm");
const editJobsEl = document.querySelector("#editJobs");
const editNoticeEl = document.querySelector("#editNotice");

function setEditNotice(message, isError = false) {
  if (!editNoticeEl) return;
  editNoticeEl.textContent = message;
  editNoticeEl.classList.toggle("error", isError);
}

function asEditPayload(formData) {
  return {
    inputPath: formData.get("inputPath").trim(),
    outputDir: formData.get("outputDir").trim(),
    preset: formData.get("preset"),
    analysisIntervalSeconds: Number(formData.get("analysisIntervalSeconds")),
    staticSpeed: Number(formData.get("staticSpeed")),
    motionSpeed: Number(formData.get("motionSpeed")),
    preserveContextSeconds: Number(formData.get("preserveContextSeconds")),
    enableOcr: formData.has("enableOcr"),
  };
}

function renderEditJob(job) {
  const percent = progressPercent(job);
  const outputs = (job.outputs || [])
    .map((output) => `<span>${escapeHtml(output.kind)}：${escapeHtml(output.path)}</span>`)
    .join("");
  return `
    <article class="job">
      <div class="job-head">
        <div class="job-title">${escapeHtml(job.id)}</div>
        <span class="badge ${escapeHtml(job.status || "unknown")}">${escapeHtml(job.status || "unknown")}</span>
      </div>
      <div class="meta">
        <span>模式：${escapeHtml(job.preset)}</span>
        <span>阶段：${escapeHtml(job.stage || "-")}</span>
        <span>${escapeHtml(job.message || "")}</span>
        ${outputs}
      </div>
      <div class="progress" aria-label="剪辑任务进度 ${percent}%">
        <div class="progress-bar" style="width: ${percent}%"></div>
      </div>
      <div class="progress-text">${percent}%</div>
    </article>
  `;
}

async function loadEditJob(jobId) {
  const response = await fetch(`/api/edit-jobs/${encodeURIComponent(jobId)}`);
  if (!response.ok) return;
  const job = await response.json();
  editJobsEl.innerHTML = renderEditJob(job);
  if (job.status === "queued" || job.status === "running") {
    setTimeout(() => loadEditJob(jobId), 2000);
  }
}

if (editForm) {
  editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setEditNotice("正在创建剪辑任务...");
    const payload = asEditPayload(new FormData(editForm));
    try {
      const response = await fetch("/api/edit-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setEditNotice(result.detail || "剪辑任务创建失败", true);
        return;
      }
      setEditNotice(`剪辑任务已创建：${result.id}`);
      await loadEditJob(result.id);
    } catch (error) {
      setEditNotice("本地服务不可用，请确认启动窗口仍在运行。", true);
    }
  });
}
```

- [ ] **Step 3: 增加样式**

Append to `tools/local-video-toolkit/app/static/styles.css`:

```css
.form-grid select {
  width: 100%;
  min-height: 40px;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
}

.checkbox input {
  width: auto;
}
```

- [ ] **Step 4: 浏览器验证**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\start.bat
```

Open `http://127.0.0.1:7860` and verify:

- 页面显示“录屏压缩”区域。
- 预制模式包含“Codex 工作流”和“快速缩短”。
- 空路径提交会显示受控错误。

- [ ] **Step 5: 提交**

```powershell
git add tools/local-video-toolkit/app/static/index.html tools/local-video-toolkit/app/static/app.js tools/local-video-toolkit/app/static/styles.css
git commit -m "feat: add recording compression UI"
```

---

### Task 9: 全量验证

**Files:**
- Modify only if verification exposes a concrete defect.

- [ ] **Step 1: 运行本地视频工具测试**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\.venv\Scripts\python -m pytest -q
```

Expected: PASS。

- [ ] **Step 2: 运行平台测试**

Run:

```powershell
cd D:\01-codes\00-ai-tools
pnpm test
```

Expected: PASS。

- [ ] **Step 3: 运行平台构建**

Run:

```powershell
cd D:\01-codes\00-ai-tools
pnpm build
```

Expected: PASS。

- [ ] **Step 4: 手动启动验证**

Run:

```powershell
cd D:\01-codes\00-ai-tools\tools\local-video-toolkit
.\start.bat
```

Expected:

- `GET http://127.0.0.1:7860/api/health` 返回 `status: ok`。
- 本地页面可打开。
- 录屏压缩表单存在。
- 无效路径返回清晰错误。

- [ ] **Step 5: 提交验证修复**

Only run this commit if Step 1-4 required fixes:

```powershell
git add <fixed-files>
git commit -m "fix: complete recording compression verification"
```

---

## 自检结果

- 规格覆盖：
  - 请求校验由 Task 1 覆盖。
  - 剪辑方案格式和时间戳映射由 Task 2、Task 5、Task 6 覆盖。
  - OpenCV 必需、OCR 可选由 Task 1、Task 3、Task 7 覆盖。
  - Quick Shrink 和 Codex Workflow 两种预制规则由 Task 4 覆盖。
  - 本地 API 由 Task 7 覆盖。
  - 本地页面入口由 Task 8 覆盖。
  - 验证由 Task 9 覆盖。
- 范围控制：
  - 第一版不实现 OCR 识别、不实现 AI 模型调用、不实现键鼠事件录屏。
  - Task 3 已包含基础 OpenCV 视频采样；复杂 OCR 和事件录制不进入第一版。
- 类型一致性：
  - `EditJobRequest`、`EditPlan`、`EditPlanItem`、`TimelineBlock`、`EditRuleSettings` 在各任务中使用一致。
  - API 字段与设计文档一致：`inputPath`、`outputDir`、`preset`、`analysisIntervalSeconds`、`staticSpeed`、`motionSpeed`、`preserveContextSeconds`、`enableOcr`。
