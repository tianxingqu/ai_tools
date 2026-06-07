from pathlib import Path

from app.executor import ProcessRegistry, run_video_job
from app.job_store import JobStore


def test_run_video_job_records_outputs_and_reports(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake video")
    output_dir = tmp_path / "out"
    store = JobStore(tmp_path / "jobs.json")
    commands = []
    job = store.upsert(
        {
            "id": "job_test",
            "status": "queued",
            "inputPath": str(source),
            "outputDir": str(output_dir),
            "segmentCount": 2,
            "concurrency": 2,
            "frameIntervalSeconds": 5,
            "concatSegments": True,
        }
    )

    def fake_command(command, job_id, registry):
        commands.append(command)

    run_video_job(
        job,
        store,
        ProcessRegistry(),
        command_runner=fake_command,
        duration_probe=lambda path: 120,
    )

    saved = store.get("job_test")
    assert saved["status"] == "completed"
    assert saved["stage"] == "completed"
    assert saved["progress"] == 100
    assert saved["completedUnits"] == saved["totalUnits"]
    assert saved["totalUnits"] == 5
    assert len([command for command in commands if command[0] == "ffmpeg"]) == 5
    assert any(output["kind"] == "segments_dir" for output in saved["outputs"])
    assert any(output["kind"] == "frames_dir" for output in saved["outputs"])
    assert any(output["kind"] == "merged_video" for output in saved["outputs"])
    assert (output_dir / "report.json").exists()
    assert (output_dir / "report.md").exists()


def test_run_video_job_counts_units_without_merge(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake video")
    output_dir = tmp_path / "out"
    store = JobStore(tmp_path / "jobs.json")
    job = store.upsert(
        {
            "id": "job_without_merge",
            "status": "queued",
            "inputPath": str(source),
            "outputDir": str(output_dir),
            "segmentCount": 2,
            "concurrency": 1,
            "frameIntervalSeconds": 5,
            "concatSegments": False,
        }
    )

    run_video_job(
        job,
        store,
        ProcessRegistry(),
        command_runner=lambda command, job_id, registry: None,
        duration_probe=lambda path: 120,
    )

    saved = store.get("job_without_merge")
    assert saved["stage"] == "completed"
    assert saved["completedUnits"] == 4
    assert saved["totalUnits"] == 4
