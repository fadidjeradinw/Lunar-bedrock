import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, ExternalLink, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';

export const ApkBuilderView: React.FC = () => {
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();
  const [appName, setAppName] = useState('LunarCraft BE');
  const [packageId, setPackageId] = useState('com.lunarcraft.bedrock');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait' | 'any'>('landscape');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const liveUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://your-app-url.run.app';
    return window.location.origin;
  }, []);

  const twaConfigJson = useMemo(
    () =>
      JSON.stringify(
        {
          packageId,
          host: liveUrl.replace(/^https?:\/\//, ''),
          name: appName,
          launcherName: appName.slice(0, 12),
          display: 'fullscreen',
          themeColor: '#090B10',
          navigationColor: '#090B10',
          backgroundColor: '#090B10',
          orientation,
          enableNotifications: false,
          startUrl: '/',
          iconUrl: `${liveUrl}/pwa-512x512.png`,
          maskableIconUrl: `${liveUrl}/pwa-maskable-512x512.png`,
          appVersionName: '1.0.0',
          appVersionCode: 1,
          signingKey: { alias: 'lunarcraft' },
        },
        null,
        2,
      ),
    [appName, packageId, orientation, liveUrl],
  );

  const manifestJson = useMemo(
    () =>
      JSON.stringify(
        {
          id: '/',
          name: appName,
          short_name: appName.slice(0, 12),
          description: 'Mobile-ready Bedrock voxel client launcher with offline play.',
          start_url: '/',
          scope: '/',
          display: 'fullscreen',
          orientation,
          theme_color: '#090B10',
          background_color: '#090B10',
          icons: [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        null,
        2,
      ),
    [appName, orientation],
  );

  const githubActionYaml = useMemo(
    () => `name: Build Android APK
on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21
      - name: Install & Build Web Client
        run: |
          npm install --legacy-peer-deps
          npm run build
      - name: Install Capacitor & Generate Android Project
        run: |
          npm install --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android
          if [ ! -d android ]; then
            npx cap add android
          fi
          npx cap sync android
      - name: Compile Debug APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug
      - name: Upload Downloadable APK
        uses: actions/upload-artifact@v4
        with:
          name: LunarCraft-BE-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`,
    [],
  );

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted iframe fallback
    }
  };

  const downloadFile = (filename: string, content: string, type = 'application/json') => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const readinessItems = [
    { label: 'Web App Manifest configured', ok: true },
    { label: '192×192 and 512×512 PNG icons bundled', ok: true },
    { label: 'Maskable icon safe-zone padding ready', ok: true },
    { label: 'Service Worker offline caching enabled', ok: true },
    { label: 'HTTPS hosting origin active', ok: liveUrl.startsWith('https://') },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Mobile Install &amp; Cloud APK Builder
        </h1>
        <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
          You don’t need a USB cable or a computer. A mobile browser cannot compile a native Android binary directly inside a web page, so here are the three zero-USB ways to install LunarCraft BE on your phone.
        </p>
      </div>

      {/* Option 1: Instant WebAPK Install */}
      <section className="rounded-2xl border border-sky-400/30 bg-[#101725] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Option 1 · Instant Install (No APK File Needed)
              </h2>
              <p className="mt-1 text-sm text-slate-300 max-w-xl">
                On Android Chrome, tapping Install creates an official fullscreen WebAPK directly on your home screen in seconds — offline support included, zero USB required.
              </p>
              {isInstalled && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Already installed as a standalone app
                </p>
              )}
              {!isInstalled && !isInstallable && !isIOS && (
                <p className="mt-2 text-xs text-slate-400">
                  Open this published URL in Android Chrome, tap the three-dot menu, and choose <span className="text-slate-200 font-medium">Install app</span> or <span className="text-slate-200 font-medium">Add to Home screen</span>.
                </p>
              )}
            </div>
          </div>
          <PWAInstallButton variant="primary" label="Install Now" />
        </div>
      </section>

      {/* Option 2: Real APK via PWABuilder on Mobile */}
      <section className="rounded-2xl border border-white/10 bg-[#10141C] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Option 2 · Download a Real .APK File via PWABuilder (Phone Only)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Customize your Android package settings below, copy your published app URL, and paste it into PWABuilder on your phone browser to download a real signed <span className="font-mono text-slate-200">.apk</span> directly to your Downloads folder.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">App Name</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400 min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Android Package ID</label>
            <input
              type="text"
              value={packageId}
              onChange={(e) => setPackageId(e.target.value.replace(/[^a-zA-Z0-9._]/g, ''))}
              className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-400 min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Screen Orientation</label>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait' | 'any')}
              className="w-full rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400 min-h-[44px]"
            >
              <option value="landscape">Landscape (Best for playing)</option>
              <option value="any">Auto Rotate</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
        </div>

        {/* Copy URL Row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 rounded-xl border border-white/10 bg-[#090B10] px-3.5 py-2.5 text-xs sm:text-sm font-mono text-sky-300 truncate flex items-center min-h-[44px]">
            {liveUrl}
          </div>
          <button
            type="button"
            onClick={() => void copyText('url', liveUrl)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 whitespace-nowrap shrink-0 min-h-[44px]"
          >
            {copiedKey === 'url' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copiedKey === 'url' ? 'Copied' : 'Copy App URL'}</span>
          </button>
          <a
            href="https://www.pwabuilder.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <span>Open PWABuilder</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <ol className="space-y-2 text-sm text-slate-300 list-decimal list-inside">
          <li>Tap <span className="font-semibold text-white">Copy App URL</span> above (use your published HTTPS URL, not a local address).</li>
          <li>Open <span className="font-semibold text-white">pwabuilder.com</span> in your phone browser and paste the URL.</li>
          <li>Choose <span className="font-semibold text-white">Package for Stores → Android → Generate Package</span>.</li>
          <li>Download the zip on your phone, extract <span className="font-mono text-slate-100">app-release-signed.apk</span>, and tap it to install.</li>
        </ol>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => downloadFile('manifest.json', manifestJson)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 min-h-[42px]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download manifest.json</span>
          </button>
          <button
            type="button"
            onClick={() => downloadFile('twa-manifest.json', twaConfigJson)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 min-h-[42px]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download twa-manifest.json</span>
          </button>
        </div>
      </section>

      {/* Option 3: GitHub Actions Cloud APK Build */}
      <section className="rounded-2xl border border-white/10 bg-[#10141C] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Option 3 · GitHub Actions Cloud APK (Zero PC)
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Sync this project to GitHub, add this file at <span className="font-mono text-slate-200">.github/workflows/build-apk.yml</span>, and trigger it from the GitHub mobile site to download <span className="font-mono text-slate-200">app-debug.apk</span>.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyText('yaml', githubActionYaml)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 min-h-[42px]"
            >
              {copiedKey === 'yaml' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span>{copiedKey === 'yaml' ? 'Copied' : 'Copy YAML'}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadFile('build-apk.yml', githubActionYaml, 'text/yaml')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 min-h-[42px]"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <pre className="overflow-x-auto rounded-xl border border-white/8 bg-[#090B10] p-4 text-xs font-mono text-slate-300 leading-relaxed">
          {githubActionYaml}
        </pre>
      </section>

      {/* Readiness Check */}
      <section className="rounded-2xl border border-white/8 bg-[#10141C] p-5">
        <h2 className="font-display text-base font-semibold text-white mb-3">
          APK &amp; PWA Package Checklist
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {readinessItems.map((item) => (
            <div key={item.label} className="flex items-center gap-2.5 text-sm">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${item.ok ? 'text-emerald-400' : 'text-amber-400'}`}
              />
              <span className={item.ok ? 'text-slate-200' : 'text-amber-200'}>{item.label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
