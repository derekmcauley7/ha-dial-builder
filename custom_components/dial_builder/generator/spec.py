from __future__ import annotations

import base64
import binascii
import json
import re
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path
from typing import Any

ANIMATION = "animation.gif"


def dial_dir(esphome_dir: str | Path, name: str) -> Path:
    """Where a Dial's own files live: its includes, frames, uploaded GIF and custom.yaml."""
    return Path(esphome_dir) / "dial_builder" / name


class SpecError(ValueError):
    pass


APP_TYPES: dict[str, dict] = {
    "climate": {"domains": ["climate"], "template": "climate", "icon": "mdi:thermometer", "colour": "0x3B8EDB"},
    "light": {"domains": ["light"], "template": "light", "icon": "mdi:lightbulb", "colour": "0xE8A41C"},
    "media": {
        "domains": ["media_player"],
        "integration": "music_assistant",
        "template": "media",
        "icon": "mdi:playlist-music",
        "colour": "0x3FA34D",
    },
    "cover": {"domains": ["cover"], "template": "cover", "icon": "mdi:blinds", "colour": "0x4FC3F7"},
    "toggle": {
        "domains": ["switch", "input_boolean", "siren"],
        "template": "toggle",
        "icon": "mdi:toggle-switch",
        "colour": "0x7E57C2",
    },
    "fan": {"domains": ["fan"], "template": "level", "icon": "mdi:fan", "colour": "0x26A69A"},
    "valve": {"domains": ["valve"], "template": "level", "icon": "mdi:valve", "colour": "0x29B6F6"},
    "number": {"domains": ["number", "input_number"], "template": "value", "icon": "mdi:numeric", "colour": "0x8D6E63"},
    "humidifier": {"domains": ["humidifier"], "template": "target", "icon": "mdi:air-humidifier", "colour": "0x4DB6AC"},
    "water_heater": {
        "domains": ["water_heater"],
        "template": "target",
        "icon": "mdi:water-boiler",
        "colour": "0xEF5350",
    },
    "action": {
        "domains": ["button", "input_button", "script", "scene"],
        "template": "action",
        "icon": "mdi:gesture-tap-button",
        "colour": "0xF06292",
    },
    "select": {
        "domains": ["select", "input_select"],
        "template": "picker",
        "icon": "mdi:format-list-bulleted",
        "colour": "0x9575CD",
    },
    "sensor": {"domains": ["sensor"], "template": "readout", "icon": "mdi:gauge", "colour": "0x78909C"},
    "binary_sensor": {
        "domains": ["binary_sensor"],
        "template": "readout",
        "icon": "mdi:radiobox-marked",
        "colour": "0x90A4AE",
    },
    "lock": {"domains": ["lock"], "template": "lock", "icon": "mdi:lock", "colour": "0xFFB300", "holds": True},
}
DOMAIN_TYPES = {domain: t for t, meta in APP_TYPES.items() for domain in meta["domains"]}
BOARDS = {"m5dial": "M5Stack Dial v1.1", "crowpanel": 'Elecrow CrowPanel 1.28"'}
DEFAULT_BOARD = "m5dial"
RUN_ACTIONS = {
    "button": "button.press",
    "input_button": "input_button.press",
    "script": "script.turn_on",
    "scene": "scene.turn_on",
}
TARGETS = {
    "humidifier": {
        "value_attr": "humidity",
        "current_attr": "current_humidity",
        "min_attr": "min_humidity",
        "max_attr": "max_humidity",
        "step": "1.0",
        "set_action": "humidifier.set_humidity",
        "set_field": "humidity",
        "tap_action": "humidifier.toggle",
        "unit": "%",
    },
    "water_heater": {
        "value_attr": "temperature",
        "current_attr": "current_temperature",
        "min_attr": "min_temp",
        "max_attr": "max_temp",
        "step": "0.5",
        "set_action": "water_heater.set_temperature",
        "set_field": "temperature",
        "tap_action": "",
        "unit": "°",
    },
}
LEVELS = {
    "fan": {
        "attr": "percentage",
        "set_action": "fan.set_percentage",
        "set_field": "percentage",
        "toggle_action": "fan.toggle",
        "off_text": "OFF",
    },
    "valve": {
        "attr": "current_position",
        "set_action": "valve.set_valve_position",
        "set_field": "position",
        "toggle_action": "valve.toggle",
        "off_text": "SHUT",
    },
}
MAX_APPS = 6
MAX_FRAMES = 32
RESERVED_KEYS = {
    "app",
    "menu",
    "voice",
    "nav",
    "swipe",
    "touch",
    "front",
    "encoder",
    "go",
    "open",
    "dial",
    "show",
    "idle",
    "entering",
    "power",
    "backlight",
    "round",
    "internal",
    "spi",
    "ui",
    "mdi",
}
NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,30}$")
KEY_RE = re.compile(r"^[a-z][a-z0-9_]{0,15}$")
COLOUR_RE = re.compile(r"^(?:#|0x)([0-9a-fA-F]{6})$")
SECRET_RE = re.compile(r"^[A-Za-z0-9_]+$")


@cache
def _mdi() -> dict[str, str]:
    return json.loads((Path(__file__).parent / "mdi.json").read_text())


def icon_names() -> list[str]:
    return list(_mdi())


def glyph(icon: str) -> str:
    name = icon.removeprefix("mdi:")
    try:
        return chr(int(_mdi()[name], 16))
    except KeyError:
        raise SpecError(f"Unknown icon '{icon}'") from None


def _colour(value: str, where: str) -> str:
    m = COLOUR_RE.match(str(value))
    if not m:
        raise SpecError(f"{where}: colour must look like #RRGGBB or 0xRRGGBB, got '{value}'")
    return "0x" + m.group(1).upper()


@dataclass
class Playlist:
    name: str
    uri: str


@dataclass
class App:
    key: str
    type: str
    entity: str
    label: str
    colour: str
    icon: str
    on_mode: str = "heat"
    playlists: list[Playlist] = field(default_factory=list)
    options: list[str] = field(default_factory=list)
    unit: str = ""
    on_text: str = "ON"
    off_text: str = "OFF"
    on_off: bool = False

    @property
    def glyph(self) -> str:
        return glyph(self.icon)

    @property
    def domain(self) -> str:
        return self.entity.split(".", 1)[0]

    @property
    def template(self) -> str:
        return "toggle" if self.on_off else APP_TYPES[self.type]["template"]

    @property
    def holds(self) -> bool:
        return APP_TYPES[self.type].get("holds", False)

    @property
    def template_vars(self) -> dict:
        """Extra include vars for this app's firmware template."""
        if self.on_off:
            return {}
        match self.type:
            case "climate":
                return {"on_mode": self.on_mode}
            case "media":
                return {"playlists": [{"name": p.name, "uri": p.uri} for p in self.playlists]}
            case "fan" | "valve":
                return LEVELS[self.type]
            case "number":
                return {"set_action": f"{self.domain}.set_value", "unit": self.unit}
            case "humidifier" | "water_heater":
                return TARGETS[self.type]
            case "action":
                return {"run_action": RUN_ACTIONS[self.domain]}
            case "select":
                return {"select_action": f"{self.domain}.select_option", "options": self.options}
            case "sensor" | "binary_sensor":
                return {"unit": self.unit, "on_text": self.on_text, "off_text": self.off_text}
        return {}


@dataclass
class Voice:
    satellite: str
    colour: str = "0x4FC3F7"
    frames: int = 24
    size: int = 160
    gif: str | None = None


@dataclass
class Screen:
    brightness: int = 100
    idle_after: int = 0
    idle_brightness: int = 0
    now_playing_after: int = 10


def _screen(raw: dict) -> Screen:
    screen = Screen(
        brightness=int(raw.get("brightness", 100)),
        idle_after=int(raw.get("idle_after", 0)),
        idle_brightness=int(raw.get("idle_brightness", 0)),
        now_playing_after=int(raw.get("now_playing_after", 10)),
    )
    if not 10 <= screen.brightness <= 100:
        raise SpecError("screen: brightness must be between 10 and 100")
    if not 0 <= screen.idle_after <= 3600:
        raise SpecError("screen: idle_after must be between 0 and 3600 seconds")
    if not 0 <= screen.idle_brightness <= screen.brightness:
        raise SpecError("screen: idle_brightness must be between 0 and brightness")
    if not 0 <= screen.now_playing_after <= 3600:
        raise SpecError("screen: now_playing_after must be between 0 and 3600 seconds")
    return screen


@dataclass
class Spec:
    name: str
    friendly_name: str
    esphome_dir: Path
    apps: list[App]
    board: str = DEFAULT_BOARD
    voice: Voice | None = None
    screen: Screen = field(default_factory=Screen)
    ha_url: str | None = None
    art_size: int = 160
    wifi_ssid_secret: str = "wifi_ssid"
    wifi_password_secret: str = "wifi_password"
    api_key_secret: str = "api_key"
    wifi: dict[str, str] | None = None
    encryption_key: str | None = None

    @property
    def media(self) -> App | None:
        return next((a for a in self.apps if a.type == "media"), None)


def _app(raw: dict, i: int, capitals: bool) -> App:
    where = f"apps[{i}]"
    t = raw.get("type")
    if t not in APP_TYPES:
        raise SpecError(f"{where}: type must be one of {', '.join(APP_TYPES)}")
    meta = APP_TYPES[t]
    key = raw.get("key", "")
    if not KEY_RE.match(key) or key in RESERVED_KEYS:
        raise SpecError(f"{where}: key '{key}' must be lowercase letters, digits or _ (max 16) and not reserved")
    entity = raw.get("entity", "")
    if "." not in entity or entity.split(".", 1)[0] not in meta["domains"]:
        raise SpecError(f"{where}: entity must be a {' or '.join(meta['domains'])} entity, got '{entity}'")
    label = str(raw.get("label") or key.replace("_", " "))
    app = App(
        key=key,
        type=t,
        entity=entity,
        label=label.upper() if capitals else label,
        colour=_colour(raw.get("colour", meta["colour"]), where),
        icon=raw.get("icon", meta["icon"]),
        on_mode=raw.get("on_mode", "heat"),
        playlists=[Playlist(str(p["name"]), str(p["uri"])) for p in raw.get("playlists", [])],
        options=[str(o) for o in raw.get("options", [])],
        unit=str(raw.get("unit", "")),
        on_text=str(raw.get("on_text", "ON")),
        off_text=str(raw.get("off_text", "OFF")),
        on_off=bool(raw.get("on_off", False)),
    )
    glyph(app.icon)
    return app


def _wifi(raw: Any) -> dict[str, str] | None:
    if not raw:
        return None
    if not isinstance(raw, dict) or not all(isinstance(raw.get(k), str) and raw[k] for k in ("ssid", "password")):
        raise SpecError("wifi needs an ssid and a password")
    return {"ssid": raw["ssid"], "password": raw["password"]}


def _encryption_key(raw: Any) -> str | None:
    if not raw:
        return None
    try:
        valid = len(base64.b64decode(str(raw), validate=True)) == 32
    except binascii.Error:
        valid = False
    if not valid:
        raise SpecError("encryption_key must be 32 bytes, base64 encoded")
    return str(raw)


def parse(raw: dict) -> Spec:
    name = raw.get("name", "")
    if not NAME_RE.match(name):
        raise SpecError(f"name '{name}' must be lowercase letters, digits or - (max 31)")
    board = raw.get("board") or DEFAULT_BOARD
    if board not in BOARDS:
        raise SpecError(f"board must be one of {', '.join(BOARDS)}")
    capitals = bool(raw.get("names_in_capitals", True))
    apps = [_app(a, i, capitals) for i, a in enumerate(raw.get("apps", []))]
    if not 1 <= len(apps) <= MAX_APPS:
        raise SpecError(f"A Dial needs 1 to {MAX_APPS} apps, got {len(apps)}")
    keys = [a.key for a in apps]
    if len(set(keys)) != len(keys):
        raise SpecError("App keys must be unique")

    voice = None
    if v := raw.get("voice"):
        if not str(v.get("satellite", "")).startswith("assist_satellite."):
            raise SpecError("voice: satellite must be an assist_satellite entity")
        voice = Voice(
            satellite=v["satellite"],
            colour=_colour(v.get("colour", "0x4FC3F7"), "voice"),
            frames=int(v.get("frames", 24)),
            size=int(v.get("size", 160)),
            gif=v.get("gif"),
        )
        if not 2 <= voice.frames <= MAX_FRAMES:
            raise SpecError(f"voice: frames must be between 2 and {MAX_FRAMES}")

    secrets = raw.get("secrets", {})
    spec = Spec(
        name=name,
        friendly_name=raw.get("friendly_name") or name.replace("-", " ").title(),
        esphome_dir=Path(raw.get("esphome_dir", "/config/esphome")),
        apps=apps,
        board=board,
        voice=voice,
        screen=_screen(raw.get("screen") or {}),
        ha_url=(raw.get("ha_url") or "").rstrip("/") or None,
        art_size=int(raw.get("art_size", 160)),
        wifi_ssid_secret=secrets.get("wifi_ssid", "wifi_ssid"),
        wifi_password_secret=secrets.get("wifi_password", "wifi_password"),
        api_key_secret=secrets.get("api_key", "api_key"),
        wifi=_wifi(raw.get("wifi")),
        encryption_key=_encryption_key(raw.get("encryption_key")),
    )
    for s in (spec.wifi_ssid_secret, spec.wifi_password_secret, spec.api_key_secret):
        if not SECRET_RE.match(s):
            raise SpecError(f"Secret name '{s}' may only contain letters, digits and _")
    if spec.media and not spec.ha_url:
        raise SpecError("ha_url is required for media apps (album art is fetched from Home Assistant)")
    return spec
