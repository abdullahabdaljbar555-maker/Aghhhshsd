import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_AI_ASSISTANT_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_IMAGES,
  DEFAULT_SITE_SETTINGS,
  FAQ_ITEMS,
  KNOWN_DEMO_IDS,
} from '../data/defaults';
import type {
  AdminUser,
  AiAssistantLog,
  AiAssistantSettings,
  BookingRequest,
  BookingStatus,
  BookingStatusLookup,
  ContactMessage,
  ContactStatus,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  SecurityLogEntry,
  ServiceBookingType,
  SiteImage,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types';

export function normalizeDigits(input: string): string {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const extendedArabic = '۰۱۲۳۴۵۶۷۸۹';
  return input
    .split('')
    .map((ch) => {
      const idx1 = arabicIndic.indexOf(ch);
      if (idx1 !== -1) return String(idx1);
      const idx2 = extendedArabic.indexOf(ch);
      if (idx2 !== -1) return String(idx2);
      return ch;
    })
    .join('');
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const suffix = chars[Math.floor(Math.random() * chars.length)] + chars[Math.floor(Math.random() * chars.length)];
  return `MAS-${year}-${rand}${suffix}`;
}

export async function computeBookingLookupId(referenceCode: string, phone: string): Promise<string> {
  const normalizedRef = normalizeDigits(referenceCode).trim().toUpperCase();
  const digitsOnly = normalizeDigits(phone).replace(/\D/g, '');
  if (!normalizedRef || digitsOnly.length < 5) return '';

  const tail = digitsOnly.length >= 8 ? digitsOnly.slice(-8) : digitsOnly;
  const rawKey = `${normalizedRef}|${tail}`;

  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return '';
  }

  const encoded = new TextEncoder().encode(rawKey);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ---------------- PUBLIC SUBMISSIONS & ORDER TRACKING ----------------

export async function createBookingRequest(
  input: Omit<BookingRequest, 'id' | 'referenceCode' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const referenceCode = generateReferenceCode();
  const cleanPhone = normalizeDigits(input.phone).replace(/[^0-9\s\-]/g, '').trim().slice(0, 24);
  const cleanCountryCode = normalizeDigits(input.countryCode).trim().slice(0, 10);
  const cleanDestination = clampStr(input.destination, 120) || clampStr(input.originCountry, 100);

  const payload: Record<string, unknown> = {
    referenceCode,
    fullName: clampStr(input.fullName, 120),
    countryCode: cleanCountryCode.startsWith('+') ? cleanCountryCode : `+${cleanCountryCode.replace(/\D/g, '')}`,
    phone: cleanPhone,
    serviceType: input.serviceType,
    originCountry: clampStr(input.originCountry, 100),
    destination: cleanDestination,
    travelDate: clampStr(input.travelDate, 20),
    adultsCount: Math.max(1, Math.min(100, Math.round(Number(input.adultsCount) || 1))),
    childrenCount: Math.max(0, Math.min(100, Math.round(Number(input.childrenCount) || 0))),
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.details && input.details.trim()) {
    payload.details = clampStr(input.details, 2000);
  }
  if (input.relatedItemTitle && input.relatedItemTitle.trim()) {
    payload.relatedItemTitle = clampStr(input.relatedItemTitle, 180);
  }

  try {
    const lookupId = await computeBookingLookupId(referenceCode, cleanPhone);
    if (/^[a-f0-9]{64}$/.test(lookupId)) {
      const batch = writeBatch(db);
      const bookingRef = doc(collection(db, 'bookings'));
      const lookupRef = doc(db, 'booking_status_lookup', lookupId);

      batch.set(bookingRef, payload);
      batch.set(lookupRef, {
        referenceCode,
        serviceType: input.serviceType,
        destinationLabel: cleanDestination,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await addDoc(collection(db, 'bookings'), payload);
    }
    return referenceCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'bookings');
  }
}

export async function lookupBookingStatus(
  referenceCode: string,
  phone: string
): Promise<BookingStatusLookup | null> {
  const lookupId = await computeBookingLookupId(referenceCode, phone);
  if (!/^[a-f0-9]{64}$/.test(lookupId)) {
    return null;
  }

  try {
    const snap = await getDoc(doc(db, 'booking_status_lookup', lookupId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Omit<BookingStatusLookup, 'id'>), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `booking_status_lookup/${lookupId}`);
  }
}

export async function createContactMessage(
  input: Omit<ContactMessage, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const payload: Record<string, unknown> = {
    fullName: clampStr(input.fullName, 120),
    phone: clampStr(normalizeDigits(input.phone), 30),
    subject: clampStr(input.subject, 160),
    message: clampStr(input.message, 2500),
    status: 'unread',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email && input.email.trim()) {
    payload.email = clampStr(input.email, 160);
  }

  try {
    await addDoc(collection(db, 'contact_messages'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contact_messages');
  }
}

// ---------------- PUBLIC CATALOG READS ----------------

export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'general'));
    if (!snap.exists()) return null;
    return snap.data() as SiteSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_settings/general');
  }
}

export async function fetchActiveServices(): Promise<TravelService[]> {
  try {
    const q = query(collection(db, 'services'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<TravelService, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function fetchActivePrograms(): Promise<HajjUmrahProgram[]> {
  try {
    const q = query(collection(db, 'hajj_umrah_programs'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<HajjUmrahProgram, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'hajj_umrah_programs');
  }
}

export async function fetchActiveOffers(): Promise<TravelOffer[]> {
  try {
    const q = query(collection(db, 'offers'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<TravelOffer, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'offers');
  }
}

export async function fetchActiveDestinations(): Promise<Destination[]> {
  try {
    const q = query(collection(db, 'destinations'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Destination, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'destinations');
  }
}

export async function fetchSiteImages(): Promise<SiteImage[]> {
  try {
    const q = query(collection(db, 'site_images'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<SiteImage, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'site_images');
  }
}

export async function fetchActiveFaqs(): Promise<FaqItem[]> {
  try {
    const q = query(collection(db, 'faqs'), where('isActive', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<FaqItem, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'faqs');
  }
}

// ---------------- ADMIN AUTH CHECK & ADMIN OPERATIONS ----------------

export async function checkIsAdminUser(uid: string, email?: string | null): Promise<boolean> {
  if (email === 'abdullahabdaljbar555@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function adminFetchBookings(): Promise<BookingRequest[]> {
  try {
    const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<BookingRequest, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function adminUpdateBooking(
  id: string,
  updates: { status?: BookingStatus; statusReason?: string; adminNote?: string },
  bookingContext?: {
    referenceCode: string;
    phone: string;
    serviceType: ServiceBookingType;
    destination: string;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.statusReason !== undefined) payload.statusReason = clampStr(updates.statusReason, 500);
  if (updates.adminNote !== undefined) payload.adminNote = clampStr(updates.adminNote, 1000);

  try {
    await updateDoc(doc(db, 'bookings', id), payload);

    if (bookingContext?.referenceCode && bookingContext?.phone) {
      try {
        const lookupId = await computeBookingLookupId(bookingContext.referenceCode, bookingContext.phone);
        if (/^[a-f0-9]{64}$/.test(lookupId)) {
          const lookupRef = doc(db, 'booking_status_lookup', lookupId);
          const lookupSnap = await getDoc(lookupRef);
          if (lookupSnap.exists()) {
            const lookupUpdate: Record<string, unknown> = {
              updatedAt: serverTimestamp(),
            };
            if (updates.status !== undefined) lookupUpdate.status = updates.status;
            if (updates.statusReason !== undefined) {
              lookupUpdate.statusReason = clampStr(updates.statusReason, 500);
            }
            await updateDoc(lookupRef, lookupUpdate);
          } else {
            await setDoc(lookupRef, {
              referenceCode: clampStr(bookingContext.referenceCode, 32).toUpperCase(),
              serviceType: bookingContext.serviceType,
              destinationLabel: clampStr(bookingContext.destination, 120) || 'Travel Service',
              status: updates.status || 'new',
              statusReason: clampStr(updates.statusReason, 500),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch {
        // Primary booking document already succeeded; keep lookup sync non-blocking
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
  }
}

export async function adminDeleteBooking(
  id: string,
  bookingContext?: { referenceCode?: string; phone?: string }
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookings', id));
    if (bookingContext?.referenceCode && bookingContext?.phone) {
      try {
        const lookupId = await computeBookingLookupId(bookingContext.referenceCode, bookingContext.phone);
        if (/^[a-f0-9]{64}$/.test(lookupId)) {
          await deleteDoc(doc(db, 'booking_status_lookup', lookupId));
        }
      } catch {
        // Non-blocking cleanup
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
  }
}

export async function adminFetchContactMessages(): Promise<ContactMessage[]> {
  try {
    const q = query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ContactMessage, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_messages');
  }
}

export async function adminUpdateContactStatus(id: string, status: ContactStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

export async function adminDeleteContactMessage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_messages/${id}`);
  }
}

// Admin Catalog Reads (includes inactive items)
export async function adminFetchAllServices(): Promise<TravelService[]> {
  try {
    const snap = await getDocs(query(collection(db, 'services'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<TravelService, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function adminSaveService(item: TravelService): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    slug: clampStr(item.slug.toLowerCase().replace(/[^a-z0-9\-]/g, '-'), 64),
    titleAr: clampStr(item.titleAr, 120),
    titleEn: clampStr(item.titleEn, 120),
    shortDescAr: clampStr(item.shortDescAr, 350),
    shortDescEn: clampStr(item.shortDescEn, 350),
    fullDescAr: clampStr(item.fullDescAr, 3000),
    fullDescEn: clampStr(item.fullDescEn, 3000),
    bookingType: item.bookingType,
    featuresAr: (item.featuresAr || []).slice(0, 12).map((s) => clampStr(s, 200)),
    featuresEn: (item.featuresEn || []).slice(0, 12).map((s) => clampStr(s, 200)),
    isActive: Boolean(item.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };
  if (item.category) payload.category = item.category;
  if (item.imageUrl) payload.imageUrl = clampStr(item.imageUrl, 500);

  try {
    await setDoc(doc(db, 'services', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
  }
}

export async function adminDeleteService(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function adminFetchAllPrograms(): Promise<HajjUmrahProgram[]> {
  try {
    const snap = await getDocs(query(collection(db, 'hajj_umrah_programs'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<HajjUmrahProgram, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'hajj_umrah_programs');
  }
}

export async function adminSaveProgram(item: HajjUmrahProgram): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    category: item.category,
    titleAr: clampStr(item.titleAr, 140),
    titleEn: clampStr(item.titleEn, 140),
    subtitleAr: clampStr(item.subtitleAr, 200),
    subtitleEn: clampStr(item.subtitleEn, 200),
    descriptionAr: clampStr(item.descriptionAr, 2000),
    descriptionEn: clampStr(item.descriptionEn, 2000),
    accommodationAr: clampStr(item.accommodationAr, 300),
    accommodationEn: clampStr(item.accommodationEn, 300),
    transportAr: clampStr(item.transportAr, 300),
    transportEn: clampStr(item.transportEn, 300),
    durationAr: clampStr(item.durationAr, 80),
    durationEn: clampStr(item.durationEn, 80),
    priceLabelAr: clampStr(item.priceLabelAr, 80),
    priceLabelEn: clampStr(item.priceLabelEn, 80),
    featuresAr: (item.featuresAr || []).slice(0, 12).map((s) => clampStr(s, 200)),
    featuresEn: (item.featuresEn || []).slice(0, 12).map((s) => clampStr(s, 200)),
    isActive: Boolean(item.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };
  if (item.imageUrl) payload.imageUrl = clampStr(item.imageUrl, 500);

  try {
    await setDoc(doc(db, 'hajj_umrah_programs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `hajj_umrah_programs/${id}`);
  }
}

export async function adminDeleteProgram(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'hajj_umrah_programs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `hajj_umrah_programs/${id}`);
  }
}

export async function adminFetchAllOffers(): Promise<TravelOffer[]> {
  try {
    const snap = await getDocs(query(collection(db, 'offers'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<TravelOffer, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'offers');
  }
}

export async function adminSaveOffer(item: TravelOffer): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const validFromClean = /^\d{4}-\d{2}-\d{2}$/.test((item.validFrom || '').trim())
    ? (item.validFrom || '').trim()
    : '';
  const validUntilClean = /^\d{4}-\d{2}-\d{2}$/.test((item.validUntil || '').trim())
    ? (item.validUntil || '').trim()
    : '';

  const payload: Record<string, unknown> = {
    category: item.category,
    titleAr: clampStr(item.titleAr, 140),
    titleEn: clampStr(item.titleEn, 140),
    descriptionAr: clampStr(item.descriptionAr, 500),
    descriptionEn: clampStr(item.descriptionEn, 500),
    detailsAr: clampStr(item.detailsAr, 2000),
    detailsEn: clampStr(item.detailsEn, 2000),
    destinationAr: clampStr(item.destinationAr, 100),
    destinationEn: clampStr(item.destinationEn, 100),
    durationAr: clampStr(item.durationAr, 80),
    durationEn: clampStr(item.durationEn, 80),
    priceLabelAr: clampStr(item.priceLabelAr, 80),
    priceLabelEn: clampStr(item.priceLabelEn, 80),
    previousPriceAr: clampStr(item.previousPriceAr, 80),
    previousPriceEn: clampStr(item.previousPriceEn, 80),
    validFrom: validFromClean,
    validUntil: validUntilClean,
    isActive: Boolean(item.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };
  if (item.imageUrl) payload.imageUrl = clampStr(item.imageUrl, 500);

  try {
    await setDoc(doc(db, 'offers', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `offers/${id}`);
  }
}

const mediaCache = new Map<string, string>();

export async function adminUploadMediaAsset(
  dataUrl: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  fileName: string
): Promise<string> {
  const assetId = `offer_img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const payload = {
    dataUrl,
    mimeType,
    fileName: clampStr(fileName, 140),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'media_assets', assetId), payload);
    mediaCache.set(assetId, dataUrl);
    return `media://${assetId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `media_assets/${assetId}`);
  }
}

export async function fetchMediaAssetDataUrl(assetId: string): Promise<string | null> {
  const cleanId = assetId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (!cleanId) return null;
  if (mediaCache.has(cleanId)) return mediaCache.get(cleanId) || null;
  try {
    const snap = await getDoc(doc(db, 'media_assets', cleanId));
    if (!snap.exists()) return null;
    const dataUrl = (snap.data() as { dataUrl?: string }).dataUrl || null;
    if (dataUrl) mediaCache.set(cleanId, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

export async function adminDeleteOffer(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'offers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `offers/${id}`);
  }
}

export async function adminFetchAllDestinations(): Promise<Destination[]> {
  try {
    const snap = await getDocs(query(collection(db, 'destinations'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Destination, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'destinations');
  }
}

export async function adminSaveDestination(item: Destination): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    nameAr: clampStr(item.nameAr, 100),
    nameEn: clampStr(item.nameEn, 100),
    countryAr: clampStr(item.countryAr, 100),
    countryEn: clampStr(item.countryEn, 100),
    descriptionAr: clampStr(item.descriptionAr, 600),
    descriptionEn: clampStr(item.descriptionEn, 600),
    bestSeasonAr: clampStr(item.bestSeasonAr, 80),
    bestSeasonEn: clampStr(item.bestSeasonEn, 80),
    isActive: Boolean(item.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };
  if (item.imageUrl) payload.imageUrl = clampStr(item.imageUrl, 500);

  try {
    await setDoc(doc(db, 'destinations', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `destinations/${id}`);
  }
}

export async function adminDeleteDestination(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'destinations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `destinations/${id}`);
  }
}

export async function adminSaveSiteImage(item: SiteImage): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    slotKey: clampStr(item.slotKey.toLowerCase().replace(/[^a-z0-9_\-]/g, '_'), 64),
    titleAr: clampStr(item.titleAr, 120),
    titleEn: clampStr(item.titleEn, 120),
    category: clampStr(item.category || 'general', 40),
    imageUrl: clampStr(item.imageUrl, 500),
    altAr: clampStr(item.altAr, 200),
    altEn: clampStr(item.altEn, 200),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'site_images', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `site_images/${id}`);
  }
}

export async function adminDeleteSiteImage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'site_images', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `site_images/${id}`);
  }
}

export async function adminFetchAllFaqs(): Promise<FaqItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'faqs'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<FaqItem, 'id'>), id: d.id }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'faqs');
  }
}

export async function adminSaveFaq(item: FaqItem): Promise<void> {
  const id = item.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const payload: Record<string, unknown> = {
    questionAr: clampStr(item.questionAr, 300),
    questionEn: clampStr(item.questionEn, 300),
    answerAr: clampStr(item.answerAr, 2000),
    answerEn: clampStr(item.answerEn, 2000),
    category: item.category || 'general',
    isActive: Boolean(item.isActive),
    sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'faqs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `faqs/${id}`);
  }
}

export async function adminDeleteFaq(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'faqs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `faqs/${id}`);
  }
}

// ---------------- SECURITY LOGS & AUDIT TRAIL ----------------

export async function logSecurityEvent(
  entry: Omit<SecurityLogEntry, 'id' | 'createdAt'>
): Promise<void> {
  const payload: Record<string, unknown> = {
    eventType: entry.eventType,
    severity: entry.severity,
    summaryAr: clampStr(entry.summaryAr, 300),
    summaryEn: clampStr(entry.summaryEn, 300),
    createdAt: serverTimestamp(),
  };

  if (entry.actorEmail && entry.actorEmail.trim()) {
    payload.actorEmail = clampStr(entry.actorEmail, 160);
  }
  if (entry.targetPath && entry.targetPath.trim()) {
    payload.targetPath = clampStr(entry.targetPath, 160);
  }

  try {
    await addDoc(collection(db, 'security_logs'), payload);
  } catch {
    // Audit logging must remain non-blocking and never leak secrets
  }
}

export async function adminFetchSecurityLogs(): Promise<SecurityLogEntry[]> {
  try {
    const q = query(collection(db, 'security_logs'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<SecurityLogEntry, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'security_logs');
  }
}

export async function adminSaveSiteSettings(settings: SiteSettings): Promise<void> {
  const payload: Record<string, unknown> = {
    companyNameAr: clampStr(settings.companyNameAr, 140),
    companyNameEn: clampStr(settings.companyNameEn, 140),
    heroTitleAr: clampStr(settings.heroTitleAr, 180),
    heroTitleEn: clampStr(settings.heroTitleEn, 180),
    heroSubtitleAr: clampStr(settings.heroSubtitleAr, 400),
    heroSubtitleEn: clampStr(settings.heroSubtitleEn, 400),
    heroImageUrl: clampStr(settings.heroImageUrl, 500),
    aboutTextAr: clampStr(settings.aboutTextAr, 1500),
    aboutTextEn: clampStr(settings.aboutTextEn, 1500),
    visionAr: clampStr(settings.visionAr, 500),
    visionEn: clampStr(settings.visionEn, 500),
    missionAr: clampStr(settings.missionAr, 500),
    missionEn: clampStr(settings.missionEn, 500),
    valuesAr: clampStr(settings.valuesAr, 500),
    valuesEn: clampStr(settings.valuesEn, 500),
    phone: clampStr(settings.phone || settings.phoneSaudi, 40),
    whatsapp: clampStr(settings.whatsapp || settings.whatsappSaudi, 40),
    phoneSaudi: clampStr(settings.phoneSaudi, 40),
    whatsappSaudi: clampStr(settings.whatsappSaudi, 40),
    phoneYemen: clampStr(settings.phoneYemen, 40),
    whatsappYemen: clampStr(settings.whatsappYemen, 40),
    email: clampStr(settings.email, 140),
    addressAr: clampStr(settings.addressAr, 250),
    addressEn: clampStr(settings.addressEn, 250),
    workingHoursAr: clampStr(settings.workingHoursAr, 160),
    workingHoursEn: clampStr(settings.workingHoursEn, 160),
    socialInstagram: clampStr(settings.socialInstagram, 250),
    socialX: clampStr(settings.socialX, 250),
    socialFacebook: clampStr(settings.socialFacebook, 250),
    socialSnapchat: clampStr(settings.socialSnapchat, 250),
    timezone: clampStr(settings.timezone || 'Asia/Riyadh', 64),
    clockFormat: settings.clockFormat === '24h' ? '24h' : '12h',
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'site_settings', 'general'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/general');
  }
}

export async function adminFetchAdmins(): Promise<AdminUser[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AdminUser, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function adminAddAdmin(uid: string, email: string, displayName: string): Promise<void> {
  const cleanUid = uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: clampStr(email, 160),
      displayName: clampStr(displayName, 120),
      role: 'admin',
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${cleanUid}`);
  }
}

export async function adminRemoveAdmin(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

export async function adminSeedDefaultCatalog(): Promise<void> {
  try {
    const batch = writeBatch(db);
    const ts = serverTimestamp();

    batch.set(doc(db, 'site_settings', 'general'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: ts,
    });

    for (const s of DEFAULT_SERVICES) {
      const { id, ...rest } = s;
      batch.set(doc(db, 'services', id), { ...rest, updatedAt: ts });
    }
    for (const img of DEFAULT_SITE_IMAGES) {
      const { id, ...rest } = img;
      batch.set(doc(db, 'site_images', id), { ...rest, updatedAt: ts });
    }
    for (const faq of FAQ_ITEMS) {
      const { id, ...rest } = faq;
      batch.set(doc(db, 'faqs', id), { ...rest, updatedAt: ts });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

export async function adminCleanupDemoCatalog(): Promise<{
  deletedOffers: number;
  deletedPrograms: number;
  deletedDestinations: number;
}> {
  try {
    const [offersSnap, programsSnap, destSnap] = await Promise.all([
      getDocs(query(collection(db, 'offers'), limit(100))),
      getDocs(query(collection(db, 'hajj_umrah_programs'), limit(100))),
      getDocs(query(collection(db, 'destinations'), limit(100))),
    ]);

    const demoOfferSet = new Set<string>(KNOWN_DEMO_IDS.offers);
    const demoProgramSet = new Set<string>(KNOWN_DEMO_IDS.programs);
    const demoDestSet = new Set<string>(KNOWN_DEMO_IDS.destinations);

    const batch = writeBatch(db);
    let deletedOffers = 0;
    let deletedPrograms = 0;
    let deletedDestinations = 0;

    for (const d of offersSnap.docs) {
      if (demoOfferSet.has(d.id)) {
        batch.delete(d.ref);
        deletedOffers += 1;
      }
    }
    for (const d of programsSnap.docs) {
      if (demoProgramSet.has(d.id)) {
        batch.delete(d.ref);
        deletedPrograms += 1;
      }
    }
    for (const d of destSnap.docs) {
      if (demoDestSet.has(d.id)) {
        batch.delete(d.ref);
        deletedDestinations += 1;
      }
    }

    if (deletedOffers + deletedPrograms + deletedDestinations > 0) {
      await batch.commit();
    }

    return { deletedOffers, deletedPrograms, deletedDestinations };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'cleanup_demo_catalog');
  }
}

// ---------------- AL MASAR AI ASSISTANT SETTINGS & LOGS ----------------

export async function fetchAiAssistantSettings(): Promise<AiAssistantSettings> {
  try {
    const snap = await getDoc(doc(db, 'ai_assistant_settings', 'default'));
    if (!snap.exists()) return DEFAULT_AI_ASSISTANT_SETTINGS;
    return {
      ...DEFAULT_AI_ASSISTANT_SETTINGS,
      ...(snap.data() as Partial<AiAssistantSettings>),
    };
  } catch {
    return DEFAULT_AI_ASSISTANT_SETTINGS;
  }
}

export async function adminSaveAiAssistantSettings(
  settings: AiAssistantSettings
): Promise<void> {
  const payload: Record<string, unknown> = {
    enabled: Boolean(settings.enabled),
    assistantNameAr: clampStr(settings.assistantNameAr || DEFAULT_AI_ASSISTANT_SETTINGS.assistantNameAr, 100),
    assistantNameEn: clampStr(settings.assistantNameEn || DEFAULT_AI_ASSISTANT_SETTINGS.assistantNameEn, 100),
    taglineAr: clampStr(settings.taglineAr || DEFAULT_AI_ASSISTANT_SETTINGS.taglineAr, 160),
    taglineEn: clampStr(settings.taglineEn || DEFAULT_AI_ASSISTANT_SETTINGS.taglineEn, 160),
    welcomeMessageAr: clampStr(settings.welcomeMessageAr || DEFAULT_AI_ASSISTANT_SETTINGS.welcomeMessageAr, 600),
    welcomeMessageEn: clampStr(settings.welcomeMessageEn || DEFAULT_AI_ASSISTANT_SETTINGS.welcomeMessageEn, 600),
    personaAr: clampStr(settings.personaAr || '', 1000),
    personaEn: clampStr(settings.personaEn || '', 1000),
    approvedNotesAr: clampStr(settings.approvedNotesAr || '', 2500),
    approvedNotesEn: clampStr(settings.approvedNotesEn || '', 2500),
    allowedCategories: (settings.allowedCategories || []).slice(0, 8),
    voiceEnabled: Boolean(settings.voiceEnabled),
    ttsEnabled: Boolean(settings.ttsEnabled),
    ttsVoice: settings.ttsVoice || 'Zephyr',
    autoSpeakResponses: Boolean(settings.autoSpeakResponses),
    maxTurnsPerSession: Math.max(5, Math.min(60, Math.round(Number(settings.maxTurnsPerSession) || 24))),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'ai_assistant_settings', 'default'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'ai_assistant_settings/default');
  }
}

export async function logAiAssistantEvent(
  entry: Omit<AiAssistantLog, 'id' | 'createdAt'>
): Promise<void> {
  const payload: Record<string, unknown> = {
    eventType: entry.eventType,
    severity: entry.severity,
    summaryAr: clampStr(entry.summaryAr, 300),
    summaryEn: clampStr(entry.summaryEn, 300),
    createdAt: serverTimestamp(),
  };
  if (entry.errorCode && entry.errorCode.trim()) {
    payload.errorCode = clampStr(entry.errorCode, 80);
  }

  try {
    await addDoc(collection(db, 'ai_assistant_logs'), payload);
  } catch {
    // Non-blocking telemetry
  }
}

export async function adminFetchAiAssistantLogs(): Promise<AiAssistantLog[]> {
  try {
    const q = query(collection(db, 'ai_assistant_logs'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AiAssistantLog, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ai_assistant_logs');
  }
}

export async function adminDeleteAiAssistantLog(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ai_assistant_logs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ai_assistant_logs/${id}`);
  }
}

