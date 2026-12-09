import { motion } from 'motion/react';
import { Beef, Bookmark, Carrot, Citrus, Heart, Search, Store } from 'lucide-react';
import { CategoryId, Language } from '../types';

export interface CategoryTabItem {
  id: CategoryId;
  label: string;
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

function renderCategoryIcon(id: CategoryId, active: boolean) {
  const cls = 'h-3.5 w-3.5 sm:h-4 sm:w-4 relative z-10';
  switch (id) {
    case 'all':
      return <Store className={cls} />;
    case 'vegetables':
      return <Carrot className={cls} />;
    case 'fruits':
      return <Citrus className={cls} />;
    case 'meat':
      return <Beef className={cls} />;
    case 'favorites':
      return <Heart className={`${cls} ${active ? 'fill-current' : ''}`} />;
  }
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
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8 py-1.5 sm:py-2.5">
        {/* Continuous Slow Left-to-Right Animated Round-Icon Categories */}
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
                        className={`group relative inline-flex items-center gap-2 rounded-full pe-3 ps-1 py-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-white text-[#141814] border border-[#1B4D3E]/40 shadow-xs'
                            : 'bg-[#F3F3EF]/90 text-[#5C635A] border border-transparent hover:bg-[#EAEAE2] hover:text-[#141814]'
                        }`}
                      >
                        <span
                          className={`relative z-10 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full overflow-hidden transition-colors shrink-0 ${
                            active
                              ? 'bg-[#1B4D3E] text-white shadow-2xs'
                              : 'bg-white text-[#1B4D3E] border border-stone-200/80'
                          }`}
                        >
                          {renderCategoryIcon(tab.id, active)}
                        </span>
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
          <div className="relative w-56 lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-[#5C635A]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-stone-300 bg-white ps-9 pe-3 py-1.5 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>

          {showSaveCart && (
            <button
              type="button"
              onClick={onSaveCart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#1B4D3E]" />
              <span>{saveCartLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
