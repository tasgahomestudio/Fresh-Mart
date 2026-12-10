import { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  MapPin,
  Package,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  CategoryConfig,
  CityConfig,
  DeliverySlotId,
  Language,
  Order,
  OrderStatus,
  Product,
} from '../types';
import {
  formatMad,
  getDeliverySlotLabel,
  getLocalizedCategoryName,
  getLocalizedCityName,
  getPaymentMethodLabel,
  Translations,
} from '../data/translations';

interface AdminAnalyticsProps {
  lang: Language;
  t: Translations;
  orders: Order[];
  products: Product[];
  cities: CityConfig[];
  categories: CategoryConfig[];
  syncError?: string | null;
}

type DateRangeKey = 'all' | 'today' | '7d' | '30d';

interface CityStat {
  cityKey: string;
  label: string;
  orderCount: number;
  deliveredCount: number;
  revenueMad: number;
}

interface CourierStat {
  key: string;
  name: string;
  phone: string;
  orderCount: number;
  deliveredCount: number;
  revenueMad: number;
}

interface ProductStat {
  productId: string;
  name: string;
  categoryLabel: string;
  orderCount: number;
  unitsSold: number;
  revenueMad: number;
}

interface DailyBucket {
  dateKey: string;
  shortLabel: string;
  orderCount: number;
  revenueMad: number;
}

const STATUS_SEQUENCE: OrderStatus[] = ['confirmed', 'preparing', 'on_the_way', 'delivered'];

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminAnalytics({
  lang,
  t,
  orders,
  products,
  cities,
  categories,
  syncError,
}: AdminAnalyticsProps) {
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);

  const productCategoryMap = useMemo(() => {
    const map = new Map<string, Product['category']>();
    for (const p of products) {
      map.set(p.id, p.category);
    }
    return map;
  }, [products]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayKey = toLocalDateKey(now.toISOString());
    const ms7d = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const ms30d = now.getTime() - 30 * 24 * 60 * 60 * 1000;

    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }
      if (dateRange === 'all') return true;
      const createdMs = new Date(order.createdAt).getTime();
      if (Number.isNaN(createdMs)) return true;

      if (dateRange === 'today') {
        return toLocalDateKey(order.createdAt) === todayKey;
      }
      if (dateRange === '7d') {
        return createdMs >= ms7d;
      }
      if (dateRange === '30d') {
        return createdMs >= ms30d;
      }
      return true;
    });
  }, [orders, dateRange, statusFilter]);

  const analytics = useMemo(() => {
    const totalOrders = filteredOrders.length;
    let totalRevenue = 0;
    let deliveredOrders = 0;
    let freeDeliveryOrders = 0;
    let totalUnits = 0;

    const cityMap = new Map<string, CityStat>();
    const courierMap = new Map<string, CourierStat>();
    const productMap = new Map<string, ProductStat>();
    const categoryMap = new Map<string, { id: string; label: string; units: number; revenue: number }>();
    for (const cat of categories) {
      categoryMap.set(cat.id, {
        id: cat.id,
        label: lang === 'ar' ? cat.nameAr : cat.nameFr,
        units: 0,
        revenue: 0,
      });
    }

    const statusCounts: Record<OrderStatus, number> = {
      confirmed: 0,
      preparing: 0,
      on_the_way: 0,
      delivered: 0,
    };
    const paymentStats: Record<'cod_cash' | 'cod_card', { count: number; revenue: number }> = {
      cod_cash: { count: 0, revenue: 0 },
      cod_card: { count: 0, revenue: 0 },
    };
    const slotStats: Record<DeliverySlotId, number> = {
      express: 0,
      evening: 0,
      tomorrow_morning: 0,
    };

    for (const order of filteredOrders) {
      totalRevenue += Number(order.totalMad) || 0;
      if (order.status === 'delivered') deliveredOrders += 1;
      if ((Number(order.deliveryFeeMad) || 0) === 0) freeDeliveryOrders += 1;
      if (statusCounts[order.status] !== undefined) {
        statusCounts[order.status] += 1;
      }
      if (paymentStats[order.paymentMethod]) {
        paymentStats[order.paymentMethod].count += 1;
        paymentStats[order.paymentMethod].revenue += Number(order.totalMad) || 0;
      }
      if (slotStats[order.deliverySlot] !== undefined) {
        slotStats[order.deliverySlot] += 1;
      }

      // City aggregation
      const rawCity = (order.city || '').trim() || '—';
      const cityKey = rawCity.toLowerCase();
      const cityEntry = cityMap.get(cityKey) || {
        cityKey,
        label: getLocalizedCityName(cities, rawCity, lang),
        orderCount: 0,
        deliveredCount: 0,
        revenueMad: 0,
      };
      cityEntry.orderCount += 1;
      if (order.status === 'delivered') cityEntry.deliveredCount += 1;
      cityEntry.revenueMad += Number(order.totalMad) || 0;
      cityMap.set(cityKey, cityEntry);

      // Courier / Deliver aggregation
      const courierName = (order.courierName || '').trim() || t.analyticsUnassignedCourier;
      const courierPhone = (order.courierPhone || '').trim();
      const courierKey = `${courierName.toLowerCase()}__${courierPhone}`;
      const courierEntry = courierMap.get(courierKey) || {
        key: courierKey,
        name: courierName,
        phone: courierPhone,
        orderCount: 0,
        deliveredCount: 0,
        revenueMad: 0,
      };
      courierEntry.orderCount += 1;
      if (order.status === 'delivered') courierEntry.deliveredCount += 1;
      courierEntry.revenueMad += Number(order.totalMad) || 0;
      courierMap.set(courierKey, courierEntry);

      // Product & Category aggregation
      const seenProductsInOrder = new Set<string>();
      for (const item of order.items || []) {
        const qty = Number(item.quantity) || 0;
        const lineRev = Number(item.lineTotalMad) || 0;
        totalUnits += qty;

        const catId = productCategoryMap.get(item.productId) || 'other';
        const catLabel =
          catId === 'other' ? '—' : getLocalizedCategoryName(categories, catId, lang);
        const catBucket = categoryMap.get(catId) || {
          id: catId,
          label: catLabel,
          units: 0,
          revenue: 0,
        };
        catBucket.units += qty;
        catBucket.revenue += lineRev;
        categoryMap.set(catId, catBucket);

        const pKey = item.productId || (lang === 'ar' ? item.nameAr : item.nameFr);
        const prodEntry = productMap.get(pKey) || {
          productId: pKey,
          name: (lang === 'ar' ? item.nameAr : item.nameFr) || item.productId,
          categoryLabel: catLabel,
          orderCount: 0,
          unitsSold: 0,
          revenueMad: 0,
        };
        if (!seenProductsInOrder.has(pKey)) {
          prodEntry.orderCount += 1;
          seenProductsInOrder.add(pKey);
        }
        prodEntry.unitsSold += qty;
        prodEntry.revenueMad += lineRev;
        productMap.set(pKey, prodEntry);
      }
    }

    // 14-day daily chart buckets
    const dailyMap = new Map<string, { orderCount: number; revenueMad: number }>();
    for (const order of filteredOrders) {
      const k = toLocalDateKey(order.createdAt);
      if (!k) continue;
      const prev = dailyMap.get(k) || { orderCount: 0, revenueMad: 0 };
      prev.orderCount += 1;
      prev.revenueMad += Number(order.totalMad) || 0;
      dailyMap.set(k, prev);
    }

    const dailyBuckets: DailyBucket[] = [];
    const baseNow = new Date();
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate() - offset);
      const key = toLocalDateKey(d.toISOString());
      const bucket = dailyMap.get(key) || { orderCount: 0, revenueMad: 0 };
      const shortLabel = d.toLocaleDateString(lang === 'ar' ? 'ar-MA' : 'fr-FR', {
        day: '2-digit',
        month: '2-digit',
      });
      dailyBuckets.push({
        dateKey: key,
        shortLabel,
        orderCount: bucket.orderCount,
        revenueMad: bucket.revenueMad,
      });
    }

    const byCity = Array.from(cityMap.values()).sort(
      (a, b) => b.orderCount - a.orderCount || b.revenueMad - a.revenueMad
    );
    const byCourier = Array.from(courierMap.values()).sort(
      (a, b) => b.orderCount - a.orderCount || b.revenueMad - a.revenueMad
    );
    const byProduct = Array.from(productMap.values()).sort(
      (a, b) => b.orderCount - a.orderCount || b.unitsSold - a.unitsSold || b.revenueMad - a.revenueMad
    );

    const avgOrderMad = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const maxDailyOrders = Math.max(1, ...dailyBuckets.map((b) => b.orderCount));

    const categoryRowsList = Array.from(categoryMap.values())
      .filter((c) => c.id !== 'other' || c.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue);

    return {
      totalOrders,
      activeOrders: totalOrders - deliveredOrders,
      deliveredOrders,
      totalRevenue,
      avgOrderMad,
      freeDeliveryOrders,
      totalUnits,
      byCity,
      byCourier,
      byProduct,
      dailyBuckets,
      maxDailyOrders,
      categoryRows: categoryRowsList,
      statusCounts,
      paymentStats,
      slotStats,
    };
  }, [filteredOrders, cities, categories, lang, productCategoryMap, t]);

  function handleExportCsv() {
    if (filteredOrders.length === 0) return;
    const header = [
      'Order ID',
      'Date',
      'Status',
      'Customer',
      'Phone',
      'City',
      'Neighborhood',
      'Courier',
      'Courier WhatsApp',
      'Payment',
      'Items Count',
      'Total MAD',
    ];
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredOrders.map((o) => {
      const units = o.items.reduce((acc, it) => acc + it.quantity, 0);
      return [
        o.id,
        o.createdAt,
        o.status,
        o.customerName,
        o.customerPhone,
        o.city,
        o.neighborhood,
        o.courierName,
        o.courierPhone,
        o.paymentMethod,
        units,
        o.totalMad.toFixed(2),
      ]
        .map(escapeCell)
        .join(',');
    });
    const csvContent = '\uFEFF' + [header.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soukfrais-orders-${dateRange}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const activeDayBucket =
    analytics.dailyBuckets.find((b) => b.dateKey === hoveredDayKey) ||
    analytics.dailyBuckets[analytics.dailyBuckets.length - 1];

  const categoryRows = analytics.categoryRows;

  const totalCategoryRevenue = Math.max(
    1,
    categoryRows.reduce((sum, c) => sum + c.revenue, 0)
  );

  return (
    <div className="mt-6 space-y-6">
      {/* Analytics Filter & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3.5">
        <p className="text-xs sm:text-sm text-[#5C635A]">{t.analyticsSubtitle}</p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F3F3EF] p-1">
            {(
              [
                { id: 'all', label: t.analyticsRangeAll },
                { id: 'today', label: t.analyticsRangeToday },
                { id: '7d', label: t.analyticsRange7d },
                { id: '30d', label: t.analyticsRange30d },
              ] as { id: DateRangeKey; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateRange(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dateRange === opt.id
                    ? 'bg-white text-[#141814] shadow-2xs'
                    : 'text-[#5C635A] hover:text-[#141814]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            aria-label={t.analyticsByStatusTitle}
            className="rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-1.5 text-xs font-medium text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
          >
            <option value="all">{t.analyticsStatusAll}</option>
            {STATUS_SEQUENCE.map((st) => (
              <option key={st} value={st}>
                {t.stages[st].title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={filteredOrders.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#1B4D3E]" />
            <span>{t.analyticsExportCsv}</span>
          </button>
        </div>
      </div>

      {syncError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {t.analyticsSyncError}
        </div>
      )}

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F3EF] text-[#5C635A]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-[#141814]">{t.analyticsEmptyTitle}</h3>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-[#5C635A]">
            {t.analyticsEmptyDesc}
          </p>
          {(dateRange !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setDateRange('all');
                setStatusFilter('all');
              }}
              className="mt-2 rounded-lg bg-[#1B4D3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
            >
              {t.analyticsResetFilterBtn}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 4-Column KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
              <span className="text-xs font-medium text-[#5C635A]">{t.analyticsKpiOrders}</span>
              <p className="mt-2 font-mono-num tabular-nums text-2xl sm:text-3xl font-bold text-[#141814]">
                {analytics.totalOrders}
              </p>
              <p className="mt-1.5 text-xs font-mono-num tabular-nums text-[#5C635A]">
                {t.analyticsKpiDeliveredRatio
                  .replace('{delivered}', String(analytics.deliveredOrders))
                  .replace('{active}', String(analytics.activeOrders))}
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
              <span className="text-xs font-medium text-[#5C635A]">{t.analyticsKpiRevenue}</span>
              <p className="mt-2 font-mono-num tabular-nums text-2xl sm:text-3xl font-bold text-[#1B4D3E]">
                {formatMad(analytics.totalRevenue, lang)}
              </p>
              <p className="mt-1.5 text-xs font-mono-num tabular-nums text-[#5C635A]">
                {t.analyticsKpiFreeDeliveryCount.replace(
                  '{free}',
                  String(analytics.freeDeliveryOrders)
                )}
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
              <span className="text-xs font-medium text-[#5C635A]">{t.analyticsKpiAvgOrder}</span>
              <p className="mt-2 font-mono-num tabular-nums text-2xl sm:text-3xl font-bold text-[#141814]">
                {formatMad(analytics.avgOrderMad, lang)}
              </p>
              <p className="mt-1.5 text-xs font-mono-num tabular-nums text-[#5C635A]">
                {analytics.byCity.length} {t.analyticsColCity}
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
              <span className="text-xs font-medium text-[#5C635A]">
                {t.analyticsKpiItemsSold}
              </span>
              <p className="mt-2 font-mono-num tabular-nums text-2xl sm:text-3xl font-bold text-[#141814]">
                {analytics.totalUnits}
              </p>
              <p className="mt-1.5 text-xs font-mono-num tabular-nums text-[#5C635A]">
                {analytics.byProduct.length} {t.analyticsColProduct}
              </p>
            </div>
          </div>

          {/* 14-Day Daily Activity Chart */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#1B4D3E]" />
                <h2 className="text-sm sm:text-base font-bold text-[#141814]">
                  {t.analyticsDailyChartTitle}
                </h2>
              </div>

              {activeDayBucket && (
                <div className="flex items-center gap-2 text-xs text-[#5C635A] font-mono-num tabular-nums">
                  <span className="font-semibold text-[#141814]">
                    {activeDayBucket.shortLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeDayBucket.orderCount} {t.analyticsColOrders}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#1B4D3E]">
                    {formatMad(activeDayBucket.revenueMad, lang)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-14 gap-1.5 sm:gap-2.5 items-end h-36">
              {analytics.dailyBuckets.map((bucket) => {
                const heightPct =
                  bucket.orderCount > 0
                    ? Math.max(12, Math.round((bucket.orderCount / analytics.maxDailyOrders) * 100))
                    : 4;
                const isSelected = activeDayBucket?.dateKey === bucket.dateKey;

                return (
                  <button
                    key={bucket.dateKey}
                    type="button"
                    onMouseEnter={() => setHoveredDayKey(bucket.dateKey)}
                    onFocus={() => setHoveredDayKey(bucket.dateKey)}
                    onClick={() => setHoveredDayKey(bucket.dateKey)}
                    className="group flex h-full flex-col justify-end items-center gap-1.5 cursor-pointer focus:outline-none"
                    title={`${bucket.shortLabel}: ${bucket.orderCount} · ${formatMad(bucket.revenueMad, lang)}`}
                  >
                    <span className="font-mono-num tabular-nums text-[10px] font-semibold text-[#5C635A] group-hover:text-[#141814]">
                      {bucket.orderCount > 0 ? bucket.orderCount : ''}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-md transition-colors ${
                        bucket.orderCount === 0
                          ? 'bg-stone-200/70'
                          : isSelected
                            ? 'bg-[#1B4D3E]'
                            : 'bg-[#1B4D3E]/70 group-hover:bg-[#1B4D3E]'
                      }`}
                    />
                    <span className="font-mono-num tabular-nums text-[10px] text-[#5C635A] truncate max-w-full">
                      {bucket.shortLabel.slice(0, 5)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Breakdown Row: Orders by City & Orders by Delivery Driver */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Orders by City */}
            <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
                <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#141814]">
                  <MapPin className="h-4 w-4 text-[#1B4D3E]" />
                  <span>{t.analyticsByCityTitle}</span>
                </h2>
                <span className="font-mono-num tabular-nums text-xs text-[#5C635A]">
                  {analytics.byCity.length}
                </span>
              </div>

              <div className="mt-4 divide-y divide-stone-100">
                {analytics.byCity.map((city) => {
                  const sharePct = Math.round((city.orderCount / analytics.totalOrders) * 100);
                  return (
                    <div key={city.cityKey} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className="font-semibold text-[#141814] truncate">{city.label}</span>
                        <div className="flex items-center gap-3 shrink-0 font-mono-num tabular-nums">
                          <span className="text-[#5C635A]">
                            {city.orderCount} ({sharePct}%)
                          </span>
                          <span className="font-bold text-[#1B4D3E]">
                            {formatMad(city.revenueMad, lang)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F3EF]">
                        <div
                          style={{ width: `${Math.max(4, sharePct)}%` }}
                          className="h-full rounded-full bg-[#1B4D3E]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Orders by Delivery Driver / Livreur */}
            <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
                <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#141814]">
                  <Truck className="h-4 w-4 text-[#1B4D3E]" />
                  <span>{t.analyticsByCourierTitle}</span>
                </h2>
                <span className="font-mono-num tabular-nums text-xs text-[#5C635A]">
                  {analytics.byCourier.length}
                </span>
              </div>

              <div className="mt-4 divide-y divide-stone-100">
                {analytics.byCourier.map((courier) => {
                  const sharePct = Math.round((courier.orderCount / analytics.totalOrders) * 100);
                  return (
                    <div key={courier.key} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#141814] truncate">
                            {courier.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5C635A]">
                            {courier.phone && (
                              <span dir="ltr" className="font-mono-num">
                                {courier.phone}
                              </span>
                            )}
                            {courier.phone && <span aria-hidden="true">·</span>}
                            <span className="font-mono-num tabular-nums">
                              {courier.deliveredCount} {t.analyticsDeliveredLabel}
                            </span>
                          </p>
                        </div>

                        <div className="text-end shrink-0 font-mono-num tabular-nums text-xs sm:text-sm">
                          <span className="font-bold text-[#141814]">
                            {courier.orderCount} ({sharePct}%)
                          </span>
                          <span className="block text-xs font-semibold text-[#1B4D3E]">
                            {formatMad(courier.revenueMad, lang)}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F3EF]">
                        <div
                          style={{ width: `${Math.max(4, sharePct)}%` }}
                          className="h-full rounded-full bg-[#D97706]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Orders by Product Table */}
          <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 sm:px-6 py-4">
              <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#141814]">
                <ShoppingBag className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.analyticsByProductTitle}</span>
              </h2>
              <span className="font-mono-num tabular-nums text-xs text-[#5C635A]">
                {analytics.byProduct.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FAFAF8] text-[#5C635A] text-xs font-semibold">
                    <th className="py-3 px-4 sm:px-6 text-start">{t.analyticsColProduct}</th>
                    <th className="py-3 px-3 text-start hidden sm:table-cell">
                      {t.adminCategoryLabel}
                    </th>
                    <th className="py-3 px-3 text-end">{t.analyticsColOrders}</th>
                    <th className="py-3 px-3 text-end">{t.analyticsColUnits}</th>
                    <th className="py-3 px-3 text-end hidden md:table-cell">
                      {t.analyticsColShare}
                    </th>
                    <th className="py-3 px-4 sm:px-6 text-end">{t.analyticsColRevenue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {analytics.byProduct.map((prod) => {
                    const orderSharePct = Math.round(
                      (prod.orderCount / analytics.totalOrders) * 100
                    );
                    return (
                      <tr
                        key={prod.productId}
                        className="hover:bg-[#FAFAF8] transition-colors"
                      >
                        <td className="py-3 px-4 sm:px-6 font-medium text-[#141814] max-w-[220px] truncate">
                          {prod.name}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#5C635A] hidden sm:table-cell whitespace-nowrap">
                          {prod.categoryLabel}
                        </td>
                        <td className="py-3 px-3 text-end font-mono-num tabular-nums font-semibold text-[#141814]">
                          {prod.orderCount}
                        </td>
                        <td className="py-3 px-3 text-end font-mono-num tabular-nums text-[#5C635A]">
                          {prod.unitsSold}
                        </td>
                        <td className="py-3 px-3 text-end font-mono-num tabular-nums text-[#5C635A] hidden md:table-cell">
                          {orderSharePct}%
                        </td>
                        <td className="py-3 px-4 sm:px-6 text-end font-mono-num tabular-nums font-bold text-[#1B4D3E] whitespace-nowrap">
                          {formatMad(prod.revenueMad, lang)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operational Breakdown: Category, Status, Payment & Delivery Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {/* By Category */}
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#141814] border-b border-stone-100 pb-3">
                <Package className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.analyticsByCategoryTitle}</span>
              </h3>
              <div className="mt-3.5 space-y-3">
                {categoryRows.map((cat) => {
                  const pct = Math.round((cat.revenue / totalCategoryRevenue) * 100);
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#141814]">{cat.label}</span>
                        <span className="font-mono-num tabular-nums font-semibold text-[#1B4D3E]">
                          {formatMad(cat.revenue, lang)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F3F3EF] overflow-hidden">
                        <div
                          style={{ width: `${Math.max(4, pct)}%` }}
                          className="h-full rounded-full bg-[#1B4D3E]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* By Order Status */}
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h3 className="text-sm font-bold text-[#141814] border-b border-stone-100 pb-3">
                {t.analyticsByStatusTitle}
              </h3>
              <ul className="mt-3 divide-y divide-stone-100 text-xs">
                {STATUS_SEQUENCE.map((st) => {
                  const count = analytics.statusCounts[st];
                  const pct = Math.round((count / analytics.totalOrders) * 100);
                  return (
                    <li key={st} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-[#141814]">{t.stages[st].title}</span>
                      <span className="font-mono-num tabular-nums text-[#5C635A]">
                        <strong className="text-[#141814]">{count}</strong> · {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* By Payment Method */}
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h3 className="text-sm font-bold text-[#141814] border-b border-stone-100 pb-3">
                {t.analyticsByPaymentTitle}
              </h3>
              <ul className="mt-3 divide-y divide-stone-100 text-xs">
                {(['cod_cash', 'cod_card'] as const).map((method) => {
                  const stat = analytics.paymentStats[method];
                  const pct = Math.round((stat.count / analytics.totalOrders) * 100);
                  return (
                    <li key={method} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="font-medium text-[#141814]">
                        {getPaymentMethodLabel(method, lang)}
                      </span>
                      <span className="font-mono-num tabular-nums text-end shrink-0">
                        <strong className="text-[#141814]">{stat.count}</strong>{' '}
                        <span className="text-[#5C635A]">({pct}%)</span>
                        <span className="block text-[11px] font-semibold text-[#1B4D3E]">
                          {formatMad(stat.revenue, lang)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* By Delivery Slot */}
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h3 className="text-sm font-bold text-[#141814] border-b border-stone-100 pb-3">
                {t.analyticsBySlotTitle}
              </h3>
              <ul className="mt-3 divide-y divide-stone-100 text-xs">
                {(['express', 'evening', 'tomorrow_morning'] as DeliverySlotId[]).map((slot) => {
                  const count = analytics.slotStats[slot];
                  const pct = Math.round((count / analytics.totalOrders) * 100);
                  return (
                    <li key={slot} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="font-medium text-[#141814]">
                        {getDeliverySlotLabel(slot, lang)}
                      </span>
                      <span className="font-mono-num tabular-nums text-[#5C635A] shrink-0">
                        <strong className="text-[#141814]">{count}</strong> · {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
