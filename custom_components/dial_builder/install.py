"""Compile a Dial's config and install it over Wi-Fi through ESPHome Builder."""

from __future__ import annotations

import asyncio
import re
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .entries import find_dial, hub_entry

# ESPHome's own internals: if a Home Assistant release moves them, Install on Dial is hidden.
try:
    from homeassistant.components.esphome.dashboard import async_get_dashboard
    from homeassistant.components.esphome.update import KEY_UPDATE_LOCK
except ImportError:
    async_get_dashboard = None

PERCENT_RE = re.compile(r"(\d{1,3})%")
INSTALLING: HassKey[set[str]] = HassKey("dial_builder_installing")


def _dashboard(hass: HomeAssistant) -> Any:
    if async_get_dashboard is None or "esphome" not in hass.config.components:
        return None
    return async_get_dashboard(hass)


def can_install(hass: HomeAssistant) -> bool:
    return _dashboard(hass) is not None


async def async_install(hass: HomeAssistant, name: str, send: Any) -> str | None:
    """Compile and upload a Dial's firmware, reporting each step to send. Returns an error key."""
    dashboard = _dashboard(hass)
    if dashboard is None:
        return "no_dashboard"
    installing: set[str] = hass.data.setdefault(INSTALLING, set())
    if name in installing:
        return "already_installing"
    installing.add(name)
    try:
        await dashboard.async_refresh()
        if name not in (dashboard.data or {}):
            return "not_in_dashboard"
        configuration = dashboard.data[name]["configuration"]

        def line(text: str) -> None:
            send({"line": text})
            if "Uploading" in text and (found := PERCENT_RE.findall(text)):
                send({"progress": min(int(found[-1]), 100)})

        send({"stage": "compiling"})
        # Shared with ESPHome's firmware updates so only one compile runs at a time.
        async with hass.data.setdefault(KEY_UPDATE_LOCK, asyncio.Lock()):
            if not await dashboard.api.compile(configuration, line):
                return "compile_failed"
        send({"stage": "uploading", "progress": 0})
        if not await dashboard.api.upload(configuration, "OTA", line):
            return "upload_failed"
        return None
    finally:
        installing.discard(name)
        await dashboard.async_request_refresh()


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "dial_builder/install", vol.Required("dial_id"): str})
@websocket_api.async_response
async def ws_install(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    dial = find_dial(hub_entry(hass), msg["dial_id"])
    if dial is None:
        connection.send_error(msg["id"], "not_found", "Dial not found")
        return

    @callback
    def send(event: dict) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    # Closing the panel only stops the updates; the install carries on.
    connection.subscriptions[msg["id"]] = lambda: None
    connection.send_result(msg["id"])
    error = await async_install(hass, dial.data["name"], send)
    send({"stage": "failed", "error": error} if error else {"stage": "done"})
