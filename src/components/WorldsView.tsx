import React, { useState } from 'react';
import { Play, Plus, Trash2, X } from 'lucide-react';
import { WORLD_THUMBNAILS } from '../data/defaults';
import { GameMode, WorldPreset, WorldSave } from '../types/client';

interface Props {
  worlds: WorldSave[];
  versionLabel: string;
  onLaunchWorld: (world: WorldSave) => void;
  onCreateWorld: (world: WorldSave) => void;
  onDeleteWorld: (id: string) => void;
}

const PRESET_LABELS: Record<WorldPreset, { title: string; desc: string }> = {
  survival_islands: { title: 'Survival Islands', desc: 'Lush archipelago, snowy ridge, oak groves, ores.' },
  skypvp_arena: { title: 'SkyPvP Arena', desc: 'Floating sky islands, bridges, quartz center beacon.' },
  creative_flat: { title: 'Creative Flat', desc: 'Flat meadow canvas with sandstone courtyard pavilion.' },
};

export const WorldsView: React.FC<Props> = ({
  worlds,
  versionLabel,
  onLaunchWorld,
  onCreateWorld,
  onDeleteWorld,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('New Bedrock World');
  const [preset, setPreset] = useState<WorldPreset>('survival_islands');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [seedInput, setSeedInput] = useState(() => String(Math.floor(Math.random() * 89999) + 10000));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSeed = Number.parseInt(seedInput, 10);
    const seed = Number.isFinite(parsedSeed) ? parsedSeed : 12345;
    const world: WorldSave = {
      id: `world-${Date.now()}`,
      name: name.trim() || 'Untitled World',
      preset,
      gameMode,
      seed,
      versionLabel: `Bedrock ${versionLabel}`,
      thumbnail: WORLD_THUMBNAILS[preset],
      lastPlayed: Date.now(),
      edits: {},
      waypoints: [{ id: `wp-${Date.now()}`, name: 'Spawn', x: 0, y: 12, z: 0, color: '#38BDF8' }],
    };
    onCreateWorld(world);
    setShowCreate(false);
    setName('New Bedrock World');
    setSeedInput(String(Math.floor(Math.random() * 89999) + 10000));
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Worlds</h1>
          <p className="mt-1 text-sm text-slate-400">
            All block edits and waypoints are saved locally on your device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Plus className="h-4 w-4" />
          <span>Create World</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {worlds.map((world) => {
          const editCount = Object.keys(world.edits).length;
          return (
            <article
              key={world.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#10141C]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#151B26]">
                <img
                  src={world.thumbnail}
                  alt={world.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#10141C]/90 via-transparent to-transparent"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="font-display text-lg font-semibold text-white truncate">
                  {world.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                  <span className="capitalize">{world.gameMode}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Seed {world.seed}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{editCount} edits</span>
                </div>

                <div className="mt-4 flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onLaunchWorld(world)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 px-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 min-h-[44px]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Launch</span>
                  </button>
                  {worlds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteWorld(world.id)}
                      aria-label={`Delete ${world.name}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#10141C] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-white">Create New World</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">World name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400 min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Game mode</label>
              <div className="grid grid-cols-2 gap-2">
                {(['survival', 'creative'] as GameMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGameMode(mode)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition min-h-[44px] ${
                      gameMode === mode
                        ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Terrain generator</label>
              <div className="space-y-2">
                {(Object.keys(PRESET_LABELS) as WorldPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      preset === p
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-sm font-semibold text-white">{PRESET_LABELS[p].title}</div>
                    <div className="text-xs text-slate-400">{PRESET_LABELS[p].desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Seed</label>
              <input
                type="number"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-400 min-h-[44px]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 min-h-[44px]"
              >
                Create &amp; Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
