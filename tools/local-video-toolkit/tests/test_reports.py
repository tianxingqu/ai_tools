import json

from app.reports import write_reports


def test_write_reports_creates_json_and_markdown(tmp_path):
    job = {
        "id": "job_1",
        "inputPath": "D:\\videos\\live.mp4",
        "outputDir": str(tmp_path),
        "segmentCount": 2,
        "concurrency": 1,
        "frameIntervalSeconds": 5,
        "concatSegments": False,
        "outputs": [{"kind": "segment", "path": str(tmp_path / "segment_001.mp4")}],
    }

    report = write_reports(tmp_path, job)

    assert report["json"].exists()
    assert report["markdown"].exists()
    assert json.loads(report["json"].read_text(encoding="utf-8"))["id"] == "job_1"
    assert "Local Video Toolkit Report" in report["markdown"].read_text(encoding="utf-8")
