import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  LogIn,
  LogOut,
  MapPin,
  Minus,
  Palette,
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
  CategoryConfig,
  CityConfig,
  DeliverySlotId,
  Language,
  LivreurConfig,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PaymentMethodId,
  Product,
  ProductVariant,
  StoreSettings,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  findLivreursForCity,
  formatMad,
  getDeliverySlotLabel,
  getLocalizedCategoryName,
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
  ordersSyncError?: string | null;
  storeSettings: StoreSettings;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveStoreSettings: (next: StoreSettings) => Promise<void>;
  onPublishDefaultCatalog: () => Promise<void>;
  onAdvanceOrderStatus: (orderId: string) => Promise<void>;
  onUpdateOrder: (order: Order) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onBackToShop: () => void;
}

type AdminTab = 'products' | 'categories' | 'orders' | 'analytics' | 'delivery' | 'store';

const ACCENT_PRESETS = [
  { hex: '#1B4D3E', labelFr: 'Cèdre', labelAr: 'أخضر الأرز' },
  { hex: '#8C3B22', labelFr: 'Atlas', labelAr: 'تراكوتا الأطلس' },
  { hex: '#1E3A8A', labelFr: 'Majorelle', labelAr: 'أزرق ماجوريل' },
  { hex: '#3F4E26', labelFr: 'Olivier', labelAr: 'زيتوني' },
  { hex: '#141814', labelFr: 'Charbon', labelAr: 'فحمي' },
];

function createEmptyProduct(defaultCategoryId = 'vegetables'): Product {
  return {
    id: `prod-${Date.now()}`,
    category: defaultCategoryId,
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
  ordersSyncError,
  storeSettings,
  onSignInGoogle,
  onSignOut,
  onSaveProduct,
  onDeleteProduct,
  onSaveStoreSettings,
  onPublishDefaultCatalog,
  onAdvanceOrderStatus,
  onUpdateOrder,
  onDeleteOrder,
  onBackToShop,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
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
  const [newCatFr, setNewCatFr] = useState('');
  const [newCatAr, setNewCatAr] = useState('');
  const [newCatImageSrc, setNewCatImageSrc] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryDraft, setEditingCategoryDraft] = useState<CategoryConfig | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [addOrderProductId, setAddOrderProductId] = useState('');
  const [addOrderVariantId, setAddOrderVariantId] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const newCatFileRef = useRef<HTMLInputElement | null>(null);
  const editCatFileRef = useRef<HTMLInputElement | null>(null);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSettingsDraft(storeSettings);
    setNewLivreurCityId((prev) =>
      storeSettings.cities.length > 0 && !storeSettings.cities.some((c) => c.id === prev)
        ? storeSettings.cities[0].id
        : prev
    );
  }, [storeSettings]);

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
    setEditingProduct(createEmptyProduct(storeSettings.categories[0]?.id || 'vegetables'));
  }

  function openEditEditor(product: Product) {
    setIsNewProduct(false);
    setEditingProduct({
      ...product,
      variants: product.variants.map((v) => ({ ...v })),
    });
  }

  function formatActionError(err: unknown): string {
    const raw = err instanceof Error ? err.message : String(err);
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // Plain error message
    }
    return raw;
  }

  async function runAdminWrite(task: () => Promise<void>) {
    setAdminActionError(null);
    try {
      await task();
    } catch (err) {
      setAdminActionError(formatActionError(err));
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 600, 0.78, 320000);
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
    setAdminActionError(null);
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
    } catch (err) {
      setAdminActionError(formatActionError(err));
    } finally {
      setIsSavingProduct(false);
    }
  }

  async function handleToggleVisibility(product: Product) {
    await runAdminWrite(() => onSaveProduct({ ...product, hidden: !product.hidden }));
  }

  async function handleSaveSettingsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSavingSettings(true);
    setAdminActionError(null);
    try {
      await onSaveStoreSettings({
        ...storeSettings,
        brandNameFr:
          settingsDraft.brandNameFr.replace(/\.ma(?=\s|$)/gi, '').trim() || 'GoMarket',
        brandNameAr:
          settingsDraft.brandNameAr.replace(/\.ma(?=\s|$)/gi, '').trim() || 'جو ماركت',
        merchantWhatsApp: settingsDraft.merchantWhatsApp.trim() || '+212 600 123 456',
        deliveryFeeMad: Math.max(0, Number(settingsDraft.deliveryFeeMad) || 0),
        freeDeliveryThresholdMad: Math.max(
          0,
          Number(settingsDraft.freeDeliveryThresholdMad) || 0
        ),
        accentColor: settingsDraft.accentColor || '#1B4D3E',
        showAnnouncement: settingsDraft.showAnnouncement ?? true,
        announcementFr: settingsDraft.announcementFr ?? '',
        announcementAr: settingsDraft.announcementAr ?? '',
        showHero: settingsDraft.showHero ?? true,
        heroEyebrowFr: settingsDraft.heroEyebrowFr ?? '',
        heroEyebrowAr: settingsDraft.heroEyebrowAr ?? '',
        heroTitleFr: settingsDraft.heroTitleFr ?? '',
        heroTitleAr: settingsDraft.heroTitleAr ?? '',
        heroSubtitleFr: settingsDraft.heroSubtitleFr ?? '',
        heroSubtitleAr: settingsDraft.heroSubtitleAr ?? '',
        heroCtaFr: settingsDraft.heroCtaFr ?? '',
        heroCtaAr: settingsDraft.heroCtaAr ?? '',
        heroImageSrc: settingsDraft.heroImageSrc?.trim() || '',
        footerTaglineFr: settingsDraft.footerTaglineFr ?? '',
        footerTaglineAr: settingsDraft.footerTaglineAr ?? '',
        footerNoteFr: settingsDraft.footerNoteFr ?? '',
        footerNoteAr: settingsDraft.footerNoteAr ?? '',
        cities: storeSettings.cities,
        livreurs: storeSettings.livreurs,
        categories: storeSettings.categories,
      });
      setSettingsSaved(true);
      window.setTimeout(() => setSettingsSaved(false), 1800);
    } catch (err) {
      setAdminActionError(formatActionError(err));
    } finally {
      setIsSavingSettings(false);
    }
  }

  function handleResetSiteThemeDraft() {
    setSettingsDraft({
      ...settingsDraft,
      brandNameFr: DEFAULT_STORE_SETTINGS.brandNameFr,
      brandNameAr: DEFAULT_STORE_SETTINGS.brandNameAr,
      accentColor: DEFAULT_STORE_SETTINGS.accentColor,
      showAnnouncement: DEFAULT_STORE_SETTINGS.showAnnouncement,
      announcementFr: DEFAULT_STORE_SETTINGS.announcementFr,
      announcementAr: DEFAULT_STORE_SETTINGS.announcementAr,
      showHero: DEFAULT_STORE_SETTINGS.showHero,
      heroEyebrowFr: DEFAULT_STORE_SETTINGS.heroEyebrowFr,
      heroEyebrowAr: DEFAULT_STORE_SETTINGS.heroEyebrowAr,
      heroTitleFr: DEFAULT_STORE_SETTINGS.heroTitleFr,
      heroTitleAr: DEFAULT_STORE_SETTINGS.heroTitleAr,
      heroSubtitleFr: DEFAULT_STORE_SETTINGS.heroSubtitleFr,
      heroSubtitleAr: DEFAULT_STORE_SETTINGS.heroSubtitleAr,
      heroCtaFr: DEFAULT_STORE_SETTINGS.heroCtaFr,
      heroCtaAr: DEFAULT_STORE_SETTINGS.heroCtaAr,
      heroImageSrc: DEFAULT_STORE_SETTINGS.heroImageSrc,
      footerTaglineFr: DEFAULT_STORE_SETTINGS.footerTaglineFr,
      footerTaglineAr: DEFAULT_STORE_SETTINGS.footerTaglineAr,
      footerNoteFr: DEFAULT_STORE_SETTINGS.footerNoteFr,
      footerNoteAr: DEFAULT_STORE_SETTINGS.footerNoteAr,
    });
  }

  async function handleHeroFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 680, 0.72, 180000);
      setSettingsDraft((prev) => ({ ...prev, heroImageSrc: compressed }));
    } catch (err) {
      setAdminActionError(formatActionError(err));
    } finally {
      e.target.value = '';
    }
  }

  async function handleNewCategoryFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 160, 0.7, 50000);
      setNewCatImageSrc(compressed);
    } catch (err) {
      setCategoryError(formatActionError(err));
    } finally {
      e.target.value = '';
    }
  }

  async function handleEditCategoryFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingCategoryDraft) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 160, 0.7, 50000);
      setEditingCategoryDraft({ ...editingCategoryDraft, imageSrc: compressed });
    } catch (err) {
      setCategoryError(formatActionError(err));
    } finally {
      e.target.value = '';
    }
  }

  async function handleAddCategorySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSavingCategory) return;
    const cleanFr = newCatFr.trim();
    const cleanAr = newCatAr.trim() || cleanFr;
    if (!cleanFr && !cleanAr) return;
    setCategoryError(null);
    setAdminActionError(null);
    setIsSavingCategory(true);
    const asciiBase = (cleanFr || cleanAr)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const baseId = asciiBase && asciiBase !== 'all' && asciiBase !== 'favorites'
      ? asciiBase
      : `cat-${Date.now().toString().slice(-5)}`;
    const exists = storeSettings.categories.some((c) => c.id === baseId);
    const nextCategory: CategoryConfig = {
      id: exists ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId,
      nameFr: cleanFr || cleanAr,
      nameAr: cleanAr,
      ...(newCatImageSrc.trim() ? { imageSrc: newCatImageSrc.trim() } : {}),
    };
    try {
      await onSaveStoreSettings({
        ...storeSettings,
        categories: [...storeSettings.categories, nextCategory],
      });
      setNewCatFr('');
      setNewCatAr('');
      setNewCatImageSrc('');
    } catch (err) {
      const msg = formatActionError(err);
      setCategoryError(msg);
      setAdminActionError(msg);
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function handleSaveCategoryEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCategoryDraft || isSavingCategory) return;
    const cleanFr = editingCategoryDraft.nameFr.trim() || editingCategoryDraft.nameAr.trim();
    const cleanAr = editingCategoryDraft.nameAr.trim() || cleanFr;
    if (!cleanFr) return;
    setCategoryError(null);
    setAdminActionError(null);
    setIsSavingCategory(true);
    const nextCategories = storeSettings.categories.map((cat) =>
      cat.id === editingCategoryDraft.id
        ? {
            id: cat.id,
            nameFr: cleanFr,
            nameAr: cleanAr,
            ...(editingCategoryDraft.imageSrc?.trim()
              ? { imageSrc: editingCategoryDraft.imageSrc.trim() }
              : {}),
          }
        : cat
    );
    try {
      await onSaveStoreSettings({
        ...storeSettings,
        categories: nextCategories,
      });
      setEditingCategoryId(null);
      setEditingCategoryDraft(null);
    } catch (err) {
      const msg = formatActionError(err);
      setCategoryError(msg);
      setAdminActionError(msg);
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function handleDeleteCategory(categoryId: string) {
    if (isSavingCategory) return;
    if (storeSettings.categories.length <= 1) {
      setCategoryError(t.adminCatMinOneError);
      return;
    }
    setCategoryError(null);
    setAdminActionError(null);
    setIsSavingCategory(true);
    const nextCategories = storeSettings.categories.filter((c) => c.id !== categoryId);
    try {
      await onSaveStoreSettings({
        ...storeSettings,
        categories: nextCategories,
      });
      if (editingCategoryId === categoryId) {
        setEditingCategoryId(null);
        setEditingCategoryDraft(null);
      }
    } catch (err) {
      const msg = formatActionError(err);
      setCategoryError(msg);
      setAdminActionError(msg);
    } finally {
      setIsSavingCategory(false);
    }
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
    await runAdminWrite(async () => {
      await onSaveStoreSettings({
        ...storeSettings,
        cities: [...storeSettings.cities, nextCity],
      });
      setNewCityFr('');
      setNewCityAr('');
      setNewLivreurCityId(nextCity.id);
    });
  }

  async function handleDeleteCity(cityId: string) {
    if (storeSettings.cities.length <= 1) {
      setCityError(t.adminCityMinOneError);
      return;
    }
    setCityError(null);
    const nextCities = storeSettings.cities.filter((c) => c.id !== cityId);
    const nextLivreurs = storeSettings.livreurs.filter((l) => l.cityId !== cityId);
    await runAdminWrite(() =>
      onSaveStoreSettings({
        ...storeSettings,
        cities: nextCities,
        livreurs: nextLivreurs,
      })
    );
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
    await runAdminWrite(async () => {
      await onSaveStoreSettings({
        ...storeSettings,
        livreurs: [...storeSettings.livreurs, nextLivreur],
      });
      setNewLivreurName('');
      setNewLivreurWhatsApp('');
    });
  }

  async function handleDeleteLivreur(livreurId: string) {
    const nextLivreurs = storeSettings.livreurs.filter((l) => l.id !== livreurId);
    await runAdminWrite(async () => {
      await onSaveStoreSettings({
        ...storeSettings,
        livreurs: nextLivreurs,
      });
      if (editingLivreurId === livreurId) {
        setEditingLivreurId(null);
        setEditingLivreurDraft(null);
      }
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
    await runAdminWrite(async () => {
      await onSaveStoreSettings({
        ...storeSettings,
        livreurs: nextLivreurs,
      });
      setEditingLivreurId(null);
      setEditingLivreurDraft(null);
    });
  }

  async function handleResetClick() {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    await runAdminWrite(async () => {
      await onPublishDefaultCatalog();
      setConfirmReset(false);
      setEditingProduct(null);
    });
  }

  function openOrderEditor(order: Order) {
    setAdminActionError(null);
    const firstProduct = products[0];
    setAddOrderProductId(firstProduct?.id || '');
    setAddOrderVariantId(firstProduct?.variants[0]?.id || '');
    setEditingOrder({
      ...order,
      items: order.items.map((item) => ({ ...item })),
    });
  }

  function recomputeOrderTotals(items: OrderItemSnapshot[], deliveryFeeMad: number) {
    const subtotalMad = Number(
      items.reduce((sum, item) => sum + Number(item.lineTotalMad || 0), 0).toFixed(2)
    );
    const fee = Math.max(0, Number(deliveryFeeMad) || 0);
    return {
      subtotalMad,
      deliveryFeeMad: fee,
      totalMad: Number((subtotalMad + fee).toFixed(2)),
    };
  }

  function handleEditOrderItemQty(idx: number, delta: number) {
    if (!editingOrder) return;
    const nextItems = editingOrder.items.map((item, i) => {
      if (i !== idx) return item;
      const qty = Math.max(1, item.quantity + delta);
      return {
        ...item,
        quantity: qty,
        lineTotalMad: Number((item.unitPriceMad * qty).toFixed(2)),
      };
    });
    const totals = recomputeOrderTotals(nextItems, editingOrder.deliveryFeeMad);
    setEditingOrder({ ...editingOrder, items: nextItems, ...totals });
  }

  function handleRemoveOrderItem(idx: number) {
    if (!editingOrder || editingOrder.items.length <= 1) return;
    const nextItems = editingOrder.items.filter((_, i) => i !== idx);
    const totals = recomputeOrderTotals(nextItems, editingOrder.deliveryFeeMad);
    setEditingOrder({ ...editingOrder, items: nextItems, ...totals });
  }

  function handleAddProductToOrder() {
    if (!editingOrder || !addOrderProductId) return;
    const product = products.find((p) => p.id === addOrderProductId);
    if (!product) return;
    const variant =
      product.variants.find((v) => v.id === addOrderVariantId) ?? product.variants[0];
    if (!variant) return;
    const unitPriceMad = Number((product.basePriceMad * variant.multiplier).toFixed(2));
    const existingIdx = editingOrder.items.findIndex(
      (it) =>
        it.productId === product.id &&
        it.variantLabelFr === variant.labelFr &&
        it.unitPriceMad === unitPriceMad
    );
    let nextItems: OrderItemSnapshot[];
    if (existingIdx >= 0) {
      nextItems = editingOrder.items.map((it, i) =>
        i === existingIdx
          ? {
              ...it,
              quantity: it.quantity + 1,
              lineTotalMad: Number((it.unitPriceMad * (it.quantity + 1)).toFixed(2)),
            }
          : it
      );
    } else {
      nextItems = [
        ...editingOrder.items,
        {
          productId: product.id,
          nameFr: product.nameFr,
          nameAr: product.nameAr,
          variantLabelFr: variant.labelFr,
          variantLabelAr: variant.labelAr,
          unitPriceMad,
          quantity: 1,
          lineTotalMad: unitPriceMad,
          imageSrc: product.imageSrc,
          svgKind: product.svgKind,
        },
      ];
    }
    const totals = recomputeOrderTotals(nextItems, editingOrder.deliveryFeeMad);
    setEditingOrder({ ...editingOrder, items: nextItems, ...totals });
  }

  async function handleSaveOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder || editingOrder.items.length === 0) return;
    setIsSavingOrder(true);
    setAdminActionError(null);
    try {
      const totals = recomputeOrderTotals(editingOrder.items, editingOrder.deliveryFeeMad);
      await onUpdateOrder({
        ...editingOrder,
        customerName: editingOrder.customerName.trim() || 'Client',
        customerPhone: editingOrder.customerPhone.trim(),
        neighborhood: editingOrder.neighborhood.trim() || '-',
        address: editingOrder.address.trim() || '-',
        notes: editingOrder.notes.trim(),
        courierName: editingOrder.courierName.trim(),
        courierPhone: editingOrder.courierPhone.trim(),
        ...totals,
      });
      setEditingOrder(null);
    } catch (err) {
      setAdminActionError(formatActionError(err));
    } finally {
      setIsSavingOrder(false);
    }
  }

  async function handleDeleteOrderClick(orderId: string) {
    if (confirmDeleteOrderId !== orderId) {
      setConfirmDeleteOrderId(orderId);
      window.setTimeout(() => {
        setConfirmDeleteOrderId((prev) => (prev === orderId ? null : prev));
      }, 3500);
      return;
    }
    await runAdminWrite(async () => {
      await onDeleteOrder(orderId);
      setConfirmDeleteOrderId(null);
      if (editingOrder?.id === orderId) {
        setEditingOrder(null);
      }
    });
  }
  function handleExportJson() {
    const payload = {
      format: 'soukfrais-backup-v1',
      exportedAt: new Date().toISOString(),
      storeSettings,
      products,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gomarket-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
              onClick={() => void runAdminWrite(() => onPublishDefaultCatalog())}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{t.adminPublishCatalogBtn}</span>
            </button>
          )}
<button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#1B4D3E]" />
            <span>{lang === 'ar' ? 'تصدير JSON' : 'Exporter JSON'}</span>
          </button>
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

      {adminActionError && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          <span className="font-medium break-all">{adminActionError}</span>
          <button
            type="button"
            onClick={() => setAdminActionError(null)}
            className="rounded p-1 hover:bg-red-100 cursor-pointer shrink-0"
            aria-label={t.adminCancelBtn}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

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
            onClick={() => setActiveTab('categories')}
            className={`rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-white text-[#141814] shadow-xs'
                : 'text-[#5C635A] hover:text-[#141814]'
            }`}
          >
            {t.adminTabCategories} ({storeSettings.categories.length})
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
                      {getLocalizedCategoryName(storeSettings.categories, product.category, lang)}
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
                      onClick={() => void runAdminWrite(() => onDeleteProduct(product.id))}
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

      {/* Tab 2: Categories Manager */}
      {activeTab === 'categories' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Category Card */}
          <form
            onSubmit={(e) => void handleAddCategorySubmit(e)}
            className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 h-fit"
          >
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#141814]">
                <FolderPlus className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.adminAddCategoryBtn}</span>
              </h2>
              <p className="mt-1 text-xs text-[#5C635A]">{t.adminCategoriesDesc}</p>
            </div>

            {categoryError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {categoryError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminCatNameFrLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={newCatFr}
                  onChange={(e) => setNewCatFr(e.target.value)}
                  placeholder="Ex. Épicerie fine, Produits laitiers…"
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminCatNameArLabel}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={newCatAr}
                  onChange={(e) => setNewCatAr(e.target.value)}
                  placeholder="مثال: منتجات الألبان، التوابل…"
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1.5">
                  {t.adminCatImageLabel}
                </label>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full overflow-hidden border border-stone-200 bg-[#F3F3EF] flex items-center justify-center shrink-0">
                    {newCatImageSrc ? (
                      <img
                        src={newCatImageSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-[#5C635A]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={newCatFileRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleNewCategoryFileChange(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => newCatFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#1B4D3E]" />
                        <span>{t.adminUploadPhotoBtn}</span>
                      </button>
                      {newCatImageSrc && (
                        <button
                          type="button"
                          onClick={() => setNewCatImageSrc('')}
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          {t.adminClearImageBtn}
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      value={newCatImageSrc}
                      onChange={(e) => setNewCatImageSrc(e.target.value)}
                      placeholder="https://... or /src/assets/images/..."
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingCategory}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1B4D3E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-55 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isSavingCategory ? '…' : t.adminAddCategoryBtn}</span>
            </button>
          </form>

          {/* Existing Categories List */}
          <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h2 className="text-base font-bold text-[#141814]">{t.adminCategoriesTitle}</h2>
              <span className="font-mono-num text-xs text-[#5C635A]">
                {storeSettings.categories.length}
              </span>
            </div>

            <input
              ref={editCatFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleEditCategoryFileChange(e)}
              className="hidden"
            />

            <ul className="divide-y divide-stone-100">
              {storeSettings.categories.map((cat) => {
                const prodCount = products.filter((p) => p.category === cat.id).length;
                const fallbackProductImg = products.find(
                  (p) => p.category === cat.id && p.imageSrc
                )?.imageSrc;
                const previewImg = cat.imageSrc || fallbackProductImg;
                const isEditing =
                  editingCategoryId === cat.id && editingCategoryDraft !== null;

                if (isEditing && editingCategoryDraft) {
                  return (
                    <li key={cat.id} className="py-3">
                      <form
                        onSubmit={(e) => void handleSaveCategoryEdit(e)}
                        className="rounded-xl border border-[#1B4D3E]/30 bg-[#FAFAF8] p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={editingCategoryDraft.nameFr}
                            onChange={(e) =>
                              setEditingCategoryDraft({
                                ...editingCategoryDraft,
                                nameFr: e.target.value,
                              })
                            }
                            placeholder={t.adminCatNameFrLabel}
                            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#141814]"
                          />
                          <input
                            type="text"
                            dir="rtl"
                            value={editingCategoryDraft.nameAr}
                            onChange={(e) =>
                              setEditingCategoryDraft({
                                ...editingCategoryDraft,
                                nameAr: e.target.value,
                              })
                            }
                            placeholder={t.adminCatNameArLabel}
                            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#141814]"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="h-10 w-10 rounded-full overflow-hidden border border-stone-200 bg-white flex items-center justify-center shrink-0">
                            {editingCategoryDraft.imageSrc || fallbackProductImg ? (
                              <img
                                src={editingCategoryDraft.imageSrc || fallbackProductImg}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="h-4 w-4 text-[#5C635A]" />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => editCatFileRef.current?.click()}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141814] cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5 text-[#1B4D3E]" />
                            <span>{t.adminUploadPhotoBtn}</span>
                          </button>
                          <input
                            type="text"
                            dir="ltr"
                            value={editingCategoryDraft.imageSrc || ''}
                            onChange={(e) =>
                              setEditingCategoryDraft({
                                ...editingCategoryDraft,
                                imageSrc: e.target.value,
                              })
                            }
                            placeholder="https://... or /src/assets/images/..."
                            className="flex-1 min-w-[140px] rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono-num text-[#141814]"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(null);
                              setEditingCategoryDraft(null);
                            }}
                            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-[#5C635A] cursor-pointer"
                          >
                            {t.adminCancelBtn}
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingCategory}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1B4D3E] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-55 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{isSavingCategory ? '…' : t.merchantSaveBtn}</span>
                          </button>
                        </div>
                      </form>
                    </li>
                  );
                }

                return (
                  <li
                    key={cat.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-full overflow-hidden border border-stone-200 bg-[#F3F3EF] flex items-center justify-center shrink-0">
                        {previewImg ? (
                          <img
                            src={previewImg}
                            alt={lang === 'ar' ? cat.nameAr : cat.nameFr}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-[#5C635A]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#141814] truncate">
                            {lang === 'ar' ? cat.nameAr : cat.nameFr}
                          </span>
                          <span className="text-xs text-[#5C635A] truncate">
                            ({lang === 'ar' ? cat.nameFr : cat.nameAr})
                          </span>
                        </div>
                        <p className="text-xs text-[#5C635A] font-mono-num">
                          {t.adminCatProductsCount.replace('{count}', String(prodCount))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setEditingCategoryDraft({ ...cat });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-[#141814] cursor-pointer"
                        aria-label={t.merchantEditBtn}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={storeSettings.categories.length <= 1}
                        onClick={() => void handleDeleteCategory(cat.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-red-700 hover:border-red-200 disabled:opacity-35 cursor-pointer"
                        aria-label={t.deleteSavedOrderBtn}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Tab 3: Cloud Orders */}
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
                    {order.courierName && (
                      <p className="mt-1 text-xs text-[#1B4D3E] flex items-center gap-1.5 font-medium">
                        <Truck className="h-3.5 w-3.5 shrink-0" />
                        <span>{order.courierName}</span>
                        {order.courierPhone && (
                          <span dir="ltr" className="font-mono-num text-[#5C635A]">
                            · {order.courierPhone}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="text-end me-1">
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
                        onClick={() => void runAdminWrite(() => onAdvanceOrderStatus(order.id))}
                        className="rounded-lg bg-[#1B4D3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143B2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.adminAdvanceStageBtn}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openOrderEditor(order)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-[#FAFAF8] px-2.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{t.adminOrderEditBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteOrderClick(order.id)}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        confirmDeleteOrderId === order.id
                          ? 'border-red-300 bg-red-50 text-red-700'
                          : 'border-stone-200 bg-[#FAFAF8] text-[#5C635A] hover:text-red-700 hover:border-red-200'
                      }`}
                      aria-label={t.adminOrderDeleteBtn}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>
                        {confirmDeleteOrderId === order.id
                          ? t.adminOrderDeleteConfirmBtn
                          : t.adminOrderDeleteBtn}
                      </span>
                    </button>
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

      {/* Tab 4: Data Analytics */}
      {activeTab === 'analytics' && (
        <AdminAnalytics
          lang={lang}
          t={t}
          orders={cloudOrders}
          products={products}
          cities={storeSettings.cities}
          categories={storeSettings.categories}
          syncError={ordersSyncError}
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

      {/* Tab 6: Complete Website Customizer & Store Settings */}
      {activeTab === 'store' && (
        <form
          onSubmit={(e) => void handleSaveSettingsSubmit(e)}
          className="mt-6 space-y-6"
        >
          {/* Section 1: Brand Identity, Color & Announcement Banner */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#141814]">
                <Palette className="h-4 w-4 text-[#1B4D3E]" />
                <span>{t.adminSiteIdentityTitle}</span>
              </h2>
              <button
                type="button"
                onClick={handleResetSiteThemeDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAFAF8] px-3 py-1.5 text-xs font-medium text-[#5C635A] hover:text-[#141814] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.adminSiteResetThemeBtn}</span>
              </button>
            </div>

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

            {/* Accent Color Presets + Custom Picker */}
            <div>
              <label className="block text-xs font-semibold text-[#141814] mb-2">
                {t.adminSiteColorLabel}
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_PRESETS.map((preset) => {
                  const active =
                    (settingsDraft.accentColor || '#1B4D3E').toLowerCase() ===
                    preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() =>
                        setSettingsDraft({ ...settingsDraft, accentColor: preset.hex })
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'border-[#141814] bg-[#FAFAF8] text-[#141814] ring-1 ring-[#141814]'
                          : 'border-stone-200 bg-white text-[#5C635A] hover:text-[#141814]'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: preset.hex }}
                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                      />
                      <span>{lang === 'ar' ? preset.labelAr : preset.labelFr}</span>
                    </button>
                  );
                })}

                <label className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-[#FAFAF8] px-2.5 py-1 text-xs font-mono-num text-[#141814] cursor-pointer">
                  <input
                    type="color"
                    value={settingsDraft.accentColor || '#1B4D3E'}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, accentColor: e.target.value })
                    }
                    className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span dir="ltr">{settingsDraft.accentColor || '#1B4D3E'}</span>
                </label>
              </div>
            </div>

            {/* Announcement Strip */}
            <div className="border-t border-stone-100 pt-4 space-y-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141814] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.showAnnouncement ?? true}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, showAnnouncement: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1B4D3E]"
                />
                <span>{t.adminSiteAnnouncementLabel}</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C635A] mb-1">
                    {t.adminSiteAnnouncementTextFr}
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.announcementFr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, announcementFr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C635A] mb-1">
                    {t.adminSiteAnnouncementTextAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={settingsDraft.announcementAr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, announcementAr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Minimalist Hero Section Customizer */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3.5">
              <h2 className="text-base font-bold text-[#141814]">{t.adminSiteHeroSectionTitle}</h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141814] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.showHero ?? true}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, showHero: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1B4D3E]"
                />
                <span>{t.adminSiteShowHeroLabel}</span>
              </label>
            </div>

            {/* Hero Image */}
            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl border border-stone-200 bg-[#FAFAF8] p-3.5">
              <div className="h-24 w-full sm:w-40 overflow-hidden rounded-lg border border-stone-200 bg-white shrink-0">
                {settingsDraft.heroImageSrc ? (
                  <img
                    src={settingsDraft.heroImageSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#5C635A]">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="flex-1 w-full space-y-2">
                <label className="block text-xs font-semibold text-[#141814]">
                  {t.adminSiteHeroImageLabel}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={heroFileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleHeroFileChange(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => heroFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#1B4D3E]" />
                    <span>{t.adminUploadPhotoBtn}</span>
                  </button>
                  {settingsDraft.heroImageSrc && (
                    <button
                      type="button"
                      onClick={() => setSettingsDraft({ ...settingsDraft, heroImageSrc: '' })}
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      {t.adminClearImageBtn}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={settingsDraft.heroImageSrc || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroImageSrc: e.target.value })
                  }
                  placeholder="/src/assets/images/... or https://..."
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroEyebrowFr}
                </label>
                <input
                  type="text"
                  value={settingsDraft.heroEyebrowFr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroEyebrowFr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroEyebrowAr}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={settingsDraft.heroEyebrowAr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroEyebrowAr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroTitleFr}
                </label>
                <input
                  type="text"
                  value={settingsDraft.heroTitleFr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroTitleFr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroTitleAr}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={settingsDraft.heroTitleAr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroTitleAr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroSubtitleFr}
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.heroSubtitleFr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSubtitleFr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroSubtitleAr}
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={settingsDraft.heroSubtitleAr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSubtitleAr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroCtaFr}
                </label>
                <input
                  type="text"
                  value={settingsDraft.heroCtaFr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroCtaFr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141814] mb-1">
                  {t.adminSiteHeroCtaAr}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={settingsDraft.heroCtaAr || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroCtaAr: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                />
              </div>
            </div>
          </div>

          {/* Section 3: WhatsApp, Delivery Fees & Footer */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#141814] border-b border-stone-100 pb-3">
                {t.adminSiteDeliverySectionTitle}
              </h2>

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
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#141814] border-b border-stone-100 pb-3">
                {t.adminSiteFooterSectionTitle}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.adminSiteFooterTaglineFr}
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.footerTaglineFr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, footerTaglineFr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.adminSiteFooterTaglineAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={settingsDraft.footerTaglineAr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, footerTaglineAr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.adminSiteFooterNoteFr}
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.footerNoteFr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, footerNoteFr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.adminSiteFooterNoteAr}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={settingsDraft.footerNoteAr || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, footerNoteAr: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4D3E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
            >
              {settingsSaved && <Check className="h-4 w-4" />}
              <span>
                {isSavingSettings
                  ? '…'
                  : settingsSaved
                    ? t.adminStoreSavedMsg
                    : t.settingsSaveBtn}
              </span>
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
                          category: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      {storeSettings.categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {lang === 'ar' ? cat.nameAr : cat.nameFr}
                        </option>
                      ))}
                      {!storeSettings.categories.some(
                        (c) => c.id === editingProduct.category
                      ) && (
                        <option value={editingProduct.category}>
                          {editingProduct.category}
                        </option>
                      )}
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

      {/* Order Editor Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#FAFAF8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
              <h2 className="text-lg font-bold text-[#141814]">
                {t.adminEditOrderTitle}{' '}
                <span dir="ltr" className="font-mono-num text-[#1B4D3E]">
                  · {editingOrder.id}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="rounded-lg p-1.5 text-[#5C635A] hover:bg-[#F3F3EF] hover:text-[#141814] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="admin-order-form"
              onSubmit={(e) => void handleSaveOrderSubmit(e)}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {/* Status, ETA, Delivery Slot & Payment */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.adminOrderStatusLabel}
                    </label>
                    <select
                      value={editingOrder.status}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      {(['confirmed', 'preparing', 'on_the_way', 'delivered'] as OrderStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {t.stages[st].title}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.adminOrderEtaLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      dir="ltr"
                      value={editingOrder.estimatedMinutes}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          estimatedMinutes: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm font-mono-num text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldSlot}
                    </label>
                    <select
                      value={editingOrder.deliverySlot}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          deliverySlot: e.target.value as DeliverySlotId,
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      {(['express', 'evening', 'tomorrow_morning'] as DeliverySlotId[]).map(
                        (slot) => (
                          <option key={slot} value={slot}>
                            {getDeliverySlotLabel(slot, lang)}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldPayment}
                    </label>
                    <select
                      value={editingOrder.paymentMethod}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          paymentMethod: e.target.value as PaymentMethodId,
                        })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    >
                      {(['cod_cash', 'cod_card'] as PaymentMethodId[]).map((pm) => (
                        <option key={pm} value={pm}>
                          {getPaymentMethodLabel(pm, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Client & Delivery Address */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldFullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={editingOrder.customerName}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, customerName: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldPhone}
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={editingOrder.customerPhone}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, customerPhone: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm font-mono-num text-[#141814]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldCity}
                    </label>
                    <select
                      value={editingOrder.city}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, city: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                    >
                      {storeSettings.cities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'ar' ? c.nameAr : c.nameFr}
                        </option>
                      ))}
                      {!storeSettings.cities.some((c) => c.id === editingOrder.city) && (
                        <option value={editingOrder.city}>{editingOrder.city}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.fieldNeighborhood}
                    </label>
                    <input
                      type="text"
                      required
                      value={editingOrder.neighborhood}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, neighborhood: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.fieldAddress}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingOrder.address}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, address: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141814] mb-1">
                    {t.fieldNotes}
                  </label>
                  <input
                    type="text"
                    value={editingOrder.notes || ''}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, notes: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                  />
                </div>
              </div>

              {/* Courier Assignment */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                {storeSettings.livreurs.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.checkoutSelectCourierLabel}
                    </label>
                    <select
                      value={
                        storeSettings.livreurs.find(
                          (l) =>
                            l.name === editingOrder.courierName &&
                            l.whatsapp === editingOrder.courierPhone
                        )?.id || ''
                      }
                      onChange={(e) => {
                        const chosen = storeSettings.livreurs.find(
                          (l) => l.id === e.target.value
                        );
                        if (chosen) {
                          setEditingOrder({
                            ...editingOrder,
                            courierName: chosen.name,
                            courierPhone: chosen.whatsapp,
                          });
                        }
                      }}
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                    >
                      <option value="">—</option>
                      {storeSettings.livreurs.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} ({getLocalizedCityName(storeSettings.cities, l.cityId, lang)}) ·{' '}
                          {l.whatsapp}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.adminLivreurNameLabel}
                    </label>
                    <input
                      type="text"
                      value={editingOrder.courierName || ''}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, courierName: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm text-[#141814]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141814] mb-1">
                      {t.adminLivreurWhatsAppLabel}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={editingOrder.courierPhone || ''}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, courierPhone: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-[#FAFAF8] px-3 py-2 text-xs sm:text-sm font-mono-num text-[#141814]"
                    />
                  </div>
                </div>
              </div>

              {/* Order Items & Totals */}
              <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                <span className="block text-xs font-semibold text-[#141814]">
                  {t.adminOrderItemsLabel}
                </span>

                <ul className="divide-y divide-stone-100">
                  {editingOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#141814] truncate">
                          {lang === 'ar' ? item.nameAr : item.nameFr}
                        </p>
                        <p className="text-[#5C635A] font-mono-num">
                          {lang === 'ar' ? item.variantLabelAr : item.variantLabelFr} ·{' '}
                          {formatMad(item.unitPriceMad, lang)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center rounded-lg border border-stone-200 bg-[#FAFAF8]">
                          <button
                            type="button"
                            onClick={() => handleEditOrderItemQty(idx, -1)}
                            className="p-1.5 text-[#5C635A] hover:text-[#141814] cursor-pointer"
                            aria-label="-1"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono-num px-2 font-semibold text-[#141814]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEditOrderItemQty(idx, 1)}
                            className="p-1.5 text-[#5C635A] hover:text-[#141814] cursor-pointer"
                            aria-label="+1"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono-num w-20 text-end font-semibold text-[#141814]">
                          {formatMad(item.lineTotalMad, lang)}
                        </span>

                        <button
                          type="button"
                          disabled={editingOrder.items.length <= 1}
                          onClick={() => handleRemoveOrderItem(idx)}
                          title={
                            editingOrder.items.length <= 1
                              ? t.adminOrderItemMinOneError
                              : t.adminOrderDeleteBtn
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-[#5C635A] hover:text-red-700 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Add Product from Catalog */}
                {products.length > 0 && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-stone-100">
                    <select
                      value={addOrderProductId}
                      onChange={(e) => {
                        const nextProd = products.find((p) => p.id === e.target.value);
                        setAddOrderProductId(e.target.value);
                        setAddOrderVariantId(nextProd?.variants[0]?.id || '');
                      }}
                      className="flex-1 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#141814]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {lang === 'ar' ? p.nameAr : p.nameFr}
                        </option>
                      ))}
                    </select>

                    <select
                      value={addOrderVariantId}
                      onChange={(e) => setAddOrderVariantId(e.target.value)}
                      className="sm:w-32 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#141814]"
                    >
                      {(
                        products.find((p) => p.id === addOrderProductId)?.variants || []
                      ).map((v) => (
                        <option key={v.id} value={v.id}>
                          {lang === 'ar' ? v.labelAr : v.labelFr}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleAddProductToOrder}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#1B4D3E] bg-[#1B4D3E]/10 px-3 py-1.5 text-xs font-semibold text-[#1B4D3E] hover:bg-[#1B4D3E]/15 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t.adminOrderAddItemBtn}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-stone-100 items-center text-xs">
                  <div>
                    <span className="text-[#5C635A]">{t.subtotalLabel}: </span>
                    <span className="font-mono-num font-semibold text-[#141814]">
                      {formatMad(editingOrder.subtotalMad, lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[#5C635A] whitespace-nowrap">{t.deliveryFeeLabel}:</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      dir="ltr"
                      value={editingOrder.deliveryFeeMad}
                      onChange={(e) => {
                        const fee = Math.max(0, Math.min(1000, Number(e.target.value) || 0));
                        const totals = recomputeOrderTotals(editingOrder.items, fee);
                        setEditingOrder({ ...editingOrder, ...totals });
                      }}
                      className="w-24 rounded-lg border border-stone-300 bg-[#FAFAF8] px-2.5 py-1 text-xs font-mono-num text-[#141814]"
                    />
                  </div>
                  <div className="sm:text-end">
                    <span className="text-[#5C635A]">{t.totalLabel}: </span>
                    <span className="font-mono-num text-sm font-bold text-[#1B4D3E]">
                      {formatMad(editingOrder.totalMad, lang)}
                    </span>
                  </div>
                </div>
              </div>
            </form>

            <div className="flex items-center justify-between gap-2.5 border-t border-stone-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => void handleDeleteOrderClick(editingOrder.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  confirmDeleteOrderId === editingOrder.id
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-stone-300 bg-white text-[#5C635A] hover:text-red-700 hover:border-red-200'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {confirmDeleteOrderId === editingOrder.id
                    ? t.adminOrderDeleteConfirmBtn
                    : t.adminOrderDeleteBtn}
                </span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#141814] hover:bg-[#F3F3EF] cursor-pointer"
                >
                  {t.adminCancelBtn}
                </button>
                <button
                  type="submit"
                  form="admin-order-form"
                  disabled={isSavingOrder}
                  className="rounded-lg bg-[#1B4D3E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#143B2F] disabled:opacity-60 cursor-pointer"
                >
                  {isSavingOrder ? t.adminSavingText : t.adminSaveOrderBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}