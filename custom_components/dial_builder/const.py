from __future__ import annotations

import asyncio
from collections.abc import Mapping
from typing import Any

from homeassistant.util.hass_dict import HassKey

DOMAIN = "dial_builder"
SUBENTRY_DIAL = "dial"

CONF_APPS = "apps"
CONF_NAMES_IN_CAPITALS = "names_in_capitals"
CONF_VOICE = "voice"
CONF_SCREEN = "screen"
CONF_BOARD = "board"
CONF_SECRETS = "secrets"
CONF_WIFI = "wifi"
CONF_ENCRYPTION_KEY = "encryption_key"
CONF_ESPHOME_DIR = "esphome_dir"
CONF_HA_URL = "ha_url"
CONF_SHOW_IN_SIDEBAR = "show_in_sidebar"

SERVICE_GENERATE = "generate"


def names_in_capitals(options: Mapping[str, Any]) -> bool:
    return options.get(CONF_NAMES_IN_CAPITALS, options.get("uppercase", True))


GENERATE_LOCK: HassKey[asyncio.Lock] = HassKey(f"{DOMAIN}_generate_lock")
