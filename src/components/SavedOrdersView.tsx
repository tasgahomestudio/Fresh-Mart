import { Bookmark, ShoppingBag, Trash2 } from 'lucide-react';
import { Language, Product, SavedCartOrder } from '../types';
import { formatMad, Translations } from '../data/translations';

interface SavedOrdersViewProps {
  lang: Language;
  t: Translations;
  savedOrders: SavedCartOrder[];
  products: Product[];
  onLoadSavedOrder: (saved: SavedCartOrder) => void;
  onDeleteSavedOrder: (id: string) => void;
  onBackToMarket: () => void;
}

export function SavedOrdersView({
  lang,
  t,
  savedOrders,
  products,
  onLoadSavedOrder,
  onDeleteSavedOrder,
  onBackToMarket,
}: SavedOrdersViewProps) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 sm:px-8 py-8 sm:py-10">
      <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#141814]">
          {t.savedOrdersTitle}
        </h1>
        <button
          type="button"
          onClick={onBackToMarket}
          className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors cursor-pointer"
        >
          {t.navCatalog}
        </button>
      </div>

      {savedOrders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-stone-200 bg-white p-10 text-center">
          <Bookmark className="mx-auto h-7 w-7 text-[#5C635A]" />
          <p className="mt-3 text-sm text-[#5C635A]">{t.savedOrdersEmpty}</p>
          <button
            type="button"
            onClick={onBackToMarket}
            className="mt-5 rounded-lg bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
          >
            {t.browseMarketBtn}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedOrders.map((saved) => (
            <div
              key={saved.id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#141814]">
                    {saved.id}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#1B4D3E]">
                    {formatMad(saved.totalMad, lang)}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5 text-xs text-[#5C635A]">
                  {saved.items.map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    const label = prod
                      ? lang === 'ar'
                        ? prod.nameAr
                        : prod.nameFr
                      : item.productId;
                    const variant =
                      lang === 'ar' ? item.variantLabelAr : item.variantLabelFr;

                    return (
                      <li key={item.key} className="flex justify-between gap-2">
                        <span className="truncate text-[#141814]">
                          {item.quantity}× {label} ({variant})
                        </span>
                        <span className="font-mono-num shrink-0">
                          {formatMad(item.unitPriceMad * item.quantity, lang)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onDeleteSavedOrder(saved.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-[#5C635A] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.deleteSavedOrderBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onLoadSavedOrder(saved)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{t.loadSavedOrderBtn}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
