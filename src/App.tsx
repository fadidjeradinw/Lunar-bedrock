import React, { useState } from 'react';
import {
  Download,
  Home,
  Layers,
  Package,
  Play,
  Server,
} from 'lucide-react';
import { ApkBuilderView } from './components/ApkBuilderView';
import { LauncherHome } from './components/LauncherHome';
import { McpackBuilderView } from './components/McpackBuilderView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OverlayStudioView } from './components/OverlayStudioView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ServersView } from './components/ServersView';
import { DEFAULT_PROFILE } from './data/defaults';
import { usePersistentState } from './hooks/usePersistentState';
import { ClientProfile, TabId } from './types/client';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'mcpack', label: 'mcpack', icon: Package },
  { id: 'overlay', label: 'Overlay', icon: Layers },
  { id: 'servers', label: 'Servers', icon: Server },
  { id: 'apk', label: 'APK', icon: Download },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [profile, setProfile] = usePersistentState<ClientProfile>(
    'lunarcraft_be_companion_v3',
    DEFAULT_PROFILE,
  );

  const launchMinecraft = () => {
    window.location.href = 'minecraft://';
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Slim Sidebar Rail */}
      <aside className="hidden md:flex md:w-[76px] lg:w-[224px] shrink-0 flex-col justify-between border-r border-white/8 bg-[#0C0F16] sticky top-0 h-screen">
        <div>
          <div className="flex h-16 items-center justify-center lg:justify-start lg:px-5 border-b border-white/8">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('home');
              }}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <img src="/icon.svg" alt="LunarCraft BE" className="h-8 w-8 rounded-lg shrink-0" />
              <span className="hidden lg:inline font-display text-lg font-bold tracking-tight text-white">
                LunarCraft BE
              </span>
            </a>
          </div>

          <nav className="mt-4 flex flex-col gap-1 px-2.5" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition whitespace-nowrap min-h-[44px] ${
                    active
                      ? 'bg-sky-500/14 text-sky-300 border border-sky-400/25'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 space-y-2 border-t border-white/8">
          <button
            type="button"
            onClick={launchMinecraft}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 min-h-[42px]"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">Launch Minecraft</span>
          </button>
          <div className="hidden lg:block">
            <PWAInstallButton variant="subtle" label="Install App" />
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 md:h-16 items-center justify-between gap-8 border-b border-white/8 bg-[#090B10]/94 px-4 sm:px-6 lg:px-8 safe-pt">
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            LunarCraft BE
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-400">
            {NAV_ITEMS.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.id ? 'text-white' : 'hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={launchMinecraft}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 sm:px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-10">
          {activeTab === 'home' && (
            <LauncherHome
              profile={profile}
              onSelectVersion={(v) => setProfile({ ...profile, selectedVersion: v })}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'mcpack' && (
            <McpackBuilderView
              config={profile.mcpack}
              onChange={(mcpack) => setProfile({ ...profile, mcpack })}
            />
          )}
          {activeTab === 'overlay' && (
            <OverlayStudioView
              config={profile.overlay}
              onChange={(overlay) => setProfile({ ...profile, overlay })}
            />
          )}
          {activeTab === 'servers' && <ServersView />}
          {activeTab === 'apk' && <ApkBuilderView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0C0F16]/96 h-16 safe-pb"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                active ? 'text-sky-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
