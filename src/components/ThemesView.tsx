import React, { useState } from 'react';
import { Check, Palette, Plus, Trash2 } from 'lucide-react';
import { THEME_PRESETS } from '../data/themes';
import { ClientProfile } from '../types/client';

interface ThemesViewProps {
  profiles: ClientProfile[];
  activeProfileId: string;
  accent: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
  onDeleteProfile: (id: string) => void;
  onSelectTheme: (themeId: string) => void;
}

export const ThemesView: React.FC<ThemesViewProps> = ({
  profiles,
  activeProfileId,
  accent,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  onSelectTheme,
}) => {
  const active = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
  const [newName, setNewName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed);
    setNewName('');
  };

  return (
    <div className="space-y-6">
      <div className="fl-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5" style={{ color: accent }} />
          <h1 className="font-display text-2xl font-bold text-white">Themes & Profiles</h1>
        </div>
        <p className="text-sm text-zinc-400 mt-1">
          Switch the ClickGUI palette, HUD colors, and exported .mcpack border theme in one tap.
        </p>
      </div>

      {/* Theme Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {THEME_PRESETS.map((theme) => {
          const isCurrent = active.themeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onSelectTheme(theme.id)}
              className="text-left rounded-2xl p-4 border transition-all"
              style={{
                backgroundColor: theme.card,
                borderColor: isCurrent ? theme.accent : 'rgba(255,255,255,0.08)',
                boxShadow: isCurrent ? `0 0 0 1px ${theme.accent}44` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-6 w-6 rounded-lg border border-white/20"
                    style={{ backgroundColor: theme.accent }}
                  />
                  <span
                    className="h-6 w-6 rounded-lg border border-white/15"
                    style={{ backgroundColor: theme.surface }}
                  />
                  <span
                    className="h-6 w-6 rounded-lg border border-white/15"
                    style={{ backgroundColor: theme.bg }}
                  />
                </div>
                {isCurrent && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Check className="h-3 w-3" /> Active
                  </span>
                )}
              </div>
              <h2 className="text-sm font-bold text-white">{theme.name}</h2>
              <p className="text-xs text-zinc-400 mt-1">{theme.description}</p>
            </button>
          );
        })}
      </div>

      {/* Profiles Manager */}
      <div className="fl-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Client Profiles</h2>
            <p className="text-xs text-zinc-400">
              Keep separate module toggles and HUD layouts for PvP, Survival, and FPS Max.
            </p>
          </div>
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New profile name"
              className="rounded-xl border border-white/12 bg-[#0E0B0E] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              className="fl-btn-accent inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {profiles.map((p) => {
            const isActive = p.id === active.id;
            const onCount = Object.values(p.modules).filter((m) => m.enabled).length;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition ${
                  isActive ? 'bg-white/[0.06]' : 'bg-white/[0.02] border-white/8'
                }`}
                style={isActive ? { borderColor: accent } : undefined}
              >
                <button
                  type="button"
                  onClick={() => onSelectProfile(p.id)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="text-sm font-bold text-white truncate">{p.name}</div>
                  <div className="text-[11px] text-zinc-400 font-mono">
                    {onCount} modules · {p.enabledScripts.length} scripts
                  </div>
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="rounded-lg p-2 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
