from pathlib import Path

from app.ffmpeg_runner import (
    SegmentPlan,
    build_concat_command,
    build_extract_frames_command,
    build_split_command,
    calculate_segments,
)


def test_calculate_segments_by_count():
    segments = calculate_segments(duration_seconds=1200, segment_count=12)

    assert len(segments) == 12
    assert segments[0] == SegmentPlan(index=1, start_seconds=0, duration_seconds=100)
    assert segments[-1] == SegmentPlan(index=12, start_seconds=1100, duration_seconds=100)


def test_build_split_command_uses_argument_list_for_paths_with_spaces(tmp_path):
    source = Path(r"C:\Users\Me\My Videos\live stream.mp4")
    output = tmp_path / "segment 001.mp4"

    command = build_split_command(source, SegmentPlan(1, 0, 50), output)

    assert isinstance(command, list)
    assert command[0] == "ffmpeg"
    assert str(source) in command
    assert command[-1] == str(output)


def test_build_extract_frames_command():
    command = build_extract_frames_command(
        Path("segment_001.mp4"),
        frame_interval_seconds=5,
        output_pattern=Path("frames") / "frame_%06d.jpg",
    )

    assert command == [
        "ffmpeg",
        "-y",
        "-i",
        "segment_001.mp4",
        "-vf",
        "fps=1/5",
        str(Path("frames") / "frame_%06d.jpg"),
    ]


def test_build_concat_command(tmp_path):
    concat_file = tmp_path / "concat.txt"
    output = tmp_path / "merged.mp4"

    command = build_concat_command(concat_file, output)

    assert command == ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(output)]
