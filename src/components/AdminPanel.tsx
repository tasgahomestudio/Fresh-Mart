import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  CloudUpload,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import {
  CityConfig,
  Language,
  LivreurConfig,
  Order,
  Product,
  ProductVariant,
  StoreSettings,
} from '../types';
import {
  findLivreursForCity,
  formatMad,
  getDeliverySlotLabel,
  getLocalizedCityName,
  getPaymentMethodLabel,
  Translations,
} from '../data/translations';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import { AdminAnalytics } from './AdminAnalytics';
import { ProductVisual } from './ProductVisual';

interface AdminPanelProps {
  lang: Language;
  t: Translations;
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  products: Product[];
  hasCloudProducts: boolean;
  cloudOrders: Order[];
  storeSettings: StoreSettings;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveStoreSettings: (next: StoreSettings) => Promise<void>;
  onPublishDefaultCatalog: () => Promise<void>;
  onAdvanceOrderStatus: (orderId: string) => Promise<void>;
  onBackToShop: () => void;
}

type AdminTab = 'products' | 'orders' | 'analytics' | 'delivery' | 'store';

function createEmptyProduct(): Product {
  return {
    id: `prod-${Date.now()}`,
    category: 'vegetables',
    nameFr: '',
    nameAr: '',
    originFr: '',
    originAr: '',
    descriptionFr: '',
    descriptionAr: '',
    basePriceMad: 15,
    unitSuffixFr: 'kg',
    unitSuffixAr: 'كغ',
    variants: [
      { id: '500g', labelFr: '500 g', labelAr: '500 غ', multiplier: 0.5 },
      { id: '1kg', labelFr: '1 kg', labelAr: '1 كغ', multiplier: 1 },
      { id: '2kg', labelFr: '2 kg', labelAr: '2 كغ', multiplier: 2 },
    ],
    imageSrc: '',
    availabilityFr: 'En stock',
    availabilityAr: 'متوفر',
    hidden: false,
  };
}

export function AdminPanel({
  lang,
  t,
  user,
  isAdmin,
  authReady,
  products,
  hasCloudProducts,
  cloudOrders,
  storeSettings,
  onSignInGoogle,
  onSignOut,
  onSaveProduct,
  onDeleteProduct,
  onSaveStoreSettings,
  onPublishDefaultCatalog,
  onAdvanceOrderStatus,
  onBackToShop,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [newCityFr, setNewCityFr] = useState('');
  const [newCityAr, setNewCityAr] = useState('');
  const [cityError, setCityError] = useState<string | null>(null);
  const [newLivreurName, setNewLivreurName] = useState('');
  const [newLivreurWhatsApp, setNewLivreurWhatsApp] = useState('');
  const [newLivreurCityId, setNewLivreurCityId] = useState(
    () => storeSettings.cities[0]?.id || 'Casablanca'
  );
  const [editingLivreurId, setEditingLivreurId] = useState<string | null>(null);
  const [editingLivreurDraft, setEditingLivreurDraft] = useState<LivreurConfig | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSettingsDraft(storeSettings);
    if (
      storeSettings.cities.length > 0 &&
      !storeSettings.cities.some((c) => c.id === newLivreurCityId)
    ) {
      setNewLivreurCityId(storeSettings.cities[0].id);
    }
  }, [storeSettings, newLivreurCityId]);

  async function handleGoogleLogin() {
    setAuthError(null);
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Auth error');
    }
  }

  if (!authReady) {
    return (
      <section className="mx-auto max-w-[1200px] px-4 sm:px-8 py-16 text-center text-sm text-[#5C635A]">
        …
      </section>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1B4D3E]/10 text-[#1B4D3E]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#141814]">
            {t.adminLoginTitle}
          </h1>
          <p className="text-sm leading-relaxed text-[#5C635A]">{t.adminLoginDesc}</p>

          {user && !isAdmin && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
              <p className="font-semibold">{t.adminUnauthorizedMsg}</p>
              <p dir="ltr" className="font-mono-num">{user.email}</p>
            </div>
          )}

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {authError}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>{t.adminGoogleLoginBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.adminLogoutBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToShop}
              className="py-1.5 text-xs font-medium text-[#5C635A] hover:text-[#141814] cursor-pointer"
            >
              {t.adminBackToShopBtn}
            </button>
          </div>
        </div>
      </section>
    );
  }

  function openNewEditor() {
    setIsNewProduct(true);
    setEditingProduct(createEmptyProduct());
  }

  function openEditEditor(product: Product) {
    setIsNewProduct(false);
    setEditingProduct({
      ...product,
      variants: product.variants.map((v) => ({ ...v })),
    });
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setEditingProduct({ ...editingProduct, imageSrc: compressed });
    } catch {
      // Ignore invalid image files
    } finally {
      e.target.value = '';
    }
  }

  async function handleSaveProductSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setIsSavingProduct(true);
    try {
      const cleanNameFr =
        editingProduct.nameFr.trim() || editingProduct.nameAr.trim() || 'Produit';
      const cleanNameAr = editingProduct.nameAr.trim() || cleanNameFr;
      const sanitizedVariants: ProductVariant[] =
        editingProduct.variants.length > 0
          ? editingProduct.variants.map((v, idx) => ({
              id: v.id || `opt-${idx + 1}`,
              labelFr: v.labelFr.trim() || '1 kg',
              labelAr: v.labelAr.trim() || '1 كغ',
              multiplier: Number(v.multiplier) > 0 ? Number(v.multiplier) : 1,
            }))
          : [{ id: '1kg', labelFr: '1 kg', labelAr: '1 كغ', multiplier: 1 }];

      const finalized: Product = {
        ...editingProduct,
        nameFr: cleanNameFr,
        nameAr: cleanNameAr,
        basePriceMad: Math.max(0, Number(editingProduct.basePriceMad) || 0),
        variants: sanitizedVariants,
        imageSrc: editingProduct.imageSrc?.trim() || undefined,
      };

      await onSaveProduct(finalized);
      setEditingProduct(null);
    } finally {
      setIsSavingProduct(false);
    }
  }

  async function handleToggleVisibility(product: Product) {
    await onSaveProduct({ ...product, hidden: !product.hidden });
  }

  async function handleSaveSettingsSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSaveStoreSettings({
      brandNameFr: settingsDraft.brandNameFr.trim() || 'Souk Frais',
      brandNameAr: settingsDraft.brandNameAr.trim() || 'سوق طازج',
      merchantWhatsApp: settingsDraft.merchantWhatsApp.trim() || '+212 600 123 456',
      deliveryFeeMad: Math.max(0, Number(settingsDraft.deliveryFeeMad) || 0),
      freeDeliveryThresholdMad: Math.max(
        0,
        Number(settingsDraft.freeDeliveryThresholdMad) || 0
      ),
      cities: storeSettings.cities,
      livreurs: storeSettings.livreurs,
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 1800);
  }

  async function handleAddCitySubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanFr = newCityFr.trim();
    const cleanAr = newCityAr.trim() || cleanFr;
    if (!cleanFr && !cleanAr) return;
    setCityError(null);
    const baseName = cleanFr || cleanAr;
    const baseSlug =
      baseName
        .replace(/[^a-zA-Z0-9\u0600-\u06FF\s-]/g, '')
        .trim() || `city-${Date.now()}`;
    const exists = storeSettings.cities.some(
      (c) => c.id.toLowerCase() === baseSlug.toLowerCase()
    );
    const nextCity: CityConfig = {
      id: exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug,
      nameFr: cleanFr || cleanAr,
      nameAr: cleanAr,
    };
    await onSaveStoreSettings({
      ...storeSettings,
      cities: [...storeSettings.cities, nextCity],
    });
    setNewCityFr('');
    setNewCityAr('');
    setNewLivreurCityId(nextCity.id);
  }

  async function handleDeleteCity(cityId: string) {
    if (storeSettings.cities.length <= 1) {
      setCityError(t.adminCityMinOneError);
      return;
    }
    setCityError(null);
    const nextCities = storeSettings.cities.filter((c) => c.id !== cityId);
    const nextLivreurs = storeSettings.livreurs.filter((l) => l.cityId !== cityId);
    await onSaveStoreSettings({
      ...storeSettings,
      cities: nextCities,
      livreurs: nextLivreurs,
    });
  }

  async function handleAddLivreurSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = newLivreurName.trim();
    const cleanWa = newLivreurWhatsApp.trim();
    const targetCity = newLivreurCityId || storeSettings.cities[0]?.id;
    if (!cleanName || cleanWa.length < 6 || !targetCity) return;

    const nextLivreur: LivreurConfig = {
      id: `liv-${Date.now()}`,
      name: cleanName,
      whatsapp: cleanWa,
      cityId: targetCity,
    };
    await onSaveStoreSettings({
      ...storeSettings,
      livreurs: [...storeSettings.livreurs, nextLivreur],
    });
    setNewLivreurName('');
    setNewLivreurWhatsApp('');
  }

  async function handleDeleteLivreur(livreurId: string) {
    const nextLivreurs = storeSettings.livreurs.filter((l) => l.id !== livreurId);
    if (editingLivreurId === livreurId) {
      setEditingLivreurId(null);
      setEditingLivreurDraft(null);
    }
    await onSaveStoreSettings({
      ...storeSettings,
      livreurs: nextLivreurs,
    });
  }

  async function handleSaveLivreurEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLivreurDraft) return;
    if (!editingLivreurDraft.name.trim() || editingLivreurDraft.whatsapp.trim().length < 6) {
      return;
    }
    const nextLivreurs = storeSettings.livreurs.map((l) =>
      l.id === editingLivreurDraft.id
        ? {
            ...editingLivreurDraft,
            name: editingLivreurDraft.name.trim(),
            whatsapp: editingLivreurDraft.whatsapp.trim(),
          }
        : l
    );
    await onSaveStoreSettings({
      ...storeSettings,
      livreurs: nextLivreurs,
    });
    setEditingLivreurId(null);
    setEditingLivreurDraft(null);
  }

  async function handleResetClick() {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    await onPublishDefaultCatalog();
    setConfirmReset(false);
    setEditingProduct(null);
  }

  return (
    <section className="mx-auto max-w-[1200px] px-4 sm:px-8 py-6 sm:py-8">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#141814]">
            {t.adminTitle}
          </h1>
          <p dir="ltr" className="mt-0.5 text-xs font-mono-num text-[#5C635A]">
            {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasCloudProducts && (
            <button
              type="button"
              onClick={() => void onPublishDefaultCatalog()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{t.adminPublishCatalogBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleResetClick()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              confirmReset
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-stone-300 bg-white text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{confirmReset ? t.adminResetConfirmBtn : t.adminResetCatalogBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#5C635A] hover:text-[#141814] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.adminLogoutBtn}</span>
          </button>

          <button
            type="button"
            onClick={onBackToShop}
            className="rounded-lg bg-[#141814] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B4D3E] transition-colors cursor-pointer"
          >
            {t.adminBackToShopBtn}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#F3F3EF] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'products'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabProducts} ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabOrders} ({cloudOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabAnalytics}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('delivery')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'delivery'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabDelivery} ({storeSettings.cities.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'store'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabStore}
          </button>
        </div>

        {activeTab === 'products' && (
          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{t.adminAddProductBtn}</span>
          </button>
        )}
      </div>

      {/* Tab 1: Products */}
      {activeTab === 'products' && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => (
            <div
              key={product.id}
              className={`flex flex-col overflow-hidden rounded-xl border bg-white ${
                product.hidden ? 'border-stone-200 opacity-65' : 'border-stone-200/90'
              }`}
            >
              <ProductVisual product={product} lang={lang} />

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C635A]">
                    <span>
                      {product.category === 'vegetables'
                        ? t.catVegetables
                        : product.category === 'fruits'
                          ? t.catFruits
                          : t.catMeat}
                    </span>
                    {product.hidden && (
                      <span className="font-semibold text-amber-700">{t.adminHiddenBadge}</span>
                    )}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#141814] truncate">
                    {lang === 'ar' ? product.nameAr : product.nameFr}
                  </h3>
                  <p className="text-xs text-[#5C635A] truncate">
                    {lang === 'ar' ? product.nameFr : product.nameAr}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <span className="font-mono-num text-sm font-bold text-[#1B4D3E]">
                    {formatMad(product.basePriceMad, lang)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(product)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814] cursor-pointer"
                      aria-label={t.adminVisibleLabel}
                    >
                      {product.hidden ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditEditor(product)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-[#FAFAF8] px-2.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{t.merchantEditBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onDeleteProduct(product.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-red-700 hover:border-red-200 cursor-pointer"
                      aria-label={t.deleteSavedOrderBtn}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Cloud Orders */}
      {activeTab === 'orders' && (
        <div className="mt-6 space-y-4">
          {cloudOrders.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-[#5C635A]">
              {t.adminOrdersEmpty}
            </div>
          ) : (
            cloudOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-stone-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#5C635A]">
                      <span className="font-mono-num font-bold text-[#141814]">
                        {order.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.stages[order.status].title}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getDeliverySlotLabel(order.deliverySlot, lang)}</span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-[#141814]">
                      {order.customerName} ·{' '}
                      <span dir="ltr" className="font-mono-num text-sm font-medium">
                        {order.customerPhone}
                      </span>
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5C635A] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {order.city} — {order.neighborhood}, {order.address}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-end">
                      <span className="font-mono-num block text-base font-bold text-[#1B4D3E]">
                        {formatMad(order.totalMad, lang)}
                      </span>
                      <span className="text-xs text-[#5C635A]">
                        {getPaymentMethodLabel(order.paymentMethod, lang)}
                      </span>
                    </div>

                    {order.status !== 'delivered' && (
                      <button
                        type="button"
                        onClick={() => void onAdvanceOrderStatus(order.id)}
                        className="rounded-lg bg-[#1B4D3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.adminAdvanceStageBtn}
                      </button>
                    )}
                  </div>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5C635A]">
                  {order.items.map((item, idx) => (
                    <li
                      key={`${order.id}-${item.productId}-${idx}`}
                      className="flex justify-between gap-2 rounded-lg bg-[#FAFAF8] px-3 py-2"
                    >
                      <span className="truncate text-[#141814]">
                        {item.quantity}× {lang === 'ar' ? item.nameAr : item.nameFr} (
                        {lang === 'ar' ? item.variantLabelAr : item.variantLabelFr})
                      </span>
                      <span className="font-mono-num shrink-0 font-semibold text-[#141814]">
                        {formatMad(item.lineTotalMad, lang)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Data Analytics */}
      {activeTab === 'analytics' && (
        <AdminAnalytics
          lang={lang}
          t={t}
          orders={cloudOrders}
          products={products}
          cities={storeSettings.cities}
        />
      )}

      {/* Tab 3: Cities & Livreurs Management */}
      {activeTab === 'delivery' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cities Manager */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#141814]">
                <MapPin className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.adminCitiesTitle}</span>
              </h2>
              <p className="mt-1 text-xs text-[#5C635A]">{t.adminCitiesDesc}</p>
            </div>

            {cityError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {cityError}
              </div>
            )}

            <form onSubmit={(e) => void handleAddCitySubmit(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newCityFr}
                  onChange={(e) => setNewCityFr(e.target.value)}
                  placeholder={t.adminCityNameFrLabel}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={newCityAr}
                  onChange={(e) => setNewCityAr(e.target.value)}
                  placeholder={t.adminCityNameArLabel}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.adminAddCityBtn}</span>
              </button>
            </form>

            <ul className="divide-y divide-stone-100 border-t border-stone-100 pt-2">
              {storeSettings.cities.map((city) => {
                const count = findLivreursForCity(storeSettings.livreurs, city.id).length;
                return (
                  <li
                    key={city.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#141814] truncate">
                          {lang === 'ar' ? city.nameAr : city.nameFr}
                        </span>
                        <span className="text-xs text-[#5C635A] truncate">
                          ({lang === 'ar' ? city.nameFr : city.nameAr})
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5C635A]">
                        {t.adminLivreurCountLabel.replace('{count}', String(count))}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={storeSettings.cities.length <= 1}
                      onClick={() => void handleDeleteCity(city.id)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-red-700 hover:border-red-200 disabled:opacity-35 cursor-pointer"
                      aria-label={t.deleteSavedOrderBtn}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Livreurs Manager */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#141814]">
                <Truck className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.adminLivreursTitle}</span>
              </h2>
              <p className="mt-1 text-xs text-[#5C635A]">{t.adminLivreursDesc}</p>
            </div>

            <form onSubmit={(e) => void handleAddLivreurSubmit(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newLivreurName}
                  onChange={(e) => setNewLivreurName(e.target.value)}
                  placeholder={t.adminLivreurNameLabel}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={newLivreurWhatsApp}
                  onChange={(e) => setNewLivreurWhatsApp(e.target.value)}
                  placeholder="+212 6XX XX XX XX"
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={newLivreurCityId}
                  onChange={(e) => setNewLivreurCityId(e.target.value)}
                  aria-label={t.adminLivreurCityLabel}
                  className="flex-1 rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                >
                  {storeSettings.cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {lang === 'ar' ? city.nameAr : city.nameFr}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B4D3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.adminAddLivreurBtn}</span>
                </button>
              </div>
            </form>

            {storeSettings.livreurs.length === 0 ? (
              <div className="rounded-lg border border-stone-200 bg-[#FAFAF8] p-4 text-xs text-[#5C635A]">
                {t.adminNoLivreursMsg}
              </div>
            ) : (
              <ul className="divide-y divide-stone-100 border-t border-stone-100 pt-2">
                {storeSettings.livreurs.map((livreur) => {
                  const isEditing =
                    editingLivreurId === livreur.id && editingLivreurDraft !== null;
                  const cityLabel = getLocalizedCityName(
                    storeSettings.cities,
                    livreur.cityId,
                    lang
                  );

                  if (isEditing && editingLivreurDraft) {
                    return (
                      <li key={livreur.id} className="py-3">
                        <form
                          onSubmit={(e) => void handleSaveLivreurEdit(e)}
                          className="space-y-2 rounded-lg border border-[#1B4D3E]/30 bg-[#FAFAF8] p-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              required
                              value={editingLivreurDraft.name}
                              onChange={(e) =>
                                setEditingLivreurDraft({
                                  ...editingLivreurDraft,
                                  name: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-[#141814]"
                            />
                            <input
                              type="tel"
                              required
                              dir="ltr"
                              value={editingLivreurDraft.whatsapp}
                              onChange={(e) =>
                                setEditingLivreurDraft({
                                  ...editingLivreurDraft,
                                  whatsapp: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono-num text-[#141814]"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={editingLivreurDraft.cityId}
                              onChange={(e) =>
                                setEditingLivreurDraft({
                                  ...editingLivreurDraft,
                                  cityId: e.target.value,
                                })
                              }
                              className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-[#141814]"
                            >
                              {storeSettings.cities.map((city) => (
                                <option key={city.id} value={city.id}>
                                  {lang === 'ar' ? city.nameAr : city.nameFr}
                                </option>
                              ))}
                            </select>

                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1B4D3E] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{t.merchantSaveBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLivreurId(null);
                                setEditingLivreurDraft(null);
                              }}
                              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-[#5C635A] cursor-pointer"
                            >
                              {t.adminCancelBtn}
                            </button>
                          </div>
                        </form>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={livreur.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#141814] truncate">
                            {livreur.name}
                          </span>
                          <span className="rounded bg-[#1B4D3E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1B4D3E]">
                            {cityLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5C635A]">
                          <Phone className="h-3 w-3 shrink-0" />
                          <span dir="ltr" className="font-mono-num">
                            {livreur.whatsapp}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLivreurId(livreur.id);
                            setEditingLivreurDraft({ ...livreur });
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814] cursor-pointer"
                          aria-label={t.merchantEditBtn}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLivreur(livreur.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-red-700 hover:border-red-200 cursor-pointer"
                          aria-label={t.deleteSavedOrderBtn}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Store Settings */}
      {activeTab === 'store' && (
        <form
          onSubmit={(e) => void handleSaveSettingsSubmit(e)}
          className="mt-6 max-w-2xl rounded-xl border border-stone-200 bg-white p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                {t.adminStoreNameFrLabel}
              </label>
              <input
                type="text"
                required
                value={settingsDraft.brandNameFr}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, brandNameFr: e.target.value })
                }
                className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                {t.adminStoreNameArLabel}
              </label>
              <input
                type="text"
                required
                dir="rtl"
                value={settingsDraft.brandNameAr}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, brandNameAr: e.target.value })
                }
                className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141814] mb-1.5">
              {t.settingsWhatsAppLabel}
            </label>
            <input
              type="tel"
              dir="ltr"
              required
              value={settingsDraft.merchantWhatsApp}
              onChange={(e) =>
                setSettingsDraft({ ...settingsDraft, merchantWhatsApp: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                {t.adminDeliveryFeeLabel}
              </label>
              <input
                type="number"
                min={0}
                step="1"
                required
                dir="ltr"
                value={settingsDraft.deliveryFeeMad}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    deliveryFeeMad: Number(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                {t.adminFreeThresholdLabel}
              </label>
              <input
                type="number"
                min={0}
                step="10"
                required
                dir="ltr"
                value={settingsDraft.freeDeliveryThresholdMad}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    freeDeliveryThresholdMad: Number(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143B2F] transition-colors cursor-pointer"
            >
              {settingsSaved && <Check className="h-4 w-4" />}
              <span>{settingsSaved ? t.adminStoreSavedMsg : t.settingsSaveBtn}</span>
            </button>
          </div>
        </form>
      )}

      {/* Product Editor Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#FAFAF8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
              <h2 className="text-lg font-bold text-[#141814]">
                {isNewProduct ? t.adminNewProductTitle : t.adminEditProductTitle}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-1.5 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="admin-product-form"
              onSubmit={(e) => void handleSaveProductSubmit(e)}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {/* Image Preview + Upload + URL */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-full sm:w-44 overflow-hidden rounded-lg border border-stone-200 shrink-0">
                    <ProductVisual product={editingProduct} lang={lang} />
                  </div>

                  <div className="flex-1 w-full space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleFileChange(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{t.adminUploadPhotoBtn}</span>
                      </button>

                      {editingProduct.imageSrc && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct({ ...editingProduct, imageSrc: '' })
                          }
                          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#5C635A] hover:text-red-700 cursor-pointer"
                        >
                          {t.adminClearImageBtn}
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#141814] mb-1">
                        {t.adminImageUrlLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={editingProduct.imageSrc || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, imageSrc: e.target.value })
                        }
                        placeholder="https://... or /src/assets/images/..."
                        className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Titles FR & AR */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.adminNameFrLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.nameFr}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, nameFr: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.adminNameArLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      dir="rtl"
                      value={editingProduct.nameAr}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, nameAr: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.adminCategoryLabel}
                    </label>
                    <select
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          category: e.target.value as Product['category'],
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      <option value="vegetables">{t.catVegetables}</option>
                      <option value="fruits">{t.catFruits}</option>
                      <option value="meat">{t.catMeat}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                      {t.adminBasePriceLabel} *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      required
                      dir="ltr"
                      value={editingProduct.basePriceMad}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          basePriceMad: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141814] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={!editingProduct.hidden}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, hidden: !e.target.checked })
                    }
                    className="h-4 w-4 accent-[#1B4D3E]"
                  />
                  <span>{t.adminVisibleLabel}</span>
                </label>
              </div>

              {/* Variants Editor */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#141814]">
                    {t.adminVariantsTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        variants: [
                          ...editingProduct.variants,
                          {
                            id: `v-${Date.now()}`,
                            labelFr: '1 kg',
                            labelAr: '1 كغ',
                            multiplier: 1,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.adminAddVariantBtn}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editingProduct.variants.map((variant, idx) => (
                    <div
                      key={variant.id}
                      className="grid grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        placeholder={t.adminVariantFrLabel}
                        value={variant.labelFr}
                        onChange={(e) => {
                          const next = [...editingProduct.variants];
                          next[idx] = { ...variant, labelFr: e.target.value };
                          setEditingProduct({ ...editingProduct, variants: next });
                        }}
                        className="col-span-4 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#141814]"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        placeholder={t.adminVariantArLabel}
                        value={variant.labelAr}
                        onChange={(e) => {
                          const next = [...editingProduct.variants];
                          next[idx] = { ...variant, labelAr: e.target.value };
                          setEditingProduct({ ...editingProduct, variants: next });
                        }}
                        className="col-span-4 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#141814]"
                      />
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        dir="ltr"
                        title={t.adminVariantMultLabel}
                        value={variant.multiplier}
                        onChange={(e) => {
                          const next = [...editingProduct.variants];
                          next[idx] = { ...variant, multiplier: Number(e.target.value) };
                          setEditingProduct({ ...editingProduct, variants: next });
                        }}
                        className="col-span-3 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs font-mono-num text-[#141814]"
                      />
                      <button
                        type="button"
                        disabled={editingProduct.variants.length <= 1}
                        onClick={() => {
                          const next = editingProduct.variants.filter((_, i) => i !== idx);
                          setEditingProduct({ ...editingProduct, variants: next });
                        }}
                        className="col-span-1 inline-flex h-8 items-center justify-center text-[#5C635A] hover:text-red-700 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="flex items-center justify-end gap-2.5 border-t border-stone-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
              >
                {t.adminCancelBtn}
              </button>
              <button
                type="submit"
                form="admin-product-form"
                disabled={isSavingProduct}
                className="rounded-lg bg-[#1B4D3E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-60 cursor-pointer"
              >
                {isSavingProduct ? t.adminSavingText : t.adminSaveProductBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
