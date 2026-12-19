import React, { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Download,
  LayoutGrid,
  Move,
  Palette,
  Play,
  Server,
} from 'lucide-react';
import { ApkBuilderView } from './components/ApkBuilderView';
import { FlarialLogo } from './components/FlarialLogo';
import { HudEditorView } from './components/HudEditorView';
import { ModulesView } from './components/ModulesView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScriptsView } from './components/ScriptsView';
import { ServersView } from './components/ServersView';
import { ThemesView } from './components/ThemesView';
import { cloneProfile, INITIAL_PROFILES, THEME_PRESETS } from './data/themes';
import { usePersistentState } from './hooks/usePersistentState';
import { ClientProfile, HudWidgetLayout, TabId } from './types/client';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'modules', label: 'Modules', icon: LayoutGrid },
  { id: 'hud', label: 'HUD', icon: Move },
  { id: 'scripts', label: 'Scripts', icon: Code2 },
  { id: 'themes', label: 'Themes', icon: Palette },
  { id: 'servers', label: 'Servers', icon: Server },
  { id: 'apk', label: 'APK', icon: Download },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('modules');
  const [profiles, setProfiles] = usePersistentState<ClientProfile[]>(
    'flarial_be_profiles_v1',
    INITIAL_PROFILES,
  );
  const [activeProfileId, setActiveProfileId] = usePersistentState<string>(
    'flarial_be_active_profile_v1',
    INITIAL_PROFILES[0].id,
  );

  const profile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? INITIAL_PROFILES[0],
    [profiles, activeProfileId],
  );

  const theme = useMemo(
    () => THEME_PRESETS.find((t) => t.id === profile.themeId) ?? THEME_PRESETS[0],
    [profile.themeId],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--fl-accent', theme.accent);
    root.style.setProperty('--fl-accent-hover', theme.accentHover);
    root.style.setProperty('--fl-bg', theme.bg);
    root.style.setProperty('--fl-surface', theme.surface);
    root.style.setProperty('--fl-card', theme.card);
  }, [theme]);

  const updateActiveProfile = (updater: (prev: ClientProfile) => ClientProfile) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? updater(p) : p)),
    );
  };

  const handleToggleModule = (moduleId: string) => {
    updateActiveProfile((prev) => {
      const cur = prev.modules[moduleId] ?? { enabled: false, settings: {} };
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [moduleId]: { ...cur, enabled: !cur.enabled },
        },
      };
    });
  };

  const handleUpdateSetting = (
    moduleId: string,
    key: string,
    value: string | number | boolean,
  ) => {
    updateActiveProfile((prev) => {
      const cur = prev.modules[moduleId] ?? { enabled: true, settings: {} };
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [moduleId]: {
            ...cur,
            settings: { ...cur.settings, [key]: value },
          },
        },
      };
    });
  };

  const handleUpdateLayout = (hudLayout: Record<string, HudWidgetLayout>) => {
    updateActiveProfile((prev) => ({ ...prev, hudLayout }));
  };

  const handleUpdateGlobal = (patch: Partial<ClientProfile>) => {
    updateActiveProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleScript = (scriptId: string) => {
    updateActiveProfile((prev) => {
      const exists = prev.enabledScripts.includes(scriptId);
      return {
        ...prev,
        enabledScripts: exists
          ? prev.enabledScripts.filter((id) => id !== scriptId)
          : [...prev.enabledScripts, scriptId],
      };
    });
  };

  const handleCreateProfile = (name: string) => {
    const id = `profile_${Date.now()}`;
    const created = cloneProfile({
      id,
      name,
      themeId: profile.themeId,
      packName: `Flarial ${name}`,
      modules: profile.modules,
      hudLayout: profile.hudLayout,
      enabledScripts: [...profile.enabledScripts],
      globalHudOpacity: profile.globalHudOpacity,
      globalHudRounding: profile.globalHudRounding,
    });
    setProfiles((prev) => [...prev, created]);
    setActiveProfileId(id);
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== id);
      if (activeProfileId === id) {
        setActiveProfileId(next[0].id);
      }
      return next;
    });
  };

  const launchMinecraft = () => {
    window.location.href = 'minecraft://';
  };

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row text-zinc-100"
      style={{ backgroundColor: theme.bg }}
    >
      {/* Desktop Flarial Sidebar Rail */}
      <aside
        className="hidden md:flex md:w-[76px] lg:w-[232px] shrink-0 flex-col justify-between border-r border-white/8 sticky top-0 h-screen"
        style={{ backgroundColor: theme.surface }}
      >
        <div>
          <div className="flex h-16 items-center justify-center lg:justify-start lg:px-5 border-b border-white/8 gap-2.5">
            <FlarialLogo accent={theme.accent} size={32} />
            <div className="hidden lg:flex flex-col leading-tight">
              <span className="font-display text-base font-bold tracking-tight text-white">
                Flarial BE
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                ClickGUI Client
              </span>
            </div>
          </div>

          <nav className="mt-4 flex flex-col gap-1 px-2.5" aria-label="Client navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition whitespace-nowrap min-h-[44px] border ${
                    active
                      ? 'text-white border-transparent'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white border-transparent'
                  }`}
                  style={
                    active
                      ? { backgroundColor: `${theme.accent}22`, color: theme.accent, borderColor: `${theme.accent}44` }
                      : undefined
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Profile Switcher in Sidebar */}
          <div className="hidden lg:block px-3 mt-6">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-2">
              Active Profile
            </div>
            <select
              value={profile.id}
              onChange={(e) => setActiveProfileId(e.target.value)}
              aria-label="Select active profile"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs font-semibold text-zinc-100 focus:outline-none"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-3 space-y-2 border-t border-white/8">
          <button
            type="button"
            onClick={launchMinecraft}
            className="fl-btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition min-h-[42px]"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">Launch Minecraft</span>
          </button>
          <div className="hidden lg:block">
            <PWAInstallButton variant="subtle" label="Install App" />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="sticky top-0 z-30 flex h-14 md:h-16 items-center justify-between gap-4 border-b border-white/8 px-4 sm:px-6 lg:px-8 safe-pt fl-glass"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden shrink-0">
              <FlarialLogo accent={theme.accent} size={28} />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white truncate">
              Flarial BE Studio
            </span>
            <span
              className="hidden sm:inline rounded-md px-2 py-0.5 text-[10px] font-bold font-mono shrink-0"
              style={{ backgroundColor: `${theme.accent}22`, color: theme.accent }}
            >
              {profile.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={launchMinecraft}
              className="fl-btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-bold transition whitespace-nowrap min-h-[38px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play MC</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:pb-10">
          {activeTab === 'modules' && (
            <ModulesView
              profile={profile}
              accent={theme.accent}
              onToggleModule={handleToggleModule}
              onUpdateSetting={handleUpdateSetting}
              onUpdatePackName={(packName) => handleUpdateGlobal({ packName })}
              onOpenHudEditor={() => setActiveTab('hud')}
            />
          )}
          {activeTab === 'hud' && (
            <HudEditorView
              profile={profile}
              accent={theme.accent}
              onUpdateLayout={handleUpdateLayout}
              onUpdateGlobal={handleUpdateGlobal}
            />
          )}
          {activeTab === 'scripts' && (
            <ScriptsView
              profile={profile}
              accent={theme.accent}
              onToggleScript={handleToggleScript}
            />
          )}
          {activeTab === 'themes' && (
            <ThemesView
              profiles={profiles}
              activeProfileId={profile.id}
              accent={theme.accent}
              onSelectProfile={setActiveProfileId}
              onCreateProfile={handleCreateProfile}
              onDeleteProfile={handleDeleteProfile}
              onSelectTheme={(themeId) => handleUpdateGlobal({ themeId })}
            />
          )}
          {activeTab === 'servers' && <ServersView accent={theme.accent} />}
          {activeTab === 'apk' && <ApkBuilderView accent={theme.accent} />}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 grid grid-cols-6 border-t border-white/10 h-16 safe-pb fl-glass"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors"
              style={{ color: active ? theme.accent : '#a1a1aa' }}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
