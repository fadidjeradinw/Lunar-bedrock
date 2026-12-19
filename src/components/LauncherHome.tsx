import React from 'react';
import { ChevronDown, Play, SlidersHorizontal, Smartphone } from 'lucide-react';
import { HERO_BANNER_SRC, VERSION_PROFILES } from '../data/defaults';
import { ClientSettings, TabId, WorldSave } from '../types/client';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  settings: ClientSettings;
  worlds: WorldSave[];
  activeWorld: WorldSave;
  onSelectVersion: (version: string) => void;
  onLaunchWorld: (world: WorldSave) => void;
  onNavigate: (tab: TabId) => void;
}

export const LauncherHome: React.FC<Props> = ({
  settings,
  worlds,
  activeWorld,
  onSelectVersion,
  onLaunchWorld,
  onNavigate,
}) => {
  const enabledModsCount = Object.values(settings.mods).filter(Boolean).length;

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Launch Canvas */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1119] min-h-[380px] sm:min-h-[430px] flex flex-col justify-end">
        <img
          src={HERO_BANNER_SRC}
          alt="Floating voxel islands under silver moonlight"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/55 to-[#090B10]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090B10]/85 via-[#090B10]/30 to-transparent"
        />

        <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
          <p className="text-xs font-medium text-sky-300/90 tracking-wide">
            Bedrock Voxel Client · Mobile &amp; Desktop
          </p>
          <h1
            className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Play smoothly anywhere with Lunar-style HUD mods
          </h1>
          <p className="mt-3 text-sm sm:text-[15px] text-slate-300 max-w-xl leading-relaxed">
            Built for touch and keyboard alike. Launch right into a 3D voxel world with live FPS, CPS, waypoints, custom crosshairs, capes, and instant no-USB mobile install.
          </p>

          {/* Primary Launch Bar */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchWorld(activeWorld)}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-7 py-3.5 text-sm sm:text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Launch {settings.selectedVersion}</span>
            </button>

            <div className="relative sm:w-52">
              <select
                value={settings.selectedVersion}
                onChange={(e) => onSelectVersion(e.target.value)}
                aria-label="Select Bedrock version profile"
                className="w-full appearance-none rounded-xl border border-white/15 bg-[#0F141F]/90 pl-4 pr-10 py-3 text-sm font-medium text-slate-100 outline-none focus:border-sky-400 min-h-[48px]"
              >
                {VERSION_PROFILES.map((v) => (
                  <option key={v.id} value={v.id} className="bg-[#10141C] text-slate-100">
                    {v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>

            <PWAInstallButton variant="subtle" label="Install App" />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>{enabledModsCount} mods enabled</span>
            <span aria-hidden="true">·</span>
            <span>World: {activeWorld.name}</span>
            <span aria-hidden="true">·</span>
            <span>Offline ready</span>
          </div>
        </div>
      </section>

      {/* Quick Actions Split */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('mods')}
          className="group flex items-start gap-4 rounded-2xl border border-white/8 bg-[#10141C] p-5 text-left transition hover:border-sky-400/35 hover:bg-[#131823]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-white group-hover:text-sky-300 transition-colors">
              Configure Client Mods
            </h2>
            <p className="mt-1 text-sm text-slate-400 leading-snug">
              Customize FPS, CPS, keystrokes, optical zoom, fullbright, minimap, crosshair style, and mobile touch controls.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('apk')}
          className="group flex items-start gap-4 rounded-2xl border border-white/8 bg-[#10141C] p-5 text-left transition hover:border-emerald-400/35 hover:bg-[#131823]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-white group-hover:text-emerald-300 transition-colors">
              Build APK Without USB
            </h2>
            <p className="mt-1 text-sm text-slate-400 leading-snug">
              Install directly on your phone or package a real downloadable Android APK using cloud tools right from mobile.
            </p>
          </div>
        </button>
      </section>

      {/* Quick Play Worlds */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">Recent Worlds</h2>
            <p className="text-sm text-slate-400">Tap any world to jump straight in.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('worlds')}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0 py-2"
          >
            Manage all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {worlds.slice(0, 3).map((world) => (
            <button
              key={world.id}
              type="button"
              onClick={() => onLaunchWorld(world)}
              className="group overflow-hidden rounded-2xl border border-white/8 bg-[#10141C] text-left transition hover:border-white/20"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#151B26]">
                <img
                  src={world.thumbnail}
                  alt={world.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#10141C] via-transparent to-transparent"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-white truncate">
                    {world.name}
                  </h3>
                  <span className="text-xs font-medium text-emerald-400 shrink-0">Play</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 font-mono">
                  <span className="capitalize font-sans">{world.gameMode}</span>
                  <span aria-hidden="true">·</span>
                  <span>Seed {world.seed}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
