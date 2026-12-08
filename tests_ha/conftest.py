from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.dial_builder.const import DOMAIN

WIFI = 'wifi_ssid: home\nwifi_password: "secret"\n'


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    yield


@pytest.fixture(autouse=True)
def no_sidebar_panel():
    with (
        patch("custom_components.dial_builder.panel.panel_custom.async_register_panel", AsyncMock()) as register,
        patch("custom_components.dial_builder.panel.frontend.async_remove_panel"),
    ):
        yield register


@pytest.fixture
def esphome_dir(tmp_path):
    folder = tmp_path / "esphome"
    folder.mkdir()
    (folder / "secrets.yaml").write_text(WIFI)
    return folder


@pytest.fixture
def entry(hass, esphome_dir):
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Dial Builder",
        version=2,
        data={"esphome_dir": str(esphome_dir), "secrets": {"wifi_ssid": "wifi_ssid", "wifi_password": "wifi_password"}},
        options={"show_in_sidebar": True},
        subentries_data=[
            {
                "data": {
                    "name": "kitchen-dial",
                    "friendly_name": "Kitchen Dial",
                    "api_key": "dial_api_key",
                    "apps": [],
                    "voice": None,
                },
                "subentry_type": "dial",
                "title": "Kitchen Dial",
                "unique_id": "kitchen-dial",
            }
        ],
    )
    entry.add_to_hass(hass)
    return entry


@pytest.fixture
def dial(entry):
    return next(iter(entry.subentries.values()))
