import React, { useMemo, useState } from 'react';
import {
  Download,
  Globe,
  Home,
  Play,
  Shirt,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { ApkBuilderView } from './components/ApkBuilderView';
import { CosmeticsView } from './components/CosmeticsView';
import { GameView } from './components/GameView';
import { LauncherHome } from './components/LauncherHome';
import { ModsView } from './components/ModsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { WorldsView } from './components/WorldsView';
import { DEFAULT_SETTINGS, DEFAULT_WORLDS } from './data/defaults';
import { usePersistentState } from './hooks/usePersistentState';
import { ClientSettings, TabId, WorldSave } from './types/client';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'worlds', label: 'Worlds', icon: Globe },
  { id: 'mods', label: 'Mods', icon: SlidersHorizontal },
  { id: 'cosmetics', label: 'Cosmetics', icon: Shirt },
  { id: 'apk', label: 'APK', icon: Download },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [settings, setSettings] = usePersistentState<ClientSettings>(
    'lunarcraft_settings_v1',
    DEFAULT_SETTINGS,
  );
  const [worlds, setWorlds] = usePersistentState<WorldSave[]>(
    'lunarcraft_worlds_v1',
    DEFAULT_WORLDS,
  );
  const [playingWorldId, setPlayingWorldId] = useState<string | null>(null);

  const sortedWorlds = useMemo(
    () => [...worlds].sort((a, b) => b.lastPlayed - a.lastPlayed),
    [worlds],
  );
  const activeWorld = sortedWorlds[0] || DEFAULT_WORLDS[0];
  const playingWorld = useMemo(
    () => worlds.find((w) => w.id === playingWorldId) || null,
    [worlds, playingWorldId],
  );

  const handleLaunchWorld = (world: WorldSave) => {
    setWorlds((prev) =>
      prev.map((w) => (w.id === world.id ? { ...w, lastPlayed: Date.now() } : w)),
    );
    setPlayingWorldId(world.id);
  };

  const handleSaveWorld = (
    worldId: string,
    patch: Partial<Pick<WorldSave, 'edits' | 'playerPos' | 'waypoints' | 'gameMode'>>,
  ) => {
    setWorlds((prev) =>
      prev.map((w) => (w.id === worldId ? { ...w, ...patch, lastPlayed: Date.now() } : w)),
    );
  };

  const handleCreateWorld = (world: WorldSave) => {
    setWorlds((prev) => [world, ...prev]);
  };

  const handleDeleteWorld = (id: string) => {
    setWorlds((prev) => prev.filter((w) => w.id !== id));
  };

  if (playingWorld) {
    return (
      <GameView
        world={playingWorld}
        settings={settings}
        onUpdateSettings={setSettings}
        onSaveWorld={handleSaveWorld}
        onExit={() => setPlayingWorldId(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Slim Lunar Sidebar Rail */}
      <aside className="hidden md:flex md:w-[76px] lg:w-[216px] shrink-0 flex-col justify-between border-r border-white/8 bg-[#0C0F16] sticky top-0 h-screen">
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

          <nav className="mt-4 flex flex-col gap-1 px-2.5" aria-label="Launcher navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition whitespace-nowrap min-h-[44px] ${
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
            onClick={() => handleLaunchWorld(activeWorld)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 min-h-[42px]"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">Play Now</span>
          </button>
          <div className="hidden lg:block">
            <PWAInstallButton variant="subtle" label="Install App" />
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 md:h-16 items-center justify-between gap-8 border-b border-white/8 bg-[#090B10]/92 px-4 sm:px-6 lg:px-8 safe-pt">
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            LunarCraft BE
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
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
              onClick={() => setActiveTab('apk')}
              className="inline-flex md:hidden items-center gap-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30 px-3 py-1.5 text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Get APK</span>
            </button>
            <button
              type="button"
              onClick={() => handleLaunchWorld(activeWorld)}
              className="hidden md:inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Launch</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-10">
          {activeTab === 'home' && (
            <LauncherHome
              settings={settings}
              worlds={sortedWorlds}
              activeWorld={activeWorld}
              onSelectVersion={(v) => setSettings({ ...settings, selectedVersion: v })}
              onLaunchWorld={handleLaunchWorld}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'worlds' && (
            <WorldsView
              worlds={sortedWorlds}
              versionLabel={settings.selectedVersion}
              onLaunchWorld={handleLaunchWorld}
              onCreateWorld={handleCreateWorld}
              onDeleteWorld={handleDeleteWorld}
            />
          )}
          {activeTab === 'mods' && (
            <ModsView settings={settings} onUpdateSettings={setSettings} />
          )}
          {activeTab === 'cosmetics' && (
            <CosmeticsView settings={settings} onUpdateSettings={setSettings} />
          )}
          {activeTab === 'apk' && <ApkBuilderView />}
        </main>
      </div>

      {/* Mobile Bottom Thumb Navigation Bar (≤15% cap with header) */}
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
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
