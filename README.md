# Dial Builder

Design an [M5Stack Dial v1.1](https://docs.m5stack.com/en/core/M5Dial) interface from the Home Assistant UI. Pick the entities you want on the Dial's menu, choose icons and colours, and Dial Builder writes a complete ESPHome config. Install it from ESPHome Builder and you're done — no YAML.

## Features

- **Climate** — turn to set the temperature, tap to switch heating on/off
- **Light** — turn for brightness, tap to toggle
- **Music** — volume, play/pause/skip, album art and Music Assistant playlists
- **Cover** — turn to set the position, tap to stop or toggle
- **Voice screen** — an animation while your Assist satellite listens, thinks and speaks. Upload your own GIF or use the built-in one.
- Up to 6 entities on the menu ring; swipe right or press the front button to go home
- Everything runs locally

## Requirements

- Home Assistant 2026.11 or newer
- The [ESPHome Builder](https://esphome.io/guides/getting_started_hassio) app (ESPHome 2026.11 or newer)
- An M5Stack Dial v1.1 (SKU K130-V11)
- Music Assistant, if you want playlists

## Install

**HACS:** HACS → ⋮ → Custom repositories → add `https://github.com/derekmcauley7/ha-dial-builder` as an Integration, then download **Dial Builder** and restart Home Assistant.

**Manual:** copy `custom_components/dial_builder` into your Home Assistant `config/custom_components/` folder and restart.

## Set up a Dial

1. **Settings → Devices & services → Add integration → Dial Builder.** Give the Dial a name. Your Wi-Fi secrets must already exist in ESPHome's `secrets.yaml`; an API encryption key is generated for you.
2. Open **Configure** and add entities, set their order, and optionally set up the voice screen. Choose **Save and write config**.
3. In **ESPHome Builder**, the new device appears. Choose **Install** — use a USB cable the first time, **Wirelessly** after that.
4. Add the Dial in **Settings → Devices & services → ESPHome**, then open its **Configure** and tick **Allow the device to perform Home Assistant actions**.

Every time you save, the config is rewritten and a notification reminds you to install the update.

### Your own additions

Put extra ESPHome config in `esphome/dial_builder/<device>/custom.yaml`. Dial Builder creates it once and never overwrites it.

### Write the config on demand

The `dial_builder.generate` action rewrites a Dial's files, for example after updating Dial Builder.

## Command line

The generator also runs without Home Assistant:

```
pip install jinja2 pillow pyyaml
python tools/generate.py examples/kitchen-dial.yaml --esphome-dir /path/to/esphome --gif animation.gif
```

## Development

```
pip install -r requirements-dev.txt -r requirements-ha.txt
python -m pytest tests tests_ha
ruff check . && ruff format --check .
```

CI also compiles the firmware for three sample configs with ESPHome.
