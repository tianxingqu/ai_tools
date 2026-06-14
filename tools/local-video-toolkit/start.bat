@echo off
setlocal
cd /d "%~dp0"

set "FFMPEG_OK="
set "FFMPEG_BIN=%~dp0ffmpeg\bin"

if exist "%FFMPEG_BIN%\ffmpeg.exe" if exist "%FFMPEG_BIN%\ffprobe.exe" (
    set "FFMPEG_OK=1"
    echo [OK] FFmpeg: %FFMPEG_BIN%
)

if not defined FFMPEG_OK (
    where ffmpeg >nul 2>&1 && where ffprobe >nul 2>&1 && set "FFMPEG_OK=1"
)

if not defined FFMPEG_OK (
    echo ============================================
    echo   FFmpeg was not detected.
    echo ============================================
    echo.
    echo [Y] Install FFmpeg into this local tool folder
    echo [N] Skip for now. Video processing needs FFmpeg.
    echo.
    choice /c YN /n /m "Choose [Y/N]: "
    if errorlevel 2 goto :skip_ffmpeg
    if errorlevel 1 (
        echo.
        call "%~dp0install_ffmpeg.bat"
        if exist "%FFMPEG_BIN%\ffmpeg.exe" (
            echo [OK] FFmpeg installed. Starting tool...
        ) else (
            echo [WARN] FFmpeg install failed. The UI can start, but video jobs will not run until FFmpeg is installed.
        )
    )
)

:skip_ffmpeg

if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -c "import fastapi, uvicorn" >nul 2>&1
    if errorlevel 1 (
        echo [WARN] Existing virtual environment is missing dependencies. Recreating it...
        rmdir /s /q ".venv"
    )
)

if not exist ".venv\Scripts\python.exe" (
    echo [*] Creating virtual environment...
    python -m venv --system-site-packages .venv
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment. Check that Python is installed and available in PATH.
        pause
        exit /b 1
    )
)

call ".venv\Scripts\activate.bat"
if errorlevel 1 (
    echo [ERROR] Failed to activate virtual environment.
    pause
    exit /b 1
)

python -c "import fastapi, uvicorn" >nul 2>&1
if not errorlevel 1 (
    echo [OK] Python dependencies are available.
) else (
    echo [*] Installing dependencies...
    call :pip_install "--upgrade pip"
    if errorlevel 1 goto :pip_failed

    call :pip_install "-r requirements.txt"
    if errorlevel 1 (
        echo [WARN] Dependency install failed. Checking whether dependencies are already available...
        python -c "import fastapi, uvicorn" >nul 2>&1
        if errorlevel 1 goto :pip_failed
        echo [OK] Dependencies are available from system site packages.
    )
)

echo.
echo [*] Starting Local Video Toolkit...
python -m app.launcher
exit /b %errorlevel%

:pip_install
set "PIP_ARGS=%~1"
python -m pip install %PIP_ARGS% --quiet --disable-pip-version-check
if not errorlevel 1 exit /b 0

echo [WARN] Default PyPI failed. Trying Tsinghua mirror...
python -m pip install %PIP_ARGS% --quiet --disable-pip-version-check -i https://pypi.tuna.tsinghua.edu.cn/simple
if not errorlevel 1 exit /b 0

echo [WARN] Tsinghua mirror failed. Trying Aliyun mirror...
python -m pip install %PIP_ARGS% --quiet --disable-pip-version-check -i https://mirrors.aliyun.com/pypi/simple
if not errorlevel 1 exit /b 0

exit /b 1

:pip_failed
echo [ERROR] Failed to install Python dependencies.
echo Check network access, then run this script again.
pause
exit /b 1
