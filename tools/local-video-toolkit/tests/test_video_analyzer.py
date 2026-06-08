from pathlib import Path
import sys
from types import SimpleNamespace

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
    assert blocks[0].end == 3


def test_group_features_classifies_transition_spike():
    features = [
        FrameFeature(timestamp=0, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
        FrameFeature(timestamp=1, frameDiff=0.92, motionRatio=0.8, localizedChangeRatio=0.2),
        FrameFeature(timestamp=2, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
    ]

    blocks = group_features(features)

    assert any(block.kind == "transition" for block in blocks)
    assert all(block.end > block.start for block in blocks)


def test_group_features_transition_spike_uses_non_zero_half_open_blocks():
    features = [
        FrameFeature(timestamp=0, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
        FrameFeature(timestamp=1, frameDiff=0.92, motionRatio=0.8, localizedChangeRatio=0.2),
        FrameFeature(timestamp=2, frameDiff=0.02, motionRatio=0.01, localizedChangeRatio=0.01),
    ]

    blocks = group_features(features)

    assert [(block.start, block.end, block.kind) for block in blocks] == [
        (0, 1, "static"),
        (1, 2, "transition"),
        (2, 3, "static"),
    ]
    assert all(block.end > block.start for block in blocks)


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


def test_analyze_video_blocks_rejects_non_positive_interval(tmp_path):
    source = tmp_path / "video.mp4"
    source.write_bytes(b"placeholder")

    try:
        analyze_video_blocks(source, interval_seconds=0)
    except ValueError as error:
        assert "Analysis interval must be greater than 0" in str(error)
    else:
        raise AssertionError("Expected interval validation")


def test_analyze_video_blocks_releases_capture_when_source_cannot_open(monkeypatch, tmp_path):
    source = tmp_path / "video.mp4"
    source.write_bytes(b"placeholder")
    released = []

    class FakeCapture:
        def __init__(self, _source):
            pass

        def isOpened(self):
            return False

        def release(self):
            released.append(True)

    fake_cv2 = SimpleNamespace(VideoCapture=FakeCapture)
    monkeypatch.setitem(sys.modules, "cv2", fake_cv2)

    try:
        analyze_video_blocks(source, interval_seconds=1)
    except ValueError as error:
        assert "Video source cannot be opened" in str(error)
    else:
        raise AssertionError("Expected open validation")

    assert released == [True]


def test_analyze_video_blocks_releases_capture_when_frame_processing_fails(monkeypatch, tmp_path):
    source = tmp_path / "video.mp4"
    source.write_bytes(b"placeholder")
    released = []

    class FakeCapture:
        def __init__(self, _source):
            pass

        def isOpened(self):
            return True

        def get(self, _prop):
            return 25

        def read(self):
            return True, object()

        def release(self):
            released.append(True)

    def fail_resize(_frame, _size):
        raise RuntimeError("resize failed")

    fake_cv2 = SimpleNamespace(
        CAP_PROP_FPS=5,
        VideoCapture=FakeCapture,
        resize=fail_resize,
    )
    monkeypatch.setitem(sys.modules, "cv2", fake_cv2)

    try:
        analyze_video_blocks(source, interval_seconds=1)
    except RuntimeError as error:
        assert "resize failed" in str(error)
    else:
        raise AssertionError("Expected resize failure")

    assert released == [True]
