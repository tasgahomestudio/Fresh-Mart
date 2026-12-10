import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Heart, Pointer, ShoppingBag, Store, Truck } from 'lucide-react';
import { CategoryId } from '../types';
import { Translations } from '../data/translations';

interface MobileBottomNavProps {
  t: Translations;
  activeView: 'market' | 'tracking' | 'saved' | 'admin';
  activeCategory: CategoryId;
  cartCount: number;
  savedCount: number;
  favoritesCount: number;
  isCartOpen?: boolean;
  onSelectMarket: () => void;
  onSelectFavorites: () => void;
  onSelectSaved: () => void;
  onSelectTracking: () => void;
  onOpenCart: () => void;
}

export function MobileBottomNav({
  t,
  activeView,
  activeCategory,
  cartCount,
  savedCount,
  favoritesCount,
  isCartOpen = false,
  onSelectMarket,
  onSelectFavorites,
  onSelectSaved,
  onSelectTracking,
  onOpenCart,
}: MobileBottomNavProps) {
  const isMarketAll = activeView === 'market' && activeCategory !== 'favorites';
  const isFavorites = activeView === 'market' && activeCategory === 'favorites';
  const isSaved = activeView === 'saved';
  const isTracking = activeView === 'tracking';

  const items = [
    {
      id: 'market',
      label: t.navCatalog,
      active: isMarketAll,
      badge: 0,
      icon: Store,
      onClick: onSelectMarket,
    },
    {
      id: 'favorites',
      label: t.catFavorites,
      active: isFavorites,
      badge: favoritesCount,
      icon: Heart,
      onClick: onSelectFavorites,
    },
    {
      id: 'saved',
      label: t.navSaved,
      active: isSaved,
      badge: savedCount,
      icon: Bookmark,
      onClick: onSelectSaved,
    },
    {
      id: 'tracking',
      label: t.navTracking,
      active: isTracking,
      badge: 0,
      icon: Truck,
      onClick: onSelectTracking,
    },
  ];

  return (
    <nav
      aria-label="Navigation mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-md shadow-[0_-4px_18px_rgba(20,24,20,0.06)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <div className="grid grid-cols-5 h-16 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={item.onClick}
              className={`relative flex h-full flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                item.active ? 'text-[var(--brand-accent)]' : 'text-[#5C635A]'
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-bottom-indicator"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--brand-accent)]"
                />
              )}

              <div className="relative">
                <Icon
                  className={`h-5 w-5 ${
                    item.active && item.id === 'favorites' ? 'fill-[var(--brand-accent)]' : ''
                  }`}
                />
                {item.badge > 0 && (
                  <span className="font-mono-num absolute -top-1.5 -end-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D97706] px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </div>

              <span className="text-[10px] font-semibold tracking-tight max-w-full truncate">
                {item.label}
              </span>
            </motion.button>
          );
        })}

        {/* Dedicated Catchy Cart Trigger + Animated Pointing Hand */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onOpenCart}
          className="relative flex h-full flex-col items-center justify-center gap-1 px-1 text-[var(--brand-accent)] cursor-pointer"
        >
          <AnimatePresence>
            {cartCount > 0 && !isCartOpen && (
              <motion.div
                key="mobile-cart-hand"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: [0, 5, 0] }}
                exit={{ opacity: 0, y: -4 }}
                transition={{
                  opacity: { duration: 0.2 },
                  y: { duration: 1.05, repeat: Infinity, ease: 'easeInOut' },
                }}
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center z-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D97706] text-white shadow-md ring-2 ring-white">
                  <Pointer className="h-3.5 w-3.5 rotate-180" />
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-accent)] text-white shadow-xs">
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                className="font-mono-num absolute -top-1.5 -end-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D97706] px-1 text-[10px] font-bold text-white"
              >
                {cartCount}
              </motion.span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-tight max-w-full truncate">
            {t.cartButton}
          </span>
        </motion.button>
      </div>
    </nav>
  );
}
