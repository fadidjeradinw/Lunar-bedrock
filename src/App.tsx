import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Flame,
  CloudOff,
  Crosshair,
  EyeOff,
  LayoutGrid,
  CloudRain,
  Tag,
  Server,
  Smartphone,
  Terminal,
  Package,
  ChevronDown,
  ChevronUp,
  BatteryCharging,
  Clock,
  Timer,
  Plus,
} from 'lucide-react';
import { FlarialEmblem } from './components/FlarialEmblem';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePersistentState } from './hooks/usePersistentState';
import { FEATURED_SERVERS, SCRIPT_TEMPLATES } from './data/themes';
import { DEFAULT_MODULE_STATES } from './data/flarialModules';
import { buildFlarialMcpack, buildScriptsBehaviorPack } from './utils/mcpackBuilder';
import { ClientProfile, CrosshairStyle } from './types/client';

type StudioTab = 'resource' | 'scripts' | 'servers' | 'apk';

interface PackConfig {
  packName: string;
  accent: string;
  crosshairEnabled: boolean;
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairThickness: number;
  crosshairOutline: boolean;
  lowFireEnabled: boolean;
  fireHeight: number;
  soulFire: boolean;
  noPumpkinEnabled: boolean;
  clearFogEnabled: boolean;
  fogOverworld: boolean;
  fogWater: boolean;
  fogLava: boolean;
  fogSnow: boolean;
  darkHotbarEnabled: boolean;
  hotbarOpacity: number;
  hotbarAccent: boolean;
  noWeatherEnabled: boolean;
  hudTagEnabled: boolean;
}

const DEFAULT_PACK_CONFIG: PackConfig = {
  packName: 'Flarial BE Pack',
  accent: '#FF2A43',
  crosshairEnabled: true,
  crosshairStyle: 'cross',
  crosshairColor: '#FF2A43',
  crosshairThickness: 2,
  crosshairOutline: true,
  lowFireEnabled: true,
  fireHeight: 35,
  soulFire: false,
  noPumpkinEnabled: true,
  clearFogEnabled: true,
  fogOverworld: true,
  fogWater: true,
  fogLava: true,
  fogSnow: true,
  darkHotbarEnabled: true,
  hotbarOpacity: 72,
  hotbarAccent: true,
  noWeatherEnabled: true,
  hudTagEnabled: true,
};

const WORKFLOW_YAML = `name: Build Flarial BE Overlay APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-overlay-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Setup Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.7

      - name: Compile Native Android Overlay APK
        working-directory: android-overlay
        run: gradle assembleDebug --no-daemon

      - name: Upload Downloadable APK
        uses: actions/upload-artifact@v4
        with:
          name: FlarialBE-Overlay-Client
          path: android-overlay/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

const ACCENT_SWATCHES = ['#FF2A43', '#22D3EE', '#10B981', '#F59E0B', '#A855F7', '#F4F4F5'];

const CROSSHAIR_STYLES: Array<{ value: CrosshairStyle; label: string }> = [
  { value: 'cross', label: 'Cross' },
  { value: 'dot', label: 'Dot' },
  { value: 'circle', label: 'Ring' },
  { value: 'tshape', label: 'T-Shape' },
  { value: 'arrow', label: 'Chevron' },
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Real 16x16 pixel preview matching renderCrosshairPng in mcpackBuilder.ts */
const CrosshairPreviewCanvas: React.FC<{
  style: CrosshairStyle;
  color: string;
  thickness: number;
  outline: boolean;
}> = ({ style, color, thickness, outline }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    const t = Math.max(1, Math.min(3, Math.round(thickness)));
    const start = Math.floor(8 - t / 2);

    const drawShape = (fill: string, pad: number) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = fill;
      if (style === 'dot') {
        ctx.fillRect(7 - pad, 7 - pad, 2 + pad * 2, 2 + pad * 2);
      } else if (style === 'circle') {
        ctx.lineWidth = 1.4 + pad;
        ctx.beginPath();
        ctx.arc(8, 8, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillRect(7 - pad, 7 - pad, 2 + pad * 2, 2 + pad * 2);
      } else if (style === 'tshape') {
        ctx.fillRect(3 - pad, start - pad, 10 + pad * 2, t + pad * 2);
        ctx.fillRect(start - pad, start - pad, t + pad * 2, 6 + pad * 2);
      } else if (style === 'arrow') {
        ctx.lineWidth = t + pad * 1.4;
        ctx.beginPath();
        ctx.moveTo(4, 10);
        ctx.lineTo(8, 5);
        ctx.lineTo(12, 10);
        ctx.stroke();
      } else {
        ctx.fillRect(2 - pad, start - pad, 12 + pad * 2, t + pad * 2);
        ctx.fillRect(start - pad, 2 - pad, t + pad * 2, 12 + pad * 2);
      }
    };

    if (outline) drawShape('rgba(0,0,0,0.85)', 1);
    drawShape(color, 0);
  }, [style, color, thickness, outline]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      className="h-12 w-12 rounded-lg border border-white/10 bg-[#2a3038] p-1"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

/** Real 16x16 pixel preview matching renderLowFirePng in mcpackBuilder.ts */
const LowFirePreviewCanvas: React.FC<{ heightPct: number; soulTint: boolean }> = ({
  heightPct,
  soulTint,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    const maxH = Math.max(2, Math.min(12, Math.round((heightPct / 100) * 14)));
    for (let x = 0; x < 16; x++) {
      const wave = (x * 5) % Math.max(2, Math.ceil(maxH * 0.55));
      const h = Math.max(2, maxH - wave);
      ctx.fillStyle = soulTint ? '#0EA5E9' : '#F97316';
      ctx.fillRect(x, 16 - h, 1, h);
      if (h >= 3) {
        ctx.fillStyle = soulTint ? '#BAE6FD' : '#FDE047';
        ctx.fillRect(x, 15, 1, 1);
      }
    }
  }, [heightPct, soulTint]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      className="h-12 w-12 rounded-lg border border-white/10 bg-[#1a1617]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

const ToggleButton: React.FC<{
  enabled: boolean;
  onToggle: () => void;
  label?: string;
}> = ({ enabled, onToggle, label }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={enabled}
    aria-label={label}
    className={`min-w-[82px] rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
      enabled
        ? 'bg-[#229a3b] text-white hover:bg-[#27b044]'
        : 'bg-[#7d1c26] text-rose-100 hover:bg-[#96222e]'
    }`}
  >
    {enabled ? 'Enabled' : 'Disabled'}
  </button>
);

export function App() {
  const [tab, setTab] = useState<StudioTab>('resource');
  const [config, setConfig] = usePersistentState<PackConfig>(
    'flarial_real_pack_config_v1',
    DEFAULT_PACK_CONFIG,
  );
  const [enabledScripts, setEnabledScripts] = usePersistentState<string[]>(
    'flarial_real_scripts_v1',
    ['action_bar_hud', 'death_coords', 'low_hp_alert'],
  );
  const [expandedScript, setExpandedScript] = useState<string | null>(null);
  const [customServerName, setCustomServerName] = useState('');
  const [customServerAddr, setCustomServerAddr] = useState('');
  const [customServerPort, setCustomServerPort] = useState('19132');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 3500);
  };

  const copyText = async (text: string, id: string, okMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showNotice(okMsg);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      showNotice('Copy failed — please select and copy manually.');
    }
  };

  const patch = (next: Partial<PackConfig>) => {
    setConfig((prev) => ({ ...prev, ...next }));
  };

  const enabledPackCount = useMemo(
    () =>
      [
        config.crosshairEnabled,
        config.lowFireEnabled,
        config.noPumpkinEnabled,
        config.clearFogEnabled,
        config.darkHotbarEnabled,
        config.noWeatherEnabled,
        config.hudTagEnabled,
      ].filter(Boolean).length,
    [config],
  );

  const selectedScriptTemplates = useMemo(
    () => SCRIPT_TEMPLATES.filter((s) => enabledScripts.includes(s.id)),
    [enabledScripts],
  );

  const scriptsNeedBeta = useMemo(
    () => selectedScriptTemplates.some((s) => Boolean(s.command)),
    [selectedScriptTemplates],
  );

  const handleDownloadResourcePack = async () => {
    if (enabledPackCount === 0) {
      showNotice('Enable at least one real texture/fog tweak first.');
      return;
    }
    setBusy(true);
    try {
      const modules = JSON.parse(JSON.stringify(DEFAULT_MODULE_STATES));
      Object.keys(modules).forEach((k) => {
        modules[k].enabled = false;
      });
      modules.crosshair = {
        enabled: config.crosshairEnabled,
        settings: {
          style: config.crosshairStyle,
          color: config.crosshairColor,
          thickness: config.crosshairThickness,
          outline: config.crosshairOutline,
        },
      };
      modules.low_fire = {
        enabled: config.lowFireEnabled,
        settings: {
          fireHeight: config.fireHeight,
          hideOverlay: config.soulFire,
        },
      };
      modules.no_pumpkin = { enabled: config.noPumpkinEnabled, settings: {} };
      modules.no_fog = {
        enabled: config.clearFogEnabled,
        settings: {
          overworldFog: config.fogOverworld,
          waterFog: config.fogWater,
          lavaFog: config.fogLava,
          snowFog: config.fogSnow,
        },
      };
      modules.dark_hotbar = {
        enabled: config.darkHotbarEnabled,
        settings: {
          slotOpacity: config.hotbarOpacity,
          useThemeAccent: config.hotbarAccent,
        },
      };
      modules.fps_boost = {
        enabled: config.noWeatherEnabled,
        settings: { noWeather: true },
      };
      modules.no_hurt_cam = {
        enabled: config.hudTagEnabled,
        settings: { showClientTag: config.hudTagEnabled },
      };
      modules.item_physics = { enabled: false, settings: {} };
      modules.freelook = { enabled: false, settings: {} };
      modules.fullbright = { enabled: false, settings: {} };

      const profile: ClientProfile = {
        id: 'real_studio',
        name: 'Real Pack',
        themeId: 'flarial_crimson',
        selectedVersion: '1.21.50',
        packName: config.packName.trim() || 'Flarial BE Pack',
        modules,
        hudLayout: {},
        enabledScripts,
        globalHudOpacity: 0.85,
        globalHudRounding: 10,
        globalHudBlur: false,
        showWatermark: config.hudTagEnabled,
      };

      const res = await buildFlarialMcpack(profile, config.accent);
      triggerDownload(res.blob, res.filename);
      showNotice(`Downloaded ${res.filename} (${res.fileCount} real files)`);
    } catch {
      showNotice('Failed to generate .mcpack file.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadScriptsPack = async () => {
    if (selectedScriptTemplates.length === 0) {
      showNotice('Select at least one script to export.');
      return;
    }
    setBusy(true);
    try {
      const res = await buildScriptsBehaviorPack(
        selectedScriptTemplates,
        config.packName.trim() || 'Flarial BE',
        config.accent,
      );
      triggerDownload(res.blob, res.filename);
      showNotice(
        res.usesBeta
          ? `Downloaded ${res.filename} (enable Beta APIs in World Settings)`
          : `Downloaded ${res.filename} (stable @minecraft/server)`,
      );
    } catch {
      showNotice('Failed to generate scripts .mcpack.');
    } finally {
      setBusy(false);
    }
  };

  const openServerDeepLink = (name: string, address: string, port: number) => {
    const cleanAddr = address.trim();
    const cleanName = name.trim() || cleanAddr;
    if (!cleanAddr) {
      showNotice('Enter a valid server address.');
      return;
    }
    const url = `minecraft://?addExternalServer=${encodeURIComponent(cleanName)}|${encodeURIComponent(`${cleanAddr}:${port}`)}`;
    window.location.href = url;
    showNotice(`Opening Minecraft Bedrock to add ${cleanName}...`);
  };

  const toggleScript = (id: string) => {
    setEnabledScripts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div
      className="min-h-screen bg-[#100c0d] text-[#f5f2f2]"
      style={{ ['--fl-accent' as string]: config.accent }}
    >
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#2e2426] bg-[#141011]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <FlarialEmblem size={30} className="shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-white">
                Flarial BE Studio
              </h1>
              <p className="truncate text-xs text-zinc-400">
                Real .mcpack packs, @minecraft/server scripts &amp; honest Android overlay
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              tab === 'scripts'
                ? void handleDownloadScriptsPack()
                : void handleDownloadResourcePack()
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60"
            style={{ backgroundColor: config.accent }}
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">
              {tab === 'scripts' ? 'Download Scripts BP' : 'Download .mcpack'}
            </span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <nav className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pb-2.5">
          {(
            [
              { id: 'resource', label: 'Resource Pack', icon: Package },
              { id: 'scripts', label: 'Scripts Pack', icon: Code2 },
              { id: 'servers', label: 'Servers', icon: Server },
              { id: 'apk', label: 'Real Android APK', icon: Smartphone },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#382c2f] text-white border border-white/15'
                    : 'text-zinc-400 border border-transparent hover:bg-[#241d1f] hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" style={active ? { color: config.accent } : undefined} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5 pb-16">
        {/* Honesty Banner */}
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-[#231914] p-4 text-xs leading-relaxed text-zinc-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-300">
              No fake shapes or mock toggles — only what truly works on Minecraft Bedrock
            </p>
            <p className="mt-1 text-zinc-300">
              The YouTube Flarial mobile client uses closed-source C++ memory injection into{' '}
              <code className="rounded bg-black/40 px-1 py-0.5 text-[11px] text-amber-200">
                libminecraftpe.so
              </code>
              . A normal Android overlay app cannot read or modify Minecraft&apos;s engine. Every
              fake widget has been removed — below you get real downloadable{' '}
              <span className="font-medium text-white">.mcpack</span> textures/fogs, real{' '}
              <span className="font-medium text-white">@minecraft/server</span> scripts, real
              server links, and the cleaned 4-tool Android overlay APK.
            </p>
          </div>
        </div>

        {/* Toast notice */}
        {notice && (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-[#1f181a] px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
            {notice}
          </div>
        )}

        {/* TAB 1: RESOURCE PACK */}
        {tab === 'resource' && (
          <section className="space-y-4">
            {/* Pack identity bar */}
            <div className="fl-panel grid gap-4 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Pack Name inside Minecraft
                </label>
                <input
                  type="text"
                  value={config.packName}
                  onChange={(e) => patch({ packName: e.target.value })}
                  placeholder="Flarial BE Pack"
                  className="w-full rounded-xl border border-white/10 bg-[#141011] px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                />
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Accent Color (Pack Icon, Hotbar Border &amp; HUD Tag)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select accent ${hex}`}
                      onClick={() => patch({ accent: hex, crosshairColor: hex })}
                      className={`h-8 w-8 rounded-lg border-2 transition ${
                        config.accent.toLowerCase() === hex.toLowerCase()
                          ? 'scale-105 border-white'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.accent}
                    onChange={(e) => patch({ accent: e.target.value })}
                    className="h-8 w-10 cursor-pointer rounded-lg border border-white/15 bg-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Real modules grid */}
            <div className="grid gap-3 md:grid-cols-2">
              {/* Custom Crosshair */}
              <div className="fl-panel flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Crosshair className="mt-0.5 h-5 w-5 shrink-0" style={{ color: config.accent }} />
                    <div>
                      <h2 className="text-sm font-bold text-white">Custom Crosshair</h2>
                      <p className="text-xs text-zinc-400">
                        Exports real <code className="text-zinc-300">textures/ui/crosshair.png</code>
                      </p>
                    </div>
                  </div>
                  <ToggleButton
                    enabled={config.crosshairEnabled}
                    onToggle={() => patch({ crosshairEnabled: !config.crosshairEnabled })}
                    label="Toggle Custom Crosshair"
                  />
                </div>

                {config.crosshairEnabled && (
                  <div className="space-y-3 border-t border-white/5 pt-3">
                    <div className="flex items-center gap-3">
                      <CrosshairPreviewCanvas
                        style={config.crosshairStyle}
                        color={config.crosshairColor}
                        thickness={config.crosshairThickness}
                        outline={config.crosshairOutline}
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {CROSSHAIR_STYLES.map((st) => (
                          <button
                            key={st.value}
                            type="button"
                            onClick={() => patch({ crosshairStyle: st.value })}
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                              config.crosshairStyle === st.value
                                ? 'bg-white text-black'
                                : 'bg-[#2a2123] text-zinc-300 hover:bg-[#382c2f]'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1 text-zinc-300">
                        <span>Thickness: {config.crosshairThickness}px</span>
                        <input
                          type="range"
                          min={1}
                          max={3}
                          step={1}
                          value={config.crosshairThickness}
                          onChange={(e) => patch({ crosshairThickness: Number(e.target.value) })}
                          className="fl-slider"
                        />
                      </label>
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-zinc-300">
                          <input
                            type="checkbox"
                            checked={config.crosshairOutline}
                            onChange={(e) => patch({ crosshairOutline: e.target.checked })}
                            className="h-4 w-4 accent-[#FF2A43]"
                          />
                          Outline
                        </label>
                        <input
                          type="color"
                          value={config.crosshairColor}
                          onChange={(e) => patch({ crosshairColor: e.target.value })}
                          className="h-8 w-10 cursor-pointer rounded border border-white/15 bg-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Low Fire */}
              <div className="fl-panel flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Flame className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
                    <div>
                      <h2 className="text-sm font-bold text-white">Low Fire</h2>
                      <p className="text-xs text-zinc-400">
                        Exports real <code className="text-zinc-300">fire_0.png</code> &amp;{' '}
                        <code className="text-zinc-300">fire_1.png</code>
                      </p>
                    </div>
                  </div>
                  <ToggleButton
                    enabled={config.lowFireEnabled}
                    onToggle={() => patch({ lowFireEnabled: !config.lowFireEnabled })}
                    label="Toggle Low Fire"
                  />
                </div>

                {config.lowFireEnabled && (
                  <div className="flex items-center gap-3 border-t border-white/5 pt-3">
                    <LowFirePreviewCanvas heightPct={config.fireHeight} soulTint={config.soulFire} />
                    <div className="flex-1 space-y-2 text-xs">
                      <label className="block space-y-1 text-zinc-300">
                        <span>Flame height: {config.fireHeight}%</span>
                        <input
                          type="range"
                          min={15}
                          max={70}
                          step={5}
                          value={config.fireHeight}
                          onChange={(e) => patch({ fireHeight: Number(e.target.value) })}
                          className="fl-slider"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-zinc-300">
                        <input
                          type="checkbox"
                          checked={config.soulFire}
                          onChange={(e) => patch({ soulFire: e.target.checked })}
                          className="h-4 w-4 accent-[#0EA5E9]"
                        />
                        Blue soul fire tint
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Glass Dark Hotbar */}
              <div className="fl-panel flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <LayoutGrid className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                    <div>
                      <h2 className="text-sm font-bold text-white">Glass Dark Hotbar</h2>
                      <p className="text-xs text-zinc-400">
                        Exports real <code className="text-zinc-300">hotbar_0..8.png</code> +
                        selected frame
                      </p>
                    </div>
                  </div>
                  <ToggleButton
                    enabled={config.darkHotbarEnabled}
                    onToggle={() => patch({ darkHotbarEnabled: !config.darkHotbarEnabled })}
                    label="Toggle Glass Dark Hotbar"
                  />
                </div>

                {config.darkHotbarEnabled && (
                  <div className="space-y-3 border-t border-white/5 pt-3 text-xs">
                    <div className="flex items-center justify-center gap-1 rounded-lg bg-[#20262e] p-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-8 w-8 border"
                          style={{
                            backgroundColor: `rgba(14,11,14,${Math.max(0.25, config.hotbarOpacity / 100)})`,
                            borderColor:
                              i === 2
                                ? config.hotbarAccent
                                  ? config.accent
                                  : '#FFFFFF'
                                : 'rgba(255,255,255,0.16)',
                            borderWidth: i === 2 ? 2 : 1,
                          }}
                        />
                      ))}
                    </div>
                    <label className="block space-y-1 text-zinc-300">
                      <span>Slot darkness: {config.hotbarOpacity}%</span>
                      <input
                        type="range"
                        min={30}
                        max={95}
                        step={5}
                        value={config.hotbarOpacity}
                        onChange={(e) => patch({ hotbarOpacity: Number(e.target.value) })}
                        className="fl-slider"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-zinc-300">
                      <input
                        type="checkbox"
                        checked={config.hotbarAccent}
                        onChange={(e) => patch({ hotbarAccent: e.target.checked })}
                        className="h-4 w-4 accent-[#FF2A43]"
                      />
                      Match selected slot border to accent color
                    </label>
                  </div>
                )}
              </div>

              {/* Clear Fog */}
              <div className="fl-panel flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <h2 className="text-sm font-bold text-white">Clear Fog</h2>
                      <p className="text-xs text-zinc-400">
                        Exports valid Bedrock <code className="text-zinc-300">fogs/*.json</code>
                      </p>
                    </div>
                  </div>
                  <ToggleButton
                    enabled={config.clearFogEnabled}
                    onToggle={() => patch({ clearFogEnabled: !config.clearFogEnabled })}
                    label="Toggle Clear Fog"
                  />
                </div>

                {config.clearFogEnabled && (
                  <div className="grid grid-cols-2 gap-2 border-t border-white/5 pt-3 text-xs text-zinc-300">
                    {(
                      [
                        ['fogOverworld', 'Overworld Air'],
                        ['fogWater', 'Underwater'],
                        ['fogLava', 'Lava'],
                        ['fogSnow', 'Powder Snow'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={config[key]}
                          onChange={(e) => patch({ [key]: e.target.checked })}
                          className="h-4 w-4 accent-[#10B981]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* No Pumpkin Blur */}
              <div className="fl-panel flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-2.5">
                  <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  <div>
                    <h2 className="text-sm font-bold text-white">No Pumpkin Blur</h2>
                    <p className="text-xs text-zinc-400">
                      Replaces <code className="text-zinc-300">textures/misc/pumpkinblur.png</code>{' '}
                      with transparent PNG
                    </p>
                  </div>
                </div>
                <ToggleButton
                  enabled={config.noPumpkinEnabled}
                  onToggle={() => patch({ noPumpkinEnabled: !config.noPumpkinEnabled })}
                  label="Toggle No Pumpkin Blur"
                />
              </div>

              {/* No Rain / Snow */}
              <div className="fl-panel flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-2.5">
                  <CloudRain className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
                  <div>
                    <h2 className="text-sm font-bold text-white">No Rain &amp; Snow</h2>
                    <p className="text-xs text-zinc-400">
                      Replaces <code className="text-zinc-300">rain.png</code> &amp;{' '}
                      <code className="text-zinc-300">snow.png</code> for cleaner visuals &amp; FPS
                    </p>
                  </div>
                </div>
                <ToggleButton
                  enabled={config.noWeatherEnabled}
                  onToggle={() => patch({ noWeatherEnabled: !config.noWeatherEnabled })}
                  label="Toggle No Rain and Snow"
                />
              </div>

              {/* HUD Watermark Tag */}
              <div className="fl-panel flex items-start justify-between gap-3 p-4 md:col-span-2">
                <div className="flex items-start gap-2.5">
                  <Tag className="mt-0.5 h-5 w-5 shrink-0 text-zinc-300" />
                  <div>
                    <h2 className="text-sm font-bold text-white">HUD Pack Tag</h2>
                    <p className="text-xs text-zinc-400">
                      Adds a clean top-left text label via{' '}
                      <code className="text-zinc-300">ui/hud_screen.json</code> inside Minecraft
                      Bedrock
                    </p>
                  </div>
                </div>
                <ToggleButton
                  enabled={config.hudTagEnabled}
                  onToggle={() => patch({ hudTagEnabled: !config.hudTagEnabled })}
                  label="Toggle HUD Pack Tag"
                />
              </div>
            </div>

            {/* Download Action */}
            <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-white/10 bg-[#1a1416] p-4 sm:flex-row sm:items-center">
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-white">{enabledPackCount} of 7</span> real
                tweaks enabled. Open the downloaded <code className="text-white">.mcpack</code> in
                Minecraft → Settings → Global Resources.
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDownloadResourcePack()}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-60"
                style={{ backgroundColor: config.accent }}
              >
                <Download className="h-4 w-4" />
                Download Resource Pack (.mcpack)
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: SCRIPTS PACK */}
        {tab === 'scripts' && (
          <section className="space-y-4">
            <div className="fl-panel flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Real @minecraft/server Behavior Pack
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  These scripts read <span className="text-white">real</span> player coordinates,
                  health, world day, kills &amp; effects directly inside your Bedrock worlds.
                </p>
              </div>
              <span
                className={`w-fit rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  scriptsNeedBeta
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {scriptsNeedBeta
                  ? 'Uses 1.13.0-beta (Enable Beta APIs)'
                  : 'Uses Stable 1.11.0 API'}
              </span>
            </div>

            <div className="space-y-3">
              {SCRIPT_TEMPLATES.map((tpl) => {
                const active = enabledScripts.includes(tpl.id);
                const open = expandedScript === tpl.id;
                return (
                  <div key={tpl.id} className="fl-panel p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{tpl.name}</h3>
                          <span className="rounded bg-[#2d2326] px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                            {tpl.category}
                          </span>
                          {tpl.command && (
                            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              {tpl.command} · Beta APIs
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">{tpl.description}</p>
                      </div>
                      <ToggleButton
                        enabled={active}
                        onToggle={() => toggleScript(tpl.id)}
                        label={`Toggle ${tpl.name}`}
                      />
                    </div>

                    <div className="mt-3 flex items-center gap-3 border-t border-white/5 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedScript(open ? null : tpl.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white"
                      >
                        {open ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        {open ? 'Hide JS code' : 'View JS code'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyText(tpl.code, tpl.id, `Copied ${tpl.name}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white"
                      >
                        {copiedId === tpl.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy
                      </button>
                    </div>

                    {open && (
                      <pre className="fl-scroll mt-3 max-h-64 overflow-auto rounded-xl border border-white/10 bg-[#0d0a0b] p-3 font-mono text-[11px] leading-relaxed text-zinc-200">
                        {tpl.code}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-white/10 bg-[#1a1416] p-4 sm:flex-row sm:items-center">
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-white">
                  {selectedScriptTemplates.length} scripts
                </span>{' '}
                selected. Import <code className="text-white">flarial-be-scripts.mcpack</code> →
                Activate under World Settings → Behavior Packs
                {scriptsNeedBeta ? ' (turn ON Beta APIs).' : '.'}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDownloadScriptsPack()}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-60"
                style={{ backgroundColor: config.accent }}
              >
                <Download className="h-4 w-4" />
                Download Scripts BP (.mcpack)
              </button>
            </div>
          </section>
        )}

        {/* TAB 3: SERVERS */}
        {tab === 'servers' && (
          <section className="space-y-4">
            {/* Custom server form */}
            <div className="fl-panel p-4">
              <h2 className="text-sm font-bold text-white">Add Custom Bedrock Server</h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Uses Minecraft&apos;s real{' '}
                <code className="text-zinc-300">minecraft://?addExternalServer=</code> deep link.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto]">
                <input
                  type="text"
                  value={customServerName}
                  onChange={(e) => setCustomServerName(e.target.value)}
                  placeholder="Server name"
                  className="rounded-xl border border-white/10 bg-[#141011] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <input
                  type="text"
                  value={customServerAddr}
                  onChange={(e) => setCustomServerAddr(e.target.value)}
                  placeholder="play.example.net"
                  className="rounded-xl border border-white/10 bg-[#141011] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <input
                  type="number"
                  value={customServerPort}
                  onChange={(e) => setCustomServerPort(e.target.value)}
                  placeholder="19132"
                  className="rounded-xl border border-white/10 bg-[#141011] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <button
                  type="button"
                  onClick={() =>
                    openServerDeepLink(
                      customServerName,
                      customServerAddr,
                      Number(customServerPort) || 19132,
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition active:scale-95"
                  style={{ backgroundColor: config.accent }}
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {FEATURED_SERVERS.map((srv) => (
                <div key={srv.id} className="fl-panel flex flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">{srv.name}</h3>
                      <span className="rounded bg-[#2d2326] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {srv.region}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{srv.mode}</p>
                    <p className="mt-1.5 font-mono text-xs text-zinc-200">
                      {srv.address}:{srv.port}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openServerDeepLink(srv.name, srv.address, srv.port)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-white transition active:scale-95"
                      style={{ backgroundColor: config.accent }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Add to Minecraft
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `${srv.address}:${srv.port}`,
                          srv.id,
                          `Copied ${srv.address}:${srv.port}`,
                        )
                      }
                      className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#261e20] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#33292b]"
                    >
                      {copiedId === srv.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: REAL ANDROID APK */}
        {tab === 'apk' && (
          <section className="space-y-4">
            <div className="fl-panel p-4">
              <h2 className="text-sm font-bold text-white">
                What Actually Works Inside the Cleaned Android APK
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Everything fake inside <code className="text-zinc-300">android-overlay/</code> was
                deleted. The rebuilt APK keeps only 4 real OS-level tools drawn over original
                Minecraft Bedrock (<code className="text-zinc-300">com.mojang.minecraftpe</code>):
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    icon: Crosshair,
                    title: 'Pass-Through Center Crosshair',
                    desc: 'Uses FLAG_NOT_TOUCHABLE so all taps pass right through to Minecraft. 4 outlined styles (cross, dot, circle, tshape).',
                  },
                  {
                    icon: Clock,
                    title: 'Real System Clock',
                    desc: 'Live device time (HH:mm) in a draggable overlay badge.',
                  },
                  {
                    icon: Timer,
                    title: 'Real Millisecond Stopwatch',
                    desc: 'Uses SystemClock.elapsedRealtime() with real Start / Pause / Reset controls.',
                  },
                  {
                    icon: BatteryCharging,
                    title: 'Real Screen Hz + Battery %',
                    desc: 'Reads actual display.refreshRate and Android BatteryManager level.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="fl-row flex items-start gap-3 p-3.5">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: config.accent }} />
                    <div>
                      <h3 className="text-xs font-bold text-white">{title}</h3>
                      <p className="mt-0.5 text-xs text-zinc-400">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="fl-panel space-y-3 p-4">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4" style={{ color: config.accent }} />
                <h2 className="text-sm font-bold text-white">
                  Build &amp; Download APK From Phone (GitHub Actions)
                </h2>
              </div>
              <ol className="space-y-1.5 text-xs text-zinc-300">
                <li>1. Push/sync this updated project to your GitHub repo.</li>
                <li>
                  2. Open GitHub on your phone → <strong className="text-white">Actions</strong> →{' '}
                  <strong className="text-white">Build Flarial BE Overlay APK</strong>.
                </li>
                <li>3. Wait ~1–2 minutes for Gradle 8.7 to finish compiling.</li>
                <li>
                  4. Download <strong className="text-white">FlarialBE-Overlay-Client</strong>{' '}
                  under <strong className="text-white">Artifacts</strong> and install the APK.
                </li>
                <li>
                  5. Grant <strong className="text-white">Display over other apps</strong>, then tap{' '}
                  <strong className="text-white">Launch Minecraft + Real Overlay</strong>.
                </li>
              </ol>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      new Blob([WORKFLOW_YAML], { type: 'text/yaml' }),
                      'build-apk.yml',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: config.accent }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download build-apk.yml
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(WORKFLOW_YAML, 'yml', 'Copied build-apk.yml')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#261e20] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#33292b]"
                >
                  {copiedId === 'yml' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy YAML
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      <OfflineIndicator />
    </div>
  );
}

export default App;
