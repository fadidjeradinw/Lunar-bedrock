import {
  BlockDef,
  BlockId,
  CapeDef,
  ClientSettings,
  ModDefinition,
  SkinDef,
  WorldPreset,
  WorldSave,
} from '../types/client';

export const HERO_BANNER_SRC = '/src/assets/images/hero_lunar_world_1797671178133.jpg';

export const WORLD_THUMBNAILS: Record<WorldPreset, string> = {
  survival_islands: '/src/assets/images/world_survival_islands_1797671178353.jpg',
  skypvp_arena: '/src/assets/images/world_skypvp_arena_1797671179204.jpg',
  creative_flat: '/src/assets/images/world_creative_flat_1797671178071.jpg',
};

export const VERSION_PROFILES = [
  { id: '1.21.50', label: 'Bedrock 1.21.50', channel: 'Stable · Recommended' },
  { id: '1.21.20', label: 'Bedrock 1.21.20', channel: 'Performance Build' },
  { id: '1.20.81', label: 'Bedrock 1.20.81', channel: 'Classic PvP Profile' },
];

export const BLOCK_DEFS: Record<BlockId, BlockDef> = {
  [BlockId.Air]: { id: BlockId.Air, name: 'Air', solid: false, placeable: false, transparent: true, accentColor: '#000000', breakTime: 0 },
  [BlockId.Grass]: { id: BlockId.Grass, name: 'Grass Block', solid: true, placeable: true, accentColor: '#58A83B', breakTime: 0.4 },
  [BlockId.Dirt]: { id: BlockId.Dirt, name: 'Dirt', solid: true, placeable: true, accentColor: '#8B5A2B', breakTime: 0.35 },
  [BlockId.Stone]: { id: BlockId.Stone, name: 'Stone', solid: true, placeable: true, accentColor: '#8A8F98', breakTime: 0.7 },
  [BlockId.Cobblestone]: { id: BlockId.Cobblestone, name: 'Cobblestone', solid: true, placeable: true, accentColor: '#76797F', breakTime: 0.75 },
  [BlockId.OakLog]: { id: BlockId.OakLog, name: 'Oak Log', solid: true, placeable: true, accentColor: '#6E4C2B', breakTime: 0.6 },
  [BlockId.OakPlanks]: { id: BlockId.OakPlanks, name: 'Oak Planks', solid: true, placeable: true, accentColor: '#B58952', breakTime: 0.5 },
  [BlockId.OakLeaves]: { id: BlockId.OakLeaves, name: 'Oak Leaves', solid: true, placeable: true, transparent: true, accentColor: '#3E822B', breakTime: 0.2 },
  [BlockId.Sand]: { id: BlockId.Sand, name: 'Sand', solid: true, placeable: true, accentColor: '#DBC88A', breakTime: 0.3 },
  [BlockId.Sandstone]: { id: BlockId.Sandstone, name: 'Sandstone', solid: true, placeable: true, accentColor: '#CEBA7C', breakTime: 0.6 },
  [BlockId.Glass]: { id: BlockId.Glass, name: 'Glass', solid: true, placeable: true, transparent: true, accentColor: '#B8E8FF', breakTime: 0.25 },
  [BlockId.Glowstone]: { id: BlockId.Glowstone, name: 'Glowstone', solid: true, placeable: true, emissive: true, accentColor: '#F5C963', breakTime: 0.35 },
  [BlockId.DiamondOre]: { id: BlockId.DiamondOre, name: 'Diamond Ore', solid: true, placeable: true, accentColor: '#4FE3E8', breakTime: 0.9 },
  [BlockId.GoldOre]: { id: BlockId.GoldOre, name: 'Gold Ore', solid: true, placeable: true, accentColor: '#F0C438', breakTime: 0.85 },
  [BlockId.Bedrock]: { id: BlockId.Bedrock, name: 'Bedrock', solid: true, placeable: false, accentColor: '#3E424A', breakTime: 99 },
  [BlockId.Bricks]: { id: BlockId.Bricks, name: 'Bricks', solid: true, placeable: true, accentColor: '#A14A3B', breakTime: 0.7 },
  [BlockId.Snow]: { id: BlockId.Snow, name: 'Snow Block', solid: true, placeable: true, accentColor: '#EEF5FA', breakTime: 0.25 },
  [BlockId.Obsidian]: { id: BlockId.Obsidian, name: 'Obsidian', solid: true, placeable: true, accentColor: '#29223B', breakTime: 1.4 },
  [BlockId.Quartz]: { id: BlockId.Quartz, name: 'Quartz Block', solid: true, placeable: true, accentColor: '#EDEAE2', breakTime: 0.6 },
  [BlockId.Water]: { id: BlockId.Water, name: 'Water', solid: false, liquid: true, transparent: true, placeable: false, accentColor: '#2D88D6', breakTime: 99 },
};

export const HOTBAR_BLOCKS: BlockId[] = [
  BlockId.Grass,
  BlockId.Cobblestone,
  BlockId.OakPlanks,
  BlockId.OakLog,
  BlockId.Glass,
  BlockId.Quartz,
  BlockId.Bricks,
  BlockId.Glowstone,
  BlockId.Obsidian,
];

export const MOD_DEFINITIONS: ModDefinition[] = [
  { id: 'fps', name: 'FPS Counter', category: 'hud', description: 'Shows live frames per second in the corner overlay.', defaultEnabled: true },
  { id: 'cps', name: 'CPS Counter', category: 'pvp', description: 'Tracks real left and right clicks or taps per second.', defaultEnabled: true },
  { id: 'keystrokes', name: 'Keystrokes', category: 'pvp', description: 'Live reactive WASD, Space, and attack/place indicators.', defaultEnabled: false },
  { id: 'coordinates', name: 'Coordinates', category: 'hud', description: 'Displays exact X, Y, Z position and compass direction.', defaultEnabled: true },
  { id: 'crosshair', name: 'Custom Crosshair', category: 'pvp', description: 'Replace the default reticle with Cross, Dot, Circle, or T-shape.', defaultEnabled: true },
  { id: 'toggleSprint', name: 'Toggle Sprint', category: 'pvp', description: 'Keep sprinting automatically without holding the sprint key.', defaultEnabled: true },
  { id: 'zoom', name: 'Optical Zoom', category: 'visual', description: 'Hold C or tap Zoom on mobile to magnify distant blocks.', defaultEnabled: true },
  { id: 'fullbright', name: 'Fullbright', category: 'visual', description: 'Boosts ambient world illumination for clear cave and night sight.', defaultEnabled: false },
  { id: 'dynamicFov', name: 'Dynamic FOV', category: 'visual', description: 'Smoothly widens field of view when sprinting or flying.', defaultEnabled: true },
  { id: 'timeChanger', name: 'Time Changer', category: 'visual', description: 'Override the world sky to permanent Day, Sunset, or Midnight.', defaultEnabled: true },
  { id: 'minimap', name: 'Corner Minimap', category: 'hud', description: 'Top-down terrain radar showing nearby islands and heading.', defaultEnabled: true },
  { id: 'reach', name: 'Reach Display', category: 'pvp', description: 'Shows exact distance in blocks to the targeted voxel face.', defaultEnabled: false },
  { id: 'waypoints', name: '3D Waypoints', category: 'hud', description: 'Pins saved locations with distance markers projected in 3D space.', defaultEnabled: true },
  { id: 'touchControls', name: 'Touch Controls', category: 'mobile', description: 'On-screen joystick, break, place, jump, and look pad for mobile.', defaultEnabled: true },
];

export const DEFAULT_CAPES: CapeDef[] = [
  { id: 'lunar_obsidian', name: 'Obsidian Moon', subtitle: 'Signature crescent crest', primary: '#0F172A', secondary: '#1E293B', accent: '#38BDF8' },
  { id: 'aurora_sky', name: 'Aurora Borealis', subtitle: 'Polar teal horizon wave', primary: '#0B1F2E', secondary: '#0EA5E9', accent: '#34D399' },
  { id: 'starlight_grid', name: 'Starlight Silver', subtitle: 'Minimal geometric weave', primary: '#1E2430', secondary: '#475569', accent: '#F8FAFC' },
  { id: 'crimson_ember', name: 'Crimson Ember', subtitle: 'Warm volcanic highlight', primary: '#240E14', secondary: '#7F1D1D', accent: '#F97316' },
  { id: 'glacier_frost', name: 'Glacier Frost', subtitle: 'Sharp crystalline prism', primary: '#0C2233', secondary: '#38BDF8', accent: '#E0F2FE' },
  { id: 'sovereign_gold', name: 'Sovereign Gold', subtitle: 'Classic championship trim', primary: '#1C1917', secondary: '#78350F', accent: '#FBBF24' },
];

export const DEFAULT_SKINS: SkinDef[] = [
  { id: 'moon_runner', name: 'Moon Runner', hair: '#1E293B', skin: '#E6B89C', shirt: '#38BDF8', pants: '#1F2937', accent: '#F8FAFC' },
  { id: 'emerald_scout', name: 'Emerald Scout', hair: '#3B281B', skin: '#D9A782', shirt: '#22C55E', pants: '#27303F', accent: '#A7F3D0' },
  { id: 'arctic_builder', name: 'Arctic Builder', hair: '#64748B', skin: '#F1CBB0', shirt: '#E2E8F0', pants: '#334155', accent: '#0EA5E9' },
  { id: 'ember_knight', name: 'Ember Knight', hair: '#171717', skin: '#C68D67', shirt: '#DC2626', pants: '#1C1917', accent: '#FBBF24' },
];

export const DEFAULT_SETTINGS: ClientSettings = {
  username: 'BedrockPlayer',
  selectedVersion: '1.21.50',
  selectedCapeId: 'lunar_obsidian',
  selectedSkinId: 'moon_runner',
  mods: MOD_DEFINITIONS.reduce((acc, m) => {
    acc[m.id] = m.defaultEnabled;
    return acc;
  }, {} as Record<ModDefinition['id'], boolean>),
  hudOpacity: 0.78,
  hudScale: 1,
  crosshairStyle: 'cross',
  crosshairColor: '#F8FAFC',
  crosshairSize: 10,
  zoomFov: 32,
  baseFov: 74,
  renderDistance: 46,
  timeMode: 'day',
  sensitivity: 1.0,
  touchSize: 1.0,
  touchOpacity: 0.78,
  soundEnabled: true,
  autoTouchDetect: true,
};

export const DEFAULT_WORLDS: WorldSave[] = [
  {
    id: 'world-survival-1',
    name: 'Moonlight Isles',
    preset: 'survival_islands',
    gameMode: 'survival',
    seed: 12150,
    versionLabel: 'Bedrock 1.21.50',
    thumbnail: WORLD_THUMBNAILS.survival_islands,
    lastPlayed: Date.now() - 1000 * 60 * 14,
    edits: {},
    waypoints: [
      { id: 'wp-spawn', name: 'Spawn Camp', x: 0, y: 12, z: 0, color: '#38BDF8' },
      { id: 'wp-ridge', name: 'North Cliff', x: 14, y: 16, z: -12, color: '#22C55E' },
    ],
  },
  {
    id: 'world-skypvp-1',
    name: 'SkyPvP Arena',
    preset: 'skypvp_arena',
    gameMode: 'creative',
    seed: 77421,
    versionLabel: 'Bedrock 1.21.50',
    thumbnail: WORLD_THUMBNAILS.skypvp_arena,
    lastPlayed: Date.now() - 1000 * 60 * 60 * 3,
    edits: {},
    waypoints: [
      { id: 'wp-mid', name: 'Center Beacon', x: 0, y: 18, z: 0, color: '#F59E0B' },
    ],
  },
  {
    id: 'world-creative-1',
    name: 'Quartz Courtyard',
    preset: 'creative_flat',
    gameMode: 'creative',
    seed: 40404,
    versionLabel: 'Bedrock 1.21.50',
    thumbnail: WORLD_THUMBNAILS.creative_flat,
    lastPlayed: Date.now() - 1000 * 60 * 60 * 22,
    edits: {},
    waypoints: [
      { id: 'wp-shrine', name: 'Pavilion', x: 0, y: 7, z: -8, color: '#A78BFA' },
    ],
  },
];
