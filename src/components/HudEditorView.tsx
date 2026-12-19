import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Grid, RotateCcw, Search, Shield } from 'lucide-react';
import { DEFAULT_HUD_LAYOUT } from '../data/themes';
import { ClientProfile, CrosshairStyle, HudWidgetLayout } from '../types/client';

const HERO_BG = '/src/assets/images/hero_lunar_world_1797671178133.jpg';

interface HudEditorViewProps {
  profile: ClientProfile;
  accent: string;
  onUpdateLayout: (next: Record<string, HudWidgetLayout>) => void;
  onUpdateGlobal: (patch: Partial<ClientProfile>) => void;
}

export const HudEditorView: React.FC<HudEditorViewProps> = ({
  profile,
  accent,
  onUpdateLayout,
  onUpdateGlobal,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ id: string; ox: number; oy: number } | null>(null);

  const [snapGrid, setSnapGrid] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('fps_hud');
  const [freelookOn, setFreelookOn] = useState(false);
  const [zoomOn, setZoomOn] = useState(false);
  const [fps, setFps] = useState(60);
  const [clicks, setClicks] = useState<number[]>([]);
  const [clock, setClock] = useState('12:00');
  const [keysDown, setKeysDown] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const use24 = profile.modules.clock_hud?.settings.format24 !== false;
      const showSec = Boolean(profile.modules.clock_hud?.settings.showSeconds);
      setClock(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: showSec ? '2-digit' : undefined,
          hour12: !use24,
        }),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [profile.modules.clock_hud?.settings.format24, profile.modules.clock_hud?.settings.showSeconds]);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      frames++;
      if (now - last >= 700) {
        setFps(Math.min(240, Math.round((frames * 1000) / (now - last))));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' '].includes(k)) {
        setKeysDown((prev) => ({ ...prev, [k]: true }));
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' '].includes(k)) {
        setKeysDown((prev) => ({ ...prev, [k]: false }));
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const recordTap = () => {
    const now = performance.now();
    setClicks((prev) => [...prev.filter((t) => now - t < 1000), now]);
  };

  useEffect(() => {
    const cleaner = setInterval(() => {
      const now = performance.now();
      setClicks((prev) => prev.filter((t) => now - t < 1000));
    }, 150);
    return () => clearInterval(cleaner);
  }, []);

  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const widget = profile.hudLayout[id];
    if (!widget) return;
    setSelectedId(id);
    const px = (widget.x / 100) * rect.width;
    const py = (widget.y / 100) * rect.height;
    draggingRef.current = {
      id,
      ox: e.clientX - rect.left - px,
      oy: e.clientY - rect.top - py,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = draggingRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    let nx = ((e.clientX - rect.left - drag.ox) / rect.width) * 100;
    let ny = ((e.clientY - rect.top - drag.oy) / rect.height) * 100;
    if (snapGrid) {
      nx = Math.round(nx / 2) * 2;
      ny = Math.round(ny / 2) * 2;
    }
    nx = Math.max(0, Math.min(92, nx));
    ny = Math.max(0, Math.min(90, ny));
    onUpdateLayout({
      ...profile.hudLayout,
      [drag.id]: { ...profile.hudLayout[drag.id], x: nx, y: ny },
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const chipStyle: React.CSSProperties = {
    backgroundColor: `rgba(14, 11, 14, ${profile.globalHudOpacity})`,
    borderRadius: `${profile.globalHudRounding}px`,
    backdropFilter: profile.globalHudBlur ? 'blur(10px)' : 'none',
    border: '1px solid rgba(255,255,255,0.14)',
  };

  const crosshairMod = profile.modules.crosshair;
  const chStyle = (crosshairMod?.settings.style as CrosshairStyle) || 'cross';
  const chColor = String(crosshairMod?.settings.color || accent);
  const chSize = Number(crosshairMod?.settings.size || 18);
  const chThick = Number(crosshairMod?.settings.thickness || 2);

  const renderCrosshair = () => {
    if (!crosshairMod?.enabled) return null;
    return (
      <svg
        width={chSize}
        height={chSize}
        viewBox="0 0 24 24"
        className="pointer-events-none drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]"
      >
        {chStyle === 'dot' && <circle cx="12" cy="12" r={Math.max(2, chThick)} fill={chColor} />}
        {chStyle === 'circle' && (
          <>
            <circle cx="12" cy="12" r="8" fill="none" stroke={chColor} strokeWidth={chThick} />
            <circle cx="12" cy="12" r="1.8" fill={chColor} />
          </>
        )}
        {chStyle === 'tshape' && (
          <>
            <rect x="4" y={12 - chThick / 2} width="16" height={chThick} fill={chColor} />
            <rect x={12 - chThick / 2} y="12" width={chThick} height="8" fill={chColor} />
          </>
        )}
        {chStyle === 'arrow' && (
          <path
            d="M5 15L12 8L19 15"
            fill="none"
            stroke={chColor}
            strokeWidth={chThick}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {chStyle === 'cross' && (
          <>
            <rect x="3" y={12 - chThick / 2} width="18" height={chThick} fill={chColor} />
            <rect x={12 - chThick / 2} y="3" width={chThick} height="18" fill={chColor} />
          </>
        )}
      </svg>
    );
  };

  const renderWidget = (w: HudWidgetLayout) => {
    if (!w.visible) return null;
    const isSelected = selectedId === w.id;
    const ring = isSelected ? `0 0 0 1.5px ${accent}` : undefined;

    let body: React.ReactNode = null;
    if (w.id === 'watermark') {
      body = (
        <div className="px-2.5 py-1 flex items-center gap-1.5 text-[11px] font-bold" style={chipStyle}>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
          <span className="text-white">FLARIAL BE</span>
          <span className="text-zinc-500 font-mono">{profile.name}</span>
        </div>
      );
    } else if (w.id === 'fps_hud') {
      body = (
        <div className="px-2.5 py-1 font-mono text-[11px] font-bold text-white" style={chipStyle}>
          <span style={{ color: accent }}>{fps}</span> FPS
        </div>
      );
    } else if (w.id === 'cps_hud') {
      body = (
        <div
          className="px-2.5 py-1 font-mono text-[11px] font-bold text-white cursor-pointer"
          style={chipStyle}
          onClick={(e) => {
            e.stopPropagation();
            recordTap();
          }}
        >
          <span style={{ color: accent }}>{clicks.length}</span> CPS
        </div>
      );
    } else if (w.id === 'coords') {
      body = (
        <div className="px-2.5 py-1 font-mono text-[10px] leading-tight text-zinc-100" style={chipStyle}>
          <div>XYZ 124 / 68 / -392</div>
          {profile.modules.coords?.settings.showNether !== false && (
            <div className="text-zinc-400">N 15 / 68 / -49</div>
          )}
        </div>
      );
    } else if (w.id === 'clock_hud') {
      body = (
        <div className="px-2.5 py-1 font-mono text-[11px] font-semibold text-white" style={chipStyle}>
          {clock}
        </div>
      );
    } else if (w.id === 'ping_hud') {
      body = (
        <div className="px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-400" style={chipStyle}>
          24 ms
        </div>
      );
    } else if (w.id === 'compass') {
      body = (
        <div className="px-3 py-1 font-mono text-[10px] tracking-widest text-zinc-200" style={chipStyle}>
          W · NW · <span style={{ color: accent }}>N 0°</span> · NE · E
        </div>
      );
    } else if (w.id === 'armor_hud') {
      body = (
        <div
          className={`p-1.5 flex gap-1 ${
            profile.modules.armor_hud?.settings.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
          }`}
          style={chipStyle}
        >
          {[96, 88, 72, 100].map((dur, idx) => (
            <div key={idx} className="flex items-center gap-1 text-[9px] font-mono text-zinc-200">
              <Shield className="h-3 w-3" style={{ color: accent }} />
              {profile.modules.armor_hud?.settings.showPercent !== false && <span>{dur}%</span>}
            </div>
          ))}
        </div>
      );
    } else if (w.id === 'potion_hud') {
      body = (
        <div className="px-2.5 py-1.5 text-[10px] font-mono text-zinc-200 space-y-0.5" style={chipStyle}>
          <div>Speed II · 1:42</div>
          <div>Fire Res · 3:10</div>
        </div>
      );
    } else if (w.id === 'keystrokes') {
      const kCls = (active: boolean) =>
        `h-7 w-7 rounded flex items-center justify-center text-[10px] font-bold font-mono border transition ${
          active ? 'text-white' : 'text-zinc-200 border-white/14'
        }`;
      body = (
        <div className="flex flex-col items-center gap-1">
          <div
            className={kCls(Boolean(keysDown.w))}
            style={{
              backgroundColor: keysDown.w ? accent : `rgba(14,11,14,${profile.globalHudOpacity})`,
            }}
          >
            W
          </div>
          <div className="flex gap-1">
            {['a', 's', 'd'].map((k) => (
              <div
                key={k}
                className={kCls(Boolean(keysDown[k]))}
                style={{
                  backgroundColor: keysDown[k] ? accent : `rgba(14,11,14,${profile.globalHudOpacity})`,
                }}
              >
                {k.toUpperCase()}
              </div>
            ))}
          </div>
          {profile.modules.keystrokes?.settings.showMouse !== false && (
            <div className="flex gap-1 w-full">
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  recordTap();
                }}
                className="flex-1 h-6 rounded flex items-center justify-center text-[9px] font-bold font-mono text-zinc-200 border border-white/14 cursor-pointer"
                style={{ backgroundColor: `rgba(14,11,14,${profile.globalHudOpacity})` }}
              >
                LMB
              </div>
              <div
                className="flex-1 h-6 rounded flex items-center justify-center text-[9px] font-bold font-mono text-zinc-200 border border-white/14"
                style={{ backgroundColor: `rgba(14,11,14,${profile.globalHudOpacity})` }}
              >
                RMB
              </div>
            </div>
          )}
        </div>
      );
    } else if (w.id === 'freelook_btn') {
      body = (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFreelookOn((v) => !v);
          }}
          className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-mono border transition flex items-center gap-1"
          style={{
            backgroundColor: freelookOn ? accent : `rgba(14,11,14,${profile.globalHudOpacity})`,
            borderColor: freelookOn ? accent : 'rgba(255,255,255,0.2)',
            color: '#fff',
          }}
        >
          <span>{freelookOn ? 'FREELOOK ON' : 'FREELOOK'}</span>
        </button>
      );
    } else if (w.id === 'zoom_btn') {
      body = (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoomOn((v) => !v);
          }}
          className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-mono border transition flex items-center gap-1"
          style={{
            backgroundColor: zoomOn ? accent : `rgba(14,11,14,${profile.globalHudOpacity})`,
            borderColor: zoomOn ? accent : 'rgba(255,255,255,0.2)',
            color: '#fff',
          }}
        >
          <Search className="h-3 w-3" />
          <span>{zoomOn ? 'ZOOM ON' : 'ZOOM'}</span>
        </button>
      );
    }

    return (
      <div
        key={w.id}
        onPointerDown={(e) => handlePointerDown(e, w.id)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          position: 'absolute',
          left: `${w.x}%`,
          top: `${w.y}%`,
          transform: `scale(${w.scale})`,
          transformOrigin: 'top left',
          boxShadow: ring,
          borderRadius: `${profile.globalHudRounding}px`,
          touchAction: 'none',
        }}
        className="cursor-grab active:cursor-grabbing no-select z-20"
      >
        {body}
      </div>
    );
  };

  const selectedWidget = profile.hudLayout[selectedId];
  const zoomScale = zoomOn ? Number(profile.modules.zoom?.settings.zoomLevel || 2.0) : 1;

  return (
    <div className="space-y-5">
      <div className="fl-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">ClickGUI HUD Editor</h1>
          <p className="text-sm text-zinc-400">
            Drag any widget to position it. Tap CPS/LMB to test click speed, or press Freelook / Zoom.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSnapGrid((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 px-3 py-2 text-xs font-semibold transition"
            style={
              snapGrid
                ? { backgroundColor: `${accent}24`, borderColor: `${accent}55`, color: accent }
                : { color: '#a1a1aa' }
            }
          >
            <Grid className="h-3.5 w-3.5" />
            Snap
          </button>
          <button
            type="button"
            onClick={() => onUpdateLayout(JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT)))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Interactive Drag-and-Drop Viewport */}
      <div
        ref={stageRef}
        onClick={recordTap}
        className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden border border-white/12 bg-[#0b090b] select-none"
      >
        <img
          src={HERO_BG}
          alt="Minecraft Bedrock viewport preview"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out"
          style={{
            transform: `scale(${freelookOn ? Math.max(1.06, zoomScale) : zoomScale})`,
            filter: profile.modules.fullbright?.enabled ? 'brightness(1.12)' : 'brightness(0.88)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/30 pointer-events-none" />

        {snapGrid && (
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
              backgroundSize: '10% 10%',
            }}
          />
        )}

        {/* Center Crosshair */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {renderCrosshair()}
        </div>

        {/* All HUD Widgets */}
        {Object.values(profile.hudLayout).map(renderWidget)}

        {/* Bottom hotbar hint */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 pointer-events-none opacity-80">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="h-6 w-6 sm:h-8 sm:w-8 rounded-sm border"
              style={{
                backgroundColor: `rgba(14,11,14,${
                  profile.modules.dark_hotbar?.enabled ? 0.72 : 0.45
                })`,
                borderColor: idx === 0 ? accent : 'rgba(255,255,255,0.2)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Global & Selected Widget Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 fl-card rounded-2xl p-4 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Global HUD Style</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">Background Opacity</span>
              <span className="font-mono font-bold" style={{ color: accent }}>
                {Math.round(profile.globalHudOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              className="fl-range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={profile.globalHudOpacity}
              onChange={(e) => onUpdateGlobal({ globalHudOpacity: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">Corner Rounding</span>
              <span className="font-mono font-bold" style={{ color: accent }}>
                {profile.globalHudRounding}px
              </span>
            </div>
            <input
              type="range"
              className="fl-range"
              min={0}
              max={18}
              step={1}
              value={profile.globalHudRounding}
              onChange={(e) => onUpdateGlobal({ globalHudRounding: Number(e.target.value) })}
            />
          </div>
          {selectedWidget && (
            <div className="pt-3 border-t border-white/8 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-200 font-semibold">
                  Selected: <span style={{ color: accent }}>{selectedWidget.label}</span>
                </span>
                <span className="font-mono text-zinc-400">{selectedWidget.scale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                className="fl-range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={selectedWidget.scale}
                onChange={(e) =>
                  onUpdateLayout({
                    ...profile.hudLayout,
                    [selectedWidget.id]: { ...selectedWidget, scale: Number(e.target.value) },
                  })
                }
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 fl-card rounded-2xl p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Widget Visibility</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.values(profile.hudLayout).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() =>
                  onUpdateLayout({
                    ...profile.hudLayout,
                    [w.id]: { ...w, visible: !w.visible },
                  })
                }
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  w.visible
                    ? 'text-white border-white/15 bg-white/[0.06]'
                    : 'text-zinc-500 border-white/6 bg-transparent hover:text-zinc-300'
                }`}
              >
                <span className="truncate">{w.label}</span>
                {w.visible ? (
                  <Eye className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
