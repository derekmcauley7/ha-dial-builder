"""Finding the Dial Builder entry and its Dials."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, SUBENTRY_DIAL


def hub_entry(hass: HomeAssistant) -> ConfigEntry | None:
    return next(iter(hass.config_entries.async_loaded_entries(DOMAIN)), None)


def dials(entry: ConfigEntry) -> list[ConfigSubentry]:
    return [sub for sub in entry.subentries.values() if sub.subentry_type == SUBENTRY_DIAL]


def find_dial(hub: ConfigEntry | None, dial_id: str) -> ConfigSubentry | None:
    sub = hub.subentries.get(dial_id) if hub else None
    return sub if sub and sub.subentry_type == SUBENTRY_DIAL else None
