import { LitElement, css, html, nothing } from "lit";
import type { EditApp, Layout } from "./types";

const SIZE = 240;
const GLYPH = 34;

interface Drag {
  index: number;
  pointer: number;
  start: [number, number];
  at: [number, number];
  moved: boolean;
}

/** Live preview of the Dial's menu ring. Icons can be dragged to new slots. */
export class DialRing extends LitElement {
  static properties = {
    apps: { attribute: false },
    layout: { attribute: false },
    selected: { type: Number },
    scale: { type: Number },
    drag: { state: true },
  };

  declare apps: EditApp[];
  declare layout?: Layout;
  declare selected: number;
  declare scale: number;
  declare namesInCapitals: boolean;
  declare drag?: Drag;

  constructor() {
    super();
    this.apps = [];
    this.selected = 0;
    this.scale = 1.5;
  }

  private toDevice(e: PointerEvent): [number, number] {
    const box = this.renderRoot.querySelector(".screen")!.getBoundingClientRect();
    return [(e.clientX - box.left) / this.scale - SIZE / 2, (e.clientY - box.top) / this.scale - SIZE / 2];
  }

  private down(e: PointerEvent, index: number) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const at = this.toDevice(e);
    this.drag = { index, pointer: e.pointerId, start: at, at, moved: false };
  }

  private move(e: PointerEvent) {
    const drag = this.drag;
    if (!drag || e.pointerId !== drag.pointer || !this.layout) return;
    const at = this.toDevice(e);
    const moved = drag.moved || Math.hypot(at[0] - drag.start[0], at[1] - drag.start[1]) > 6;
    let index = drag.index;
    if (moved) {
      const distances = this.layout.points.map(([x, y]) => Math.hypot(at[0] - x, at[1] - y));
      const nearest = distances.indexOf(Math.min(...distances));
      if (nearest !== index) {
        this.dispatchEvent(new CustomEvent("reorder", { detail: { from: index, to: nearest } }));
        index = nearest;
      }
    }
    this.drag = { ...drag, index, at, moved };
  }

  private up(e: PointerEvent) {
    const drag = this.drag;
    if (!drag || e.pointerId !== drag.pointer) return;
    this.drag = undefined;
    if (!drag.moved) this.dispatchEvent(new CustomEvent("select", { detail: drag.index }));
  }

  render() {
    const s = this.scale;
    const layout = this.layout;
    const label = this.apps[this.selected]?.label || "";
    return html`
      <div class="screen" style="width:${SIZE * s}px;height:${SIZE * s}px">
        ${layout
          ? this.apps.map((app, i) => {
              const dragging = this.drag?.moved && this.drag.index === i;
              const [x, y] = dragging ? this.drag!.at : layout.points[i];
              const size = layout.size * s;
              return html`<div
                class="icon ${i === this.selected ? "on" : ""} ${dragging ? "dragging" : ""}"
                style="width:${size}px;height:${size}px;left:${(SIZE / 2 + x) * s - size / 2}px;top:${(SIZE / 2 + y) * s -
                size / 2}px;background:${app.colour};border-width:${i === this.selected ? 4 * s : 0}px;--mdc-icon-size:${GLYPH * s}px"
                @pointerdown=${(e: PointerEvent) => this.down(e, i)}
                @pointermove=${this.move}
                @pointerup=${this.up}
                @pointercancel=${this.up}
                title=${app.label || app.entity}
              >
                <ha-icon .icon=${app.icon}></ha-icon>
              </div>`;
            })
          : nothing}
        <div class="label" style="top:${(SIZE / 2 + (layout?.label_y ?? 28)) * s}px;font-size:${22 * s}px">
          ${this.namesInCapitals ? label.toUpperCase() : label}
        </div>
        ${this.apps.length ? nothing : html`<div class="empty">Add an entity to start</div>`}
      </div>
    `;
  }

  static styles = css`
    .screen {
      position: relative;
      border-radius: 50%;
      background: #000;
      box-shadow:
        0 0 0 10px #2b2b2b,
        0 0 0 12px #555,
        0 8px 30px rgba(0, 0, 0, 0.5);
      overflow: hidden;
      touch-action: none;
      user-select: none;
    }
    .icon {
      position: absolute;
      box-sizing: border-box;
      border-radius: 50%;
      border: 0 solid #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      opacity: 0.5;
      cursor: grab;
      transition:
        left 0.15s,
        top 0.15s,
        opacity 0.15s;
    }
    .icon.on {
      opacity: 1;
    }
    .icon.dragging {
      transition: none;
      cursor: grabbing;
      opacity: 1;
      z-index: 1;
    }
    .label {
      position: absolute;
      left: 0;
      right: 0;
      transform: translateY(-50%);
      text-align: center;
      color: #f2e6b8;
      font-family: "Space Mono", ui-monospace, monospace;
      font-weight: 700;
      white-space: nowrap;
      pointer-events: none;
    }
    .empty {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #888;
      font-size: 14px;
    }
  `;
}

customElements.define("dial-ring", DialRing);
