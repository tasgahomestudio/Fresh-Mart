import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Product, StoreSettings } from '../types';

export async function exportStoreToJsonFile(
  fallbackSettings: StoreSettings,
  fallbackProducts: Product[]
) {
  const [productsSnap, settingsSnap] = await Promise.all([
    getDocs(collection(db, 'products')),
    getDoc(doc(db, 'settings', 'store')),
  ]);

  const products = productsSnap.empty
    ? fallbackProducts
    : productsSnap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const { updatedAt: _u, ...rest } = data;
        return { id: d.id, ...rest };
      });

  const storeSettings = settingsSnap.exists()
    ? (() => {
        const { updatedAt: _u, ...rest } = settingsSnap.data() as Record<string, unknown>;
        return rest;
      })()
    : fallbackSettings;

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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}