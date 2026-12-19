import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'primary' | 'subtle' | 'header';
  label?: string;
}

export const PWAInstallButton: React.FC<Props> = ({
  variant = 'header',
  label = 'Install App',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[44px]'
      : variant === 'subtle'
        ? 'inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/5 px-4 py-2 text-xs font-medium text-slate-100 transition hover:bg-white/10 whitespace-nowrap shrink-0 min-h-[40px]'
        : 'inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500/15 border border-sky-400/30 px-3.5 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 whitespace-nowrap shrink-0 min-h-[40px]';

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={baseClass}>
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={baseClass}
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#10141C] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-lg font-semibold text-white">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>1. Open this page in Safari on your device.</li>
                <li>2. Tap the <span className="font-semibold text-white">Share</span> button in the toolbar.</li>
                <li>3. Scroll down and tap <span className="font-semibold text-white">Add to Home Screen</span>.</li>
                <li>4. Launch LunarCraft BE fullscreen without any browser bar.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
