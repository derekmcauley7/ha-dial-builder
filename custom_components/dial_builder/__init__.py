from __future__ import annotations

import logging
from contextlib import suppress

import voluptuous as vol
from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.network import NoURLAvailableError, get_url
from homeassistant.helpers.typing import ConfigType

from .const import ATTR_CONFIG_ENTRY_ID, CONF_APPS, CONF_HA_URL, DOMAIN, SERVICE_GENERATE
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


def spec_from_entry(hass: HomeAssistant, entry: ConfigEntry) -> dict:
    return {**entry.data, **entry.options, CONF_HA_URL: local_url(hass)}


def _notify(hass: HomeAssistant, entry: ConfigEntry, message: str) -> None:
    persistent_notification.async_create(
        hass, message, title=f"Dial Builder: {entry.title}", notification_id=f"{DOMAIN}_{entry.entry_id}"
    )


async def async_generate(hass: HomeAssistant, entry: ConfigEntry, always_notify: bool = False) -> None:
    spec = spec_from_entry(hass, entry)
    if not spec.get(CONF_APPS):
        _notify(hass, entry, "Add at least one entity: open **Dial Builder → Configure**.")
        return
    try:
        result = await hass.async_add_executor_job(generate, spec)
    except (SpecError, OSError) as err:
        _notify(hass, entry, f"Could not write the config: {err}")
        raise HomeAssistantError(str(err)) from err
    _LOGGER.debug("Generated %s: %d file(s) changed", entry.title, len(result.changed))
    if result.changed or always_notify:
        _notify(hass, entry, f"Config updated. {INSTALL_HINT}")


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    async def handle_generate(call: ServiceCall) -> None:
        entry = hass.config_entries.async_get_entry(call.data[ATTR_CONFIG_ENTRY_ID])
        if entry is None or entry.domain != DOMAIN:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="unknown_entry")
        await async_generate(hass, entry, always_notify=True)

    hass.services.async_register(
        DOMAIN,
        SERVICE_GENERATE,
        handle_generate,
        schema=vol.Schema({vol.Required(ATTR_CONFIG_ENTRY_ID): cv.string}),
    )
    from .panel import async_setup_panel

    await async_setup_panel(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    entry.async_on_unload(entry.add_update_listener(async_generate))
    with suppress(HomeAssistantError):
        await async_generate(hass, entry)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True
