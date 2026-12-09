import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Heart, Plus, ShoppingBag } from 'lucide-react';
import { CartItem, Language, Product } from '../types';
import { formatMad, Translations } from '../data/translations';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  index?: number;
  lang: Language;
  t: Translations;
  isFavorite: boolean;
  cartItems?: CartItem[];
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product, variantId: string) => void;
  onSaveItemOrderLocally: (product: Product, variantId: string) => void;
}

export function ProductCard({
  product,
  index = 0,
  lang,
  t,
  isFavorite,
  cartItems = [],
  onToggleFavorite,
  onAddToCart,
  onSaveItemOrderLocally,
}: ProductCardProps) {
  const defaultVariant = product.variants.find((v) => v.multiplier === 1) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(defaultVariant.id);
  const [justAdded, setJustAdded] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const priceMad = product.basePriceMad * selectedVariant.multiplier;
  const name = lang === 'ar' ? product.nameAr : product.nameFr;

  const totalInCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const selectedVariantQty =
    cartItems.find((item) => item.variantId === selectedVariant.id)?.quantity ?? 0;
  const isInCart = totalInCartQty > 0;

  function handleAdd() {
    onAddToCart(product, selectedVariant.id);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1000);
  }

  function handleSaveLocal() {
    onSaveItemOrderLocally(product, selectedVariant.id);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1200);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.03, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white shadow-2xs transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-md ${
        isInCart
          ? 'border-[#1B4D3E]/60 ring-1 ring-[#1B4D3E]/15'
          : 'border-stone-200/90 hover:border-[#1B4D3E]/30'
      }`}
    >
      <div className="relative">
        <ProductVisual product={product} lang={lang} />

        <AnimatePresence>
          {isInCart && (
            <motion.div
              key="in-cart-badge"
              initial={{ opacity: 0, scale: 0.8, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -4 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="pointer-events-none absolute top-2 end-2 z-10 inline-flex items-center gap-1 rounded-lg bg-[#1B4D3E] px-2 py-1 text-[11px] font-semibold text-white shadow-sm ring-1 ring-white/80"
            >
              <Check className="h-3 w-3 shrink-0" />
              <span className="font-mono-num">
                {t.inCartBadge.replace('{count}', String(totalInCartQty))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <h3 className="text-sm font-semibold leading-snug text-[#141814] truncate" title={name}>
            {name}
          </h3>

          {/* Compact Weight / Unit Variant Selector */}
          <div className="mt-2 flex items-center gap-1" role="group" aria-label={name}>
            {product.variants.map((variant) => {
              const active = variant.id === selectedVariant.id;
              const variantAdded = cartItems.some((item) => item.variantId === variant.id);
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`relative flex-1 rounded-md px-1.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-[#141814] text-white shadow-2xs'
                      : variantAdded
                        ? 'bg-[#1B4D3E]/10 text-[#1B4D3E] font-semibold'
                        : 'bg-[#F3F3EF] text-[#5C635A] hover:text-[#141814]'
                  }`}
                >
                  <span>{lang === 'ar' ? variant.labelAr : variant.labelFr}</span>
                  {variantAdded && (
                    <span
                      aria-hidden="true"
                      className={`ms-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                        active ? 'bg-[#FBBF24]' : 'bg-[#1B4D3E]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-stone-100 space-y-2.5">
          {/* Row 1: Price + Small Favorite & Save Locally Buttons */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-sm font-bold text-[#141814] whitespace-nowrap">
              {formatMad(priceMad, lang)}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={() => onToggleFavorite(product.id)}
                aria-label={isFavorite ? t.favoriteRemoveLabel : t.favoriteAddLabel}
                title={isFavorite ? t.favoriteRemoveLabel : t.favoriteAddLabel}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={handleSaveLocal}
                aria-label={t.saveOrderLocallyBtn}
                title={t.saveOrderLocallyBtn}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  justSaved
                    ? 'border-[#1B4D3E] bg-[#1B4D3E]/10 text-[#1B4D3E]'
                    : 'border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814]'
                }`}
              >
                {justSaved ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
              </motion.button>
            </div>
          </div>

          {/* Row 2: Full-Width Add to Cart Button (Marked when already in cart) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleAdd}
            className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              justAdded
                ? 'bg-[#D97706] text-white hover:bg-[#B45309]'
                : selectedVariantQty > 0
                  ? 'border border-[#1B4D3E] bg-[#1B4D3E]/10 text-[#1B4D3E] hover:bg-[#1B4D3E]/15'
                  : 'bg-[#1B4D3E] text-white hover:bg-[#143B2F]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.addedFeedback}</span>
              </>
            ) : selectedVariantQty > 0 ? (
              <>
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-mono-num">
                  {t.addMoreToCart.replace('{count}', String(selectedVariantQty))}
                </span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.addToCart}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
