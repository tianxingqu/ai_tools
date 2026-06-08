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
