export type TabId = 'modules' | 'hud' | 'scripts' | 'themes' | 'servers' | 'apk';

export type ModuleCategory =
  | 'All'
  | 'Render'
  | 'HUD'
  | 'Combat'
  | 'World'
  | 'Utility'
  | 'Performance';

export type SupportBadge = 'MCPACK' | 'OVERLAY' | 'BOTH' | 'SCRIPT';

export type CrosshairStyle = 'cross' | 'dot' | 'circle' | 'tshape' | 'arrow';

export type SettingControl =
  | {
      key: string;
      label: string;
      type: 'boolean';
    }
  | {
      key: string;
      label: string;
      type: 'slider';
      min: number;
      max: number;
      step: number;
      unit?: string;
    }
  | {
      key: string;
      label: string;
      type: 'select';
      options: Array<{ value: string; label: string }>;
    }
  | {
      key: string;
      label: string;
      type: 'color';
    };

export interface ClientModuleDef {
  id: string;
  name: string;
  description: string;
  category: Exclude<ModuleCategory, 'All'>;
  support: SupportBadge;
  icon: string;
  defaultEnabled: boolean;
  defaultSettings: Record<string, string | number | boolean>;
  settings: SettingControl[];
  note?: string;
}

export interface ModuleState {
  enabled: boolean;
  settings: Record<string, string | number | boolean>;
}

export interface HudWidgetLayout {
  id: string;
  label: string;
  x: number; // percent 0..100
  y: number; // percent 0..100
  scale: number;
  visible: boolean;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  accent: string;
  accentHover: string;
  surface: string;
  card: string;
  bg: string;
}

export interface ScriptTemplate {
  id: string;
  name: string;
  author: string;
  category: 'PvP' | 'Utility' | 'Survival' | 'Server';
  description: string;
  command?: string;
  code: string;
}

export interface BedrockServer {
  id: string;
  name: string;
  address: string;
  port: number;
  region: string;
  mode: string;
  description: string;
  accent: string;
}

export interface ClientProfile {
  id: string;
  name: string;
  themeId: string;
  selectedVersion: string;
  packName: string;
  modules: Record<string, ModuleState>;
  hudLayout: Record<string, HudWidgetLayout>;
  enabledScripts: string[];
  globalHudOpacity: number;
  globalHudRounding: number;
  globalHudBlur: boolean;
  showWatermark: boolean;
}
