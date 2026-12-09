import { LitElement, css, html, nothing } from "lit";
import type { Hass, HassEntity } from "./types";

const MAX_RESULTS = 50;

/** Searchable entity box whose results open directly below it. */
export class EntityPicker extends LitElement {
  static properties = {
    hass: { attribute: false },
    domains: { attribute: false },
    integration: { type: String },
    value: { type: String },
    placeholder: { type: String },
    query: { state: true },
    open: { state: true },
    active: { state: true },
  };

  declare hass: Hass;
  declare domains: string[];
  declare integration?: string;
  declare value: string;
  declare placeholder: string;
  declare query: string;
  declare open: boolean;
  declare active: number;

  constructor() {
    super();
    this.domains = [];
    this.value = "";
    this.placeholder = "Search by name or ID";
    this.query = "";
    this.open = false;
    this.active = 0;
  }

  private name(entity: HassEntity): string {
    return entity.attributes.friendly_name || entity.entity_id;
  }

  private results(): HassEntity[] {
    const words = this.query.toLowerCase().split(/\s+/).filter(Boolean);
    return Object.values(this.hass.states)
      .filter((s) => this.domains.includes(s.entity_id.split(".")[0]))
      .filter(
        (s) =>
          !this.integration ||
          (this.hass.entities[s.entity_id]?.platform === this.integration && s.state !== "unavailable"),
      )
      .filter((s) => {
        const text = `${s.entity_id} ${this.name(s)}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .sort((a, b) => this.name(a).localeCompare(this.name(b)))
      .slice(0, MAX_RESULTS);
  }

  private pick(entity: HassEntity) {
    this.open = false;
    this.query = "";
    this.dispatchEvent(new CustomEvent("value-changed", { detail: entity.entity_id }));
  }

  private keydown(e: KeyboardEvent, results: HassEntity[]) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.open = true;
      const step = e.key === "ArrowDown" ? 1 : -1;
      this.active = Math.max(0, Math.min(results.length - 1, this.active + step));
      this.renderRoot.querySelector(`[data-index="${this.active}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && this.open && results[this.active]) {
      e.preventDefault();
      this.pick(results[this.active]);
    } else if (e.key === "Escape") {
      this.open = false;
    }
  }

  render() {
    const current = this.hass.states[this.value];
    const results = this.open ? this.results() : [];
    return html`
      <input
        .value=${this.open ? this.query : current ? `${this.name(current)} (${this.value})` : this.value}
        placeholder=${this.placeholder}
        @focus=${() => ((this.open = true), (this.query = ""), (this.active = 0))}
        @blur=${() => (this.open = false)}
        @input=${(e: Event) => ((this.query = (e.target as HTMLInputElement).value), (this.active = 0), (this.open = true))}
        @keydown=${(e: KeyboardEvent) => this.keydown(e, results)}
      />
      ${this.open
        ? html`<ul class="results">
            ${results.length
              ? results.map(
                  (s, i) => html`<li
                    data-index=${i}
                    class=${i === this.active ? "active" : ""}
                    @mousedown=${(e: Event) => (e.preventDefault(), this.pick(s))}
                    @mouseenter=${() => (this.active = i)}
                  >
                    <span class="name">${this.name(s)}</span>
                    <span class="id">${s.entity_id}</span>
                  </li>`,
                )
              : html`<li class="none">
                  ${this.integration === "music_assistant"
                    ? "No Music Assistant players found. Playlists need Music Assistant."
                    : "No matching entities"}
                </li>`}
          </ul>`
        : nothing}
    `;
  }

  static styles = css`
    :host {
      display: block;
      position: relative;
    }
    input {
      box-sizing: border-box;
      width: 100%;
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
    .results {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 10;
      max-height: 320px;
      overflow-y: auto;
      margin: 0;
      padding: 4px;
      list-style: none;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }
    li {
      display: flex;
      flex-direction: column;
      padding: 6px 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    li.active {
      background: var(--secondary-background-color);
    }
    .name {
      color: var(--primary-text-color);
      font-weight: 500;
    }
    .id {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .none {
      color: var(--secondary-text-color);
      cursor: default;
    }
  `;
}

customElements.define("dial-entity-picker", EntityPicker);
