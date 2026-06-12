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
    assert (output_dir / "edit-concat.txt").exists()
    assert (output_dir / "edit-segments").exists()
    assert any(output["kind"] == "edit_plan" for output in saved["outputs"])
    assert any(output["kind"] == "compressed_video" for output in saved["outputs"])
    assert len(commands) == 2
    concat_command = commands[-1]
    assert concat_command[0] == "ffmpeg"
    assert "-f" in concat_command
    assert "concat" in concat_command
    assert str(output_dir / "edit-concat.txt") in concat_command
    assert concat_command[-1] == str(output_dir / "compressed.mp4")


def test_run_edit_job_stops_export_when_cancelled_after_segment(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake video")
    output_dir = tmp_path / "out"
    store = JobStore(tmp_path / "jobs.json")
    commands = []
    job = store.upsert(
        {
            "id": "edit_job_cancelled",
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

    def command_runner(command, job_id, registry):
        commands.append(command)
        if len(commands) == 1:
            store.cancel(job_id)

    run_edit_job(
        job,
        store,
        ProcessRegistry(),
        analyzer=lambda path, interval: [
            TimelineBlock(start=0, end=5, kind="localized_input", confidence=0.8),
            TimelineBlock(start=5, end=10, kind="continuous_motion", confidence=0.7),
        ],
        command_runner=command_runner,
    )

    saved = store.get("edit_job_cancelled")
    assert saved["status"] == "cancelled"
    assert not any("concat" in command for command in commands)


def test_run_edit_job_preserves_pre_cancelled_job_without_execution(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake video")
    output_dir = tmp_path / "out"
    store = JobStore(tmp_path / "jobs.json")
    commands = []
    job = store.upsert(
        {
            "id": "edit_job_pre_cancelled",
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
    store.cancel("edit_job_pre_cancelled")

    def analyzer(path, interval):
        raise AssertionError("analyzer should not be called for a pre-cancelled job")

    def command_runner(command, job_id, registry):
        commands.append(command)
        raise AssertionError("commands should not run for a pre-cancelled job")

    run_edit_job(
        job,
        store,
        ProcessRegistry(),
        analyzer=analyzer,
        command_runner=command_runner,
    )

    saved = store.get("edit_job_pre_cancelled")
    assert saved["status"] == "cancelled"
    assert saved["stage"] == "cancelled"
    assert saved["message"] == "Cancelled"
    assert commands == []
