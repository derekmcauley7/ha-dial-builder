async def _client(hass, hass_ws_client, entry):
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return await hass_ws_client(hass)


async def test_panel_registered(hass, hass_ws_client, entry, no_sidebar_panel):
    await _client(hass, hass_ws_client, entry)
    kwargs = no_sidebar_panel.call_args.kwargs
    assert kwargs["frontend_url_path"] == "dial-builder"
    assert kwargs["require_admin"] is True
    assert kwargs["module_url"].startswith("/dial_builder_static/dial-builder-panel.js?v=")


async def test_list(hass, hass_ws_client, entry, dial):
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id({"type": "dial_builder/list"})
    result = (await client.receive_json())["result"]
    assert result["dials"] == [
        {
            "dial_id": dial.subentry_id,
            "title": "Kitchen Dial",
            "name": "kitchen-dial",
            "apps": [],
            "board": "m5dial",
            "voice": None,
            "screen": {"brightness": 100, "idle_after": 0, "idle_brightness": 0, "now_playing_after": 10},
        }
    ]
    assert result["meta"]["layouts"]["4"] == {
        "points": [[-82, -27], [-35, -79], [35, -79], [82, -27]],
        "size": 56,
        "label_y": 28,
    }


async def test_save_writes_config(hass, hass_ws_client, entry, dial, esphome_dir):
    hass.states.async_set("light.table", "on", {"friendly_name": "Table lights"})
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "dial_id": dial.subentry_id,
            "apps": [{"type": "light", "entity": "light.table", "icon": "mdi:lamp", "colour": "#e8642c"}],
            "voice": None,
        }
    )
    result = (await client.receive_json())["result"]
    await hass.async_block_till_done()
    assert result["apps"][0]["key"] == "table_lights"
    assert entry.subentries[dial.subentry_id].data["apps"][0]["colour"] == "0xE8642C"
    assert (esphome_dir / "kitchen-dial.yaml").exists()

    screen = {"brightness": 70, "idle_after": 45, "idle_brightness": 0, "now_playing_after": 10}
    await client.send_json_auto_id(
        {"type": "dial_builder/save", "dial_id": dial.subentry_id, "apps": result["apps"], "screen": screen}
    )
    assert (await client.receive_json())["result"]["apps"][0]["key"] == "table_lights"
    assert "TABLE LIGHTS" in (esphome_dir / "kitchen-dial.yaml").read_text()
    assert entry.subentries[dial.subentry_id].data["screen"] == screen
    await hass.async_block_till_done()
    assert "initial_value: 45" in (esphome_dir / "dial_builder" / "kitchen-dial" / "navigation.yaml").read_text()

    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "dial_id": dial.subentry_id,
            "apps": result["apps"],
            "screen": {**screen, "idle_brightness": 90},
        }
    )
    assert "idle_brightness" in (await client.receive_json())["result"]["errors"]["base"]


async def test_save_reports_field_errors(hass, hass_ws_client, entry, dial):
    hass.states.async_set("cover.garage", "closed", {"supported_features": 3})
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "dial_id": dial.subentry_id,
            "apps": [
                {"type": "cover", "entity": "cover.garage", "icon": "mdi:garage", "colour": "#000000"},
                {"type": "light", "entity": "", "icon": "mdi:lamp", "colour": "#000000"},
            ],
        }
    )
    result = (await client.receive_json())["result"]
    assert result["errors"] == {"0": {"entity": "cover_no_position"}, "1": {"entity": "required"}}
    assert entry.subentries[dial.subentry_id].data["apps"] == []


async def test_create(hass, hass_ws_client, entry, esphome_dir):
    client = await _client(hass, hass_ws_client, entry)
    secrets = (esphome_dir / "secrets.yaml").read_text()
    await client.send_json_auto_id({"type": "dial_builder/create", "friendly_name": "Kitchen Dial"})
    assert (await client.receive_json())["result"] == {"errors": {"friendly_name": "already_configured"}}

    await client.send_json_auto_id({"type": "dial_builder/create", "friendly_name": "Office Dial"})
    result = (await client.receive_json())["result"]
    data = entry.subentries[result["dial_id"]].data
    assert data["name"] == "office-dial"
    assert data["encryption_key"]
    assert (esphome_dir / "secrets.yaml").read_text() == secrets


async def test_fan_without_speed_is_on_off(hass, hass_ws_client, entry, dial, esphome_dir):
    hass.states.async_set("fan.dehumidifier", "off", {"supported_features": 48})
    hass.states.async_set("fan.ceiling", "off", {"supported_features": 49})
    client = await _client(hass, hass_ws_client, entry)
    apps = [
        {"type": "fan", "entity": entity, "icon": "mdi:fan", "colour": "#000000"}
        for entity in ("fan.dehumidifier", "fan.ceiling")
    ]
    await client.send_json_auto_id({"type": "dial_builder/save", "dial_id": dial.subentry_id, "apps": apps})
    saved = (await client.receive_json())["result"]["apps"]
    assert [a["on_off"] for a in saved] == [True, False]
    await hass.async_block_till_done()
    device = (esphome_dir / "kitchen-dial.yaml").read_text()
    assert "apps/toggle.yaml" in device and "apps/level.yaml" in device


async def test_create_for_crowpanel(hass, hass_ws_client, entry, esphome_dir):
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id({"type": "dial_builder/create", "friendly_name": "Desk Dial", "board": "crowpanel"})
    dial_id = (await client.receive_json())["result"]["dial_id"]
    assert entry.subentries[dial_id].data["board"] == "crowpanel"
    await client.send_json_auto_id({"type": "dial_builder/create", "friendly_name": "Bad", "board": "nope"})
    assert (await client.receive_json())["result"]["errors"] == {"board": "unknown_board"}


async def test_duplicate(hass, hass_ws_client, entry, dial, esphome_dir):
    apps = [{"key": "lamp", "type": "light", "entity": "light.lamp", "label": "Lamp", "icon": "mdi:lamp"}]
    screen = {"brightness": 50, "idle_after": 30, "idle_brightness": 5}
    hass.config_entries.async_update_subentry(entry, dial, data={**dial.data, "apps": apps, "screen": screen})
    (esphome_dir / "dial_builder" / "kitchen-dial").mkdir(parents=True, exist_ok=True)
    (esphome_dir / "dial_builder" / "kitchen-dial" / "animation.gif").write_bytes(b"GIF89a")
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id(
        {"type": "dial_builder/create", "friendly_name": "Office Dial", "copy_from": dial.subentry_id}
    )
    result = await client.receive_json()
    copy = entry.subentries[result["result"]["dial_id"]].data
    assert (copy["name"], copy["apps"], copy["screen"]) == ("office-dial", apps, screen)
    assert "api_key" not in copy and copy["encryption_key"]
    assert copy["board"] == "m5dial"
    assert (esphome_dir / "dial_builder" / "office-dial" / "animation.gif").read_bytes() == b"GIF89a"


async def test_save_rejects_unsupported_entity(hass, hass_ws_client, entry, dial):
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "dial_id": dial.subentry_id,
            "apps": [{"entity": "vacuum.roborock", "icon": "mdi:robot-vacuum", "colour": "#000000"}],
        }
    )
    assert (await client.receive_json())["result"]["errors"] == {"0": {"entity": "unsupported_entity"}}


async def test_icons(hass, hass_ws_client, entry):
    client = await _client(hass, hass_ws_client, entry)
    await client.send_json_auto_id({"type": "dial_builder/icons"})
    icons = (await client.receive_json())["result"]["icons"]
    assert "lightbulb" in icons and "thermometer" in icons
    assert len(icons) > 7000


async def test_animation_preview(hass, hass_ws_client, hass_client, entry, dial, esphome_dir):
    await _client(hass, hass_ws_client, entry)
    client = await hass_client()
    url = f"/api/dial_builder/animation/{dial.subentry_id}"
    assert (await client.get(url)).status == 404

    gif = esphome_dir / "dial_builder" / "kitchen-dial" / "animation.gif"
    gif.parent.mkdir(parents=True)
    gif.write_bytes(b"GIF89a")
    response = await client.get(url)
    assert response.status == 200
    assert await response.read() == b"GIF89a"
    assert (await client.get("/api/dial_builder/animation/nope")).status == 404


async def test_delete_keeps_files_unless_asked(hass, hass_ws_client, entry, dial, esphome_dir):
    hass.config_entries.async_update_subentry(
        entry, dial, data={**dial.data, "apps": [{"key": "a", "type": "light", "entity": "light.a"}]}
    )
    client = await _client(hass, hass_ws_client, entry)
    assert (esphome_dir / "kitchen-dial.yaml").exists()

    await client.send_json_auto_id({"type": "dial_builder/delete", "dial_id": dial.subentry_id})
    assert (await client.receive_json())["success"]
    await hass.async_block_till_done()
    assert dial.subentry_id not in entry.subentries
    assert (esphome_dir / "kitchen-dial.yaml").exists()


async def test_delete_with_files(hass, hass_ws_client, entry, dial, esphome_dir):
    hass.config_entries.async_update_subentry(
        entry, dial, data={**dial.data, "apps": [{"key": "a", "type": "light", "entity": "light.a"}]}
    )
    client = await _client(hass, hass_ws_client, entry)
    other = esphome_dir / "dial_builder" / "office-dial"
    other.mkdir(parents=True)

    await client.send_json_auto_id({"type": "dial_builder/delete", "dial_id": dial.subentry_id, "delete_files": True})
    assert (await client.receive_json())["success"]
    await hass.async_block_till_done()
    assert not (esphome_dir / "kitchen-dial.yaml").exists()
    assert not (esphome_dir / "dial_builder" / "kitchen-dial").exists()
    assert other.exists() and (esphome_dir / "dial_builder" / "core").exists()
