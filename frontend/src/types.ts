export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

export interface Hass {
  states: Record<string, HassEntity>;
  entities: Record<string, { platform?: string }>;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  fetchWithAuth(path: string, init?: RequestInit): Promise<Response>;
  localize(key: string, ...args: unknown[]): string;
  loadBackendTranslation(category: string, integration?: string): Promise<unknown>;
  connection: {
    subscribeMessage<T>(callback: (event: T) => void, msg: Record<string, unknown>): Promise<() => void>;
  };
}

export interface InstallEvent {
  stage?: "compiling" | "uploading" | "done" | "failed";
  progress?: number;
  line?: string;
  error?: string;
}

export interface Install {
  stage: "saving" | "compiling" | "uploading" | "done" | "failed";
  progress?: number;
  error?: string;
  log: string[];
  hidden?: boolean;
}

export interface Playlist {
  name: string;
  uri: string;
}

export interface StoredApp {
  key: string;
  type: string;
  entity: string;
  label: string;
  icon: string;
  colour: string;
  playlists?: Playlist[];
}

export interface StoredVoice {
  satellite: string;
  colour: string;
  frames: number;
  animation?: string;
  gif?: string;
}

export interface Dial {
  dial_id: string;
  title: string;
  name: string;
  board: string;
  apps: StoredApp[];
  voice: StoredVoice | null;
  screen: Screen;
}

export interface Screen {
  brightness: number;
  idle_after: number;
  idle_brightness: number;
  now_playing_after: number;
}

export interface Layout {
  points: [number, number][];
  size: number;
  label_y: number;
}

export interface Meta {
  types: Record<string, { domains: string[]; integration?: string; icon: string; colour: string; holds?: boolean }>;
  domain_types: Record<string, string>;
  max_apps: number;
  max_frames: number;
  layouts: Record<string, Layout>;
  boards: Record<string, string>;
  voice_colour: string;
  names_in_capitals: boolean;
  can_install: boolean;
}

export interface EditApp {
  key?: string;
  type: string;
  entity: string;
  label: string;
  icon: string;
  colour: string;
  playlists: string[];
  styled?: boolean;
}

export interface EditVoice {
  enabled: boolean;
  satellite: string;
  colour: string;
  frames: number;
  customAnimation: boolean;
  animation?: string;
  animationName?: string;
  previewUrl?: string;
  storedUrl?: string;
  reset: boolean;
}

export type Errors = Record<string, Record<string, string> | string>;
