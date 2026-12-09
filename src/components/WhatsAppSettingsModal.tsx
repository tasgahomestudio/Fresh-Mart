import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Translations } from '../data/translations';

interface WhatsAppSettingsModalProps {
  isOpen: boolean;
  t: Translations;
  currentWhatsApp: string;
  onSave: (phone: string) => void;
  onClose: () => void;
}

export function WhatsAppSettingsModal({
  isOpen,
  t,
  currentWhatsApp,
  onSave,
  onClose,
}: WhatsAppSettingsModalProps) {
  const [phone, setPhone] = useState(currentWhatsApp);

  useEffect(() => {
    setPhone(currentWhatsApp);
  }, [currentWhatsApp, isOpen]);

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (phone.trim()) {
      onSave(phone.trim());
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsModalTitle}
    >
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#141814]">{t.settingsModalTitle}</h2>
            <p className="mt-1 text-sm text-[#5C635A]">{t.settingsModalDesc}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] cursor-pointer"
            aria-label={t.settingsCloseBtn}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#141814] mb-1.5">
              {t.settingsWhatsAppLabel}
            </label>
            <input
              type="tel"
              dir="ltr"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6 00 00 00 00"
              className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
            >
              {t.settingsCloseBtn}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1B4D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
            >
              {t.settingsSaveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
