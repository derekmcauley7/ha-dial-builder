from __future__ import annotations

import asyncio

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, GENERATE_LOCK, SERVICE_GENERATE
from .generation import async_generate_all
from .panel import async_remove_panel, async_setup_panel, async_update_panel

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    hass.data[GENERATE_LOCK] = asyncio.Lock()

    async def handle_generate(_: ServiceCall) -> None:
        for entry in hass.config_entries.async_loaded_entries(DOMAIN):
            await async_generate_all(hass, entry, always_notify=True)

    hass.services.async_register(DOMAIN, SERVICE_GENERATE, handle_generate)
    return True


async def _async_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await async_update_panel(hass, entry)
    await async_generate_all(hass, entry)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    await async_setup_panel(hass, entry)
    entry.async_on_unload(entry.add_update_listener(_async_updated))
    await async_generate_all(hass, entry)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    async_remove_panel(hass)
    return True
