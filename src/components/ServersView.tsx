import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Server } from 'lucide-react';
import { FEATURED_SERVERS } from '../data/defaults';

export const ServersView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customIp, setCustomIp] = useState('');
  const [customPort, setCustomPort] = useState('19132');

  const copyAddress = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleOpenCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customIp.trim()) return;
    const name = customName.trim() || 'My Server';
    const port = Number(customPort) || 19132;
    window.location.href = `minecraft://?addExternalServer=${encodeURIComponent(name)}|${customIp.trim()}:${port}`;
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Bedrock Servers</h1>
        <p className="mt-1 text-sm text-slate-400">
          Tap <strong>Add to Minecraft</strong> to open any server straight inside original Minecraft Bedrock Edition via <span className="font-mono text-sky-300">minecraft://</span>.
        </p>
      </div>

      {/* Add Custom Server Form */}
      <form
        onSubmit={handleOpenCustom}
        className="rounded-2xl border border-white/10 bg-[#10141C] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-3">
          <label className="block text-xs text-slate-400 mb-1">Server Name</label>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="PvP Server"
            className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400 min-h-[44px]"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs text-slate-400 mb-1">IP / Domain</label>
          <input
            type="text"
            value={customIp}
            onChange={(e) => setCustomIp(e.target.value)}
            placeholder="play.example.net"
            className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-400 min-h-[44px]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Port</label>
          <input
            type="number"
            value={customPort}
            onChange={(e) => setCustomPort(e.target.value)}
            className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-400 min-h-[44px]"
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 min-h-[44px] whitespace-nowrap"
        >
          Open in Game
        </button>
      </form>

      {/* Featured List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FEATURED_SERVERS.map((srv) => (
          <article
            key={srv.id}
            className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#10141C] p-5 gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10"
                style={{ backgroundColor: `${srv.accent}1A`, color: srv.accent }}
              >
                <Server className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-white truncate">{srv.name}</h2>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">{srv.region}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{srv.mode}</p>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">{srv.description}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
              <button
                type="button"
                onClick={() => void copyAddress(srv.id, `${srv.address}:${srv.port}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-mono text-slate-200 hover:bg-white/10 min-h-[40px]"
              >
                {copiedId === srv.id ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span className="truncate max-w-[170px]">{srv.address}</span>
              </button>

              <a
                href={`minecraft://?addExternalServer=${encodeURIComponent(srv.name)}|${srv.address}:${srv.port}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <span>Add to Minecraft</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
