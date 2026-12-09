import { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, Share2 } from 'lucide-react';
import { Order, Product } from '../types';
import { buildWhatsAppOrderUrl, Translations } from '../data/translations';
import { dataUrlToPngFile, renderOrderReceiptPng } from '../utils/receipt';

interface ReceiptActionsProps {
  order: Order;
  merchantWhatsApp: string;
  brandName?: string;
  products?: Product[];
  t: Translations;
  compact?: boolean;
}

export function ReceiptActions({
  order,
  merchantWhatsApp,
  brandName,
  products,
  t,
  compact = false,
}: ReceiptActionsProps) {
  const [pngUrl, setPngUrl] = useState<string>('');
  const [canShareFile, setCanShareFile] = useState(false);
  const [showUnsupportedNote, setShowUnsupportedNote] = useState(false);

  useEffect(() => {
    let active = true;
    setShowUnsupportedNote(false);
    setCanShareFile(false);

    renderOrderReceiptPng(order, merchantWhatsApp, brandName, products).then(async (url) => {
      if (!active || !url) return;
      setPngUrl(url);
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
          const testFile = await dataUrlToPngFile(url, `commande-${order.id}.png`);
          if (active && navigator.canShare({ files: [testFile] })) {
            setCanShareFile(true);
          }
        }
      } catch {
        // File sharing unavailable in this browser
      }
    });
    return () => {
      active = false;
    };
  }, [order, merchantWhatsApp, brandName, products]);

  async function handleShareImage() {
    if (!pngUrl) return;
    if (!canShareFile || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      setShowUnsupportedNote(true);
      return;
    }

    try {
      const file = await dataUrlToPngFile(pngUrl, `commande-${order.id}.png`);
      await navigator.share({
        files: [file],
        title: `${brandName || t.brandName} — ${order.id}`,
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setShowUnsupportedNote(true);
      }
    }
  }

  const whatsappUrl = buildWhatsAppOrderUrl(order, merchantWhatsApp, brandName);

  return (
    <div className="space-y-3">
      {!compact && pngUrl && (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="border-b border-stone-100 px-3.5 py-2 text-xs font-semibold text-[#5C635A]">
            {t.receiptPreviewTitle}
          </div>
          <div className="max-h-72 overflow-y-auto bg-[#F3F3EF] p-3 flex justify-center">
            <img
              src={pngUrl}
              alt={`${t.receiptPreviewTitle} ${order.id}`}
              className="w-full max-w-[340px] rounded-lg shadow-xs"
            />
          </div>
        </div>
      )}

      {!compact && (
        <p className="text-xs leading-relaxed text-[#5C635A]">{t.receiptHint}</p>
      )}

      <div className="flex flex-col gap-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B4D3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] transition-colors"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>{t.openWhatsAppNowBtn}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" />
        </a>

        <button
          type="button"
          onClick={() => void handleShareImage()}
          disabled={!pngUrl}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#1B4D3E] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B4D3E] hover:bg-[#F3F3EF] transition-colors cursor-pointer disabled:opacity-50"
        >
          <Share2 className="h-4 w-4 shrink-0" />
          <span>{t.shareReceiptImageBtn}</span>
        </button>

        {showUnsupportedNote && (
          <p className="rounded-lg border border-stone-200 bg-[#F3F3EF] px-3 py-2 text-xs leading-relaxed text-[#5C635A]">
            {t.shareImageUnsupportedHint}
          </p>
        )}
      </div>
    </div>
  );
}
