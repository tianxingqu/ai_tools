import socket
from typing import Callable


def socket_port_available(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.2)
        return sock.connect_ex(("127.0.0.1", port)) != 0


def pick_port(
    preferred: int = 7860,
    attempts: int = 20,
    is_available: Callable[[int], bool] = socket_port_available,
) -> int:
    for offset in range(attempts):
        port = preferred + offset
        if is_available(port):
            return port
    raise RuntimeError(f"No available local port found from {preferred} to {preferred + attempts - 1}")
