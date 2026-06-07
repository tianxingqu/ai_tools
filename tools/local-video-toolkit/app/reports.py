import json
from pathlib import Path
from typing import Any, Dict


def write_reports(output_dir: Path, job: Dict[str, Any]) -> Dict[str, Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    json_path = output_dir / "report.json"
    markdown_path = output_dir / "report.md"

    json_path.write_text(json.dumps(job, ensure_ascii=False, indent=2), encoding="utf-8")

    outputs = "\n".join(f"- `{item['kind']}`: `{item['path']}`" for item in job.get("outputs", []))
    markdown_path.write_text(
        "\n".join(
            [
                "# Local Video Toolkit Report",
                "",
                f"- Job: `{job['id']}`",
                f"- Input: `{job.get('inputPath', '')}`",
                f"- Segment count: `{job.get('segmentCount', '')}`",
                f"- Concurrency: `{job.get('concurrency', '')}`",
                f"- Frame interval seconds: `{job.get('frameIntervalSeconds', '')}`",
                "",
                "## Outputs",
                "",
                outputs or "- No outputs recorded",
            ]
        ),
        encoding="utf-8",
    )

    return {"json": json_path, "markdown": markdown_path}
