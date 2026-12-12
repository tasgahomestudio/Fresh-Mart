import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_CATEGORIES, DEFAULT_CITIES, DEFAULT_LIVREURS, DEFAULT_STORE_SETTINGS } from '../data/translations';
import { CategoryConfig, CityConfig, LivreurConfig, Order, OrderStatus, Product, StoreSettings } from '../types';

export interface PublicOrderTracking {
  id: string;
  status: OrderStatus;
  city: string;
  deliverySlot: Order['deliverySlot'];
  totalMad: number;
  itemCount: number;
  courierName: string;
  estimatedMinutes: number;
  createdAt: string;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

const utf8Encoder = new TextEncoder();

function truncateUtf8(value: string, maxBytes: number): string {
  const trimmed = value.trim();
  if (!trimmed || maxBytes <= 0) return '';
  if (utf8Encoder.encode(trimmed).length <= maxBytes) return trimmed;

  let result = '';
  let byteCount = 0;
  for (const ch of trimmed) {
    const chBytes = utf8Encoder.encode(ch).length;
    if (byteCount + chBytes > maxBytes) break;
    result += ch;
    byteCount += chBytes;
  }
  return result.trim();
}

function sanitizeProductPayload(product: Product) {
  const safeCat = (product.category || 'vegetables').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'vegetables';
  const nameFr = truncateUtf8(product.nameFr, 120) || truncateUtf8(product.nameAr, 120) || 'Produit';
  const nameAr = truncateUtf8(product.nameAr, 120) || nameFr;
  const payload: Record<string, unknown> = {
    id: product.id.slice(0, 128),
    category: safeCat,
    nameFr,
    nameAr,
    basePriceMad: Math.max(0, Math.min(100000, Number(product.basePriceMad) || 0)),
    variants: product.variants.slice(0, 10).map((v) => ({
      id: truncateUtf8(v.id, 40) || '1kg',
      labelFr: truncateUtf8(v.labelFr, 40) || '1 kg',
      labelAr: truncateUtf8(v.labelAr, 40) || '1 كغ',
      multiplier: Number(v.multiplier) > 0 ? Number(v.multiplier) : 1,
    })),
    hidden: Boolean(product.hidden),
    updatedAt: serverTimestamp(),
  };

  if (product.originFr?.trim()) payload.originFr = truncateUtf8(product.originFr, 120);
  if (product.originAr?.trim()) payload.originAr = truncateUtf8(product.originAr, 120);
  if (product.descriptionFr?.trim()) {
    payload.descriptionFr = truncateUtf8(product.descriptionFr, 400);
  }
  if (product.descriptionAr?.trim()) {
    payload.descriptionAr = truncateUtf8(product.descriptionAr, 400);
  }
  if (product.unitSuffixFr?.trim()) {
    payload.unitSuffixFr = truncateUtf8(product.unitSuffixFr, 30);
  }
  if (product.unitSuffixAr?.trim()) {
    payload.unitSuffixAr = truncateUtf8(product.unitSuffixAr, 30);
  }
  if (product.imageSrc?.trim()) {
    payload.imageSrc = product.imageSrc.trim().slice(0, 350000);
  }
  if (product.svgKind?.trim()) {
    payload.svgKind = truncateUtf8(product.svgKind, 30);
  }
  if (product.availabilityFr?.trim()) {
    payload.availabilityFr = truncateUtf8(product.availabilityFr, 60);
  }
  if (product.availabilityAr?.trim()) {
    payload.availabilityAr = truncateUtf8(product.availabilityAr, 60);
  }

  return payload;
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (email?.toLowerCase() === 'tasgahomestudio@gmail.com' && emailVerified) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeVisibleProducts(
  onData: (products: Product[], hasCloudDocs: boolean) => void,
  onError: (err: unknown) => void
) {
  const path = 'products';
  const q = query(
    collection(db, path),
    where('hidden', '==', false),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Product);
      onData(items, !snapshot.empty);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllProductsAdmin(
  onData: (products: Product[], hasCloudDocs: boolean) => void,
  onError: (err: unknown) => void
) {
  const path = 'products';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Product);
      onData(items, !snapshot.empty);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function sanitizeCitiesList(cities: CityConfig[]): CityConfig[] {
  const cleaned = (cities || [])
    .filter((c) => c && (c.nameFr?.trim() || c.nameAr?.trim()))
    .slice(0, 40)
    .map((c, idx) => {
      const nameFr = truncateUtf8(c.nameFr || c.nameAr || `Ville ${idx + 1}`, 60) || `Ville ${idx + 1}`;
      const nameAr = truncateUtf8(c.nameAr || nameFr, 60) || nameFr;
      const id = truncateUtf8(c.id || nameFr, 60) || `city-${idx + 1}`;
      return { id, nameFr, nameAr };
    });
  return cleaned.length > 0 ? cleaned : DEFAULT_CITIES;
}

function sanitizeLivreursList(livreurs: LivreurConfig[]): LivreurConfig[] {
  return (livreurs || [])
    .filter((l) => l && l.name?.trim() && l.whatsapp?.trim().length >= 6 && l.cityId?.trim())
    .slice(0, 60)
    .map((l, idx) => {
      const whatsapp = truncateUtf8(l.whatsapp, 32);
      return {
        id: truncateUtf8(l.id || `liv-${idx + 1}`, 64) || `liv-${idx + 1}`,
        name: truncateUtf8(l.name, 80) || `Livreur ${idx + 1}`,
        whatsapp: whatsapp.length >= 6 ? whatsapp : '+212 600 123 456',
        cityId: truncateUtf8(l.cityId, 60) || 'Casablanca',
      };
    });
}

function sanitizeCategoryId(raw: string, idx: number): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  if (cleaned && /^[a-zA-Z0-9_-]+$/.test(cleaned)) return cleaned;
  return `cat-${idx + 1}-${Date.now().toString().slice(-4)}`;
}

function sanitizeCategoriesList(categories: CategoryConfig[] | undefined): CategoryConfig[] {
  const seen = new Set<string>();
  const cleaned = (categories || [])
    .filter((c) => c && (c.nameFr?.trim() || c.nameAr?.trim()))
    .slice(0, 30)
    .map((c, idx) => {
      const nameFr =
        truncateUtf8(c.nameFr || c.nameAr || `Catégorie ${idx + 1}`, 80) ||
        `Catégorie ${idx + 1}`;
      const nameAr = truncateUtf8(c.nameAr || nameFr, 80) || nameFr;
      let id = sanitizeCategoryId(c.id || nameFr, idx);
      while (seen.has(id) || id === 'all' || id === 'favorites') {
        id = `${id.slice(0, 48)}-${idx + 1}`;
      }
      seen.add(id);
      const item: CategoryConfig = { id, nameFr, nameAr };
      const cleanImg = c.imageSrc?.trim();
      if (cleanImg) {
        const boundedImg = truncateUtf8(cleanImg, 250000);
        if (boundedImg) item.imageSrc = boundedImg;
      }
      return item;
    });
  return cleaned.length > 0 ? cleaned : DEFAULT_CATEGORIES;
}

function sanitizeHexColor(raw?: string): string {
  if (!raw) return DEFAULT_STORE_SETTINGS.accentColor || '#1B4D3E';
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : '#1B4D3E';
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings | null) => void,
  onError: (err: unknown) => void
) {
  const path = 'settings/store';
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      const cities: CityConfig[] = Array.isArray(data.cities)
        ? data.cities
            .filter((c): c is CityConfig => Boolean(c && typeof c === 'object' && c.id))
            .map((c) => ({
              id: String(c.id),
              nameFr: String(c.nameFr || c.id),
              nameAr: String(c.nameAr || c.nameFr || c.id),
            }))
        : DEFAULT_CITIES;

      const livreurs: LivreurConfig[] = Array.isArray(data.livreurs)
        ? data.livreurs
            .filter((l): l is LivreurConfig => Boolean(l && typeof l === 'object' && l.id))
            .map((l) => ({
              id: String(l.id),
              name: String(l.name || ''),
              whatsapp: String(l.whatsapp || ''),
              cityId: String(l.cityId || ''),
            }))
        : DEFAULT_LIVREURS;

      const categories: CategoryConfig[] = Array.isArray(data.categories)
        ? data.categories
            .filter((c): c is CategoryConfig => Boolean(c && typeof c === 'object' && c.id))
            .map((c) => ({
              id: String(c.id),
              nameFr: String(c.nameFr || c.id),
              nameAr: String(c.nameAr || c.nameFr || c.id),
              imageSrc: c.imageSrc ? String(c.imageSrc) : undefined,
            }))
        : DEFAULT_CATEGORIES;

      onData({
        brandNameFr:
          String(data.brandNameFr || DEFAULT_STORE_SETTINGS.brandNameFr)
            .replace(/\.ma(?=\s|$)/gi, '')
            .trim() || DEFAULT_STORE_SETTINGS.brandNameFr,
        brandNameAr:
          String(data.brandNameAr || DEFAULT_STORE_SETTINGS.brandNameAr)
            .replace(/\.ma(?=\s|$)/gi, '')
            .trim() || DEFAULT_STORE_SETTINGS.brandNameAr,
        merchantWhatsApp: String(data.merchantWhatsApp || DEFAULT_STORE_SETTINGS.merchantWhatsApp),
        deliveryFeeMad: Number(data.deliveryFeeMad ?? DEFAULT_STORE_SETTINGS.deliveryFeeMad),
        freeDeliveryThresholdMad: Number(
          data.freeDeliveryThresholdMad ?? DEFAULT_STORE_SETTINGS.freeDeliveryThresholdMad
        ),
        cities: cities.length > 0 ? cities : DEFAULT_CITIES,
        livreurs,
        categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
        accentColor: sanitizeHexColor(data.accentColor ? String(data.accentColor) : undefined),
        showAnnouncement:
          typeof data.showAnnouncement === 'boolean'
            ? data.showAnnouncement
            : DEFAULT_STORE_SETTINGS.showAnnouncement,
        announcementFr:
          data.announcementFr !== undefined
            ? String(data.announcementFr)
            : DEFAULT_STORE_SETTINGS.announcementFr,
        announcementAr:
          data.announcementAr !== undefined
            ? String(data.announcementAr)
            : DEFAULT_STORE_SETTINGS.announcementAr,
        showHero:
          typeof data.showHero === 'boolean' ? data.showHero : DEFAULT_STORE_SETTINGS.showHero,
        heroEyebrowFr:
          data.heroEyebrowFr !== undefined
            ? String(data.heroEyebrowFr)
            : DEFAULT_STORE_SETTINGS.heroEyebrowFr,
        heroEyebrowAr:
          data.heroEyebrowAr !== undefined
            ? String(data.heroEyebrowAr)
            : DEFAULT_STORE_SETTINGS.heroEyebrowAr,
        heroTitleFr:
          data.heroTitleFr !== undefined
            ? String(data.heroTitleFr)
            : DEFAULT_STORE_SETTINGS.heroTitleFr,
        heroTitleAr:
          data.heroTitleAr !== undefined
            ? String(data.heroTitleAr)
            : DEFAULT_STORE_SETTINGS.heroTitleAr,
        heroSubtitleFr:
          data.heroSubtitleFr !== undefined
            ? String(data.heroSubtitleFr)
            : DEFAULT_STORE_SETTINGS.heroSubtitleFr,
        heroSubtitleAr:
          data.heroSubtitleAr !== undefined
            ? String(data.heroSubtitleAr)
            : DEFAULT_STORE_SETTINGS.heroSubtitleAr,
        heroCtaFr:
          data.heroCtaFr !== undefined ? String(data.heroCtaFr) : DEFAULT_STORE_SETTINGS.heroCtaFr,
        heroCtaAr:
          data.heroCtaAr !== undefined ? String(data.heroCtaAr) : DEFAULT_STORE_SETTINGS.heroCtaAr,
        heroImageSrc:
          data.heroImageSrc !== undefined
            ? String(data.heroImageSrc)
            : DEFAULT_STORE_SETTINGS.heroImageSrc,
        footerTaglineFr:
          data.footerTaglineFr !== undefined
            ? String(data.footerTaglineFr)
            : DEFAULT_STORE_SETTINGS.footerTaglineFr,
        footerTaglineAr:
          data.footerTaglineAr !== undefined
            ? String(data.footerTaglineAr)
            : DEFAULT_STORE_SETTINGS.footerTaglineAr,
        footerNoteFr:
          data.footerNoteFr !== undefined
            ? String(data.footerNoteFr)
            : DEFAULT_STORE_SETTINGS.footerNoteFr,
        footerNoteAr:
          data.footerNoteAr !== undefined
            ? String(data.footerNoteAr)
            : DEFAULT_STORE_SETTINGS.footerNoteAr,
      });
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveProductToFirestore(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), sanitizeProductPayload(product));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildStoreSettingsPayload(settings: StoreSettings) {
  const cleanPhone = truncateUtf8(settings.merchantWhatsApp || '', 30);
  const payload: Record<string, unknown> = {
    brandNameFr:
      truncateUtf8((settings.brandNameFr || '').replace(/\.ma(?=\s|$)/gi, '').trim(), 80) ||
      'GoMarket',
    brandNameAr:
      truncateUtf8((settings.brandNameAr || '').replace(/\.ma(?=\s|$)/gi, '').trim(), 80) ||
      'جو ماركت',
    merchantWhatsApp:
      cleanPhone.length >= 6 && utf8Encoder.encode(cleanPhone).length >= 6
        ? cleanPhone
        : '+212 600 123 456',
    deliveryFeeMad: Math.max(
      0,
      Math.min(1000, Number.isFinite(Number(settings.deliveryFeeMad)) ? Number(settings.deliveryFeeMad) : 0)
    ),
    freeDeliveryThresholdMad: Math.max(
      0,
      Math.min(
        100000,
        Number.isFinite(Number(settings.freeDeliveryThresholdMad))
          ? Number(settings.freeDeliveryThresholdMad)
          : 0
      )
    ),
    cities: sanitizeCitiesList(settings.cities),
    livreurs: sanitizeLivreursList(settings.livreurs),
    categories: sanitizeCategoriesList(settings.categories),
    accentColor: sanitizeHexColor(settings.accentColor),
    showAnnouncement: Boolean(settings.showAnnouncement ?? true),
    showHero: Boolean(settings.showHero ?? true),
    updatedAt: serverTimestamp(),
  };

  if (settings.announcementFr !== undefined) {
    payload.announcementFr = truncateUtf8(settings.announcementFr, 160);
  }
  if (settings.announcementAr !== undefined) {
    payload.announcementAr = truncateUtf8(settings.announcementAr, 160);
  }
  if (settings.heroEyebrowFr !== undefined) {
    payload.heroEyebrowFr = truncateUtf8(settings.heroEyebrowFr, 120);
  }
  if (settings.heroEyebrowAr !== undefined) {
    payload.heroEyebrowAr = truncateUtf8(settings.heroEyebrowAr, 120);
  }
  if (settings.heroTitleFr !== undefined) {
    payload.heroTitleFr = truncateUtf8(settings.heroTitleFr, 160);
  }
  if (settings.heroTitleAr !== undefined) {
    payload.heroTitleAr = truncateUtf8(settings.heroTitleAr, 160);
  }
  if (settings.heroSubtitleFr !== undefined) {
    payload.heroSubtitleFr = truncateUtf8(settings.heroSubtitleFr, 360);
  }
  if (settings.heroSubtitleAr !== undefined) {
    payload.heroSubtitleAr = truncateUtf8(settings.heroSubtitleAr, 360);
  }
  if (settings.heroCtaFr !== undefined) {
    payload.heroCtaFr = truncateUtf8(settings.heroCtaFr, 60);
  }
  if (settings.heroCtaAr !== undefined) {
    payload.heroCtaAr = truncateUtf8(settings.heroCtaAr, 60);
  }
  if (settings.heroImageSrc?.trim()) {
    const boundedHero = truncateUtf8(settings.heroImageSrc, 450000);
    if (boundedHero) payload.heroImageSrc = boundedHero;
  }
  if (settings.footerTaglineFr !== undefined) {
    payload.footerTaglineFr = truncateUtf8(settings.footerTaglineFr, 160);
  }
  if (settings.footerTaglineAr !== undefined) {
    payload.footerTaglineAr = truncateUtf8(settings.footerTaglineAr, 160);
  }
  if (settings.footerNoteFr !== undefined) {
    payload.footerNoteFr = truncateUtf8(settings.footerNoteFr, 160);
  }
  if (settings.footerNoteAr !== undefined) {
    payload.footerNoteAr = truncateUtf8(settings.footerNoteAr, 160);
  }

  return payload;
}

const ALLOWED_STORE_SETTINGS_KEYS = new Set([
  'brandNameFr',
  'brandNameAr',
  'merchantWhatsApp',
  'deliveryFeeMad',
  'freeDeliveryThresholdMad',
  'cities',
  'livreurs',
  'categories',
  'accentColor',
  'showAnnouncement',
  'announcementFr',
  'announcementAr',
  'showHero',
  'heroEyebrowFr',
  'heroEyebrowAr',
  'heroTitleFr',
  'heroTitleAr',
  'heroSubtitleFr',
  'heroSubtitleAr',
  'heroCtaFr',
  'heroCtaAr',
  'heroImageSrc',
  'footerTaglineFr',
  'footerTaglineAr',
  'footerNoteFr',
  'footerNoteAr',
  'updatedAt',
]);

const REQUIRED_STORE_SETTINGS_KEYS = [
  'brandNameFr',
  'brandNameAr',
  'merchantWhatsApp',
  'deliveryFeeMad',
  'freeDeliveryThresholdMad',
  'updatedAt',
] as const;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function isBoundedString(val: unknown, min: number, max: number): boolean {
  return typeof val === 'string' && val.length >= min && val.length <= max;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  if (typeof code === 'string' && code.includes('permission-denied')) return true;
  const msg = (err as { message?: unknown }).message;
  return typeof msg === 'string' && msg.toLowerCase().includes('missing or insufficient permissions');
}

export function validateStoreSettingsPayloadForRules(payload: Record<string, unknown>): string | null {
  for (const requiredKey of REQUIRED_STORE_SETTINGS_KEYS) {
    if (!(requiredKey in payload)) return `Missing required key: ${requiredKey}`;
  }
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_STORE_SETTINGS_KEYS.has(key)) return `Unexpected key: ${key}`;
  }
  if (!isBoundedString(payload.brandNameFr, 1, 80)) {
    return 'Invalid brandNameFr (1-80 characters)';
  }
  if (!isBoundedString(payload.brandNameAr, 1, 80)) {
    return 'Invalid brandNameAr (1-80 characters)';
  }
  if (!isBoundedString(payload.merchantWhatsApp, 6, 30)) {
    return 'Invalid merchantWhatsApp (6-30 characters)';
  }
  if (
    typeof payload.deliveryFeeMad !== 'number' ||
    !Number.isFinite(payload.deliveryFeeMad) ||
    payload.deliveryFeeMad < 0 ||
    payload.deliveryFeeMad > 1000
  ) {
    return 'Invalid deliveryFeeMad (0-1000)';
  }
  if (
    typeof payload.freeDeliveryThresholdMad !== 'number' ||
    !Number.isFinite(payload.freeDeliveryThresholdMad) ||
    payload.freeDeliveryThresholdMad < 0 ||
    payload.freeDeliveryThresholdMad > 100000
  ) {
    return 'Invalid freeDeliveryThresholdMad (0-100000)';
  }
  if ('accentColor' in payload && !isBoundedString(payload.accentColor, 0, 20)) {
    return 'Invalid accentColor';
  }
  if ('showAnnouncement' in payload && typeof payload.showAnnouncement !== 'boolean') {
    return 'Invalid showAnnouncement';
  }
  if ('announcementFr' in payload && !isBoundedString(payload.announcementFr, 0, 160)) {
    return 'Invalid announcementFr (max 160 characters)';
  }
  if ('announcementAr' in payload && !isBoundedString(payload.announcementAr, 0, 160)) {
    return 'Invalid announcementAr (max 160 characters)';
  }
  if ('showHero' in payload && typeof payload.showHero !== 'boolean') {
    return 'Invalid showHero';
  }
  if ('heroEyebrowFr' in payload && !isBoundedString(payload.heroEyebrowFr, 0, 120)) {
    return 'Invalid heroEyebrowFr (max 120 characters)';
  }
  if ('heroEyebrowAr' in payload && !isBoundedString(payload.heroEyebrowAr, 0, 120)) {
    return 'Invalid heroEyebrowAr (max 120 characters)';
  }
  if ('heroTitleFr' in payload && !isBoundedString(payload.heroTitleFr, 0, 160)) {
    return 'Invalid heroTitleFr (max 160 characters)';
  }
  if ('heroTitleAr' in payload && !isBoundedString(payload.heroTitleAr, 0, 160)) {
    return 'Invalid heroTitleAr (max 160 characters)';
  }
  if ('heroSubtitleFr' in payload && !isBoundedString(payload.heroSubtitleFr, 0, 360)) {
    return 'Invalid heroSubtitleFr (max 360 characters)';
  }
  if ('heroSubtitleAr' in payload && !isBoundedString(payload.heroSubtitleAr, 0, 360)) {
    return 'Invalid heroSubtitleAr (max 360 characters)';
  }
  if ('heroCtaFr' in payload && !isBoundedString(payload.heroCtaFr, 0, 60)) {
    return 'Invalid heroCtaFr (max 60 characters)';
  }
  if ('heroCtaAr' in payload && !isBoundedString(payload.heroCtaAr, 0, 60)) {
    return 'Invalid heroCtaAr (max 60 characters)';
  }
  if ('heroImageSrc' in payload && !isBoundedString(payload.heroImageSrc, 0, 450000)) {
    return 'heroImageSrc exceeds 450000 characters';
  }
  if ('footerTaglineFr' in payload && !isBoundedString(payload.footerTaglineFr, 0, 160)) {
    return 'Invalid footerTaglineFr (max 160 characters)';
  }
  if ('footerTaglineAr' in payload && !isBoundedString(payload.footerTaglineAr, 0, 160)) {
    return 'Invalid footerTaglineAr (max 160 characters)';
  }
  if ('footerNoteFr' in payload && !isBoundedString(payload.footerNoteFr, 0, 160)) {
    return 'Invalid footerNoteFr (max 160 characters)';
  }
  if ('footerNoteAr' in payload && !isBoundedString(payload.footerNoteAr, 0, 160)) {
    return 'Invalid footerNoteAr (max 160 characters)';
  }
  if ('cities' in payload) {
    if (
      !Array.isArray(payload.cities) ||
      payload.cities.length < 1 ||
      payload.cities.length > 40 ||
      !isPlainRecord(payload.cities[0])
    ) {
      return 'Invalid cities list (1-40 items required)';
    }
  }
  if ('livreurs' in payload) {
    if (
      !Array.isArray(payload.livreurs) ||
      payload.livreurs.length > 60 ||
      (payload.livreurs.length > 0 && !isPlainRecord(payload.livreurs[0]))
    ) {
      return 'Invalid livreurs list (max 60 items)';
    }
  }
  if ('categories' in payload) {
    if (
      !Array.isArray(payload.categories) ||
      payload.categories.length < 1 ||
      payload.categories.length > 30 ||
      !isPlainRecord(payload.categories[0])
    ) {
      return 'Invalid categories list (1-30 items required)';
    }
    for (const cat of payload.categories) {
      if (!isPlainRecord(cat)) return 'Invalid category entry';
      if (typeof cat.id !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(cat.id)) {
        return `Invalid category id: ${String(cat.id)}`;
      }
      if (typeof cat.imageSrc === 'string' && cat.imageSrc.length > 250000) {
        return 'Category imageSrc exceeds 250000 characters';
      }
    }
  }
  const estBytes = utf8Encoder.encode(
    JSON.stringify({ ...payload, updatedAt: '2026-01-01T00:00:00.000Z' })
  ).length;
  if (estBytes > 950000) {
    return `Store settings document too large (${Math.round(estBytes / 1024)} KB). Reduce image sizes.`;
  }
  return null;
}

export async function saveStoreSettingsToFirestore(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Admin session expired. Please sign in with Google again.');
  }
  const payload = buildStoreSettingsPayload(settings);
  const validationError = validateStoreSettingsPayloadForRules(payload);
  if (validationError) {
    throw new Error(validationError);
  }
  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      try {
        await currentUser.getIdToken(true);
        await setDoc(doc(db, 'settings', 'store'), payload);
        return;
      } catch (retryError) {
        error = retryError;
      }
    }
    try {
      const tokenRes = await currentUser.getIdTokenResult();
      const diag = {
        keys: Object.keys(payload),
        heroImageLen: typeof payload.heroImageSrc === 'string' ? payload.heroImageSrc.length : 0,
        categoriesCount: Array.isArray(payload.categories) ? payload.categories.length : 0,
        firstCategoryId:
          Array.isArray(payload.categories) && payload.categories[0]
            ? (payload.categories[0] as CategoryConfig).id
            : null,
        citiesCount: Array.isArray(payload.cities) ? payload.cities.length : 0,
        livreursCount: Array.isArray(payload.livreurs) ? payload.livreurs.length : 0,
        tokenSignInProvider: tokenRes.signInProvider || null,
        tokenHasEmail: typeof tokenRes.claims?.email === 'string',
        tokenEmailVerified: tokenRes.claims?.email_verified ?? null,
      };
      console.error('Store settings write diagnostic:', JSON.stringify(diag));
    } catch {
      // Ignore diagnostic failure
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedCatalogAndSettingsToFirestore(
  products: Product[],
  settings: StoreSettings
): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of products.slice(0, 50)) {
      batch.set(doc(db, 'products', product.id), sanitizeProductPayload(product));
    }
    batch.set(doc(db, 'settings', 'store'), buildStoreSettingsPayload(settings));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createOrderInFirestore(order: Order): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    const cleanItems = order.items.slice(0, 50).map((item) => {
      const cleanItem: Record<string, unknown> = {
        productId: String(item.productId || 'item').slice(0, 128),
        nameFr: truncateUtf8(String(item.nameFr || 'Produit'), 120) || 'Produit',
        nameAr: truncateUtf8(String(item.nameAr || 'منتج'), 120) || 'منتج',
        variantLabelFr: truncateUtf8(String(item.variantLabelFr || '1 kg'), 40) || '1 kg',
        variantLabelAr: truncateUtf8(String(item.variantLabelAr || '1 كغ'), 40) || '1 كغ',
        unitPriceMad: Math.max(0, Number(item.unitPriceMad) || 0),
        quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
        lineTotalMad: Math.max(0, Number(item.lineTotalMad) || 0),
      };
      if (item.imageSrc && !item.imageSrc.startsWith('data:') && item.imageSrc.length <= 512) {
        cleanItem.imageSrc = item.imageSrc;
      }
      if (item.svgKind) {
        cleanItem.svgKind = item.svgKind;
      }
      return cleanItem;
    });

    if (cleanItems.length === 0) return;

    const itemCount = cleanItems.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    const cleanCity = truncateUtf8(order.city || 'Casablanca', 60) || 'Casablanca';
    const rawPhone = truncateUtf8(order.customerPhone || '', 32);
    const cleanPhone = rawPhone.length >= 5 ? rawPhone : `${rawPhone}00000`.slice(0, 5);
    const cleanSubtotal = Math.max(0, Math.min(500000, Number(order.subtotalMad) || 0));
    const cleanDeliveryFee = Math.max(0, Math.min(1000, Number(order.deliveryFeeMad) || 0));
    const cleanTotal = Math.max(0, Math.min(501000, Number(order.totalMad) || cleanSubtotal + cleanDeliveryFee));
    const cleanEta = Math.max(0, Math.min(1440, Math.round(Number(order.estimatedMinutes) || 45)));
    const cleanCourierName = truncateUtf8(order.courierName || '', 80);

    const orderPayload: Record<string, unknown> = {
      id: order.id,
      status: 'confirmed',
      customerName: truncateUtf8(order.customerName || 'Client', 120) || 'Client',
      customerPhone: cleanPhone,
      city: cleanCity,
      neighborhood: truncateUtf8(order.neighborhood || '-', 100) || '-',
      address: truncateUtf8(order.address || '-', 240) || '-',
      deliverySlot: order.deliverySlot,
      paymentMethod: order.paymentMethod,
      items: cleanItems,
      subtotalMad: cleanSubtotal,
      deliveryFeeMad: cleanDeliveryFee,
      totalMad: cleanTotal,
      lang: order.lang,
      courierName: cleanCourierName,
      courierPhone: truncateUtf8(order.courierPhone || '', 32),
      estimatedMinutes: cleanEta,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.notes?.trim()) {
      orderPayload.notes = truncateUtf8(order.notes, 400);
    }

    batch.set(doc(db, 'orders', order.id), orderPayload);
    batch.set(doc(db, 'order_tracking', order.id), {
      id: order.id,
      status: 'confirmed',
      city: cleanCity,
      deliverySlot: order.deliverySlot,
      totalMad: cleanTotal,
      itemCount: Math.max(1, Math.min(500, itemCount)),
      courierName: cleanCourierName,
      estimatedMinutes: cleanEta,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrderTrackingById(
  orderId: string
): Promise<PublicOrderTracking | null> {
  const cleanId = orderId.trim().toUpperCase();
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(cleanId)) return null;
  const path = `order_tracking/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: String(d.id || cleanId),
      status: d.status as OrderStatus,
      city: String(d.city || ''),
      deliverySlot: d.deliverySlot,
      totalMad: Number(d.totalMad || 0),
      itemCount: Number(d.itemCount || 1),
      courierName: String(d.courierName || ''),
      estimatedMinutes: Number(d.estimatedMinutes ?? 30),
      createdAt: timestampToIso(d.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeOrderTrackingById(
  orderId: string,
  onData: (tracking: PublicOrderTracking | null) => void,
  onError: (err: unknown) => void
) {
  const cleanId = orderId.trim().toUpperCase();
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(cleanId)) {
    return () => {};
  }
  const path = `order_tracking/${cleanId}`;
  return onSnapshot(
    doc(db, 'order_tracking', cleanId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        id: String(d.id || cleanId),
        status: d.status as OrderStatus,
        city: String(d.city || ''),
        deliverySlot: d.deliverySlot,
        totalMad: Number(d.totalMad || 0),
        itemCount: Number(d.itemCount || 1),
        courierName: String(d.courierName || ''),
        estimatedMinutes: Number(d.estimatedMinutes ?? 30),
        createdAt: timestampToIso(d.createdAt),
      });
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeOrdersAdmin(
  onData: (orders: Order[]) => void,
  onError: (err: unknown) => void
) {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Order),
          id: String(data.id || d.id),
          city: String(data.city || ''),
          courierName: String(data.courierName || ''),
          courierPhone: String(data.courierPhone || ''),
          subtotalMad: Number(data.subtotalMad || 0),
          deliveryFeeMad: Number(data.deliveryFeeMad || 0),
          totalMad: Number(data.totalMad || 0),
          items: Array.isArray(data.items) ? data.items : [],
          createdAt: timestampToIso(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      console.error('Firestore orders subscription error:', error);
      onError(error);
    }
  );
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  nextStatus: OrderStatus,
  nextEta: number
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderId), {
      status: nextStatus,
      estimatedMinutes: nextEta,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'order_tracking', orderId), {
      status: nextStatus,
      estimatedMinutes: nextEta,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderInFirestore(order: Order): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const cleanItems = order.items.slice(0, 50).map((item) => {
      const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
      const unitPrice = Math.max(0, Number(item.unitPriceMad) || 0);
      const cleanItem: Record<string, unknown> = {
        productId: String(item.productId || 'item').slice(0, 128),
        nameFr: truncateUtf8(String(item.nameFr || 'Produit'), 120) || 'Produit',
        nameAr: truncateUtf8(String(item.nameAr || 'منتج'), 120) || 'منتج',
        variantLabelFr: truncateUtf8(String(item.variantLabelFr || '1 kg'), 40) || '1 kg',
        variantLabelAr: truncateUtf8(String(item.variantLabelAr || '1 كغ'), 40) || '1 كغ',
        unitPriceMad: unitPrice,
        quantity: qty,
        lineTotalMad: Number((unitPrice * qty).toFixed(2)),
      };
      if (item.imageSrc && !item.imageSrc.startsWith('data:') && item.imageSrc.length <= 512) {
        cleanItem.imageSrc = item.imageSrc;
      }
      if (item.svgKind) {
        cleanItem.svgKind = item.svgKind;
      }
      return cleanItem;
    });

    if (cleanItems.length === 0) return;

    const itemCount = cleanItems.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    const cleanSubtotal = Math.max(
      0,
      Math.min(
        500000,
        Number(
          cleanItems.reduce((sum, item) => sum + Number(item.lineTotalMad || 0), 0).toFixed(2)
        )
      )
    );
    const cleanDeliveryFee = Math.max(0, Math.min(1000, Number(order.deliveryFeeMad) || 0));
    const cleanTotal = Math.max(
      0,
      Math.min(501000, Number((cleanSubtotal + cleanDeliveryFee).toFixed(2)))
    );
    const cleanCity = truncateUtf8(order.city || 'Casablanca', 60) || 'Casablanca';
    const rawPhone = truncateUtf8(order.customerPhone || '', 32);
    const cleanPhone = rawPhone.length >= 5 ? rawPhone : `${rawPhone}00000`.slice(0, 5);
    const cleanEta = Math.max(0, Math.min(1440, Math.round(Number(order.estimatedMinutes) || 0)));
    const cleanCourierName = truncateUtf8(order.courierName || '', 80);

    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: order.status,
      customerName: truncateUtf8(order.customerName || 'Client', 120) || 'Client',
      customerPhone: cleanPhone,
      city: cleanCity,
      neighborhood: truncateUtf8(order.neighborhood || '-', 100) || '-',
      address: truncateUtf8(order.address || '-', 240) || '-',
      deliverySlot: order.deliverySlot,
      paymentMethod: order.paymentMethod,
      notes: truncateUtf8(order.notes || '', 400),
      items: cleanItems,
      subtotalMad: cleanSubtotal,
      deliveryFeeMad: cleanDeliveryFee,
      totalMad: cleanTotal,
      courierName: cleanCourierName,
      courierPhone: truncateUtf8(order.courierPhone || '', 32),
      estimatedMinutes: cleanEta,
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'order_tracking', order.id), {
      status: order.status,
      city: cleanCity,
      deliverySlot: order.deliverySlot,
      totalMad: cleanTotal,
      itemCount: Math.max(1, Math.min(500, itemCount)),
      courierName: cleanCourierName,
      estimatedMinutes: cleanEta,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'orders', orderId));
    batch.delete(doc(db, 'order_tracking', orderId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
