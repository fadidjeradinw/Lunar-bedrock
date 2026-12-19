import React, { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { DEFAULT_SETTINGS, MOD_DEFINITIONS } from '../data/defaults';
import {
  ClientSettings,
  CrosshairStyle,
  ModCategory,
  ModId,
  TimeMode,
} from '../types/client';

interface Props {
  settings: ClientSettings;
  onUpdateSettings: (next: ClientSettings) => void;
}

const CATEGORIES: Array<{ id: ModCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hud', label: 'HUD' },
  { id: 'pvp', label: 'PvP' },
  { id: 'visual', label: 'Visual' },
  { id: 'mobile', label: 'Mobile' },
];

export const ModsView: React.FC<Props> = ({ settings, onUpdateSettings }) => {
  const [category, setCategory] = useState<ModCategory>('all');
  const [query, setQuery] = useState('');

  const filteredMods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOD_DEFINITIONS.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, query]);

  const toggleMod = (id: ModId) => {
    onUpdateSettings({
      ...settings,
      mods: {
        ...settings.mods,
        [id]: !settings.mods[id],
      },
    });
  };

  const resetDefaults = () => {
    onUpdateSettings({
      ...settings,
      mods: { ...DEFAULT_SETTINGS.mods },
      hudOpacity: DEFAULT_SETTINGS.hudOpacity,
      hudScale: DEFAULT_SETTINGS.hudScale,
      crosshairStyle: DEFAULT_SETTINGS.crosshairStyle,
      crosshairColor: DEFAULT_SETTINGS.crosshairColor,
      crosshairSize: DEFAULT_SETTINGS.crosshairSize,
      zoomFov: DEFAULT_SETTINGS.zoomFov,
      baseFov: DEFAULT_SETTINGS.baseFov,
      renderDistance: DEFAULT_SETTINGS.renderDistance,
      timeMode: DEFAULT_SETTINGS.timeMode,
      sensitivity: DEFAULT_SETTINGS.sensitivity,
      touchSize: DEFAULT_SETTINGS.touchSize,
      touchOpacity: DEFAULT_SETTINGS.touchOpacity,
    });
  };

  const activeCount = Object.values(settings.mods).filter(Boolean).length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Client Mods</h1>
          <p className="mt-1 text-sm text-slate-400">
            <span className="font-mono text-slate-200">{activeCount}</span> of{' '}
            <span className="font-mono">{MOD_DEFINITIONS.length}</span> mods active. Changes apply live in game.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-[#10141C] border border-white/8 p-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition whitespace-nowrap shrink-0 min-h-[36px] ${
                category === c.id
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mods..."
            className="w-full rounded-xl border border-white/10 bg-[#10141C] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-sky-400 min-h-[44px]"
          />
        </div>
      </div>

      {/* Mods Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMods.map((mod) => {
          const enabled = settings.mods[mod.id];
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => toggleMod(mod.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition min-h-[126px] ${
                enabled
                  ? 'border-sky-400/40 bg-[#121927]'
                  : 'border-white/8 bg-[#10141C] hover:border-white/18'
              }`}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="min-w-0">
                  <div className="font-display text-base font-semibold text-white truncate">
                    {mod.name}
                  </div>
                  <div className="mt-0.5 text-xs capitalize text-slate-500">{mod.category}</div>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    enabled ? 'bg-sky-500' : 'bg-white/12'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">{mod.description}</p>
            </button>
          );
        })}
      </div>

      {/* Fine-Tuning Panel */}
      <section className="rounded-2xl border border-white/8 bg-[#10141C] p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Mod Settings</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Adjust crosshair style, field of view, sky override, and touch controls.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Crosshair style */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Crosshair Style</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['cross', 'dot', 'circle', 'tshape'] as CrosshairStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, crosshairStyle: style })}
                  className={`rounded-lg border py-2 text-xs font-medium capitalize transition min-h-[40px] ${
                    settings.crosshairStyle === style
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {style === 'tshape' ? 'T-Bar' : style}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              {['#F8FAFC', '#38BDF8', '#22C55E', '#F59E0B', '#F43F5E'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set crosshair color ${hex}`}
                  onClick={() => onUpdateSettings({ ...settings, crosshairColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    settings.crosshairColor === hex ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Time Override */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Time Changer</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['day', 'sunset', 'night', 'cycle'] as TimeMode[]).map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, timeMode: tm })}
                  className={`rounded-lg border py-2 text-xs font-medium capitalize transition min-h-[40px] ${
                    settings.timeMode === tm
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {tm}
                </button>
              ))}
            </div>
            <label className="mt-4 flex items-center justify-between text-xs text-slate-300">
              <span>Sound Effects</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  settings.soundEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-white/5 text-slate-400 border border-white/10'
                }`}
              >
                {settings.soundEnabled ? 'Enabled' : 'Muted'}
              </button>
            </label>
          </div>

          {/* FOV & Distance */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Base FOV</span>
                <span className="font-mono text-sky-300">{settings.baseFov}°</span>
              </div>
              <input
                type="range"
                min={55}
                max={105}
                value={settings.baseFov}
                onChange={(e) => onUpdateSettings({ ...settings, baseFov: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Render Distance</span>
                <span className="font-mono text-sky-300">{settings.renderDistance}m</span>
              </div>
              <input
                type="range"
                min={28}
                max={80}
                value={settings.renderDistance}
                onChange={(e) => onUpdateSettings({ ...settings, renderDistance: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Look Sensitivity</span>
                <span className="font-mono text-sky-300">{settings.sensitivity.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={settings.sensitivity}
                onChange={(e) => onUpdateSettings({ ...settings, sensitivity: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
