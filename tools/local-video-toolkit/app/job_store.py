import json
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional


class JobStore:
    def __init__(self, path: Path):
        self.path = path
        self._lock = Lock()
        self._jobs = self._load()

    def _load(self) -> Dict[str, Dict[str, Any]]:
        if not self.path.exists():
            return {}
        jobs = json.loads(self.path.read_text(encoding="utf-8"))
        return {job["id"]: job for job in jobs}

    def _save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        jobs = sorted(self._jobs.values(), key=lambda job: job.get("updatedAt", ""), reverse=True)
        self.path.write_text(json.dumps(jobs, ensure_ascii=False, indent=2), encoding="utf-8")

    def upsert(self, job: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            self._jobs[job["id"]] = {**self._jobs.get(job["id"], {}), **job}
            self._save()
            return self._jobs[job["id"]]

    def get(self, job_id: str) -> Optional[Dict[str, Any]]:
        return self._jobs.get(job_id)

    def list_recent(self, limit: int = 20) -> List[Dict[str, Any]]:
        return sorted(self._jobs.values(), key=lambda job: job.get("updatedAt", ""), reverse=True)[:limit]

    def cancel(self, job_id: str) -> Optional[Dict[str, Any]]:
        job = self.get(job_id)
        if not job:
            return None
        return self.upsert({"id": job_id, "status": "cancelled"})
