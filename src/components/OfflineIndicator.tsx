import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 flex items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-[#1B160C] px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl md:bottom-5 md:left-auto md:right-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline mode — you can still generate and download .mcpack files locally.</span>
    </div>
  );
};
