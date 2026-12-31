import base64
from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_RECONFIGURE, SOURCE_USER
from homeassistant.core import SupportsResponse
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from PIL import Image

from custom_components.dial_builder.const import DOMAIN

WIFI_NAMES = {"wifi_ssid": "wifi_ssid", "wifi_password": "wifi_password"}


async def _setup(hass, entry):
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()


async def test_setup_creates_dial_builder_entry(hass, esphome_dir):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"esphome_dir": str(esphome_dir)})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Dial Builder"
    assert result["data"] == {"esphome_dir": str(esphome_dir), "secrets": WIFI_NAMES}
    assert result["options"] == {"show_in_sidebar": True}

    again = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert again["type"] is FlowResultType.ABORT
    assert again["reason"] == "single_instance_allowed"


async def test_setup_errors(hass, tmp_path):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"esphome_dir": "/nope"})
    assert result["errors"] == {"esphome_dir": "folder_not_writable"}


@pytest.mark.parametrize("secrets", ["other: 1", "broken: [\n"])
async def test_setup_asks_for_wifi_without_touching_secrets(hass, tmp_path, secrets):
    (tmp_path / "secrets.yaml").write_text(secrets)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"esphome_dir": str(tmp_path)})
    assert result["step_id"] == "wifi"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"ssid": "My Home: 5G", "password": 'p"ss#word'}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["secrets"] == {}
    assert result["data"]["wifi"] == {"ssid": "My Home: 5G", "password": 'p"ss#word'}
    assert (tmp_path / "secrets.yaml").read_text() == secrets


async def test_setup_follows_includes_in_secrets(hass, tmp_path):
    esphome = tmp_path / "esphome"
    esphome.mkdir()
    (tmp_path / "secrets.yaml").write_text("wifi_ssid: home\nwifi_password: pw\n")
    (esphome / "secrets.yaml").write_text("<<: !include ../secrets.yaml\ntoken: !env_var TOKEN\n")
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"esphome_dir": str(esphome)})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {"esphome_dir": str(esphome), "secrets": WIFI_NAMES}


async def test_sidebar_option(hass, entry, no_sidebar_panel):
    await _setup(hass, entry)
    assert no_sidebar_panel.call_args.kwargs["sidebar_title"] == "Dial Builder"

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"show_in_sidebar": False, "names_in_capitals": True}
    )
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert no_sidebar_panel.call_args.kwargs["sidebar_title"] is None
    assert no_sidebar_panel.call_args.kwargs["frontend_url_path"] == "dial-builder"


async def test_names_in_capitals_option(hass, entry, dial, esphome_dir):
    hass.states.async_set("light.table", "on", {"friendly_name": "Table lights"})
    apps = [
        {"key": "table", "type": "light", "entity": "light.table", "label": "TABLE LIGHTS"},
        {"key": "tv", "type": "light", "entity": "light.tv", "label": "MAIN TV"},
        {"key": "own", "type": "light", "entity": "light.own", "label": "my Lamp"},
    ]
    hass.config_entries.async_update_subentry(entry, dial, data={**dial.data, "apps": apps})
    await _setup(hass, entry)
    assert 'label: "TABLE LIGHTS"' in (esphome_dir / "kitchen-dial.yaml").read_text()

    result = await hass.config_entries.options.async_init(entry.entry_id)
    await hass.config_entries.options.async_configure(
        result["flow_id"], {"show_in_sidebar": True, "names_in_capitals": False}
    )
    await hass.async_block_till_done()

    labels = [a["label"] for a in entry.subentries[dial.subentry_id].data["apps"]]
    assert labels == ["Table lights", "Main Tv", "my Lamp"]
    assert 'label: "Table lights"' in (esphome_dir / "kitchen-dial.yaml").read_text()


async def _add_dial(hass, entry, **data):
    result = await hass.config_entries.subentries.async_init((entry.entry_id, "dial"), context={"source": SOURCE_USER})
    return await hass.config_entries.subentries.async_configure(result["flow_id"], data)


async def test_add_dial_generates_api_key(hass, entry, esphome_dir):
    await _setup(hass, entry)
    before = (esphome_dir / "secrets.yaml").read_text()
    result = await _add_dial(hass, entry, friendly_name="Café Dial – Office ")
    assert result["type"] is FlowResultType.CREATE_ENTRY
    sub = next(s for s in entry.subentries.values() if s.unique_id == "cafe-dial-office")
    assert "api_key" not in sub.data
    assert len(base64.b64decode(sub.data["encryption_key"])) == 32
    assert sub.data["board"] == "m5dial"
    assert (esphome_dir / "secrets.yaml").read_text() == before


async def test_add_crowpanel_dial(hass, entry, esphome_dir):
    await _setup(hass, entry)
    await _add_dial(hass, entry, friendly_name="Desk Dial", board="crowpanel")
    sub = next(s for s in entry.subentries.values() if s.unique_id == "desk-dial")
    assert sub.data["board"] == "crowpanel"


async def test_add_dial_errors(hass, entry, esphome_dir):
    await _setup(hass, entry)
    assert (await _add_dial(hass, entry, friendly_name="Kitchen Dial"))["errors"] == {
        "friendly_name": "already_configured"
    }
    assert (await _add_dial(hass, entry, friendly_name="!!!"))["errors"] == {"friendly_name": "invalid_name"}
    (esphome_dir / "mine.yaml").write_text("esphome:\n  name: mine\n")
    assert (await _add_dial(hass, entry, friendly_name="Mine"))["errors"] == {"base": "device_exists"}
    assert (await _add_dial(hass, entry, friendly_name="Office", api_key="bad key"))["errors"] == {
        "base": "invalid_secret_name"
    }
    assert (await _add_dial(hass, entry, friendly_name="Office", api_key="missing_key"))["errors"] == {
        "base": "secret_not_found"
    }


async def test_existing_api_key_is_kept(hass, entry, esphome_dir):
    await _setup(hass, entry)
    before = (esphome_dir / "secrets.yaml").read_text() + 'office_key: "existing"\n'
    (esphome_dir / "secrets.yaml").write_text(before)
    await _add_dial(hass, entry, friendly_name="Office", api_key="office_key")
    sub = next(s for s in entry.subentries.values() if s.unique_id == "office")
    assert sub.data["api_key"] == "office_key"
    assert (esphome_dir / "secrets.yaml").read_text() == before


async def _reconfigure(hass, entry, dial):
    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, "dial"), context={"source": SOURCE_RECONFIGURE, "subentry_id": dial.subentry_id}
    )
    assert result["type"] is FlowResultType.MENU
    return result["flow_id"]


async def _menu(hass, flow_id, choice):
    return await hass.config_entries.subentries.async_configure(flow_id, {"next_step_id": choice})


async def _add(hass, flow_id, app_type, **data):
    await _menu(hass, flow_id, "add_app")
    await hass.config_entries.subentries.async_configure(flow_id, {"type": app_type})
    return await hass.config_entries.subentries.async_configure(flow_id, data)


async def test_reconfigure_writes_config(hass, entry, dial, esphome_dir):
    hass.states.async_set("light.table", "on", {"friendly_name": "Table lights"})
    hass.states.async_set("climate.home", "heat", {"hvac_modes": ["heat_cool", "off"]})
    await _setup(hass, entry)

    flow = await _reconfigure(hass, entry, dial)
    result = await _add(hass, flow, "light", entity="light.table", icon="mdi:lamp", colour=[232, 100, 44])
    assert result["type"] is FlowResultType.MENU
    await _add(hass, flow, "climate", entity="climate.home", icon="mdi:thermometer", colour=[59, 142, 219])
    result = await _menu(hass, flow, "save")
    await hass.async_block_till_done()

    assert result["reason"] == "reconfigure_successful"
    light, heat = entry.subentries[dial.subentry_id].data["apps"]
    assert light == {
        "key": "table_lights",
        "type": "light",
        "entity": "light.table",
        "label": "Table lights",
        "icon": "mdi:lamp",
        "colour": "0xE8642C",
    }
    assert heat["on_mode"] == "heat_cool"
    assert (
        "connection: !include dial_builder/kitchen-dial/connection.yaml"
        in (esphome_dir / "kitchen-dial.yaml").read_text()
    )
    connection = (esphome_dir / "dial_builder" / "kitchen-dial" / "connection.yaml").read_text()
    assert "key: !secret dial_api_key" in connection
    assert "ssid: !secret wifi_ssid" in connection


async def test_edit_move_remove(hass, entry, dial):
    hass.states.async_set("light.a", "on", {"friendly_name": "A"})
    hass.states.async_set("light.b", "on", {"friendly_name": "B"})
    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)
    await _add(hass, flow, "light", entity="light.a", icon="mdi:lamp", colour=[1, 2, 3])
    await _add(hass, flow, "light", entity="light.b", icon="mdi:lamp", colour=[1, 2, 3])

    await _menu(hass, flow, "move_app")
    await hass.config_entries.subentries.async_configure(flow, {"app": "1", "position": 1})
    await _menu(hass, flow, "edit_app")
    await hass.config_entries.subentries.async_configure(flow, {"app": "0"})
    await hass.config_entries.subentries.async_configure(
        flow, {"entity": "light.b", "label": "Bee", "icon": "mdi:lamp", "colour": [1, 2, 3]}
    )
    await _menu(hass, flow, "remove_app")
    await hass.config_entries.subentries.async_configure(flow, {"app": "1"})
    await _menu(hass, flow, "save")

    apps = entry.subentries[dial.subentry_id].data["apps"]
    assert [(a["key"], a["label"]) for a in apps] == [("b", "Bee")]


async def test_unknown_icon_and_cover_without_position(hass, entry, dial):
    hass.states.async_set("cover.garage", "closed", {"supported_features": 3})
    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)
    result = await _add(hass, flow, "cover", entity="cover.garage", icon="mdi:no-such-icon", colour=[1, 2, 3])
    assert result["errors"] == {"icon": "unknown_icon", "entity": "cover_no_position"}


async def test_media_picks_music_assistant_playlists(hass, entry, dial):
    hass.services.async_register(
        "music_assistant",
        "get_library",
        lambda call: {
            "items": [{"name": "gym", "uri": "library://playlist/93"}, {"name": "", "uri": "library://playlist/7"}]
        },
        supports_response=SupportsResponse.ONLY,
    )
    er.async_get(hass).async_get_or_create("media_player", "music_assistant", "pe", suggested_object_id="pe")
    hass.states.async_set("media_player.pe", "idle")
    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)
    with patch.object(hass.config_entries, "async_loaded_entries", return_value=[SimpleNamespace(entry_id="ma")]):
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
    assert entry.subentries[dial.subentry_id].data["apps"][0]["playlists"] == [
        {"name": "gym", "uri": "library://playlist/93"},
        {"name": "library://playlist/7", "uri": "library://playlist/7"},
    ]


async def test_media_needs_music_assistant_player(hass, entry, dial):
    er.async_get(hass).async_get_or_create("media_player", "esphome", "pe", suggested_object_id="pe_speaker")
    hass.states.async_set("media_player.pe_speaker", "idle")
    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)
    result = await _add(hass, flow, "media", entity="media_player.pe_speaker", icon="mdi:music", colour=[1, 2, 3])
    assert result["errors"] == {"entity": "needs_music_assistant"}


async def test_voice_upload(hass, entry, dial, esphome_dir, tmp_path):
    gif = tmp_path / "upload.gif"
    frames = [Image.new("RGB", (32, 32), (0, 255, 0)) for _ in range(4)]
    frames[0].save(gif, save_all=True, append_images=frames[1:])

    @contextmanager
    def fake_upload(hass, file_id):
        yield gif

    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)
    await _menu(hass, flow, "voice")
    with patch("custom_components.dial_builder.dial.process_uploaded_file", fake_upload):
        result = await hass.config_entries.subentries.async_configure(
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
    voice = entry.subentries[dial.subentry_id].data["voice"]
    assert voice["frames"] == 8 and len(voice["animation"]) == 16
    assert (esphome_dir / "dial_builder" / "kitchen-dial" / "animation.gif").exists()


async def test_generate_service(hass, entry, dial, esphome_dir):
    hass.config_entries.async_update_subentry(
        entry, dial, data={**dial.data, "apps": [{"key": "a", "type": "light", "entity": "light.a"}]}
    )
    await _setup(hass, entry)
    (esphome_dir / "kitchen-dial.yaml").unlink()
    await hass.services.async_call(DOMAIN, "generate", {}, blocking=True)
    assert (esphome_dir / "kitchen-dial.yaml").exists()


async def test_album_art_url_uses_lan_ip(hass, entry, dial, esphome_dir):
    hass.config_entries.async_update_subentry(
        entry, dial, data={**dial.data, "apps": [{"key": "m", "type": "media", "entity": "media_player.pe"}]}
    )
    await _setup(hass, entry)
    api = hass.config.api
    assert f'ha_url: "http://{api.local_ip}:{api.port}"' in (esphome_dir / "kitchen-dial.yaml").read_text()


async def test_new_types_capture_extras(hass, entry, dial):
    hass.states.async_set("binary_sensor.front_door", "off", {"device_class": "door", "friendly_name": "Front door"})
    hass.states.async_set("select.mode", "Home", {"options": ["Home", "Away"]})
    hass.states.async_set("sensor.outside", "12.3", {"unit_of_measurement": "°C"})
    hass.states.async_set("lock.front", "locked", {"icon": "mdi:door-closed-lock"})
    await _setup(hass, entry)
    flow = await _reconfigure(hass, entry, dial)

    await _add(hass, flow, "lock", entity="lock.front", icon="mdi:door-closed-lock", colour=[1, 2, 3])
    for app_type, entity in (
        ("binary_sensor", "binary_sensor.front_door"),
        ("select", "select.mode"),
        ("sensor", "sensor.outside"),
    ):
        result = await _add(hass, flow, app_type, entity=entity, icon="mdi:gauge", colour=[1, 2, 3])
        assert result["type"] is FlowResultType.MENU
    await _menu(hass, flow, "save")
    await hass.async_block_till_done()

    lock, door, mode, outside = entry.subentries[dial.subentry_id].data["apps"]
    assert lock["type"] == "lock"
    assert (door["type"], door["on_text"], door["off_text"]) == ("binary_sensor", "OPEN", "CLOSED")
    assert (mode["type"], mode["options"]) == ("select", ["Home", "Away"])
    assert (outside["type"], outside["unit"]) == ("sensor", "°C")
