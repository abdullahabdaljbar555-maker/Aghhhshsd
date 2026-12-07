export type Language = 'ar' | 'en';

export type ServiceBookingType =
  | 'flight'
  | 'hajj'
  | 'umrah'
  | 'hotel'
  | 'transport'
  | 'consultation'
  | 'package'
  | 'visa'
  | 'security_approval';

export type ServiceCategoryKey =
  | 'hajj-umrah-visas'
  | 'flight-tickets'
  | 'international-transport'
  | 'special-approvals';

export type BookingStatus =
  | 'new'
  | 'reviewing'
  | 'contacted'
  | 'confirmed'
  | 'in_progress'
  | 'awaiting_info'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface BookingRequest {
  id?: string;
  referenceCode: string;
  fullName: string;
  countryCode: string;
  phone: string;
  serviceType: ServiceBookingType;
  originCountry: string;
  destination: string;
  travelDate: string;
  adultsCount: number;
  childrenCount: number;
  details?: string;
  relatedItemTitle?: string;
  status: BookingStatus;
  statusReason?: string;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingStatusLookup {
  id?: string;
  referenceCode: string;
  serviceType: ServiceBookingType;
  destinationLabel: string;
  status: BookingStatus;
  statusReason?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ContactStatus = 'unread' | 'read' | 'replied';

export interface ContactMessage {
  id?: string;
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: ContactStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TravelService {
  id: string;
  slug: string;
  category?: ServiceCategoryKey;
  titleAr: string;
  titleEn: string;
  shortDescAr: string;
  shortDescEn: string;
  fullDescAr: string;
  fullDescEn: string;
  imageUrl?: string;
  bookingType: ServiceBookingType;
  featuresAr?: string[];
  featuresEn?: string[];
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface ServiceCategoryMeta {
  key: ServiceCategoryKey;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl: string;
  secondaryImageUrl?: string;
  defaultBookingType: ServiceBookingType;
}

export interface HajjUmrahProgram {
  id: string;
  category: 'hajj' | 'umrah';
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  descriptionAr: string;
  descriptionEn: string;
  accommodationAr?: string;
  accommodationEn?: string;
  transportAr?: string;
  transportEn?: string;
  durationAr?: string;
  durationEn?: string;
  priceLabelAr?: string;
  priceLabelEn?: string;
  featuresAr?: string[];
  featuresEn?: string[];
  imageUrl?: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export type ServiceOfferCategory =
  | 'hajj'
  | 'umrah'
  | 'family_visit'
  | 'work_visa'
  | 'flight'
  | 'transport';

export type OfferCategory =
  | ServiceOfferCategory
  | 'travel'
  | 'hotel'
  | 'package'
  | 'seasonal';

export interface TravelOffer {
  id: string;
  category: OfferCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  detailsAr?: string;
  detailsEn?: string;
  destinationAr?: string;
  destinationEn?: string;
  durationAr?: string;
  durationEn?: string;
  priceLabelAr?: string;
  priceLabelEn?: string;
  previousPriceAr?: string;
  previousPriceEn?: string;
  validFrom?: string;
  validUntil?: string;
  imageUrl?: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface Destination {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  descriptionAr: string;
  descriptionEn: string;
  bestSeasonAr?: string;
  bestSeasonEn?: string;
  imageUrl?: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface SiteImage {
  id: string;
  slotKey: string;
  titleAr: string;
  titleEn: string;
  category?: string;
  imageUrl: string;
  altAr?: string;
  altEn?: string;
  updatedAt?: unknown;
}

export interface SiteSettings {
  companyNameAr: string;
  companyNameEn: string;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  heroImageUrl?: string;
  aboutTextAr?: string;
  aboutTextEn?: string;
  visionAr?: string;
  visionEn?: string;
  missionAr?: string;
  missionEn?: string;
  valuesAr?: string;
  valuesEn?: string;
  phone?: string;
  whatsapp?: string;
  phoneSaudi?: string;
  whatsappSaudi?: string;
  phoneYemen?: string;
  whatsappYemen?: string;
  email?: string;
  addressAr?: string;
  addressEn?: string;
  workingHoursAr?: string;
  workingHoursEn?: string;
  socialInstagram?: string;
  socialX?: string;
  socialFacebook?: string;
  socialSnapchat?: string;
  timezone?: string;
  clockFormat?: '12h' | '24h';
  updatedAt?: unknown;
}

export type FaqCategory = 'general' | 'hajj_umrah' | 'flights' | 'visas' | 'transport';

export interface FaqItem {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category?: FaqCategory;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export type SecurityEventType =
  | 'admin_login_success'
  | 'admin_login_denied'
  | 'admin_session_expired'
  | 'admin_action';

export interface SecurityLogEntry {
  id?: string;
  eventType: SecurityEventType;
  severity: 'info' | 'warning' | 'critical';
  actorEmail?: string;
  summaryAr: string;
  summaryEn: string;
  targetPath?: string;
  createdAt?: unknown;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'admin';
  addedAt?: unknown;
}

export interface BookingPrefill {
  serviceType?: ServiceBookingType;
  destination?: string;
  relatedItemTitle?: string;
  originCountry?: string;
  travelDate?: string;
  adultsCount?: number;
}

export type TtsVoiceName =
  | 'Zephyr'
  | 'Puck'
  | 'Charon'
  | 'Kore'
  | 'Fenrir'
  | 'Aoede'
  | 'Leda'
  | 'Orus';

export interface AiAssistantSettings {
  enabled: boolean;
  assistantNameAr: string;
  assistantNameEn: string;
  taglineAr: string;
  taglineEn: string;
  welcomeMessageAr: string;
  welcomeMessageEn: string;
  personaAr: string;
  personaEn: string;
  approvedNotesAr: string;
  approvedNotesEn: string;
  allowedCategories: ServiceCategoryKey[];
  voiceEnabled: boolean;
  ttsEnabled: boolean;
  ttsVoice: TtsVoiceName;
  autoSpeakResponses: boolean;
  maxTurnsPerSession: number;
  updatedAt?: unknown;
}

export type AiLogEventType =
  | 'conversation_started'
  | 'inquiry_answered'
  | 'off_topic_blocked'
  | 'injection_blocked'
  | 'voice_used'
  | 'booking_submitted'
  | 'technical_error';

export interface AiAssistantLog {
  id?: string;
  eventType: AiLogEventType;
  severity: 'info' | 'warning' | 'critical';
  summaryAr: string;
  summaryEn: string;
  errorCode?: string;
  createdAt?: unknown;
}

export interface AiVerifiedCard {
  kind: 'offer' | 'service' | 'program';
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl?: string;
  priceLabelAr?: string;
  priceLabelEn?: string;
  validFrom?: string;
  validUntil?: string;
  categoryLabelAr?: string;
  categoryLabelEn?: string;
  detailPath: string;
  bookingPrefill: BookingPrefill;
}

export interface AiBookingDraft {
  serviceType?: ServiceBookingType;
  originCountry?: string;
  destination?: string;
  travelDate?: string;
  adultsCount?: number;
  childrenCount?: number;
  fullName?: string;
  countryCode?: string;
  phone?: string;
  details?: string;
  relatedItemTitle?: string;
  readyToConfirm?: boolean;
}

