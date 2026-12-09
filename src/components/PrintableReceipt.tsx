import { Order, Product } from '../types';
import {
  formatMad,
  getDeliverySlotLabel,
  getPaymentMethodLabel,
} from '../data/translations';
import { ProductThumb } from './ProductVisual';

interface PrintableReceiptProps {
  order: Order | null;
  merchantWhatsApp: string;
  brandName?: string;
  products?: Product[];
}

export function PrintableReceipt({
  order,
  merchantWhatsApp,
  brandName,
  products,
}: PrintableReceiptProps) {
  if (!order) return null;
  const isAr = order.lang === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="hidden print:block mx-auto max-w-2xl bg-white p-8 text-[#141814]"
    >
      <div className="flex items-start justify-between border-b-2 border-[#1B4D3E] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B4D3E]">
            {brandName || (isAr ? 'سوق طازج' : 'Souk Frais')}
          </h1>
          <p className="text-xs text-[#5C635A] mt-1">
            {isAr ? 'وصل طلبية منتجات طازجة' : 'Bon de commande · Produits frais'}
          </p>
        </div>
        <div className="text-end">
          <div className="font-mono-num text-lg font-bold">{order.id}</div>
          <div className="text-xs text-[#5C635A]">
            {new Date(order.createdAt).toLocaleString(isAr ? 'ar-MA' : 'fr-MA', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-stone-200 bg-[#FAFAF8] p-4 text-sm space-y-1">
        <div className="font-semibold">
          {order.customerName} · <span dir="ltr" className="font-mono-num">{order.customerPhone}</span>
        </div>
        <div className="text-[#5C635A]">
          {order.city} — {order.neighborhood}, {order.address}
        </div>
        <div className="text-xs text-[#1B4D3E] font-medium pt-1">
          {getDeliverySlotLabel(order.deliverySlot, order.lang)} ·{' '}
          {getPaymentMethodLabel(order.paymentMethod, order.lang)}
        </div>
        {order.notes && <div className="text-xs text-[#5C635A] pt-1">{order.notes}</div>}
      </div>

      <table className="mt-6 w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-stone-300 text-xs text-[#5C635A]">
            <th className="py-2 text-start font-semibold">
              {isAr ? 'المنتج' : 'Article'}
            </th>
            <th className="py-2 text-center font-semibold">
              {isAr ? 'الكمية' : 'Qté'}
            </th>
            <th className="py-2 text-end font-semibold">
              {isAr ? 'المبلغ' : 'Total'}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200">
          {order.items.map((item, idx) => {
            const matched = products?.find((p) => p.id === item.productId);
            const title = isAr ? item.nameAr : item.nameFr;
            return (
              <tr key={`${item.productId}-${idx}`}>
                <td className="py-2.5">
                  <div className="flex items-center gap-3">
                    <ProductThumb
                      imageSrc={item.imageSrc || matched?.imageSrc}
                      svgKind={item.svgKind || matched?.svgKind}
                      alt={title}
                      className="h-10 w-10 rounded-lg"
                    />
                    <div>
                      <div className="font-medium">{title}</div>
                      <div className="text-xs text-[#5C635A]">
                        {isAr ? item.variantLabelAr : item.variantLabelFr} ·{' '}
                        {formatMad(item.unitPriceMad, order.lang)}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 text-center font-mono-num">{item.quantity}</td>
                <td className="py-2.5 text-end font-mono-num font-semibold">
                  {formatMad(item.lineTotalMad, order.lang)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-6 border-t border-stone-300 pt-4 space-y-1.5 text-sm">
        <div className="flex justify-between text-[#5C635A]">
          <span>{isAr ? 'المجموع الفرعي' : 'Sous-total'}</span>
          <span className="font-mono-num">{formatMad(order.subtotalMad, order.lang)}</span>
        </div>
        <div className="flex justify-between text-[#5C635A]">
          <span>{isAr ? 'رسوم التوصيل' : 'Livraison'}</span>
          <span className="font-mono-num">
            {order.deliveryFeeMad === 0
              ? isAr
                ? 'مجاني'
                : 'Offerte'
              : formatMad(order.deliveryFeeMad, order.lang)}
          </span>
        </div>
        <div className="flex justify-between border-t border-stone-300 pt-2 text-base font-bold">
          <span>{isAr ? 'المجموع الإجمالي' : 'Total à payer'}</span>
          <span className="font-mono-num text-[#1B4D3E]">
            {formatMad(order.totalMad, order.lang)}
          </span>
        </div>
      </div>

      <div className="mt-8 border-t border-stone-200 pt-3 text-center text-xs text-[#5C635A]">
        WhatsApp : <span dir="ltr" className="font-mono-num">{merchantWhatsApp}</span> · {order.id}
      </div>
    </div>
  );
}
