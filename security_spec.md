# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **Customer PII Isolation**: `bookings` and `contact_messages` contain customer names, phone numbers, and travel details. Public visitors may ONLY `create` new inquiries with strict initial state (`status == 'new'` for bookings, `status == 'unread'` for contact messages); they can NEVER `get`, `list`, `update`, or `delete` any booking or message.
2. **Verified Admin RBAC**: Administrative reads and writes (`bookings`, `contact_messages`, `services`, `hajj_umrah_programs`, `offers`, `destinations`, `site_images`, `site_settings`, `admins`) require `request.auth != null`, `request.auth.token.email_verified == true`, and verified admin membership (bootstrapped owner email or `/admins/$(request.auth.uid)`).
3. **Immutable Audit Timestamps**: All `createdAt` fields must equal `request.time` on create and remain unchanged on update. All `updatedAt` fields must equal `request.time` on write.
4. **Strict Schema Enforcement**: Every write validates required fields, allowed keys (`hasOnly`), field types, string max lengths, and numeric bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated PII Read**: Unauthenticated client runs `getDocs(collection(db, 'bookings'))` -> `PERMISSION_DENIED`.
2. **Signed-In Non-Admin PII Read**: Non-admin Google user runs `getDocs(collection(db, 'bookings'))` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Token has admin email but `email_verified: false` -> `PERMISSION_DENIED`.
4. **Booking Status Tampering on Create**: Guest submits booking with `status: 'completed'` instead of `'new'` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Booking**: Guest submits booking with extra key `isApproved: true` -> `PERMISSION_DENIED`.
6. **Denial-of-Wallet Oversized String**: Guest submits `details` > 2000 chars or `bookingId` > 128 chars -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Document ID contains `/` or invalid symbols (`../admins/x`) -> `PERMISSION_DENIED`.
8. **Self-Privilege Escalation**: Non-admin user attempts `setDoc(doc(db, 'admins', uid), { role: 'super_admin' })` -> `PERMISSION_DENIED`.
9. **Unauthorized Catalog Mutation**: Non-admin attempts to update `/offers/{id}` price or `/site_settings/general` WhatsApp number -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Booking creation supplies custom past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Non-Admin Contact Message Scraping**: Authenticated non-admin attempts `list` on `contact_messages` -> `PERMISSION_DENIED`.
12. **Type Poisoning on Update**: Admin or guest attempts to pass boolean in `fullName` or negative `adultsCount` -> `PERMISSION_DENIED`.
