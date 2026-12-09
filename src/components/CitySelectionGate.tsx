import { motion } from 'motion/react';
import { Check, MapPin, SlidersHorizontal, Truck, X } from 'lucide-react';
import { CityConfig, Language, LivreurConfig } from '../types';
import { findLivreurForCity, Translations } from '../data/translations';

interface CitySelectionGateProps {
  lang: Language;
  t: Translations;
  brandName: string;
  cities: CityConfig[];
  livreurs: LivreurConfig[];
  currentCityId?: string;
  canClose: boolean;
  onSelectCity: (cityId: string) => void;
  onToggleLanguage: () => void;
  onOpenAdmin: () => void;
  onClose?: () => void;
}

export function CitySelectionGate({
  lang,
  t,
  brandName,
  cities,
  livreurs,
  currentCityId,
  canClose,
  onSelectCity,
  onToggleLanguage,
  onOpenAdmin,
  onClose,
}: CitySelectionGateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex flex-col bg-[#FAFAF8] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.cityGateTitle}
    >
      {/* Top Gate Bar */}
      <div className="border-b border-stone-200/80 bg-white/95 backdrop-blur-sm px-4 sm:px-8 h-14 flex items-center justify-between gap-4 shrink-0">
        <span className="font-display text-xl font-bold tracking-tight text-[#141814] whitespace-nowrap shrink-0">
          {brandName}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAFAF8] px-3 py-1.5 text-xs font-medium text-[#5C635A] hover:text-[#141814] hover:border-stone-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{t.cityGateAdminAccess}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="rounded-lg bg-[#1B4D3E]/10 px-3 py-1.5 text-xs font-semibold text-[#1B4D3E] hover:bg-[#1B4D3E]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'fr' ? 'العربية' : 'Français'}
          </button>

          {canClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] transition-colors cursor-pointer"
              aria-label={t.settingsCloseBtn}
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Center Content */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-2xl"
        >
          <div className="text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B4D3E]/10 text-[#1B4D3E]">
              <MapPin className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141814] text-balance">
              {t.cityGateTitle}
            </h1>
            <p className="mt-2 mx-auto max-w-lg text-sm sm:text-base text-[#5C635A]">
              {t.cityGateSubtitle}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {cities.map((city, idx) => {
              const isSelected =
                Boolean(currentCityId) &&
                city.id.toLowerCase() === currentCityId?.trim().toLowerCase();
              const assignedLivreur = findLivreurForCity(livreurs, city.id);
              const cityLabel = lang === 'ar' ? city.nameAr : city.nameFr;
              const secondaryLabel = lang === 'ar' ? city.nameFr : city.nameAr;

              return (
                <motion.button
                  key={city.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.25) }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectCity(city.id)}
                  className={`group relative flex flex-col items-start justify-between rounded-xl border p-4 text-start transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1B4D3E] bg-[#1B4D3E]/[0.06] ring-1 ring-[#1B4D3E]/30 shadow-sm'
                      : 'border-stone-200 bg-white hover:border-[#1B4D3E]/60 hover:shadow-md'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isSelected
                            ? 'bg-[#1B4D3E] text-white'
                            : 'bg-[#F3F3EF] text-[#1B4D3E] group-hover:bg-[#1B4D3E] group-hover:text-white'
                        }`}
                      >
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="block text-base font-bold text-[#141814] truncate">
                          {cityLabel}
                        </span>
                        {secondaryLabel && secondaryLabel !== cityLabel && (
                          <span className="block text-[11px] text-[#5C635A] truncate">
                            {secondaryLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1B4D3E] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 w-full border-t border-stone-100 pt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#5C635A]">
                    <Truck className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" />
                    <span className="truncate">
                      {assignedLivreur
                        ? t.cityGateCourierReady.replace('{name}', assignedLivreur.name)
                        : t.cityGateNoCourier}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {canClose && onClose && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-[#5C635A] hover:text-[#141814] underline underline-offset-4 cursor-pointer"
              >
                {t.cityGateCloseBtn}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
