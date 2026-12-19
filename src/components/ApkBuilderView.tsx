import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

const WORKFLOW_YAML = `name: Build Lunar BE Overlay APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-overlay-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.7
      - name: Compile Native Android Overlay APK
        working-directory: android-overlay
        run: gradle assembleDebug --no-daemon
      - uses: actions/upload-artifact@v4
        with:
          name: LunarBE-Overlay-Client
          path: android-overlay/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

export const ApkBuilderView: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(WORKFLOW_YAML);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleDownloadYaml = () => {
    const blob = new Blob([WORKFLOW_YAML], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-apk.yml';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Build Floating Overlay APK (No USB)
        </h1>
        <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
          A real native Android Kotlin project lives in <span className="font-mono text-sky-300">android-overlay/</span> using <span className="font-mono text-slate-200">SYSTEM_ALERT_WINDOW</span> so it draws directly on top of <strong>original Minecraft Bedrock Edition</strong> with zero npm or esbuild conflicts.
        </p>
      </div>

      {/* Included Features */}
      <section className="rounded-2xl border border-emerald-400/25 bg-[#0F1B17] p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 text-emerald-300 font-display font-bold text-base">
          <Smartphone className="h-5 w-5" />
          <span>Included in LunarBE-Overlay-Client.apk</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-slate-200">
          {[
            'One-tap launch for original Minecraft (com.mojang.minecraftpe)',
            'Draggable floating Lunar HUD bar (CPS Counter + Clock + Item Physics badge)',
            'Floating Freelook quick-toggle button on top of the game screen',
            'Pass-through Custom Crosshair (Cross / Dot / Circle) that never blocks touches',
          ].map((line) => (
            <div key={line} className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-step Mobile GitHub Flow */}
      <section className="rounded-2xl border border-white/10 bg-[#10141C] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">Download the APK Right From Your Phone</h2>
        <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside leading-relaxed">
          <li>Push/sync this project to GitHub using the GitHub panel.</li>
          <li>Open your repository on your phone browser → tap the <strong className="text-white">Actions</strong> tab.</li>
          <li>Wait ~1–2 minutes for <span className="font-mono text-sky-300">Build Lunar BE Overlay APK</span> to finish.</li>
          <li>Scroll to <strong className="text-white">Artifacts</strong> and tap <span className="font-mono text-emerald-300">LunarBE-Overlay-Client</span> to download <span className="font-mono">app-debug.apk</span>.</li>
          <li>Install it, allow <strong>Display over other apps</strong>, then tap <strong>Launch Minecraft + Overlay</strong>.</li>
        </ol>

        <div className="pt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 min-h-[42px]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy Workflow'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadYaml}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 min-h-[42px]"
          >
            <Download className="h-4 w-4" />
            <span>Download build-apk.yml</span>
          </button>
          <PWAInstallButton variant="subtle" label="Install Launcher App" />
        </div>

        <pre className="overflow-x-auto rounded-xl border border-white/8 bg-[#090B10] p-4 text-xs font-mono text-slate-300 leading-relaxed text-left">
          {WORKFLOW_YAML}
        </pre>
      </section>
    </div>
  );
};
