import {
  CategoryConfig,
  CityConfig,
  DeliverySlotId,
  Language,
  LivreurConfig,
  Order,
  OrderStatus,
  PaymentMethodId,
  StoreSettings,
} from '../types';

export const FREE_DELIVERY_THRESHOLD_MAD = 200;
export const STANDARD_DELIVERY_FEE_MAD = 20;
export const DEFAULT_MERCHANT_WHATSAPP = '+212 600 123 456';

export const DEFAULT_CITIES: CityConfig[] = [
  { id: 'Casablanca', nameFr: 'Casablanca', nameAr: 'الدار البيضاء' },
  { id: 'Rabat', nameFr: 'Rabat', nameAr: 'الرباط' },
  { id: 'Marrakech', nameFr: 'Marrakech', nameAr: 'مراكش' },
  { id: 'Tanger', nameFr: 'Tanger', nameAr: 'طنجة' },
  { id: 'Agadir', nameFr: 'Agadir', nameAr: 'أكادير' },
  { id: 'Fès', nameFr: 'Fès', nameAr: 'فاس' },
];

export const DEFAULT_LIVREURS: LivreurConfig[] = [
  { id: 'liv-casablanca', name: 'Youssef Benali', whatsapp: '+212 664 90 12 34', cityId: 'Casablanca' },
  { id: 'liv-rabat', name: 'Karim Tazi', whatsapp: '+212 662 18 45 70', cityId: 'Rabat' },
  { id: 'liv-marrakech', name: 'Hamza Berrada', whatsapp: '+212 668 33 09 51', cityId: 'Marrakech' },
  { id: 'liv-tanger', name: 'Omar El Fassi', whatsapp: '+212 665 44 19 82', cityId: 'Tanger' },
  { id: 'liv-agadir', name: 'Hassan Amrani', whatsapp: '+212 661 22 33 44', cityId: 'Agadir' },
  { id: 'liv-fes', name: 'Mehdi Alaoui', whatsapp: '+212 667 51 28 93', cityId: 'Fès' },
];

export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  {
    id: 'vegetables',
    nameFr: 'Légumes',
    nameAr: 'خضروات',
    imageSrc: '/src/assets/images/veg_tomatoes_peppers_1796766322760.jpg',
  },
  {
    id: 'fruits',
    nameFr: 'Fruits',
    nameAr: 'فواكه',
    imageSrc: '/src/assets/images/fruit_citrus_pomegranate_1796766323909.jpg',
  },
  {
    id: 'meat',
    nameFr: 'Viandes Halal',
    nameAr: 'لحوم حلال',
    imageSrc: '/src/assets/images/meat_halal_beef_lamb_1796766324429.jpg',
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandNameFr: 'Souk Frais',
  brandNameAr: 'سوق طازج',
  merchantWhatsApp: DEFAULT_MERCHANT_WHATSAPP,
  deliveryFeeMad: STANDARD_DELIVERY_FEE_MAD,
  freeDeliveryThresholdMad: FREE_DELIVERY_THRESHOLD_MAD,
  cities: DEFAULT_CITIES,
  livreurs: DEFAULT_LIVREURS,
  categories: DEFAULT_CATEGORIES,
  accentColor: '#1B4D3E',
  showAnnouncement: true,
  announcementFr: 'Livraison offerte dès 200 DH · Commande directe sur WhatsApp',
  announcementAr: 'توصيل مجاني ابتداءً من 200 د.م. · طلب مباشر عبر واتساب',
  showHero: true,
  heroEyebrowFr: 'Marché du matin · Prix en MAD',
  heroEyebrowAr: 'سوق الصباح · الأسعار بالدرهم المغربي',
  heroTitleFr: 'Légumes, fruits et viandes halal livrés frais chez vous',
  heroTitleAr: 'خضروات، فواكه ولحوم حلال طازجة تصلك لباب منزلك',
  heroSubtitleFr:
    'Sélection fraîche du jour livrée directement dans votre ville sans création de compte.',
  heroSubtitleAr: 'منتجات اليوم طازجة تُسلّم مباشرة لمدينتك دون الحاجة لإنشاء حساب.',
  heroCtaFr: 'Parcourir le marché',
  heroCtaAr: 'تصفح المنتجات',
  heroImageSrc: '/src/assets/images/hero_fresh_harvest_1796766322877.jpg',
  footerTaglineFr: 'Produits frais du Maroc · Livraison réfrigérée 7j/7',
  footerTaglineAr: 'منتجات مغربية طازجة · توصيل مبرد طوال الأسبوع',
  footerNoteFr: 'Tous les prix sont affichés en Dirham marocain (DH / د.م.).',
  footerNoteAr: 'جميع الأسعار معروضة بالدرهم المغربي (د.م. / DH).',
};

export function getLocalizedCategoryName(
  categories: CategoryConfig[],
  categoryId: string,
  lang: Language
): string {
  const found = categories.find((c) => c.id === categoryId);
  if (found) return lang === 'ar' ? found.nameAr : found.nameFr;
  if (categoryId === 'vegetables') return lang === 'ar' ? 'خضروات' : 'Légumes';
  if (categoryId === 'fruits') return lang === 'ar' ? 'فواكه' : 'Fruits';
  if (categoryId === 'meat') return lang === 'ar' ? 'لحوم حلال' : 'Viandes Halal';
  return categoryId;
}

export function findLivreursForCity(
  livreurs: LivreurConfig[],
  cityId: string
): LivreurConfig[] {
  const target = cityId.trim().toLowerCase();
  if (!target) return [];
  return livreurs.filter((l) => l.cityId.trim().toLowerCase() === target);
}

export function findLivreurForCity(
  livreurs: LivreurConfig[],
  cityId: string,
  preferredLivreurId?: string
): LivreurConfig | undefined {
  const cityLivreurs = findLivreursForCity(livreurs, cityId);
  if (cityLivreurs.length === 0) return undefined;
  if (preferredLivreurId) {
    const preferred = cityLivreurs.find((l) => l.id === preferredLivreurId);
    if (preferred) return preferred;
  }
  return cityLivreurs[0];
}

export function getLocalizedCityName(
  cities: CityConfig[],
  cityId: string,
  lang: Language
): string {
  const found = cities.find((c) => c.id.toLowerCase() === cityId.trim().toLowerCase());
  if (!found) return cityId;
  return lang === 'ar' ? found.nameAr : found.nameFr;
}

export function formatMad(amount: number, lang: Language): string {
  const formatted = amount.toFixed(2);
  return lang === 'ar' ? `${formatted} د.م.` : `${formatted} DH`;
}

export function normalizeWhatsAppDigits(input: string): string {
  const digits = input.replace(/[^\d]/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `212${digits.slice(1)}`;
  }
  return digits;
}

export function getDeliverySlotLabel(slot: DeliverySlotId, lang: Language): string {
  const map: Record<DeliverySlotId, { fr: string; ar: string }> = {
    express: { fr: 'Express (45 – 60 min)', ar: 'توصيل سريع (45 – 60 دقيقة)' },
    evening: { fr: 'Ce soir (18h00 – 20h30)', ar: 'هذا المساء (18:00 – 20:30)' },
    tomorrow_morning: { fr: 'Demain matin (09h00 – 12h00)', ar: 'صباح الغد (09:00 – 12:00)' },
  };
  return map[slot][lang];
}

export function getPaymentMethodLabel(method: PaymentMethodId, lang: Language): string {
  const map: Record<PaymentMethodId, { fr: string; ar: string }> = {
    cod_cash: { fr: 'Espèces à la livraison', ar: 'الدفع نقداً عند الاستلام' },
    cod_card: { fr: 'Carte bancaire (TPE) à la livraison', ar: 'البطاقة البنكية عند الاستلام' },
  };
  return map[method][lang];
}

function shortenWhatsAppName(name: string, maxLen: number): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace >= Math.floor(maxLen * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${base.replace(/[,&·\-]+$/, '').trim()}…`;
}

export function buildWhatsAppOrderUrl(
  order: Order,
  merchantWhatsApp: string,
  storeName?: string
): string {
  const digits = normalizeWhatsAppDigits(merchantWhatsApp || DEFAULT_MERCHANT_WHATSAPP);
  const isAr = order.lang === 'ar';
  const divider = '━━━━━━━━━━━━━━━━━━━━';
  const brand = storeName || (isAr ? 'سوق طازج' : 'Souk Frais');

  const formatCompactAmount = (amount: number) =>
    Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const currency = isAr ? 'د.م.' : 'DH';

  const itemLines = order.items
    .map((item) => {
      const rawName = isAr ? item.nameAr : item.nameFr;
      const name = shortenWhatsAppName(rawName, 20);
      const rawVariant = isAr ? item.variantLabelAr : item.variantLabelFr;
      const variant = rawVariant.replace(/\s+/g, '');
      const unitStr = formatCompactAmount(item.unitPriceMad);
      const totalStr = formatCompactAmount(item.lineTotalMad);
      const qtyPrice =
        item.quantity === 1
          ? `${item.quantity}×${totalStr}${currency}`
          : `${item.quantity}×${unitStr}=${totalStr}${currency}`;
      return `- *${name}* (${variant}) ${qtyPrice}`;
    })
    .join('\n');

  const lines = isAr
    ? [
        `🧾 *وصل طلبية — ${brand}*`,
        `المرجع: ${order.id}`,
        divider,
        `👤 *الزبون:* ${order.customerName}`,
        `📞 *الهاتف:* ${order.customerPhone}`,
        `📍 *العنوان:* ${order.city} — ${order.neighborhood}، ${order.address}`,
        `🚚 *التوصيل:* ${getDeliverySlotLabel(order.deliverySlot, 'ar')}`,
        `💳 *الدفع:* ${getPaymentMethodLabel(order.paymentMethod, 'ar')}`,
        order.notes ? `📝 *ملاحظة:* _${order.notes}_` : '',
        divider,
        `🧺 *تفاصيل السلة:*`,
        itemLines,
        divider,
        `المجموع الفرعي: ${formatMad(order.subtotalMad, 'ar')}`,
        `التوصيل: ${
          order.deliveryFeeMad === 0 ? 'مجاني' : formatMad(order.deliveryFeeMad, 'ar')
        }`,
        `💰 *الإجمالي المطلوب:* *${formatMad(order.totalMad, 'ar')}*`,
        divider,
        `_شكراً لثقتكم في ${brand}_`,
      ]
    : [
        `🧾 *BON DE COMMANDE — ${brand.toUpperCase()}*`,
        `Référence : ${order.id}`,
        divider,
        `👤 *Client :* ${order.customerName}`,
        `📞 *Tél :* ${order.customerPhone}`,
        `📍 *Adresse :* ${order.city} — ${order.neighborhood}, ${order.address}`,
        `🚚 *Créneau :* ${getDeliverySlotLabel(order.deliverySlot, 'fr')}`,
        `💳 *Paiement :* ${getPaymentMethodLabel(order.paymentMethod, 'fr')}`,
        order.notes ? `📝 *Note :* _${order.notes}_` : '',
        divider,
        `🧺 *Articles commandés :*`,
        itemLines,
        divider,
        `Sous-total : ${formatMad(order.subtotalMad, 'fr')}`,
        `Livraison  : ${
          order.deliveryFeeMad === 0 ? 'Offerte' : formatMad(order.deliveryFeeMad, 'fr')
        }`,
        `💰 *TOTAL À PAYER :* *${formatMad(order.totalMad, 'fr')}*`,
        divider,
        `_Merci pour votre commande chez ${brand}_`,
      ];

  const text = lines.filter((line) => line !== '').join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const SAMPLE_DEMO_ORDER: Order = {
  id: 'MR-1042',
  createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  status: 'on_the_way',
  customerName: 'Salma El Amrani',
  customerPhone: '+212 661 48 29 10',
  city: 'Casablanca',
  neighborhood: 'Maârif',
  address: '18 Rue Jean Jaurès, Appt 4',
  deliverySlot: 'express',
  paymentMethod: 'cod_cash',
  notes: 'Appeler en arrivant devant l’immeuble.',
  items: [
    {
      productId: 'tomates-poivrons-souss',
      nameFr: 'Tomates Grappe, Poivrons & Concombres',
      nameAr: 'طماطم عنقودية، فلفل وخيار طازج',
      variantLabelFr: '2 kg',
      variantLabelAr: '2 كغ',
      unitPriceMad: 32,
      quantity: 1,
      lineTotalMad: 32,
    },
    {
      productId: 'oranges-berkane-grenades',
      nameFr: 'Oranges de Berkane & Grenades Rubis',
      nameAr: 'برتقال بركان ورمان أحمر حلو',
      variantLabelFr: '2 kg',
      variantLabelAr: '2 كغ',
      unitPriceMad: 36,
      quantity: 1,
      lineTotalMad: 36,
    },
    {
      productId: 'agneau-entrecote-atlas',
      nameFr: 'Côtelettes d’Agneau & Entrecôte Halal',
      nameAr: 'ريش خروف الأطلس وأونتركوت بقر حلال',
      variantLabelFr: '1 kg',
      variantLabelAr: '1 كغ',
      unitPriceMad: 145,
      quantity: 1,
      lineTotalMad: 145,
    },
  ],
  subtotalMad: 213,
  deliveryFeeMad: 0,
  totalMad: 213,
  lang: 'fr',
  courierName: 'Youssef Benali',
  courierPhone: '+212 664 90 12 34',
  estimatedMinutes: 14,
};

export interface Translations {
  brandName: string;
  topBannerFree: string;
  topBannerConfigBtn: string;
  navCatalog: string;
  navVegetables: string;
  navFruits: string;
  navMeat: string;
  navTracking: string;
  cartButton: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroHighlight1Title: string;
  heroHighlight1Desc: string;
  heroHighlight2Title: string;
  heroHighlight2Desc: string;
  heroHighlight3Title: string;
  heroHighlight3Desc: string;
  catalogTitle: string;
  catalogSubtitle: string;
  searchPlaceholder: string;
  catAll: string;
  catVegetables: string;
  catFruits: string;
  catMeat: string;
  catFavorites: string;
  addToCart: string;
  addedFeedback: string;
  inCartBadge: string;
  addMoreToCart: string;
  favoriteAddLabel: string;
  favoriteRemoveLabel: string;
  saveOrderLocallyBtn: string;
  orderSavedLocallyFeedback: string;
  savedOrdersTitle: string;
  savedOrdersEmpty: string;
  loadSavedOrderBtn: string;
  deleteSavedOrderBtn: string;
  navSaved: string;
  noResultsTitle: string;
  noResultsDesc: string;
  resetFilters: string;
  trackingSectionTitle: string;
  trackingSectionSubtitle: string;
  trackingInputPlaceholder: string;
  trackingSearchBtn: string;
  trackingRecentLabel: string;
  trackingNotFound: string;
  trackingOrderRef: string;
  trackingPlacedAt: string;
  trackingEstimatedEta: string;
  trackingMinutesUnit: string;
  trackingDeliveredBadge: string;
  trackingCourierLabel: string;
  trackingSimulateBtn: string;
  trackingResendWhatsApp: string;
  trackingItemsTitle: string;
  stages: Record<OrderStatus, { title: string; desc: string }>;
  drawerTitleCart: string;
  drawerTitleCheckout: string;
  drawerTitleSuccess: string;
  emptyCartTitle: string;
  emptyCartDesc: string;
  browseMarketBtn: string;
  freeDeliveryProgress: string;
  freeDeliveryUnlocked: string;
  subtotalLabel: string;
  deliveryFeeLabel: string;
  deliveryFreeLabel: string;
  totalLabel: string;
  proceedCheckoutBtn: string;
  backToCartBtn: string;
  noAccountNotice: string;
  fieldFullName: string;
  fieldPhone: string;
  fieldCity: string;
  fieldNeighborhood: string;
  fieldAddress: string;
  fieldSlot: string;
  fieldPayment: string;
  fieldNotes: string;
  fieldNotesPlaceholder: string;
  merchantTargetLabel: string;
  merchantEditBtn: string;
  merchantSaveBtn: string;
  submitWhatsAppBtn: string;
  formValidationError: string;
  orderSuccessTitle: string;
  orderSuccessDesc: string;
  openWhatsAppNowBtn: string;
  trackOrderNowBtn: string;
  continueShoppingBtn: string;
  receiptPreviewTitle: string;
  downloadReceiptPngBtn: string;
  downloadReceiptPdfBtn: string;
  shareReceiptImageBtn: string;
  shareImageUnsupportedHint: string;
  receiptHint: string;
  settingsModalTitle: string;
  settingsModalDesc: string;
  settingsWhatsAppLabel: string;
  settingsSaveBtn: string;
  settingsCloseBtn: string;
  footerTagline: string;
  footerWhatsAppPrefix: string;
  footerCurrencyNote: string;
  adminNavBtn: string;
  adminTitle: string;
  adminTabProducts: string;
  adminTabStore: string;
  adminAddProductBtn: string;
  adminEditProductTitle: string;
  adminNewProductTitle: string;
  adminResetCatalogBtn: string;
  adminResetConfirmBtn: string;
  adminUploadPhotoBtn: string;
  adminImageUrlLabel: string;
  adminClearImageBtn: string;
  adminNameFrLabel: string;
  adminNameArLabel: string;
  adminCategoryLabel: string;
  adminBasePriceLabel: string;
  adminVariantsTitle: string;
  adminAddVariantBtn: string;
  adminVariantFrLabel: string;
  adminVariantArLabel: string;
  adminVariantMultLabel: string;
  adminVisibleLabel: string;
  adminSaveProductBtn: string;
  adminCancelBtn: string;
  adminStoreNameFrLabel: string;
  adminStoreNameArLabel: string;
  adminDeliveryFeeLabel: string;
  adminFreeThresholdLabel: string;
  adminStoreSavedMsg: string;
  adminHiddenBadge: string;
  adminBackToShopBtn: string;
  adminLoginTitle: string;
  adminLoginDesc: string;
  adminGoogleLoginBtn: string;
  adminLogoutBtn: string;
  adminUnauthorizedMsg: string;
  adminTabOrders: string;
  adminPublishCatalogBtn: string;
  adminOrdersEmpty: string;
  adminAdvanceStageBtn: string;
  adminSavingText: string;
  pwaInstallBtn: string;
  pwaInstallIosBtn: string;
  pwaIosTitle: string;
  pwaIosStep1: string;
  pwaIosStep2: string;
  pwaIosClose: string;
  pwaOfflineNotice: string;
  cartScrollHint: string;
  freeDeliveryBannerToast: string;
  cityGateTitle: string;
  cityGateSubtitle: string;
  cityGateCourierReady: string;
  cityGateNoCourier: string;
  cityGateChangeBtn: string;
  cityGateAdminAccess: string;
  cityGateCloseBtn: string;
  checkoutAssignedCourierLabel: string;
  checkoutSelectCourierLabel: string;
  checkoutNoCourierForCity: string;
  adminTabDelivery: string;
  adminCitiesTitle: string;
  adminCitiesDesc: string;
  adminCityNameFrLabel: string;
  adminCityNameArLabel: string;
  adminAddCityBtn: string;
  adminCityMinOneError: string;
  adminLivreursTitle: string;
  adminLivreursDesc: string;
  adminLivreurNameLabel: string;
  adminLivreurWhatsAppLabel: string;
  adminLivreurCityLabel: string;
  adminAddLivreurBtn: string;
  adminNoLivreursMsg: string;
  adminLivreurCountLabel: string;
  adminTabAnalytics: string;
  analyticsSubtitle: string;
  analyticsRangeAll: string;
  analyticsRangeToday: string;
  analyticsRange7d: string;
  analyticsRange30d: string;
  analyticsStatusAll: string;
  analyticsExportCsv: string;
  analyticsKpiOrders: string;
  analyticsKpiDeliveredRatio: string;
  analyticsKpiRevenue: string;
  analyticsKpiFreeDeliveryCount: string;
  analyticsKpiAvgOrder: string;
  analyticsKpiItemsSold: string;
  analyticsDailyChartTitle: string;
  analyticsByCityTitle: string;
  analyticsByCourierTitle: string;
  analyticsByProductTitle: string;
  analyticsByCategoryTitle: string;
  analyticsByStatusTitle: string;
  analyticsByPaymentTitle: string;
  analyticsBySlotTitle: string;
  analyticsColCity: string;
  analyticsColCourier: string;
  analyticsColProduct: string;
  analyticsColOrders: string;
  analyticsColUnits: string;
  analyticsColShare: string;
  analyticsColRevenue: string;
  analyticsDeliveredLabel: string;
  analyticsActiveLabel: string;
  analyticsUnassignedCourier: string;
  analyticsEmptyTitle: string;
  analyticsEmptyDesc: string;
  analyticsResetFilterBtn: string;
  analyticsSyncError: string;
  adminTabCategories: string;
  adminCategoriesTitle: string;
  adminCategoriesDesc: string;
  adminCatNameFrLabel: string;
  adminCatNameArLabel: string;
  adminCatImageLabel: string;
  adminAddCategoryBtn: string;
  adminCatMinOneError: string;
  adminCatProductsCount: string;
  adminSiteIdentityTitle: string;
  adminSiteColorLabel: string;
  adminSiteAnnouncementLabel: string;
  adminSiteAnnouncementTextFr: string;
  adminSiteAnnouncementTextAr: string;
  adminSiteHeroSectionTitle: string;
  adminSiteShowHeroLabel: string;
  adminSiteHeroEyebrowFr: string;
  adminSiteHeroEyebrowAr: string;
  adminSiteHeroTitleFr: string;
  adminSiteHeroTitleAr: string;
  adminSiteHeroSubtitleFr: string;
  adminSiteHeroSubtitleAr: string;
  adminSiteHeroCtaFr: string;
  adminSiteHeroCtaAr: string;
  adminSiteHeroImageLabel: string;
  adminSiteDeliverySectionTitle: string;
  adminSiteFooterSectionTitle: string;
  adminSiteFooterTaglineFr: string;
  adminSiteFooterTaglineAr: string;
  adminSiteFooterNoteFr: string;
  adminSiteFooterNoteAr: string;
  adminSiteResetThemeBtn: string;
  categorySeeAll: string;
  categoryItemCount: string;
  categoryEmptyProducts: string;
  adminOrderEditBtn: string;
  adminOrderDeleteBtn: string;
  adminOrderDeleteConfirmBtn: string;
  adminEditOrderTitle: string;
  adminSaveOrderBtn: string;
  adminOrderStatusLabel: string;
  adminOrderEtaLabel: string;
  adminOrderItemsLabel: string;
  adminOrderAddItemBtn: string;
  adminOrderItemMinOneError: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    brandName: 'Souk Frais',
    topBannerFree: 'Livraison offerte dès 200 DH · Commande directe sans compte',
    topBannerConfigBtn: 'WhatsApp boutique',
    navCatalog: 'Catalogue',
    navVegetables: 'Légumes',
    navFruits: 'Fruits',
    navMeat: 'Viandes',
    navTracking: 'Suivi',
    cartButton: 'Panier',
    heroEyebrow: 'Marché du matin · Prix en dirhams (MAD)',
    heroTitle: 'Légumes, fruits et viandes halal livrés frais chez vous',
    heroSubtitle:
      'Commandez en moins d’une minute sans créer de compte. Votre panier est envoyé directement sur notre WhatsApp avec suivi de livraison en direct.',
    heroPrimaryCta: 'Composer mon panier',
    heroSecondaryCta: 'Suivre une commande',
    heroHighlight1Title: 'Zéro compte requis',
    heroHighlight1Desc: 'Nom, téléphone et adresse suffisent pour commander.',
    heroHighlight2Title: 'Envoi direct WhatsApp',
    heroHighlight2Desc: 'Récapitulatif clair en MAD transmis en un clic.',
    heroHighlight3Title: 'Suivi étape par étape',
    heroHighlight3Desc: 'De la pesée au marché jusqu’à votre porte.',
    catalogTitle: 'Récolte et découpe du jour',
    catalogSubtitle: 'Sélectionnez le poids souhaité et ajoutez directement au panier.',
    searchPlaceholder: 'Rechercher tomates, oranges, agneau…',
    catAll: 'Tout le marché',
    catVegetables: 'Légumes',
    catFruits: 'Fruits',
    catMeat: 'Viandes Halal',
    catFavorites: 'Favoris',
    addToCart: 'Ajouter au panier',
    addedFeedback: 'Ajouté',
    inCartBadge: 'Dans le panier · {count}',
    addMoreToCart: 'Dans le panier ({count}) · +1',
    favoriteAddLabel: 'Ajouter aux favoris',
    favoriteRemoveLabel: 'Retirer des favoris',
    saveOrderLocallyBtn: 'Sauvegarder localement',
    orderSavedLocallyFeedback: 'Commande sauvegardée',
    savedOrdersTitle: 'Commandes sauvegardées',
    savedOrdersEmpty: 'Aucune commande sauvegardée sur cet appareil.',
    loadSavedOrderBtn: 'Charger',
    deleteSavedOrderBtn: 'Supprimer',
    navSaved: 'Sauvegardés',
    noResultsTitle: 'Aucun produit trouvé',
    noResultsDesc: 'Essayez un autre mot-clé ou réinitialisez le filtre de catégorie.',
    resetFilters: 'Tout afficher',
    trackingSectionTitle: 'Suivi de livraison en direct',
    trackingSectionSubtitle:
      'Entrez votre référence (ex. MR-1042) ou sélectionnez une commande récente pour suivre la préparation et le livreur.',
    trackingInputPlaceholder: 'Référence commande (ex. MR-1042)',
    trackingSearchBtn: 'Suivre',
    trackingRecentLabel: 'Vos commandes récentes :',
    trackingNotFound: 'Aucune commande trouvée avec cette référence sur cet appareil.',
    trackingOrderRef: 'Commande',
    trackingPlacedAt: 'Passée le',
    trackingEstimatedEta: 'Arrivée estimée',
    trackingMinutesUnit: 'min',
    trackingDeliveredBadge: 'Livrée',
    trackingCourierLabel: 'Livreur assigné',
    trackingSimulateBtn: 'Simuler l’étape suivante',
    trackingResendWhatsApp: 'Contacter sur WhatsApp',
    trackingItemsTitle: 'Détail de la commande',
    stages: {
      confirmed: {
        title: 'Commande reçue',
        desc: 'Transmise sur WhatsApp et validée par le marché.',
      },
      preparing: {
        title: 'Sélection & pesée',
        desc: 'Préparation des légumes, fruits et découpe fraîche.',
      },
      on_the_way: {
        title: 'En cours de livraison',
        desc: 'Le livreur réfrigéré est en route vers votre quartier.',
      },
      delivered: {
        title: 'Livrée à domicile',
        desc: 'Commande remise en main propre. Bon appétit.',
      },
    },
    drawerTitleCart: 'Votre panier',
    drawerTitleCheckout: 'Livraison sans compte',
    drawerTitleSuccess: 'Commande envoyée',
    emptyCartTitle: 'Votre panier est vide',
    emptyCartDesc: 'Ajoutez des légumes, fruits de saison ou viandes halal pour commander sur WhatsApp.',
    browseMarketBtn: 'Parcourir le marché',
    freeDeliveryProgress: 'Plus que {amount} pour la livraison offerte',
    freeDeliveryUnlocked: 'Livraison offerte débloquée (dès {threshold})',
    subtotalLabel: 'Sous-total',
    deliveryFeeLabel: 'Livraison',
    deliveryFreeLabel: 'Offerte',
    totalLabel: 'Total (MAD)',
    proceedCheckoutBtn: 'Commander sans compte',
    backToCartBtn: 'Modifier le panier',
    noAccountNotice: 'Aucune inscription requise. Vos informations servent uniquement à livrer et envoyer la commande sur WhatsApp.',
    fieldFullName: 'Nom complet',
    fieldPhone: 'Téléphone (WhatsApp)',
    fieldCity: 'Ville',
    fieldNeighborhood: 'Quartier',
    fieldAddress: 'Adresse complète',
    fieldSlot: 'Créneau de livraison',
    fieldPayment: 'Paiement à la réception',
    fieldNotes: 'Instructions (optionnel)',
    fieldNotesPlaceholder: 'Ex. interphone, maturité des avocats, découpe fine…',
    merchantTargetLabel: 'Envoi WhatsApp vers :',
    merchantEditBtn: 'Changer',
    merchantSaveBtn: 'Enregistrer',
    submitWhatsAppBtn: 'Envoyer la commande sur WhatsApp',
    formValidationError: 'Veuillez renseigner votre nom, téléphone, quartier et adresse.',
    orderSuccessTitle: 'Référence {id} enregistrée',
    orderSuccessDesc:
      'Votre commande est prête pour l’envoi WhatsApp et le suivi de livraison est déjà actif.',
    openWhatsAppNowBtn: 'Envoyer sur WhatsApp',
    trackOrderNowBtn: 'Voir le suivi en direct',
    continueShoppingBtn: 'Continuer mes achats',
    receiptPreviewTitle: 'Reçu visuel prêt à partager',
    downloadReceiptPngBtn: 'Image PNG',
    downloadReceiptPdfBtn: 'PDF / Imprimer',
    shareReceiptImageBtn: 'Envoyer l’image sur WhatsApp',
    shareImageUnsupportedHint:
      'Le partage direct d’image fonctionne sur téléphone (Android / iOS). Sur ordinateur, utilisez « Envoyer sur WhatsApp ».',
    receiptHint:
      'Envoyez le reçu en image (sur mobile) ou transmettez la commande formatée directement sur WhatsApp.',
    settingsModalTitle: 'Numéro WhatsApp du marchand',
    settingsModalDesc:
      'Saisissez votre numéro WhatsApp marocain ou international pour recevoir directement toutes les commandes clients.',
    settingsWhatsAppLabel: 'Numéro WhatsApp récepteur',
    settingsSaveBtn: 'Enregistrer le numéro',
    settingsCloseBtn: 'Fermer',
    footerTagline: 'Produits frais du Maroc · Livraison réfrigérée 7j/7',
    footerWhatsAppPrefix: 'WhatsApp commandes :',
    footerCurrencyNote: 'Tous les prix sont affichés en Dirham marocain (DH / د.م.).',
    adminNavBtn: 'Admin',
    adminTitle: 'Administration de la boutique',
    adminTabProducts: 'Produits',
    adminTabStore: 'Paramètres boutique',
    adminAddProductBtn: 'Ajouter un produit',
    adminEditProductTitle: 'Modifier le produit',
    adminNewProductTitle: 'Nouveau produit',
    adminResetCatalogBtn: 'Réinitialiser',
    adminResetConfirmBtn: 'Confirmer réinitialisation ?',
    adminUploadPhotoBtn: 'Importer une photo',
    adminImageUrlLabel: 'Ou URL de l’image',
    adminClearImageBtn: 'Retirer l’image',
    adminNameFrLabel: 'Titre (Français)',
    adminNameArLabel: 'Titre (Arabe)',
    adminCategoryLabel: 'Catégorie',
    adminBasePriceLabel: 'Prix de base (DH)',
    adminVariantsTitle: 'Poids / Unités disponibles',
    adminAddVariantBtn: 'Ajouter une option',
    adminVariantFrLabel: 'Libellé FR',
    adminVariantArLabel: 'Libellé AR',
    adminVariantMultLabel: 'Multiplicateur',
    adminVisibleLabel: 'Visible dans la boutique',
    adminSaveProductBtn: 'Enregistrer le produit',
    adminCancelBtn: 'Annuler',
    adminStoreNameFrLabel: 'Nom de la boutique (FR)',
    adminStoreNameArLabel: 'Nom de la boutique (AR)',
    adminDeliveryFeeLabel: 'Frais de livraison (DH)',
    adminFreeThresholdLabel: 'Livraison gratuite dès (DH)',
    adminStoreSavedMsg: 'Paramètres enregistrés',
    adminHiddenBadge: 'Masqué',
    adminBackToShopBtn: 'Retour boutique',
    adminLoginTitle: 'Connexion Administrateur',
    adminLoginDesc: 'Connectez-vous avec votre compte Google administrateur pour modifier le catalogue, les prix et suivre les commandes en direct.',
    adminGoogleLoginBtn: 'Se connecter avec Google',
    adminLogoutBtn: 'Déconnexion',
    adminUnauthorizedMsg: 'Ce compte Google n’est pas autorisé comme administrateur.',
    adminTabOrders: 'Commandes',
    adminPublishCatalogBtn: 'Synchroniser catalogue par défaut',
    adminOrdersEmpty: 'Aucune commande enregistrée dans Firestore pour le moment.',
    adminAdvanceStageBtn: 'Étape suivante',
    adminSavingText: 'Enregistrement…',
    pwaInstallBtn: 'Installer l’app',
    pwaInstallIosBtn: 'Installer (iOS)',
    pwaIosTitle: 'Installer sur iPhone / iPad',
    pwaIosStep1: 'Appuyez sur le bouton Partager dans la barre Safari.',
    pwaIosStep2: 'Faites défiler vers le bas puis touchez Sur l’écran d’accueil.',
    pwaIosClose: 'Fermer',
    pwaOfflineNotice: 'Mode hors ligne — Catalogue en cache affiché.',
    cartScrollHint: 'Faites défiler pour voir tous vos produits',
    freeDeliveryBannerToast: 'Livraison offerte débloquée !',
    cityGateTitle: 'Choisissez votre ville de livraison',
    cityGateSubtitle:
      'Sélectionnez votre ville pour accéder au marché et attribuer automatiquement votre livreur local.',
    cityGateCourierReady: 'Livreur : {name}',
    cityGateNoCourier: 'WhatsApp boutique par défaut',
    cityGateChangeBtn: 'Changer de ville',
    cityGateAdminAccess: 'Espace Admin',
    cityGateCloseBtn: 'Garder ma ville actuelle',
    checkoutAssignedCourierLabel: 'Livreur assigné automatiquement pour {city}',
    checkoutSelectCourierLabel: 'Choisir le livreur',
    checkoutNoCourierForCity:
      'Aucun livreur spécifique pour {city} · Envoi vers le WhatsApp principal de la boutique',
    adminTabDelivery: 'Villes & Livreurs',
    adminCitiesTitle: 'Villes disponibles',
    adminCitiesDesc: 'Ajoutez ou supprimez les villes proposées aux clients dès l’ouverture de l’app.',
    adminCityNameFrLabel: 'Nom de la ville (FR)',
    adminCityNameArLabel: 'Nom de la ville (AR)',
    adminAddCityBtn: 'Ajouter la ville',
    adminCityMinOneError: 'Au moins une ville doit rester active.',
    adminLivreursTitle: 'Livreurs & WhatsApp par ville',
    adminLivreursDesc:
      'Associez chaque livreur et son numéro WhatsApp à une ville pour sélection automatique au paiement.',
    adminLivreurNameLabel: 'Nom du livreur',
    adminLivreurWhatsAppLabel: 'Numéro WhatsApp',
    adminLivreurCityLabel: 'Ville assignée',
    adminAddLivreurBtn: 'Ajouter le livreur',
    adminNoLivreursMsg: 'Aucun livreur configuré. Les commandes utiliseront le WhatsApp principal.',
    adminLivreurCountLabel: '{count} livreur(s)',
    adminTabAnalytics: 'Statistiques',
    analyticsSubtitle: 'Analyse en direct des commandes, revenus, villes, livreurs et produits vendus.',
    analyticsRangeAll: 'Tout',
    analyticsRangeToday: 'Aujourd’hui',
    analyticsRange7d: '7 jours',
    analyticsRange30d: '30 jours',
    analyticsStatusAll: 'Tous statuts',
    analyticsExportCsv: 'Exporter CSV',
    analyticsKpiOrders: 'Total commandes',
    analyticsKpiDeliveredRatio: '{delivered} livrées · {active} en cours',
    analyticsKpiRevenue: 'Chiffre d’affaires',
    analyticsKpiFreeDeliveryCount: '{free} livraison(s) offerte(s)',
    analyticsKpiAvgOrder: 'Panier moyen',
    analyticsKpiItemsSold: 'Articles vendus',
    analyticsDailyChartTitle: 'Activité des 14 derniers jours',
    analyticsByCityTitle: 'Commandes par ville',
    analyticsByCourierTitle: 'Commandes par livreur',
    analyticsByProductTitle: 'Commandes par produit',
    analyticsByCategoryTitle: 'Ventes par catégorie',
    analyticsByStatusTitle: 'Répartition par statut',
    analyticsByPaymentTitle: 'Modes de paiement',
    analyticsBySlotTitle: 'Créneaux de livraison',
    analyticsColCity: 'Ville',
    analyticsColCourier: 'Livreur',
    analyticsColProduct: 'Produit',
    analyticsColOrders: 'Commandes',
    analyticsColUnits: 'Unités',
    analyticsColShare: 'Part',
    analyticsColRevenue: 'Revenus',
    analyticsDeliveredLabel: 'Livrées',
    analyticsActiveLabel: 'En cours',
    analyticsUnassignedCourier: 'Boutique principale',
    analyticsEmptyTitle: 'Aucune commande réelle sur cette période',
    analyticsEmptyDesc:
      'Les statistiques affichent uniquement les vraies commandes clients enregistrées dans Firestore (aucune donnée fictive).',
    analyticsResetFilterBtn: 'Tout afficher',
    analyticsSyncError: 'Impossible de charger les commandes en direct depuis Firestore.',
    adminTabCategories: 'Catégories',
    adminCategoriesTitle: 'Catégories de la boutique',
    adminCategoriesDesc:
      'Ajoutez, modifiez ou supprimez des catégories et personnalisez leur miniature affichée au-dessus des produits.',
    adminCatNameFrLabel: 'Nom catégorie (FR)',
    adminCatNameArLabel: 'Nom catégorie (AR)',
    adminCatImageLabel: 'Miniature de la catégorie (image réelle)',
    adminAddCategoryBtn: 'Ajouter la catégorie',
    adminCatMinOneError: 'Au moins une catégorie doit rester active.',
    adminCatProductsCount: '{count} produit(s)',
    adminSiteIdentityTitle: 'Identité, couleur & bannière',
    adminSiteColorLabel: 'Couleur principale du site',
    adminSiteAnnouncementLabel: 'Afficher le bandeau d’annonce en haut',
    adminSiteAnnouncementTextFr: 'Texte d’annonce (FR)',
    adminSiteAnnouncementTextAr: 'Texte d’annonce (AR)',
    adminSiteHeroSectionTitle: 'Section d’accueil (Hero minimaliste)',
    adminSiteShowHeroLabel: 'Afficher la section d’accueil sur la page principale',
    adminSiteHeroEyebrowFr: 'Surtitre d’accueil (FR)',
    adminSiteHeroEyebrowAr: 'Surtitre d’accueil (AR)',
    adminSiteHeroTitleFr: 'Grand titre d’accueil (FR)',
    adminSiteHeroTitleAr: 'Grand titre d’accueil (AR)',
    adminSiteHeroSubtitleFr: 'Sous-titre d’accueil (FR)',
    adminSiteHeroSubtitleAr: 'Sous-titre d’accueil (AR)',
    adminSiteHeroCtaFr: 'Texte du bouton principal (FR)',
    adminSiteHeroCtaAr: 'Texte du bouton principal (AR)',
    adminSiteHeroImageLabel: 'Image principale d’accueil',
    adminSiteDeliverySectionTitle: 'WhatsApp & Tarifs de livraison',
    adminSiteFooterSectionTitle: 'Pied de page (Footer)',
    adminSiteFooterTaglineFr: 'Slogan pied de page (FR)',
    adminSiteFooterTaglineAr: 'Slogan pied de page (AR)',
    adminSiteFooterNoteFr: 'Note bas de page (FR)',
    adminSiteFooterNoteAr: 'Note bas de page (AR)',
    adminSiteResetThemeBtn: 'Rétablir les valeurs par défaut',
    categorySeeAll: 'Voir tout',
    categoryItemCount: '{count} produits',
    categoryEmptyProducts: 'Aucun produit disponible dans cette catégorie pour le moment.',
    adminOrderEditBtn: 'Modifier',
    adminOrderDeleteBtn: 'Supprimer',
    adminOrderDeleteConfirmBtn: 'Confirmer ?',
    adminEditOrderTitle: 'Modifier la commande',
    adminSaveOrderBtn: 'Enregistrer la commande',
    adminOrderStatusLabel: 'Statut de la commande',
    adminOrderEtaLabel: 'Délai estimé (min)',
    adminOrderItemsLabel: 'Articles de la commande',
    adminOrderAddItemBtn: 'Ajouter un produit',
    adminOrderItemMinOneError: 'La commande doit contenir au moins un article.',
  },
  ar: {
    brandName: 'سوق طازج',
    topBannerFree: 'توصيل مجاني ابتداءً من 200 د.م. · طلب مباشر بدون حساب',
    topBannerConfigBtn: 'واتساب المتجر',
    navCatalog: 'المنتجات',
    navVegetables: 'خضروات',
    navFruits: 'فواكه',
    navMeat: 'لحوم حلال',
    navTracking: 'تتبع الطلب',
    cartButton: 'السلة',
    heroEyebrow: 'سوق الصباح · الأسعار بالدرهم المغربي',
    heroTitle: 'خضروات، فواكه ولحوم حلال طازجة تصلك لباب منزلك',
    heroSubtitle:
      'اطلب في أقل من دقيقة دون إنشاء حساب. تُرسل طلبيتك مباشرة إلى رقمنا على واتساب مع تتبع مباشر لمراحل التوصيل.',
    heroPrimaryCta: 'ابدأ التسوق الآن',
    heroSecondaryCta: 'تتبع طلبك',
    heroHighlight1Title: 'بدون إنشاء حساب',
    heroHighlight1Desc: 'الاسم، الهاتف والعنوان فقط لإتمام الطلب فوراً.',
    heroHighlight2Title: 'إرسال مباشر عبر واتساب',
    heroHighlight2Desc: 'تفاصيل السلة بالدرهم المغربي تصلنا بنقرة واحدة.',
    heroHighlight3Title: 'تتبع مباشر للتوصيل',
    heroHighlight3Desc: 'من التحضير والوزن بالسوق حتى باب منزلك.',
    catalogTitle: 'محاصيل وتقطيع اليوم',
    catalogSubtitle: 'اختر الوزن المناسب وأضف المنتجات مباشرة إلى سلتك.',
    searchPlaceholder: 'ابحث عن طماطم، برتقال، لحم خروف…',
    catAll: 'كل السوق',
    catVegetables: 'خضروات',
    catFruits: 'فواكه',
    catMeat: 'لحوم حلال',
    catFavorites: 'المفضلة',
    addToCart: 'أضف للسلة',
    addedFeedback: 'تمت الإضافة',
    inCartBadge: 'في السلة · {count}',
    addMoreToCart: 'في السلة ({count}) · +1',
    favoriteAddLabel: 'إضافة للمفضلة',
    favoriteRemoveLabel: 'إزالة من المفضلة',
    saveOrderLocallyBtn: 'حفظ الطلب محلياً',
    orderSavedLocallyFeedback: 'تم حفظ الطلب',
    savedOrdersTitle: 'الطلبات المحفوظة',
    savedOrdersEmpty: 'لا توجد طلبات محفوظة على هذا الجهاز.',
    loadSavedOrderBtn: 'تحميل للسلة',
    deleteSavedOrderBtn: 'حذف',
    navSaved: 'المحفوظات',
    noResultsTitle: 'لم يتم العثور على منتجات',
    noResultsDesc: 'جرّب كلمة بحث أخرى أو أعد ضبط تصنيف الفئات.',
    resetFilters: 'عرض الكل',
    trackingSectionTitle: 'تتبع حالة التوصيل مباشرة',
    trackingSectionSubtitle:
      'أدخل رقم الطلب (مثال: MR-1042) أو اختر طلباً حديثاً لمتابعة التحضير وموقع الموزّع.',
    trackingInputPlaceholder: 'رقم الطلب (مثال: MR-1042)',
    trackingSearchBtn: 'تتبع',
    trackingRecentLabel: 'طلباتك الأخيرة:',
    trackingNotFound: 'لم يتم العثور على طلب بهذا الرقم على هذا الجهاز.',
    trackingOrderRef: 'طلب رقم',
    trackingPlacedAt: 'تاريخ الطلب',
    trackingEstimatedEta: 'الوصول المتوقع',
    trackingMinutesUnit: 'دقيقة',
    trackingDeliveredBadge: 'تم التوصيل',
    trackingCourierLabel: 'الموزّع المكلف',
    trackingSimulateBtn: 'محاكاة المرحلة التالية',
    trackingResendWhatsApp: 'تواصل عبر واتساب',
    trackingItemsTitle: 'تفاصيل المنتجات',
    stages: {
      confirmed: {
        title: 'تم استلام الطلب',
        desc: 'أُرسل الطلب إلى واتساب وتم تأكيده في السوق.',
      },
      preparing: {
        title: 'الاختيار والوزن',
        desc: 'يتم انتقاء الخضروات والفواكه وتقطيع اللحم طازجاً.',
      },
      on_the_way: {
        title: 'في طريق التوصيل',
        desc: 'الموزّع المبرد في طريقه الآن إلى حيك.',
      },
      delivered: {
        title: 'تم التوصيل بنجاح',
        desc: 'سُلّم الطلب يداً بيد. شهية طيبة.',
      },
    },
    drawerTitleCart: 'سلة المشتريات',
    drawerTitleCheckout: 'إتمام الطلب بدون حساب',
    drawerTitleSuccess: 'تم تسجيل الطلب',
    emptyCartTitle: 'سلتك فارغة حالياً',
    emptyCartDesc: 'أضف خضروات طازجة، فواكه موسمية أو لحوماً حلال للطلب عبر واتساب.',
    browseMarketBtn: 'تصفح المنتجات',
    freeDeliveryProgress: 'متبقي {amount} للحصول على توصيل مجاني',
    freeDeliveryUnlocked: 'تهانينا! توصيل مجاني مفعّل (ابتداءً من {threshold})',
    subtotalLabel: 'المجموع الفرعي',
    deliveryFeeLabel: 'رسوم التوصيل',
    deliveryFreeLabel: 'مجاني',
    totalLabel: 'الإجمالي (د.م.)',
    proceedCheckoutBtn: 'اطلب بدون حساب',
    backToCartBtn: 'العودة للسلة',
    noAccountNotice: 'لا حاجة لتسجيل حساب. نستخدم بياناتك فقط لتوصيل الطلب وإرساله عبر واتساب.',
    fieldFullName: 'الاسم الكامل',
    fieldPhone: 'رقم الهاتف (واتساب)',
    fieldCity: 'المدينة',
    fieldNeighborhood: 'الحي',
    fieldAddress: 'العنوان الكامل',
    fieldSlot: 'موعد التوصيل',
    fieldPayment: 'طريقة الدفع عند الاستلام',
    fieldNotes: 'ملاحظات إضافية (اختياري)',
    fieldNotesPlaceholder: 'مثال: درجة نضج الأفوكادو، تقطيع خاص للحم…',
    merchantTargetLabel: 'سيُرسل الطلب عبر واتساب إلى:',
    merchantEditBtn: 'تغيير',
    merchantSaveBtn: 'حفظ',
    submitWhatsAppBtn: 'إرسال الطلب عبر واتساب',
    formValidationError: 'يرجى إدخال الاسم، رقم الهاتف، الحي والعنوان الكامل.',
    orderSuccessTitle: 'تم حفظ الطلب رقم {id}',
    orderSuccessDesc:
      'رسالة طلبك جاهزة للإرسال على واتساب، ويمكنك تتبع مراحل التوصيل من هنا مباشرة.',
    openWhatsAppNowBtn: 'إرسال عبر واتساب',
    trackOrderNowBtn: 'عرض التتبع المباشر',
    continueShoppingBtn: 'متابعة التسوق',
    receiptPreviewTitle: 'فاتورة مرئية جاهزة للإرسال',
    downloadReceiptPngBtn: 'صورة PNG',
    downloadReceiptPdfBtn: 'PDF / طباعة',
    shareReceiptImageBtn: 'إرسال الصورة عبر واتساب',
    shareImageUnsupportedHint:
      'مشاركة الصورة مباشرة متاحة على الهاتف (أندرويد / آيفون). على الحاسوب، استخدم زر « إرسال عبر واتساب ».',
    receiptHint:
      'اختر إرسال الفاتورة كصورة (على الهاتف) أو إرسال تفاصيل الطلب مباشرة عبر واتساب.',
    settingsModalTitle: 'رقم واتساب الخاص بالمتجر',
    settingsModalDesc:
      'أدخل رقم الواتساب الخاص بك (مغربي أو دولي) لاستقبال طلبات الزبائن مباشرة.',
    settingsWhatsAppLabel: 'رقم واتساب لاستلام الطلبات',
    settingsSaveBtn: 'حفظ الرقم',
    settingsCloseBtn: 'إغلاق',
    footerTagline: 'منتجات مغربية طازجة · توصيل مبرد طوال الأسبوع',
    footerWhatsAppPrefix: 'واتساب الطلبات:',
    footerCurrencyNote: 'جميع الأسعار معروضة بالدرهم المغربي (د.م. / DH).',
    adminNavBtn: 'الإدارة',
    adminTitle: 'لوحة إدارة المتجر',
    adminTabProducts: 'المنتجات',
    adminTabStore: 'إعدادات المتجر',
    adminAddProductBtn: 'إضافة منتج',
    adminEditProductTitle: 'تعديل المنتج',
    adminNewProductTitle: 'منتج جديد',
    adminResetCatalogBtn: 'استعادة الافتراضي',
    adminResetConfirmBtn: 'تأكيد الاستعادة؟',
    adminUploadPhotoBtn: 'رفع صورة من الجهاز',
    adminImageUrlLabel: 'أو رابط الصورة',
    adminClearImageBtn: 'حذف الصورة',
    adminNameFrLabel: 'الاسم (بالفرنسية)',
    adminNameArLabel: 'الاسم (بالعربية)',
    adminCategoryLabel: 'الفئة',
    adminBasePriceLabel: 'السعر الأساسي (د.م.)',
    adminVariantsTitle: 'الأوزان / الوحدات المتوفرة',
    adminAddVariantBtn: 'إضافة خيار',
    adminVariantFrLabel: 'الاسم فرنسي',
    adminVariantArLabel: 'الاسم عربي',
    adminVariantMultLabel: 'المعامل',
    adminVisibleLabel: 'ظاهر في المتجر',
    adminSaveProductBtn: 'حفظ المنتج',
    adminCancelBtn: 'إلغاء',
    adminStoreNameFrLabel: 'اسم المتجر (بالفرنسية)',
    adminStoreNameArLabel: 'اسم المتجر (بالعربية)',
    adminDeliveryFeeLabel: 'رسوم التوصيل (د.م.)',
    adminFreeThresholdLabel: 'توصيل مجاني ابتداءً من (د.م.)',
    adminStoreSavedMsg: 'تم حفظ الإعدادات',
    adminHiddenBadge: 'مخفي',
    adminBackToShopBtn: 'العودة للمتجر',
    adminLoginTitle: 'تسجيل دخول الإدارة',
    adminLoginDesc: 'سجّل الدخول بحساب Google الخاص بالمدير لتعديل المنتجات والأسعار ومتابعة طلبات الزبائن مباشرة.',
    adminGoogleLoginBtn: 'تسجيل الدخول عبر Google',
    adminLogoutBtn: 'تسجيل الخروج',
    adminUnauthorizedMsg: 'حساب Google هذا غير مصرح له بإدارة المتجر.',
    adminTabOrders: 'الطلبات',
    adminPublishCatalogBtn: 'نشر الكتالوج الافتراضي في السحابة',
    adminOrdersEmpty: 'لا توجد طلبات مسجلة في قاعدة البيانات حالياً.',
    adminAdvanceStageBtn: 'المرحلة التالية',
    adminSavingText: 'جارٍ الحفظ…',
    pwaInstallBtn: 'تثبيت التطبيق',
    pwaInstallIosBtn: 'تثبيت (iOS)',
    pwaIosTitle: 'التثبيت على iPhone / iPad',
    pwaIosStep1: 'اضغط على زر المشاركة في شريط متصفح Safari.',
    pwaIosStep2: 'مرّر للأسفل ثم اختر «إضافة إلى الشاشة الرئيسية».',
    pwaIosClose: 'إغلاق',
    pwaOfflineNotice: 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة.',
    cartScrollHint: 'اسحب للأسفل لعرض كل المنتجات',
    freeDeliveryBannerToast: 'تهانينا! حصلت على توصيل مجاني',
    cityGateTitle: 'اختر مدينتك للتوصيل',
    cityGateSubtitle:
      'حدّد مدينتك للدخول إلى المتجر وتعيين الموزّع المحلي ورقم الواتساب الخاص بمدينتك تلقائياً.',
    cityGateCourierReady: 'الموزّع: {name}',
    cityGateNoCourier: 'واتساب المتجر الرئيسي',
    cityGateChangeBtn: 'تغيير المدينة',
    cityGateAdminAccess: 'دخول الإدارة',
    cityGateCloseBtn: 'الإبقاء على المدينة الحالية',
    checkoutAssignedCourierLabel: 'الموزّع المعيّن تلقائياً لمدينة {city}',
    checkoutSelectCourierLabel: 'اختيار الموزّع',
    checkoutNoCourierForCity:
      'لا يوجد موزّع مخصص لمدينة {city} · سيتم الإرسال إلى واتساب المتجر الرئيسي',
    adminTabDelivery: 'المدن والموزعون',
    adminCitiesTitle: 'المدن المتاحة للتوصيل',
    adminCitiesDesc: 'أضف أو احذف المدن التي تظهر للزبائن عند فتح التطبيق لأول مرة.',
    adminCityNameFrLabel: 'اسم المدينة (فرنسي)',
    adminCityNameArLabel: 'اسم المدينة (عربي)',
    adminAddCityBtn: 'إضافة المدينة',
    adminCityMinOneError: 'يجب الإبقاء على مدينة واحدة على الأقل.',
    adminLivreursTitle: 'الموزعون وأرقام الواتساب حسب المدينة',
    adminLivreursDesc:
      'اربط كل موزّع ورقم الواتساب الخاص به بمدينته ليتم اختياره تلقائياً عند إتمام الطلب.',
    adminLivreurNameLabel: 'اسم الموزّع',
    adminLivreurWhatsAppLabel: 'رقم الواتساب',
    adminLivreurCityLabel: 'المدينة المخصصة',
    adminAddLivreurBtn: 'إضافة الموزّع',
    adminNoLivreursMsg: 'لا يوجد موزّعون مضافون حالياً. سيتم استخدام رقم واتساب المتجر الرئيسي.',
    adminLivreurCountLabel: '{count} موزّع',
    adminTabAnalytics: 'الإحصائيات',
    analyticsSubtitle: 'تحليل مباشر للطلبات، المداخيل، المدن، الموزعين والمنتجات الأكثر طلباً.',
    analyticsRangeAll: 'الكل',
    analyticsRangeToday: 'اليوم',
    analyticsRange7d: '7 أيام',
    analyticsRange30d: '30 يوماً',
    analyticsStatusAll: 'كل الحالات',
    analyticsExportCsv: 'تصدير CSV',
    analyticsKpiOrders: 'إجمالي الطلبات',
    analyticsKpiDeliveredRatio: '{delivered} مكتملة · {active} قيد التوصيل',
    analyticsKpiRevenue: 'إجمالي المداخيل',
    analyticsKpiFreeDeliveryCount: '{free} توصيل مجاني',
    analyticsKpiAvgOrder: 'متوسط قيمة الطلب',
    analyticsKpiItemsSold: 'الوحدات المباعة',
    analyticsDailyChartTitle: 'نشاط آخر 14 يوماً',
    analyticsByCityTitle: 'الطلبات حسب المدينة',
    analyticsByCourierTitle: 'الطلبات حسب الموزّع',
    analyticsByProductTitle: 'الطلبات حسب المنتج',
    analyticsByCategoryTitle: 'المبيعات حسب الفئة',
    analyticsByStatusTitle: 'توزيع حالات الطلبات',
    analyticsByPaymentTitle: 'طرق الدفع',
    analyticsBySlotTitle: 'فترات التوصيل',
    analyticsColCity: 'المدينة',
    analyticsColCourier: 'الموزّع',
    analyticsColProduct: 'المنتج',
    analyticsColOrders: 'الطلبات',
    analyticsColUnits: 'الكمية',
    analyticsColShare: 'النسبة',
    analyticsColRevenue: 'المداخيل',
    analyticsDeliveredLabel: 'مكتملة',
    analyticsActiveLabel: 'جارية',
    analyticsUnassignedCourier: 'المتجر الرئيسي',
    analyticsEmptyTitle: 'لا توجد طلبات حقيقية في هذه الفترة',
    analyticsEmptyDesc:
      'تعرض الإحصائيات طلبات الزبائن الحقيقية المسجلة في قاعدة البيانات فقط (بدون أي بيانات وهمية).',
    analyticsResetFilterBtn: 'عرض كل البيانات',
    analyticsSyncError: 'تعذر تحميل الطلبات المباشرة من قاعدة البيانات.',
    adminTabCategories: 'الفئات',
    adminCategoriesTitle: 'فئات المتجر',
    adminCategoriesDesc:
      'أضف، عدّل أو احذف الفئات وخصّص صورة كل فئة لتظهر في الشريط العلوي وتنظيم الصفحة الرئيسية.',
    adminCatNameFrLabel: 'اسم الفئة (فرنسي)',
    adminCatNameArLabel: 'اسم الفئة (عربي)',
    adminCatImageLabel: 'صورة مصغرة للفئة (صورة حقيقية)',
    adminAddCategoryBtn: 'إضافة الفئة',
    adminCatMinOneError: 'يجب الإبقاء على فئة واحدة على الأقل.',
    adminCatProductsCount: '{count} منتج',
    adminSiteIdentityTitle: 'الهوية، الألوان وشريط الإعلان',
    adminSiteColorLabel: 'اللون الرئيسي للموقع',
    adminSiteAnnouncementLabel: 'إظهار شريط الإعلان العلوي',
    adminSiteAnnouncementTextFr: 'نص الإعلان (فرنسي)',
    adminSiteAnnouncementTextAr: 'نص الإعلان (عربي)',
    adminSiteHeroSectionTitle: 'واجهة الترحيب الرئيسية',
    adminSiteShowHeroLabel: 'إظهار قسم الترحيب في الصفحة الرئيسية',
    adminSiteHeroEyebrowFr: 'العنوان الفرعي العلوي (فرنسي)',
    adminSiteHeroEyebrowAr: 'العنوان الفرعي العلوي (عربي)',
    adminSiteHeroTitleFr: 'العنوان الرئيسي للواجهة (فرنسي)',
    adminSiteHeroTitleAr: 'العنوان الرئيسي للواجهة (عربي)',
    adminSiteHeroSubtitleFr: 'الوصف المختصر للواجهة (فرنسي)',
    adminSiteHeroSubtitleAr: 'الوصف المختصر للواجهة (عربي)',
    adminSiteHeroCtaFr: 'نص زر التصفح (فرنسي)',
    adminSiteHeroCtaAr: 'نص زر التصفح (عربي)',
    adminSiteHeroImageLabel: 'الصورة الرئيسية للواجهة',
    adminSiteDeliverySectionTitle: 'واتساب وأسعار التوصيل',
    adminSiteFooterSectionTitle: 'تذييل الموقع (Footer)',
    adminSiteFooterTaglineFr: 'شعار التذييل (فرنسي)',
    adminSiteFooterTaglineAr: 'شعار التذييل (عربي)',
    adminSiteFooterNoteFr: 'ملاحظة أسفل الصفحة (فرنسي)',
    adminSiteFooterNoteAr: 'ملاحظة أسفل الصفحة (عربي)',
    adminSiteResetThemeBtn: 'استعادة القيم الافتراضية',
    categorySeeAll: 'عرض الكل',
    categoryItemCount: '{count} منتجات',
    categoryEmptyProducts: 'لا توجد منتجات متاحة في هذه الفئة حالياً.',
    adminOrderEditBtn: 'تعديل',
    adminOrderDeleteBtn: 'حذف',
    adminOrderDeleteConfirmBtn: 'تأكيد الحذف؟',
    adminEditOrderTitle: 'تعديل الطلب',
    adminSaveOrderBtn: 'حفظ التعديلات',
    adminOrderStatusLabel: 'حالة الطلب',
    adminOrderEtaLabel: 'الوقت المتوقع (دقيقة)',
    adminOrderItemsLabel: 'المنتجات المطلوبة',
    adminOrderAddItemBtn: 'إضافة منتج',
    adminOrderItemMinOneError: 'يجب أن يحتوي الطلب على منتج واحد على الأقل.',
  },
};
