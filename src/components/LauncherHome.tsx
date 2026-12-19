import React, { useState } from 'react';
import {
  ChevronDown,
  Download,
  ExternalLink,
  Layers,
  Package,
  Play,
  Server,
  Smartphone,
} from 'lucide-react';
import { BEDROCK_VERSIONS, FEATURED_SERVERS, HERO_BANNER_SRC } from '../data/defaults';
import { ClientProfile, TabId } from '../types/client';
import { buildLunarMcpack } from '../utils/mcpackBuilder';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  profile: ClientProfile;
  onSelectVersion: (v: string) => void;
  onNavigate: (tab: TabId) => void;
}

export const LauncherHome: React.FC<Props> = ({
  profile,
  onSelectVersion,
  onNavigate,
}) => {
  const [building, setBuilding] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const launchOriginalMinecraft = () => {
    setStatusMsg('Launching original Minecraft Bedrock Edition via minecraft:// ...');
    window.location.href = 'minecraft://';
    window.setTimeout(() => setStatusMsg(null), 3200);
  };

  const quickDownloadPack = async () => {
    setBuilding(true);
    try {
      const { blob, filename, fileCount } = await buildLunarMcpack(profile.mcpack);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMsg(`Downloaded ${filename} (${fileCount} files) — open it with original Minecraft!`);
      window.setTimeout(() => setStatusMsg(null), 4500);
    } finally {
      setBuilding(false);
    }
  };

  const enabledPackFeatures = [
    profile.mcpack.crosshairEnabled,
    profile.mcpack.lowFire,
    profile.mcpack.noPumpkinBlur,
    profile.mcpack.clearHotbar,
    profile.mcpack.fpsBoostParticles,
    profile.mcpack.itemPhysics,
    profile.mcpack.freelookHelper,
    profile.mcpack.darkUiTheme,
  ].filter(Boolean).length;

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Launch Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1119] min-h-[380px] sm:min-h-[430px] flex flex-col justify-end">
        <img
          src={HERO_BANNER_SRC}
          alt="LunarCraft BE backdrop for original Minecraft Bedrock Edition"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/60 to-[#090B10]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090B10]/85 via-[#090B10]/35 to-transparent"
        />

        <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
          <p className="text-xs font-semibold text-sky-300 tracking-wide">
            Companion Client &amp; Overlay · Runs on top of Original Minecraft Bedrock
          </p>
          <h1
            className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Lunar-style client built for original Minecraft Bedrock
          </h1>
          <p className="mt-3 text-sm sm:text-[15px] text-slate-300 max-w-xl leading-relaxed">
            No fake clone game: launch official Minecraft directly, export a real <span className="font-mono text-sky-300">.mcpack</span> with Item Physics, Freelook helper, Low Fire, and Custom Crosshair, and install the floating Android Overlay APK (<span className="font-mono">CPS · Clock · Freelook · Crosshair</span>).
          </p>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={launchOriginalMinecraft}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm sm:text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Launch Original Minecraft</span>
            </button>

            <button
              type="button"
              onClick={() => void quickDownloadPack()}
              disabled={building}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/18 px-5 py-3.5 text-sm font-semibold text-sky-100 transition hover:bg-sky-500/28 disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <Download className="h-4 w-4" />
              <span>{building ? 'Building...' : 'Download .mcpack'}</span>
            </button>

            <div className="relative sm:w-44">
              <select
                value={profile.selectedVersion}
                onChange={(e) => onSelectVersion(e.target.value)}
                aria-label="Minecraft Bedrock version"
                className="w-full appearance-none rounded-xl border border-white/15 bg-[#0F141F]/90 pl-4 pr-9 py-3 text-xs sm:text-sm font-medium text-slate-100 outline-none focus:border-sky-400 min-h-[48px]"
              >
                {BEDROCK_VERSIONS.map((v) => (
                  <option key={v.id} value={v.id} className="bg-[#10141C] text-slate-100">
                    {v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {statusMsg && (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
              {statusMsg}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <span>{enabledPackFeatures} pack modules enabled</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">com.mojang.minecraftpe</span>
            <span aria-hidden="true">·</span>
            <PWAInstallButton variant="subtle" label="Install App" />
          </div>
        </div>
      </section>

      {/* Core Client Modules */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('mcpack')}
          className="group flex items-start gap-4 rounded-2xl border border-white/8 bg-[#10141C] p-5 text-left transition hover:border-sky-400/35 hover:bg-[#131823]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/14 text-sky-400">
            <Package className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white group-hover:text-sky-300 transition-colors">
              .mcpack Client Builder
            </h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Generate Item Physics, Freelook HUD, Custom Crosshair, Low Fire, No Pumpkin Blur, Dark Hotbar, and FPS Boost particles.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('overlay')}
          className="group flex items-start gap-4 rounded-2xl border border-white/8 bg-[#10141C] p-5 text-left transition hover:border-emerald-400/35 hover:bg-[#131823]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/14 text-emerald-400">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
              Floating Overlay Studio
            </h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Preview FPS, CPS tap counter, Clock, Freelook toggle chip, Item Physics indicator, and Crosshair over Minecraft.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('apk')}
          className="group flex items-start gap-4 rounded-2xl border border-white/8 bg-[#10141C] p-5 text-left transition hover:border-amber-400/35 hover:bg-[#131823]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/14 text-amber-400">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white group-hover:text-amber-300 transition-colors">
              Native Overlay APK
            </h2>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Real Android Kotlin overlay app compiled via GitHub Actions with zero USB and zero PC required.
            </p>
          </div>
        </button>
      </section>

      {/* Quick Connect Servers */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Featured PvP Servers</h2>
            <p className="text-xs text-slate-400 mt-0.5">Tap any server to add and open it inside original Minecraft Bedrock.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('servers')}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0 py-1.5"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED_SERVERS.slice(0, 3).map((srv) => (
            <a
              key={srv.id}
              href={`minecraft://?addExternalServer=${encodeURIComponent(srv.name)}|${srv.address}:${srv.port}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#10141C] p-4 transition hover:border-white/20"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10"
                  style={{ backgroundColor: `${srv.accent}1A`, color: srv.accent }}
                >
                  <Server className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-white truncate">{srv.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {srv.address}
                  </div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-emerald-400 transition-colors" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
