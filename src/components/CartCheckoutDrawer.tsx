import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Hand,
  Minus,
  PartyPopper,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CartItem,
  CityConfig,
  DeliverySlotId,
  GuestDetails,
  Language,
  LivreurConfig,
  Order,
  PaymentMethodId,
  Product,
} from '../types';
import {
  findLivreurForCity,
  findLivreursForCity,
  formatMad,
  getDeliverySlotLabel,
  getLocalizedCityName,
  getPaymentMethodLabel,
  Translations,
} from '../data/translations';
import { ProductThumb } from './ProductVisual';
import { ReceiptActions } from './ReceiptActions';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  lang: Language;
  t: Translations;
  items: CartItem[];
  products: Product[];
  cities: CityConfig[];
  livreurs: LivreurConfig[];
  guestDetails: GuestDetails;
  merchantWhatsApp: string;
  brandName: string;
  deliveryFeeConfigMad: number;
  freeDeliveryThresholdMad: number;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onUpdateGuestDetails: (next: GuestDetails) => void;
  onCitySelected?: (cityId: string) => void;
  onSaveMerchantWhatsApp: (phone: string) => void;
  onPlaceOrder: (details: GuestDetails) => Order;
  onSaveCartLocally: () => void;
  onJumpToOrderTracking: (orderId: string) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'success';

export function CartCheckoutDrawer({
  isOpen,
  lang,
  t,
  items,
  products,
  cities,
  livreurs,
  guestDetails,
  merchantWhatsApp,
  brandName,
  deliveryFeeConfigMad,
  freeDeliveryThresholdMad,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateGuestDetails,
  onCitySelected,
  onSaveMerchantWhatsApp,
  onPlaceOrder,
  onSaveCartLocally,
  onJumpToOrderTracking,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingMerchant, setEditingMerchant] = useState(false);
  const [merchantDraft, setMerchantDraft] = useState(merchantWhatsApp);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [justSavedOrder, setJustSavedOrder] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const prevUnlockedRef = useRef(false);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    setMerchantDraft(merchantWhatsApp);
  }, [merchantWhatsApp]);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      if (step === 'success') {
        setStep('cart');
      }
    }
  }, [isOpen, step]);

  const subtotalMad = items.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryFeeMad =
    subtotalMad === 0 || subtotalMad >= freeDeliveryThresholdMad ? 0 : deliveryFeeConfigMad;
  const totalMad = subtotalMad + deliveryFeeMad;
  const remainingForFree = Math.max(0, freeDeliveryThresholdMad - subtotalMad);
  const isFreeUnlocked = subtotalMad > 0 && remainingForFree === 0;
  const freeProgressPct =
    freeDeliveryThresholdMad > 0
      ? Math.min(100, (subtotalMad / freeDeliveryThresholdMad) * 100)
      : 100;

  useEffect(() => {
    if (isFreeUnlocked && (!prevUnlockedRef.current || isOpen)) {
      setCelebrateKey((k) => k + 1);
    }
    prevUnlockedRef.current = isFreeUnlocked;
  }, [isFreeUnlocked, isOpen]);

  const updateScrollHint = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !isOpen || step !== 'cart' || items.length === 0) {
      setShowScrollHint(false);
      return;
    }
    const remainingScroll = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollHint(remainingScroll > 16);
  }, [isOpen, step, items.length]);

  useEffect(() => {
    updateScrollHint();
    const timer = window.setTimeout(updateScrollHint, 280);
    window.addEventListener('resize', updateScrollHint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateScrollHint);
    };
  }, [updateScrollHint, items]);

  const cityLivreurs = findLivreursForCity(livreurs, guestDetails.city);
  const assignedLivreur = findLivreurForCity(
    livreurs,
    guestDetails.city,
    guestDetails.livreurId
  );
  const localizedCityName = getLocalizedCityName(cities, guestDetails.city, lang);
  const effectiveTargetWhatsApp = assignedLivreur?.whatsapp || merchantWhatsApp;

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const slideOffset = lang === 'ar' ? '-100%' : '100%';

  function handleCityChange(nextCityId: string) {
    const nextLivreurs = findLivreursForCity(livreurs, nextCityId);
    onUpdateGuestDetails({
      ...guestDetails,
      city: nextCityId,
      livreurId: nextLivreurs[0]?.id,
    });
    onCitySelected?.(nextCityId);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanPhone = guestDetails.customerPhone.trim();
    const resolvedCity = guestDetails.city.trim() || cities[0]?.id || 'Casablanca';
    if (
      !guestDetails.customerName.trim() ||
      cleanPhone.length < 5 ||
      !guestDetails.neighborhood.trim() ||
      !guestDetails.address.trim()
    ) {
      setErrorMsg(t.formValidationError);
      return;
    }
    setErrorMsg(null);
    const created = onPlaceOrder({
      ...guestDetails,
      city: resolvedCity,
      livreurId: assignedLivreur?.id,
    });
    setCompletedOrder(created);
    setStep('success');
  }

  function handleSaveMerchantInline() {
    if (merchantDraft.trim()) {
      onSaveMerchantWhatsApp(merchantDraft.trim());
    }
    setEditingMerchant(false);
  }

  const headerTitle =
    step === 'cart'
      ? t.drawerTitleCart
      : step === 'checkout'
        ? t.drawerTitleCheckout
        : t.drawerTitleSuccess;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cart-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={headerTitle}
        >
          <motion.div
            key="cart-drawer-panel"
            initial={{ x: slideOffset }}
            animate={{ x: 0 }}
            exit={{ x: slideOffset }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-[#FAFAF8] shadow-2xl border-s border-stone-200"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-stone-200 px-5 sm:px-6 py-4 bg-white">
              <div className="flex items-center gap-3">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="rounded-lg p-1.5 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] transition-colors cursor-pointer"
                    aria-label={t.backToCartBtn}
                  >
                    <BackIcon className="h-4 w-4" />
                  </button>
                )}
                <div className="flex items-baseline gap-2">
                  <h2 className="font-display text-lg font-bold text-[#141814]">{headerTitle}</h2>
                  {step === 'cart' && totalCount > 0 && (
                    <span className="font-mono-num text-xs font-semibold text-[#1B4D3E]">
                      · {totalCount}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-2 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] transition-colors cursor-pointer"
                aria-label={t.settingsCloseBtn}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div
              ref={scrollContainerRef}
              onScroll={updateScrollHint}
              className="relative flex-1 overflow-y-auto px-4 sm:px-6 py-5"
            >
              {step === 'cart' && (
                <>
                  {items.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex h-full flex-col items-center justify-center text-center py-12"
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1B4D3E]/10 text-[#1B4D3E]">
                        <ShoppingBag className="h-7 w-7" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#141814]">
                        {t.emptyCartTitle}
                      </h3>
                      <p className="mt-1.5 max-w-xs text-sm text-[#5C635A]">{t.emptyCartDesc}</p>
                      <button
                        type="button"
                        onClick={onClose}
                        className="mt-6 rounded-xl bg-[#1B4D3E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] active:scale-[0.98] transition-all cursor-pointer"
                      >
                        {t.browseMarketBtn}
                      </button>
                    </motion.div>
                  ) : (
                    <div className="space-y-4">
                      {/* Free Delivery Threshold Card with Celebration Animation */}
                      <motion.div
                        key={isFreeUnlocked ? `unlocked-${celebrateKey}` : 'progress'}
                        animate={
                          isFreeUnlocked
                            ? { scale: [0.97, 1.025, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className={`relative overflow-hidden rounded-xl border p-3.5 transition-colors ${
                          isFreeUnlocked
                            ? 'border-[#1B4D3E]/35 bg-[#1B4D3E]/[0.08] shadow-xs'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#141814]">
                          <div className="relative flex items-center gap-2">
                            {isFreeUnlocked && (
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute start-2 top-2"
                              >
                                {[
                                  { x: -16, y: -18, c: '#D97706' },
                                  { x: 14, y: -20, c: '#1B4D3E' },
                                  { x: 22, y: -6, c: '#10B981' },
                                  { x: -20, y: 4, c: '#F59E0B' },
                                  { x: 12, y: 14, c: '#1B4D3E' },
                                  { x: -10, y: 16, c: '#10B981' },
                                ].map((p, idx) => (
                                  <motion.span
                                    key={`${celebrateKey}-${idx}`}
                                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                                    animate={{
                                      x: p.x,
                                      y: p.y,
                                      opacity: [1, 1, 0],
                                      scale: [0.6, 1.25, 0.7],
                                    }}
                                    transition={{ duration: 0.75, ease: 'easeOut' }}
                                    style={{ backgroundColor: p.c }}
                                    className="absolute h-1.5 w-1.5 rounded-full"
                                  />
                                ))}
                              </div>
                            )}

                            <motion.span
                              animate={
                                isFreeUnlocked
                                  ? { x: [0, 6, 0], rotate: [0, -6, 0] }
                                  : { x: 0, rotate: 0 }
                              }
                              transition={{ duration: 0.55, ease: 'easeOut' }}
                              className="inline-flex shrink-0"
                            >
                              <Truck
                                className={`h-4 w-4 ${
                                  isFreeUnlocked ? 'text-[#1B4D3E]' : 'text-[#D97706]'
                                }`}
                              />
                            </motion.span>
                            <span>
                              {isFreeUnlocked
                                ? t.freeDeliveryUnlocked.replace(
                                    '{threshold}',
                                    formatMad(freeDeliveryThresholdMad, lang)
                                  )
                                : t.freeDeliveryProgress.replace(
                                    '{amount}',
                                    formatMad(remainingForFree, lang)
                                  )}
                            </span>
                          </div>

                          {isFreeUnlocked && (
                            <motion.span
                              initial={{ scale: 0.6, rotate: -18 }}
                              animate={{ scale: [0.7, 1.2, 1], rotate: [-12, 8, 0] }}
                              transition={{ duration: 0.45 }}
                              className="inline-flex shrink-0 text-[#D97706]"
                            >
                              <PartyPopper className="h-4 w-4" />
                            </motion.span>
                          )}
                        </div>

                        <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EAEAE2]">
                          <motion.div
                            initial={false}
                            animate={{ width: `${freeProgressPct}%` }}
                            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                            className={`relative h-full overflow-hidden rounded-full ${
                              isFreeUnlocked
                                ? 'bg-[#1B4D3E]'
                                : 'bg-gradient-to-r from-[#D97706] to-[#1B4D3E]'
                            }`}
                          >
                            {isFreeUnlocked && (
                              <motion.span
                                initial={{ x: '-100%' }}
                                animate={{ x: '220%' }}
                                transition={{
                                  duration: 1.2,
                                  repeat: 2,
                                  ease: 'easeInOut',
                                }}
                                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                              />
                            )}
                          </motion.div>
                        </div>
                      </motion.div>

                      {/* Catchy Cart Items with Thumbnails & Full Product Names */}
                      <ul className="space-y-3">
                        <AnimatePresence initial={false}>
                          {items.map((item) => {
                            const product = products.find((p) => p.id === item.productId);
                            if (!product) return null;
                            const name = lang === 'ar' ? product.nameAr : product.nameFr;
                            const variantLabel =
                              lang === 'ar' ? item.variantLabelAr : item.variantLabelFr;
                            const lineTotal = item.unitPriceMad * item.quantity;

                            return (
                              <motion.li
                                layout
                                key={item.key}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={{ duration: 0.18 }}
                                className="flex items-start gap-3.5 rounded-xl border border-stone-200/90 bg-white p-3.5 shadow-2xs"
                              >
                                <ProductThumb
                                  imageSrc={product.imageSrc}
                                  svgKind={product.svgKind}
                                  alt={name}
                                  className="h-16 w-16 rounded-xl"
                                />

                                <div className="min-w-0 flex-1">
                                  {/* Top Row: Full Product Title + Remove Action */}
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="text-sm font-semibold leading-snug text-[#141814] break-words">
                                      {name}
                                    </h4>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveItem(item.key)}
                                      className="shrink-0 rounded-lg p-1 text-[#5C635A] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                                      aria-label="Remove"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>

                                  {/* Unit Weight & Price */}
                                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[#5C635A]">
                                    <span>{variantLabel}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono-num">
                                      {formatMad(item.unitPriceMad, lang)}
                                    </span>
                                  </div>

                                  {/* Bottom Row: Stepper + Line Total */}
                                  <div className="mt-3 flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center rounded-lg border border-stone-200 bg-[#FAFAF8]">
                                      <button
                                        type="button"
                                        onClick={() => onUpdateQuantity(item.key, -1)}
                                        className="flex h-8 w-8 items-center justify-center text-[#5C635A] hover:text-[#141814] active:scale-90 transition-all cursor-pointer"
                                        aria-label="-"
                                      >
                                        <Minus className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="font-mono-num w-7 text-center text-xs font-bold text-[#141814]">
                                        {item.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateQuantity(item.key, 1)}
                                        className="flex h-8 w-8 items-center justify-center text-[#5C635A] hover:text-[#141814] active:scale-90 transition-all cursor-pointer"
                                        aria-label="+"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                    </div>

                                    <span className="font-mono-num text-sm font-bold text-[#1B4D3E] whitespace-nowrap">
                                      {formatMad(lineTotal, lang)}
                                    </span>
                                  </div>
                                </div>
                              </motion.li>
                            );
                          })}
                        </AnimatePresence>
                      </ul>

                      {/* Animated Scroll Hand Cue when more products sit below */}
                      <AnimatePresence>
                        {showScrollHint && (
                          <motion.div
                            key="cart-scroll-hand"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={{ duration: 0.2 }}
                            className="sticky bottom-0 z-20 -mx-4 sm:-mx-6 px-4 pt-6 pb-2 bg-gradient-to-t from-[#FAFAF8] via-[#FAFAF8]/95 to-transparent flex justify-center pointer-events-none"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                scrollContainerRef.current?.scrollBy({
                                  top: 180,
                                  behavior: 'smooth',
                                })
                              }
                              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#1B4D3E]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B4D3E] shadow-md hover:bg-[#F3F3EF] transition-colors cursor-pointer"
                            >
                              <motion.span
                                animate={{ y: [3, -3, 3] }}
                                transition={{
                                  duration: 1.1,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="inline-flex text-[#D97706]"
                              >
                                <Hand className="h-4 w-4" />
                              </motion.span>
                              <span>{t.cartScrollHint}</span>
                              <motion.span
                                animate={{ y: [0, 3, 0] }}
                                transition={{
                                  duration: 1.1,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                              </motion.span>
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </>
              )}

          {step === 'checkout' && (
            <form id="guest-checkout-form" onSubmit={handleFormSubmit} className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-[#F3F3EF] p-3.5 text-xs leading-relaxed text-[#141814]">
                {t.noAccountNotice}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              <div className="space-y-3.5 rounded-xl border border-stone-200 bg-white p-4">
                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldFullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={guestDetails.customerName}
                    onChange={(e) =>
                      onUpdateGuestDetails({ ...guestDetails, customerName: e.target.value })
                    }
                    placeholder={lang === 'ar' ? 'أمين العلمي' : 'Amine El Alami'}
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldPhone} *
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={guestDetails.customerPhone}
                    onChange={(e) =>
                      onUpdateGuestDetails({ ...guestDetails, customerPhone: e.target.value })
                    }
                    placeholder="+212 6 00 00 00 00"
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.fieldCity} *
                    </label>
                    <select
                      value={guestDetails.city}
                      onChange={(e) => handleCityChange(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {lang === 'ar' ? city.nameAr : city.nameFr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.fieldNeighborhood} *
                    </label>
                    <input
                      type="text"
                      required
                      value={guestDetails.neighborhood}
                      onChange={(e) =>
                        onUpdateGuestDetails({ ...guestDetails, neighborhood: e.target.value })
                      }
                      placeholder={lang === 'ar' ? 'المعاريف / أكدال' : 'Maârif / Agdal'}
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldAddress} *
                  </label>
                  <input
                    type="text"
                    required
                    value={guestDetails.address}
                    onChange={(e) =>
                      onUpdateGuestDetails({ ...guestDetails, address: e.target.value })
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'الزنقة، رقم العمارة والشقة'
                        : 'Rue, numéro d’immeuble, étage'
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldSlot}
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(['express', 'evening', 'tomorrow_morning'] as DeliverySlotId[]).map((slot) => {
                      const active = guestDetails.deliverySlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            onUpdateGuestDetails({ ...guestDetails, deliverySlot: slot })
                          }
                          className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1B4D3E] bg-[#1B4D3E]/8 text-[#1B4D3E]'
                              : 'border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814]'
                          }`}
                        >
                          <span>{getDeliverySlotLabel(slot, lang)}</span>
                          <span className="font-mono-num">
                            {deliveryFeeMad === 0 ? t.deliveryFreeLabel : formatMad(deliveryFeeMad, lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldPayment}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['cod_cash', 'cod_card'] as PaymentMethodId[]).map((method) => {
                      const active = guestDetails.paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() =>
                            onUpdateGuestDetails({ ...guestDetails, paymentMethod: method })
                          }
                          className={`rounded-lg border px-3 py-2.5 text-xs font-medium text-start transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1B4D3E] bg-[#1B4D3E]/8 text-[#1B4D3E]'
                              : 'border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814]'
                          }`}
                        >
                          {getPaymentMethodLabel(method, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                    {t.fieldNotes}
                  </label>
                  <textarea
                    rows={2}
                    value={guestDetails.notes}
                    onChange={(e) =>
                      onUpdateGuestDetails({ ...guestDetails, notes: e.target.value })
                    }
                    placeholder={t.fieldNotesPlaceholder}
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Automatic City Livreur & WhatsApp Assignment Box */}
              {assignedLivreur ? (
                <div className="rounded-xl border border-[#1B4D3E]/25 bg-[#1B4D3E]/[0.06] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-[#1B4D3E]">
                      <Truck className="h-4 w-4 shrink-0" />
                      <span>
                        {t.checkoutAssignedCourierLabel.replace('{city}', localizedCityName)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 border border-stone-200/80 text-xs">
                    <span className="font-semibold text-[#141814] truncate">
                      {assignedLivreur.name}
                    </span>
                    <span dir="ltr" className="font-mono-num font-bold text-[#1B4D3E] shrink-0">
                      {assignedLivreur.whatsapp}
                    </span>
                  </div>

                  {cityLivreurs.length > 1 && (
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C635A] mb-1">
                        {t.checkoutSelectCourierLabel}
                      </label>
                      <select
                        value={assignedLivreur.id}
                        onChange={(e) =>
                          onUpdateGuestDetails({ ...guestDetails, livreurId: e.target.value })
                        }
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                      >
                        {cityLivreurs.map((liv) => (
                          <option key={liv.id} value={liv.id}>
                            {liv.name} · {liv.whatsapp}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2">
                  <p className="text-[11px] text-[#5C635A]">
                    {t.checkoutNoCourierForCity.replace('{city}', localizedCityName)}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#5C635A]">{t.merchantTargetLabel}</span>
                    {!editingMerchant ? (
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono-num font-semibold text-[#141814]">
                          {merchantWhatsApp}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingMerchant(true)}
                          className="font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                        >
                          {t.merchantEditBtn}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="tel"
                          dir="ltr"
                          value={merchantDraft}
                          onChange={(e) => setMerchantDraft(e.target.value)}
                          className="w-36 rounded border border-stone-300 px-2 py-1 text-xs font-mono-num"
                        />
                        <button
                          type="button"
                          onClick={handleSaveMerchantInline}
                          className="rounded bg-[#1B4D3E] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          {t.merchantSaveBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </form>
          )}

          {step === 'success' && completedOrder && (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-stone-200 bg-white p-5 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#1B4D3E]/10 text-[#1B4D3E]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-bold text-[#141814]">
                  {t.orderSuccessTitle.replace('{id}', completedOrder.id)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C635A]">
                  {t.orderSuccessDesc}
                </p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#F3F3EF] px-3 py-1.5 text-xs text-[#141814]">
                  <Truck className="h-3.5 w-3.5 text-[#1B4D3E]" />
                  <span className="font-semibold">{completedOrder.courierName}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono-num text-[#1B4D3E] font-semibold">
                    {completedOrder.courierPhone}
                  </span>
                </div>
              </div>

              <ReceiptActions
                order={completedOrder}
                merchantWhatsApp={completedOrder.courierPhone || effectiveTargetWhatsApp}
                brandName={brandName}
                products={products}
                t={t}
              />

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToOrderTracking(completedOrder.id);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors cursor-pointer"
                >
                  <span>{t.trackOrderNowBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="py-1 text-xs font-medium text-[#5C635A] hover:text-[#141814] cursor-pointer"
                >
                  {t.continueShoppingBtn}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer for Cart & Checkout */}
        {step !== 'success' && items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C635A]">
                <span>{t.subtotalLabel}</span>
                <span className="font-mono-num">{formatMad(subtotalMad, lang)}</span>
              </div>
              <div className="flex justify-between text-[#5C635A]">
                <span>{t.deliveryFeeLabel}</span>
                <span className="font-mono-num">
                  {deliveryFeeMad === 0 ? t.deliveryFreeLabel : formatMad(deliveryFeeMad, lang)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-bold text-[#141814]">
                <span>{t.totalLabel}</span>
                <span className="font-mono-num">{formatMad(totalMad, lang)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveCartLocally();
                    setJustSavedOrder(true);
                    window.setTimeout(() => setJustSavedOrder(false), 1600);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {justSavedOrder ? (
                    <>
                      <Check className="h-4 w-4 text-[#1B4D3E]" />
                      <span>{t.orderSavedLocallyFeedback}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4 text-[#1B4D3E]" />
                      <span>{t.saveOrderLocallyBtn}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="flex-1 rounded-xl bg-[#1B4D3E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#143B2F] active:scale-[0.98] transition-all cursor-pointer"
                >
                  {t.proceedCheckoutBtn}
                </button>
              </div>
            ) : (
              <button
                type="submit"
                form="guest-checkout-form"
                className="w-full rounded-xl bg-[#1B4D3E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#143B2F] active:scale-[0.98] transition-all cursor-pointer"
              >
                {t.submitWhatsAppBtn}
              </button>
            )}
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
