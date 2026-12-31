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
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
    OptionsFlow,
    SubentryFlowResult,
)
from homeassistant.core import HomeAssistant, callback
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
    TextSelectorConfig,
    TextSelectorType,
)

from .const import (
    CONF_APPS,
    CONF_BOARD,
    CONF_ENCRYPTION_KEY,
    CONF_ESPHOME_DIR,
    CONF_NAMES_IN_CAPITALS,
    CONF_SECRETS,
    CONF_SHOW_IN_SIDEBAR,
    CONF_VOICE,
    CONF_WIFI,
    DOMAIN,
    SUBENTRY_DIAL,
    names_in_capitals,
)
from .dial import DEFAULT_VOICE_COLOUR, build_app, build_voice, library_playlists, plain_label, rgb
from .generator import APP_TYPES, BOARDS, DEFAULT_BOARD, MAX_APPS, MAX_FRAMES
from .generator.generate import MARKER
from .generator.spec import NAME_RE, SECRET_RE

WIFI_SECRETS = {"wifi_ssid": "wifi_ssid", "wifi_password": "wifi_password"}


def slug(text: str) -> str:
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")[:31].rstrip("-")


class _SecretsLoader(yaml.SafeLoader):
    """Reads secrets.yaml the way ESPHome does: follows !include, ignores other ESPHome tags."""

    def __init__(self, stream: str, folder: Path, depth: int) -> None:
        super().__init__(stream)
        self.folder = folder
        self.depth = depth

    def include_path(self, node: yaml.Node) -> Path | None:
        if self.depth >= 5 or not isinstance(node, yaml.ScalarNode):
            return None
        path = self.folder / node.value
        return path if path.is_file() else None

    def flatten_mapping(self, node: yaml.MappingNode) -> None:
        # `<<: !include file` merges before tags are constructed, so swap in the included file's nodes first.
        for i, (key, value) in enumerate(node.value):
            if key.tag == "tag:yaml.org,2002:merge" and value.tag == "!include":
                included = None
                if path := self.include_path(value):
                    loader = _SecretsLoader(path.read_text(), path.parent, self.depth + 1)
                    try:
                        included = loader.get_single_node()
                    finally:
                        loader.dispose()
                if not isinstance(included, yaml.MappingNode):
                    included = yaml.MappingNode("tag:yaml.org,2002:map", [])
                node.value[i] = (key, included)
        super().flatten_mapping(node)


def _include(loader: _SecretsLoader, node: yaml.Node) -> Any:
    path = loader.include_path(node)
    return _load_yaml(path, loader.depth + 1) if path else None


_SecretsLoader.add_constructor("!include", _include)
_SecretsLoader.add_multi_constructor("!", lambda loader, suffix, node: None)


def _load_yaml(path: Path, depth: int = 0) -> Any:
    loader = _SecretsLoader(path.read_text(), path.parent, depth)
    try:
        return loader.get_single_data()
    finally:
        loader.dispose()


def read_secrets(folder: Path) -> dict | None:
    """The user's ESPHome secrets.yaml as a dict, or None if it can't be read. Never written to."""
    path = folder / "secrets.yaml"
    if not path.exists():
        return {}
    try:
        existing = _load_yaml(path) or {}
    except (OSError, yaml.YAMLError):
        return None
    return existing if isinstance(existing, dict) else None


def check_folder(esphome_dir: str) -> tuple[str, str] | bool:
    """Return an error, or whether secrets.yaml already has the Wi-Fi entries."""
    folder = Path(esphome_dir)
    if not folder.is_dir() or not os.access(folder, os.W_OK):
        return CONF_ESPHOME_DIR, "folder_not_writable"
    existing = read_secrets(folder) or {}
    return all(name in existing for name in WIFI_SECRETS.values())


def prepare_dial(esphome_dir: str, name: str, api_key: str | None) -> tuple[str | None, str | None]:
    """Check a new Dial's files. Returns an error, or the generated encryption key when no secret is named."""
    folder = Path(esphome_dir)
    device = folder / f"{name}.yaml"
    if device.exists() and not device.read_text().startswith(MARKER):
        return "device_exists", None
    if not api_key:
        return None, base64.b64encode(secrets.token_bytes(32)).decode()
    if not SECRET_RE.match(api_key):
        return "invalid_secret_name", None
    if api_key not in (read_secrets(folder) or {}):
        return "secret_not_found", None
    return None, None


async def async_create_dial_data(
    hass: HomeAssistant, hub: ConfigEntry, friendly_name: str, api_key: str | None, board: str = DEFAULT_BOARD
) -> tuple[dict | None, dict[str, str]]:
    """Validate a new Dial and return its sub-entry data."""
    name = slug(friendly_name)
    if not NAME_RE.match(name):
        return None, {"friendly_name": "invalid_name"}
    if any(sub.unique_id == name for sub in hub.subentries.values()):
        return None, {"friendly_name": "already_configured"}
    if board not in BOARDS:
        return None, {CONF_BOARD: "unknown_board"}
    error, key = await hass.async_add_executor_job(prepare_dial, hub.data[CONF_ESPHOME_DIR], name, api_key)
    if error:
        return None, {"base": error}
    data = {"name": name, "friendly_name": friendly_name, CONF_BOARD: board, CONF_APPS: [], CONF_VOICE: None}
    return {**data, **({"api_key": api_key} if api_key else {CONF_ENCRYPTION_KEY: key})}, {}


class DialBuilderConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 2

    esphome_dir: str

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            self.esphome_dir = user_input[CONF_ESPHOME_DIR]
            result = await self.hass.async_add_executor_job(check_folder, self.esphome_dir)
            if isinstance(result, tuple):
                errors[result[0]] = result[1]
            elif result:
                return self._create()
            else:
                return await self.async_step_wifi()

        schema = vol.Schema({vol.Required(CONF_ESPHOME_DIR, default=self.hass.config.path("esphome")): str})
        return self.async_show_form(
            step_id="user", data_schema=self.add_suggested_values_to_schema(schema, user_input), errors=errors
        )

    async def async_step_wifi(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self._create({"ssid": user_input["ssid"], "password": user_input["password"]})
        return self.async_show_form(
            step_id="wifi",
            data_schema=vol.Schema(
                {
                    vol.Required("ssid"): TextSelector(),
                    vol.Required("password"): TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD)),
                }
            ),
        )

    def _create(self, wifi: dict[str, str] | None = None) -> ConfigFlowResult:
        data = {CONF_ESPHOME_DIR: self.esphome_dir, CONF_SECRETS: {} if wifi else dict(WIFI_SECRETS)}
        return self.async_create_entry(
            title="Dial Builder",
            data={**data, **({CONF_WIFI: wifi} if wifi else {})},
            options={CONF_SHOW_IN_SIDEBAR: True},
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return DialBuilderOptionsFlow()

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, config_entry: ConfigEntry) -> dict[str, type[ConfigSubentryFlow]]:
        return {SUBENTRY_DIAL: DialSubentryFlow}


class DialBuilderOptionsFlow(OptionsFlow):
    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options = self.config_entry.options
        if user_input is not None:
            if names_in_capitals(options) and not user_input[CONF_NAMES_IN_CAPITALS]:
                self._plain_labels()
            return self.async_create_entry(data=user_input)
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(
                        CONF_SHOW_IN_SIDEBAR, default=options.get(CONF_SHOW_IN_SIDEBAR, True)
                    ): BooleanSelector(),
                    vol.Required(CONF_NAMES_IN_CAPITALS, default=names_in_capitals(options)): BooleanSelector(),
                }
            ),
        )

    def _plain_labels(self) -> None:
        for dial in self.config_entry.subentries.values():
            apps = dial.data.get(CONF_APPS, [])
            labelled = [{**a, "label": plain_label(self.hass, a)} for a in apps]
            if labelled != apps:
                self.hass.config_entries.async_update_subentry(
                    self.config_entry, dial, data={**dial.data, CONF_APPS: labelled}
                )


class DialSubentryFlow(ConfigSubentryFlow):
    def __init__(self) -> None:
        self._apps: list[dict] | None = None
        self._voice: dict | None = None
        self._type: str | None = None
        self._index: int | None = None
        self._playlists: list[dict] | None = None

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            data, errors = await async_create_dial_data(
                self.hass,
                self._get_entry(),
                user_input["friendly_name"],
                user_input.get("api_key"),
                user_input[CONF_BOARD],
            )
            if data:
                return self.async_create_entry(title=data["friendly_name"], data=data, unique_id=data["name"])
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema(
                    {
                        vol.Required("friendly_name"): str,
                        vol.Required(CONF_BOARD, default=DEFAULT_BOARD): SelectSelector(
                            SelectSelectorConfig(options=list(BOARDS), translation_key=CONF_BOARD)
                        ),
                        vol.Optional("api_key"): str,
                    }
                ),
                user_input,
            ),
            errors=errors,
        )

    @property
    def apps(self) -> list[dict]:
        if self._apps is None:
            data = self._get_reconfigure_subentry().data
            self._apps = [dict(a) for a in data.get(CONF_APPS, [])]
            self._voice = data.get(CONF_VOICE)
        return self._apps

    def _app_options(self) -> list[SelectOptionDict]:
        return [SelectOptionDict(value=str(i), label=f"{a['label']} ({a['entity']})") for i, a in enumerate(self.apps)]

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        menu = []
        if len(self.apps) < MAX_APPS:
            menu.append("add_app")
        if self.apps:
            menu += ["edit_app", "remove_app", "move_app"]
        menu += ["voice", "save"]
        summary = "\n".join(f"{i}. {a['label']} ({a['entity']})" for i, a in enumerate(self.apps, 1))
        voice = self._voice["satellite"] if self._voice else "off"
        return self.async_show_menu(
            step_id="reconfigure",
            menu_options=menu,
            description_placeholders={"apps": summary or "No entities yet", "voice": voice},
        )

    async def async_step_save(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        subentry = self._get_reconfigure_subentry()
        return self.async_update_and_abort(
            self._get_entry(),
            subentry,
            data={**subentry.data, CONF_APPS: self.apps, CONF_VOICE: self._voice},
        )

    async def async_step_add_app(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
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

    async def async_step_edit_app(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            self._index = int(user_input["app"])
            self._type = self.apps[self._index]["type"]
            return await self.async_step_app()
        return self._pick_app("edit_app")

    async def async_step_remove_app(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            del self.apps[int(user_input["app"])]
            return await self.async_step_reconfigure()
        return self._pick_app("remove_app")

    async def async_step_move_app(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            app = self.apps.pop(int(user_input["app"]))
            self.apps.insert(int(user_input["position"]) - 1, app)
            return await self.async_step_reconfigure()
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

    def _pick_app(self, step_id: str) -> SubentryFlowResult:
        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema(
                {vol.Required("app"): SelectSelector(SelectSelectorConfig(options=self._app_options()))}
            ),
        )

    async def async_step_app(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        meta = APP_TYPES[self._type]
        current = self.apps[self._index] if self._index is not None else {}
        errors: dict[str, str] = {}
        if self._type == "media" and self._playlists is None:
            self._playlists = await library_playlists(self.hass) or []

        if user_input is not None:
            app, errors = await build_app(self.hass, user_input, current, self.apps, self._playlists or [])
            if app:
                if self._index is None:
                    self.apps.append(app)
                else:
                    self.apps[self._index] = app
                self._playlists = None
                return await self.async_step_reconfigure()

        entity_filter = EntitySelectorConfig(domain=meta["domains"])
        if "integration" in meta:
            entity_filter["integration"] = meta["integration"]
        fields: dict[Any, Any] = {
            vol.Required("entity"): EntitySelector(entity_filter),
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

    async def async_step_voice(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        errors: dict[str, str] = {}
        current = self._voice or {}
        if user_input is not None:
            paths = {CONF_ESPHOME_DIR: self._get_entry().data[CONF_ESPHOME_DIR]}
            paths["name"] = self._get_reconfigure_subentry().data["name"]
            voice, errors = await build_voice(self.hass, paths, user_input, self._voice)
            if not errors:
                self._voice = voice
                return await self.async_step_reconfigure()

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
