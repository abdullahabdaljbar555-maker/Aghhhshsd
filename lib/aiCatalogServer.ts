import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_AI_ASSISTANT_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  FAQ_ITEMS,
  OFFER_CATEGORY_LABEL_MAP,
  SERVICE_CATEGORIES,
  inferCategoryForService,
  inferOfferServiceCategory,
  isOfferCurrentlyValid,
} from '../src/data/defaults.js';
import type {
  AiAssistantSettings,
  Destination,
  FaqItem,
  HajjUmrahProgram,
  ServiceCategoryKey,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../src/types.js';

export interface PublicCatalogSnapshot {
  fetchedAt: number;
  todayIso: string;
  siteSettings: SiteSettings;
  aiSettings: AiAssistantSettings;
  services: TravelService[];
  offers: TravelOffer[];
  programs: HajjUmrahProgram[];
  destinations: Destination[];
  faqs: FaqItem[];
}

interface CacheState {
  snapshot: PublicCatalogSnapshot | null;
  expiresAt: number;
}

const CATALOG_CACHE_TTL_MS = 45_000;
let catalogCache: CacheState = { snapshot: null, expiresAt: 0 };

function loadFirebaseIds(): { projectId: string; databaseId: string } {
  const envProject = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '';
  const envDb = process.env.FIREBASE_DATABASE_ID || '(default)';
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
      };
      return {
        projectId: envProject || parsed.projectId || '',
        databaseId: parsed.firestoreDatabaseId || envDb || '(default)',
      };
    }
  } catch {
    // Use env fallback
  }
  return { projectId: envProject, databaseId: envDb };
}

type FirestoreRestValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc<T>(docObj: {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}): (T & { id: string }) | null {
  if (!docObj || !docObj.fields) return null;
  const id = (docObj.name || '').split('/').pop() || '';
  const result: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(docObj.fields)) {
    result[k] = decodeFirestoreValue(v);
  }
  return result as T & { id: string };
}

async function fetchPublicDoc<T>(
  projectId: string,
  databaseId: string,
  docPath: string
): Promise<T | null> {
  if (!projectId) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/${docPath}`;
  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { name?: string; fields?: Record<string, FirestoreRestValue> };
    return decodeFirestoreDoc<T>(json);
  } catch {
    return null;
  }
}

async function runPublicActiveCollectionQuery<T extends { isActive?: boolean; sortOrder?: number }>(
  projectId: string,
  databaseId: string,
  collectionId: string,
  requireIsActive = true
): Promise<T[]> {
  if (!projectId) return [];
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents:runQuery`;

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId }],
    limit: 80,
  };

  if (requireIsActive) {
    structuredQuery.where = {
      fieldFilter: {
        field: { fieldPath: 'isActive' },
        op: 'EQUAL',
        value: { booleanValue: true },
      },
    };
  }

  try {
    const resp = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery }),
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) return [];
    const rows = (await resp.json()) as Array<{
      document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
    }>;
    const out: T[] = [];
    for (const row of rows) {
      if (row.document) {
        const decoded = decodeFirestoreDoc<T>(row.document);
        if (decoded && (!requireIsActive || decoded.isActive === true)) {
          out.push(decoded);
        }
      }
    }
    return out.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch {
    return [];
  }
}

export function invalidatePublicCatalogCache(): void {
  catalogCache = { snapshot: null, expiresAt: 0 };
}

export async function getPublicCatalogSnapshot(forceRefresh = false): Promise<PublicCatalogSnapshot> {
  const now = Date.now();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!forceRefresh && catalogCache.snapshot && now < catalogCache.expiresAt) {
    // Re-filter date validity even on cached snapshots so midnight expiry is immediate
    return {
      ...catalogCache.snapshot,
      todayIso,
      offers: catalogCache.snapshot.offers.filter((o) => isOfferCurrentlyValid(o, todayIso)),
    };
  }

  const { projectId, databaseId } = loadFirebaseIds();

  // Strictly fetch public active catalog collections only — never private PII collections
  const [siteCfg, aiCfg, svcList, offersList, programsList, destList, faqsList] = await Promise.all([
    fetchPublicDoc<SiteSettings>(projectId, databaseId, 'site_settings/general'),
    fetchPublicDoc<AiAssistantSettings>(projectId, databaseId, 'ai_assistant_settings/default'),
    runPublicActiveCollectionQuery<TravelService>(projectId, databaseId, 'services', true),
    runPublicActiveCollectionQuery<TravelOffer>(projectId, databaseId, 'offers', true),
    runPublicActiveCollectionQuery<HajjUmrahProgram>(projectId, databaseId, 'hajj_umrah_programs', true),
    runPublicActiveCollectionQuery<Destination>(projectId, databaseId, 'destinations', true),
    runPublicActiveCollectionQuery<FaqItem>(projectId, databaseId, 'faqs', true),
  ]);

  const mergedSiteSettings: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...(siteCfg || {}),
    phoneSaudi: siteCfg?.phoneSaudi || DEFAULT_SITE_SETTINGS.phoneSaudi,
    whatsappSaudi: siteCfg?.whatsappSaudi || DEFAULT_SITE_SETTINGS.whatsappSaudi,
    phoneYemen: siteCfg?.phoneYemen || DEFAULT_SITE_SETTINGS.phoneYemen,
    whatsappYemen: siteCfg?.whatsappYemen || DEFAULT_SITE_SETTINGS.whatsappYemen,
  };

  const mergedAiSettings: AiAssistantSettings = {
    ...DEFAULT_AI_ASSISTANT_SETTINGS,
    ...(aiCfg || {}),
  };

  const allowedSet = new Set<ServiceCategoryKey>(
    Array.isArray(mergedAiSettings.allowedCategories) && mergedAiSettings.allowedCategories.length > 0
      ? mergedAiSettings.allowedCategories
      : SERVICE_CATEGORIES.map((c) => c.key)
  );

  const rawServices = svcList.length > 0 ? svcList : DEFAULT_SERVICES;
  const filteredServices = rawServices.filter((s) => allowedSet.has(inferCategoryForService(s)));

  // Offers, Programs, Destinations come strictly from live Firestore — zero fabricated fallbacks!
  const validOffers = offersList.filter((offer) => {
    if (!isOfferCurrentlyValid(offer, todayIso)) return false;
    const cat = inferOfferServiceCategory(offer);
    if (cat === 'hajj' || cat === 'umrah' || cat === 'family_visit' || cat === 'work_visa') {
      return allowedSet.has('hajj-umrah-visas');
    }
    if (cat === 'flight') return allowedSet.has('flight-tickets');
    if (cat === 'transport') return allowedSet.has('international-transport');
    return true;
  });

  const snapshot: PublicCatalogSnapshot = {
    fetchedAt: now,
    todayIso,
    siteSettings: mergedSiteSettings,
    aiSettings: mergedAiSettings,
    services: filteredServices,
    offers: validOffers,
    programs: programsList.filter((p) => p.isActive),
    destinations: destList.filter((d) => d.isActive),
    faqs: faqsList.length > 0 ? faqsList : FAQ_ITEMS,
  };

  catalogCache = {
    snapshot,
    expiresAt: now + CATALOG_CACHE_TTL_MS,
  };

  return snapshot;
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip tashkeel & tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreMatch(haystack: string, tokens: string[]): number {
  if (!haystack || tokens.length === 0) return 0;
  const norm = normalizeSearchText(haystack);
  let score = 0;
  for (const tok of tokens) {
    if (tok.length < 2) continue;
    if (norm.includes(tok)) score += 2;
  }
  return score;
}

export interface CompactCatalogContext {
  counts: {
    activeServices: number;
    activeOffers: number;
    activeUmrahOffers: number;
    activeHajjOffers: number;
    activePrograms: number;
    activeDestinations: number;
    activeFaqs: number;
  };
  services: Array<{
    id: string;
    slug: string;
    bookingType: string;
    titleAr: string;
    titleEn: string;
    shortDescAr: string;
    shortDescEn: string;
  }>;
  offers: Array<{
    id: string;
    category: string;
    categoryAr: string;
    titleAr: string;
    titleEn: string;
    descriptionAr: string;
    descriptionEn: string;
    destinationAr?: string;
    durationAr?: string;
    priceLabelAr?: string;
    priceLabelEn?: string;
    validFrom?: string;
    validUntil?: string;
  }>;
  programs: Array<{
    id: string;
    category: string;
    titleAr: string;
    titleEn: string;
    descriptionAr: string;
    descriptionEn: string;
    durationAr?: string;
    priceLabelAr?: string;
    priceLabelEn?: string;
  }>;
  destinations: Array<{
    id: string;
    nameAr: string;
    nameEn: string;
    countryAr: string;
    descriptionAr: string;
  }>;
  faqs: Array<{
    id: string;
    questionAr: string;
    answerAr: string;
    questionEn: string;
    answerEn: string;
  }>;
}

export function buildTargetedCatalogContext(
  snapshot: PublicCatalogSnapshot,
  queryText: string
): CompactCatalogContext {
  const normQuery = normalizeSearchText(queryText);
  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);

  const rankedOffers = [...snapshot.offers]
    .map((o) => {
      const cat = inferOfferServiceCategory(o);
      const catLabel = OFFER_CATEGORY_LABEL_MAP[cat]?.ar || '';
      const text = `${o.titleAr} ${o.titleEn} ${o.descriptionAr} ${o.descriptionEn} ${o.destinationAr || ''} ${catLabel}`;
      return { o, cat, catLabel, score: scoreMatch(text, tokens) };
    })
    .sort((a, b) => b.score - a.score || (a.o.sortOrder ?? 0) - (b.o.sortOrder ?? 0))
    .slice(0, 8);

  const rankedPrograms = [...snapshot.programs]
    .map((p) => {
      const text = `${p.category} ${p.titleAr} ${p.titleEn} ${p.descriptionAr} ${p.descriptionEn}`;
      return { p, score: scoreMatch(text, tokens) };
    })
    .sort((a, b) => b.score - a.score || (a.p.sortOrder ?? 0) - (b.p.sortOrder ?? 0))
    .slice(0, 6);

  const rankedServices = [...snapshot.services]
    .map((s) => {
      const text = `${s.titleAr} ${s.titleEn} ${s.shortDescAr} ${s.shortDescEn} ${s.bookingType}`;
      return { s, score: scoreMatch(text, tokens) };
    })
    .sort((a, b) => b.score - a.score || (a.s.sortOrder ?? 0) - (b.s.sortOrder ?? 0))
    .slice(0, 9);

  const rankedDestinations = [...snapshot.destinations]
    .map((d) => {
      const text = `${d.nameAr} ${d.nameEn} ${d.countryAr} ${d.countryEn} ${d.descriptionAr}`;
      return { d, score: scoreMatch(text, tokens) };
    })
    .sort((a, b) => b.score - a.score || (a.d.sortOrder ?? 0) - (b.d.sortOrder ?? 0))
    .slice(0, 5);

  const rankedFaqs = [...snapshot.faqs]
    .map((f) => {
      const text = `${f.questionAr} ${f.answerAr} ${f.questionEn} ${f.answerEn}`;
      return { f, score: scoreMatch(text, tokens) };
    })
    .sort((a, b) => b.score - a.score || (a.f.sortOrder ?? 0) - (b.f.sortOrder ?? 0))
    .slice(0, 6);

  const activeUmrahOffers = snapshot.offers.filter(
    (o) => inferOfferServiceCategory(o) === 'umrah'
  ).length;
  const activeHajjOffers = snapshot.offers.filter(
    (o) => inferOfferServiceCategory(o) === 'hajj'
  ).length;

  return {
    counts: {
      activeServices: snapshot.services.length,
      activeOffers: snapshot.offers.length,
      activeUmrahOffers,
      activeHajjOffers,
      activePrograms: snapshot.programs.length,
      activeDestinations: snapshot.destinations.length,
      activeFaqs: snapshot.faqs.length,
    },
    services: rankedServices.map(({ s }) => ({
      id: s.id,
      slug: s.slug,
      bookingType: s.bookingType,
      titleAr: s.titleAr,
      titleEn: s.titleEn,
      shortDescAr: s.shortDescAr,
      shortDescEn: s.shortDescEn,
    })),
    offers: rankedOffers.map(({ o, cat, catLabel }) => ({
      id: o.id,
      category: cat,
      categoryAr: catLabel,
      titleAr: o.titleAr,
      titleEn: o.titleEn,
      descriptionAr: o.descriptionAr,
      descriptionEn: o.descriptionEn,
      destinationAr: o.destinationAr || undefined,
      durationAr: o.durationAr || undefined,
      priceLabelAr: o.priceLabelAr || undefined,
      priceLabelEn: o.priceLabelEn || undefined,
      validFrom: o.validFrom || undefined,
      validUntil: o.validUntil || undefined,
    })),
    programs: rankedPrograms.map(({ p }) => ({
      id: p.id,
      category: p.category,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      descriptionAr: p.descriptionAr,
      descriptionEn: p.descriptionEn,
      durationAr: p.durationAr || undefined,
      priceLabelAr: p.priceLabelAr || undefined,
      priceLabelEn: p.priceLabelEn || undefined,
    })),
    destinations: rankedDestinations.map(({ d }) => ({
      id: d.id,
      nameAr: d.nameAr,
      nameEn: d.nameEn,
      countryAr: d.countryAr,
      descriptionAr: d.descriptionAr,
    })),
    faqs: rankedFaqs.map(({ f }) => ({
      id: f.id,
      questionAr: f.questionAr,
      answerAr: f.answerAr,
      questionEn: f.questionEn,
      answerEn: f.answerEn,
    })),
  };
}
