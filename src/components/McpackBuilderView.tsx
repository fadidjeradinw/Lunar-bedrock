import React, { useState } from 'react';
import { CheckCircle2, Download, Package } from 'lucide-react';
import { CrosshairStyle, McpackConfig } from '../types/client';
import { buildLunarMcpack } from '../utils/mcpackBuilder';

interface Props {
  config: McpackConfig;
  onChange: (next: McpackConfig) => void;
}

const CROSSHAIR_COLORS = ['#38BDF8', '#F8FAFC', '#22C55E', '#F59E0B', '#F43F5E', '#A78BFA'];

export const McpackBuilderView: React.FC<Props> = ({ config, onChange }) => {
  const [building, setBuilding] = useState(false);
  const [resultInfo, setResultInfo] = useState<{ filename: string; fileCount: number } | null>(null);

  const toggle = (key: keyof McpackConfig) => {
    onChange({ ...config, [key]: !config[key] });
  };

  const handleDownload = async () => {
    setBuilding(true);
    try {
      const { blob, filename, fileCount } = await buildLunarMcpack(config);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setResultInfo({ filename, fileCount });
    } finally {
      setBuilding(false);
    }
  };

  const features: Array<{ key: keyof McpackConfig; title: string; desc: string }> = [
    {
      key: 'itemPhysics',
      title: 'Item Physics',
      desc: 'Bundles entity/item.entity.json, animations, and controller so dropped items lay flat on the ground and tumble in mid-air.',
    },
    {
      key: 'freelookHelper',
      title: 'Freelook Mode Helper',
      desc: 'Adds a clean FREELOOK indicator chip in Bedrock HUD JSON UI designed to pair with F5 or the Android overlay Freelook toggle.',
    },
    {
      key: 'crosshairEnabled',
      title: 'Custom Crosshair',
      desc: 'Replaces textures/ui/crosshair.png with your selected reticle style and accent color.',
    },
    {
      key: 'lowFire',
      title: 'Low Fire',
      desc: 'Lowers fire flames to the bottom edge of the screen for crystal-clear PvP visibility.',
    },
    {
      key: 'noPumpkinBlur',
      title: 'No Pumpkin Blur',
      desc: 'Replaces textures/misc/pumpkinblur.png with a transparent texture for full vision.',
    },
    {
      key: 'clearHotbar',
      title: 'Dark Lunar Hotbar',
      desc: 'Applies translucent obsidian hotbar slots with a crisp selected-slot border.',
    },
    {
      key: 'fpsBoostParticles',
      title: 'FPS Boost (Hide Rain & Snow)',
      desc: 'Replaces heavy rain and snow streaks with transparent sheets for cleaner frames.',
    },
    {
      key: 'darkUiTheme',
      title: 'Lunar HUD Tag (JSON UI)',
      desc: 'Displays a subtle client label in the top-left corner inside original Minecraft Bedrock.',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Client <span className="font-mono text-sky-400">.mcpack</span> Builder
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generates a real Minecraft Bedrock resource pack on-device — tap it to import directly into original Minecraft.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={building}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[46px]"
        >
          <Download className="h-4 w-4" />
          <span>{building ? 'Generating...' : 'Build & Download .mcpack'}</span>
        </button>
      </div>

      {resultInfo && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4 text-sm text-emerald-100">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
          <div>
            <div className="font-semibold">
              Created <span className="font-mono">{resultInfo.filename}</span> ({resultInfo.fileCount} files)!
            </div>
            <p className="mt-1 text-xs text-emerald-200/85">
              Open the file from your Downloads folder with <strong>Minecraft</strong>, then go to Settings → Global Resources and activate it.
            </p>
          </div>
        </div>
      )}

      {/* Live Preview + Toggles */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#10141C] p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-bold text-white mb-1">In-Game Preview</h2>
            <p className="text-xs text-slate-400">Live preview of crosshair, hotbar, low fire, Item Physics drop, and Freelook chip.</p>
          </div>

          <div className="relative h-60 rounded-xl border border-white/10 overflow-hidden bg-gradient-to-b from-[#203652] via-[#2C4B68] to-[#1E3B2B] flex items-center justify-center">
            <div className="absolute left-3 top-2.5 flex flex-col gap-0.5 font-mono text-[10px] font-bold drop-shadow">
              {config.darkUiTheme && (
                <span style={{ color: config.crosshairColor }}>
                  {config.packName || 'Lunar BE Client'}
                </span>
              )}
              {config.freelookHelper && (
                <span className="text-emerald-300">FREELOOK READY · F5 / CAM</span>
              )}
            </div>

            {/* Crosshair preview */}
            {config.crosshairEnabled && (
              <div className="relative z-10 flex items-center justify-center">
                {config.crosshairStyle === 'dot' ? (
                  <span className="block h-2 w-2 rounded-full" style={{ backgroundColor: config.crosshairColor }} />
                ) : config.crosshairStyle === 'circle' ? (
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full border-2"
                    style={{ borderColor: config.crosshairColor }}
                  >
                    <span className="h-1 w-1 rounded-full" style={{ backgroundColor: config.crosshairColor }} />
                  </span>
                ) : (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    {config.crosshairStyle === 'cross' && (
                      <line x1="12" y1="3" x2="12" y2="21" stroke={config.crosshairColor} strokeWidth={config.crosshairThickness} />
                    )}
                    {config.crosshairStyle === 'tshape' && (
                      <line x1="12" y1="12" x2="12" y2="21" stroke={config.crosshairColor} strokeWidth={config.crosshairThickness} />
                    )}
                    <line x1="3" y1="12" x2="21" y2="12" stroke={config.crosshairColor} strokeWidth={config.crosshairThickness} />
                  </svg>
                )}
              </div>
            )}

            {/* Dropped item preview showing flat Item Physics vs floating upright */}
            <div className="absolute right-6 bottom-12 flex flex-col items-center gap-1">
              <div
                className={`h-5 w-5 rounded-[3px] border border-sky-200/80 bg-sky-400/85 shadow-lg transition-all duration-300 ${
                  config.itemPhysics ? 'rotate-[78deg] skew-x-12 translate-y-2 scale-y-50' : '-translate-y-2 rotate-12'
                }`}
              />
              <span className="font-mono text-[9px] text-slate-200/90 bg-black/50 px-1.5 py-0.5 rounded">
                {config.itemPhysics ? 'Flat Drop' : 'Vanilla Bob'}
              </span>
            </div>

            {/* Low fire vs normal fire */}
            <div
              className={`absolute inset-x-0 bottom-0 transition-all duration-300 pointer-events-none ${
                config.lowFire ? 'h-6 opacity-80' : 'h-24 opacity-90'
              }`}
              style={{
                background: 'linear-gradient(to top, rgba(249,115,22,0.85), rgba(253,224,71,0.35), transparent)',
              }}
            />

            {/* Hotbar preview */}
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-lg p-1"
              style={{ backgroundColor: config.clearHotbar ? 'rgba(9,11,16,0.78)' : 'rgba(90,95,105,0.85)' }}
            >
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-6 w-6 rounded-[3px] border"
                  style={{
                    borderColor: i === 2 && config.clearHotbar ? config.crosshairColor : 'rgba(255,255,255,0.18)',
                    backgroundColor: i === 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Pack Name</label>
              <input
                type="text"
                value={config.packName}
                onChange={(e) => onChange({ ...config, packName: e.target.value })}
                maxLength={32}
                className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400 min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Crosshair Style &amp; Accent</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['cross', 'dot', 'circle', 'tshape'] as CrosshairStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onChange({ ...config, crosshairStyle: style })}
                    className={`rounded-lg border py-2 text-xs font-medium capitalize transition min-h-[38px] ${
                      config.crosshairStyle === style
                        ? 'border-sky-400 bg-sky-500/18 text-sky-200'
                        : 'border-white/10 bg-[#090B10] text-slate-400 hover:text-white'
                    }`}
                  >
                    {style === 'tshape' ? 'T-Bar' : style}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                {CROSSHAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => onChange({ ...config, crosshairColor: hex })}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      config.crosshairColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Toggles List */}
        <div className="lg:col-span-7 space-y-3">
          {features.map((f) => {
            const on = Boolean(config[f.key]);
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => toggle(f.key)}
                className={`w-full flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                  on
                    ? 'border-sky-400/40 bg-[#121927]'
                    : 'border-white/8 bg-[#10141C] hover:border-white/18'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold text-white">{f.title}</div>
                  <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    on ? 'bg-sky-500' : 'bg-white/12'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      on ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            );
          })}

          <div className="rounded-2xl border border-white/8 bg-[#10141C] p-4 flex items-start gap-3">
            <Package className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              This pack is built locally in your browser as a valid Bedrock ZIP/<span className="font-mono">.mcpack</span> with fresh UUIDs and <span className="font-mono">manifest.json</span>. On Bedrock, true independent 360° camera Freelook without turning your character requires a behavior/script add-on or F5 camera toggle — the included HUD helper works alongside the Android overlay Freelook button.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
