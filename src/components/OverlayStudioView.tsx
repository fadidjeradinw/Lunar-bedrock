import React, { useEffect, useRef, useState } from 'react';
import { HERO_BANNER_SRC } from '../data/defaults';
import { CrosshairStyle, OverlayConfig } from '../types/client';

interface Props {
  config: OverlayConfig;
  onChange: (next: OverlayConfig) => void;
}

export const OverlayStudioView: React.FC<Props> = ({ config, onChange }) => {
  const [cpsTimes, setCpsTimes] = useState<number[]>([]);
  const [liveCps, setLiveCps] = useState(0);
  const [liveFps, setLiveFps] = useState(60);
  const [clock, setClock] = useState('');
  const [freelookActive, setFreelookActive] = useState(false);
  const framesRef = useRef(0);
  const lastRef = useRef(performance.now());

  useEffect(() => {
    const tickClock = () => {
      const d = new Date();
      setClock(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      );
    };
    tickClock();
    const timer = window.setInterval(tickClock, 10000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      framesRef.current += 1;
      if (now - lastRef.current >= 500) {
        setLiveFps(Math.round((framesRef.current * 1000) / (now - lastRef.current)));
        framesRef.current = 0;
        lastRef.current = now;
      }
      setCpsTimes((prev) => {
        const cutoff = now - 1000;
        const next = prev.filter((t) => t > cutoff);
        setLiveCps(next.length);
        return next.length === prev.length ? prev : next;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleTestTap = () => {
    const now = performance.now();
    setCpsTimes((prev) => [...prev.filter((t) => t > now - 1000), now]);
  };

  const posClass =
    config.position === 'top-right'
      ? 'right-3 top-3'
      : config.position === 'top-center'
        ? 'left-1/2 -translate-x-1/2 top-3'
        : 'left-3 top-3';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Android Floating Overlay Studio
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Customize the floating Lunar HUD drawn on top of original Minecraft Bedrock Edition via <span className="font-mono">SYSTEM_ALERT_WINDOW</span>.
        </p>
      </div>

      {/* Live Preview Over Mock Minecraft Screen */}
      <section className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0D1119] h-72 sm:h-80 select-none">
        <img
          src={HERO_BANNER_SRC}
          alt="Floating overlay preview"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover opacity-80 transition-transform duration-300 ${
            freelookActive ? 'scale-105' : 'scale-100'
          }`}
        />
        <div className="absolute inset-0 bg-black/25" />

        {/* Floating Lunar HUD Bar Preview */}
        <div
          className={`absolute ${posClass} flex flex-wrap items-center gap-1.5 font-mono text-xs text-white transition-all`}
          style={{ transform: `${config.position === 'top-center' ? 'translateX(-50%) ' : ''}scale(${config.scale})` }}
        >
          {config.showFps && (
            <div
              className="rounded-lg border border-white/15 px-2.5 py-1"
              style={{ backgroundColor: `rgba(9,11,16,${config.opacity})` }}
            >
              <span style={{ color: config.accentColor }} className="font-bold">
                {liveFps}
              </span>{' '}
              <span className="text-slate-300">FPS</span>
            </div>
          )}
          {config.showCps && (
            <div
              className="rounded-lg border border-white/15 px-2.5 py-1"
              style={{ backgroundColor: `rgba(9,11,16,${config.opacity})` }}
            >
              <span className="text-emerald-300 font-bold">{liveCps}</span>{' '}
              <span className="text-slate-300">CPS</span>
            </div>
          )}
          {config.showClock && (
            <div
              className="rounded-lg border border-white/15 px-2.5 py-1"
              style={{ backgroundColor: `rgba(9,11,16,${config.opacity})` }}
            >
              {clock || '12:00'}
            </div>
          )}
          {config.showItemPhysicsBadge && (
            <div
              className="rounded-lg border border-sky-400/35 px-2.5 py-1 text-sky-200"
              style={{ backgroundColor: `rgba(9,11,16,${config.opacity})` }}
            >
              Item Physics
            </div>
          )}
        </div>

        {/* Floating Freelook Quick Toggle */}
        {config.showFreelookButton && (
          <button
            type="button"
            onClick={() => setFreelookActive((prev) => !prev)}
            className={`absolute right-3 bottom-16 rounded-xl border px-3.5 py-2 text-xs font-bold font-mono transition min-h-[42px] ${
              freelookActive
                ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                : 'border-white/25 bg-[#090B10]/85 text-slate-200'
            }`}
          >
            {freelookActive ? 'FREELOOK ON' : 'FREELOOK'}
          </button>
        )}

        {/* Floating Crosshair Preview */}
        {config.showCrosshair && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {config.crosshairStyle === 'dot' ? (
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: config.crosshairColor }} />
            ) : config.crosshairStyle === 'circle' ? (
              <span
                className="rounded-full border-2"
                style={{
                  width: config.crosshairSize + 6,
                  height: config.crosshairSize + 6,
                  borderColor: config.crosshairColor,
                }}
              />
            ) : (
              <svg width={config.crosshairSize + 10} height={config.crosshairSize + 10} viewBox="0 0 24 24" fill="none">
                {config.crosshairStyle === 'cross' && (
                  <line x1="12" y1="3" x2="12" y2="21" stroke={config.crosshairColor} strokeWidth="2" />
                )}
                {config.crosshairStyle === 'tshape' && (
                  <line x1="12" y1="12" x2="12" y2="21" stroke={config.crosshairColor} strokeWidth="2" />
                )}
                <line x1="3" y1="12" x2="21" y2="12" stroke={config.crosshairColor} strokeWidth="2" />
              </svg>
            )}
          </div>
        )}

        {/* Real CPS Tap Test Button */}
        <button
          type="button"
          onPointerDown={handleTestTap}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-xl border border-white/25 bg-[#090B10]/85 px-6 py-3 text-sm font-bold text-white active:scale-95 transition min-h-[46px] whitespace-nowrap"
        >
          Tap here to test CPS (<span className="font-mono text-emerald-300">{liveCps}</span>)
        </button>
      </section>

      {/* Controls */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-white/8 bg-[#10141C] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Overlay Modules</h2>
          {[
            { key: 'showFps' as const, label: 'Floating FPS Counter' },
            { key: 'showCps' as const, label: 'Floating CPS Tap Counter' },
            { key: 'showClock' as const, label: 'Floating Clock' },
            { key: 'showCrosshair' as const, label: 'Pass-Through Crosshair' },
            { key: 'showFreelookButton' as const, label: 'Freelook Quick-Toggle Button' },
            { key: 'showItemPhysicsBadge' as const, label: 'Item Physics Status Chip' },
          ].map((item) => {
            const on = config[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onChange({ ...config, [item.key]: !on })}
                className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  on ? 'border-sky-400/40 bg-sky-500/12 text-white' : 'border-white/10 bg-[#090B10] text-slate-400'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-xs">{on ? 'ON' : 'OFF'}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#10141C] p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Position &amp; Appearance</h2>

          <div>
            <label className="block text-xs text-slate-400 mb-2">HUD Anchor</label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'top-left', label: 'Top Left' },
                { id: 'top-center', label: 'Center' },
                { id: 'top-right', label: 'Top Right' },
              ] as const).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ ...config, position: p.id })}
                  className={`rounded-lg border py-2 text-xs font-medium ${
                    config.position === p.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-[#090B10] text-slate-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300">Opacity</span>
              <span className="font-mono text-sky-300">{Math.round(config.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={config.opacity}
              onChange={(e) => onChange({ ...config, opacity: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-2">Crosshair Style</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['cross', 'dot', 'circle', 'tshape'] as CrosshairStyle[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChange({ ...config, crosshairStyle: st })}
                  className={`rounded-lg border py-2 text-xs font-medium capitalize ${
                    config.crosshairStyle === st
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-[#090B10] text-slate-400'
                  }`}
                >
                  {st === 'tshape' ? 'T-Bar' : st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
