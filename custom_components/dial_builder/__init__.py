from __future__ import annotations

import asyncio
import logging
from contextlib import suppress
from types import MappingProxyType

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.network import NoURLAvailableError, get_url
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from .const import (
    CONF_APPS,
    CONF_ESPHOME_DIR,
    CONF_HA_URL,
    CONF_NAMES_IN_CAPITALS,
    CONF_SCREEN,
    CONF_SECRETS,
    CONF_SHOW_IN_SIDEBAR,
    CONF_VOICE,
    DOMAIN,
    SERVICE_GENERATE,
    SUBENTRY_DIAL,
    names_in_capitals,
)
from .dial import fan_on_off
from .generator import SpecError, generate

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

INSTALL_HINT = (
    "Install it from ESPHome Builder with **Install → Wirelessly**.\n\n"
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


def dials(entry: ConfigEntry) -> list[ConfigSubentry]:
    return [sub for sub in entry.subentries.values() if sub.subentry_type == SUBENTRY_DIAL]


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
        CONF_SECRETS: {**entry.data[CONF_SECRETS], "api_key": data["api_key"]},
        CONF_APPS: [_with_fan_kind(hass, app) for app in data.get(CONF_APPS, [])],
        CONF_VOICE: data.get(CONF_VOICE),
        CONF_SCREEN: data.get(CONF_SCREEN),
        CONF_NAMES_IN_CAPITALS: names_in_capitals(entry.options),
        CONF_HA_URL: local_url(hass),
    }


def _notify(hass: HomeAssistant, dial: ConfigSubentry, message: str) -> None:
    persistent_notification.async_create(
        hass, message, title=f"Dial Builder: {dial.title}", notification_id=f"{DOMAIN}_{dial.subentry_id}"
    )


async def async_generate_dial(
    hass: HomeAssistant, entry: ConfigEntry, dial: ConfigSubentry, always_notify: bool = False
) -> None:
    async with hass.data.setdefault(f"{DOMAIN}_lock", asyncio.Lock()):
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
        _notify(hass, dial, f"Config updated. {INSTALL_HINT}")


async def async_generate_all(hass: HomeAssistant, entry: ConfigEntry, always_notify: bool = False) -> None:
    for dial in dials(entry):
        with suppress(HomeAssistantError):
            await async_generate_dial(hass, entry, dial, always_notify)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    async def handle_generate(call: ServiceCall) -> None:
        for entry in hass.config_entries.async_loaded_entries(DOMAIN):
            await async_generate_all(hass, entry, always_notify=True)

    hass.services.async_register(DOMAIN, SERVICE_GENERATE, handle_generate)
    return True


async def _async_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    from .panel import async_update_panel

    await async_update_panel(hass, entry)
    await async_generate_all(hass, entry)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    from .panel import async_setup_panel

    await async_setup_panel(hass, entry)
    entry.async_on_unload(entry.add_update_listener(_async_updated))
    await async_generate_all(hass, entry)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    from .panel import async_remove_panel

    async_remove_panel(hass)
    return True


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Version 1 had one entry per Dial. Version 2 has one Dial Builder entry with a sub-entry per Dial."""
    if entry.version > 1:
        return True
    async with hass.data.setdefault(f"{DOMAIN}_migrate_lock", asyncio.Lock()):
        return await _async_migrate_v1(hass, entry)


async def _async_migrate_v1(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    old, options = dict(entry.data), dict(entry.options)
    secrets = old.get(CONF_SECRETS, {})
    dial = ConfigSubentry(
        data=MappingProxyType(
            {
                "name": old["name"],
                "friendly_name": old["friendly_name"],
                "api_key": secrets.get("api_key") or f"{old['name'].replace('-', '_')}_api_key",
                CONF_APPS: options.get(CONF_APPS, []),
                CONF_VOICE: options.get(CONF_VOICE),
            }
        ),
        subentry_type=SUBENTRY_DIAL,
        title=entry.title,
        unique_id=old["name"],
    )
    hub = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.version > 1 and e is not entry), None)
    if hub:
        hass.config_entries.async_add_subentry(hub, dial)
        hass.async_create_task(hass.config_entries.async_remove(entry.entry_id))
        return False

    settings = await Store(hass, 1, f"{DOMAIN}.settings").async_load() or {}
    hass.config_entries.async_update_entry(
        entry,
        title="Dial Builder",
        unique_id=None,
        version=2,
        data={
            CONF_ESPHOME_DIR: old[CONF_ESPHOME_DIR],
            CONF_SECRETS: {
                "wifi_ssid": secrets.get("wifi_ssid", "wifi_ssid"),
                "wifi_password": secrets.get("wifi_password", "wifi_password"),
            },
        },
        options={CONF_SHOW_IN_SIDEBAR: settings.get(CONF_SHOW_IN_SIDEBAR, True)},
    )
    hass.config_entries.async_add_subentry(entry, dial)
    return True
