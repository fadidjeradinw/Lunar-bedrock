export type FlarialCategory = 'HUD' | 'Visual' | 'Combat' | 'Input' | 'Servers' | 'Utility';

export type SettingType = 'toggle' | 'slider' | 'color' | 'text';

export interface ModuleSettingItem {
  key: string;
  label: string;
  description: string;
  type: SettingType;
  section?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue: string | number | boolean;
}

export interface FlarialModule {
  id: string;
  name: string;
  description: string;
  category: FlarialCategory;
  icon: string;
  defaultEnabled: boolean;
  hasHudWidget?: boolean;
  hasShortcut?: boolean;
  settings: ModuleSettingItem[];
}

export const FLARIAL_CATEGORIES: FlarialCategory[] = [
  'HUD',
  'Visual',
  'Combat',
  'Input',
  'Servers',
  'Utility',
];

export const FLARIAL_CATALOG: FlarialModule[] = [
  // ================= HUD =================
  {
    id: 'armor_hud',
    name: 'Armor HUD',
    description: "Displays the player's worn armor on the HUD.",
    category: 'HUD',
    icon: 'Shield',
    defaultEnabled: true,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Overall scale of the armor HUD.', type: 'slider', section: 'Layout', min: 0.6, max: 1.6, step: 0.01, defaultValue: 0.93 },
      { key: 'spacing', label: 'Slot Spacing', description: '1.0 joins slots like the Minecraft hotbar.', type: 'slider', section: 'Layout', min: 0.7, max: 1.4, step: 0.01, defaultValue: 0.91 },
      { key: 'gap', label: 'Armor-Hand Gap', description: 'Extra slot-widths between armor and hand items.', type: 'slider', section: 'Layout', min: 0, max: 1.5, step: 0.05, defaultValue: 0 },
      { key: 'vertical', label: 'Vertical Layout', description: 'Stacks the hotbar slots vertically.', type: 'toggle', section: 'Layout', defaultValue: false },
      { key: 'slotTexture', label: 'Slot Texture', description: 'Uses Minecraft hotbar slot textures.', type: 'toggle', section: 'Layout', defaultValue: true },
    ],
  },
  { id: 'arrow_counter', name: 'Arrow Counter', description: 'Counts remaining arrows in inventory.', category: 'HUD', icon: 'MoveUpRight', defaultEnabled: false, settings: [] },
  {
    id: 'clock',
    name: 'Clock',
    description: 'Shows your current system time.',
    category: 'HUD',
    icon: 'Clock',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Scale of the clock badge.', type: 'slider', section: 'Layout', min: 0.7, max: 1.8, step: 0.05, defaultValue: 1.0 },
      { key: 'format24', label: '24-Hour Format', description: 'Display time in 24-hour notation.', type: 'toggle', section: 'Text', defaultValue: true },
      { key: 'bg', label: 'Background', description: 'Draws a filled background rectangle.', type: 'toggle', section: 'Rectangle', defaultValue: true },
    ],
  },
  {
    id: 'coordinates',
    name: 'Coordinates',
    description: 'Displays your XYZ position cleanly.',
    category: 'HUD',
    icon: 'MapPin',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Scale of the coordinates box.', type: 'slider', section: 'Layout', min: 0.7, max: 1.8, step: 0.05, defaultValue: 1.0 },
      { key: 'nether', label: 'Show Nether XYZ', description: 'Shows converted Nether coordinates.', type: 'toggle', section: 'Text', defaultValue: true },
      { key: 'bg', label: 'Background', description: 'Draws a filled background rectangle.', type: 'toggle', section: 'Rectangle', defaultValue: true },
    ],
  },
  {
    id: 'cps',
    name: 'CPS',
    description: 'Counts your clicks/taps per second.',
    category: 'HUD',
    icon: 'MousePointerClick',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Scale of the CPS display.', type: 'slider', section: 'Layout', min: 0.7, max: 1.8, step: 0.05, defaultValue: 1.0 },
      { key: 'bg', label: 'Background', description: 'Draws a filled background rectangle.', type: 'toggle', section: 'Rectangle', defaultValue: true },
    ],
  },
  {
    id: 'direction_hud',
    name: 'Direction HUD',
    description: 'Shows a compass showing your direction.',
    category: 'HUD',
    icon: 'Compass',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Overall scale of the compass.', type: 'slider', section: 'Layout', min: 0.7, max: 1.6, step: 0.01, defaultValue: 1.0 },
      { key: 'hideOnTab', label: 'Hide on TabList enable', description: 'Hides compass while viewing TabList.', type: 'toggle', section: 'Layout', defaultValue: true },
      { key: 'ppd', label: 'Pixels Per Degree', description: 'Controls compass tick spacing.', type: 'slider', section: 'Layout', min: 0.8, max: 3.0, step: 0.02, defaultValue: 1.48 },
      { key: 'wrapFade', label: 'Wrap Around Fade', description: 'Smoothly fades edges of the compass.', type: 'toggle', section: 'Layout', defaultValue: true },
      { key: 'fadeDist', label: 'Fade Distance', description: 'Distance before compass ticks fade.', type: 'slider', section: 'Layout', min: 20, max: 100, step: 0.5, defaultValue: 72.77 },
      { key: 'heading', label: 'Preview Heading', description: 'Test heading angle in degrees.', type: 'slider', section: 'Layout', min: 0, max: 360, step: 1, defaultValue: 67 },
    ],
  },
  { id: 'durability_warn', name: 'Durability Warning', description: 'Alerts when armor or tools get low.', category: 'HUD', icon: 'AlertTriangle', defaultEnabled: false, settings: [] },
  { id: 'entity_counter', name: 'Entity Counter', description: 'Displays nearby rendered entity count.', category: 'HUD', icon: 'Gauge', defaultEnabled: false, settings: [] },
  {
    id: 'fps',
    name: 'FPS',
    description: 'Shows your current frames per second.',
    category: 'HUD',
    icon: 'Monitor',
    defaultEnabled: true,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Overall scale of the FPS widget.', type: 'slider', section: 'Layout', min: 0.6, max: 2.0, step: 0.01, defaultValue: 1.0 },
      { key: 'rounding', label: 'Rounding', description: 'Rounding as a percentage of the maximum rectangle radius.', type: 'slider', section: 'Rectangle', min: 0, max: 1, step: 0.05, defaultValue: 0 },
      { key: 'bg', label: 'Background', description: 'Draws a filled background rectangle.', type: 'toggle', section: 'Rectangle', defaultValue: true },
      { key: 'format', label: 'Format', description: 'Customize text with {value}.', type: 'text', section: 'Text', defaultValue: 'FPS:{value}' },
      { key: 'textScale', label: 'Text Scale', description: 'Scale of the text inside the HUD rectangle.', type: 'slider', section: 'Text', min: 0.5, max: 1.5, step: 0.01, defaultValue: 0.67 },
    ],
  },
  { id: 'hardware_stats', name: 'Hardware Stats', description: 'Displays device RAM/frame timing.', category: 'HUD', icon: 'Cpu', defaultEnabled: false, settings: [] },
  { id: 'health_indicator', name: 'Health Indicator', description: 'Shows target health indicator cleanly.', category: 'HUD', icon: 'HeartCrack', defaultEnabled: true, settings: [] },
  { id: 'inventory_hud', name: 'Inventory HUD', description: 'Preview your inventory slots on screen.', category: 'HUD', icon: 'LayoutGrid', defaultEnabled: false, settings: [] },
  { id: 'ip_display', name: 'IP Display', description: 'Shows current server address.', category: 'HUD', icon: 'Globe', defaultEnabled: false, settings: [] },
  {
    id: 'keystrokes',
    name: 'Keystrokes',
    description: 'Live movement key & touch indicator.',
    category: 'HUD',
    icon: 'Keyboard',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Overall size of keystrokes.', type: 'slider', section: 'Layout', min: 0.6, max: 1.4, step: 0.05, defaultValue: 0.9 },
      { key: 'showMouse', label: 'Show LMB / RMB', description: 'Display attack and use buttons.', type: 'toggle', section: 'Layout', defaultValue: true },
    ],
  },
  { id: 'ping_counter', name: 'Ping Counter', description: 'Displays live server latency in ms.', category: 'HUD', icon: 'Wifi', defaultEnabled: false, settings: [] },
  { id: 'pot_counter', name: 'Pot Counter', description: 'Counts splash healing potions.', category: 'HUD', icon: 'FlaskConical', defaultEnabled: false, settings: [] },
  { id: 'potion_hud', name: 'Potion HUD', description: 'Displays active status effects.', category: 'HUD', icon: 'Sparkles', defaultEnabled: false, settings: [] },
  { id: 'speed_meter', name: 'Speed Meter', description: 'Shows player speed in blocks/sec.', category: 'HUD', icon: 'Activity', defaultEnabled: false, settings: [] },
  {
    id: 'stop_watch',
    name: 'Stop Watch',
    description: 'Displays elapsed time while enabled.',
    category: 'HUD',
    icon: 'Timer',
    defaultEnabled: false,
    hasHudWidget: true,
    settings: [
      { key: 'scale', label: 'UI Scale', description: 'Overall scale of the HUD widget.', type: 'slider', section: 'Layout', min: 0.7, max: 2.0, step: 0.01, defaultValue: 1.2 },
      { key: 'responsive', label: 'Responsive Rectangle', description: 'Rectangle resizes with text.', type: 'toggle', section: 'Rectangle', defaultValue: true },
      { key: 'reverseX', label: 'Reverse Padding X', description: 'Use padding from the opposite horizontal edge.', type: 'toggle', section: 'Rectangle', defaultValue: false },
      { key: 'reverseY', label: 'Reverse Padding Y', description: 'Use padding from the opposite vertical edge.', type: 'toggle', section: 'Rectangle', defaultValue: false },
    ],
  },
  { id: 'subtitles', name: 'Subtitles', description: 'Shows sound direction subtitles.', category: 'HUD', icon: 'Subtitles', defaultEnabled: false, settings: [] },
  { id: 'tab_list', name: 'Tab List', description: 'Quick player list button shortcut.', category: 'HUD', icon: 'List', defaultEnabled: true, hasShortcut: true, settings: [] },
  { id: 'totem_counter', name: 'Totem Counter', description: 'Counts Totems of Undying left.', category: 'HUD', icon: 'Ghost', defaultEnabled: false, settings: [] },

  // ================= VISUAL =================
  {
    id: 'block_outline',
    name: 'Block Outline',
    description: 'Changes the block outline color.',
    category: 'Visual',
    icon: 'Box',
    defaultEnabled: false,
    settings: [
      { key: 'outline3d', label: '3D Outline', description: 'Shows the outline through blocks.', type: 'toggle', section: 'Outline', defaultValue: true },
      { key: 'color', label: 'Color', description: 'Outline tint color.', type: 'color', section: 'Outline', defaultValue: '#4EA8FF' },
      { key: 'width', label: 'Width', description: 'Thickness of the outline.', type: 'slider', section: 'Outline', min: 0.01, max: 0.1, step: 0.005, defaultValue: 0.02 },
      { key: 'overlay3d', label: '3D Overlay', description: 'Overlays the full block.', type: 'toggle', section: 'Overlay', defaultValue: false },
    ],
  },
  { id: 'chunk_border', name: 'Chunk Border', description: 'Shows chunk boundary grid lines.', category: 'Visual', icon: 'Grid3X3', defaultEnabled: false, settings: [] },
  {
    id: 'crosshair',
    name: 'Custom Crosshair',
    description: 'Custom precision crosshair textures & overlay.',
    category: 'Visual',
    icon: 'Crosshair',
    defaultEnabled: true,
    settings: [
      { key: 'color', label: 'Crosshair Color', description: 'Tint exported to .mcpack and overlay.', type: 'color', section: 'Crosshair', defaultValue: '#FFFFFF' },
      { key: 'size', label: 'Size', description: 'Crosshair diameter in pixels.', type: 'slider', section: 'Crosshair', min: 10, max: 30, step: 1, defaultValue: 18 },
      { key: 'thickness', label: 'Thickness', description: 'Stroke width of the lines.', type: 'slider', section: 'Crosshair', min: 1, max: 4, step: 0.5, defaultValue: 2 },
      { key: 'outline', label: 'Dark Outline', description: 'Adds dark border for sky contrast.', type: 'toggle', section: 'Crosshair', defaultValue: true },
    ],
  },
  { id: 'deepfry', name: 'Deepfry', description: 'High contrast saturation filter.', category: 'Visual', icon: 'Contrast', defaultEnabled: false, settings: [] },
  { id: 'dvd_screen', name: 'DVD Screen', description: 'Bouncing screensaver emblem.', category: 'Visual', icon: 'Disc', defaultEnabled: false, settings: [] },
  { id: 'dynamic_lighting', name: 'Dynamic Lighting', description: 'Light aura around held torches.', category: 'Visual', icon: 'Lightbulb', defaultEnabled: true, settings: [] },
  {
    id: 'fog_changer',
    name: 'Fog Changer',
    description: 'Changes environment fog rendering.',
    category: 'Visual',
    icon: 'CloudFog',
    defaultEnabled: true,
    settings: [
      { key: 'changeColor', label: 'Change Environment/Fog Color', description: "Overrides Minecraft's environment and fog color.", type: 'toggle', section: 'Fog', defaultValue: true },
      { key: 'color', label: 'Environment/Fog Color', description: 'Color of the environment and fog.', type: 'color', section: 'Fog', defaultValue: '#3B7EB5' },
      { key: 'disableFog', label: 'Disable Fog', description: "Hides fog without overriding Minecraft's fog color.", type: 'toggle', section: 'Fog', defaultValue: false },
    ],
  },
  { id: 'fullbright', name: 'Fullbright', description: 'Brightens dark caves and night areas.', category: 'Visual', icon: 'Sun', defaultEnabled: true, settings: [] },
  { id: 'glint_color', name: 'Glint Color', description: 'Customize enchantment glint color.', category: 'Visual', icon: 'Wand2', defaultEnabled: false, settings: [{ key: 'color', label: 'Glint Color', description: 'Enchantment shimmer tint.', type: 'color', section: 'Color', defaultValue: '#FF2A43' }] },
  { id: 'hitbox', name: 'Hitbox', description: 'Highlights entity bounding boxes.', category: 'Visual', icon: 'Square', defaultEnabled: false, settings: [] },
  {
    id: 'item_physics',
    name: 'Item Physics',
    description: 'Flat dropped items & smooth tumble preset.',
    category: 'Visual',
    icon: 'Package',
    defaultEnabled: true,
    settings: [
      { key: 'flatDrop', label: 'Flat Ground Drop', description: 'Lays items flat on surfaces.', type: 'toggle', section: 'Physics', defaultValue: true },
      { key: 'rotationSpeed', label: 'Tumble Speed', description: 'Air spin speed in degrees/sec.', type: 'slider', section: 'Physics', min: 60, max: 360, step: 15, defaultValue: 180 },
      { key: 'groundScale', label: 'Item Scale', description: 'Scale multiplier for dropped items.', type: 'slider', section: 'Physics', min: 0.65, max: 1.25, step: 0.05, defaultValue: 0.92 },
    ],
  },
  { id: 'low_fire', name: 'Low Fire', description: 'Lowers flame height while burning.', category: 'Visual', icon: 'Flame', defaultEnabled: true, settings: [{ key: 'height', label: 'Flame Height %', description: 'Height percentage in .mcpack.', type: 'slider', section: 'Fire', min: 15, max: 70, step: 5, defaultValue: 35 }] },
  { id: 'mc_gui_scale', name: 'MC GUI Scale', description: 'Fine-tune Minecraft UI scale.', category: 'Visual', icon: 'Maximize2', defaultEnabled: false, settings: [] },
  { id: 'motion_blur', name: 'Motion Blur', description: 'Smooth camera trail blur effect.', category: 'Visual', icon: 'Wind', defaultEnabled: true, settings: [{ key: 'intensity', label: 'Intensity', description: 'Strength of motion blur.', type: 'slider', section: 'Blur', min: 0.1, max: 1, step: 0.05, defaultValue: 0.45 }] },
  { id: 'no_pumpkin', name: 'No Pumpkin Blur', description: 'Removes carved pumpkin screen overlay.', category: 'Visual', icon: 'EyeOff', defaultEnabled: true, settings: [] },
  {
    id: 'render_options',
    name: 'Render Options',
    description: 'Changes how the game is rendered.',
    category: 'Visual',
    icon: 'SlidersHorizontal',
    defaultEnabled: true,
    settings: [
      { key: 'overrideFov', label: 'Override FOV', description: 'Forces the view FOV.', type: 'toggle', section: 'Camera', defaultValue: false },
      { key: 'fov', label: 'FOV', description: 'Forced view FOV.', type: 'slider', section: 'Camera', min: 60, max: 160, step: 0.5, defaultValue: 110 },
      { key: 'forcePerspective', label: 'Force Perspective', description: 'Overrides the active camera perspective.', type: 'toggle', section: 'Camera', defaultValue: false },
      { key: 'perspective', label: 'Perspective', description: '0 first person, 1 front, 2 back.', type: 'slider', section: 'Camera', min: 0, max: 2, step: 1, defaultValue: 0 },
    ],
  },
  { id: 'saturation', name: 'Saturation', description: 'Boosts color vibrancy.', category: 'Visual', icon: 'Palette', defaultEnabled: false, settings: [{ key: 'amount', label: 'Saturation', description: 'Color boost level.', type: 'slider', section: 'Color', min: 0.5, max: 2.0, step: 0.05, defaultValue: 1.25 }] },
  { id: 'third_person_tag', name: 'Third Person Nametag', description: 'Renders your own nametag in third person.', category: 'Visual', icon: 'Tag', defaultEnabled: false, settings: [] },
  { id: 'time_changer', name: 'Time Changer', description: 'Locks client-side daylight time.', category: 'Visual', icon: 'SunMoon', defaultEnabled: false, settings: [{ key: 'hour', label: 'Time of Day', description: '0 sunrise, 12 noon, 18 sunset.', type: 'slider', section: 'World', min: 0, max: 24, step: 1, defaultValue: 14 }] },
  { id: 'view_model', name: 'View Model', description: 'Offsets first-person held items.', category: 'Visual', icon: 'Eye', defaultEnabled: false, settings: [] },
  { id: 'weather_changer', name: 'Weather Changer', description: 'Hides rain and snow clutter.', category: 'Visual', icon: 'CloudOff', defaultEnabled: true, settings: [] },

  // ================= COMBAT =================
  { id: 'combo_counter', name: 'Combo Counter', description: 'Tracks consecutive PvP hits.', category: 'Combat', icon: 'Swords', defaultEnabled: false, settings: [] },
  {
    id: 'cps_limiter',
    name: 'CPS Limiter',
    description: 'Limits primary click CPS for touch and mouse input.',
    category: 'Combat',
    icon: 'Ban',
    defaultEnabled: false,
    settings: [
      { key: 'limit', label: 'CPS Limit', description: 'Maximum accepted primary clicks per second.', type: 'slider', section: 'Limit', min: 6, max: 24, step: 1, defaultValue: 12 },
    ],
  },
  { id: 'reach_counter', name: 'Reach Counter', description: 'Shows distance on your last hit.', category: 'Combat', icon: 'Ruler', defaultEnabled: false, settings: [] },

  // ================= INPUT =================
  { id: 'air_swing', name: 'Air Swing', description: 'Allows smooth swing animation in air.', category: 'Input', icon: 'Hand', defaultEnabled: true, settings: [] },
  { id: 'auto_sprint', name: 'Auto Sprint', description: 'Automatically sprints while moving forward.', category: 'Input', icon: 'Zap', defaultEnabled: true, settings: [] },
  { id: 'button_scaler', name: 'Better Button Scaler', description: 'Resizes mobile touch buttons cleanly.', category: 'Input', icon: 'Scaling', defaultEnabled: false, settings: [] },
  { id: 'command_hotkey', name: 'Command Hotkey', description: 'One-tap button for chat commands.', category: 'Input', icon: 'Terminal', defaultEnabled: false, settings: [] },
  { id: 'freelook', name: 'FreeLook', description: '360° camera look-around shortcut button.', category: 'Input', icon: 'Orbit', defaultEnabled: true, hasShortcut: true, settings: [{ key: 'holdMode', label: 'Hold Mode', description: 'Hold button instead of toggle tap.', type: 'toggle', section: 'Behavior', defaultValue: false }] },
  { id: 'gyro', name: 'Gyro', description: 'Optional motion look assistance.', category: 'Input', icon: 'Compass', defaultEnabled: false, settings: [] },
  { id: 'hotbar_buttons', name: 'Hotbar Buttons', description: 'Extra touch hotbar switch buttons.', category: 'Input', icon: 'Columns', defaultEnabled: false, settings: [] },
  { id: 'perspective', name: 'Perspective', description: 'Quick F5 camera cycle shortcut.', category: 'Input', icon: 'Camera', defaultEnabled: false, settings: [] },
  { id: 'quick_drop', name: 'Quick Drop', description: 'Instant item drop shortcut button.', category: 'Input', icon: 'CheckCircle2', defaultEnabled: true, hasShortcut: true, settings: [] },
  {
    id: 'skin_stealer',
    name: 'Skin Stealer',
    description: 'Saves the skin of the player you are looking at.',
    category: 'Input',
    icon: 'Copy',
    defaultEnabled: true,
    hasShortcut: true,
    settings: [
      { key: 'gameBg', label: 'Game Button Background', description: "Uses Minecraft's button texture for this shortcut background.", type: 'toggle', section: 'Shortcut', defaultValue: true },
      { key: 'scale', label: 'Shortcut Scale', description: 'Scale of the shortcut button.', type: 'slider', section: 'Shortcut', min: 0.7, max: 1.5, step: 0.05, defaultValue: 1.0 },
      { key: 'bgColor', label: 'Shortcut Background Color', description: 'Color and opacity for the shortcut background.', type: 'color', section: 'Shortcut', defaultValue: '#3a2c2f' },
      { key: 'iconColor', label: 'Shortcut Icon Color', description: 'Color and opacity for the shortcut icon.', type: 'color', section: 'Shortcut', defaultValue: '#ffffff' },
    ],
  },
  { id: 'snaplook', name: 'SnapLook', description: 'Quick rear-view peek toggle.', category: 'Input', icon: 'RotateCcw', defaultEnabled: false, settings: [] },
  { id: 'text_hotkey', name: 'Text Hotkey', description: 'Send GG or party commands fast.', category: 'Input', icon: 'MessageSquare', defaultEnabled: false, settings: [] },
  { id: 'zoom', name: 'Zoom', description: 'Smooth magnification shortcut button.', category: 'Input', icon: 'Search', defaultEnabled: true, hasShortcut: true, settings: [{ key: 'factor', label: 'Zoom Factor', description: 'Magnification multiplier.', type: 'slider', section: 'Camera', min: 1.5, max: 4.0, step: 0.25, defaultValue: 2.25 }] },

  // ================= SERVERS =================
  { id: 'hive_utils', name: 'Hive Utils', description: 'Quick helpers & links for The Hive.', category: 'Servers', icon: 'Castle', defaultEnabled: false, settings: [] },
  { id: 'zeqa_utils', name: 'Zeqa Utils', description: 'Practice PvP presets for Zeqa.', category: 'Servers', icon: 'ShieldCheck', defaultEnabled: false, settings: [] },

  // ================= UTILITY =================
  { id: 'better_inventory', name: 'Better Inventory', description: 'Dark obsidian inventory & hotbar slots.', category: 'Utility', icon: 'Backpack', defaultEnabled: false, settings: [] },
  { id: 'force_oreui', name: 'Force Close OreUI', description: "Forces Minecraft's OreUI feature switches off.", category: 'Utility', icon: 'LogOut', defaultEnabled: true, settings: [] },
  { id: 'movable_hud', name: 'Movable HUD', description: 'Unlock free dragging for HUD widgets.', category: 'Utility', icon: 'Move', defaultEnabled: false, settings: [] },
  { id: 'shader_loader', name: 'Shader Loader', description: 'Allows resource packs to override selected assets.', category: 'Utility', icon: 'Sparkle', defaultEnabled: true, settings: [] },
  { id: 'waypoints', name: 'Waypoints', description: 'Save base & death coordinate markers.', category: 'Utility', icon: 'Flag', defaultEnabled: false, settings: [] },
];

export const DEFAULT_FLARIAL_STATE = Object.fromEntries(
  FLARIAL_CATALOG.map((mod) => [
    mod.id,
    {
      enabled: mod.defaultEnabled,
      favorite: false,
      settings: Object.fromEntries(mod.settings.map((s) => [s.key, s.defaultValue])),
    },
  ]),
);

export const DEFAULT_WIDGET_POSITIONS: Record<string, { label: string; x: number; y: number; scale: number }> = {
  fps: { label: 'FPS', x: 42, y: 8, scale: 1.0 },
  armor_hud: { label: 'Armor HUD', x: 76, y: 4, scale: 0.93 },
  quick_drop: { label: 'Quick Drop Shortcut', x: 78, y: 24, scale: 1.0 },
  tab_list: { label: 'Tab List Shortcut', x: 88, y: 24, scale: 1.0 },
  zoom: { label: 'Zoom Shortcut', x: 88, y: 42, scale: 1.0 },
  freelook: { label: 'FreeLook Shortcut', x: 88, y: 60, scale: 1.0 },
  skin_stealer: { label: 'Skin Stealer', x: 46, y: 45, scale: 1.0 },
  direction_hud: { label: 'Direction HUD', x: 32, y: 18, scale: 1.0 },
  stop_watch: { label: 'Stop Watch', x: 39, y: 38, scale: 1.1 },
  coordinates: { label: 'Coordinates', x: 4, y: 18, scale: 1.0 },
  clock: { label: 'Clock', x: 4, y: 28, scale: 1.0 },
  cps: { label: 'CPS', x: 4, y: 38, scale: 1.0 },
  keystrokes: { label: 'Keystrokes', x: 4, y: 54, scale: 0.9 },
};
