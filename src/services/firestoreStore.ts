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
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_CITIES, DEFAULT_LIVREURS } from '../data/translations';
import { CityConfig, LivreurConfig, Order, OrderStatus, Product, StoreSettings } from '../types';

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

function sanitizeProductPayload(product: Product) {
  const payload: Record<string, unknown> = {
    id: product.id.slice(0, 128),
    category: product.category,
    nameFr: product.nameFr.trim().slice(0, 120),
    nameAr: product.nameAr.trim().slice(0, 120),
    basePriceMad: Math.max(0, Math.min(100000, Number(product.basePriceMad) || 0)),
    variants: product.variants.slice(0, 10).map((v) => ({
      id: v.id.slice(0, 40),
      labelFr: v.labelFr.slice(0, 40),
      labelAr: v.labelAr.slice(0, 40),
      multiplier: Number(v.multiplier) > 0 ? Number(v.multiplier) : 1,
    })),
    hidden: Boolean(product.hidden),
    updatedAt: serverTimestamp(),
  };

  if (product.originFr?.trim()) payload.originFr = product.originFr.trim().slice(0, 120);
  if (product.originAr?.trim()) payload.originAr = product.originAr.trim().slice(0, 120);
  if (product.descriptionFr?.trim()) {
    payload.descriptionFr = product.descriptionFr.trim().slice(0, 400);
  }
  if (product.descriptionAr?.trim()) {
    payload.descriptionAr = product.descriptionAr.trim().slice(0, 400);
  }
  if (product.unitSuffixFr?.trim()) {
    payload.unitSuffixFr = product.unitSuffixFr.trim().slice(0, 30);
  }
  if (product.unitSuffixAr?.trim()) {
    payload.unitSuffixAr = product.unitSuffixAr.trim().slice(0, 30);
  }
  if (product.imageSrc?.trim()) {
    payload.imageSrc = product.imageSrc.trim().slice(0, 350000);
  }
  if (product.svgKind?.trim()) {
    payload.svgKind = product.svgKind.trim().slice(0, 30);
  }
  if (product.availabilityFr?.trim()) {
    payload.availabilityFr = product.availabilityFr.trim().slice(0, 60);
  }
  if (product.availabilityAr?.trim()) {
    payload.availabilityAr = product.availabilityAr.trim().slice(0, 60);
  }

  return payload;
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (email === 'tasgahomestudio@gmail.com' && emailVerified) {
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
      const nameFr = (c.nameFr || c.nameAr || `Ville ${idx + 1}`).trim().slice(0, 60);
      const nameAr = (c.nameAr || nameFr).trim().slice(0, 60);
      const id = (c.id || nameFr).trim().slice(0, 60) || `city-${idx + 1}`;
      return { id, nameFr, nameAr };
    });
  return cleaned.length > 0 ? cleaned : DEFAULT_CITIES;
}

function sanitizeLivreursList(livreurs: LivreurConfig[]): LivreurConfig[] {
  return (livreurs || [])
    .filter((l) => l && l.name?.trim() && l.whatsapp?.trim().length >= 6 && l.cityId?.trim())
    .slice(0, 60)
    .map((l, idx) => ({
      id: (l.id || `liv-${idx + 1}`).trim().slice(0, 64),
      name: l.name.trim().slice(0, 80),
      whatsapp: l.whatsapp.trim().slice(0, 32),
      cityId: l.cityId.trim().slice(0, 60),
    }));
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

      onData({
        brandNameFr: String(data.brandNameFr || 'Souk Frais'),
        brandNameAr: String(data.brandNameAr || 'سوق طازج'),
        merchantWhatsApp: String(data.merchantWhatsApp || '+212 600 123 456'),
        deliveryFeeMad: Number(data.deliveryFeeMad ?? 20),
        freeDeliveryThresholdMad: Number(data.freeDeliveryThresholdMad ?? 200),
        cities: cities.length > 0 ? cities : DEFAULT_CITIES,
        livreurs,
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

function buildStoreSettingsPayload(settings: StoreSettings) {
  const cleanPhone = settings.merchantWhatsApp.trim().slice(0, 30);
  return {
    brandNameFr: (settings.brandNameFr.trim() || 'Souk Frais').slice(0, 80),
    brandNameAr: (settings.brandNameAr.trim() || 'سوق طازج').slice(0, 80),
    merchantWhatsApp: cleanPhone.length >= 6 ? cleanPhone : '+212 600 123 456',
    deliveryFeeMad: Math.max(0, Math.min(1000, Number(settings.deliveryFeeMad) || 0)),
    freeDeliveryThresholdMad: Math.max(
      0,
      Math.min(100000, Number(settings.freeDeliveryThresholdMad) || 0)
    ),
    cities: sanitizeCitiesList(settings.cities),
    livreurs: sanitizeLivreursList(settings.livreurs),
    updatedAt: serverTimestamp(),
  };
}

export async function saveStoreSettingsToFirestore(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  try {
    await setDoc(doc(db, 'settings', 'store'), buildStoreSettingsPayload(settings));
  } catch (error) {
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
    for (const product of products.slice(0, 20)) {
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
    const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

    const orderPayload: Record<string, unknown> = {
      id: order.id,
      status: 'confirmed',
      customerName: order.customerName.trim().slice(0, 120),
      customerPhone: order.customerPhone.trim().slice(0, 32),
      city: order.city.trim().slice(0, 60),
      neighborhood: order.neighborhood.trim().slice(0, 100),
      address: order.address.trim().slice(0, 240),
      deliverySlot: order.deliverySlot,
      paymentMethod: order.paymentMethod,
      items: order.items.slice(0, 50).map((item) => {
        const cleanItem: Record<string, unknown> = {
          productId: item.productId,
          nameFr: item.nameFr,
          nameAr: item.nameAr,
          variantLabelFr: item.variantLabelFr,
          variantLabelAr: item.variantLabelAr,
          unitPriceMad: item.unitPriceMad,
          quantity: item.quantity,
          lineTotalMad: item.lineTotalMad,
        };
        if (item.imageSrc && !item.imageSrc.startsWith('data:') && item.imageSrc.length <= 512) {
          cleanItem.imageSrc = item.imageSrc;
        }
        if (item.svgKind) {
          cleanItem.svgKind = item.svgKind;
        }
        return cleanItem;
      }),
      subtotalMad: order.subtotalMad,
      deliveryFeeMad: order.deliveryFeeMad,
      totalMad: order.totalMad,
      lang: order.lang,
      courierName: order.courierName.slice(0, 80),
      courierPhone: order.courierPhone.slice(0, 32),
      estimatedMinutes: order.estimatedMinutes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.notes?.trim()) {
      orderPayload.notes = order.notes.trim().slice(0, 400);
    }

    batch.set(doc(db, 'orders', order.id), orderPayload);
    batch.set(doc(db, 'order_tracking', order.id), {
      id: order.id,
      status: 'confirmed',
      city: order.city.trim().slice(0, 60),
      deliverySlot: order.deliverySlot,
      totalMad: order.totalMad,
      itemCount: Math.max(1, itemCount),
      courierName: order.courierName.slice(0, 80),
      estimatedMinutes: order.estimatedMinutes,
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
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Order),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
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
