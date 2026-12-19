export type TabId = 'home' | 'worlds' | 'mods' | 'cosmetics' | 'apk';

export type WorldPreset = 'survival_islands' | 'skypvp_arena' | 'creative_flat';
export type GameMode = 'survival' | 'creative';
export type TimeMode = 'cycle' | 'day' | 'sunset' | 'night';
export type CrosshairStyle = 'cross' | 'dot' | 'circle' | 'tshape';
export type ModCategory = 'all' | 'hud' | 'pvp' | 'visual' | 'performance' | 'mobile';

export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Cobblestone = 4,
  OakLog = 5,
  OakPlanks = 6,
  OakLeaves = 7,
  Sand = 8,
  Sandstone = 9,
  Glass = 10,
  Glowstone = 11,
  DiamondOre = 12,
  GoldOre = 13,
  Bedrock = 14,
  Bricks = 15,
  Snow = 16,
  Obsidian = 17,
  Quartz = 18,
  Water = 19,
}

export interface BlockDef {
  id: BlockId;
  name: string;
  transparent?: boolean;
  liquid?: boolean;
  emissive?: boolean;
  solid: boolean;
  placeable: boolean;
  accentColor: string;
  breakTime: number;
}

export interface WorldSave {
  id: string;
  name: string;
  preset: WorldPreset;
  gameMode: GameMode;
  seed: number;
  versionLabel: string;
  thumbnail: string;
  lastPlayed: number;
  /** Compact delta map of edited blocks: "x,y,z" -> BlockId */
  edits: Record<string, number>;
  playerPos?: { x: number; y: number; z: number; yaw: number; pitch: number };
  waypoints: Waypoint[];
}

export interface Waypoint {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  color: string;
}

export type ModId =
  | 'fps'
  | 'cps'
  | 'keystrokes'
  | 'coordinates'
  | 'crosshair'
  | 'toggleSprint'
  | 'zoom'
  | 'fullbright'
  | 'dynamicFov'
  | 'timeChanger'
  | 'minimap'
  | 'reach'
  | 'waypoints'
  | 'touchControls';

export interface ModDefinition {
  id: ModId;
  name: string;
  category: Exclude<ModCategory, 'all'>;
  description: string;
  defaultEnabled: boolean;
}

export interface ClientSettings {
  username: string;
  selectedVersion: string;
  selectedCapeId: CapeId;
  selectedSkinId: SkinId;
  mods: Record<ModId, boolean>;
  hudOpacity: number;
  hudScale: number;
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairSize: number;
  zoomFov: number;
  baseFov: number;
  renderDistance: number;
  timeMode: TimeMode;
  sensitivity: number;
  touchSize: number;
  touchOpacity: number;
  soundEnabled: boolean;
  autoTouchDetect: boolean;
}

export type CapeId =
  | 'lunar_obsidian'
  | 'aurora_sky'
  | 'starlight_grid'
  | 'crimson_ember'
  | 'glacier_frost'
  | 'sovereign_gold';

export interface CapeDef {
  id: CapeId;
  name: string;
  subtitle: string;
  primary: string;
  secondary: string;
  accent: string;
}

export type SkinId = 'moon_runner' | 'emerald_scout' | 'arctic_builder' | 'ember_knight';

export interface SkinDef {
  id: SkinId;
  name: string;
  hair: string;
  skin: string;
  shirt: string;
  pants: string;
  accent: string;
}

export interface ProjectedWaypoint {
  id: string;
  name: string;
  color: string;
  distance: number;
  x: number;
  y: number;
  visible: boolean;
}

export interface HudTelemetry {
  fps: number;
  lmbCps: number;
  rmbCps: number;
  x: number;
  y: number;
  z: number;
  yawDeg: number;
  direction: string;
  reach: number | null;
  targetBlock: string | null;
  timeLabel: string;
  sprinting: boolean;
  flying: boolean;
  zooming: boolean;
  thirdPerson: boolean;
  health: number;
  hunger: number;
  keys: {
    w: boolean;
    a: boolean;
    s: boolean;
    d: boolean;
    space: boolean;
    lmb: boolean;
    rmb: boolean;
  };
  projectedWaypoints: ProjectedWaypoint[];
}

export interface ChatMessage {
  id: string;
  text: string;
  kind: 'system' | 'player' | 'error';
}
