import React, { useMemo, useState } from 'react';
import {
  Box,
  Clock,
  CloudOff,
  Compass,
  Crosshair,
  Download,
  Eye,
  Flame,
  FlaskConical,
  Gauge,
  Heart,
  Keyboard,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Minimize2,
  MousePointerClick,
  Package,
  Search,
  Settings2,
  Shield,
  ShieldOff,
  Square,
  Sun,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { FLARIAL_MODULES } from '../data/flarialModules';
import { ClientModuleDef, ClientProfile, ModuleCategory, SupportBadge } from '../types/client';
import { buildFlarialMcpack } from '../utils/mcpackBuilder';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Box,
  Eye,
  Sun,
  Search,
  Crosshair,
  Flame,
  CloudOff,
  ShieldOff,
  Zap,
  LayoutGrid,
  Heart,
  Gauge,
  MousePointerClick,
  Keyboard,
  Shield,
  MapPin,
  Clock,
  Wifi,
  FlaskConical,
  Compass,
  Square,
  Minimize2,
  Package,
  MessageSquare,
};

const CATEGORIES: ModuleCategory[] = [
  'All',
  'Render',
  'HUD',
  'Combat',
  'World',
  'Utility',
  'Performance',
];

const BADGE_CLASS: Record<SupportBadge, string> = {
  MCPACK: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
  OVERLAY: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
  BOTH: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
  SCRIPT: 'bg-violet-500/12 text-violet-300 border-violet-500/25',
};

interface ModulesViewProps {
  profile: ClientProfile;
  accent: string;
  onToggleModule: (moduleId: string) => void;
  onUpdateSetting: (moduleId: string, key: string, value: string | number | boolean) => void;
  onUpdatePackName: (name: string) => void;
  onOpenHudEditor: () => void;
}

export const ModulesView: React.FC<ModulesViewProps> = ({
  profile,
  accent,
  onToggleModule,
  onUpdateSetting,
  onUpdatePackName,
  onOpenHudEditor,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ModuleCategory>('All');
  const [activeSettingsId, setActiveSettingsId] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [packStatus, setPackStatus] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FLARIAL_MODULES.filter((mod) => {
      if (category !== 'All' && mod.category !== category) return false;
      if (!q) return true;
      return (
        mod.name.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q) ||
        mod.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const activeCount = useMemo(
    () => FLARIAL_MODULES.filter((m) => profile.modules[m.id]?.enabled).length,
    [profile.modules],
  );

  const selectedMod: ClientModuleDef | null = useMemo(
    () => FLARIAL_MODULES.find((m) => m.id === activeSettingsId) ?? null,
    [activeSettingsId],
  );

  const handleExportMcpack = async () => {
    setBuilding(true);
    setPackStatus(null);
    try {
      const { blob, filename, fileCount } = await buildFlarialMcpack(profile, accent);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setPackStatus(`Downloaded ${filename} (${fileCount} files) — tap it on phone to import into Minecraft!`);
    } catch {
      setPackStatus('Could not build .mcpack. Please try again.');
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="fl-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              ClickGUI Modules
            </h1>
            <span
              className="rounded-lg px-2.5 py-1 text-xs font-bold font-mono"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {activeCount}/{FLARIAL_MODULES.length} ON
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Configure Flarial-style modules for original Minecraft Bedrock Edition — export as a real{' '}
            <span className="text-zinc-200 font-semibold">.mcpack</span> or run via the floating Android overlay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenHudEditor}
            className="rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-bold text-zinc-100 hover:bg-white/10 transition min-h-[42px]"
          >
            Edit HUD Layout
          </button>
          <button
            type="button"
            onClick={handleExportMcpack}
            disabled={building}
            className="fl-btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition min-h-[42px] disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {building ? 'Building Pack...' : 'Download .mcpack'}
          </button>
        </div>
      </div>

      {packStatus && (
        <div
          className="rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium text-zinc-100 flex items-center justify-between gap-3"
          style={{
            backgroundColor: `${accent}16`,
            borderColor: `${accent}44`,
          }}
        >
          <span>{packStatus}</span>
          <button
            type="button"
            onClick={() => setPackStatus(null)}
            className="text-zinc-400 hover:text-white"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search + Category Pills + Pack Name */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-8">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules (e.g. Item Physics, Freelook, Fullbright, Zoom, Fog)..."
              className="w-full rounded-xl border border-white/10 bg-[#171316] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
            />
          </div>
          <div className="md:col-span-4">
            <input
              type="text"
              value={profile.packName}
              onChange={(e) => onUpdatePackName(e.target.value)}
              placeholder="Pack name"
              aria-label="Exported mcpack name"
              className="w-full rounded-xl border border-white/10 bg-[#171316] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white/[0.03] text-zinc-400 border-white/8 hover:text-white hover:bg-white/[0.06]'
                }`}
                style={active ? { backgroundColor: accent } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* ClickGUI Module Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((mod) => {
          const Icon = ICONS[mod.icon] ?? Box;
          const state = profile.modules[mod.id] ?? {
            enabled: mod.defaultEnabled,
            settings: mod.defaultSettings,
          };
          const enabled = state.enabled;
          const hasSettings = mod.settings.length > 0 || Boolean(mod.note);

          return (
            <div
              key={mod.id}
              className={`fl-card rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all duration-150 ${
                enabled ? 'fl-card-active' : 'hover:border-white/16'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition"
                      style={{
                        backgroundColor: enabled ? `${accent}24` : 'rgba(255,255,255,0.05)',
                        color: enabled ? accent : '#a1a1aa',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-white truncate">{mod.name}</h2>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold border leading-none ${BADGE_CLASS[mod.support]}`}
                        >
                          {mod.support}
                        </span>
                        <span className="text-[11px] text-zinc-500">{mod.category}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">{mod.description}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/6">
                <button
                  type="button"
                  onClick={() => onToggleModule(mod.id)}
                  className={`flex-1 rounded-xl py-2 px-3 text-xs font-bold tracking-wide transition min-h-[38px] ${
                    enabled ? 'text-white' : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                  }`}
                  style={enabled ? { backgroundColor: accent } : undefined}
                >
                  {enabled ? 'ENABLED' : 'DISABLED'}
                </button>

                {hasSettings && (
                  <button
                    type="button"
                    onClick={() => setActiveSettingsId(mod.id)}
                    aria-label={`${mod.name} settings`}
                    className="h-[38px] w-[38px] rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition shrink-0"
                  >
                    <Settings2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="fl-card rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-zinc-200">No modules match &ldquo;{search}&rdquo;</p>
          <p className="text-xs text-zinc-500">Try clearing your search or switching back to All categories.</p>
        </div>
      )}

      {/* Slide-Over Settings Drawer */}
      {selectedMod && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setActiveSettingsId(null)}
        >
          <div
            className="w-full max-w-md bg-[#161215] border-l border-white/10 h-full overflow-y-auto p-5 sm:p-6 flex flex-col gap-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/8">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-xl font-bold text-white">{selectedMod.name}</h3>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold border leading-none ${BADGE_CLASS[selectedMod.support]}`}
                  >
                    {selectedMod.support}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">{selectedMod.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSettingsId(null)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
                aria-label="Close settings"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/8 px-4 py-3">
              <span className="text-sm font-semibold text-white">Module Status</span>
              <button
                type="button"
                onClick={() => onToggleModule(selectedMod.id)}
                className="rounded-lg px-3.5 py-1.5 text-xs font-bold text-white transition"
                style={{
                  backgroundColor: profile.modules[selectedMod.id]?.enabled
                    ? accent
                    : 'rgba(255,255,255,0.12)',
                }}
              >
                {profile.modules[selectedMod.id]?.enabled ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>

            {selectedMod.settings.length > 0 && (
              <div className="space-y-4">
                {selectedMod.settings.map((ctrl) => {
                  const val =
                    profile.modules[selectedMod.id]?.settings[ctrl.key] ??
                    selectedMod.defaultSettings[ctrl.key];

                  if (ctrl.type === 'boolean') {
                    const checked = Boolean(val);
                    return (
                      <label
                        key={ctrl.key}
                        className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-white/8 px-4 py-3 cursor-pointer"
                      >
                        <span className="text-sm text-zinc-200">{ctrl.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => onUpdateSetting(selectedMod.id, ctrl.key, e.target.checked)}
                          className="h-4.5 w-4.5 accent-[#ff2e4c]"
                          style={{ accentColor: accent }}
                        />
                      </label>
                    );
                  }

                  if (ctrl.type === 'slider') {
                    return (
                      <div
                        key={ctrl.key}
                        className="rounded-xl bg-white/[0.03] border border-white/8 px-4 py-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-zinc-200">{ctrl.label}</span>
                          <span className="font-mono text-xs font-bold" style={{ color: accent }}>
                            {val}
                            {ctrl.unit ?? ''}
                          </span>
                        </div>
                        <input
                          type="range"
                          className="fl-range"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.step}
                          value={Number(val)}
                          onChange={(e) =>
                            onUpdateSetting(selectedMod.id, ctrl.key, Number(e.target.value))
                          }
                        />
                      </div>
                    );
                  }

                  if (ctrl.type === 'select') {
                    return (
                      <div
                        key={ctrl.key}
                        className="rounded-xl bg-white/[0.03] border border-white/8 px-4 py-3 space-y-2"
                      >
                        <span className="text-sm text-zinc-200 block">{ctrl.label}</span>
                        <select
                          value={String(val)}
                          onChange={(e) => onUpdateSetting(selectedMod.id, ctrl.key, e.target.value)}
                          className="w-full rounded-lg border border-white/12 bg-[#0E0B0E] px-3 py-2 text-sm text-white focus:outline-none"
                        >
                          {ctrl.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={ctrl.key}
                      className="rounded-xl bg-white/[0.03] border border-white/8 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <span className="text-sm text-zinc-200">{ctrl.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-zinc-400">{String(val)}</span>
                        <input
                          type="color"
                          value={String(val)}
                          onChange={(e) => onUpdateSetting(selectedMod.id, ctrl.key, e.target.value)}
                          className="h-8 w-10 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedMod.note && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100/90">
                <span className="font-bold text-amber-300 block mb-1">Bedrock Compatibility Note</span>
                {selectedMod.note}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
