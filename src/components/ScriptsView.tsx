import React, { useState } from 'react';
import { Check, Code2, Copy, Download, Terminal } from 'lucide-react';
import { SCRIPT_TEMPLATES } from '../data/themes';
import { ClientProfile } from '../types/client';
import { buildScriptsBehaviorPack } from '../utils/mcpackBuilder';

interface ScriptsViewProps {
  profile: ClientProfile;
  accent: string;
  onToggleScript: (id: string) => void;
}

export const ScriptsView: React.FC<ScriptsViewProps> = ({
  profile,
  accent,
  onToggleScript,
}) => {
  const [previewId, setPreviewId] = useState<string>(SCRIPT_TEMPLATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const selectedTemplates = SCRIPT_TEMPLATES.filter((t) => profile.enabledScripts.includes(t.id));
  const preview = SCRIPT_TEMPLATES.find((t) => t.id === previewId) ?? SCRIPT_TEMPLATES[0];

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleDownloadPack = async () => {
    if (selectedTemplates.length === 0) {
      setStatus('Select at least one script module first.');
      return;
    }
    const { blob, filename } = await buildScriptsBehaviorPack(
      selectedTemplates,
      profile.packName,
      accent,
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus(`Downloaded ${filename} (${selectedTemplates.length} scripts). Enable Beta APIs in World Settings!`);
  };

  return (
    <div className="space-y-5">
      <div className="fl-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white">Bedrock Scripts</h1>
            <span
              className="rounded-lg px-2 py-0.5 text-xs font-bold font-mono"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {selectedTemplates.length} SELECTED
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Inspired by <span className="font-mono text-zinc-200">flarialmc/scripts</span> — bundle working{' '}
            <span className="font-mono text-zinc-200">@minecraft/server</span> utilities into a downloadable Behavior Pack.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPack}
          className="fl-btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold min-h-[42px] shrink-0"
        >
          <Download className="h-4 w-4" />
          Export Scripts .mcpack
        </button>
      </div>

      {status && (
        <div
          className="rounded-xl border px-4 py-3 text-xs sm:text-sm text-zinc-100"
          style={{ backgroundColor: `${accent}16`, borderColor: `${accent}44` }}
        >
          {status}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-3">
          {SCRIPT_TEMPLATES.map((tpl) => {
            const checked = profile.enabledScripts.includes(tpl.id);
            const isPreview = preview.id === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => setPreviewId(tpl.id)}
                className={`fl-card rounded-2xl p-4 cursor-pointer transition ${
                  isPreview ? 'fl-card-active' : 'hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-white">{tpl.name}</h2>
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-white/8 text-zinc-300">
                        {tpl.category}
                      </span>
                      {tpl.command && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-mono font-bold"
                          style={{ backgroundColor: `${accent}22`, color: accent }}
                        >
                          {tpl.command}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">{tpl.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleScript(tpl.id);
                    }}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-bold shrink-0 transition"
                    style={
                      checked
                        ? { backgroundColor: accent, color: '#fff' }
                        : { backgroundColor: 'rgba(255,255,255,0.08)', color: '#d4d4d8' }
                    }
                  >
                    {checked ? 'INCLUDED' : 'ADD'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6">
          <div className="fl-card rounded-2xl overflow-hidden sticky top-20">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-white/[0.02]">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Code2 className="h-4 w-4" style={{ color: accent }} />
                <span>{preview.name}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(preview.id, preview.code)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/10 transition"
              >
                {copiedId === preview.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[11px] leading-relaxed font-mono text-zinc-200 overflow-x-auto bg-[#0b090b]">
              <code>{preview.code}</code>
            </pre>
            <div className="px-4 py-3 border-t border-white/8 flex items-center gap-2 text-[11px] text-zinc-400">
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span>Works in singleplayer & Realms when Beta APIs are enabled in World Settings.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
