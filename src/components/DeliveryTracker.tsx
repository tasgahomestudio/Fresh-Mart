import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Search,
  ShoppingBasket,
  Truck,
} from 'lucide-react';
import { Language, Order, OrderStatus, Product } from '../types';
import {
  formatMad,
  getDeliverySlotLabel,
  getPaymentMethodLabel,
  SAMPLE_DEMO_ORDER,
  Translations,
} from '../data/translations';
import {
  fetchOrderTrackingById,
  PublicOrderTracking,
  subscribeOrderTrackingById,
} from '../services/firestoreStore';
import { ReceiptActions } from './ReceiptActions';

interface DeliveryTrackerProps {
  lang: Language;
  t: Translations;
  orders: Order[];
  activeOrderId: string;
  merchantWhatsApp: string;
  brandName?: string;
  products?: Product[];
  onSelectOrder: (orderId: string) => void;
  onAdvanceDemoOrderStatus: (orderId: string) => void;
}

const ORDER_STAGES: OrderStatus[] = ['confirmed', 'preparing', 'on_the_way', 'delivered'];

export function DeliveryTracker({
  lang,
  t,
  orders,
  activeOrderId,
  merchantWhatsApp,
  brandName,
  products,
  onSelectOrder,
  onAdvanceDemoOrderStatus,
}: DeliveryTrackerProps) {
  const [query, setQuery] = useState(activeOrderId);
  const [notFound, setNotFound] = useState(false);
  const [cloudTracking, setCloudTracking] = useState<PublicOrderTracking | null>(null);

  useEffect(() => {
    setQuery(activeOrderId);
    setNotFound(false);

    if (!activeOrderId || activeOrderId === SAMPLE_DEMO_ORDER.id) {
      setCloudTracking(null);
      return;
    }

    const unsubscribe = subscribeOrderTrackingById(
      activeOrderId,
      (tracking) => {
        setCloudTracking(tracking);
      },
      () => {
        // Ignore transient network errors for guest lookup
      }
    );

    return () => unsubscribe();
  }, [activeOrderId]);

  const localOrder = orders.find(
    (order) => order.id.toUpperCase() === activeOrderId.trim().toUpperCase()
  );

  // Merge live cloud status onto local order if available, or display non-PII cloud tracking directly
  const resolvedStatus: OrderStatus =
    cloudTracking?.status || localOrder?.status || 'confirmed';
  const resolvedEta =
    cloudTracking?.estimatedMinutes ?? localOrder?.estimatedMinutes ?? 30;

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const normalized = query.trim().toUpperCase();
    if (!normalized) return;

    const localMatch = orders.find((o) => o.id.toUpperCase() === normalized);
    if (localMatch) {
      setNotFound(false);
      onSelectOrder(localMatch.id);
      return;
    }

    try {
      const cloudMatch = await fetchOrderTrackingById(normalized);
      if (cloudMatch) {
        setNotFound(false);
        setCloudTracking(cloudMatch);
        onSelectOrder(cloudMatch.id);
      } else {
        setNotFound(true);
      }
    } catch {
      setNotFound(true);
    }
  }

  const currentStageIdx = ORDER_STAGES.indexOf(resolvedStatus);

  function renderStageIcon(stage: OrderStatus, reached: boolean) {
    const cls = `h-4 w-4 ${reached ? 'text-white' : 'text-[#5C635A]'}`;
    switch (stage) {
      case 'confirmed':
        return <ShoppingBasket className={cls} />;
      case 'preparing':
        return <PackageCheck className={cls} />;
      case 'on_the_way':
        return <Truck className={cls} />;
      case 'delivered':
        return <CheckCircle2 className={cls} />;
    }
  }

  const hasTrackingToShow = Boolean((localOrder || cloudTracking) && !notFound);
  const displayId = localOrder?.id || cloudTracking?.id || activeOrderId;
  const displayCreatedAt = localOrder?.createdAt || cloudTracking?.createdAt || new Date().toISOString();
  const displaySlot = localOrder?.deliverySlot || cloudTracking?.deliverySlot || 'express';
  const displayTotalMad = localOrder?.totalMad ?? cloudTracking?.totalMad ?? 0;
  const displayCourier = localOrder?.courierName || cloudTracking?.courierName || 'Youssef Benali';

  return (
    <section id="tracking" className="border-t border-stone-200/80 bg-[#F3F3EF] py-12 sm:py-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141814] text-balance">
              {t.trackingSectionTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#5C635A]">
              {t.trackingSectionSubtitle}
            </p>
          </div>

          <form onSubmit={(e) => void handleSearch(e)} className="flex w-full lg:w-auto items-center gap-2">
            <div className="relative flex-1 lg:w-64">
              <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-[#5C635A]" />
              <input
                type="text"
                dir="ltr"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.trackingInputPlaceholder}
                className="w-full rounded-lg border border-stone-300 bg-white ps-9 pe-3 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#141814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B4D3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.trackingSearchBtn}
            </button>
          </form>
        </div>

        {/* Recent local guest orders quick selector */}
        {orders.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#5C635A]">{t.trackingRecentLabel}</span>
            {orders.slice(0, 5).map((order) => {
              const selected = displayId === order.id && !notFound;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setNotFound(false);
                    onSelectOrder(order.id);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-mono-num font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#1B4D3E] text-white'
                      : 'bg-white text-[#141814] border border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {order.id} · {formatMad(order.totalMad, lang)}
                </button>
              );
            })}
          </div>
        )}

        {notFound && (
          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-6 text-sm text-[#5C635A]">
            {t.trackingNotFound}
          </div>
        )}

        {hasTrackingToShow && (
          <div className="mt-8 rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
            {/* Order Header Summary */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C635A]">
                  <span>{t.trackingOrderRef}</span>
                  <span className="font-mono-num font-semibold text-[#141814]">
                    {displayId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.trackingPlacedAt}{' '}
                    {new Date(displayCreatedAt).toLocaleTimeString(
                      lang === 'ar' ? 'ar-MA' : 'fr-MA',
                      { hour: '2-digit', minute: '2-digit' }
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getDeliverySlotLabel(displaySlot, lang)}</span>
                </div>
                {localOrder ? (
                  <>
                    <h3 className="mt-2 text-lg font-bold text-[#141814]">
                      {localOrder.customerName} — {localOrder.neighborhood}, {localOrder.city}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#5C635A] flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{localOrder.address}</span>
                    </p>
                  </>
                ) : (
                  <h3 className="mt-2 text-lg font-bold text-[#141814]">
                    {cloudTracking?.city} · {formatMad(displayTotalMad, lang)}
                  </h3>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="rounded-lg bg-[#F3F3EF] px-4 py-2.5 text-start">
                  <span className="block text-xs text-[#5C635A]">{t.trackingEstimatedEta}</span>
                  <span className="font-mono-num text-base font-bold text-[#1B4D3E]">
                    {resolvedStatus === 'delivered'
                      ? t.trackingDeliveredBadge
                      : `${resolvedEta} ${t.trackingMinutesUnit}`}
                  </span>
                </div>

                {localOrder?.id === SAMPLE_DEMO_ORDER.id && resolvedStatus !== 'delivered' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceDemoOrderStatus(localOrder.id)}
                    className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.trackingSimulateBtn}
                  </button>
                )}
              </div>
            </div>

            {localOrder && (
              <div className="mt-6 border-b border-stone-200 pb-6">
                <ReceiptActions
                  order={{ ...localOrder, status: resolvedStatus, estimatedMinutes: resolvedEta }}
                  merchantWhatsApp={localOrder.courierPhone || merchantWhatsApp}
                  brandName={brandName}
                  products={products}
                  t={t}
                  compact
                />
              </div>
            )}

            {/* 4-Stage Delivery Timeline */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {ORDER_STAGES.map((stage, idx) => {
                const reached = idx <= currentStageIdx;
                const isCurrent = idx === currentStageIdx;
                const stageCopy = t.stages[stage];

                return (
                  <div key={stage} className="relative flex flex-col">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          reached ? 'bg-[#1B4D3E]' : 'bg-[#F3F3EF]'
                        }`}
                      >
                        {renderStageIcon(stage, reached)}
                      </div>
                      <div className="h-px flex-1 bg-stone-200 hidden lg:block">
                        <div
                          className={`h-full transition-all duration-300 ${
                            idx < currentStageIdx ? 'w-full bg-[#1B4D3E]' : 'w-0'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`text-sm font-semibold ${
                            reached ? 'text-[#141814]' : 'text-[#5C635A]'
                          }`}
                        >
                          {stageCopy.title}
                        </h4>
                        {isCurrent && (
                          <span className="text-xs font-medium text-[#1B4D3E]">
                            · {lang === 'ar' ? 'الحالة الحالية' : 'Actuel'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#5C635A]">
                        {stageCopy.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Courier & Receipt Details */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 border-t border-stone-200 pt-6">
              <div className="rounded-xl bg-[#FAFAF8] border border-stone-200/80 p-4 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-[#5C635A]">
                    {t.trackingCourierLabel}
                  </span>
                  <p className="mt-1 text-base font-semibold text-[#141814]">
                    {displayCourier}
                  </p>
                  {localOrder && (
                    <p dir="ltr" className="mt-0.5 font-mono-num text-xs text-[#5C635A]">
                      {localOrder.courierPhone}
                    </p>
                  )}
                </div>
                {localOrder && (
                  <div className="mt-4 pt-3 border-t border-stone-200/80 flex items-center gap-2 text-xs text-[#5C635A]">
                    <Clock className="h-3.5 w-3.5 text-[#1B4D3E]" />
                    <span>{getPaymentMethodLabel(localOrder.paymentMethod, lang)}</span>
                  </div>
                )}
              </div>

              {localOrder && (
                <div className="lg:col-span-2 rounded-xl bg-[#FAFAF8] border border-stone-200/80 p-4">
                  <div className="flex items-center justify-between border-b border-stone-200/80 pb-2.5">
                    <span className="text-xs font-semibold text-[#141814]">
                      {t.trackingItemsTitle}
                    </span>
                    <span className="font-mono-num text-sm font-bold text-[#141814]">
                      {formatMad(localOrder.totalMad, lang)}
                    </span>
                  </div>
                  <ul className="mt-3 divide-y divide-stone-200/60 text-xs">
                    {localOrder.items.map((item, idx) => (
                      <li
                        key={`${item.productId}-${idx}`}
                        className="flex items-center justify-between py-2 gap-3"
                      >
                        <span className="text-[#141814]">
                          <span className="font-mono-num font-semibold">{item.quantity}×</span>{' '}
                          {lang === 'ar' ? item.nameAr : item.nameFr}{' '}
                          <span className="text-[#5C635A]">
                            ({lang === 'ar' ? item.variantLabelAr : item.variantLabelFr})
                          </span>
                        </span>
                        <span className="font-mono-num font-medium text-[#141814] shrink-0">
                          {formatMad(item.lineTotalMad, lang)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
