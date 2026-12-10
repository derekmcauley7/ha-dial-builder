from unittest.mock import patch

import pytest
from test_panel import _client

from custom_components.dial_builder.generation import _install_hint


class FakeDashboard:
    def __init__(self, compiles=True, devices=("kitchen-dial",)):
        self.data = {name: {"configuration": f"{name}.yaml"} for name in devices}
        self.api = self
        self.compiles = compiles
        self.calls = []

    async def async_refresh(self):
        pass

    async def async_request_refresh(self):
        pass

    async def compile(self, configuration, line):
        self.calls.append(("compile", configuration))
        line("Compiling...")
        return self.compiles

    async def upload(self, configuration, port, line):
        self.calls.append(("upload", configuration, port))
        line("Uploading: [=====     ] 50%")
        return True


async def _install(hass, hass_ws_client, entry, dial, dashboard):
    with patch("custom_components.dial_builder.install._dashboard", return_value=dashboard):
        client = await _client(hass, hass_ws_client, entry)
        await client.send_json_auto_id({"type": "dial_builder/install", "dial_id": dial.subentry_id})
        assert (await client.receive_json())["success"]
        events = []
        while not events or events[-1].get("stage") not in ("done", "failed"):
            events.append((await client.receive_json())["event"])
    return events


async def test_install(hass, hass_ws_client, entry, dial):
    dashboard = FakeDashboard()
    events = await _install(hass, hass_ws_client, entry, dial, dashboard)
    assert dashboard.calls == [("compile", "kitchen-dial.yaml"), ("upload", "kitchen-dial.yaml", "OTA")]
    assert {"progress": 50} in events
    assert events[-1] == {"stage": "done"}


@pytest.mark.parametrize(
    ("dashboard", "error"),
    [
        (FakeDashboard(compiles=False), "compile_failed"),
        (FakeDashboard(devices=()), "not_in_dashboard"),
        (None, "no_dashboard"),
    ],
)
async def test_install_errors(hass, hass_ws_client, entry, dial, dashboard, error):
    events = await _install(hass, hass_ws_client, entry, dial, dashboard)
    assert events[-1] == {"stage": "failed", "error": error}


async def test_list_says_whether_install_works(hass, hass_ws_client, entry):
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id({"type": "dial_builder/list"})
    assert (await client.receive_json())["result"]["meta"]["can_install"] is False


async def test_notification_points_to_the_right_install(hass):
    with patch("custom_components.dial_builder.install._dashboard", return_value=FakeDashboard()):
        assert "**Install on Dial**" in _install_hint(hass)
    with patch("custom_components.dial_builder.install._dashboard", return_value=None):
        assert "ESPHome Builder" in _install_hint(hass)
