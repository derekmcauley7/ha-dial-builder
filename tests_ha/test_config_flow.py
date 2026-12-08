import base64
from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch

import yaml
from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from PIL import Image

from custom_components.dial_builder.const import DOMAIN

SECRETS = {"wifi_ssid": "wifi_ssid", "wifi_password": "wifi_password"}
WIFI = 'wifi_ssid: home\nwifi_password: "secret"'


async def _user(hass, **data):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    return await hass.config_entries.flow.async_configure(result["flow_id"], data)


async def test_user_flow_creates_entry_and_api_key(hass, esphome_dir):
    (esphome_dir / "secrets.yaml").write_text(WIFI)
    result = await _user(hass, friendly_name="Kitchen Dial", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["name"] == "kitchen-dial"
    assert result["data"]["secrets"]["api_key"] == "kitchen_dial_api_key"
    assert result["options"] == {"apps": [], "voice": None}
    saved = yaml.safe_load((esphome_dir / "secrets.yaml").read_text())
    assert saved["wifi_password"] == "secret"
    assert len(base64.b64decode(saved["kitchen_dial_api_key"])) == 32

    again = await _user(hass, friendly_name="Kitchen Dial", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert again["type"] is FlowResultType.ABORT


async def test_existing_api_key_is_kept(hass, esphome_dir):
    (esphome_dir / "secrets.yaml").write_text(WIFI + '\ndial_api_key: "existing"')
    result = await _user(
        hass,
        friendly_name="Kitchen Dial",
        esphome_dir=str(esphome_dir),
        secrets={**SECRETS, "api_key": "dial_api_key"},
    )
    assert result["data"]["secrets"]["api_key"] == "dial_api_key"
    assert (esphome_dir / "secrets.yaml").read_text() == WIFI + '\ndial_api_key: "existing"'


async def test_user_flow_errors(hass, esphome_dir):
    result = await _user(hass, friendly_name="X1", esphome_dir="/nope", secrets=SECRETS)
    assert result["errors"] == {"esphome_dir": "folder_not_writable"}

    result = await _user(hass, friendly_name="X2", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert result["errors"] == {"base": "missing_wifi_secrets"}

    (esphome_dir / "secrets.yaml").write_text(WIFI)
    result = await _user(hass, friendly_name="!!!", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert result["errors"] == {"friendly_name": "invalid_name"}

    result = await _user(hass, friendly_name="Café Dial – Kitchen ", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert result["data"]["name"] == "cafe-dial-kitchen"

    result = await _user(
        hass, friendly_name="X4", esphome_dir=str(esphome_dir), secrets={**SECRETS, "api_key": "bad key"}
    )
    assert result["errors"] == {"base": "invalid_secret_name"}

    (esphome_dir / "mine.yaml").write_text("esphome:\n  name: mine\n")
    result = await _user(hass, friendly_name="Mine", esphome_dir=str(esphome_dir), secrets=SECRETS)
    assert result["errors"] == {"esphome_dir": "device_exists"}


async def _options(hass, entry):
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.MENU
    return result["flow_id"]


async def _menu(hass, flow_id, choice):
    return await hass.config_entries.options.async_configure(flow_id, {"next_step_id": choice})


async def _add(hass, flow_id, app_type, **data):
    await _menu(hass, flow_id, "add_app")
    await hass.config_entries.options.async_configure(flow_id, {"type": app_type})
    return await hass.config_entries.options.async_configure(flow_id, data)


async def test_add_apps_and_save_writes_config(hass, entry, esphome_dir):
    hass.states.async_set("light.table", "on", {"friendly_name": "Table lights"})
    hass.states.async_set("climate.home", "heat", {"hvac_modes": ["heat_cool", "off"]})
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    flow = await _options(hass, entry)
    result = await _add(hass, flow, "light", entity="light.table", icon="mdi:lamp", colour=[232, 100, 44])
    assert result["type"] is FlowResultType.MENU
    await _add(hass, flow, "climate", entity="climate.home", icon="mdi:thermometer", colour=[59, 142, 219])
    result = await _menu(hass, flow, "save")
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    light, heat = entry.options["apps"]
    assert light == {
        "key": "table_lights",
        "type": "light",
        "entity": "light.table",
        "label": "TABLE LIGHTS",
        "icon": "mdi:lamp",
        "colour": "0xE8642C",
    }
    assert heat["on_mode"] == "heat_cool"
    assert (esphome_dir / "kitchen-dial.yaml").exists()
    assert (esphome_dir / "dial_builder" / "kitchen-dial" / "navigation.yaml").exists()


async def test_edit_move_remove(hass, entry):
    hass.states.async_set("light.a", "on", {"friendly_name": "A"})
    hass.states.async_set("light.b", "on", {"friendly_name": "B"})
    flow = await _options(hass, entry)
    await _add(hass, flow, "light", entity="light.a", icon="mdi:lamp", colour=[1, 2, 3])
    await _add(hass, flow, "light", entity="light.b", icon="mdi:lamp", colour=[1, 2, 3])

    await _menu(hass, flow, "move_app")
    await hass.config_entries.options.async_configure(flow, {"app": "1", "position": 1})
    await _menu(hass, flow, "edit_app")
    await hass.config_entries.options.async_configure(flow, {"app": "0"})
    await hass.config_entries.options.async_configure(
        flow, {"entity": "light.b", "label": "Bee", "icon": "mdi:lamp", "colour": [1, 2, 3]}
    )
    await _menu(hass, flow, "remove_app")
    await hass.config_entries.options.async_configure(flow, {"app": "1"})
    await _menu(hass, flow, "save")

    assert [(a["key"], a["label"]) for a in entry.options["apps"]] == [("b", "BEE")]


async def test_unknown_icon_and_cover_without_position(hass, entry):
    hass.states.async_set("cover.garage", "closed", {"supported_features": 3})
    flow = await _options(hass, entry)
    result = await _add(hass, flow, "cover", entity="cover.garage", icon="mdi:no-such-icon", colour=[1, 2, 3])
    assert result["errors"] == {"icon": "unknown_icon", "entity": "cover_no_position"}


async def test_media_picks_music_assistant_playlists(hass, entry):
    hass.services.async_register(
        "music_assistant",
        "get_library",
        lambda call: {
            "items": [{"name": "gym", "uri": "library://playlist/93"}, {"name": "", "uri": "library://playlist/7"}]
        },
        supports_response=SupportsResponse.ONLY,
    )
    hass.states.async_set("media_player.pe", "idle")
    flow = await _options(hass, entry)
    ma = SimpleNamespace(entry_id="ma")
    with patch.object(hass.config_entries, "async_loaded_entries", return_value=[ma]):
        result = await _add(
            hass,
            flow,
            "media",
            entity="media_player.pe",
            icon="mdi:music",
            colour=[1, 2, 3],
            playlists=["library://playlist/7", "library://playlist/93"],
        )
    assert result["type"] is FlowResultType.MENU
    await _menu(hass, flow, "save")
    assert entry.options["apps"][0]["playlists"] == [
        {"name": "gym", "uri": "library://playlist/93"},
        {"name": "library://playlist/7", "uri": "library://playlist/7"},
    ]


async def test_voice_upload(hass, entry, esphome_dir, tmp_path):
    gif = tmp_path / "upload.gif"
    frames = [Image.new("RGB", (32, 32), (0, 255, 0)) for _ in range(4)]
    frames[0].save(gif, save_all=True, append_images=frames[1:])

    @contextmanager
    def fake_upload(hass, file_id):
        yield gif

    flow = await _options(hass, entry)
    await _menu(hass, flow, "voice")
    with patch("custom_components.dial_builder.config_flow.process_uploaded_file", fake_upload):
        result = await hass.config_entries.options.async_configure(
            flow,
            {
                "satellite": "assist_satellite.pe",
                "colour": [79, 195, 247],
                "frames": 8,
                "animation": "3f1c2a9e-8b7d-4e2f-9a61-0c5d7e8f9a10",
            },
        )
    assert result["type"] is FlowResultType.MENU
    await _menu(hass, flow, "save")
    voice = entry.options["voice"]
    assert voice["frames"] == 8 and len(voice["animation"]) == 16
    assert (esphome_dir / "dial_builder" / "kitchen-dial" / "animation.gif").exists()


async def test_generate_service(hass, entry, esphome_dir):
    hass.config_entries.async_update_entry(
        entry, options={"apps": [{"key": "a", "type": "light", "entity": "light.a"}], "voice": None}
    )
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    (esphome_dir / "kitchen-dial.yaml").unlink()

    await hass.services.async_call(DOMAIN, "generate", {"config_entry_id": entry.entry_id}, blocking=True)
    assert (esphome_dir / "kitchen-dial.yaml").exists()


async def test_album_art_url_uses_lan_ip(hass, entry, esphome_dir):
    hass.config_entries.async_update_entry(
        entry, options={"apps": [{"key": "m", "type": "media", "entity": "media_player.pe"}], "voice": None}
    )
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    api = hass.config.api
    expected = f'ha_url: "http://{api.local_ip}:{api.port}"'
    assert expected in (esphome_dir / "kitchen-dial.yaml").read_text()
