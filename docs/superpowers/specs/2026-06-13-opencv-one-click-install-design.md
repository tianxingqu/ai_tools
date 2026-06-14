# OpenCV 一键安装设计

## 背景

录屏压缩工具的自动分析能力依赖 OpenCV 的 `cv2` 模块。当前工具已经有 FFmpeg 健康检查和一键安装入口，但 OpenCV 缺失时只能在后台校验阶段失败，用户不知道该如何补齐依赖。

## 目标

- 在本地视频工具页面显示 OpenCV 是否可用。
- 当 OpenCV 缺失时，提供一个“一键安装”按钮。
- 安装动作必须在本地工具环境中执行，不依赖服务器资源。
- 安装失败时向页面返回可读错误，便于用户判断是网络、镜像还是 Python 环境问题。

## 方案

后端在 `/api/health` 中增加 `opencv` 字段，字段值来自现有 `is_opencv_available()`。页面环境状态区同时展示 FFmpeg/FFprobe 和 OpenCV 状态。

新增 `POST /api/opencv/install`。如果 `cv2` 已可导入，直接返回 `already_installed`。否则使用当前 Python 解释器执行：

```powershell
python -m pip install opencv-python-headless>=4.9
```

安装优先使用默认 PyPI；失败后依次尝试清华源和阿里云源。选择 `opencv-python-headless` 是因为本工具只在后端分析视频帧，不需要 OpenCV 桌面 GUI 能力。

前端点击“一键安装 OpenCV”后禁用按钮，显示安装中提示；安装完成后刷新健康检查。失败时保留按钮并显示后端错误。

## 不做范围

- 不做 OCR 安装。
- 不做 Conda 环境管理。
- 不做系统级 OpenCV 安装。
- 不在平台主站安装依赖，只作用于本地视频工具。

## 风险

- OpenCV 包较大，安装时间可能超过 FFmpeg 状态刷新预期，因此接口超时时间设置为 180 秒。
- 国内网络可能无法访问默认 PyPI，因此保留镜像重试。
- 如果用户不是通过 `.venv` 启动工具，安装会落在当前 Python 解释器环境中；这是本地运行工具的真实环境。
