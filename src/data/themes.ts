import { BedrockServer, ClientProfile, HudWidgetLayout, ScriptTemplate, ThemePreset } from '../types/client';
import { DEFAULT_MODULE_STATES } from './flarialModules';

export const BEDROCK_VERSIONS = [
  { id: '1.21.50', label: 'Bedrock 1.21.50+' },
  { id: '1.21.30', label: 'Bedrock 1.21.30' },
  { id: '1.21.00', label: 'Bedrock 1.21.0' },
  { id: '1.20.81', label: 'Bedrock 1.20.81' },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'flarial_crimson',
    name: 'Flarial Crimson',
    description: 'Classic obsidian matte glass with signature crimson red glow.',
    accent: '#FF2E4C',
    accentHover: '#FF4B65',
    surface: '#171316',
    card: '#1D181C',
    bg: '#0E0B0E',
  },
  {
    id: 'midnight_violet',
    name: 'Amethyst Pulse',
    description: 'Deep twilight charcoal paired with electric violet accents.',
    accent: '#A855F7',
    accentHover: '#C084FC',
    surface: '#16121C',
    card: '#1E1826',
    bg: '#0D0B12',
  },
  {
    id: 'ice_cyan',
    name: 'Glacier Cyan',
    description: 'Crisp high-contrast slate with frosty cyan highlights.',
    accent: '#22D3EE',
    accentHover: '#67E8F9',
    surface: '#10161B',
    card: '#151E24',
    bg: '#0A0F14',
  },
  {
    id: 'emerald_flare',
    name: 'Emerald Viper',
    description: 'Tactical matte carbon with vivid emerald PvP accents.',
    accent: '#10B981',
    accentHover: '#34D399',
    surface: '#101715',
    card: '#151F1C',
    bg: '#0A0F0D',
  },
  {
    id: 'amber_flare',
    name: 'Solar Amber',
    description: 'Warm smoked obsidian with gold-amber telemetry accents.',
    accent: '#F59E0B',
    accentHover: '#FBBF24',
    surface: '#171410',
    card: '#201B14',
    bg: '#0E0C09',
  },
  {
    id: 'mono_white',
    name: 'Stealth Mono',
    description: 'Clean ultra-minimal monochrome inspired by competitive configs.',
    accent: '#F4F4F5',
    accentHover: '#FFFFFF',
    surface: '#151517',
    card: '#1C1C1F',
    bg: '#0B0B0D',
  },
];

export const DEFAULT_HUD_LAYOUT: Record<string, HudWidgetLayout> = {
  watermark: { id: 'watermark', label: 'Client Watermark', x: 3, y: 4, scale: 1, visible: true },
  fps_hud: { id: 'fps_hud', label: 'FPS Counter', x: 3, y: 12, scale: 1, visible: true },
  cps_hud: { id: 'cps_hud', label: 'CPS Counter', x: 3, y: 20, scale: 1, visible: true },
  coords: { id: 'coords', label: 'Coordinates', x: 3, y: 28, scale: 0.95, visible: true },
  clock_hud: { id: 'clock_hud', label: 'Clock', x: 85, y: 4, scale: 0.95, visible: true },
  ping_hud: { id: 'ping_hud', label: 'Ping Counter', x: 85, y: 12, scale: 0.95, visible: false },
  compass: { id: 'compass', label: 'Compass', x: 38, y: 4, scale: 0.95, visible: false },
  armor_hud: { id: 'armor_hud', label: 'Armor HUD', x: 89, y: 34, scale: 0.95, visible: true },
  potion_hud: { id: 'potion_hud', label: 'Potion Status', x: 3, y: 42, scale: 0.95, visible: false },
  keystrokes: { id: 'keystrokes', label: 'Keystrokes', x: 3, y: 63, scale: 0.9, visible: true },
  freelook_btn: { id: 'freelook_btn', label: 'Freelook Button', x: 80, y: 68, scale: 1, visible: true },
  zoom_btn: { id: 'zoom_btn', label: 'Zoom Button', x: 80, y: 80, scale: 1, visible: true },
};

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'action_bar_hud',
    name: 'Actionbar Coords & Day',
    author: 'Flarial Community Style',
    category: 'Survival',
    description: 'Displays crisp XYZ coordinates, Nether equivalent, and live World Day count in the action bar.',
    code: `// Actionbar Coords & Day Counter (@minecraft/server)
import { world, system } from '@minecraft/server';

system.runInterval(() => {
  const day = Math.floor(world.getAbsoluteTime() / 24000) + 1;
  for (const player of world.getAllPlayers()) {
    const { x, y, z } = player.location;
    const isNether = player.dimension.id === 'minecraft:nether';
    const alt = isNether
      ? \`OW: \${Math.floor(x * 8)}, \${Math.floor(z * 8)}\`
      : \`N: \${Math.floor(x / 8)}, \${Math.floor(z / 8)}\`;
    player.onScreenDisplay.setActionBar(
      \`§cFLARIAL §7| §f\${Math.floor(x)} \${Math.floor(y)} \${Math.floor(z)} §8(\${alt}) §7| §eDay \${day}\`
    );
  }
}, 4);`,
  },
  {
    id: 'death_coords',
    name: 'Death Coords Notifier',
    author: 'Flarial Community Style',
    category: 'Survival',
    description: 'Automatically prints your exact death coordinates and dimension to your chat privately.',
    code: `// Private Death Coordinates Logger
import { world } from '@minecraft/server';

world.afterEvents.entityDie.subscribe((ev) => {
  const entity = ev.deadEntity;
  if (entity.typeId !== 'minecraft:player') return;
  const { x, y, z } = entity.location;
  const dim = entity.dimension.id.replace('minecraft:', '');
  entity.sendMessage(
    \`§c[Flarial] §7You died in §f\${dim} §7at §e\${Math.floor(x)}, \${Math.floor(y)}, \${Math.floor(z)}\`
  );
});`,
  },
  {
    id: 'low_hp_alert',
    name: 'Low HP Combat Alert',
    author: 'Flarial Community Style',
    category: 'PvP',
    description: 'Flashes a clean red warning subtitle when your health drops below 6 HP (3 hearts).',
    code: `// Low HP Alert Warning
import { world, system } from '@minecraft/server';

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const health = player.getComponent('minecraft:health');
    if (!health) continue;
    if (health.currentValue <= 6 && health.currentValue > 0) {
      player.onScreenDisplay.setActionBar('§c§lLOW HP — HEAL UP');
    }
  }
}, 10);`,
  },
  {
    id: 'night_vision_toggle',
    name: 'True Fullbright Command',
    author: 'Flarial Community Style',
    category: 'Utility',
    description: 'Grants infinite clean night vision via !fb in local/Realm worlds (requires Beta APIs).',
    command: '!fb',
    code: `// !fb True Fullbright Toggle (requires Beta APIs toggle)
import { world, system } from '@minecraft/server';

if (world.beforeEvents?.chatSend) {
  world.beforeEvents.chatSend.subscribe((ev) => {
    if (ev.message.trim().toLowerCase() !== '!fb') return;
    ev.cancel = true;
    const player = ev.sender;
    system.run(() => {
      const hasEffect = player.getEffect('night_vision');
      if (hasEffect) {
        player.removeEffect('night_vision');
        player.sendMessage('§c[Flarial] §7Fullbright §cOFF');
      } else {
        player.addEffect('night_vision', 20000000, { showParticles: false });
        player.sendMessage('§c[Flarial] §7Fullbright §aON');
      }
    });
  });
}`,
  },
  {
    id: 'kill_streak',
    name: 'PvP Kill Streak Counter',
    author: 'Flarial Community Style',
    category: 'PvP',
    description: 'Tracks consecutive player eliminations and announces streak milestones in chat.',
    code: `// PvP Kill Streak Tracker
import { world } from '@minecraft/server';

const streaks = new Map();
world.afterEvents.entityDie.subscribe((ev) => {
  const dead = ev.deadEntity;
  const killer = ev.damageSource?.damagingEntity;
  if (dead.typeId === 'minecraft:player') streaks.set(dead.id, 0);
  if (killer?.typeId === 'minecraft:player' && dead.typeId === 'minecraft:player') {
    const next = (streaks.get(killer.id) || 0) + 1;
    streaks.set(killer.id, next);
    killer.sendMessage(\`§c[Flarial] §fStreak: §e\${next}\`);
  }
});`,
  },
  {
    id: 'speedrun_timer',
    name: 'Stopwatch / Timer',
    author: 'Flarial Community Style',
    category: 'Server',
    description: 'Use !timer start / !timer stop in chat for BedWars, parkour, or speedruns (requires Beta APIs).',
    command: '!timer',
    code: `// !timer Stopwatch Utility (requires Beta APIs toggle)
import { world, system } from '@minecraft/server';

const timers = new Map();
if (world.beforeEvents?.chatSend) {
  world.beforeEvents.chatSend.subscribe((ev) => {
    const msg = ev.message.trim().toLowerCase();
    if (!msg.startsWith('!timer')) return;
    ev.cancel = true;
    const sender = ev.sender;
    system.run(() => {
      if (msg.includes('stop')) {
        timers.delete(sender.id);
        sender.sendMessage('§c[Flarial] §7Timer stopped.');
      } else {
        timers.set(sender.id, Date.now());
        sender.sendMessage('§c[Flarial] §aTimer started!');
      }
    });
  });
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const started = timers.get(player.id);
    if (!started) continue;
    const sec = ((Date.now() - started) / 1000).toFixed(1);
    player.onScreenDisplay.setActionBar(\`§cTIMER §f\${sec}s\`);
  }
}, 2);`,
  },
];

export const FEATURED_SERVERS: BedrockServer[] = [
  {
    id: 'hive',
    name: 'The Hive',
    address: 'geo.hivebedrock.network',
    port: 19132,
    region: 'Global',
    mode: 'BedWars · SkyWars · Treasure',
    description: 'Official Bedrock partner server with fast mobile queues and competitive minigames.',
    accent: '#F59E0B',
  },
  {
    id: 'cubecraft',
    name: 'CubeCraft',
    address: 'mco.cubecraft.net',
    port: 19132,
    region: 'EU / Global',
    mode: 'EggWars · SkyWars · Lucky',
    description: 'Classic partner network ideal for testing Item Physics, Low Fire, and CPS widgets.',
    accent: '#22D3EE',
  },
  {
    id: 'zeqa',
    name: 'Zeqa',
    address: 'zeqa.net',
    port: 19132,
    region: 'NA / EU / AS',
    mode: 'Nodebuff · Boxing · Practice',
    description: 'Sweaty Bedrock practice PvP server built for combos, custom crosshairs & clean FPS.',
    accent: '#FF2E4C',
  },
  {
    id: 'hyperlands',
    name: 'HyperLands',
    address: 'play.hyperlandsmc.net',
    port: 19132,
    region: 'Global',
    mode: 'BedWars · Bridge · SkyWars',
    description: 'Lightweight competitive network optimized for mobile Android & iOS PvP.',
    accent: '#10B981',
  },
  {
    id: 'galaxite',
    name: 'Galaxite',
    address: 'play.galaxite.net',
    port: 19132,
    region: 'Global',
    mode: 'Chronos · Core Wars · Rush',
    description: 'High-FPS arcade minigames featuring polished maps and fast round pacing.',
    accent: '#A855F7',
  },
  {
    id: 'lifeboat',
    name: 'Lifeboat Network',
    address: 'mco.lbsg.net',
    port: 19132,
    region: 'Global',
    mode: 'Survival · BedWars · Prison',
    description: 'Large Bedrock community server for survival, PvP arenas, and squads.',
    accent: '#38BDF8',
  },
];

export function cloneProfile(base: Partial<ClientProfile> & { id: string; name: string }): ClientProfile {
  return {
    id: base.id,
    name: base.name,
    themeId: base.themeId ?? 'flarial_crimson',
    selectedVersion: base.selectedVersion ?? '1.21.50',
    packName: base.packName ?? 'Flarial BE Pack',
    modules: base.modules
      ? JSON.parse(JSON.stringify(base.modules))
      : JSON.parse(JSON.stringify(DEFAULT_MODULE_STATES)),
    hudLayout: base.hudLayout
      ? JSON.parse(JSON.stringify(base.hudLayout))
      : JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT)),
    enabledScripts: base.enabledScripts ?? ['action_bar_hud', 'death_coords', 'night_vision_toggle'],
    globalHudOpacity: base.globalHudOpacity ?? 0.78,
    globalHudRounding: base.globalHudRounding ?? 10,
    globalHudBlur: base.globalHudBlur ?? true,
    showWatermark: base.showWatermark ?? true,
  };
}

export const INITIAL_PROFILES: ClientProfile[] = [
  cloneProfile({
    id: 'pvp_sweat',
    name: 'PvP Sweat',
    themeId: 'flarial_crimson',
    packName: 'Flarial BE PvP',
  }),
  cloneProfile({
    id: 'survival_clean',
    name: 'Survival Clean',
    themeId: 'emerald_flare',
    packName: 'Flarial Survival',
    modules: {
      ...JSON.parse(JSON.stringify(DEFAULT_MODULE_STATES)),
      keystrokes: { enabled: false, settings: { showSpace: true, showMouse: true, compact: false } },
      cps_hud: { enabled: false, settings: { showBoth: true, showSuffix: true } },
      potion_hud: { enabled: true, settings: { compact: true } },
      compass: { enabled: true, settings: { showDegrees: true } },
      better_inv: { enabled: true, settings: { darkPanels: true } },
    },
  }),
  cloneProfile({
    id: 'fps_max',
    name: 'FPS Max',
    themeId: 'ice_cyan',
    packName: 'Flarial FPS Boost',
    globalHudOpacity: 0.65,
    modules: {
      ...JSON.parse(JSON.stringify(DEFAULT_MODULE_STATES)),
      fps_boost: { enabled: true, settings: { noWeather: true, minimalParticles: true, cleanWater: true } },
      no_fog: { enabled: true, settings: { overworldFog: true, waterFog: true, lavaFog: true, snowFog: true } },
      item_physics: { enabled: false, settings: { rotationSpeed: 180, groundScale: 0.92, flatDrop: true } },
      keystrokes: { enabled: false, settings: { showSpace: false, showMouse: false, compact: true } },
      armor_hud: { enabled: false, settings: { orientation: 'vertical', showPercent: false } },
    },
  }),
];
