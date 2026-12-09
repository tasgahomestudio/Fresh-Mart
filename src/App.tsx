import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Bookmark, PartyPopper, Search, Truck } from 'lucide-react';
import {
  CartItem,
  CategoryId,
  GuestDetails,
  Language,
  Order,
  OrderStatus,
  Product,
  SavedCartOrder,
  StoreSettings,
} from './types';
import { PRODUCTS as DEFAULT_PRODUCTS } from './data/products';
import {
  DEFAULT_STORE_SETTINGS,
  findLivreurForCity,
  getLocalizedCityName,
  SAMPLE_DEMO_ORDER,
  TRANSLATIONS,
} from './data/translations';
import { auth, googleProvider } from './firebase';
import {
  checkIsAdminUser,
  createOrderInFirestore,
  deleteProductFromFirestore,
  saveProductToFirestore,
  saveStoreSettingsToFirestore,
  seedCatalogAndSettingsToFirestore,
  subscribeAllProductsAdmin,
  subscribeOrdersAdmin,
  subscribeStoreSettings,
  subscribeVisibleProducts,
  updateOrderStatusInFirestore,
} from './services/firestoreStore';
import { Header } from './components/Header';
import { CategoryBar } from './components/CategoryBar';
import { ProductCard } from './components/ProductCard';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { DeliveryTracker } from './components/DeliveryTracker';
import { SavedOrdersView } from './components/SavedOrdersView';
import { WhatsAppSettingsModal } from './components/WhatsAppSettingsModal';
import { AdminPanel } from './components/AdminPanel';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { CitySelectionGate } from './components/CitySelectionGate';

const STORAGE_KEYS = {
  lang: 'soukfrais_lang',
  cart: 'soukfrais_cart',
  guest: 'soukfrais_guest',
  orders: 'soukfrais_orders',
  savedOrders: 'soukfrais_saved_orders',
  favorites: 'soukfrais_favorites',
  selectedCity: 'soukfrais_selected_city',
};

const DEFAULT_GUEST: GuestDetails = {
  customerName: '',
  customerPhone: '',
  city: 'Casablanca',
  neighborhood: '',
  address: '',
  deliverySlot: 'express',
  paymentMethod: 'cod_cash',
  notes: '',
};

const DEFAULT_PRODUCT_ORDER = new Map(
  DEFAULT_PRODUCTS.map((p, index) => [p.id, index])
);

function sortProductsCatalog(list: Product[]): Product[] {
  return [...list].sort((a, b) => {
    const idxA = DEFAULT_PRODUCT_ORDER.get(a.id);
    const idxB = DEFAULT_PRODUCT_ORDER.get(b.id);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return a.nameFr.localeCompare(b.nameFr);
  });
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    return saved === 'ar' || saved === 'fr' ? saved : 'fr';
  });

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [hasCloudProducts, setHasCloudProducts] = useState(false);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [cloudOrders, setCloudOrders] = useState<Order[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.cart);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.favorites);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [savedOrders, setSavedOrders] = useState<SavedCartOrder[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.savedOrders);
      return saved ? (JSON.parse(saved) as SavedCartOrder[]) : [];
    } catch {
      return [];
    }
  });

  const [guestDetails, setGuestDetails] = useState<GuestDetails>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.guest);
      return saved ? { ...DEFAULT_GUEST, ...JSON.parse(saved) } : DEFAULT_GUEST;
    } catch {
      return DEFAULT_GUEST;
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.orders);
      if (saved) {
        const parsed = JSON.parse(saved) as Order[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to demo order
    }
    return [SAMPLE_DEMO_ORDER];
  });

  const [selectedCity, setSelectedCity] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.selectedCity) || '';
    } catch {
      return '';
    }
  });
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);

  const [activeView, setActiveView] = useState<'market' | 'tracking' | 'saved' | 'admin'>('market');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string>(() => orders[0]?.id || SAMPLE_DEMO_ORDER.id);
  const [showFreeShippingToast, setShowFreeShippingToast] = useState(false);

  const products = useMemo(
    () => (hasCloudProducts ? sortProductsCatalog(cloudProducts) : DEFAULT_PRODUCTS),
    [hasCloudProducts, cloudProducts]
  );

  const t = TRANSLATIONS[lang];
  const activeBrandName = lang === 'ar' ? storeSettings.brandNameAr : storeSettings.brandNameFr;
  const selectedCityLabel = selectedCity
    ? getLocalizedCityName(storeSettings.cities, selectedCity, lang)
    : undefined;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(STORAGE_KEYS.lang, lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.savedOrders, JSON.stringify(savedOrders));
  }, [savedOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.guest, JSON.stringify(guestDetails));
  }, [guestDetails]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);

  // Listen to Firebase Auth state and resolve admin role
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const adminStatus = await checkIsAdminUser(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        if (active) {
          setIsAdmin(adminStatus);
        }
      } catch {
        if (active) {
          setIsAdmin(false);
        }
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Subscribe to public store settings
  useEffect(() => {
    const unsubscribe = subscribeStoreSettings(
      (cloudSettings) => {
        if (cloudSettings) {
          setStoreSettings(cloudSettings);
        }
      },
      () => {
        // Error surfaced by ErrorBoundary via handleFirestoreError
      }
    );
    return () => unsubscribe();
  }, []);

  // Keep selectedCity valid if Admin removes a city
  useEffect(() => {
    if (!selectedCity || storeSettings.cities.length === 0) return;
    const stillValid = storeSettings.cities.some(
      (c) => c.id.toLowerCase() === selectedCity.trim().toLowerCase()
    );
    if (!stillValid) {
      setSelectedCity('');
      localStorage.removeItem(STORAGE_KEYS.selectedCity);
    }
  }, [selectedCity, storeSettings.cities]);

  function handleSelectCity(cityId: string) {
    setSelectedCity(cityId);
    setIsCityPickerOpen(false);
    try {
      localStorage.setItem(STORAGE_KEYS.selectedCity, cityId);
    } catch {
      // Ignore storage failure
    }
    const cityLivreur = findLivreurForCity(storeSettings.livreurs, cityId);
    setGuestDetails((prev) => ({
      ...prev,
      city: cityId,
      livreurId: cityLivreur?.id,
    }));
  }

  // Subscribe to products (all for admin, visible-only for public storefront)
  useEffect(() => {
    if (!authReady) return;
    const unsubscribe = isAdmin
      ? subscribeAllProductsAdmin(
          (items, hasDocs) => {
            setCloudProducts(items);
            setHasCloudProducts(hasDocs);
          },
          () => {}
        )
      : subscribeVisibleProducts(
          (items, hasDocs) => {
            setCloudProducts(items);
            setHasCloudProducts(hasDocs);
          },
          () => {}
        );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  // Subscribe to all orders ONLY for authenticated Admin
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCloudOrders([]);
      return;
    }
    const unsubscribe = subscribeOrdersAdmin(
      (list) => setCloudOrders(list),
      () => {}
    );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  const visibleProducts = useMemo(
    () => products.filter((p) => !p.hidden),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((product) => {
      if (activeCategory === 'favorites') {
        if (!favorites.includes(product.id)) return false;
      } else if (activeCategory !== 'all' && product.category !== activeCategory) {
        return false;
      }

      if (!q) return true;
      return (
        product.nameFr.toLowerCase().includes(q) ||
        product.nameAr.toLowerCase().includes(q)
      );
    });
  }, [visibleProducts, activeCategory, favorites, searchQuery]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0);
  const prevSubtotalRef = useRef(cartSubtotal);

  useEffect(() => {
    const threshold = storeSettings.freeDeliveryThresholdMad;
    const justUnlocked =
      prevSubtotalRef.current < threshold && cartSubtotal >= threshold;
    prevSubtotalRef.current = cartSubtotal;

    if (justUnlocked && !isCartOpen) {
      setShowFreeShippingToast(true);
    }
  }, [cartSubtotal, storeSettings.freeDeliveryThresholdMad, isCartOpen]);

  useEffect(() => {
    if (!showFreeShippingToast) return;
    const timer = window.setTimeout(() => {
      setShowFreeShippingToast(false);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [showFreeShippingToast]);

  useEffect(() => {
    if (isCartOpen && showFreeShippingToast) {
      setShowFreeShippingToast(false);
    }
  }, [isCartOpen, showFreeShippingToast]);

  function handleToggleFavorite(productId: string) {
    setFavorites((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }

  function handleAddToCart(product: Product, variantId: string) {
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const key = `${product.id}__${variant.id}`;
    const unitPriceMad = product.basePriceMad * variant.multiplier;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: variant.id,
          variantLabelFr: variant.labelFr,
          variantLabelAr: variant.labelAr,
          unitPriceMad,
          quantity: 1,
        },
      ];
    });
  }

  function handleSaveItemsAsLocalOrder(itemsToSave: CartItem[]) {
    if (itemsToSave.length === 0) return;
    const totalMad = itemsToSave.reduce(
      (sum, item) => sum + item.unitPriceMad * item.quantity,
      0
    );
    const code = `SAVED-${Math.floor(1000 + Math.random() * 8999)}`;
    const newSaved: SavedCartOrder = {
      id: code,
      savedAt: new Date().toISOString(),
      items: itemsToSave,
      totalMad,
    };
    setSavedOrders((prev) => [newSaved, ...prev]);
  }

  function handleSaveSingleItemLocally(product: Product, variantId: string) {
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const unitPriceMad = product.basePriceMad * variant.multiplier;
    handleSaveItemsAsLocalOrder([
      {
        key: `${product.id}__${variant.id}`,
        productId: product.id,
        variantId: variant.id,
        variantLabelFr: variant.labelFr,
        variantLabelAr: variant.labelAr,
        unitPriceMad,
        quantity: 1,
      },
    ]);
  }

  function handleLoadSavedOrder(saved: SavedCartOrder) {
    setCart(saved.items);
    setIsCartOpen(true);
  }

  function handleDeleteSavedOrder(id: string) {
    setSavedOrders((prev) => prev.filter((item) => item.id !== id));
  }

  function handleUpdateQuantity(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleRemoveItem(key: string) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  function handlePlaceOrder(details: GuestDetails): Order {
    const orderItems = cart.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return {
        productId: item.productId,
        nameFr: product?.nameFr || item.productId,
        nameAr: product?.nameAr || item.productId,
        variantLabelFr: item.variantLabelFr,
        variantLabelAr: item.variantLabelAr,
        unitPriceMad: item.unitPriceMad,
        quantity: item.quantity,
        lineTotalMad: item.unitPriceMad * item.quantity,
        imageSrc: product?.imageSrc,
        svgKind: product?.svgKind,
      };
    });

    const subtotalMad = orderItems.reduce((sum, item) => sum + item.lineTotalMad, 0);
    const deliveryFeeMad =
      subtotalMad >= storeSettings.freeDeliveryThresholdMad
        ? 0
        : storeSettings.deliveryFeeMad;
    const totalMad = subtotalMad + deliveryFeeMad;

    const randomDigits = Math.floor(2000 + Math.random() * 7999);
    const assignedLivreur = findLivreurForCity(
      storeSettings.livreurs,
      details.city,
      details.livreurId
    );
    const courierName = assignedLivreur?.name || activeBrandName;
    const courierPhone = assignedLivreur?.whatsapp || storeSettings.merchantWhatsApp;

    const newOrder: Order = {
      id: `MR-${randomDigits}`,
      createdAt: new Date().toISOString(),
      status: 'confirmed',
      customerName: details.customerName.trim(),
      customerPhone: details.customerPhone.trim(),
      city: details.city,
      neighborhood: details.neighborhood.trim(),
      address: details.address.trim(),
      deliverySlot: details.deliverySlot,
      paymentMethod: details.paymentMethod,
      notes: details.notes.trim(),
      items: orderItems,
      subtotalMad,
      deliveryFeeMad,
      totalMad,
      lang,
      courierName,
      courierPhone,
      estimatedMinutes: details.deliverySlot === 'express' ? 45 : 90,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setActiveOrderId(newOrder.id);
    setCart([]);
    void createOrderInFirestore(newOrder).catch(() => {
      // Keep local guest receipt intact if offline; handleFirestoreError already logs details
    });
    return newOrder;
  }

  function handleAdvanceDemoOrderStatus(orderId: string) {
    const flow: OrderStatus[] = ['confirmed', 'preparing', 'on_the_way', 'delivered'];
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const idx = flow.indexOf(order.status);
        const nextStatus = flow[Math.min(flow.length - 1, idx + 1)];
        const nextEta =
          nextStatus === 'preparing'
            ? 28
            : nextStatus === 'on_the_way'
              ? 12
              : nextStatus === 'delivered'
                ? 0
                : order.estimatedMinutes;
        return {
          ...order,
          status: nextStatus,
          estimatedMinutes: nextEta,
        };
      })
    );
  }

  async function handleAdminSignInGoogle() {
    await signInWithPopup(auth, googleProvider);
  }

  async function handleAdminSignOut() {
    await signOut(auth);
  }

  async function handleAdminSaveProduct(product: Product) {
    if (!hasCloudProducts) {
      const merged = DEFAULT_PRODUCTS.some((p) => p.id === product.id)
        ? DEFAULT_PRODUCTS.map((p) => (p.id === product.id ? product : p))
        : [...DEFAULT_PRODUCTS, product];
      await seedCatalogAndSettingsToFirestore(merged, storeSettings);
      return;
    }
    await saveProductToFirestore(product);
  }

  async function handleAdminDeleteProduct(productId: string) {
    if (!hasCloudProducts) {
      const remaining = DEFAULT_PRODUCTS.filter((p) => p.id !== productId);
      await seedCatalogAndSettingsToFirestore(remaining, storeSettings);
      return;
    }
    await deleteProductFromFirestore(productId);
  }

  async function handleAdminSaveStoreSettings(next: StoreSettings) {
    setStoreSettings(next);
    await saveStoreSettingsToFirestore(next);
  }

  async function handlePublishDefaultCatalog() {
    await seedCatalogAndSettingsToFirestore(DEFAULT_PRODUCTS, storeSettings);
  }

  async function handleAdminAdvanceOrderStatus(orderId: string) {
    const order = cloudOrders.find((o) => o.id === orderId);
    if (!order) return;
    const flow: OrderStatus[] = ['confirmed', 'preparing', 'on_the_way', 'delivered'];
    const idx = flow.indexOf(order.status);
    const nextStatus = flow[Math.min(flow.length - 1, idx + 1)];
    const nextEta =
      nextStatus === 'preparing'
        ? 28
        : nextStatus === 'on_the_way'
          ? 12
          : nextStatus === 'delivered'
            ? 0
            : order.estimatedMinutes;
    await updateOrderStatusInFirestore(orderId, nextStatus, nextEta);
  }

  function handleSaveMerchantWhatsApp(phone: string) {
    const next = { ...storeSettings, merchantWhatsApp: phone };
    setStoreSettings(next);
    if (isAdmin) {
      void saveStoreSettingsToFirestore(next);
    }
  }

  function handleJumpToOrderTracking(orderId: string) {
    setActiveOrderId(orderId);
    setActiveView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const categoryTabs: { id: CategoryId; label: string }[] = [
    { id: 'all', label: t.catAll },
    { id: 'vegetables', label: t.catVegetables },
    { id: 'fruits', label: t.catFruits },
    { id: 'meat', label: t.catMeat },
    { id: 'favorites', label: `${t.catFavorites} (${favorites.length})` },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#141814] print:hidden">
        <Header
          lang={lang}
          t={t}
          brandName={activeBrandName}
          selectedCityLabel={selectedCityLabel}
          cartCount={cartCount}
          savedCount={savedOrders.length}
          favoritesCount={favorites.length}
          merchantWhatsApp={storeSettings.merchantWhatsApp}
          activeView={activeView}
          isCartOpen={isCartOpen}
          onToggleLanguage={() => setLang((prev) => (prev === 'fr' ? 'ar' : 'fr'))}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenCityPicker={() => setIsCityPickerOpen(true)}
          onChangeView={(view) => setActiveView(view)}
          onSelectCategory={(category) => setActiveCategory(category)}
        />

        <main className="flex-1 pb-24 md:pb-8">
          {activeView === 'market' && (
            <motion.div
              key="view-market"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
            >
              {/* Sticky Round-Icon Categories Bar (Animated Left-to-Right) */}
              <CategoryBar
                lang={lang}
                categories={categoryTabs}
                activeCategory={activeCategory}
                searchQuery={searchQuery}
                searchPlaceholder={t.searchPlaceholder}
                showSaveCart={cart.length > 0}
                saveCartLabel={t.saveOrderLocallyBtn}
                onSelectCategory={(category) => setActiveCategory(category)}
                onSearchChange={(q) => setSearchQuery(q)}
                onSaveCart={() => handleSaveItemsAsLocalOrder(cart)}
              />

              <section className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-4 pb-6 sm:py-6">
                {/* Mobile Search & Quick Save Cart (Desktop search sits inside sticky bar) */}
                <div className="flex md:hidden items-center gap-2 mb-4">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-[#5C635A]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full rounded-lg border border-stone-300 bg-white ps-9 pe-3 py-2 text-xs text-[#141814] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>

                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleSaveItemsAsLocalOrder(cart)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-[#141814] hover:bg-[#F3F3EF] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-[#1B4D3E]" />
                      <span>{t.saveOrderLocallyBtn}</span>
                    </button>
                  )}
                </div>

              {/* Compact Grid of Small-Thumbnail Products */}
              {filteredProducts.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                  {filteredProducts.map((product, idx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={idx}
                      lang={lang}
                      t={t}
                      isFavorite={favorites.includes(product.id)}
                      cartItems={cart.filter((item) => item.productId === product.id)}
                      onToggleFavorite={handleToggleFavorite}
                      onAddToCart={handleAddToCart}
                      onSaveItemOrderLocally={handleSaveSingleItemLocally}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-8 rounded-xl border border-stone-200 bg-white p-8 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setSearchQuery('');
                    }}
                    className="rounded-lg bg-[#1B4D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143B2F] cursor-pointer"
                  >
                    {t.resetFilters}
                  </button>
                </div>
              )}
              </section>
            </motion.div>
          )}

          {activeView === 'saved' && (
            <SavedOrdersView
              lang={lang}
              t={t}
              savedOrders={savedOrders}
              products={products}
              onLoadSavedOrder={handleLoadSavedOrder}
              onDeleteSavedOrder={handleDeleteSavedOrder}
              onBackToMarket={() => setActiveView('market')}
            />
          )}

          {activeView === 'tracking' && (
            <DeliveryTracker
              lang={lang}
              t={t}
              orders={orders}
              activeOrderId={activeOrderId}
              merchantWhatsApp={storeSettings.merchantWhatsApp}
              brandName={activeBrandName}
              products={products}
              onSelectOrder={(orderId) => setActiveOrderId(orderId)}
              onAdvanceDemoOrderStatus={handleAdvanceDemoOrderStatus}
            />
          )}

          {activeView === 'admin' && (
            <AdminPanel
              lang={lang}
              t={t}
              user={user}
              isAdmin={isAdmin}
              authReady={authReady}
              products={products}
              hasCloudProducts={hasCloudProducts}
              cloudOrders={cloudOrders}
              storeSettings={storeSettings}
              onSignInGoogle={handleAdminSignInGoogle}
              onSignOut={handleAdminSignOut}
              onSaveProduct={handleAdminSaveProduct}
              onDeleteProduct={handleAdminDeleteProduct}
              onSaveStoreSettings={handleAdminSaveStoreSettings}
              onPublishDefaultCatalog={handlePublishDefaultCatalog}
              onAdvanceOrderStatus={handleAdminAdvanceOrderStatus}
              onBackToShop={() => setActiveView('market')}
            />
          )}
        </main>

        <CartCheckoutDrawer
          isOpen={isCartOpen}
          lang={lang}
          t={t}
          items={cart}
          products={products}
          cities={storeSettings.cities}
          livreurs={storeSettings.livreurs}
          guestDetails={guestDetails}
          merchantWhatsApp={storeSettings.merchantWhatsApp}
          brandName={activeBrandName}
          deliveryFeeConfigMad={storeSettings.deliveryFeeMad}
          freeDeliveryThresholdMad={storeSettings.freeDeliveryThresholdMad}
          onClose={() => setIsCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onUpdateGuestDetails={setGuestDetails}
          onCitySelected={handleSelectCity}
          onSaveMerchantWhatsApp={handleSaveMerchantWhatsApp}
          onPlaceOrder={handlePlaceOrder}
          onSaveCartLocally={() => handleSaveItemsAsLocalOrder(cart)}
          onJumpToOrderTracking={handleJumpToOrderTracking}
        />

        <WhatsAppSettingsModal
          isOpen={isSettingsOpen}
          t={t}
          currentWhatsApp={storeSettings.merchantWhatsApp}
          onSave={handleSaveMerchantWhatsApp}
          onClose={() => setIsSettingsOpen(false)}
        />

        <MobileBottomNav
          t={t}
          activeView={activeView}
          activeCategory={activeCategory}
          cartCount={cartCount}
          savedCount={savedOrders.length}
          favoritesCount={favorites.length}
          isCartOpen={isCartOpen}
          onSelectMarket={() => {
            setActiveCategory('all');
            setActiveView('market');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectFavorites={() => {
            setActiveCategory('favorites');
            setActiveView('market');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectSaved={() => {
            setActiveView('saved');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectTracking={() => {
            setActiveView('tracking');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCart={() => setIsCartOpen(true)}
        />

        {/* Celebratory Storefront Toast when Free Shipping Threshold is Reached */}
        <AnimatePresence>
          {showFreeShippingToast && (
            <div className="pointer-events-none fixed bottom-20 md:bottom-6 inset-x-4 z-50 flex justify-center print:hidden">
              <motion.button
                key="free-shipping-toast"
                type="button"
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: [0.95, 1.04, 1] }}
                exit={{ opacity: 0, y: 14, scale: 0.94 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => {
                  setShowFreeShippingToast(false);
                  setIsCartOpen(true);
                }}
                className="pointer-events-auto relative overflow-visible inline-flex items-center gap-2.5 rounded-full bg-[#1B4D3E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xl ring-2 ring-white/90 hover:bg-[#143B2F] active:scale-95 transition-colors cursor-pointer"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {[
                    { x: -24, y: -22, c: '#F59E0B' },
                    { x: 24, y: -24, c: '#10B981' },
                    { x: 34, y: -8, c: '#FBBF24' },
                    { x: -32, y: -6, c: '#34D399' },
                    { x: 18, y: 20, c: '#F59E0B' },
                    { x: -16, y: 20, c: '#10B981' },
                  ].map((dot, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                      animate={{
                        x: dot.x,
                        y: dot.y,
                        opacity: [1, 1, 0],
                        scale: [0.6, 1.3, 0.7],
                      }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      style={{ backgroundColor: dot.c }}
                      className="absolute start-1/2 top-1/2 h-2 w-2 rounded-full"
                    />
                  ))}
                </span>

                <motion.span
                  animate={{ x: [0, 5, 0], rotate: [0, -6, 0] }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="inline-flex text-[#FBBF24]"
                >
                  <Truck className="h-4 w-4" />
                </motion.span>
                <span>{t.freeDeliveryBannerToast}</span>
                <motion.span
                  animate={{ scale: [0.8, 1.25, 1], rotate: [-12, 8, 0] }}
                  transition={{ duration: 0.5 }}
                  className="inline-flex text-[#FBBF24]"
                >
                  <PartyPopper className="h-4 w-4" />
                </motion.span>
              </motion.button>
            </div>
          )}
        </AnimatePresence>
        {/* First-time City Selection Gate / City Switcher */}
        <AnimatePresence>
          {(!selectedCity || isCityPickerOpen) && activeView !== 'admin' && (
            <CitySelectionGate
              key="city-selection-gate"
              lang={lang}
              t={t}
              brandName={activeBrandName}
              cities={storeSettings.cities}
              livreurs={storeSettings.livreurs}
              currentCityId={selectedCity}
              canClose={Boolean(selectedCity)}
              onSelectCity={handleSelectCity}
              onToggleLanguage={() => setLang((prev) => (prev === 'fr' ? 'ar' : 'fr'))}
              onOpenAdmin={() => {
                setIsCityPickerOpen(false);
                setActiveView('admin');
              }}
              onClose={() => setIsCityPickerOpen(false)}
            />
          )}
        </AnimatePresence>
      </div>

      <OfflineIndicator t={t} />
    </MotionConfig>
  );
}
