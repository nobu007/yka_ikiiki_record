import json
from pathlib import Path
import subprocess
import sys


def test_guard_runs_from_repository_root():
    root = Path(__file__).resolve().parents[2]
    result = subprocess.run(
        [sys.executable, str(root / "tools/commit_guard.py"), "--root", str(root)],
        cwd=root,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, result.stderr


def test_guard_runtime_is_required_entrypoint():
    root = Path(__file__).resolve().parents[2]
    config = json.loads((root / "COMMIT_GUARD.json").read_text(encoding="utf-8"))
    required_paths = {
        path
        for rule in config["rules"]
        if rule["kind"] == "required-paths"
        for path in rule["paths"]
    }

    assert "tools/commit_guard.py" in required_paths
