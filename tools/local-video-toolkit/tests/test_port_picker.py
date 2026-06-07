from app.port_picker import pick_port


def test_pick_port_returns_preferred_when_available():
    assert pick_port(preferred=7860, is_available=lambda port: True) == 7860


def test_pick_port_falls_back_to_next_available_port():
    unavailable = {7860, 7861}

    assert pick_port(preferred=7860, is_available=lambda port: port not in unavailable) == 7862
