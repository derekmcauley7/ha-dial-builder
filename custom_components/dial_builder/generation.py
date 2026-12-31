"""Turning a Dial's settings into ESPHome files, and the notifications that go with it."""

from __future__ import annotations

import logging
from contextlib import suppress

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.network import NoURLAvailableError, get_url

from .const import (
    CONF_APPS,
    CONF_BOARD,
    CONF_ENCRYPTION_KEY,
    CONF_ESPHOME_DIR,
    CONF_HA_URL,
    CONF_NAMES_IN_CAPITALS,
    CONF_SCREEN,
    CONF_SECRETS,
    CONF_VOICE,
    CONF_WIFI,
    DOMAIN,
    GENERATE_LOCK,
    names_in_capitals,
)
from .dial import fan_on_off
from .entries import dials
from .generator import SpecError, generate
from .install import can_install

_LOGGER = logging.getLogger(__name__)

ACTIONS_HINT = (
    "First install? Open the device under **Settings → Devices & services → ESPHome → Configure** "
    "and tick **Allow the device to perform Home Assistant actions**, or taps and turns will do nothing."
)


def local_url(hass: HomeAssistant) -> str | None:
    """Home Assistant's LAN address by IP, which the Dial can reach without mDNS."""
    if api := hass.config.api:
        return f"{'https' if api.use_ssl else 'http'}://{api.local_ip}:{api.port}"
    try:
        return get_url(hass, allow_external=False, allow_cloud=False)
    except NoURLAvailableError:
        return None


def _with_fan_kind(hass: HomeAssistant, app: dict) -> dict:
    """Fill in whether a fan saved by an older version has a speed, once its state is known."""
    if app.get("type") != "fan" or "on_off" in app or not (state := hass.states.get(app["entity"])):
        return app
    return {**app, "on_off": fan_on_off(state.attributes)}


def spec_for(hass: HomeAssistant, entry: ConfigEntry, dial: ConfigSubentry, **changes) -> dict:
    data = {**dial.data, **changes}
    return {
        "name": data["name"],
        "friendly_name": data["friendly_name"],
        CONF_ESPHOME_DIR: entry.data[CONF_ESPHOME_DIR],
        CONF_SECRETS: {**entry.data[CONF_SECRETS], **({"api_key": data["api_key"]} if data.get("api_key") else {})},
        CONF_WIFI: entry.data.get(CONF_WIFI),
        CONF_ENCRYPTION_KEY: data.get(CONF_ENCRYPTION_KEY),
        CONF_APPS: [_with_fan_kind(hass, app) for app in data.get(CONF_APPS, [])],
        CONF_BOARD: data.get(CONF_BOARD),
        CONF_VOICE: data.get(CONF_VOICE),
        CONF_SCREEN: data.get(CONF_SCREEN),
        CONF_NAMES_IN_CAPITALS: names_in_capitals(entry.options),
        CONF_HA_URL: local_url(hass),
    }


def _notification_id(dial: ConfigSubentry) -> str:
    return f"{DOMAIN}_{dial.subentry_id}"


def _notify(hass: HomeAssistant, dial: ConfigSubentry, message: str) -> None:
    persistent_notification.async_create(
        hass, message, title=f"Dial Builder: {dial.title}", notification_id=_notification_id(dial)
    )


def dismiss(hass: HomeAssistant, dial: ConfigSubentry) -> None:
    persistent_notification.async_dismiss(hass, _notification_id(dial))


def _install_hint(hass: HomeAssistant) -> str:
    where = (
        "Choose **Install on Dial** in Dial Builder"
        if can_install(hass)
        else "Install it from ESPHome Builder with **Install → Wirelessly**"
    )
    return f"{where}.\n\n{ACTIONS_HINT}"


async def async_generate_dial(
    hass: HomeAssistant, entry: ConfigEntry, dial: ConfigSubentry, always_notify: bool = False
) -> None:
    async with hass.data[GENERATE_LOCK]:
        dial = entry.subentries.get(dial.subentry_id, dial)
        spec = spec_for(hass, entry, dial)
        if not spec[CONF_APPS]:
            _notify(hass, dial, "Add at least one entity: open **Dial Builder** in the sidebar.")
            return
        try:
            result = await hass.async_add_executor_job(generate, spec)
        except (SpecError, OSError) as err:
            _notify(hass, dial, f"Could not write the config: {err}")
            raise HomeAssistantError(str(err)) from err
    _LOGGER.debug("Generated %s: %d file(s) changed", dial.title, len(result.changed))
    if result.changed or always_notify:
        _notify(hass, dial, f"Config updated. {_install_hint(hass)}")


async def async_generate_all(hass: HomeAssistant, entry: ConfigEntry, always_notify: bool = False) -> None:
    for dial in dials(entry):
        with suppress(HomeAssistantError):
            await async_generate_dial(hass, entry, dial, always_notify)
