import React, { useState } from 'react';
import { Check, Copy, Download, Github, Layers, Smartphone } from 'lucide-react';

interface ApkBuilderViewProps {
  accent: string;
}

const WORKFLOW_YML = `name: Build Flarial BE Overlay APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-overlay-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Setup Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.7

      - name: Compile Native Android Overlay APK
        working-directory: android-overlay
        run: gradle assembleDebug --no-daemon

      - name: Upload Downloadable APK
        uses: actions/upload-artifact@v4
        with:
          name: FlarialBE-Overlay-Client
          path: android-overlay/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

export const ApkBuilderView: React.FC<ApkBuilderViewProps> = ({ accent }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(WORKFLOW_YML);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadWorkflow = () => {
    const blob = new Blob([WORKFLOW_YML], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-apk.yml';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="fl-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5" style={{ color: accent }} />
            <h1 className="font-display text-2xl font-bold text-white">
              Native Android ClickGUI APK
            </h1>
          </div>
          <p className="text-sm text-zinc-400">
            Compiles <span className="font-mono text-zinc-200">android-overlay/</span> directly with Gradle 8.7 in GitHub Actions — zero USB, zero PC, zero <span className="font-mono text-zinc-200">npm</span> errors.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadWorkflow}
          className="fl-btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold min-h-[42px] shrink-0"
        >
          <Download className="h-4 w-4" />
          Download build-apk.yml
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          {
            title: 'In-Game Floating ClickGUI',
            desc: 'Draggable Flarial emblem floats on top of original Minecraft Bedrock (com.mojang.minecraftpe). Tap it anytime to open the compact mod menu.',
          },
          {
            title: 'Live Modules Inside APK',
            desc: 'Toggle CPS Counter, Clock, Keystrokes (W/A/S/D), Freelook Button, Zoom Button, Item Physics chip, Fullbright chip & Crosshair right over the game.',
          },
          {
            title: 'On-Screen Theme Picker',
            desc: 'Switch accent colors (Crimson, Cyan, Purple, Emerald, Amber) and adjust overlay scale/opacity without leaving Minecraft.',
          },
        ].map((item) => (
          <div key={item.title} className="fl-card rounded-2xl p-4 space-y-2">
            <Layers className="h-4.5 w-4.5" style={{ color: accent }} />
            <h2 className="text-sm font-bold text-white">{item.title}</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="fl-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Github className="h-4 w-4" style={{ color: accent }} />
          Build on Your Phone in 3 Steps
        </div>
        <ol className="text-xs sm:text-sm text-zinc-300 space-y-2 list-decimal list-inside leading-relaxed">
          <li>Push or sync this project to your GitHub repository.</li>
          <li>
            Open your repo on mobile → <strong>Actions</strong> tab →{' '}
            <strong>Build Flarial BE Overlay APK</strong> (takes ~1–2 minutes).
          </li>
          <li>
            Scroll down to <strong>Artifacts</strong> → tap{' '}
            <strong>FlarialBE-Overlay-Client</strong> to download and install{' '}
            <span className="font-mono text-zinc-200">app-debug.apk</span>.
          </li>
        </ol>
        <p className="text-xs text-amber-200/85 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
          Honest note: This native overlay draws a real ClickGUI HUD on top of original Minecraft Bedrock without root or game injection. Pair it with the downloaded <strong>.mcpack</strong> from the Modules tab for in-game Item Physics, Clear Fog, Low Fire, and custom crosshair textures.
        </p>
      </div>

      <div className="fl-card rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-white/[0.02]">
          <span className="font-mono text-xs text-zinc-300">.github/workflows/build-apk.yml</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/10"
          >
            {copied ? (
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
        <pre className="p-4 text-[11px] leading-relaxed font-mono text-zinc-300 overflow-x-auto bg-[#0b090b]">
          <code>{WORKFLOW_YML}</code>
        </pre>
      </div>
    </div>
  );
};
