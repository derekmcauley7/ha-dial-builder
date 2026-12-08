import { LitElement, css, html, nothing } from "lit";
import "./dial-ring";
import type { Dial, EditApp, EditVoice, Errors, Hass, Meta, Playlist, StoredApp, StoredVoice } from "./types";

const DOMAIN = "dial_builder";

const toHash = (colour: string) => "#" + colour.replace(/^0x/i, "").toLowerCase();

function toEdit(app: StoredApp): EditApp {
  return {
    styled: true,
    key: app.key,
    type: app.type,
    entity: app.entity,
    label: app.label,
    icon: app.icon,
    colour: toHash(app.colour),
    playlists: (app.playlists || []).map((p) => p.uri),
  };
}

function toEditVoice(voice: StoredVoice | null, meta: Meta): EditVoice {
  return {
    enabled: !!voice,
    satellite: voice?.satellite || "",
    colour: toHash(voice?.colour || meta.voice_colour),
    frames: voice?.frames || 24,
    customAnimation: !!voice?.animation && voice.gif !== "default",
    reset: false,
  };
}

class DialBuilderPanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    dials: { state: true },
    meta: { state: true },
    current: { state: true },
    apps: { state: true },
    voice: { state: true },
    selected: { state: true },
    errors: { state: true },
    dirty: { state: true },
    saving: { state: true },
    message: { state: true },
    playlists: { state: true },
    creating: { state: true },
    picking: { state: true },
    createForm: { state: true },
  };

  declare hass: Hass;
  declare narrow: boolean;
  declare dials: Dial[];
  declare meta?: Meta;
  declare current?: string;
  declare apps: EditApp[];
  declare voice?: EditVoice;
  declare selected: number;
  declare errors: Errors;
  declare dirty: boolean;
  declare saving: boolean;
  declare message: string;
  declare playlists?: Playlist[] | null;
  declare creating: boolean;
  declare picking: boolean;
  declare createForm: Record<string, string>;
  private loaded = false;

  constructor() {
    super();
    this.dials = [];
    this.apps = [];
    this.selected = 0;
    this.errors = {};
    this.dirty = false;
    this.saving = false;
    this.message = "";
    this.creating = false;
    this.picking = false;
    this.createForm = {};
  }

  updated() {
    if (this.hass && !this.loaded) {
      this.loaded = true;
      Promise.all(["config_subentries", "selector"].map((c) => this.hass.loadBackendTranslation(c, DOMAIN))).then(
        () => this.requestUpdate(),
      );
      this.load();
    }
  }

  private t(path: string, fallback: string): string {
    return this.hass.localize(`component.${DOMAIN}.${path}`) || fallback;
  }

  private async load(select?: string) {
    const { dials, meta } = await this.hass.callWS<{ dials: Dial[]; meta: Meta }>({ type: "dial_builder/list" });
    this.dials = dials;
    this.meta = meta;
    const target = dials.find((d) => d.dial_id === (select || this.current)) || dials[0];
    if (target) this.open(target);
    else this.creating = true;
  }

  private open(dial: Dial) {
    this.current = dial.dial_id;
    this.apps = dial.apps.map(toEdit);
    this.voice = toEditVoice(dial.voice, this.meta!);
    this.selected = 0;
    this.errors = {};
    this.dirty = false;
    this.message = "";
    if (dial.apps.some((a) => a.type === "media")) this.loadPlaylists();
  }

  private switchTo(dial: Dial) {
    if (dial.dial_id === this.current) return;
    if (this.dirty && !confirm("Discard unsaved changes to this Dial?")) return;
    this.creating = false;
    this.open(dial);
  }

  private async loadPlaylists() {
    if (this.playlists !== undefined) return;
    this.playlists = null;
    this.playlists = (await this.hass.callWS<{ playlists: Playlist[] | null }>({ type: "dial_builder/playlists" }))
      .playlists;
  }

  private change() {
    this.dirty = true;
    this.message = "";
  }

  private addApp(type: string) {
    const meta = this.meta!.types[type];
    this.apps = [...this.apps, { type, entity: "", label: "", icon: meta.icon, colour: toHash(meta.colour), playlists: [] }];
    this.selected = this.apps.length - 1;
    this.picking = false;
    if (type === "media") this.loadPlaylists();
    this.change();
  }

  private chooseEntity(entity: string) {
    const app = this.apps[this.selected];
    const type = this.meta!.domain_types[entity.split(".")[0]] || "";
    const patch: Partial<EditApp> = { entity, type };
    if (type && (!app.styled || type !== app.type)) {
      const meta = this.meta!.types[type];
      patch.icon = this.hass.states[entity]?.attributes.icon || meta.icon;
      patch.colour = toHash(meta.colour);
    }
    if (type === "media") this.loadPlaylists();
    this.updateApp(patch);
  }

  private updateApp(patch: Partial<EditApp>) {
    this.apps = this.apps.map((a, i) => (i === this.selected ? { ...a, ...patch } : a));
    this.change();
  }

  private removeApp(index: number) {
    this.apps = this.apps.filter((_, i) => i !== index);
    this.selected = Math.max(0, Math.min(this.selected, this.apps.length - 1));
    this.change();
  }

  private moveApp(from: number, to: number) {
    if (from === to || to < 0 || to >= this.apps.length) return;
    const apps = [...this.apps];
    apps.splice(to, 0, apps.splice(from, 1)[0]);
    this.apps = apps;
    if (this.selected === from) this.selected = to;
    else if (from < this.selected && to >= this.selected) this.selected -= 1;
    else if (from > this.selected && to <= this.selected) this.selected += 1;
    this.change();
  }

  private updateVoice(patch: Partial<EditVoice>) {
    this.voice = { ...this.voice!, ...patch };
    this.change();
  }

  private async uploadGif(file: File) {
    const body = new FormData();
    body.append("file", file);
    const response = await this.hass.fetchWithAuth("/api/file_upload", { method: "POST", body });
    if (!response.ok) {
      this.errors = { ...this.errors, voice: { animation: "upload_failed" } };
      return;
    }
    const { file_id } = await response.json();
    this.updateVoice({ animation: file_id, animationName: file.name, reset: false });
  }

  private async save() {
    const voice = this.voice!;
    this.saving = true;
    try {
      const result = await this.hass.callWS<{ errors?: Errors; apps?: StoredApp[]; voice?: StoredVoice | null }>({
        type: "dial_builder/save",
        dial_id: this.current,
        apps: this.apps.map(({ styled, ...a }) => ({ ...a, playlists: a.type === "media" ? a.playlists : undefined })),
        voice: voice.enabled
          ? {
              satellite: voice.satellite,
              colour: voice.colour,
              frames: voice.frames,
              animation: voice.animation,
              reset_animation: voice.reset,
            }
          : null,
      });
      if (result.errors) {
        this.errors = result.errors;
        const first = Object.keys(result.errors).find((k) => /^\d+$/.test(k));
        if (first !== undefined) this.selected = Number(first);
        return;
      }
      const dial = this.dials.find((d) => d.dial_id === this.current)!;
      dial.apps = result.apps!;
      dial.voice = result.voice ?? null;
      this.open(dial);
      this.message = "Config written. Install it from ESPHome Builder.";
    } catch (err: any) {
      this.errors = { base: err?.message || String(err) };
    } finally {
      this.saving = false;
    }
  }

  private async create() {
    const form = this.createForm;
    const result = await this.hass.callWS<{ dial_id?: string; errors?: Record<string, string> }>({
      type: "dial_builder/create",
      friendly_name: form.friendly_name || "",
      ...(form.api_key ? { api_key: form.api_key } : {}),
    });
    if (result.errors) {
      this.errors = { create: result.errors };
      return;
    }
    this.creating = false;
    this.createForm = {};
    this.errors = {};
    await this.load(result.dial_id);
  }

  private error(code: string, scope = "config_subentries.dial"): string {
    if (code === "required") return "Choose an entity.";
    if (code === "upload_failed") return "The upload failed.";
    return this.t(`${scope}.error.${code}`, code);
  }

  private entities(domains: string[]) {
    return Object.values(this.hass.states)
      .filter((s) => domains.includes(s.entity_id.split(".")[0]))
      .sort((a, b) => a.entity_id.localeCompare(b.entity_id));
  }

  private entityList(id: string, domains: string[]) {
    return html`<datalist id=${id}>
      ${this.entities(domains).map(
        (s) => html`<option value=${s.entity_id}>${s.attributes.friendly_name || s.entity_id}</option>`,
      )}
    </datalist>`;
  }

  render() {
    if (!this.meta) return html`<div class="loading">Loading…</div>`;
    return html`
      <div class="toolbar">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Dial Builder</h1>
      </div>
      <div class="tabs">
        ${this.dials.map(
          (d) => html`<button
            class="tab ${!this.creating && d.dial_id === this.current ? "active" : ""}"
            @click=${() => this.switchTo(d)}
          >
            ${d.title}
          </button>`,
        )}
        <button class="tab add ${this.creating ? "active" : ""}" @click=${() => (this.creating = true)}>
          + New Dial
        </button>
      </div>
      ${this.creating ? this.renderCreate() : this.renderDial()}
    `;
  }

  private renderCreate() {
    const form = this.createForm;
    const errors = (this.errors.create || {}) as Record<string, string>;
    const field = (key: string, label: string, placeholder = "") => html`
      <label>
        ${label}
        <input
          .value=${form[key] || ""}
          placeholder=${placeholder}
          @input=${(e: Event) => (this.createForm = { ...form, [key]: (e.target as HTMLInputElement).value })}
        />
        ${errors[key] ? html`<span class="error">${this.error(errors[key])}</span>` : nothing}
      </label>
    `;
    return html`<div class="card narrow">
      <h2>New Dial</h2>
      ${field("friendly_name", "Name", "Kitchen Dial")}
      <p class="hint">${this.t("config_subentries.dial.step.user.data_description.friendly_name", "")}</p>
      <details>
        <summary>API key</summary>
        ${field("api_key", "API key secret name", "generated for you")}
        <p class="hint">${this.t("config_subentries.dial.step.user.data_description.api_key", "")}</p>
      </details>
      ${errors.base ? html`<p class="error">${this.error(errors.base)}</p>` : nothing}
      <div class="actions">
        ${this.dials.length
          ? html`<button class="secondary" @click=${() => (this.creating = false)}>Cancel</button>`
          : nothing}
        <button class="primary" ?disabled=${!form.friendly_name} @click=${this.create}>Create</button>
      </div>
    </div>`;
  }

  private renderDial() {
    const layout = this.apps.length ? this.meta!.layouts[String(this.apps.length)] : undefined;
    const base = this.errors.base as string | undefined;
    return html`
      <div class="layout">
        <div class="preview">
          <dial-ring
            .apps=${this.apps}
            .layout=${layout}
            .selected=${this.selected}
            .scale=${this.narrow ? 1.2 : 1.6}
            @select=${(e: CustomEvent) => (this.selected = e.detail)}
            @reorder=${(e: CustomEvent) => this.moveApp(e.detail.from, e.detail.to)}
          ></dial-ring>
          <p class="hint">Drag icons around the ring to change the order. Click one to edit it.</p>
        </div>
        <div class="side">
          ${this.renderList()} ${this.apps[this.selected] ? this.renderEditor() : nothing} ${this.renderVoice()}
        </div>
      </div>
      <div class="savebar">
        ${base ? html`<span class="error">${this.error(base)}</span>` : nothing}
        ${this.message ? html`<span class="ok">${this.message}</span>` : nothing}
        <button class="primary" ?disabled=${!this.dirty || this.saving} @click=${this.save}>
          ${this.saving ? "Saving…" : "Save and write config"}
        </button>
      </div>
    `;
  }

  private renderList() {
    const full = this.apps.length >= this.meta!.max_apps;
    return html`<div class="card">
      <h2>Entities</h2>
      <ol class="list">
        ${this.apps.map(
          (a, i) => html`<li
            class=${i === this.selected ? "selected" : ""}
            draggable="true"
            @dragstart=${(e: DragEvent) => e.dataTransfer!.setData("text/plain", String(i))}
            @dragover=${(e: DragEvent) => e.preventDefault()}
            @drop=${(e: DragEvent) => this.moveApp(Number(e.dataTransfer!.getData("text/plain")), i)}
            @click=${() => (this.selected = i)}
          >
            <span class="handle">⠿</span>
            <span class="swatch" style="background:${a.colour}"><ha-icon .icon=${a.icon}></ha-icon></span>
            <span class="name">${a.label || a.entity || "New entity"}</span>
            ${this.errors[String(i)] ? html`<span class="badge">!</span>` : nothing}
            <button class="icon-btn" title="Remove" @click=${(e: Event) => (e.stopPropagation(), this.removeApp(i))}>
              ✕
            </button>
          </li>`,
        )}
      </ol>
      ${this.picking
        ? html`<p class="hint">What do you want to add?</p>
            <div class="types">
              ${Object.entries(this.meta!.types).map(
                ([type, meta]) => html`<button class="type" @click=${() => this.addApp(type)}>
                  <span class="swatch" style="background:${toHash(meta.colour)}"><ha-icon .icon=${meta.icon}></ha-icon></span>
                  ${this.typeName(type)}
                </button>`,
              )}
            </div>
            <button class="secondary" @click=${() => (this.picking = false)}>Cancel</button>`
        : html`<button class="secondary" ?disabled=${full} @click=${() => (this.picking = true)}>+ Add entity</button>`}
    </div>`;
  }

  private typeName(type: string) {
    return this.t(`selector.app_type.options.${type}`, type);
  }

  private renderEditor() {
    const app = this.apps[this.selected];
    const errors = (this.errors[String(this.selected)] || {}) as Record<string, string>;
    const err = (key: string) =>
      errors[key] ? html`<span class="error">${this.error(errors[key])}</span>` : nothing;
    const unsupported = app.entity && !app.type;
    return html`<div class="card">
      <h2>${app.type ? this.typeName(app.type) : "New entity"}</h2>
      <label>
        Entity
        <input
          list="entities"
          .value=${app.entity}
          placeholder="Search by name or ID"
          @change=${(e: Event) => this.chooseEntity((e.target as HTMLInputElement).value.trim())}
        />
        ${this.entityList("entities", this.meta!.types[app.type]?.domains || Object.keys(this.meta!.domain_types))}
        ${unsupported ? html`<span class="error">${this.error("unsupported_entity")}</span>` : err("entity")}
      </label>
      ${this.meta!.types[app.type]?.holds
        ? html`<p class="hint">Long-press the Dial's screen to lock or unlock. A tap only shows a hint.</p>`
        : nothing}
      <label>
        Label
        <input
          .value=${app.label}
          placeholder=${this.hass.states[app.entity]?.attributes.friendly_name || ""}
          @input=${(e: Event) => this.updateApp({ label: (e.target as HTMLInputElement).value })}
        />
      </label>
      <div class="row">
        <label class="grow">
          Icon
          <span class="with-preview">
            <ha-icon .icon=${app.icon}></ha-icon>
            <input
              .value=${app.icon}
              @change=${(e: Event) => this.updateApp({ icon: (e.target as HTMLInputElement).value.trim(), styled: true })}
            />
          </span>
          ${err("icon")}
        </label>
        <label>
          Colour
          <input
            type="color"
            .value=${app.colour}
            @input=${(e: Event) => this.updateApp({ colour: (e.target as HTMLInputElement).value, styled: true })}
          />
        </label>
      </div>
      ${app.type === "media" ? this.renderPlaylists(app) : nothing}
    </div>`;
  }

  private renderPlaylists(app: EditApp) {
    if (this.playlists === null) return html`<p class="hint">Loading playlists…</p>`;
    if (!this.playlists?.length) return html`<p class="hint">Music Assistant playlists appear here when it is set up.</p>`;
    return html`<fieldset>
      <legend>Playlists</legend>
      <div class="playlists">
        ${this.playlists.map(
          (p) => html`<label class="check">
            <input
              type="checkbox"
              .checked=${app.playlists.includes(p.uri)}
              @change=${(e: Event) =>
                this.updateApp({
                  playlists: (e.target as HTMLInputElement).checked
                    ? [...app.playlists, p.uri]
                    : app.playlists.filter((u) => u !== p.uri),
                })}
            />
            ${p.name}
          </label>`,
        )}
      </div>
    </fieldset>`;
  }

  private renderVoice() {
    const voice = this.voice!;
    const errors = (this.errors.voice || {}) as Record<string, string>;
    return html`<div class="card">
      <h2>Voice screen</h2>
      <label class="check">
        <input
          type="checkbox"
          .checked=${voice.enabled}
          @change=${(e: Event) => this.updateVoice({ enabled: (e.target as HTMLInputElement).checked })}
        />
        Show an animation while the satellite listens, thinks and speaks
      </label>
      ${voice.enabled
        ? html`
            <label>
              Assist satellite
              <input
                list="satellites"
                .value=${voice.satellite}
                placeholder="assist_satellite.…"
                @change=${(e: Event) => this.updateVoice({ satellite: (e.target as HTMLInputElement).value.trim() })}
              />
              ${this.entityList("satellites", ["assist_satellite"])}
            </label>
            <div class="row">
              <label class="grow">
                Frames: ${voice.frames}
                <input
                  type="range"
                  min="4"
                  max=${this.meta!.max_frames}
                  .value=${String(voice.frames)}
                  @input=${(e: Event) => this.updateVoice({ frames: Number((e.target as HTMLInputElement).value) })}
                />
              </label>
              <label>
                Text colour
                <input
                  type="color"
                  .value=${voice.colour}
                  @input=${(e: Event) => this.updateVoice({ colour: (e.target as HTMLInputElement).value })}
                />
              </label>
            </div>
            <label>
              Animation (GIF)
              <input
                type="file"
                accept=".gif,image/gif"
                @change=${(e: Event) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) this.uploadGif(file);
                }}
              />
              <span class="hint">
                ${voice.animationName
                  ? `Will use ${voice.animationName}`
                  : voice.customAnimation && !voice.reset
                    ? "Using your uploaded animation"
                    : "Using the default animation"}
              </span>
              ${errors.animation ? html`<span class="error">${this.error(errors.animation)}</span>` : nothing}
            </label>
            ${voice.customAnimation || voice.animation
              ? html`<label class="check">
                  <input
                    type="checkbox"
                    .checked=${voice.reset}
                    @change=${(e: Event) =>
                      this.updateVoice({
                        reset: (e.target as HTMLInputElement).checked,
                        animation: undefined,
                        animationName: undefined,
                      })}
                  />
                  Use the default animation instead
                </label>`
              : nothing}
          `
        : nothing}
    </div>`;
  }

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--primary-background-color);
      color: var(--primary-text-color);
      font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif);
    }
    .toolbar {
      display: flex;
      align-items: center;
      height: var(--header-height, 56px);
      padding: 0 12px;
      background: var(--app-header-background-color, var(--primary-color));
      color: var(--app-header-text-color, #fff);
    }
    h1 {
      font-size: 20px;
      font-weight: 400;
      margin: 0 0 0 12px;
    }
    h2 {
      font-size: 16px;
      font-weight: 500;
      margin: 0 0 12px;
    }
    .tabs {
      display: flex;
      gap: 8px;
      padding: 12px 16px 0;
      flex-wrap: wrap;
    }
    .tab {
      border: 1px solid var(--divider-color);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      border-radius: 18px;
      padding: 6px 14px;
      cursor: pointer;
      font: inherit;
    }
    .tab.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .layout {
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
      padding: 16px 16px 96px;
      align-items: flex-start;
    }
    .preview {
      flex: 0 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px;
      position: sticky;
      top: 16px;
      max-width: 100%;
      box-sizing: border-box;
    }
    .preview .hint {
      text-align: center;
      max-width: 320px;
    }
    @media (max-width: 870px) {
      .preview {
        position: static;
        width: 100%;
        padding: 16px 0;
      }
    }
    .side {
      flex: 1 1 360px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      max-width: 640px;
    }
    .card {
      background: var(--card-background-color);
      border-radius: var(--ha-card-border-radius, 12px);
      border: 1px solid var(--divider-color);
      padding: 16px;
    }
    .card.narrow {
      max-width: 480px;
      margin: 16px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 12px;
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    label.check {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      color: var(--primary-text-color);
    }
    input:not([type="checkbox"]):not([type="color"]):not([type="range"]):not([type="file"]) {
      font: inherit;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px 10px;
    }
    input[type="color"] {
      width: 56px;
      height: 38px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: none;
      padding: 2px;
    }
    .row {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }
    .grow {
      flex: 1;
    }
    .with-preview {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .with-preview input {
      flex: 1;
    }
    .list {
      list-style: none;
      margin: 0 0 12px;
      padding: 0;
    }
    .list li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 8px;
      border-radius: 8px;
      cursor: pointer;
    }
    .list li.selected {
      background: var(--secondary-background-color);
    }
    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
    }
    .swatch {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      --mdc-icon-size: 20px;
    }
    .name {
      flex: 1;
    }
    .types {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    .type {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      text-align: left;
    }
    .type:hover {
      border-color: var(--primary-color);
    }
    .badge {
      color: var(--error-color);
      font-weight: 700;
    }
    button {
      font: inherit;
      cursor: pointer;
    }
    button.primary,
    button.secondary {
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--primary-color);
    }
    button.primary {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    button.secondary {
      background: none;
      color: var(--primary-color);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .icon-btn {
      background: none;
      border: none;
      color: var(--secondary-text-color);
    }
    fieldset {
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      padding: 8px 12px;
    }
    legend {
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    .playlists {
      max-height: 220px;
      overflow: auto;
    }
    .playlists label {
      margin-bottom: 4px;
    }
    .hint {
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    .error {
      color: var(--error-color);
      font-size: 13px;
    }
    .ok {
      color: var(--success-color, #43a047);
    }
    .savebar {
      position: fixed;
      bottom: 0;
      left: var(--mdc-drawer-width, 0);
      right: 0;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 16px;
      padding: 12px 24px;
      background: var(--card-background-color);
      border-top: 1px solid var(--divider-color);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }
    details summary {
      cursor: pointer;
      margin-bottom: 8px;
    }
    .loading {
      padding: 32px;
    }
  `;
}

customElements.define("dial-builder-panel", DialBuilderPanel);
