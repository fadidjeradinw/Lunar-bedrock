import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  DoorOpen,
  ExternalLink,
  List,
  Orbit,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Star,
} from 'lucide-react';
import { FlarialEmblem } from './components/FlarialEmblem';
import { FlarialIcon } from './components/FlarialIcon';
import { FlarialSettingsModal } from './components/FlarialSettingsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  DEFAULT_FLARIAL_STATE,
  DEFAULT_WIDGET_POSITIONS,
  FLARIAL_CATALOG,
  FLARIAL_CATEGORIES,
  FlarialCategory,
  FlarialModule,
  ModuleSettingItem,
} from './data/flarialCatalog';
import { usePersistentState } from './hooks/usePersistentState';

type ScreenMode = 'launcher' | 'loading' | 'game' | 'clickgui' | 'edit_hud';

interface SavedModState {
  enabled: boolean;
  favorite: boolean;
  settings: Record<string, string | number | boolean>;
}

interface WidgetPos {
  label: string;
  x: number;
  y: number;
  scale: number;
}

const SUNSET_BG = '/src/assets/images/hero_lunar_world_1797671178133.jpg';
const WORLD_BG = '/src/assets/images/world_skypvp_arena_1797671179204.jpg';

export default function App() {
  const [mode, setMode] = useState<ScreenMode>('launcher');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [modStates, setModStates] = usePersistentState<Record<string, SavedModState>>(
    'flarial_exact_mods_v1',
    DEFAULT_FLARIAL_STATE,
  );
  const [widgetPos, setWidgetPos] = usePersistentState<Record<string, WidgetPos>>(
    'flarial_exact_positions_v1',
    DEFAULT_WIDGET_POSITIONS,
  );

  // ClickGUI UI state
  const [selectedModId, setSelectedModId] = useState<string>('armor_hud');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  // Edit HUD state
  const [editTool, setEditTool] = useState<'move' | 'resize'>('move');
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origScale: number;
  } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Live widget states
  const [fps, setFps] = useState(91);
  const [clockText, setClockText] = useState('12:00');
  const [clicks, setClicks] = useState<number[]>([]);
  const [keysDown, setKeysDown] = useState<Record<string, boolean>>({});
  const [zoomActive, setZoomActive] = useState(false);
  const [freelookActive, setFreelookActive] = useState(false);
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  // Safe getter merging defaults
  const getMod = (id: string): SavedModState => {
    const def = DEFAULT_FLARIAL_STATE[id];
    const cur = modStates?.[id];
    if (!cur) return def ?? { enabled: false, favorite: false, settings: {} };
    return {
      enabled: Boolean(cur.enabled),
      favorite: Boolean(cur.favorite),
      settings: { ...(def?.settings || {}), ...(cur.settings || {}) },
    };
  };

  const toggleMod = (id: string) => {
    const cur = getMod(id);
    setModStates((prev) => ({
      ...prev,
      [id]: { ...cur, enabled: !cur.enabled },
    }));
  };

  const toggleFav = (id: string) => {
    const cur = getMod(id);
    setModStates((prev) => ({
      ...prev,
      [id]: { ...cur, favorite: !cur.favorite },
    }));
  };

  const setModSetting = (id: string, key: string, value: string | number | boolean) => {
    const cur = getMod(id);
    setModStates((prev) => ({
      ...prev,
      [id]: { ...cur, settings: { ...cur.settings, [key]: value } },
    }));
  };

  const resetModule = (mod: FlarialModule) => {
    const defaults = Object.fromEntries(mod.settings.map((s) => [s.key, s.defaultValue]));
    setModStates((prev) => ({
      ...prev,
      [mod.id]: { ...getMod(mod.id), settings: defaults },
    }));
    showToast(`${mod.name} reset`);
  };

  const handleLaunch = () => {
    setMode('loading');
    setTimeout(() => setMode('clickgui'), 850);
  };

  // Live FPS counter
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 600) {
        setFps(Math.min(240, Math.round((frames * 1000) / (now - last))));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Live clock
  useEffect(() => {
    const upd = () => {
      const f24 = Boolean(getMod('clock').settings.format24 ?? true);
      setClockText(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: !f24,
        }),
      );
    };
    upd();
    const id = setInterval(upd, 1000);
    return () => clearInterval(id);
  }, [modStates?.clock?.settings?.format24]);

  // Stopwatch
  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => setSwElapsed((t) => t + 0.1), 100);
    return () => clearInterval(id);
  }, [swRunning]);

  // CPS cleaner & WASD keys
  useEffect(() => {
    const clean = setInterval(() => {
      const now = performance.now();
      setClicks((prev) => prev.filter((t) => now - t < 1000));
    }, 150);
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(k)) setKeysDown((p) => ({ ...p, [k]: true }));
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(k)) setKeysDown((p) => ({ ...p, [k]: false }));
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      clearInterval(clean);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Edit HUD pointer drag handlers
  const startWidgetDrag = (e: React.PointerEvent, id: string) => {
    if (mode !== 'edit_hud') return;
    e.stopPropagation();
    const pos = widgetPos[id] ?? DEFAULT_WIDGET_POSITIONS[id];
    if (!pos) return;
    dragRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      origScale: pos.scale,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const moveWidgetDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!d || !rect || mode !== 'edit_hud') return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (editTool === 'move') {
      const nx = Math.max(0, Math.min(92, d.origX + (dx / rect.width) * 100));
      const ny = Math.max(0, Math.min(90, d.origY + (dy / rect.height) * 100));
      setWidgetPos((prev) => ({
        ...prev,
        [d.id]: { ...(prev[d.id] ?? DEFAULT_WIDGET_POSITIONS[d.id]), x: nx, y: ny },
      }));
    } else {
      const ns = Math.max(0.55, Math.min(2.0, d.origScale + dx / 180));
      setWidgetPos((prev) => ({
        ...prev,
        [d.id]: { ...(prev[d.id] ?? DEFAULT_WIDGET_POSITIONS[d.id]), scale: Number(ns.toFixed(2)) },
      }));
    }
  };

  const endWidgetDrag = () => {
    dragRef.current = null;
  };

  const selectedMod = useMemo(
    () => FLARIAL_CATALOG.find((m) => m.id === selectedModId) ?? FLARIAL_CATALOG[0],
    [selectedModId],
  );

  // Visual filter computed directly from live Visual modules
  const sceneFilter = useMemo(() => {
    const blurred = mode === 'clickgui';
    const parts: string[] = [];
    if (blurred) parts.push('blur(10px)');
    if (getMod('fullbright').enabled) parts.push('brightness(1.12)');
    if (getMod('deepfry').enabled) parts.push('contrast(1.85) saturate(2.3)');
    else if (getMod('saturation').enabled) {
      parts.push(`saturate(${Number(getMod('saturation').settings.amount || 1.25)})`);
    }
    if (getMod('time_changer').enabled) {
      const hr = Number(getMod('time_changer').settings.hour ?? 14);
      if (hr < 6 || hr > 19) parts.push('brightness(0.68) hue-rotate(15deg)');
    }
    return parts.join(' ');
  }, [mode, modStates]);

  const sceneZoom = useMemo(() => {
    let s = 1;
    if (zoomActive && getMod('zoom').enabled) {
      s *= Number(getMod('zoom').settings.factor || 2.0);
    }
    const ro = getMod('render_options');
    if (ro.enabled && ro.settings.overrideFov) {
      const fov = Number(ro.settings.fov || 110);
      s *= Math.max(0.85, Math.min(1.4, 95 / fov));
    }
    if (freelookActive) s = Math.max(s, 1.05);
    return s;
  }, [zoomActive, freelookActive, modStates]);

  const groupedSections = useMemo(() => {
    const map: Record<string, ModuleSettingItem[]> = {};
    for (const s of selectedMod.settings) {
      const sec = s.section || 'Settings';
      if (!map[sec]) map[sec] = [];
      map[sec].push(s);
    }
    return Object.entries(map);
  }, [selectedMod]);

  const filteredByCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FLARIAL_CATEGORIES.map((cat) => {
      const items = FLARIAL_CATALOG.filter((m) => {
        if (m.category !== cat) return false;
        if (!q) return true;
        return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
      }).sort((a, b) => Number(getMod(b.id).favorite) - Number(getMod(a.id).favorite));
      return { cat, items };
    }).filter((g) => g.items.length > 0);
  }, [searchQuery, modStates]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning!';
    if (h < 18) return 'Good Afternoon!';
    return 'Good Evening!';
  }, []);

  // ===================== LAUNCHER SCREEN =====================
  if (mode === 'launcher') {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#120b0c] flex flex-col items-center justify-center p-6">
        <img
          src={SUNSET_BG}
          alt="Minecraft Bedrock sunset backdrop"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: 'brightness(0.62) saturate(1.18)' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,8,10,0.45) 0%, rgba(160,62,48,0.28) 45%, rgba(12,8,10,0.92) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center text-center w-full max-w-xs">
          <div className="mb-4">
            <FlarialEmblem size={56} />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">{greeting}</h1>
          <p className="text-sm text-zinc-200/85 mt-1 mb-7">Ready to play?</p>

          <button
            type="button"
            onClick={handleLaunch}
            className="w-full h-12 rounded-xl bg-[#FF2A43] hover:bg-[#ff4259] active:scale-[0.99] transition text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#FF2A43]/30"
          >
            <ExternalLink className="h-4.5 w-4.5" />
            Launch
          </button>

          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            className="w-full h-12 rounded-xl bg-[#2a2224]/95 hover:bg-[#362c2f] transition text-white font-semibold text-base flex items-center justify-center gap-2 mt-3 border border-white/10"
          >
            <Settings className="h-4.5 w-4.5" />
            Settings
          </button>

          <a
            href="minecraft://"
            className="mt-5 text-[11px] font-semibold text-[#FF5E71] hover:text-white underline underline-offset-4 transition"
          >
            Open original Minecraft Bedrock directly
          </a>
        </div>

        <p className="absolute bottom-4 inset-x-4 text-center text-[9px] uppercase tracking-wider text-zinc-300/60">
          NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
        </p>

        <FlarialSettingsModal
          open={settingsModalOpen}
          onClose={() => setSettingsModalOpen(false)}
          moduleStates={modStates}
          onResetAll={() => {
            setModStates(DEFAULT_FLARIAL_STATE);
            setWidgetPos(DEFAULT_WIDGET_POSITIONS);
          }}
        />
      </div>
    );
  }

  // ===================== LOADING SCREEN =====================
  if (mode === 'loading') {
    return (
      <div className="h-screen w-screen bg-[#151112] flex flex-col items-center justify-center gap-4">
        <div className="animate-pulse">
          <FlarialEmblem size={68} />
        </div>
        <span className="text-sm font-medium text-zinc-300">Loading...</span>
      </div>
    );
  }

  // ===================== HELPER TO WRAP HUD WIDGETS =====================
  const wrapHud = (id: string, node: React.ReactNode) => {
    const pos = widgetPos[id] ?? DEFAULT_WIDGET_POSITIONS[id];
    if (!pos) return null;
    const isEdit = mode === 'edit_hud';
    return (
      <div
        key={id}
        onPointerDown={(e) => startWidgetDrag(e, id)}
        onPointerMove={moveWidgetDrag}
        onPointerUp={endWidgetDrag}
        onPointerCancel={endWidgetDrag}
        style={{
          position: 'absolute',
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          transform: `scale(${pos.scale})`,
          transformOrigin: 'top left',
          touchAction: 'none',
        }}
        className={`no-select ${isEdit ? 'cursor-move z-30' : 'z-10'}`}
      >
        {isEdit ? (
          <div className="relative border border-white/90 bg-white/[0.06] pt-0.5">
            <span className="absolute -top-4 left-0 text-[9px] font-medium text-white whitespace-nowrap drop-shadow">
              {pos.label}
            </span>
            {node}
          </div>
        ) : (
          node
        )}
      </div>
    );
  };

  // ===================== RENDER LIVE GAME + CLICKGUI + EDIT HUD =====================
  const fpsMod = getMod('fps');
  const fpsText = String(fpsMod.settings.format || 'FPS:{value}').replace('{value}', String(fps));
  const fogMod = getMod('fog_changer');
  const blockOutlineMod = getMod('block_outline');
  const dirMod = getMod('direction_hud');
  const dirHeading = Number(dirMod.settings.heading ?? 67);
  const crosshairMod = getMod('crosshair');

  return (
    <div
      ref={stageRef}
      onClick={() => {
        if (mode === 'game') setClicks((p) => [...p.filter((t) => performance.now() - t < 1000), performance.now()]);
      }}
      className="relative h-screen w-screen overflow-hidden bg-[#1e2d40] select-none"
    >
      {/* Minecraft Bedrock World Background */}
      <img
        src={WORLD_BG}
        alt="Minecraft Bedrock in-game preview"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover transition-all duration-300"
        style={{
          filter: sceneFilter || 'none',
          transform: `scale(${mode === 'clickgui' ? sceneZoom * 1.05 : sceneZoom})`,
        }}
      />

      {/* Fog Changer live tint */}
      {fogMod.enabled && fogMod.settings.changeColor && !fogMod.settings.disableFog && (
        <div
          className="absolute inset-0 pointer-events-none mix-blend-screen opacity-20"
          style={{ backgroundColor: String(fogMod.settings.color || '#3B7EB5') }}
        />
      )}

      {/* Top vanilla Bedrock buttons simulation */}
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 flex gap-1 z-10 pointer-events-none opacity-80">
        {['👁', '💬', '≡'].map((sym, i) => (
          <div
            key={i}
            className="fl-hud-slot h-7 w-7 flex items-center justify-center text-xs text-zinc-200"
          >
            {sym}
          </div>
        ))}
      </div>

      {/* Center Custom Crosshair */}
      {crosshairMod.enabled && mode !== 'clickgui' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <svg
            width={Number(crosshairMod.settings.size || 18)}
            height={Number(crosshairMod.settings.size || 18)}
            viewBox="0 0 24 24"
          >
            <rect
              x="3"
              y={12 - Number(crosshairMod.settings.thickness || 2) / 2}
              width="18"
              height={Number(crosshairMod.settings.thickness || 2)}
              fill={String(crosshairMod.settings.color || '#FFFFFF')}
            />
            <rect
              x={12 - Number(crosshairMod.settings.thickness || 2) / 2}
              y="3"
              width={Number(crosshairMod.settings.thickness || 2)}
              height="18"
              fill={String(crosshairMod.settings.color || '#FFFFFF')}
            />
          </svg>
        </div>
      )}

      {/* Block Outline visual preview */}
      {blockOutlineMod.enabled && mode === 'game' && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-4 h-16 w-16 pointer-events-none opacity-75"
          style={{
            border: `${Math.max(1, Number(blockOutlineMod.settings.width || 0.02) * 120)}px solid ${String(
              blockOutlineMod.settings.color || '#4EA8FF',
            )}`,
            backgroundColor: blockOutlineMod.settings.overlay3d
              ? `${String(blockOutlineMod.settings.color || '#4EA8FF')}28`
              : 'transparent',
          }}
        />
      )}

      {/* Circular Floating Flarial Button (Game Mode) */}
      {mode === 'game' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMode('clickgui');
          }}
          aria-label="Open Flarial ClickGUI"
          className="absolute left-4 top-[22%] z-20 h-11 w-11 rounded-full bg-[#120e0f]/95 border border-white/15 flex items-center justify-center shadow-xl hover:scale-105 transition"
        >
          <FlarialEmblem size={24} />
        </button>
      )}

      {/* ================= LIVE HUD WIDGETS ================= */}
      {fpsMod.enabled &&
        wrapHud(
          'fps',
          <div
            className="px-4 py-1 text-white font-semibold tracking-tight whitespace-nowrap"
            style={{
              backgroundColor: fpsMod.settings.bg ? 'rgba(30,44,58,0.68)' : 'transparent',
              borderRadius: `${Number(fpsMod.settings.rounding || 0) * 20}px`,
              fontSize: `${Math.max(10, Number(fpsMod.settings.textScale || 0.67) * 22)}px`,
            }}
          >
            {fpsText}
          </div>,
        )}

      {getMod('armor_hud').enabled &&
        wrapHud(
          'armor_hud',
          <div
            className={`flex ${getMod('armor_hud').settings.vertical ? 'flex-col' : 'flex-row'}`}
            style={{ gap: `${Math.max(0, (Number(getMod('armor_hud').settings.spacing || 0.91) - 0.85) * 14)}px` }}
          >
            {[0, 1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className={`h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center ${
                  getMod('armor_hud').settings.slotTexture ? 'fl-hud-slot' : 'bg-black/45 border border-white/15'
                }`}
              >
                {slot < 4 && <Shield className="h-4 w-4 text-zinc-400/70" />}
              </div>
            ))}
          </div>,
        )}

      {getMod('direction_hud').enabled &&
        wrapHud(
          'direction_hud',
          <div className="flex flex-col items-center pointer-events-none">
            <div className="flex items-end gap-2.5 text-zinc-200 font-medium text-xs tracking-wide border-t border-white/35 pt-1 px-2">
              {['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'].map((dir, i) => (
                <div key={dir} className="flex flex-col items-center">
                  <div className="w-[1px] h-2.5 bg-white/75 mb-0.5" />
                  <span className={i === 4 ? 'text-white font-bold' : 'text-zinc-300/80'}>
                    {dir}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-white font-bold text-sm -mt-1 drop-shadow">
              {dirHeading.toFixed(2)}
            </div>
          </div>,
        )}

      {getMod('stop_watch').enabled &&
        wrapHud(
          'stop_watch',
          <div className="flex items-center gap-1">
            <div className="px-4 py-1.5 bg-black/55 text-white text-sm font-medium">
              {swElapsed === 0 && !swRunning ? 'Stop Watch' : `${swElapsed.toFixed(1)}s`}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSwRunning((r) => !r);
              }}
              className="h-8 w-7 bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              aria-label="Toggle stopwatch"
            >
              {swRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSwRunning(false);
                setSwElapsed(0);
              }}
              className="h-8 w-7 bg-black/55 text-white text-xs font-bold flex items-center justify-center hover:bg-black/75"
              aria-label="Reset stopwatch"
            >
              C
            </button>
          </div>,
        )}

      {getMod('coordinates').enabled &&
        wrapHud(
          'coordinates',
          <div
            className="px-2.5 py-1 text-xs font-mono text-white"
            style={{ backgroundColor: getMod('coordinates').settings.bg ? 'rgba(0,0,0,0.55)' : 'transparent' }}
          >
            <div>XYZ: 124 68 -392</div>
            {getMod('coordinates').settings.nether && <div className="text-zinc-300 text-[10px]">N: 15 68 -49</div>}
          </div>,
        )}

      {getMod('clock').enabled &&
        wrapHud(
          'clock',
          <div
            className="px-3 py-1 text-xs font-mono text-white"
            style={{ backgroundColor: getMod('clock').settings.bg ? 'rgba(0,0,0,0.55)' : 'transparent' }}
          >
            {clockText}
          </div>,
        )}

      {getMod('cps').enabled &&
        wrapHud(
          'cps',
          <div
            className="px-3 py-1 text-xs font-mono text-white"
            style={{ backgroundColor: getMod('cps').settings.bg ? 'rgba(0,0,0,0.55)' : 'transparent' }}
          >
            CPS: {clicks.length}
          </div>,
        )}

      {getMod('keystrokes').enabled &&
        wrapHud(
          'keystrokes',
          <div className="flex flex-col items-center gap-1">
            <div
              className={`h-8 w-8 flex items-center justify-center text-xs font-bold border border-white/20 ${
                keysDown.w ? 'bg-[#FF2A43] text-white' : 'bg-black/55 text-white'
              }`}
            >
              W
            </div>
            <div className="flex gap-1">
              {['a', 's', 'd'].map((k) => (
                <div
                  key={k}
                  className={`h-8 w-8 flex items-center justify-center text-xs font-bold border border-white/20 ${
                    keysDown[k] ? 'bg-[#FF2A43] text-white' : 'bg-black/55 text-white'
                  }`}
                >
                  {k.toUpperCase()}
                </div>
              ))}
            </div>
          </div>,
        )}

      {/* Minecraft-style Right Shortcut Buttons */}
      {getMod('quick_drop').enabled &&
        wrapHud(
          'quick_drop',
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              showToast('Quick Drop triggered');
            }}
            className="fl-hud-slot h-12 w-12 flex items-center justify-center text-white"
          >
            <Check className="h-6 w-6 stroke-[2.5]" />
          </button>,
        )}

      {getMod('tab_list').enabled &&
        wrapHud(
          'tab_list',
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              showToast('Tab List toggled');
            }}
            className="fl-hud-slot h-12 w-12 flex items-center justify-center text-white"
          >
            <List className="h-6 w-6" />
          </button>,
        )}

      {getMod('zoom').enabled &&
        wrapHud(
          'zoom',
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomActive((v) => !v);
            }}
            className={`fl-hud-slot h-12 w-12 flex items-center justify-center ${
              zoomActive ? 'text-[#FF2A43]' : 'text-white'
            }`}
          >
            <Search className="h-6 w-6" />
          </button>,
        )}

      {getMod('freelook').enabled &&
        wrapHud(
          'freelook',
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFreelookActive((v) => !v);
              showToast(!freelookActive ? 'FreeLook ON (F5 / Camera)' : 'FreeLook OFF');
            }}
            className={`fl-hud-slot h-12 w-12 flex items-center justify-center ${
              freelookActive ? 'text-[#FF2A43]' : 'text-white'
            }`}
          >
            <Orbit className="h-6 w-6" />
          </button>,
        )}

      {getMod('skin_stealer').enabled &&
        mode === 'clickgui' &&
        wrapHud(
          'skin_stealer',
          <div
            className={getMod('skin_stealer').settings.gameBg ? 'fl-hud-slot h-12 w-12 flex items-center justify-center' : 'h-12 w-12 flex items-center justify-center rounded-lg'}
            style={{
              backgroundColor: getMod('skin_stealer').settings.gameBg
                ? undefined
                : String(getMod('skin_stealer').settings.bgColor || '#3a2c2f'),
              color: String(getMod('skin_stealer').settings.iconColor || '#FFFFFF'),
            }}
          >
            <FlarialIcon name="Copy" className="h-5 w-5" />
          </div>,
        )}

      {/* Subtle bottom Minecraft touch hotbar preview */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 hidden sm:flex pointer-events-none opacity-80">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className={`fl-hud-slot h-9 w-9 ${i === 5 ? 'ring-2 ring-white/80 z-10' : ''}`}
          />
        ))}
      </div>

      {/* ================= HUD EDIT MODE (EXACT SCREENSHOT STYLE) ================= */}
      {mode === 'edit_hud' && (
        <div className="absolute inset-0 fl-edit-grid z-20 pointer-events-none">
          <div className="absolute top-4 left-4 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setMode('clickgui')}
              className="rounded-lg bg-[#241d1f] border border-white/15 px-4 py-1.5 text-xs font-bold text-white hover:bg-[#342a2d]"
            >
              Exit
            </button>
            <button
              type="button"
              onClick={() => setEditTool('move')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold text-white transition ${
                editTool === 'move' ? 'bg-[#8e309e]' : 'bg-[#241d1f] border border-white/15'
              }`}
            >
              Move
            </button>
            <button
              type="button"
              onClick={() => setEditTool('resize')}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold text-white transition ${
                editTool === 'resize' ? 'bg-[#8e309e]' : 'bg-[#241d1f] border border-white/15'
              }`}
            >
              Resize
            </button>
          </div>
          <p className="absolute bottom-14 left-1/2 -translate-x-1/2 text-[11px] font-medium text-white/80 bg-black/50 px-3 py-1 rounded-md">
            {editTool === 'move'
              ? 'Drag any box to reposition it'
              : 'Drag any box left/right to resize it'}
          </p>
        </div>
      )}

      {/* ================= DUAL-PANEL FLOATING CLICKGUI ================= */}
      {mode === 'clickgui' && (
        <div className="absolute inset-0 z-30 flex items-center justify-between gap-3 p-2.5 sm:p-5 pointer-events-none">
          {/* LEFT PANEL: MODULES */}
          <div
            className={`${
              mobileSettingsOpen ? 'hidden sm:flex' : 'flex'
            } fl-panel pointer-events-auto w-full sm:w-[320px] md:w-[345px] h-full max-h-[86vh] flex-col overflow-hidden`}
          >
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/8 bg-[#1e1719]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('launcher')}
                  className="p-1 hover:opacity-80"
                  title="Back to Launcher"
                >
                  <FlarialEmblem size={24} />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsModalOpen(true)}
                  aria-label="Open Settings"
                  className="h-8 w-8 rounded-lg bg-[#2a2123] hover:bg-[#3a2f32] flex items-center justify-center text-zinc-200"
                >
                  <Settings className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode('edit_hud')}
                  aria-label="Edit HUD Layout"
                  className="h-8 w-8 rounded-lg bg-[#2a2123] hover:bg-[#3a2f32] flex items-center justify-center text-zinc-200"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen((o) => !o)}
                  aria-label="Search modules"
                  className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                    searchOpen ? 'bg-[#FF2A43] text-white' : 'bg-[#2a2123] hover:bg-[#3a2f32] text-zinc-200'
                  }`}
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileSettingsOpen(false);
                  setMode('game');
                }}
                aria-label="Close ClickGUI"
                className="h-8 w-8 rounded-lg bg-[#2a2123] hover:bg-[#3a2f32] flex items-center justify-center text-zinc-200"
              >
                <DoorOpen className="h-4 w-4" />
              </button>
            </div>

            {searchOpen && (
              <div className="px-3 pt-2.5">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search modules..."
                  autoFocus
                  className="w-full rounded-lg bg-[#282022] border border-white/10 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF2A43]"
                />
              </div>
            )}

            {/* Module Scroll List */}
            <div className="flex-1 overflow-y-auto fl-scroll px-2.5 py-2 space-y-2">
              {filteredByCategory.map(({ cat, items }) => {
                const isClosed = Boolean(collapsedCats[cat]);
                return (
                  <div key={cat} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setCollapsedCats((p) => ({ ...p, [cat]: !p[cat] }))}
                      className="flex items-center gap-1.5 px-1.5 py-1 text-xs font-semibold text-zinc-200 hover:text-white"
                    >
                      {isClosed ? (
                        <ChevronRight className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      <span>{cat}</span>
                    </button>

                    {!isClosed &&
                      items.map((mod) => {
                        const st = getMod(mod.id);
                        const isSel = selectedModId === mod.id;
                        return (
                          <div
                            key={mod.id}
                            onClick={() => {
                              setSelectedModId(mod.id);
                              if (window.innerWidth < 640) setMobileSettingsOpen(true);
                            }}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 cursor-pointer transition ${
                              isSel ? 'fl-row-selected' : 'fl-row hover:bg-[#2e2628]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FlarialIcon name={mod.icon} className="h-4.5 w-4.5 text-white shrink-0" />
                              <span className="text-[13px] font-medium text-white truncate">
                                {mod.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFav(mod.id);
                                }}
                                aria-label={`Favorite ${mod.name}`}
                                className="p-0.5"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    st.favorite ? 'fill-[#FF2A43] text-[#FF2A43]' : 'text-zinc-400/70'
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMod(mod.id);
                                }}
                                className={`min-w-[74px] rounded-md px-2.5 py-1 text-[11px] font-bold text-white transition ${
                                  st.enabled
                                    ? 'bg-[#229a3b] hover:bg-[#28b045]'
                                    : 'bg-[#7D1C26] hover:bg-[#962330]'
                                }`}
                              >
                                {st.enabled ? 'Enabled' : 'Disabled'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT PANEL: MODULE SETTINGS */}
          <div
            className={`${
              mobileSettingsOpen ? 'flex w-full' : 'hidden sm:flex sm:w-[320px] md:w-[350px]'
            } fl-panel pointer-events-auto h-full max-h-[86vh] flex-col overflow-hidden`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/8 bg-[#1e1719]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSettingsOpen(false)}
                  className="sm:hidden h-7 px-2 rounded-md bg-white/10 text-[11px] font-bold text-white shrink-0"
                >
                  ←
                </button>
                <FlarialIcon name={selectedMod.icon} className="h-6 w-6 text-white shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-white truncate">{selectedMod.name}</h2>
                  <p className="text-[10px] text-zinc-400 truncate">{selectedMod.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetModule(selectedMod)}
                aria-label="Reset module settings"
                className="h-8 w-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Settings Body with red left line */}
            <div className="flex-1 overflow-y-auto fl-scroll px-4 py-3">
              {selectedMod.settings.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-xs text-zinc-400">
                  This module has no settings yet.
                </div>
              ) : (
                <div className="border-l-2 border-[#FF2A43] pl-3.5 space-y-5">
                  {groupedSections.map(([section, items]) => (
                    <div key={section} className="space-y-2.5">
                      <div>
                        <h3 className="text-lg font-medium text-white">{section}</h3>
                        <div className="h-[2px] w-16 bg-[#FF2A43] mt-0.5 rounded-full" />
                      </div>

                      {items.map((ctrl) => {
                        const val = getMod(selectedMod.id).settings[ctrl.key] ?? ctrl.defaultValue;

                        if (ctrl.type === 'toggle') {
                          const on = Boolean(val);
                          return (
                            <div key={ctrl.key} className="fl-row px-3 py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white">{ctrl.label}</div>
                                <div className="text-[10px] text-zinc-400 leading-snug">
                                  {ctrl.description}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setModSetting(selectedMod.id, ctrl.key, !on)}
                                aria-label={ctrl.label}
                                className={`h-6 w-11 rounded-full p-0.5 transition shrink-0 flex items-center ${
                                  on ? 'bg-[#FF2A43] justify-end' : 'bg-[#6e5256] justify-start'
                                }`}
                              >
                                <span className="h-5 w-5 rounded-full bg-white shadow" />
                              </button>
                            </div>
                          );
                        }

                        if (ctrl.type === 'slider') {
                          const num = Number(val);
                          return (
                            <div key={ctrl.key} className="fl-row px-3 py-2.5 space-y-2">
                              <div>
                                <div className="text-xs font-semibold text-white">{ctrl.label}</div>
                                <div className="text-[10px] text-zinc-400 leading-snug">
                                  {ctrl.description}
                                </div>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <div className="w-16 rounded-md bg-[#342628] px-2 py-1 text-center font-mono text-[11px] font-bold text-white shrink-0">
                                  {Number.isInteger(ctrl.step) ? num.toFixed(0) : num.toFixed(2)}
                                </div>
                                <input
                                  type="range"
                                  className="fl-slider"
                                  min={ctrl.min ?? 0}
                                  max={ctrl.max ?? 1}
                                  step={ctrl.step ?? 0.01}
                                  value={num}
                                  onChange={(e) =>
                                    setModSetting(selectedMod.id, ctrl.key, Number(e.target.value))
                                  }
                                />
                              </div>
                            </div>
                          );
                        }

                        if (ctrl.type === 'color') {
                          return (
                            <div key={ctrl.key} className="fl-row px-3 py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white">{ctrl.label}</div>
                                <div className="text-[10px] text-zinc-400">{ctrl.description}</div>
                              </div>
                              <input
                                type="color"
                                value={String(val)}
                                onChange={(e) => setModSetting(selectedMod.id, ctrl.key, e.target.value)}
                                className="h-9 w-9 rounded-lg border border-white/15 bg-transparent cursor-pointer shrink-0"
                              />
                            </div>
                          );
                        }

                        return (
                          <div key={ctrl.key} className="fl-row px-3 py-2.5 space-y-2">
                            <div>
                              <div className="text-xs font-semibold text-white">{ctrl.label}</div>
                              <div className="text-[10px] text-zinc-400">{ctrl.description}</div>
                            </div>
                            <input
                              type="text"
                              value={String(val)}
                              onChange={(e) => setModSetting(selectedMod.id, ctrl.key, e.target.value)}
                              className="w-full rounded-md bg-[#342628] border border-white/10 px-2.5 py-1.5 font-mono text-xs text-white focus:outline-none focus:border-[#FF2A43]"
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-[#191415]/95 border border-[#FF2A43]/60 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <FlarialSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        moduleStates={modStates}
        onResetAll={() => {
          setModStates(DEFAULT_FLARIAL_STATE);
          setWidgetPos(DEFAULT_WIDGET_POSITIONS);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
