from app.job_store import JobStore


def test_job_store_persists_and_reloads(tmp_path):
    store = JobStore(tmp_path / "jobs.json")
    store.upsert({"id": "job_1", "status": "running", "progress": 20, "updatedAt": "2026-06-07T08:00:00Z"})

    reloaded = JobStore(tmp_path / "jobs.json")

    assert reloaded.get("job_1")["status"] == "running"
    assert reloaded.list_recent()[0]["id"] == "job_1"


def test_job_store_marks_cancelled(tmp_path):
    store = JobStore(tmp_path / "jobs.json")
    store.upsert({"id": "job_1", "status": "running", "progress": 20})

    store.cancel("job_1")

    assert store.get("job_1")["status"] == "cancelled"
