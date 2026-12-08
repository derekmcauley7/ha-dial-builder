from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path


class SpecError(ValueError):
    pass


APP_TYPES = {
    "climate": {"domain": "climate", "icon": "mdi:thermometer", "colour": "0x3B8EDB"},
    "light": {"domain": "light", "icon": "mdi:lightbulb", "colour": "0xE8A41C"},
    "media": {"domain": "media_player", "icon": "mdi:playlist-music", "colour": "0x3FA34D"},
    "cover": {"domain": "cover", "icon": "mdi:blinds", "colour": "0x4FC3F7"},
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

    @property
    def glyph(self) -> str:
        return glyph(self.icon)


@dataclass
class Voice:
    satellite: str
    colour: str = "0x4FC3F7"
    frames: int = 24
    size: int = 160
    gif: str | None = None


@dataclass
class Spec:
    name: str
    friendly_name: str
    esphome_dir: Path
    apps: list[App]
    voice: Voice | None = None
    ha_url: str | None = None
    art_size: int = 160
    wifi_ssid_secret: str = "wifi_ssid"
    wifi_password_secret: str = "wifi_password"
    api_key_secret: str = "api_key"

    @property
    def media(self) -> App | None:
        return next((a for a in self.apps if a.type == "media"), None)


def _app(raw: dict, i: int) -> App:
    where = f"apps[{i}]"
    t = raw.get("type")
    if t not in APP_TYPES:
        raise SpecError(f"{where}: type must be one of {', '.join(APP_TYPES)}")
    meta = APP_TYPES[t]
    key = raw.get("key", "")
    if not KEY_RE.match(key) or key in RESERVED_KEYS:
        raise SpecError(f"{where}: key '{key}' must be lowercase letters, digits or _ (max 16) and not reserved")
    entity = raw.get("entity", "")
    if entity.split(".", 1)[0] != meta["domain"] or "." not in entity:
        raise SpecError(f"{where}: entity must be a {meta['domain']} entity, got '{entity}'")
    app = App(
        key=key,
        type=t,
        entity=entity,
        label=str(raw.get("label") or key.replace("_", " ")).upper(),
        colour=_colour(raw.get("colour", meta["colour"]), where),
        icon=raw.get("icon", meta["icon"]),
        on_mode=raw.get("on_mode", "heat"),
        playlists=[Playlist(str(p["name"]), str(p["uri"])) for p in raw.get("playlists", [])],
    )
    glyph(app.icon)
    return app


def parse(raw: dict) -> Spec:
    name = raw.get("name", "")
    if not NAME_RE.match(name):
        raise SpecError(f"name '{name}' must be lowercase letters, digits or - (max 31)")
    apps = [_app(a, i) for i, a in enumerate(raw.get("apps", []))]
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
        voice=voice,
        ha_url=(raw.get("ha_url") or "").rstrip("/") or None,
        art_size=int(raw.get("art_size", 160)),
        wifi_ssid_secret=secrets.get("wifi_ssid", "wifi_ssid"),
        wifi_password_secret=secrets.get("wifi_password", "wifi_password"),
        api_key_secret=secrets.get("api_key", "api_key"),
    )
    for s in (spec.wifi_ssid_secret, spec.wifi_password_secret, spec.api_key_secret):
        if not SECRET_RE.match(s):
            raise SpecError(f"Secret name '{s}' may only contain letters, digits and _")
    if spec.media and not spec.ha_url:
        raise SpecError("ha_url is required for media apps (album art is fetched from Home Assistant)")
    return spec
