import { Download } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstalled, install } = usePWAInstall();
  const [busy, setBusy] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await install();
    } catch {
      // Never show any black toast or manual instruction box
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sticky top-14 z-20 -mx-3 sm:-mx-6 px-3 sm:px-6 pt-2 pb-2 bg-[#F5F6F8]/95 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => void handleInstall()}
        disabled={busy}
        className="w-full min-h-[54px] px-5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] hover:from-[#e86000] hover:to-[#ff8c24] text-white text-base sm:text-lg font-extrabold tracking-tight shadow-lg shadow-[#FF6B00]/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-80"
      >
        <Download className="w-5 h-5 shrink-0 stroke-[2.5]" />
        <span>Install Karo</span>
      </button>
    </div>
  );
}
