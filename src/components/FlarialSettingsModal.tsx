import React, { useState } from 'react';
import { Code2, Download, ExternalLink, Package, RotateCcw, Server, Smartphone, X } from 'lucide-react';
import { FEATURED_SERVERS, SCRIPT_TEMPLATES } from '../data/themes';
import { ClientProfile } from '../types/client';
import { buildFlarialMcpack, buildScriptsBehaviorPack } from '../utils/mcpackBuilder';

interface FlarialSettingsModalProps {
  open: boolean;
  onClose: () => void;
  moduleStates: Record<string, { enabled: boolean; favorite: boolean; settings: Record<string, string | number | boolean> }>;
  onResetAll: () => void;
}

export const FlarialSettingsModal: React.FC<FlarialSettingsModalProps> = ({
  open,
  onClose,
  moduleStates,
  onResetAll,
}) => {
  const [tab, setTab] = useState<'export' | 'servers' | 'apk'>('export');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const toPackProfile = (): ClientProfile => ({
    id: 'flarial_active',
    name: 'Flarial',
    themeId: 'flarial_crimson',
    selectedVersion: '1.21.50',
    packName: 'Flarial BE Client Pack',
    enabledScripts: ['action_bar_hud', 'death_coords', 'night_vision_toggle'],
    globalHudOpacity: 0.78,
    globalHudRounding: 8,
    globalHudBlur: true,
    showWatermark: true,
    hudLayout: {},
    modules: {
      crosshair: {
        enabled: Boolean(moduleStates.crosshair?.enabled),
        settings: {
          style: 'cross',
          color: String(moduleStates.crosshair?.settings?.color || '#FFFFFF'),
          thickness: Number(moduleStates.crosshair?.settings?.thickness || 2),
          outline: Boolean(moduleStates.crosshair?.settings?.outline ?? true),
        },
      },
      low_fire: {
        enabled: Boolean(moduleStates.low_fire?.enabled),
        settings: {
          fireHeight: Number(moduleStates.low_fire?.settings?.height || 35),
          hideOverlay: false,
        },
      },
      no_pumpkin: { enabled: Boolean(moduleStates.no_pumpkin?.enabled), settings: {} },
      dark_hotbar: {
        enabled: Boolean(moduleStates.better_inventory?.enabled || moduleStates.armor_hud?.enabled),
        settings: { useThemeAccent: true, slotOpacity: 72 },
      },
      fps_boost: {
        enabled: Boolean(moduleStates.weather_changer?.enabled),
        settings: { noWeather: true },
      },
      no_fog: {
        enabled: Boolean(moduleStates.fog_changer?.enabled && moduleStates.fog_changer?.settings?.disableFog),
        settings: { overworldFog: true, waterFog: true, lavaFog: true, snowFog: true },
      },
      fullbright: {
        enabled: Boolean(moduleStates.fullbright?.enabled),
        settings: {},
      },
      item_physics: {
        enabled: Boolean(moduleStates.item_physics?.enabled),
        settings: {
          flatDrop: Boolean(moduleStates.item_physics?.settings?.flatDrop ?? true),
          rotationSpeed: Number(moduleStates.item_physics?.settings?.rotationSpeed || 180),
          groundScale: Number(moduleStates.item_physics?.settings?.groundScale || 0.92),
        },
      },
      freelook: {
        enabled: Boolean(moduleStates.freelook?.enabled),
        settings: { hudHint: true },
      },
      no_hurt_cam: {
        enabled: true,
        settings: { showClientTag: true },
      },
    },
  });

  const downloadMcpack = async () => {
    setBusy(true);
    try {
      const { blob, filename, fileCount } = await buildFlarialMcpack(toPackProfile(), '#FF2A43');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setStatus(`Downloaded ${filename} (${fileCount} files) — tap to import directly into Minecraft Bedrock.`);
    } catch {
      setStatus('Failed to generate .mcpack.');
    } finally {
      setBusy(false);
    }
  };

  const downloadScripts = async () => {
    setBusy(true);
    try {
      const { blob, filename } = await buildScriptsBehaviorPack(
        SCRIPT_TEMPLATES.slice(0, 4),
        'Flarial BE',
        '#FF2A43',
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setStatus(`Downloaded ${filename} — enable "Beta APIs" in World Settings -> Experiments.`);
    } catch {
      setStatus('Failed to generate scripts pack.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="fl-panel w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="text-base font-bold text-white">Flarial BE Settings & Exports</h2>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/8 hover:bg-white/14 flex items-center justify-center text-zinc-200"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Subtabs */}
        <div className="flex gap-1.5 px-5 pt-3">
          {[
            { id: 'export', label: 'Packs & Scripts', icon: Package },
            { id: 'servers', label: 'Servers', icon: Server },
            { id: 'apk', label: 'Android APK', icon: Smartphone },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'export' | 'servers' | 'apk')}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
                style={{
                  backgroundColor: active ? '#FF2A43' : 'rgba(255,255,255,0.06)',
                  color: active ? '#fff' : '#d4d4d8',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto fl-scroll p-5 space-y-3">
          {status && (
            <div className="rounded-xl bg-[#FF2A43]/15 border border-[#FF2A43]/40 px-3.5 py-2.5 text-xs text-zinc-100">
              {status}
            </div>
          )}

          {tab === 'export' && (
            <>
              <div className="fl-row p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">Export Resource Pack (.mcpack)</div>
                    <p className="text-xs text-zinc-400">
                      Bundles your active Crosshair, Low Fire, No Pumpkin Blur, Clear Fog, Glass Hotbar, No Rain/Snow, and Freelook HUD tag for original Minecraft Bedrock.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={downloadMcpack}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FF2A43] hover:bg-[#ff4259] px-4 py-2 text-xs font-bold text-white transition disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .mcpack
                </button>
              </div>

              <div className="fl-row p-4 space-y-2.5">
                <div>
                  <div className="text-sm font-bold text-white">Export Bedrock Scripts (.mcpack)</div>
                  <p className="text-xs text-zinc-400">
                    Bundles Actionbar Coords & Day, Death Coords, Low HP Alert, and <code className="text-zinc-200">!fb</code> Fullbright command using <code className="text-zinc-200">@minecraft/server</code>.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={downloadScripts}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/18 px-4 py-2 text-xs font-bold text-white transition disabled:opacity-60"
                >
                  <Code2 className="h-3.5 w-3.5 text-[#FF2A43]" />
                  Download Scripts BP
                </button>
              </div>

              <div className="fl-row p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Reset All Modules</div>
                  <p className="text-xs text-zinc-400">Restores all toggles, sliders & positions to Flarial defaults.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setStatus('All modules & HUD positions reset to defaults.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7D1C26] hover:bg-[#9b2230] px-3 py-2 text-xs font-bold text-white shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </>
          )}

          {tab === 'servers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FEATURED_SERVERS.map((srv) => (
                <div key={srv.id} className="fl-row p-3 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="text-sm font-bold text-white">{srv.name}</div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {srv.address}:{srv.port}
                    </div>
                  </div>
                  <a
                    href={`minecraft://?addExternalServer=${encodeURIComponent(srv.name)}|${srv.address}:${srv.port}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF2A43] hover:bg-[#ff4259] py-1.5 text-xs font-bold text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Join in Minecraft
                  </a>
                </div>
              ))}
            </div>
          )}

          {tab === 'apk' && (
            <div className="fl-row p-4 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <div className="text-sm font-bold text-white">Build Native Android Overlay APK (No USB)</div>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Push/sync this project to your GitHub repository.</li>
                <li>Open GitHub on your phone → <strong>Actions</strong> tab → <strong>Build Flarial BE Overlay APK</strong>.</li>
                <li>Download <strong>FlarialBE-Overlay-Client</strong> from <strong>Artifacts</strong> and install <code>app-debug.apk</code>.</li>
                <li>Grant <strong>Display over other apps</strong>, then tap <strong>Launch</strong> to open Minecraft Bedrock with the floating red F button.</li>
              </ol>
              <p className="text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2.5">
                Honest limit: Android overlays sit on top of original Minecraft without injecting into its C++ engine (no root). Pair with the <code>.mcpack</code> for real in-game resource tweaks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
