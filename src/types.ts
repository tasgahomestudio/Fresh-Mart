export type Language = 'fr' | 'ar';

export type CategoryId = string;

export type OrderStatus = 'confirmed' | 'preparing' | 'on_the_way' | 'delivered';

export type DeliverySlotId = 'express' | 'evening' | 'tomorrow_morning';

export type PaymentMethodId = 'cod_cash' | 'cod_card';

export interface ProductVariant {
  id: string;
  labelFr: string;
  labelAr: string;
  multiplier: number;
}

export interface CategoryConfig {
  id: string;
  nameFr: string;
  nameAr: string;
  imageSrc?: string;
}

export interface Product {
  id: string;
  category: string;
  nameFr: string;
  nameAr: string;
  originFr: string;
  originAr: string;
  descriptionFr: string;
  descriptionAr: string;
  basePriceMad: number;
  unitSuffixFr: string;
  unitSuffixAr: string;
  variants: ProductVariant[];
  imageSrc?: string;
  svgKind?: 'herbs' | 'dates' | 'kefta' | 'chicken';
  availabilityFr: string;
  availabilityAr: string;
  hidden?: boolean;
}

export interface CityConfig {
  id: string;
  nameFr: string;
  nameAr: string;
}

export interface LivreurConfig {
  id: string;
  name: string;
  whatsapp: string;
  cityId: string;
}

export interface StoreSettings {
  brandNameFr: string;
  brandNameAr: string;
  merchantWhatsApp: string;
  deliveryFeeMad: number;
  freeDeliveryThresholdMad: number;
  cities: CityConfig[];
  livreurs: LivreurConfig[];
  categories: CategoryConfig[];
  accentColor?: string;
  showAnnouncement?: boolean;
  announcementFr?: string;
  announcementAr?: string;
  showHero?: boolean;
  heroEyebrowFr?: string;
  heroEyebrowAr?: string;
  heroTitleFr?: string;
  heroTitleAr?: string;
  heroSubtitleFr?: string;
  heroSubtitleAr?: string;
  heroCtaFr?: string;
  heroCtaAr?: string;
  heroImageSrc?: string;
  footerTaglineFr?: string;
  footerTaglineAr?: string;
  footerNoteFr?: string;
  footerNoteAr?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  variantLabelFr: string;
  variantLabelAr: string;
  unitPriceMad: number;
  quantity: number;
}

export interface GuestDetails {
  customerName: string;
  customerPhone: string;
  city: string;
  neighborhood: string;
  address: string;
  deliverySlot: DeliverySlotId;
  paymentMethod: PaymentMethodId;
  notes: string;
  livreurId?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  nameFr: string;
  nameAr: string;
  variantLabelFr: string;
  variantLabelAr: string;
  unitPriceMad: number;
  quantity: number;
  lineTotalMad: number;
  imageSrc?: string;
  svgKind?: 'herbs' | 'dates' | 'kefta' | 'chicken';
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  city: string;
  neighborhood: string;
  address: string;
  deliverySlot: DeliverySlotId;
  paymentMethod: PaymentMethodId;
  notes: string;
  items: OrderItemSnapshot[];
  subtotalMad: number;
  deliveryFeeMad: number;
  totalMad: number;
  lang: Language;
  courierName: string;
  courierPhone: string;
  estimatedMinutes: number;
}

export interface SavedCartOrder {
  id: string;
  savedAt: string;
  items: CartItem[];
  totalMad: number;
}

