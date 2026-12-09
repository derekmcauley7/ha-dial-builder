"""App and voice settings shared by the options flow and the panel."""

from __future__ import annotations

import hashlib
import re
import shutil
from pathlib import Path
from typing import Any

from homeassistant.components.file_upload import process_uploaded_file
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from PIL import Image

from .const import CONF_ESPHOME_DIR
from .generator import APP_TYPES, DOMAIN_TYPES, RESERVED_KEYS, SpecError, glyph

COVER_SET_POSITION = 4
FAN_SET_SPEED = 1
DEFAULT_VOICE_COLOUR = "0x4FC3F7"
BINARY_TEXT = {
    "door": ("OPEN", "CLOSED"),
    "garage_door": ("OPEN", "CLOSED"),
    "window": ("OPEN", "CLOSED"),
    "opening": ("OPEN", "CLOSED"),
    "motion": ("DETECTED", "CLEAR"),
    "occupancy": ("DETECTED", "CLEAR"),
    "presence": ("HOME", "AWAY"),
    "moisture": ("WET", "DRY"),
    "smoke": ("SMOKE", "CLEAR"),
    "gas": ("GAS", "CLEAR"),
    "carbon_monoxide": ("CO", "CLEAR"),
    "problem": ("PROBLEM", "OK"),
    "safety": ("UNSAFE", "SAFE"),
    "battery": ("LOW", "OK"),
    "connectivity": ("ONLINE", "OFFLINE"),
    "lock": ("UNLOCKED", "LOCKED"),
}


def hex_colour(value: list[int] | str) -> str:
    if isinstance(value, str):
        return "0x" + value.removeprefix("#").removeprefix("0x").upper()
    return "0x" + "".join(f"{c:02X}" for c in value)


def rgb(colour: str) -> list[int]:
    return list(bytes.fromhex(colour[2:]))


def plain_label(hass: HomeAssistant, app: dict) -> str:
    """A label saved in capitals by older versions, in normal case."""
    label = app["label"]
    if label != label.upper():
        return label
    state = hass.states.get(app["entity"])
    return state.name if state and state.name.upper() == label else label.title()


def new_key(text: str, apps: list[dict]) -> str:
    base = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")[:12] or "app"
    if not base[0].isalpha():
        base = "a" + base[:11]
    taken = {a["key"] for a in apps} | RESERVED_KEYS
    key, n = base, 2
    while key in taken:
        key, n = f"{base}_{n}", n + 1
    return key


async def library_playlists(hass: HomeAssistant) -> list[dict] | None:
    entries = hass.config_entries.async_loaded_entries("music_assistant")
    if not entries:
        return None
    response = await hass.services.async_call(
        "music_assistant",
        "get_library",
        {"config_entry_id": entries[0].entry_id, "media_type": "playlist", "limit": 500},
        blocking=True,
        return_response=True,
    )
    return [{"name": p["name"].strip() or p["uri"], "uri": p["uri"]} for p in response["items"]]


def fan_on_off(attributes: dict) -> bool:
    """True for a fan that can only be switched on and off, with no speed."""
    return not attributes.get("supported_features", 0) & FAN_SET_SPEED


async def build_app(
    hass: HomeAssistant,
    user_input: dict[str, Any],
    current: dict,
    apps: list[dict],
    playlists: list[dict],
) -> tuple[dict | None, dict[str, str]]:
    """Turn submitted settings into an app entry, or return field errors. The type follows the entity's domain."""
    entity = user_input["entity"]
    app_type = DOMAIN_TYPES.get(entity.split(".", 1)[0])
    if app_type is None:
        return None, {"entity": "unsupported_entity"}
    state = hass.states.get(entity)
    attributes = state.attributes if state else {}
    errors: dict[str, str] = {}
    try:
        await hass.async_add_executor_job(glyph, user_input["icon"])
    except SpecError:
        errors["icon"] = "unknown_icon"
    if app_type == "cover" and not attributes.get("supported_features", 0) & COVER_SET_POSITION:
        errors["entity"] = "cover_no_position"
    integration = APP_TYPES[app_type].get("integration")
    if integration and getattr(er.async_get(hass).async_get(entity), "platform", None) != integration:
        errors["entity"] = f"needs_{integration}"
    if errors:
        return None, errors

    label = user_input.get("label") or (state.name if state else entity.split(".", 1)[1])
    app = {
        "key": current.get("key") or new_key(label, apps),
        "type": app_type,
        "entity": entity,
        "label": label,
        "icon": user_input["icon"],
        "colour": hex_colour(user_input["colour"]),
    }
    if app_type == "fan":
        app["on_off"] = fan_on_off(attributes)
    if app_type == "climate":
        modes = [m for m in attributes.get("hvac_modes", []) if m != "off"]
        app["on_mode"] = "heat" if "heat" in modes or not modes else modes[0]
    if app_type == "media":
        chosen = set(user_input.get("playlists", []))
        app["playlists"] = [p for p in playlists if p["uri"] in chosen]
    if app_type == "select":
        app["options"] = [str(o) for o in attributes.get("options", [])]
    if app_type in ("number", "sensor"):
        app["unit"] = attributes.get("unit_of_measurement") or ""
    if app_type == "binary_sensor":
        app["on_text"], app["off_text"] = BINARY_TEXT.get(attributes.get("device_class"), ("ON", "OFF"))
    return app, {}


def store_gif(hass: HomeAssistant, entry_data: dict, file_id: str) -> str | None:
    """Copy an uploaded GIF to where the generator reads it and return its short hash."""
    target = Path(entry_data[CONF_ESPHOME_DIR]) / "dial_builder" / entry_data["name"] / "animation.gif"
    with process_uploaded_file(hass, file_id) as path:
        try:
            with Image.open(path) as img:
                if img.format != "GIF":
                    return None
        except OSError:
            return None
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
    return hashlib.sha256(target.read_bytes()).hexdigest()[:16]


async def build_voice(
    hass: HomeAssistant, entry_data: dict, user_input: dict[str, Any], current: dict | None
) -> tuple[dict | None, dict[str, str]]:
    """Voice settings from submitted values. No satellite turns the voice screen off."""
    if not user_input.get("satellite"):
        return None, {}
    current = current or {}
    voice = {
        "satellite": user_input["satellite"],
        "colour": hex_colour(user_input["colour"]),
        "frames": int(user_input["frames"]),
    }
    if user_input.get("reset_animation"):
        voice["gif"] = "default"
    elif file_id := user_input.get("animation"):
        if not (digest := await hass.async_add_executor_job(store_gif, hass, entry_data, file_id)):
            return None, {"animation": "invalid_gif"}
        voice["animation"] = digest
    elif "animation" in current and current.get("gif") != "default":
        voice["animation"] = current["animation"]
    return voice, {}
