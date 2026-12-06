/**
 * Security Rules Specification & Red-Team Verification Cases
 * Aligns with security_spec.md ("Dirty Dozen" Payloads)
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated PII Read on bookings',
    actor: 'unauthenticated',
    operation: 'list /bookings',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Signed-In Non-Admin PII Read on bookings',
    actor: 'verified_non_admin',
    operation: 'list /bookings',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    actor: 'unverified_admin_email',
    operation: 'get /bookings/booking_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Booking Status Tampering on Create',
    actor: 'unauthenticated',
    operation: 'create /bookings/b1 with status="completed"',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Booking Create',
    actor: 'unauthenticated',
    operation: 'create /bookings/b1 with extra key isApproved=true',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Denial-of-Wallet Oversized Details String',
    actor: 'unauthenticated',
    operation: 'create /bookings/b1 with details.length = 2500',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    actor: 'unauthenticated',
    operation: 'create /bookings/invalid$id! with valid body',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Self-Privilege Escalation on /admins',
    actor: 'verified_non_admin',
    operation: 'create /admins/non_admin_uid with role="super_admin"',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unauthorized Catalog Mutation on /offers',
    actor: 'verified_non_admin',
    operation: 'update /offers/offer_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery on Booking Create',
    actor: 'unauthenticated',
    operation: 'create /bookings/b1 with static past createdAt',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-Admin Contact Message Scraping',
    actor: 'verified_non_admin',
    operation: 'list /contact_messages',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Type Poisoning on Booking Update',
    actor: 'admin',
    operation: 'update /bookings/b1 setting adultsCount=-5',
    expected: 'PERMISSION_DENIED',
  },
];
