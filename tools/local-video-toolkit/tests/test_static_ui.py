import shutil
import subprocess
from pathlib import Path


STATIC_DIR = Path(__file__).resolve().parents[1] / "app" / "static"


def test_index_contains_recording_compression_form():
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")

    assert 'id="editJobForm"' in html
    assert 'name="preset"' in html
    assert 'value="codex_workflow"' in html
    assert 'value="quick_shrink"' in html


def test_static_app_javascript_is_valid():
    bundled_node = Path.home() / ".cache" / "codex-runtimes" / "codex-primary-runtime" / "dependencies" / "node" / "bin" / "node.exe"
    node = str(bundled_node) if bundled_node.exists() else shutil.which("node")
    assert node is not None, "node is required to check static JavaScript syntax"

    completed = subprocess.run(
        [node, "--check", str(STATIC_DIR / "app.js")],
        capture_output=True,
        text=True,
    )

    assert completed.returncode == 0, completed.stderr
    javascript = (STATIC_DIR / "app.js").read_text(encoding="utf-8")
    assert "/api/edit-jobs" in javascript
    assert "/api/opencv/install" in javascript
    assert "installOpenCv" in javascript
