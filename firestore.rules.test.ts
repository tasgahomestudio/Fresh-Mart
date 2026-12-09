import {
  buildWhatsAppOrderUrl,
} from './src/data/translations';

// Security Rules Verification Cases matching security_spec.md Dirty Dozen
export const DIRTY_DOZEN_CASES = [
  { id: 1, target: '/products/tomatoes', op: 'create', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 2, target: '/settings/store', op: 'update', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 3, target: '/products/tomatoes', op: 'update', actor: 'unverified_email_spoof', expected: 'PERMISSION_DENIED' },
  { id: 4, target: '/orders/MR-1042', op: 'get', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 5, target: '/order_tracking', op: 'list', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 6, target: '/orders/MR-9999', op: 'create_status_delivered', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 7, target: '/orders/MR-9999', op: 'create_without_tracking_batch', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 8, target: '/orders/MR-9999', op: 'create_shadow_field_isPaid', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 9, target: '/orders/MR-9999', op: 'create_forged_createdAt', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 10, target: '/orders/bad$id!', op: 'create', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 11, target: '/orders/MR-9999', op: 'create_empty_items', actor: 'guest', expected: 'PERMISSION_DENIED' },
  { id: 12, target: '/order_tracking/MR-9999', op: 'update', actor: 'guest', expected: 'PERMISSION_DENIED' },
];

export { buildWhatsAppOrderUrl };
