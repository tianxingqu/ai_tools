# Local Video Toolkit

Local Video Toolkit runs on your own Windows machine and processes source videos locally with FFmpeg.

## Requirements

- Python 3.9 or newer
- FFmpeg and FFprobe available on `PATH`

Check FFmpeg:

```powershell
ffmpeg -version
ffprobe -version
```

## Start

Double-click `start.bat`, or run:

```powershell
start.bat
```

The app opens a local browser page. It prefers `http://127.0.0.1:7860` and falls back to the next available port.

## Notes

- Source videos stay on the local machine.
- FFmpeg commands are run with argument lists, so Windows paths with spaces are supported.
- Reports are written into the selected output directory.
