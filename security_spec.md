# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: No collection or path may be read or written unless explicitly matched and permitted.
2. **Admin-Only Catalog & Store Settings**: Only verified store administrators (`isAdmin()`) may create, update, or delete `/products/{productId}` and `/settings/{settingId}`. Guests may only read visible products (`hidden == false`) and `/settings/store`.
3. **PII Isolation (Split Collection)**: Customer PII (`customerName`, `customerPhone`, `address`, `neighborhood`) stored in `/orders/{orderId}` is strictly restricted to `isAdmin()` on `get`, `list`, `update`, and `delete`.
4. **Atomic Order Creation**: A guest creating `/orders/{orderId}` must atomically create the non-PII `/order_tracking/{orderId}` document in the same batch (`existsAfter`), both starting strictly at `status == 'confirmed'` with server-verified `request.time` timestamps.
5. **No Tracking Scraping**: `/order_tracking/{orderId}` permits `get` by exact valid `orderId` only; `list` is strictly restricted to `isAdmin()`.
6. **Terminal State Protection**: Once an order reaches `delivered`, updates are locked unless performed by an admin for correction.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated user attempts `create` on `/products/tomatoes` (Non-admin catalog write).
2. Unauthenticated user attempts `update` on `/settings/store` to change `merchantWhatsApp` (WhatsApp hijack attempt).
3. Unauthenticated user with `email_verified: false` and spoofed email `tasgahomestudio@gmail.com` attempts admin write (Email spoofing test).
4. Unauthenticated guest attempts `get` on `/orders/MR-1042` (PII leak test).
5. Unauthenticated guest attempts `list` on `/order_tracking` (Tracking enumeration scraping test).
6. Guest attempts `create` on `/orders/MR-9999` with `status: 'delivered'` (State shortcutting test).
7. Guest attempts `create` on `/orders/MR-9999` without creating `/order_tracking/MR-9999` atomically (Orphaned order / missing `existsAfter` test).
8. Guest attempts `create` on `/orders/MR-9999` with an extra shadow field `isPaid: true` (Shadow field injection test).
9. Guest attempts `create` on `/orders/MR-9999` with client-forged `createdAt` timestamp not equal to `request.time` (Timestamp forgery test).
10. Guest attempts `create` on `/orders/bad$id!` with invalid characters or 500-char ID (ID poisoning test).
11. Guest attempts `create` on `/orders/MR-9999` with `items` exceeding 50 items or empty `items: []` (Unbounded array / empty order test).
12. Guest attempts `update` on `/order_tracking/MR-9999` to mark their order as `delivered` or `confirmed` (Unauthorized status tampering test).
