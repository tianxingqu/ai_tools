$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$ffmpegDir = Join-Path $root 'ffmpeg'
$ffmpegExe = Join-Path $ffmpegDir 'bin\ffmpeg.exe'

if (Test-Path $ffmpegExe) {
    Write-Host '[OK] FFmpeg already installed'
    & $ffmpegExe -version | Select-Object -First 1
    exit 0
}

Write-Host '[*] Downloading FFmpeg from gyan.dev ...'
$zipFile = Join-Path $root 'ffmpeg-temp.zip'

try {
    Invoke-WebRequest -Uri 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile $zipFile
    Write-Host '[OK] Download complete'
} catch {
    Write-Host "[FAIL] Download error: $($_.Exception.Message)"
    Write-Host 'Manual install: https://www.gyan.dev/ffmpeg/builds/'
    exit 1
}

Write-Host '[*] Extracting ...'
$extractDir = Join-Path $root 'ffmpeg-temp'
Expand-Archive -Path $zipFile -DestinationPath $extractDir -Force
Remove-Item $zipFile -Force

$extracted = Get-ChildItem $extractDir | Select-Object -First 1
if ($extracted) {
    if (Test-Path $ffmpegDir) { Remove-Item $ffmpegDir -Recurse -Force }
    Move-Item $extracted.FullName $ffmpegDir -Force
}
Remove-Item $extractDir -Recurse -Force -ErrorAction SilentlyContinue

if (Test-Path $ffmpegExe) {
    Write-Host '[OK] FFmpeg install success'
    & $ffmpegExe -version | Select-Object -First 1
} else {
    Write-Host '[FAIL] Install failed'
    exit 1
}
