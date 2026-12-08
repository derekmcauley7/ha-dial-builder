import { LitElement, css, html, nothing } from "lit";
import type { Hass } from "./types";

const MAX_RESULTS = 96;
const SUGGESTED = [
  "lightbulb", "ceiling-light", "lamp", "floor-lamp", "led-strip-variant", "thermometer", "radiator", "fire",
  "snowflake", "fan", "air-humidifier", "water-boiler", "blinds", "curtains", "garage", "door", "lock",
  "power-plug", "toggle-switch", "television", "speaker", "playlist-music", "music", "sofa", "bed", "silverware",
  "coffee", "robot-vacuum", "washing-machine", "shower", "weather-sunny", "weather-night", "gauge", "valve",
];

let iconList: Promise<string[]> | undefined;

/** Searchable grid of the icons bundled with Dial Builder. */
export class IconPicker extends LitElement {
  static properties = {
    hass: { attribute: false },
    value: { type: String },
    query: { state: true },
    open: { state: true },
    icons: { state: true },
  };

  declare hass: Hass;
  declare value: string;
  declare query: string;
  declare open: boolean;
  declare icons: string[];

  constructor() {
    super();
    this.value = "";
    this.query = "";
    this.open = false;
    this.icons = [];
  }

  private async load() {
    iconList ??= this.hass.callWS<{ icons: string[] }>({ type: "dial_builder/icons" }).then((r) => r.icons);
    this.icons = await iconList;
  }

  private results(): string[] {
    const words = this.query.toLowerCase().replace(/^mdi:/, "").split(/[\s-]+/).filter(Boolean);
    if (!words.length) return SUGGESTED;
    const matches = this.icons.filter((name) => words.every((w) => name.includes(w)));
    const first = words[0];
    matches.sort((a, b) => Number(!a.startsWith(first)) - Number(!b.startsWith(first)) || a.length - b.length);
    return matches.slice(0, MAX_RESULTS);
  }

  private pick(name: string) {
    this.open = false;
    this.query = "";
    this.dispatchEvent(new CustomEvent("value-changed", { detail: `mdi:${name}` }));
  }

  private opened() {
    this.open = true;
    this.query = "";
    this.load();
  }

  private keydown(e: KeyboardEvent, results: string[]) {
    if (e.key === "Enter" && results.length) {
      e.preventDefault();
      this.pick(results[0]);
    } else if (e.key === "Escape") {
      this.open = false;
    }
  }

  render() {
    const results = this.open ? this.results() : [];
    return html`
      <div class="box">
        <ha-icon .icon=${this.value}></ha-icon>
        <input
          .value=${this.open ? this.query : this.value}
          placeholder="Search icons, e.g. lamp"
          @focus=${this.opened}
          @blur=${() => (this.open = false)}
          @input=${(e: Event) => (this.query = (e.target as HTMLInputElement).value)}
          @keydown=${(e: KeyboardEvent) => this.keydown(e, results)}
        />
      </div>
      ${this.open
        ? html`<div class="grid">
            ${results.length
              ? results.map(
                  (name) => html`<button
                    title=${name}
                    class=${`mdi:${name}` === this.value ? "current" : ""}
                    @mousedown=${(e: Event) => (e.preventDefault(), this.pick(name))}
                  >
                    <ha-icon .icon=${`mdi:${name}`}></ha-icon>
                  </button>`,
                )
              : html`<p class="none">No matching icons</p>`}
          </div>`
        : nothing}
    `;
  }

  static styles = css`
    :host {
      display: block;
      position: relative;
    }
    .box {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    input {
      flex: 1;
      box-sizing: border-box;
      font: inherit;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px 10px;
    }
    input:focus {
      outline: none;
      border-color: var(--primary-color);
    }
    .grid {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 10;
      max-height: 280px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
      gap: 4px;
      padding: 8px;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }
    .grid button {
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid transparent;
      border-radius: 8px;
      background: none;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .grid button:hover {
      background: var(--secondary-background-color);
    }
    .grid button.current {
      border-color: var(--primary-color);
    }
    .none {
      grid-column: 1 / -1;
      margin: 4px;
      color: var(--secondary-text-color);
    }
  `;
}

customElements.define("dial-icon-picker", IconPicker);
