from homeassistant.setup import async_setup_component

from custom_components.dial_builder.const import DOMAIN

WIFI = 'wifi_ssid: home\nwifi_password: "secret"\n'


async def _client(hass, hass_ws_client):
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    return await hass_ws_client(hass)


async def test_panel_registered(hass, hass_ws_client, no_sidebar_panel):
    await _client(hass, hass_ws_client)
    kwargs = no_sidebar_panel.call_args.kwargs
    assert kwargs["frontend_url_path"] == "dial-builder"
    assert kwargs["require_admin"] is True
    assert kwargs["module_url"].startswith("/dial_builder_static/dial-builder-panel.js?v=")


async def test_list(hass, hass_ws_client, entry):
    client = await _client(hass, hass_ws_client)
    await client.send_json_auto_id({"type": "dial_builder/list"})
    result = (await client.receive_json())["result"]
    assert result["dials"][0]["name"] == "kitchen-dial"
    assert result["meta"]["layouts"]["4"] == {
        "points": [[-82, -27], [-35, -79], [35, -79], [82, -27]],
        "size": 56,
        "label_y": 28,
    }
    assert result["meta"]["types"]["cover"]["domain"] == "cover"


async def test_save_writes_config(hass, hass_ws_client, entry, esphome_dir):
    hass.states.async_set("light.table", "on", {"friendly_name": "Table lights"})
    client = await _client(hass, hass_ws_client)
    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "entry_id": entry.entry_id,
            "apps": [{"type": "light", "entity": "light.table", "icon": "mdi:lamp", "colour": "#e8642c"}],
            "voice": None,
        }
    )
    result = (await client.receive_json())["result"]
    await hass.async_block_till_done()
    assert result["apps"][0]["key"] == "table_lights"
    assert entry.options["apps"][0]["colour"] == "0xE8642C"
    assert (esphome_dir / "kitchen-dial.yaml").exists()

    await client.send_json_auto_id(
        {"type": "dial_builder/save", "entry_id": entry.entry_id, "apps": result["apps"], "voice": None}
    )
    again = (await client.receive_json())["result"]
    assert again["apps"][0]["key"] == "table_lights"


async def test_save_reports_field_errors(hass, hass_ws_client, entry):
    hass.states.async_set("cover.garage", "closed", {"supported_features": 3})
    client = await _client(hass, hass_ws_client)
    await client.send_json_auto_id(
        {
            "type": "dial_builder/save",
            "entry_id": entry.entry_id,
            "apps": [
                {"type": "cover", "entity": "cover.garage", "icon": "mdi:garage", "colour": "#000000"},
                {"type": "light", "entity": "", "icon": "mdi:lamp", "colour": "#000000"},
            ],
        }
    )
    result = (await client.receive_json())["result"]
    assert result["errors"] == {"0": {"entity": "cover_no_position"}, "1": {"entity": "required"}}
    assert entry.options["apps"] == []


async def test_create(hass, hass_ws_client, esphome_dir):
    client = await _client(hass, hass_ws_client)
    await client.send_json_auto_id(
        {"type": "dial_builder/create", "friendly_name": "Office Dial", "esphome_dir": str(esphome_dir)}
    )
    assert (await client.receive_json())["result"] == {"errors": {"base": "missing_wifi_secrets"}}

    (esphome_dir / "secrets.yaml").write_text(WIFI)
    await client.send_json_auto_id(
        {"type": "dial_builder/create", "friendly_name": "Office Dial", "esphome_dir": str(esphome_dir)}
    )
    result = (await client.receive_json())["result"]
    entry = hass.config_entries.async_get_entry(result["entry_id"])
    assert entry.data["name"] == "office-dial"
    assert "office_dial_api_key" in (esphome_dir / "secrets.yaml").read_text()


async def test_sidebar_switch(hass, hass_ws_client, hass_storage, entry, no_sidebar_panel):
    await _client(hass, hass_ws_client)
    assert no_sidebar_panel.call_args.kwargs["sidebar_title"] == "Dial Builder"

    result = await hass.config_entries.options.async_init(entry.entry_id)
    await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "sidebar"})
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"show_in_sidebar": False})
    await hass.async_block_till_done()

    assert result["type"] == "menu"
    assert no_sidebar_panel.call_args.kwargs["sidebar_title"] is None
    assert no_sidebar_panel.call_args.kwargs["frontend_url_path"] == "dial-builder"
    assert hass_storage["dial_builder.settings"]["data"] == {"show_in_sidebar": False}
