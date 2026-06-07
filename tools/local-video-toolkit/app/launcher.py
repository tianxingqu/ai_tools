import webbrowser

import uvicorn

from app.port_picker import pick_port


def main() -> None:
    port = pick_port(preferred_port=7860)
    url = f"http://127.0.0.1:{port}"
    webbrowser.open(url)
    uvicorn.run("app.main:app", host="127.0.0.1", port=port, reload=False)


if __name__ == "__main__":
    main()
