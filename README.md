# Dial Builder

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=derekmcauley7&repository=ha-dial-builder&category=integration)

Design an [M5Stack Dial v1.1](https://openelab.io/products/m5stack-dial-v1-1?sca_ref=11564963.RIgJIhmtfla) interface from the Home Assistant UI. Pick the entities you want on the Dial's menu, choose icons and colours, and Dial Builder writes a complete ESPHome config. Install it from ESPHome Builder and you're done — no YAML.

![The Dial Builder editor: a live preview of the Dial's menu ring next to its entity list](https://raw.githubusercontent.com/derekmcauley7/ha-dial-builder/main/docs/images/panel.png)

## Features

| Entity | On the Dial |
| --- | --- |
| Climate | Turn to set the temperature, tap to switch heating on/off |
| Light | Turn for brightness, tap to toggle |
| Music | Volume, play/pause/skip, album art and Music Assistant playlists |
| Cover, valve | Turn to set the position, tap to stop or toggle |
| Fan | Turn for speed, tap to toggle |
| Switch, input boolean, siren | Tap to toggle, turn right for on and left for off |
| Number, input number | Turn to set the value within its range |
| Humidifier, water heater | Turn to set the target |
| Button, script, scene | Tap to run |
| Select, input select | Turn through the options, tap to choose |
| Sensor, binary sensor | Shows the value, with words like OPEN/CLOSED for doors |
| Lock | Long-press to lock or unlock; a tap only shows a hint |

- **Voice screen** — an animation while your Assist satellite listens, thinks and speaks. Upload your own GIF or use the built-in one.
- Up to 6 entities on the menu ring; swipe right or press the front button to go home
- **Screen settings** — brightness, and dim or switch off the screen after a set idle time. The first touch only wakes it. Each Dial also gets Home Assistant entities for these, plus a **Wake screen** button, so automations can change them.
- **Duplicate a Dial** to start a second one from an existing setup
- Everything runs locally

## Screenshots

| Add an entity | On your phone |
| --- | --- |
| ![Choosing what kind of entity to add](https://raw.githubusercontent.com/derekmcauley7/ha-dial-builder/main/docs/images/add-entity.png) | ![The editor on a phone](https://raw.githubusercontent.com/derekmcauley7/ha-dial-builder/main/docs/images/mobile.png) |

## Requirements

- Home Assistant 2026.11 or newer
- The [ESPHome Builder](https://esphome.io/guides/getting_started_hassio) app (ESPHome 2026.11 or newer)
- An M5Stack Dial v1.1 (SKU K130-V11) or an Elecrow CrowPanel 1.28" rotary display
- Music Assistant, if you want playlists

## Install

**HACS:** click the button below, then download **Dial Builder** and restart Home Assistant.

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=derekmcauley7&repository=ha-dial-builder&category=integration)

Or add it by hand: HACS → ⋮ → Custom repositories → `https://github.com/derekmcauley7/ha-dial-builder` as an Integration.

**Manual:** copy `custom_components/dial_builder` into your Home Assistant `config/custom_components/` folder and restart.

## Set up

1. [![Open your Home Assistant instance and start setting up Dial Builder.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=dial_builder)

   Or go to **Settings → Devices & services → Add integration → Dial Builder.** Confirm your ESPHome folder. Dial Builder only reads your `secrets.yaml`, never writes to it: if it has `wifi_ssid` and `wifi_password`, your Dials use them. Otherwise Dial Builder asks for your Wi-Fi details and keeps them in its own files under `dial_builder/`. The same goes for each Dial's API key.
2. Open **Dial Builder** in the sidebar and choose **+ New Dial** (or use **Add Dial** on the integration page). An API encryption key is generated for each Dial.
3. Add entities, drag them around the ring to set the order, pick icons and colours, and optionally set up the voice screen. Choose **Save and write config**.
4. The first time, install from **ESPHome Builder** with a USB cable: the new device appears there, choose **Install**. After that, choose **Install on Dial** in Dial Builder to compile and send changes over Wi-Fi. (That button needs ESPHome Builder running as a Home Assistant app; otherwise keep using **Install → Wirelessly** in ESPHome Builder.)
5. Add the Dial in **Settings → Devices & services → ESPHome**, then open its **Configure** and tick **Allow the device to perform Home Assistant actions**.

Every time you save, the config is rewritten and a notification reminds you to install the update.

> **Note:** **Install on Dial** relies on internal code in Home Assistant's ESPHome integration, which has no public API for compiling and uploading firmware. A Home Assistant release can change that code at any time; if it does, the button disappears and you can install from ESPHome Builder as usual.

### Settings

The ⚙️ on the **Dial Builder** entry has an **Open Dial Builder** link and a switch to hide it from the sidebar. Each Dial's own ⚙️ edits its entities with forms instead of the visual editor.

### Your own additions

Put extra ESPHome config in `esphome/dial_builder/<device>/custom.yaml`. Dial Builder creates it once and never overwrites it.

### Write the config on demand

The `dial_builder.generate` action rewrites every Dial's files, for example after updating Dial Builder.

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

The panel is Lit + TypeScript in `frontend/`. The built bundle is committed so HACS installs work without a build step:

```
cd frontend && npm ci && npm run build
```

CI also compiles the firmware for three sample configs with ESPHome.

## Credits

CrowPanel 1.28" support is based on hardware bring-up by [Clark Snyder (@tykale)](https://github.com/tykale/ha-dial-builder).
