from __future__ import annotations

import base64
import os
import re
import secrets
import unicodedata
from pathlib import Path
from typing import Any

import voluptuous as vol
import yaml
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.data_entry_flow import section
from homeassistant.helpers.selector import (
    BooleanSelector,
    ColorRGBSelector,
    EntitySelector,
    EntitySelectorConfig,
    FileSelector,
    FileSelectorConfig,
    IconSelector,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
)

from .const import CONF_APPS, CONF_ESPHOME_DIR, CONF_SECRETS, CONF_VOICE, DOMAIN
from .dial import DEFAULT_VOICE_COLOUR, build_app, build_voice, library_playlists, rgb
from .generator import APP_TYPES, MAX_APPS, MAX_FRAMES
from .generator.generate import MARKER
from .generator.spec import NAME_RE, SECRET_RE
from .panel import async_set_sidebar, sidebar_shown


def _slug(text: str) -> str:
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")[:31].rstrip("-")


def _prepare_folder(esphome_dir: str, name: str, names: dict[str, str]) -> tuple[str, str] | None:
    """Check the ESPHome folder and add a generated API key to secrets.yaml if it is missing."""
    folder = Path(esphome_dir)
    if not folder.is_dir() or not os.access(folder, os.W_OK):
        return CONF_ESPHOME_DIR, "folder_not_writable"
    device = folder / f"{name}.yaml"
    if device.exists() and not device.read_text().startswith(MARKER):
        return CONF_ESPHOME_DIR, "device_exists"
    if not all(SECRET_RE.match(n) for n in names.values()):
        return "base", "invalid_secret_name"

    path = folder / "secrets.yaml"
    text = path.read_text() if path.exists() else ""
    try:
        existing = yaml.safe_load(text) or {}
    except yaml.YAMLError:
        existing = None
    if not isinstance(existing, dict):
        return "base", "secrets_unreadable"
    if names["wifi_ssid"] not in existing or names["wifi_password"] not in existing:
        return "base", "missing_wifi_secrets"
    if names["api_key"] not in existing:
        key = base64.b64encode(secrets.token_bytes(32)).decode()
        newline = "" if not text or text.endswith("\n") else "\n"
        path.write_text(f'{text}{newline}{names["api_key"]}: "{key}"\n')
    return None


class DialBuilderConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            name = _slug(user_input["friendly_name"])
            if not NAME_RE.match(name):
                errors["friendly_name"] = "invalid_name"
            else:
                await self.async_set_unique_id(name)
                self._abort_if_unique_id_configured()
                names = {**user_input[CONF_SECRETS]}
                names["api_key"] = names.get("api_key") or f"{name.replace('-', '_')}_api_key"
                if error := await self.hass.async_add_executor_job(
                    _prepare_folder, user_input[CONF_ESPHOME_DIR], name, names
                ):
                    errors[error[0]] = error[1]
            if not errors:
                return self.async_create_entry(
                    title=user_input["friendly_name"],
                    data={**user_input, "name": name, CONF_SECRETS: names},
                    options={CONF_APPS: [], CONF_VOICE: None},
                )

        schema = vol.Schema(
            {
                vol.Required("friendly_name"): str,
                vol.Required(CONF_ESPHOME_DIR, default=self.hass.config.path("esphome")): str,
                vol.Required(CONF_SECRETS): section(
                    vol.Schema(
                        {
                            vol.Required("wifi_ssid", default="wifi_ssid"): str,
                            vol.Required("wifi_password", default="wifi_password"): str,
                            vol.Optional("api_key"): str,
                        }
                    ),
                    {"collapsed": True},
                ),
            }
        )
        return self.async_show_form(
            step_id="user", data_schema=self.add_suggested_values_to_schema(schema, user_input), errors=errors
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return DialBuilderOptionsFlow()


class DialBuilderOptionsFlow(OptionsFlow):
    def __init__(self) -> None:
        self._apps: list[dict] | None = None
        self._voice: dict | None = None
        self._type: str | None = None
        self._index: int | None = None
        self._playlists: list[dict] | None = None

    @property
    def apps(self) -> list[dict]:
        if self._apps is None:
            self._apps = [dict(a) for a in self.config_entry.options.get(CONF_APPS, [])]
            self._voice = self.config_entry.options.get(CONF_VOICE)
        return self._apps

    def _app_options(self) -> list[SelectOptionDict]:
        return [SelectOptionDict(value=str(i), label=f"{a['label']} ({a['entity']})") for i, a in enumerate(self.apps)]

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        menu = []
        if len(self.apps) < MAX_APPS:
            menu.append("add_app")
        if self.apps:
            menu += ["edit_app", "remove_app", "move_app"]
        menu += ["voice", "sidebar", "save"]
        summary = "\n".join(f"{i}. {a['label']} ({a['entity']})" for i, a in enumerate(self.apps, 1))
        voice = self._voice["satellite"] if self._voice else "off"
        return self.async_show_menu(
            step_id="init",
            menu_options=menu,
            description_placeholders={"apps": summary or "No entities yet", "voice": voice},
        )

    async def async_step_sidebar(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            await async_set_sidebar(self.hass, user_input["show_in_sidebar"])
            return await self.async_step_init()
        return self.async_show_form(
            step_id="sidebar",
            data_schema=vol.Schema(
                {vol.Required("show_in_sidebar", default=sidebar_shown(self.hass)): BooleanSelector()}
            ),
        )

    async def async_step_save(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_create_entry(data={CONF_APPS: self.apps, CONF_VOICE: self._voice})

    async def async_step_add_app(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._type, self._index = user_input["type"], None
            return await self.async_step_app()
        return self.async_show_form(
            step_id="add_app",
            data_schema=vol.Schema(
                {
                    vol.Required("type"): SelectSelector(
                        SelectSelectorConfig(
                            options=list(APP_TYPES), translation_key="app_type", mode=SelectSelectorMode.LIST
                        )
                    )
                }
            ),
        )

    async def async_step_edit_app(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._index = int(user_input["app"])
            self._type = self.apps[self._index]["type"]
            return await self.async_step_app()
        return self._pick_app("edit_app")

    async def async_step_remove_app(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            del self.apps[int(user_input["app"])]
            return await self.async_step_init()
        return self._pick_app("remove_app")

    async def async_step_move_app(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            app = self.apps.pop(int(user_input["app"]))
            self.apps.insert(int(user_input["position"]) - 1, app)
            return await self.async_step_init()
        return self.async_show_form(
            step_id="move_app",
            data_schema=vol.Schema(
                {
                    vol.Required("app"): SelectSelector(SelectSelectorConfig(options=self._app_options())),
                    vol.Required("position", default=1): NumberSelector(
                        NumberSelectorConfig(min=1, max=len(self.apps), step=1, mode=NumberSelectorMode.BOX)
                    ),
                }
            ),
        )

    def _pick_app(self, step_id: str) -> ConfigFlowResult:
        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema(
                {vol.Required("app"): SelectSelector(SelectSelectorConfig(options=self._app_options()))}
            ),
        )

    async def async_step_app(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        meta = APP_TYPES[self._type]
        current = self.apps[self._index] if self._index is not None else {}
        errors: dict[str, str] = {}
        if self._type == "media" and self._playlists is None:
            self._playlists = await library_playlists(self.hass) or []

        if user_input is not None:
            app, errors = await build_app(self.hass, self._type, user_input, current, self.apps, self._playlists or [])
            if app:
                if self._index is None:
                    self.apps.append(app)
                else:
                    self.apps[self._index] = app
                self._playlists = None
                return await self.async_step_init()

        fields: dict[Any, Any] = {
            vol.Required("entity"): EntitySelector(EntitySelectorConfig(domain=meta["domain"])),
            vol.Optional("label"): TextSelector(),
            vol.Required("icon", default=meta["icon"]): IconSelector(),
            vol.Required("colour", default=rgb(meta["colour"])): ColorRGBSelector(),
        }
        if self._type == "media" and self._playlists:
            fields[vol.Optional("playlists", default=[])] = SelectSelector(
                SelectSelectorConfig(
                    options=[SelectOptionDict(value=p["uri"], label=p["name"]) for p in self._playlists],
                    multiple=True,
                    mode=SelectSelectorMode.DROPDOWN,
                )
            )
        suggested = user_input or (
            {
                **current,
                "colour": rgb(current["colour"]),
                "playlists": [p["uri"] for p in current.get("playlists", [])],
            }
            if current
            else None
        )
        return self.async_show_form(
            step_id="app",
            data_schema=self.add_suggested_values_to_schema(vol.Schema(fields), suggested),
            errors=errors,
            description_placeholders={"type": self._type},
        )

    async def async_step_voice(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        current = self._voice or {}
        if user_input is not None:
            voice, errors = await build_voice(self.hass, dict(self.config_entry.data), user_input, self._voice)
            if not errors:
                self._voice = voice
                return await self.async_step_init()

        schema = vol.Schema(
            {
                vol.Optional("satellite"): EntitySelector(EntitySelectorConfig(domain="assist_satellite")),
                vol.Required("colour", default=rgb(current.get("colour", DEFAULT_VOICE_COLOUR))): ColorRGBSelector(),
                vol.Required("frames", default=current.get("frames", 24)): NumberSelector(
                    NumberSelectorConfig(min=4, max=MAX_FRAMES, step=1, mode=NumberSelectorMode.SLIDER)
                ),
                vol.Optional("animation"): FileSelector(FileSelectorConfig(accept=".gif,image/gif")),
                vol.Optional("reset_animation", default=False): BooleanSelector(),
            }
        )
        return self.async_show_form(
            step_id="voice",
            data_schema=self.add_suggested_values_to_schema(schema, {"satellite": current.get("satellite")}),
            errors=errors,
        )
