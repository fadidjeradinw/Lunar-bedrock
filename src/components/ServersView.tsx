import React, { useState } from 'react';
import { ExternalLink, Plus, Server } from 'lucide-react';
import { FEATURED_SERVERS } from '../data/themes';

interface ServersViewProps {
  accent: string;
}

export const ServersView: React.FC<ServersViewProps> = ({ accent }) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [port, setPort] = useState('19132');

  const joinServer = (srvName: string, srvAddr: string, srvPort: number) => {
    const uri = `minecraft://?addExternalServer=${encodeURIComponent(srvName)}|${srvAddr}:${srvPort}`;
    window.location.href = uri;
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = address.trim();
    if (!addr) return;
    joinServer(name.trim() || addr, addr, Number(port) || 19132);
  };

  return (
    <div className="space-y-5">
      <div className="fl-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <Server className="h-5 w-5" style={{ color: accent }} />
          <h1 className="font-display text-2xl font-bold text-white">Bedrock Servers</h1>
        </div>
        <p className="text-sm text-zinc-400 mt-1">
          One-tap deep links add the server straight into original Minecraft Bedrock Edition.
        </p>
      </div>

      {/* Add Custom Server */}
      <form
        onSubmit={handleCustomSubmit}
        className="fl-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Server Name"
          className="sm:col-span-3 rounded-xl border border-white/10 bg-[#0E0B0E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="IP / Domain (e.g. zeqa.net)"
          required
          className="sm:col-span-5 rounded-xl border border-white/10 bg-[#0E0B0E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
        />
        <input
          type="number"
          value={port}
          onChange={(e) => setPort(e.target.value)}
          placeholder="19132"
          className="sm:col-span-2 rounded-xl border border-white/10 bg-[#0E0B0E] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          className="sm:col-span-2 fl-btn-accent inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold min-h-[42px]"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      {/* Featured Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {FEATURED_SERVERS.map((srv) => (
          <div
            key={srv.id}
            className="fl-card rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-white/18 transition"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">{srv.name}</h2>
                  <p className="text-[11px] font-mono text-zinc-400">
                    {srv.address}:{srv.port}
                  </p>
                </div>
                <span
                  className="rounded-lg px-2 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: `${srv.accent}22`, color: srv.accent }}
                >
                  {srv.region}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-300">{srv.mode}</p>
              <p className="text-xs text-zinc-400 leading-relaxed">{srv.description}</p>
            </div>
            <button
              type="button"
              onClick={() => joinServer(srv.name, srv.address, srv.port)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] py-2.5 text-xs font-bold text-white transition"
            >
              <ExternalLink className="h-3.5 w-3.5" style={{ color: srv.accent }} />
              Join in Minecraft
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
