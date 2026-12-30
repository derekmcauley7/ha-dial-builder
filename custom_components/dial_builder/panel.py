"""Sidebar panel and the websocket API it talks to."""

from __future__ import annotations

import hashlib
import shutil
from dataclasses import asdict, dataclass
from pathlib import Path
from types import MappingProxyType
from typing import Any

import voluptuous as vol
from aiohttp import web
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import KEY_HASS, HomeAssistantView, StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .config_flow import async_create_dial_data
from .const import (
    CONF_APPS,
    CONF_BOARD,
    CONF_ESPHOME_DIR,
    CONF_SCREEN,
    CONF_SHOW_IN_SIDEBAR,
    CONF_VOICE,
    SUBENTRY_DIAL,
    names_in_capitals,
)
from .dial import DEFAULT_VOICE_COLOUR, build_app, build_voice, library_playlists
from .entries import dials, find_dial, hub_entry
from .generation import async_generate_dial, dismiss, spec_for
from .generator import (
    ANIMATION,
    APP_TYPES,
    BOARDS,
    DEFAULT_BOARD,
    DOMAIN_TYPES,
    MAX_APPS,
    MAX_FRAMES,
    SpecError,
    dial_dir,
    menu_layout,
    parse,
)
from .generator.generate import MARKER
from .generator.spec import Screen, icon_names
from .install import can_install, ws_install

PANEL_PATH = "dial-builder"
STATIC_URL = "/dial_builder_static"
FRONTEND = Path(__file__).parent / "frontend"
BUNDLE = "dial-builder-panel.js"


@dataclass
class PanelState:
    module_url: str
    in_sidebar: bool | None = None


PANEL: HassKey[PanelState] = HassKey("dial_builder_panel")


async def async_setup_panel(hass: HomeAssistant, entry: ConfigEntry) -> None:
    if PANEL not in hass.data:
        await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(FRONTEND), cache_headers=False)])
        digest = await hass.async_add_executor_job(lambda: hashlib.sha256((FRONTEND / BUNDLE).read_bytes()).hexdigest())
        hass.data[PANEL] = PanelState(module_url=f"{STATIC_URL}/{BUNDLE}?v={digest[:12]}")
        for command in (ws_list, ws_playlists, ws_icons, ws_save, ws_create, ws_delete, ws_install):
            websocket_api.async_register_command(hass, command)
        hass.http.register_view(AnimationView)
    await _register(hass, entry.options.get(CONF_SHOW_IN_SIDEBAR, True))


async def _register(hass: HomeAssistant, show: bool) -> None:
    hass.data[PANEL].in_sidebar = show
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="dial-builder-panel",
        module_url=hass.data[PANEL].module_url,
        sidebar_title="Dial Builder" if show else None,
        sidebar_icon="mdi:knob" if show else None,
        require_admin=True,
    )


async def async_update_panel(hass: HomeAssistant, entry: ConfigEntry) -> None:
    show = entry.options.get(CONF_SHOW_IN_SIDEBAR, True)
    if hass.data[PANEL].in_sidebar != show:
        async_remove_panel(hass)
        await _register(hass, show)


@callback
def async_remove_panel(hass: HomeAssistant) -> None:
    frontend.async_remove_panel(hass, PANEL_PATH, warn_if_unknown=False)
    if state := hass.data.get(PANEL):
        state.in_sidebar = None


def _animation(hub: ConfigEntry, dial: ConfigSubentry) -> Path:
    return dial_dir(hub.data[CONF_ESPHOME_DIR], dial.data["name"]) / ANIMATION


class AnimationView(HomeAssistantView):
    """The GIF a Dial's voice screen uses, so the panel can preview it."""

    url = "/api/dial_builder/animation/{dial_id}"
    name = "api:dial_builder:animation"

    async def get(self, request: web.Request, dial_id: str) -> web.StreamResponse:
        if not request["hass_user"].is_admin:
            raise web.HTTPForbidden
        hass = request.app[KEY_HASS]
        hub = hub_entry(hass)
        dial = find_dial(hub, dial_id)
        if dial is None or not await hass.async_add_executor_job(_animation(hub, dial).is_file):
            raise web.HTTPNotFound
        return web.FileResponse(_animation(hub, dial), headers={"Cache-Control": "no-cache"})


def _meta(hass: HomeAssistant, hub: ConfigEntry | None) -> dict[str, Any]:
    layouts = {}
    for count in range(1, MAX_APPS + 1):
        points, size, label_y = menu_layout(count)
        layouts[count] = {"points": points, "size": size, "label_y": label_y}
    return {
        "types": APP_TYPES,
        "domain_types": DOMAIN_TYPES,
        "max_apps": MAX_APPS,
        "max_frames": MAX_FRAMES,
        "layouts": layouts,
        "boards": BOARDS,
        "voice_colour": DEFAULT_VOICE_COLOUR,
        "names_in_capitals": names_in_capitals(hub.options) if hub else True,
        "can_install": can_install(hass),
    }


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/list"})
@callback
def ws_list(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    hub = hub_entry(hass)
    result = [
        {
            "dial_id": sub.subentry_id,
            "title": sub.title,
            "name": sub.data["name"],
            "apps": sub.data.get(CONF_APPS, []),
            "board": sub.data.get(CONF_BOARD) or DEFAULT_BOARD,
            "voice": sub.data.get(CONF_VOICE),
            "screen": {**asdict(Screen()), **(sub.data.get(CONF_SCREEN) or {})},
        }
        for sub in (dials(hub) if hub else [])
    ]
    connection.send_result(msg["id"], {"dials": result, "meta": _meta(hass, hub)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/playlists"})
@websocket_api.async_response
async def ws_playlists(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], {"playlists": await library_playlists(hass)})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/icons"})
@websocket_api.async_response
async def ws_icons(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], {"icons": await hass.async_add_executor_job(icon_names)})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "dial_builder/save",
        vol.Required("dial_id"): str,
        vol.Required("apps"): [dict],
        vol.Optional("voice"): vol.Any(None, dict),
        vol.Optional("screen"): {
            vol.Required("brightness"): int,
            vol.Required("idle_after"): int,
            vol.Required("idle_brightness"): int,
            vol.Optional("now_playing_after", default=10): int,
        },
    }
)
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    hub = hub_entry(hass)
    dial = find_dial(hub, msg["dial_id"])
    if hub is None or dial is None:
        connection.send_error(msg["id"], "not_found", "Unknown Dial")
        return

    existing = {a["key"]: a for a in dial.data.get(CONF_APPS, [])}
    playlists = []
    if any(DOMAIN_TYPES.get(a.get("entity", "").split(".", 1)[0]) == "media" for a in msg["apps"]):
        playlists = await library_playlists(hass) or []
    apps: list[dict] = []
    errors: dict[str, Any] = {}
    for i, raw in enumerate(msg["apps"]):
        if not raw.get("entity"):
            errors[str(i)] = {"entity": "required"}
            continue
        app, app_errors = await build_app(hass, raw, existing.get(raw.get("key"), {}), apps, playlists)
        if app_errors:
            errors[str(i)] = app_errors
        else:
            apps.append(app)

    paths = {CONF_ESPHOME_DIR: hub.data[CONF_ESPHOME_DIR], "name": dial.data["name"]}
    voice, voice_errors = await build_voice(hass, paths, msg.get("voice") or {}, dial.data.get(CONF_VOICE))
    if voice_errors:
        errors["voice"] = voice_errors
    if errors:
        connection.send_result(msg["id"], {"errors": errors})
        return

    changes = {CONF_APPS: apps, CONF_VOICE: voice, CONF_SCREEN: msg.get("screen", dial.data.get(CONF_SCREEN))}
    try:
        await hass.async_add_executor_job(parse, spec_for(hass, hub, dial, **changes))
    except SpecError as err:
        connection.send_result(msg["id"], {"errors": {"base": str(err)}})
        return
    if not hass.config_entries.async_update_subentry(hub, dial, data={**dial.data, **changes}):
        await async_generate_dial(hass, hub, dial, always_notify=True)
    connection.send_result(msg["id"], changes)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "dial_builder/create",
        vol.Required("friendly_name"): str,
        vol.Optional("api_key"): str,
        vol.Optional("copy_from"): str,
        vol.Optional(CONF_BOARD): str,
    }
)
@websocket_api.async_response
async def ws_create(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    hub = hub_entry(hass)
    if hub is None:
        connection.send_error(msg["id"], "not_found", "Dial Builder is not set up")
        return
    source = find_dial(hub, msg["copy_from"]) if "copy_from" in msg else None
    if "copy_from" in msg and source is None:
        connection.send_error(msg["id"], "not_found", "Unknown Dial")
        return
    board = (source.data.get(CONF_BOARD) if source else msg.get(CONF_BOARD)) or DEFAULT_BOARD
    data, errors = await async_create_dial_data(hass, hub, msg["friendly_name"], msg.get("api_key"), board)
    if errors:
        connection.send_result(msg["id"], {"errors": errors})
        return
    if source:
        data.update({key: source.data.get(key) for key in (CONF_APPS, CONF_VOICE, CONF_SCREEN)})
        await hass.async_add_executor_job(
            _copy_animation, Path(hub.data[CONF_ESPHOME_DIR]), source.data["name"], data["name"]
        )
    dial = ConfigSubentry(
        data=MappingProxyType(data), subentry_type=SUBENTRY_DIAL, title=data["friendly_name"], unique_id=data["name"]
    )
    hass.config_entries.async_add_subentry(hub, dial)
    connection.send_result(msg["id"], {"dial_id": dial.subentry_id})


def _copy_animation(esphome_dir: Path, source: str, target: str) -> None:
    gif = dial_dir(esphome_dir, source) / ANIMATION
    if gif.is_file():
        dial_dir(esphome_dir, target).mkdir(parents=True, exist_ok=True)
        shutil.copyfile(gif, dial_dir(esphome_dir, target) / ANIMATION)


def _delete_files(esphome_dir: Path, name: str) -> None:
    device = esphome_dir / f"{name}.yaml"
    if device.is_file() and device.read_text().startswith(MARKER):
        device.unlink()
    shutil.rmtree(dial_dir(esphome_dir, name), ignore_errors=True)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "dial_builder/delete",
        vol.Required("dial_id"): str,
        vol.Optional("delete_files", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_delete(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    hub = hub_entry(hass)
    dial = find_dial(hub, msg["dial_id"])
    if hub is None or dial is None:
        connection.send_error(msg["id"], "not_found", "Unknown Dial")
        return
    if msg["delete_files"]:
        await hass.async_add_executor_job(_delete_files, Path(hub.data[CONF_ESPHOME_DIR]), dial.data["name"])
    hass.config_entries.async_remove_subentry(hub, dial.subentry_id)
    dismiss(hass, dial)
    connection.send_result(msg["id"])
