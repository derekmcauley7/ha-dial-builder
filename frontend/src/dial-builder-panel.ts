import { LitElement, css, html, nothing } from "lit";
import "./dial-ring";
import "./entity-picker";
import "./icon-picker";
import type {
  Dial,
  EditApp,
  EditVoice,
  Errors,
  Hass,
  Install,
  InstallEvent,
  Meta,
  Playlist,
  Screen,
  StoredApp,
  StoredVoice,
} from "./types";

const DOMAIN = "dial_builder";

const INSTALL_ERRORS: Record<string, string> = {
  no_dashboard: "ESPHome Builder isn't linked to Home Assistant, so install from ESPHome Builder instead.",
  already_installing: "This Dial is already being installed.",
  not_in_dashboard:
    "ESPHome Builder doesn't list this Dial. Check that Dial Builder writes to ESPHome Builder's folder.",
  compile_failed: "Compiling failed. The log below shows why.",
  upload_failed:
    "The Dial didn't take the update. Check it's on and connected to Wi-Fi. A new Dial needs its first install over USB from ESPHome Builder.",
};
const MAX_LOG = 400;
const NOW_PLAYING_CHOICES: [number, string][] = [
  [0, "Never"],
  [5, "5 seconds"],
  [10, "10 seconds"],
  [20, "20 seconds"],
  [30, "30 seconds"],
  [60, "1 minute"],
  [120, "2 minutes"],
  [300, "5 minutes"],
];
const IDLE_CHOICES: [number, string][] = [
  [0, "Never"],
  [15, "15 seconds"],
  [30, "30 seconds"],
  [60, "1 minute"],
  [120, "2 minutes"],
  [300, "5 minutes"],
  [600, "10 minutes"],
];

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
    deleting: { state: true },
    install: { state: true },
    screen: { state: true },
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
  declare deleting?: { deleteFiles: boolean; busy: boolean };
  declare install?: Install;
  declare screen?: Screen;
  private unsubscribe?: () => void;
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
    const log = this.renderRoot.querySelector(".log");
    if (log) log.scrollTop = log.scrollHeight;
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
    this.screen = { ...dial.screen };
    if (this.voice.customAnimation) this.loadStoredAnimation(dial);
    this.selected = 0;
    this.errors = {};
    this.dirty = false;
    this.message = "";
    if (dial.apps.some((a) => a.type === "media")) this.loadPlaylists();
  }

  private async loadStoredAnimation(dial: Dial) {
    const { path } = await this.hass.callWS<{ path: string }>({
      type: "auth/sign_path",
      path: `/api/dial_builder/animation/${dial.dial_id}?v=${dial.voice?.animation}`,
      expires: 3600,
    });
    if (this.current === dial.dial_id && this.voice) this.voice = { ...this.voice, storedUrl: path };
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
    this.updateVoice({ animation: file_id, animationName: file.name, previewUrl: URL.createObjectURL(file), reset: false });
  }

  private async save(): Promise<boolean> {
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
        screen: this.screen,
      });
      if (result.errors) {
        this.errors = result.errors;
        const first = Object.keys(result.errors).find((k) => /^\d+$/.test(k));
        if (first !== undefined) this.selected = Number(first);
        return false;
      }
      const dial = this.dials.find((d) => d.dial_id === this.current)!;
      dial.apps = result.apps!;
      dial.voice = result.voice ?? null;
      dial.screen = { ...this.screen! };
      this.open(dial);
      this.message = this.meta!.can_install
        ? "Config written. Choose Install on Dial to put it on the Dial."
        : "Config written. Install it from ESPHome Builder.";
      return true;
    } catch (err: any) {
      this.errors = { base: err?.message || String(err) };
      return false;
    } finally {
      this.saving = false;
    }
  }

  private duplicate() {
    if (this.dirty && !confirm("Discard unsaved changes to this Dial?")) return;
    const source = this.dials.find((d) => d.dial_id === this.current)!;
    this.createForm = { friendly_name: `${source.title} copy`, copy_from: source.dial_id };
    this.errors = {};
    this.creating = true;
  }

  private async create() {
    const form = this.createForm;
    const result = await this.hass.callWS<{ dial_id?: string; errors?: Record<string, string> }>({
      type: "dial_builder/create",
      friendly_name: form.friendly_name || "",
      ...(form.api_key ? { api_key: form.api_key } : {}),
      ...(form.copy_from ? { copy_from: form.copy_from } : { board: form.board || "m5dial" }),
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

  private async startInstall() {
    this.install = { stage: "saving", log: [] };
    if (this.dirty && !(await this.save())) {
      this.install = undefined;
      return;
    }
    this.message = "";
    this.install = { stage: "compiling", log: [] };
    this.unsubscribe = await this.hass.connection.subscribeMessage<InstallEvent>(
      (event) => this.onInstallEvent(event),
      { type: "dial_builder/install", dial_id: this.current },
    );
  }

  private onInstallEvent(event: InstallEvent) {
    if (!this.install) return;
    const install = { ...this.install };
    if (event.line !== undefined) install.log = [...install.log, ...event.line.split(/\r?\n|\r/)].slice(-MAX_LOG);
    if (event.stage) install.stage = event.stage;
    if (event.progress !== undefined) install.progress = event.progress;
    if (event.error) install.error = event.error;
    this.install = install;
    if (event.stage === "done" || event.stage === "failed") this.stopListening();
  }

  private stopListening() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.stopListening();
  }

  private renderInstall() {
    const install = this.install;
    const dial = this.dials.find((d) => d.dial_id === this.current);
    if (!install || install.hidden || !dial) return nothing;
    const running = install.stage !== "done" && install.stage !== "failed";
    const status = {
      saving: "Saving the config…",
      compiling: "Compiling the firmware. This can take a few minutes, longer the first time.",
      uploading: `Sending it to the Dial over Wi-Fi… ${install.progress ?? 0}%`,
      done: "Installed. The Dial is restarting with the new config.",
      failed: INSTALL_ERRORS[install.error ?? ""] ?? `Install failed (${install.error}).`,
    }[install.stage];
    return html`<div class="scrim">
      <div class="dialog install" role="dialog" aria-modal="true">
        <h2>Install on ${dial.title}</h2>
        <p class=${install.stage === "failed" ? "error" : install.stage === "done" ? "ok" : ""}>${status}</p>
        ${running
          ? html`<div class="bar">
              <span
                class=${install.stage === "uploading" ? "" : "busy"}
                style=${install.stage === "uploading" ? `width: ${install.progress ?? 0}%` : ""}
              ></span>
            </div>`
          : nothing}
        ${install.log.length
          ? html`<details ?open=${install.stage === "failed"}>
              <summary>Log</summary>
              <pre class="log">${install.log.join("\n")}</pre>
            </details>`
          : nothing}
        <div class="actions">
          <button
            class="${running ? "secondary" : "primary"}"
            @click=${() => (this.install = running ? { ...install, hidden: true } : undefined)}
          >
            ${running ? "Hide" : "Close"}
          </button>
        </div>
        ${running ? html`<p class="small">Hiding this doesn't stop the install.</p>` : nothing}
      </div>
    </div>`;
  }

  private async deleteDial() {
    this.deleting = { ...this.deleting!, busy: true };
    await this.hass.callWS({ type: "dial_builder/delete", dial_id: this.current, delete_files: this.deleting.deleteFiles });
    this.deleting = undefined;
    this.current = undefined;
    this.dirty = false;
    await this.load();
  }

  private renderDelete() {
    const dial = this.dials.find((d) => d.dial_id === this.current);
    if (!this.deleting || !dial) return nothing;
    return html`<div class="scrim" @click=${() => !this.deleting?.busy && (this.deleting = undefined)}>
      <div class="dialog" role="alertdialog" aria-modal="true" @click=${(e: Event) => e.stopPropagation()}>
        <h2>Delete ${dial.title}?</h2>
        <p>
          This removes the Dial from Dial Builder. The Dial itself keeps running its current firmware until you install
          something else on it.
        </p>
        <label class="check">
          <input
            type="checkbox"
            .checked=${this.deleting.deleteFiles}
            @change=${(e: Event) =>
              (this.deleting = { ...this.deleting!, deleteFiles: (e.target as HTMLInputElement).checked })}
          />
          Also delete its ESPHome files (${dial.name}.yaml and dial_builder/${dial.name}/, including custom.yaml)
        </label>
        <div class="actions">
          <button class="secondary" ?disabled=${this.deleting.busy} @click=${() => (this.deleting = undefined)}>
            Cancel
          </button>
          <button class="danger" ?disabled=${this.deleting.busy} @click=${this.deleteDial}>
            ${this.deleting.busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>`;
  }

  private error(code: string, scope = "config_subentries.dial"): string {
    if (code === "required") return "Choose an entity.";
    if (code === "upload_failed") return "The upload failed.";
    return this.t(`${scope}.error.${code}`, code);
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
        ${!this.creating && this.current
          ? html`<button class="link duplicate" @click=${this.duplicate}>
                <ha-icon icon="mdi:content-copy"></ha-icon> Duplicate
              </button>
              <button class="link delete" @click=${() => (this.deleting = { deleteFiles: false, busy: false })}>
                <ha-icon icon="mdi:delete-outline"></ha-icon> Delete Dial
              </button>`
          : nothing}
      </div>
      ${this.renderDelete()} ${this.renderInstall()}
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
      ${this.dials.length
        ? html`<label>
            Start from
            <select
              .value=${form.copy_from || ""}
              @change=${(e: Event) => (this.createForm = { ...form, copy_from: (e.target as HTMLSelectElement).value })}
            >
              <option value="">An empty Dial</option>
              ${this.dials.map(
                (d) =>
                  html`<option value=${d.dial_id} ?selected=${d.dial_id === form.copy_from}>
                    A copy of ${d.title}
                  </option>`,
              )}
            </select>
          </label>`
        : nothing}
      ${form.copy_from
        ? nothing
        : html`<label>
            Hardware
            <select
              @change=${(e: Event) => (this.createForm = { ...form, board: (e.target as HTMLSelectElement).value })}
            >
              ${Object.entries(this.meta!.boards).map(
                ([id, label]) =>
                  html`<option value=${id} ?selected=${id === (form.board || "m5dial")}>${label}</option>`,
              )}
            </select>
          </label>`}
      ${errors.board ? html`<p class="error">${this.error(errors.board)}</p>` : nothing}
      <details>
        <summary>API key</summary>
        ${field("api_key", "API key secret name", "generated for you")}
        <p class="hint">${this.t("config_subentries.dial.step.user.data_description.api_key", "")}</p>
      </details>
      ${errors.base ? html`<p class="error">${this.error(errors.base)}</p>` : nothing}
      <div class="actions">
        ${this.dials.length
          ? html`<button
              class="secondary"
              @click=${() => {
                this.creating = false;
                this.createForm = {};
              }}
            >
              Cancel
            </button>`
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
            .namesInCapitals=${this.meta!.names_in_capitals}
            @select=${(e: CustomEvent) => (this.selected = e.detail)}
            @reorder=${(e: CustomEvent) => this.moveApp(e.detail.from, e.detail.to)}
          ></dial-ring>
          <p class="hint">Drag icons around the ring to change the order. Click one to edit it.</p>
          <p class="hint">Hardware: ${this.meta!.boards[this.dials.find((d) => d.dial_id === this.current)?.board ?? ""]}</p>
        </div>
        <div class="side">
          ${this.renderList()} ${this.apps[this.selected] ? this.renderEditor() : nothing} ${this.renderVoice()}
          ${this.renderScreen()}
        </div>
      </div>
      <div class="savebar">
        ${base ? html`<span class="error">${this.error(base)}</span>` : nothing}
        ${this.message ? html`<span class="ok">${this.message}</span>` : nothing}
        <button
          class=${this.meta!.can_install ? "secondary" : "primary"}
          ?disabled=${!this.dirty || this.saving}
          @click=${this.save}
        >
          ${this.saving ? "Saving…" : "Save and write config"}
        </button>
        ${this.meta!.can_install
          ? this.install?.hidden
            ? html`<button class="primary" @click=${() => (this.install = { ...this.install!, hidden: false })}>
                Installing… show progress
              </button>`
            : html`<button class="primary" ?disabled=${this.saving || !!this.install} @click=${this.startInstall}>
                ${this.dirty ? "Save and install on Dial" : "Install on Dial"}
              </button>`
          : nothing}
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
            <span class="name">${a.label || this.hass.states[a.entity]?.attributes.friendly_name || a.entity || "New entity"}</span>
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
        <dial-entity-picker
          .hass=${this.hass}
          .domains=${this.meta!.types[app.type]?.domains || Object.keys(this.meta!.domain_types)}
          .integration=${this.meta!.types[app.type]?.integration}
          .value=${app.entity}
          @value-changed=${(e: CustomEvent) => this.chooseEntity(e.detail)}
        ></dial-entity-picker>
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
          <dial-icon-picker
            .hass=${this.hass}
            .value=${app.icon}
            @value-changed=${(e: CustomEvent) => this.updateApp({ icon: e.detail, styled: true })}
          ></dial-icon-picker>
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

  private updateScreen(changes: Partial<Screen>) {
    const screen = { ...this.screen!, ...changes };
    screen.idle_brightness = Math.min(screen.idle_brightness, screen.brightness);
    this.screen = screen;
    this.change();
  }

  private renderScreen() {
    const screen = this.screen!;
    const slider = (label: string, key: "brightness" | "idle_brightness", min: number, max: number) => html`
      <label>
        ${label}: ${screen[key] ? `${screen[key]}%` : "Off"}
        <input
          type="range"
          min=${min}
          max=${max}
          step="5"
          .value=${String(screen[key])}
          @input=${(e: Event) => this.updateScreen({ [key]: Number((e.target as HTMLInputElement).value) })}
        />
      </label>
    `;
    const choose = (label: string, key: "idle_after" | "now_playing_after", choices: [number, string][]) => html`
      <label>
        ${label}
        <select @change=${(e: Event) => this.updateScreen({ [key]: Number((e.target as HTMLSelectElement).value) })}>
          ${choices.map(([value, text]) => html`<option value=${value} ?selected=${value === screen[key]}>${text}</option>`)}
        </select>
      </label>
    `;
    return html`<div class="card">
      <h2>Screen</h2>
      ${slider("Brightness", "brightness", 10, 100)}
      ${this.apps.some((a) => a.type === "media")
        ? html`${choose("While music plays, show it again after", "now_playing_after", NOW_PLAYING_CHOICES)}
            <p class="hint">How long the Dial waits after you last touch it before going back to the playing track.</p>`
        : nothing}
      ${choose("When idle, dim after", "idle_after", IDLE_CHOICES)}
      ${screen.idle_after
        ? html`${slider("Idle brightness", "idle_brightness", 0, screen.brightness)}
            <p class="hint">
              Turning the dial, pressing the button or touching the screen wakes it. That first touch only wakes the
              screen, so nothing gets pressed by accident.
            </p>`
        : nothing}
      <p class="hint">
        These settings are also entities on the Dial's device page in Home Assistant, with a Wake screen button, so
        automations can change them. After a restart the Dial goes back to the values set here.
      </p>
    </div>`;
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
              <dial-entity-picker
                .hass=${this.hass}
                .domains=${["assist_satellite"]}
                .value=${voice.satellite}
                @value-changed=${(e: CustomEvent) => this.updateVoice({ satellite: e.detail })}
              ></dial-entity-picker>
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
            <div class="animation">
              <div class="anim-preview">
                ${!voice.reset && (voice.previewUrl || voice.storedUrl)
                  ? html`<img src=${voice.previewUrl || voice.storedUrl} alt="Voice animation" />`
                  : html`<ha-icon icon="mdi:animation-play-outline"></ha-icon>`}
              </div>
              <div class="animation-info">
                <span>
                  ${voice.animationName && !voice.reset
                    ? html`${voice.animationName} <span class="hint">(not saved yet)</span>`
                    : voice.customAnimation && !voice.reset
                      ? "Your uploaded animation"
                      : voice.reset
                        ? html`Default animation <span class="hint">(not saved yet)</span>`
                        : "Default animation (pulsing rings)"}
                </span>
                <div class="actions-row">
                  <label class="file-button">
                    ${voice.customAnimation || voice.animationName ? "Replace animation" : "Upload animation"}
                    <input
                      type="file"
                      accept=".gif,image/gif"
                      hidden
                      @change=${(e: Event) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) this.uploadGif(file);
                      }}
                    />
                  </label>
                  ${(voice.customAnimation || voice.animationName) && !voice.reset
                    ? html`<button
                        class="secondary"
                        @click=${() =>
                          this.updateVoice({ reset: true, animation: undefined, animationName: undefined, previewUrl: undefined })}
                      >
                        Use default
                      </button>`
                    : nothing}
                </div>
                ${errors.animation ? html`<span class="error">${this.error(errors.animation)}</span>` : nothing}
              </div>
            </div>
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
    .link {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: none;
      cursor: pointer;
      font: inherit;
      --mdc-icon-size: 20px;
    }
    .duplicate {
      margin-left: auto;
      color: var(--primary-color);
    }
    .delete {
      color: var(--error-color);
    }
    button.danger {
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--error-color);
      background: var(--error-color);
      color: #fff;
    }
    .scrim {
      position: fixed;
      inset: 0;
      z-index: 20;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .dialog {
      max-width: 460px;
      background: var(--card-background-color);
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
    }
    .dialog h2 {
      font-size: 20px;
    }
    .dialog p {
      color: var(--secondary-text-color);
      line-height: 1.5;
    }
    .dialog.install {
      width: 560px;
      max-width: 100%;
      box-sizing: border-box;
    }
    .bar {
      height: 6px;
      border-radius: 3px;
      background: var(--divider-color);
      overflow: hidden;
      margin: 8px 0 16px;
    }
    .bar span {
      display: block;
      height: 100%;
      background: var(--primary-color);
      transition: width 0.3s;
    }
    .bar span.busy {
      width: 30%;
      animation: slide 1.4s ease-in-out infinite;
    }
    @keyframes slide {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(340%);
      }
    }
    .log {
      max-height: 240px;
      overflow: auto;
      font-size: 11px;
      line-height: 1.4;
      background: var(--primary-background-color);
      border-radius: 8px;
      padding: 8px;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .small {
      font-size: 12px;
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
    input:not([type="checkbox"]):not([type="color"]):not([type="range"]):not([type="file"]),
    select {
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
    .animation {
      display: flex;
      gap: 16px;
      align-items: center;
    }
    .anim-preview {
      flex: 0 0 auto;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      color: var(--secondary-text-color);
      --mdc-icon-size: 40px;
    }
    .anim-preview img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .animation-info {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .actions-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .file-button {
      display: inline-block;
      margin: 0;
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--primary-color);
      color: var(--primary-color);
      cursor: pointer;
      font-size: inherit;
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
