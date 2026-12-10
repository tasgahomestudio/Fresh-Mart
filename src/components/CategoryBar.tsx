import { useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Heart, Leaf, Search, Store } from 'lucide-react';
import { CategoryId, Language } from '../types';

export interface CategoryTabItem {
  id: CategoryId;
  label: string;
  imageSrc?: string;
  count?: number;
}

interface CategoryBarProps {
  lang: Language;
  categories: CategoryTabItem[];
  activeCategory: CategoryId;
  searchQuery: string;
  searchPlaceholder: string;
  showSaveCart: boolean;
  saveCartLabel: string;
  onSelectCategory: (category: CategoryId) => void;
  onSearchChange: (value: string) => void;
  onSaveCart: () => void;
}

function CategoryThumb({
  tab,
  active,
}: {
  tab: CategoryTabItem;
  active: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  if (tab.id === 'favorites' && (!tab.imageSrc || imgError)) {
    return (
      <span
        className={`relative z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full overflow-hidden transition-colors shrink-0 ${
          active
            ? 'bg-[var(--brand-accent)] text-white shadow-2xs'
            : 'bg-white text-rose-500 border border-stone-200/90'
        }`}
      >
        <Heart className={`h-4 w-4 ${active || (tab.count ?? 0) > 0 ? 'fill-current' : ''}`} />
      </span>
    );
  }

  if (tab.imageSrc && !imgError) {
    return (
      <span
        className={`relative z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full overflow-hidden shrink-0 transition-all ${
          active
            ? 'ring-2 ring-[var(--brand-accent)] ring-offset-1 shadow-xs'
            : 'ring-1 ring-stone-200/90 group-hover:ring-stone-400'
        }`}
      >
        <img
          src={tab.imageSrc}
          alt={tab.label}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-110"
        />
        {tab.id === 'favorites' && (
          <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
            <Heart className="h-3.5 w-3.5 text-white fill-white drop-shadow-xs" />
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      className={`relative z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full overflow-hidden transition-colors shrink-0 ${
        active
          ? 'bg-[var(--brand-accent)] text-white shadow-2xs'
          : 'bg-white text-[var(--brand-accent)] border border-stone-200/90'
      }`}
    >
      {tab.id === 'all' ? (
        <Store className="h-4 w-4" />
      ) : (
        <Leaf className="h-4 w-4" />
      )}
    </span>
  );
}

export function CategoryBar({
  lang,
  categories,
  activeCategory,
  searchQuery,
  searchPlaceholder,
  showSaveCart,
  saveCartLabel,
  onSelectCategory,
  onSearchChange,
  onSaveCart,
}: CategoryBarProps) {
  const copies = [0, 1, 2, 3];

  return (
    <div className="sticky top-12 sm:top-16 z-30 border-b border-stone-200/80 bg-[#FAFAF8]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8 py-1.5 sm:py-2">
        {/* Continuous Slow Left-to-Right Animated Round Product-Thumbnail Categories */}
        <div
          dir="ltr"
          role="tablist"
          aria-label="Catégories"
          className="relative flex-1 min-w-0 overflow-hidden py-0.5 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]"
        >
          <div className="flex w-max items-center animate-category-ltr">
            {copies.map((copyIdx) => {
              const isDuplicate = copyIdx > 0;
              return (
                <div
                  key={copyIdx}
                  aria-hidden={isDuplicate || undefined}
                  className="flex items-center gap-2 pe-2 shrink-0"
                >
                  {categories.map((tab) => {
                    const active = activeCategory === tab.id;
                    return (
                      <motion.button
                        key={`${copyIdx}-${tab.id}`}
                        type="button"
                        dir={lang === 'ar' ? 'rtl' : 'ltr'}
                        role={isDuplicate ? undefined : 'tab'}
                        aria-selected={isDuplicate ? undefined : active}
                        tabIndex={isDuplicate ? -1 : 0}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onSelectCategory(tab.id)}
                        className={`group relative inline-flex items-center gap-2 rounded-full pe-3.5 ps-1 py-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                          active
                            ? 'bg-white text-[#141814] border border-[var(--brand-accent)] shadow-xs'
                            : 'bg-[#F3F3EF]/90 text-[#5C635A] border border-transparent hover:bg-[#EAEAE2] hover:text-[#141814]'
                        }`}
                      >
                        <CategoryThumb key={tab.imageSrc || 'fallback'} tab={tab} active={active} />
                        <span>{tab.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Search + Save Cart inside Sticky Bar */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div className="relative w-52 lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-[#5C635A]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-stone-300 bg-white ps-9 pe-3 py-1.5 text-xs sm:text-sm text-[#141814] focus:border-[var(--brand-accent)] focus:outline-none"
            />
          </div>

          {showSaveCart && (
            <button
              type="button"
              onClick={onSaveCart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5 text-[var(--brand-accent)]" />
              <span>{saveCartLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
