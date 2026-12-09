import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { Translations } from '../data/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  t: Translations;
}

export function PWAInstallButton({ t }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3 w-3" />
        <span>{t.pwaInstallBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3 w-3" />
          <span>{t.pwaInstallIosBtn}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label={t.pwaIosTitle}
          >
            <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-6 text-[#141814] shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold">{t.pwaIosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-lg p-1 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] cursor-pointer"
                  aria-label={t.pwaIosClose}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-sm text-[#5C635A]">
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#1B4D3E]">1.</span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    {t.pwaIosStep1}
                    <Share className="inline h-3.5 w-3.5 text-[#1B4D3E]" />
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#1B4D3E]">2.</span>
                  <span>{t.pwaIosStep2}</span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#1B4D3E] py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
              >
                {t.pwaIosClose}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
