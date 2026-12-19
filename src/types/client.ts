export type TabId = 'home' | 'mcpack' | 'overlay' | 'servers' | 'apk';

export type CrosshairStyle = 'cross' | 'dot' | 'circle' | 'tshape';

export interface McpackConfig {
  packName: string;
  description: string;
  crosshairEnabled: boolean;
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairThickness: number;
  lowFire: boolean;
  noPumpkinBlur: boolean;
  clearHotbar: boolean;
  fpsBoostParticles: boolean;
  itemPhysics: boolean;
  freelookHelper: boolean;
  darkUiTheme: boolean;
}

export interface OverlayConfig {
  showFps: boolean;
  showCps: boolean;
  showClock: boolean;
  showCrosshair: boolean;
  showFreelookButton: boolean;
  showItemPhysicsBadge: boolean;
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairSize: number;
  opacity: number;
  scale: number;
  accentColor: string;
  position: 'top-left' | 'top-right' | 'top-center';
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
  username: string;
  selectedVersion: string;
  mcpack: McpackConfig;
  overlay: OverlayConfig;
}
