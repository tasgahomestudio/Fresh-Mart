import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag, Phone, SlidersHorizontal, Pointer, MapPin } from 'lucide-react';
import { CategoryId, Language } from '../types';
import { Translations } from '../data/translations';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  lang: Language;
  t: Translations;
  brandName: string;
  selectedCityLabel?: string;
  announcementText?: string;
  cartCount: number;
  savedCount: number;
  favoritesCount: number;
  merchantWhatsApp: string;
  activeView: 'market' | 'tracking' | 'saved' | 'admin';
  isCartOpen?: boolean;
  onToggleLanguage: () => void;
  onOpenCart: () => void;
  onOpenSettings: () => void;
  onOpenCityPicker?: () => void;
  onChangeView: (view: 'market' | 'tracking' | 'saved' | 'admin') => void;
  onSelectCategory: (category: CategoryId) => void;
}

export function Header({
  lang,
  t,
  brandName,
  selectedCityLabel,
  announcementText,
  cartCount,
  savedCount,
  favoritesCount,
  merchantWhatsApp,
  activeView,
  isCartOpen = false,
  onToggleLanguage,
  onOpenCart,
  onOpenSettings,
  onOpenCityPicker,
  onChangeView,
  onSelectCategory,
}: HeaderProps) {
  return (
    <>
      {/* Slim Utility Bar (32px) */}
      <div className="bg-[var(--brand-accent)] text-[#FAFAF8] h-8 px-4 sm:px-8">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-2 sm:gap-4 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            {selectedCityLabel && onOpenCityPicker && (
              <button
                type="button"
                onClick={onOpenCityPicker}
                title={t.cityGateChangeBtn}
                className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{selectedCityLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden sm:inline-flex items-center gap-1.5 text-[#FAFAF8]/90 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Phone className="h-3 w-3" />
              <span dir="ltr" className="font-mono-num">{merchantWhatsApp}</span>
            </button>

            {announcementText && (
              <span className="hidden lg:inline truncate text-[11px] text-[#FAFAF8]/85 max-w-[360px]">
                · {announcementText}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <PWAInstallButton t={t} />

            <button
              type="button"
              onClick={() => onChangeView(activeView === 'admin' ? 'market' : 'admin')}
              className={`inline-flex items-center gap-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin' ? 'text-white underline underline-offset-4' : 'text-[#FAFAF8]/90 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>{t.adminNavBtn}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="font-semibold tracking-wide text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={lang === 'fr' ? 'Passer en arabe' : 'التبديل إلى الفرنسية'}
            >
              {lang === 'fr' ? 'العربية' : 'Français'}
            </button>
          </div>
        </div>
      </div>

      {/* Sticky 3-Zone Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-sm border-b border-stone-200/80">
        <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-8 h-12 sm:h-16">
        {/* Zone 1: Catchy Brand Emblem + Single-line Wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('all');
            onChangeView('market');
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandLogo brandName={brandName} />
        </button>

        {/* Zone 2: Concise single-line nav links (desktop/tablet; phones use bottom bar) */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#5C635A]">
          <button
            type="button"
            onClick={() => onChangeView('market')}
            className={`hover:text-[#141814] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'market' ? 'text-[#141814] font-semibold underline underline-offset-4' : ''
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('favorites');
              onChangeView('market');
            }}
            className="hover:text-[#141814] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.catFavorites} ({favoritesCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeView('saved')}
            className={`hover:text-[#141814] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'saved' ? 'text-[#141814] font-semibold underline underline-offset-4' : ''
            }`}
          >
            {t.navSaved} ({savedCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeView('tracking')}
            className={`hover:text-[#141814] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'tracking' ? 'text-[#141814] font-semibold underline underline-offset-4' : ''
            }`}
          >
            {t.navTracking}
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Animated Cart Pointing Hand */}
        <div className="relative flex items-center shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-3.5 sm:px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t.cartButton}</span>
            <motion.span
              key={cartCount}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 480, damping: 22 }}
              className="font-mono-num text-xs opacity-95"
            >
              · {cartCount}
            </motion.span>
          </motion.button>

          <AnimatePresence>
            {cartCount > 0 && !isCartOpen && (
              <motion.div
                key="header-cart-hand"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: [0, -5, 0] }}
                exit={{ opacity: 0, y: 4 }}
                transition={{
                  opacity: { duration: 0.2 },
                  y: { duration: 1.05, repeat: Infinity, ease: 'easeInOut' },
                }}
                aria-hidden="true"
                className="pointer-events-none hidden md:flex absolute -bottom-5 inset-x-0 justify-center z-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D97706] text-white shadow-md ring-2 ring-white">
                  <Pointer className="h-3.5 w-3.5" />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </header>
      </div>
    </>
  );
}
