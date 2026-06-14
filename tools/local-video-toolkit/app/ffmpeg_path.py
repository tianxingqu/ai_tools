import shutil
from pathlib import Path
from typing import Optional

_LOCAL_BIN = Path(__file__).resolve().parent.parent / "ffmpeg" / "bin"


def ffmpeg_path() -> Optional[str]:
    local = _LOCAL_BIN / "ffmpeg.exe"
    if local.exists():
        return str(local)
    return shutil.which("ffmpeg")


def ffprobe_path() -> Optional[str]:
    local = _LOCAL_BIN / "ffprobe.exe"
    if local.exists():
        return str(local)
    return shutil.which("ffprobe")
