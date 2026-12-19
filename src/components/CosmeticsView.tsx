import React from 'react';
import { Check } from 'lucide-react';
import { DEFAULT_CAPES, DEFAULT_SKINS } from '../data/defaults';
import { CapeDef, ClientSettings } from '../types/client';

interface Props {
  settings: ClientSettings;
  onUpdateSettings: (next: ClientSettings) => void;
}

const CapePreviewSvg: React.FC<{ cape: CapeDef }> = ({ cape }) => (
  <svg viewBox="0 0 80 120" className="h-32 w-24 shrink-0 drop-shadow-lg">
    <defs>
      <linearGradient id={`cape-${cape.id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={cape.primary} />
        <stop offset="100%" stopColor={cape.secondary} />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="72" height="112" rx="6" fill={`url(#cape-${cape.id})`} />
    <rect x="9" y="9" width="62" height="102" rx="3" fill="none" stroke={cape.accent} strokeWidth="2.5" />
    <circle cx="40" cy="52" r="18" fill={cape.accent} />
    <circle cx="47" cy="48" r="15" fill={cape.primary} />
  </svg>
);

export const CosmeticsView: React.FC<Props> = ({ settings, onUpdateSettings }) => {
  const selectedCape = DEFAULT_CAPES.find((c) => c.id === settings.selectedCapeId) || DEFAULT_CAPES[0];
  const selectedSkin = DEFAULT_SKINS.find((s) => s.id === settings.selectedSkinId) || DEFAULT_SKINS[0];

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Cosmetics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Equip a custom cape and player outfit. Press F5 (or the camera button on mobile) inside a world to inspect it in third-person view.
        </p>
      </div>

      {/* Live Preview Banner */}
      <section className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-white/10 bg-[#10141C] p-6">
        <CapePreviewSvg cape={selectedCape} />
        <div className="text-center sm:text-left min-w-0">
          <p className="text-xs font-medium text-sky-400">Equipped Loadout</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">{selectedCape.name}</h2>
          <p className="mt-1 text-sm text-slate-400">
            Skin: <span className="text-slate-200 font-medium">{selectedSkin.name}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            Profile: <span className="text-slate-200 font-medium">{settings.username}</span>
          </p>
          <div className="mt-4 max-w-xs mx-auto sm:mx-0">
            <label className="block text-xs text-slate-400 mb-1">Display Name</label>
            <input
              type="text"
              maxLength={20}
              value={settings.username}
              onChange={(e) => onUpdateSettings({ ...settings, username: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3.5 py-2 text-sm text-white outline-none focus:border-sky-400 min-h-[42px]"
            />
          </div>
        </div>
      </section>

      {/* Capes Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Lunar Capes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEFAULT_CAPES.map((cape) => {
            const active = settings.selectedCapeId === cape.id;
            return (
              <button
                key={cape.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, selectedCapeId: cape.id })}
                className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-sky-400/50 bg-[#121A2A]'
                    : 'border-white/8 bg-[#10141C] hover:border-white/18'
                }`}
              >
                <div
                  className="h-16 w-11 shrink-0 rounded-md border"
                  style={{
                    background: `linear-gradient(135deg, ${cape.primary}, ${cape.secondary})`,
                    borderColor: cape.accent,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-white truncate">
                      {cape.name}
                    </span>
                    {active && <Check className="h-4 w-4 text-sky-400 shrink-0" />}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{cape.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Skins Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Character Skins</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DEFAULT_SKINS.map((skin) => {
            const active = settings.selectedSkinId === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, selectedSkinId: skin.id })}
                className={`flex flex-col items-center rounded-2xl border p-4 transition ${
                  active
                    ? 'border-sky-400/50 bg-[#121A2A]'
                    : 'border-white/8 bg-[#10141C] hover:border-white/18'
                }`}
              >
                <svg viewBox="0 0 64 88" className="h-24 w-16">
                  <rect x="20" y="6" width="24" height="22" rx="2" fill={skin.skin} />
                  <rect x="20" y="6" width="24" height="7" rx="1" fill={skin.hair} />
                  <rect x="24" y="16" width="4" height="4" fill="#0F172A" />
                  <rect x="36" y="16" width="4" height="4" fill="#0F172A" />
                  <rect x="18" y="30" width="28" height="28" rx="2" fill={skin.shirt} />
                  <rect x="9" y="30" width="8" height="26" rx="2" fill={skin.skin} />
                  <rect x="47" y="30" width="8" height="26" rx="2" fill={skin.skin} />
                  <rect x="20" y="59" width="11" height="25" rx="2" fill={skin.pants} />
                  <rect x="33" y="59" width="11" height="25" rx="2" fill={skin.pants} />
                </svg>
                <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-white">
                  <span>{skin.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-sky-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
