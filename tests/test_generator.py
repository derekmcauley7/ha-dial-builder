import copy
import math
import re
from pathlib import Path

import pytest
from PIL import Image

from generator import SpecError, generate, glyph, menu_layout, parse, render
from generator.generate import yq

GOLDEN = Path(__file__).parent / "golden"


def test_kitchen_matches_golden(kitchen):
    files = render(parse(kitchen))
    for rel, golden in [
        ("kitchen-dial.yaml", "kitchen-dial.yaml"),
        ("dial_builder/kitchen-dial/navigation.yaml", "navigation.yaml"),
        ("dial_builder/kitchen-dial/frames.yaml", "frames.yaml"),
        ("dial_builder/kitchen-dial/connection.yaml", "connection.yaml"),
    ]:
        assert files[rel] == (GOLDEN / golden).read_text(), rel


def test_four_icons_match_hand_tuned_layout():
    assert menu_layout(4) == ([(-82, -27), (-35, -79), (35, -79), (82, -27)], 56, 28)


@pytest.mark.parametrize("count", range(1, 7))
def test_icons_never_overlap(count):
    points, size, _ = menu_layout(count)
    for (x1, y1), (x2, y2) in zip(points, points[1:], strict=False):
        assert math.dist((x1, y1), (x2, y2)) >= size
    assert all(y <= 0 for _, y in points)


def test_glyph():
    assert glyph("mdi:thermometer") == "\U000f050f"
    assert glyph("lamp") == "\U000f06b5"


def test_yq_escapes():
    assert yq('a"b\\c') == '"a\\"b\\\\c"'
    assert yq("\U000f050f") == '"\\U000F050F"'
    assert yq("café") == '"caf\\u00E9"'


def _app(**kw):
    return {"key": "a", "type": "light", "entity": "light.a", **kw}


@pytest.mark.parametrize(
    "change, message",
    [
        ({"name": "Kitchen Dial"}, "name"),
        ({"apps": []}, "1 to 6"),
        ({"apps": [_app(key=k) for k in "abcdefg"]}, "1 to 6"),
        ({"apps": [_app(), _app()]}, "unique"),
        ({"apps": [_app(key="menu")]}, "reserved"),
        ({"apps": [_app(key="Bad")]}, "key"),
        ({"apps": [_app(type="vacuum")]}, "type"),
        ({"apps": [_app(entity="switch.a")]}, "light entity"),
        ({"apps": [_app(colour="red")]}, "colour"),
        ({"apps": [_app(icon="mdi:not-an-icon")]}, "Unknown icon"),
        ({"apps": [{"key": "m", "type": "media", "entity": "media_player.m"}]}, "ha_url"),
        ({"apps": [_app()], "voice": {"satellite": "media_player.x"}}, "satellite"),
        ({"apps": [_app()], "secrets": {"api_key": "bad key"}}, "Secret"),
        ({"apps": [_app()], "wifi": {"ssid": "home"}}, "wifi"),
        ({"apps": [_app()], "encryption_key": "short"}, "encryption_key"),
        ({"apps": [_app()], "voice": {"satellite": "assist_satellite.x", "frames": 33}}, "between 2 and 32"),
    ],
)
def test_invalid_specs(change, message):
    spec = {"name": "dial", "apps": [_app()], **change}
    with pytest.raises(SpecError, match=message):
        parse(spec)


def test_defaults():
    spec = parse({"name": "dial", "apps": [_app(colour="#e8a41c")]})
    app = spec.apps[0]
    assert (app.label, app.colour, app.icon) == ("A", "0xE8A41C", "mdi:lightbulb")
    assert spec.friendly_name == "Dial"


def test_names_in_capitals_can_be_turned_off():
    assert parse({"name": "dial", "apps": [_app(label="Kitchen")]}).apps[0].label == "KITCHEN"
    assert (
        parse({"name": "dial", "names_in_capitals": False, "apps": [_app(label="Kitchen")]}).apps[0].label == "Kitchen"
    )


def test_generate_is_idempotent(kitchen):
    assert generate(kitchen).changed
    assert generate(kitchen).changed == []


def test_custom_file_is_never_overwritten(kitchen, tmp_path):
    custom = tmp_path / "dial_builder" / "kitchen-dial" / "custom.yaml"
    generate(kitchen)
    custom.write_text("logger:\n  level: DEBUG\n")
    generate(kitchen)
    assert custom.read_text() == "logger:\n  level: DEBUG\n"
    custom.unlink()
    generate(kitchen)
    assert custom.exists()


def test_legacy_custom_file_is_moved(kitchen, tmp_path):
    legacy = tmp_path / "kitchen-dial-custom.yaml"
    legacy.write_text("logger:\n  level: DEBUG\n")
    generate(kitchen)
    assert not legacy.exists()
    assert (tmp_path / "dial_builder" / "kitchen-dial" / "custom.yaml").read_text() == "logger:\n  level: DEBUG\n"
    assert not list(tmp_path.glob("*-custom.yaml"))


def test_refuses_foreign_device_file(kitchen, tmp_path):
    (tmp_path / "kitchen-dial.yaml").write_text("esphome:\n  name: mine\n")
    with pytest.raises(SpecError, match="not made by Dial Builder"):
        generate(kitchen)
    generate(kitchen, force=True)


def test_app_change_only_touches_generated_files(kitchen, tmp_path):
    generate(kitchen)
    changed = copy.deepcopy(kitchen)
    changed["apps"][0]["colour"] = "0x123456"
    paths = {p.relative_to(tmp_path).as_posix() for p in generate(changed).changed}
    assert paths == {"dial_builder/kitchen-dial/navigation.yaml", "kitchen-dial.yaml"}


def _gif(path, frames=10, colour=(255, 0, 0)):
    imgs = [Image.new("RGB", (64, 64), colour) for _ in range(frames)]
    imgs[0].save(path, save_all=True, append_images=imgs[1:])
    return str(path)


def test_gif_upload_and_reset(kitchen, tmp_path):
    frames = tmp_path / "dial_builder" / "kitchen-dial" / "frames"
    kitchen["voice"]["gif"] = _gif(tmp_path / "upload.gif")
    generate(kitchen)
    assert len(list(frames.glob("voice_*.png"))) == 24
    assert Image.open(frames / "voice_00.png").getpixel((80, 80)) == (255, 0, 0)

    del kitchen["voice"]["gif"]
    assert generate(kitchen).changed == []

    kitchen["voice"]["gif"] = "default"
    generate(kitchen)
    assert not (tmp_path / "dial_builder" / "kitchen-dial" / "animation.gif").exists()
    assert Image.open(frames / "voice_00.png").getpixel((80, 80)) != (255, 0, 0)


def test_no_voice_means_no_frames(kitchen, tmp_path):
    del kitchen["voice"]
    generate(kitchen)
    assert not (tmp_path / "dial_builder" / "kitchen-dial" / "frames").exists()
    assert "apps/voice.yaml" not in (tmp_path / "kitchen-dial.yaml").read_text()


@pytest.mark.parametrize("spec_file", ["controls.yaml", "readouts.yaml"])
def test_every_type_renders(spec_file, tmp_path):
    import yaml

    raw = yaml.safe_load((Path(__file__).parent / "specs" / spec_file).read_text())
    raw["esphome_dir"] = str(tmp_path)
    files = render(parse(raw))
    device = files[f"{raw['name']}.yaml"]
    for app in raw["apps"]:
        assert f"  {app['key']}: !include" in device


def test_domains_map_to_one_type():
    from generator import APP_TYPES, DOMAIN_TYPES

    assert sum(len(m["domains"]) for m in APP_TYPES.values()) == len(DOMAIN_TYPES)
    assert DOMAIN_TYPES["input_boolean"] == "toggle"
    assert DOMAIN_TYPES["scene"] == "action"


def test_template_vars():
    def app(**kw):
        return parse({"name": "d", "apps": [kw]}).apps[0]

    assert app(key="b", type="action", entity="button.ring").template_vars == {"run_action": "button.press"}
    assert app(key="n", type="number", entity="input_number.v").template_vars["set_action"] == "input_number.set_value"
    sel = app(key="s", type="select", entity="select.mode", options=["A", "B"])
    assert sel.template_vars == {"select_action": "select.select_option", "options": ["A", "B"]}
    assert app(key="l", type="lock", entity="lock.door").holds


def test_hold_routes_only_to_locks(tmp_path):
    raw = {
        "name": "d",
        "esphome_dir": str(tmp_path),
        "apps": [
            {"key": "a", "type": "toggle", "entity": "switch.a"},
            {"key": "door", "type": "lock", "entity": "lock.door"},
        ],
    }
    nav = render(parse(raw))["dial_builder/d/navigation.yaml"]
    assert "case 2: id(door_hold).execute(); break;" in nav
    assert "a_hold" not in nav


def _initial_values(nav: str) -> dict[str, int]:
    block = nav.split("\nnumber:\n")[1].split("\nbutton:\n")[0]
    return {k: int(v) for k, v in re.findall(r"id: (\w+)\n(?:    .*\n)*?    initial_value: (\d+)", block)}


def test_screen_settings_become_entities(kitchen):
    kitchen.pop("screen")
    nav = render(parse(kitchen))["dial_builder/kitchen-dial/navigation.yaml"]
    assert _initial_values(nav) == {
        "screen_brightness": 100,
        "idle_brightness": 0,
        "dim_after": 0,
        "now_playing_after": 10,
    }
    assert "name: Wake screen" in nav
    kitchen["screen"] = {"brightness": 60, "idle_after": 30, "now_playing_after": 0}
    kitchen["apps"] = [a for a in kitchen["apps"] if a["type"] != "media"]
    nav = render(parse(kitchen))["dial_builder/kitchen-dial/navigation.yaml"]
    assert _initial_values(nav) == {"screen_brightness": 60, "idle_brightness": 0, "dim_after": 30}


def test_screen_limits(kitchen):
    for bad in (
        {"brightness": 5},
        {"idle_after": -1},
        {"brightness": 50, "idle_brightness": 60},
        {"now_playing_after": -5},
    ):
        kitchen["screen"] = bad
        with pytest.raises(SpecError):
            parse(kitchen)


def test_on_off_fan_uses_toggle_screen(kitchen):
    kitchen["apps"] = [{"key": "dry", "type": "fan", "entity": "fan.dehumidifier", "on_off": True}]
    device = render(parse(kitchen))["kitchen-dial.yaml"]
    assert "dial_builder/apps/toggle.yaml" in device and "set_action" not in device


def test_board_picks_hardware_file(kitchen, tmp_path):
    assert "core/boards/m5dial.yaml" in render(parse(kitchen))["kitchen-dial.yaml"]
    kitchen["board"] = "crowpanel"
    assert "core/boards/crowpanel.yaml" in render(parse(kitchen))["kitchen-dial.yaml"]
    kitchen["board"] = "nope"
    with pytest.raises(SpecError):
        parse(kitchen)


def test_old_single_board_file_is_removed(kitchen, tmp_path):
    kitchen["esphome_dir"] = str(tmp_path)
    (tmp_path / "dial_builder" / "core").mkdir(parents=True)
    (tmp_path / "dial_builder" / "core" / "board.yaml").write_text("old")
    generate(kitchen)
    assert not (tmp_path / "dial_builder" / "core" / "board.yaml").exists()
    assert (tmp_path / "dial_builder" / "core" / "boards" / "crowpanel.yaml").exists()


def test_own_wifi_and_key_go_in_connection_file(kitchen):
    kitchen["wifi"] = {"ssid": "My Home: 5G", "password": 'p"ss'}
    kitchen["encryption_key"] = "A" * 43 + "="
    connection = render(parse(kitchen))["dial_builder/kitchen-dial/connection.yaml"]
    assert f'key: "{"A" * 43}="' in connection
    assert 'ssid: "My Home: 5G"' in connection
    assert 'password: "p\\"ss"' in connection
    assert "!secret" not in connection
