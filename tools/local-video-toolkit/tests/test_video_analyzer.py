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
