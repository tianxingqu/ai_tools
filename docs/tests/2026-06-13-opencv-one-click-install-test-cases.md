# OpenCV 一键安装测试用例

## 后端

1. `GET /api/health` 返回 `opencv` 字段。
   - 当 `is_opencv_available()` 为 `True` 时，`opencv` 为 `true`。
   - 当 `is_opencv_available()` 为 `False` 时，`opencv` 为 `false`。

2. `POST /api/opencv/install` 在 OpenCV 已安装时不执行 pip。
   - 返回 `already_installed`。
   - 响应包含当前 OpenCV 状态。

3. `POST /api/opencv/install` 在 OpenCV 未安装时执行 pip。
   - 使用当前 Python 解释器。
   - 安装包为 `opencv-python-headless>=4.9`。
   - 默认源失败时可以继续尝试镜像源。
   - 安装成功后返回 `ok`。

4. `POST /api/opencv/install` 在所有 pip 安装失败时返回 500。
   - 错误信息包含 pip 的 stdout 或 stderr。

## 前端

1. 健康检查显示 OpenCV 状态。
2. OpenCV 缺失时显示“一键安装 OpenCV”按钮。
3. 点击按钮后调用 `/api/opencv/install`。
4. 安装成功后刷新健康检查。
5. 安装失败时显示错误并允许重试。
