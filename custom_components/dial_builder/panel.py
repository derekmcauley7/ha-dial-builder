"""Sidebar panel and the websocket API it talks to."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import voluptuous as vol
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers.storage import Store

from . import async_generate, spec_from_entry
from .const import CONF_APPS, CONF_VOICE, DOMAIN
from .dial import DEFAULT_VOICE_COLOUR, build_app, build_voice, library_playlists
from .generator import APP_TYPES, MAX_APPS, MAX_FRAMES, SpecError, menu_layout, parse

PANEL_PATH = "dial-builder"
STATIC_URL = "/dial_builder_static"
FRONTEND = Path(__file__).parent / "frontend"
BUNDLE = "dial-builder-panel.js"


async def async_setup_panel(hass: HomeAssistant) -> None:
    store: Store[dict] = Store(hass, 1, f"{DOMAIN}.settings")
    settings = await store.async_load() or {"show_in_sidebar": True}
    await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(FRONTEND), cache_headers=False)])
    digest = await hass.async_add_executor_job(lambda: hashlib.sha256((FRONTEND / BUNDLE).read_bytes()).hexdigest())
    hass.data[DOMAIN] = {"store": store, "settings": settings, "module_url": f"{STATIC_URL}/{BUNDLE}?v={digest[:12]}"}
    await _register_panel(hass)
    for command in (ws_list, ws_playlists, ws_save, ws_create):
        websocket_api.async_register_command(hass, command)


async def _register_panel(hass: HomeAssistant) -> None:
    data = hass.data[DOMAIN]
    show = data["settings"]["show_in_sidebar"]
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="dial-builder-panel",
        module_url=data["module_url"],
        sidebar_title="Dial Builder" if show else None,
        sidebar_icon="mdi:knob" if show else None,
        require_admin=True,
    )


def sidebar_shown(hass: HomeAssistant) -> bool:
    return hass.data[DOMAIN]["settings"]["show_in_sidebar"]


async def async_set_sidebar(hass: HomeAssistant, show: bool) -> None:
    data = hass.data[DOMAIN]
    if data["settings"]["show_in_sidebar"] == show:
        return
    data["settings"]["show_in_sidebar"] = show
    await data["store"].async_save(data["settings"])
    frontend.async_remove_panel(hass, PANEL_PATH)
    await _register_panel(hass)


def _meta(hass: HomeAssistant) -> dict[str, Any]:
    layouts = {}
    for count in range(1, MAX_APPS + 1):
        points, size, label_y = menu_layout(count)
        layouts[count] = {"points": points, "size": size, "label_y": label_y}
    return {
        "types": APP_TYPES,
        "max_apps": MAX_APPS,
        "max_frames": MAX_FRAMES,
        "layouts": layouts,
        "voice_colour": DEFAULT_VOICE_COLOUR,
        "esphome_dir": hass.config.path("esphome"),
    }


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/list"})
@callback
def ws_list(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    dials = [
        {
            "entry_id": entry.entry_id,
            "title": entry.title,
            "name": entry.data["name"],
            "apps": entry.options.get(CONF_APPS, []),
            "voice": entry.options.get(CONF_VOICE),
        }
        for entry in hass.config_entries.async_entries(DOMAIN)
    ]
    connection.send_result(msg["id"], {"dials": dials, "meta": _meta(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/playlists"})
@websocket_api.async_response
async def ws_playlists(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], {"playlists": await library_playlists(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "dial_builder/save",
        vol.Required("entry_id"): str,
        vol.Required("apps"): [dict],
        vol.Optional("voice"): vol.Any(None, dict),
    }
)
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN:
        connection.send_error(msg["id"], "not_found", "Unknown Dial")
        return

    existing = {a["key"]: a for a in entry.options.get(CONF_APPS, [])}
    playlists = []
    if any(a.get("type") == "media" for a in msg["apps"]):
        playlists = await library_playlists(hass) or []
    apps: list[dict] = []
    errors: dict[str, dict[str, str]] = {}
    for i, raw in enumerate(msg["apps"]):
        if raw.get("type") not in APP_TYPES or not raw.get("entity"):
            errors[str(i)] = {"entity": "required"}
            continue
        app, app_errors = await build_app(hass, raw["type"], raw, existing.get(raw.get("key"), {}), apps, playlists)
        if app_errors:
            errors[str(i)] = app_errors
        else:
            apps.append(app)

    voice, voice_errors = await build_voice(
        hass, dict(entry.data), msg.get("voice") or {}, entry.options.get(CONF_VOICE)
    )
    if voice_errors:
        errors["voice"] = voice_errors
    if errors:
        connection.send_result(msg["id"], {"errors": errors})
        return

    options = {CONF_APPS: apps, CONF_VOICE: voice}
    try:
        await hass.async_add_executor_job(parse, {**spec_from_entry(hass, entry), **options})
    except SpecError as err:
        connection.send_result(msg["id"], {"errors": {"base": str(err)}})
        return
    if not hass.config_entries.async_update_entry(entry, options=options):
        await async_generate(hass, entry, always_notify=True)
    connection.send_result(msg["id"], {"apps": apps, "voice": voice})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "dial_builder/create",
        vol.Required("friendly_name"): str,
        vol.Optional("esphome_dir"): str,
        vol.Optional("secrets", default={}): dict,
    }
)
@websocket_api.async_response
async def ws_create(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    secrets = {"wifi_ssid": "wifi_ssid", "wifi_password": "wifi_password", **msg["secrets"]}
    result = await hass.config_entries.flow.async_init(
        DOMAIN,
        context={"source": SOURCE_USER},
        data={
            "friendly_name": msg["friendly_name"],
            "esphome_dir": msg.get("esphome_dir") or hass.config.path("esphome"),
            "secrets": secrets,
        },
    )
    if result["type"] is FlowResultType.CREATE_ENTRY:
        connection.send_result(msg["id"], {"entry_id": result["result"].entry_id})
    elif result["type"] is FlowResultType.ABORT:
        connection.send_result(msg["id"], {"errors": {"base": result["reason"]}})
    else:
        hass.config_entries.flow.async_abort(result["flow_id"])
        connection.send_result(msg["id"], {"errors": result["errors"]})
