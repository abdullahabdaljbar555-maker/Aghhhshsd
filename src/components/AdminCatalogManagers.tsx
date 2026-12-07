import React, { useRef, useState } from 'react';
import { Loader2, PauseCircle, PlayCircle, Plus, Save, Trash2, Upload } from 'lucide-react';
import {
  GENERATED_IMAGES,
  OFFER_CATEGORIES_META,
  OFFER_CATEGORY_LABEL_MAP,
  SERVICE_CATEGORIES,
  SERVICE_TYPE_LABELS,
  TIMEZONE_OPTIONS,
  inferOfferServiceCategory,
  isOfferCurrentlyValid,
} from '../data/defaults';
import { auth } from '../firebase';
import {
  adminAddAdmin,
  adminDeleteDestination,
  adminDeleteOffer,
  adminDeleteProgram,
  adminDeleteService,
  adminDeleteSiteImage,
  adminRemoveAdmin,
  adminSaveDestination,
  adminSaveOffer,
  adminSaveProgram,
  adminSaveService,
  adminSaveSiteImage,
  adminSaveSiteSettings,
  adminUploadMediaAsset,
  logSecurityEvent,
} from '../services/firestoreService';
import { SmartImage } from './SmartImage';

function logAdminMutation(
  summaryAr: string,
  summaryEn: string,
  targetPath: string,
  severity: 'info' | 'warning' = 'info'
) {
  void logSecurityEvent({
    eventType: 'admin_action',
    severity,
    actorEmail: auth.currentUser?.email || undefined,
    summaryAr,
    summaryEn,
    targetPath,
  });
}
import type {
  AdminUser,
  Destination,
  HajjUmrahProgram,
  Language,
  ServiceBookingType,
  ServiceCategoryKey,
  ServiceOfferCategory,
  SiteImage,
  SiteSettings,
  TravelOffer,
  TravelService,
} from '../types';

const PRESET_IMAGES = [
  { label: 'صالة المطار / Airport Hub', url: GENERATED_IMAGES.internationalAirportHub },
  { label: 'الخطوط اليمنية / Yemenia Airliner', url: GENERATED_IMAGES.yemeniaAirliner },
  { label: 'الحرم المكي / Makkah Haram', url: GENERATED_IMAGES.heroMakkah },
  { label: 'المسجد النبوي / Madinah', url: GENERATED_IMAGES.madinahNabawi },
  { label: 'الجوازات والتأشيرات / Passports & Visas', url: GENERATED_IMAGES.passportsVisasDesk },
  { label: 'باص النقل الدولي / Coach Bus', url: GENERATED_IMAGES.internationalCoachBus },
  { label: 'مصر والأردن / Egypt & Jordan', url: GENERATED_IMAGES.egyptJordanTravel },
  { label: 'الطيران الدولي / Aviation', url: GENERATED_IMAGES.luxuryAviation },
  { label: 'جناح فندقي / Hotel Suite', url: GENERATED_IMAGES.luxuryHotelSuite },
  { label: 'إسطنبول / Bosphorus', url: GENERATED_IMAGES.destinationBosphorus },
  { label: 'النقل الخاص / VIP Transfer', url: GENERATED_IMAGES.vipTransfer },
];

async function compressImageFileForFirestore(
  file: File
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image'));
      el.src = objectUrl;
    });

    const encodeAt = (maxDim: number, mime: 'image/webp' | 'image/jpeg', quality: number) => {
      const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL(mime, quality);
    };

    const mimeCandidates: ('image/webp' | 'image/jpeg')[] = ['image/webp', 'image/jpeg'];
    for (const maxDim of [1200, 900, 720]) {
      for (const mime of mimeCandidates) {
        for (const q of [0.82, 0.7, 0.56, 0.42]) {
          const dataUrl = encodeAt(maxDim, mime, q);
          const actualMime = dataUrl.startsWith('data:image/webp')
            ? 'image/webp'
            : 'image/jpeg';
          if (dataUrl.length <= 340000) {
            return { dataUrl, mimeType: actualMime };
          }
        }
      }
    }
    throw new Error('Image remains too large after compression');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function ImageUrlInput({
  value,
  onChange,
  label,
  lang = 'ar',
  onToast,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  lang?: Language;
  onToast?: (type: 'success' | 'error', text: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onToast?.(
        'error',
        lang === 'ar'
          ? 'يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.'
          : 'Please choose a JPG, PNG, or WEBP image.'
      );
      return;
    }

    setUploading(true);
    try {
      const { dataUrl, mimeType } = await compressImageFileForFirestore(file);
      const mediaUri = await adminUploadMediaAsset(dataUrl, mimeType, file.name);
      onChange(mediaUri);
      onToast?.(
        'success',
        lang === 'ar' ? 'تم رفع الصورة وضغطها بنجاح.' : 'Image uploaded successfully.'
      );
    } catch {
      onToast?.(
        'error',
        lang === 'ar'
          ? 'تعذر رفع الصورة. تأكد من صلاحية الملف أو اختر صورة أصغر.'
          : 'Failed to upload image. Please check the file or choose a smaller one.'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-medium text-neutral-700">{label}</label>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#050505] border border-[#C9982D]/70 hover:border-[#E0B85A] text-[#EDD5A4] text-[11px] font-bold rounded-lg transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>
              {uploading
                ? lang === 'ar'
                  ? 'جاري الرفع...'
                  : 'Uploading...'
                : lang === 'ar'
                  ? 'رفع صورة من الجهاز'
                  : 'Upload from Device'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {value && (
          <div className="w-16 h-12 rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0">
            <SmartImage src={value} alt={label} className="w-full h-full object-cover" />
          </div>
        )}
        <input
          type="text"
          maxLength={500}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/src/assets/images/... or media://..."
          dir="ltr"
          className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESET_IMAGES.map((img) => (
          <button
            key={img.url}
            type="button"
            onClick={() => onChange(img.url)}
            className={`px-2 py-1 rounded border text-[11px] transition-colors ${
              value === img.url
                ? 'bg-[#050505] text-white border-[#050505]'
                : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-400'
            }`}
          >
            {img.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------- PROGRAMS MANAGER ----------------
export const ProgramsManager: React.FC<{
  lang: Language;
  programs: HajjUmrahProgram[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, programs, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<HajjUmrahProgram | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: `prog-${Date.now()}`,
      category: 'umrah',
      titleAr: '',
      titleEn: '',
      subtitleAr: '',
      subtitleEn: '',
      descriptionAr: '',
      descriptionEn: '',
      accommodationAr: '',
      accommodationEn: '',
      transportAr: '',
      transportEn: '',
      durationAr: '',
      durationEn: '',
      priceLabelAr: '',
      priceLabelEn: '',
      featuresAr: [],
      featuresEn: [],
      imageUrl: GENERATED_IMAGES.heroMakkah,
      isActive: true,
      sortOrder: programs.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveProgram(editing);
      logAdminMutation(
        `تحديث أو إضافة برنامج حج/عمرة: ${editing.titleAr}`,
        `Saved Hajj/Umrah program: ${editing.titleEn}`,
        `hajj_umrah_programs/${editing.id}`
      );
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ البرنامج بنجاح.' : 'Program saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ البرنامج.' : 'Failed to save program.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteProgram(id);
      logAdminMutation(
        `حذف برنامج حج/عمرة (${id})`,
        `Deleted Hajj/Umrah program (${id})`,
        `hajj_umrah_programs/${id}`,
        'warning'
      );
      await onRefresh();
      onToast('success', lang === 'ar' ? 'تم حذف البرنامج.' : 'Program deleted.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حذف البرنامج.' : 'Failed to delete program.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-[#050505]">
          {lang === 'ar' ? 'إدارة برامج الحج والعمرة' : 'Manage Hajj & Umrah Programs'}
        </h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg hover:bg-[#141414]"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة برنامج' : 'Add Program'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'التصنيف' : 'Category'}
              </label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as 'hajj' | 'umrah' })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              >
                <option value="umrah">{lang === 'ar' ? 'عمرة' : 'Umrah'}</option>
                <option value="hajj">{lang === 'ar' ? 'حج' : 'Hajj'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'العنوان (عربي)' : 'Title (Arabic)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleAr}
                onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'العنوان (إنجليزي)' : 'Title (English)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleEn}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف (عربي)' : 'Description (Arabic)'}
              </label>
              <textarea
                rows={3}
                required
                value={editing.descriptionAr}
                onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف (إنجليزي)' : 'Description (English)'}
              </label>
              <textarea
                rows={3}
                required
                value={editing.descriptionEn}
                onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السكن والفنادق (عربي)' : 'Accommodation (Arabic)'}
              </label>
              <input
                type="text"
                value={editing.accommodationAr || ''}
                onChange={(e) => setEditing({ ...editing, accommodationAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'النقل والمواصلات (عربي)' : 'Transport (Arabic)'}
              </label>
              <input
                type="text"
                value={editing.transportAr || ''}
                onChange={(e) => setEditing({ ...editing, transportAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر المعروض (عربي — اختياري)' : 'Price Label (Arabic)'}
              </label>
              <input
                type="text"
                value={editing.priceLabelAr || ''}
                onChange={(e) => setEditing({ ...editing, priceLabelAr: e.target.value })}
                placeholder={lang === 'ar' ? 'اتركه فارغاً ليظهر: السعر عند الطلب' : 'Optional'}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر المعروض (إنجليزي — اختياري)' : 'Price Label (English)'}
              </label>
              <input
                type="text"
                value={editing.priceLabelEn || ''}
                onChange={(e) => setEditing({ ...editing, priceLabelEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <ImageUrlInput
            label={lang === 'ar' ? 'صورة البرنامج' : 'Program Image'}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'مفعل وظاهر في الموقع' : 'Active & Visible'}</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium border border-neutral-300 rounded-lg"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
              >
                <Save className="w-3.5 h-3.5 text-[#C9982D]" />
                <span>{saving ? '...' : lang === 'ar' ? 'حفظ' : 'Save'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
            <tr>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'البرنامج' : 'Program'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الفئة' : 'Type'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'السعر' : 'Price'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {programs.map((p) => (
              <tr key={p.id} className="hover:bg-neutral-50/70">
                <td className="py-3 px-4 font-semibold text-[#050505]">
                  {lang === 'ar' ? p.titleAr : p.titleEn}
                </td>
                <td className="py-3 px-4 text-neutral-600">
                  {p.category === 'hajj' ? (lang === 'ar' ? 'حج' : 'Hajj') : (lang === 'ar' ? 'عمرة' : 'Umrah')}
                </td>
                <td className="py-3 px-4 text-neutral-600">
                  {(lang === 'ar' ? p.priceLabelAr : p.priceLabelEn) || (lang === 'ar' ? 'عند الطلب' : 'On request')}
                </td>
                <td className="py-3 px-4 text-xs">
                  {p.isActive ? (lang === 'ar' ? 'مفعل' : 'Active') : (lang === 'ar' ? 'مخفي' : 'Hidden')}
                </td>
                <td className="py-3 px-4 text-end space-x-2 space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                  >
                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------- OFFERS MANAGER ----------------
export const OffersManager: React.FC<{
  lang: Language;
  offers: TravelOffer[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, offers, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<TravelOffer | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceOfferCategory>('all');

  const startNew = () => {
    setEditing({
      id: `offer-${Date.now()}`,
      category: categoryFilter === 'all' ? 'umrah' : categoryFilter,
      titleAr: '',
      titleEn: '',
      descriptionAr: '',
      descriptionEn: '',
      detailsAr: '',
      detailsEn: '',
      destinationAr: '',
      destinationEn: '',
      durationAr: '',
      durationEn: '',
      priceLabelAr: '',
      priceLabelEn: '',
      previousPriceAr: '',
      previousPriceEn: '',
      validFrom: '',
      validUntil: '',
      imageUrl:
        categoryFilter === 'all'
          ? GENERATED_IMAGES.heroMakkah
          : OFFER_CATEGORIES_META.find((c) => c.key === categoryFilter)?.defaultImageUrl ||
            GENERATED_IMAGES.heroMakkah,
      isActive: true,
      sortOrder: offers.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (
      editing.validFrom &&
      editing.validUntil &&
      editing.validFrom > editing.validUntil
    ) {
      onToast(
        'error',
        lang === 'ar'
          ? 'تاريخ انتهاء العرض يجب أن يكون بعد تاريخ البداية.'
          : 'Offer end date must be on or after the start date.'
      );
      return;
    }

    setSaving(true);
    try {
      await adminSaveOffer(editing);
      logAdminMutation(
        `تحديث أو إضافة عرض: ${editing.titleAr}`,
        `Saved offer: ${editing.titleEn}`,
        `offers/${editing.id}`
      );
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ العرض بنجاح.' : 'Offer saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ العرض.' : 'Failed to save offer.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (offer: TravelOffer) => {
    setTogglingId(offer.id);
    try {
      await adminSaveOffer({ ...offer, isActive: !offer.isActive });
      logAdminMutation(
        `${!offer.isActive ? 'تفعيل' : 'إيقاف'} عرض: ${offer.titleAr}`,
        `${!offer.isActive ? 'Activated' : 'Paused'} offer: ${offer.titleEn}`,
        `offers/${offer.id}`
      );
      await onRefresh();
      onToast(
        'success',
        !offer.isActive
          ? lang === 'ar'
            ? 'تم تفعيل العرض وظهوره في الموقع.'
            : 'Offer activated.'
          : lang === 'ar'
            ? 'تم إيقاف العرض مؤقتاً.'
            : 'Offer paused.'
      );
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر تحديث حالة العرض.' : 'Failed to update offer status.');
    } finally {
      setTogglingId(null);
    }
  };

  const displayedOffers = offers.filter((o) =>
    categoryFilter === 'all' ? true : inferOfferServiceCategory(o) === categoryFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#050505]">
            {lang === 'ar' ? 'إدارة العروض المصنفة حسب الخدمات' : 'Manage Service Offers'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {lang === 'ar'
              ? 'إضافة وتعديل العروض، رفع الصور، تحديد الأسعار وتواريخ الصلاحية، وتفعيل أو إيقاف العرض.'
              : 'Create, edit, upload images, manage genuine pricing & validity dates, and toggle offer visibility.'}
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#050505] border border-[#C9982D]/75 text-[#EDD5A4] text-xs font-bold rounded-xl hover:bg-[#141414]"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة عرض جديد' : 'Add Offer'}</span>
        </button>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-neutral-100 rounded-xl border border-neutral-200/80">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            categoryFilter === 'all'
              ? 'bg-[#050505] text-[#EDD5A4]'
              : 'text-neutral-600 hover:text-[#050505]'
          }`}
        >
          {lang === 'ar' ? `الكل (${offers.length})` : `All (${offers.length})`}
        </button>
        {OFFER_CATEGORIES_META.map((cat) => {
          const count = offers.filter((o) => inferOfferServiceCategory(o) === cat.key).length;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                categoryFilter === cat.key
                  ? 'bg-[#050505] text-[#EDD5A4]'
                  : 'text-neutral-600 hover:text-[#050505]'
              }`}
            >
              {lang === 'ar' ? cat.titleAr : cat.titleEn} ({count})
            </button>
          );
        })}
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#C9982D]/35 rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تصنيف الخدمة' : 'Service Category'}
              </label>
              <select
                value={inferOfferServiceCategory(editing)}
                onChange={(e) => {
                  const nextCat = e.target.value as ServiceOfferCategory;
                  const meta = OFFER_CATEGORIES_META.find((c) => c.key === nextCat);
                  setEditing({
                    ...editing,
                    category: nextCat,
                    imageUrl: editing.imageUrl || meta?.defaultImageUrl || '',
                  });
                }}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              >
                {OFFER_CATEGORIES_META.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {lang === 'ar' ? cat.titleAr : cat.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'عنوان العرض (عربي)' : 'Offer Title (Arabic)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleAr}
                onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'عنوان العرض (إنجليزي)' : 'Offer Title (English)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleEn}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف المختصر (عربي)' : 'Short Summary (Arabic)'}
              </label>
              <textarea
                rows={2}
                required
                value={editing.descriptionAr}
                onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف المختصر (إنجليزي)' : 'Short Summary (English)'}
              </label>
              <textarea
                rows={2}
                required
                value={editing.descriptionEn}
                onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تفاصيل العرض الكاملة (عربي - اختياري)' : 'Full Details (AR - Optional)'}
              </label>
              <textarea
                rows={3}
                value={editing.detailsAr || ''}
                onChange={(e) => setEditing({ ...editing, detailsAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تفاصيل العرض الكاملة (إنجليزي - اختياري)' : 'Full Details (EN - Optional)'}
              </label>
              <textarea
                rows={3}
                value={editing.detailsEn || ''}
                onChange={(e) => setEditing({ ...editing, detailsEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوجهة (عربي)' : 'Destination (AR)'}
              </label>
              <input
                type="text"
                value={editing.destinationAr || ''}
                onChange={(e) => setEditing({ ...editing, destinationAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوجهة (إنجليزي)' : 'Destination (EN)'}
              </label>
              <input
                type="text"
                value={editing.destinationEn || ''}
                onChange={(e) => setEditing({ ...editing, destinationEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'المدة / النطاق (عربي - اختياري)' : 'Duration (AR - Optional)'}
              </label>
              <input
                type="text"
                value={editing.durationAr || ''}
                onChange={(e) => setEditing({ ...editing, durationAr: e.target.value })}
                placeholder={lang === 'ar' ? 'مثال: 7 أيام / ذهاب وعودة' : 'e.g. 7 Days'}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'المدة / النطاق (إنجليزي - اختياري)' : 'Duration (EN - Optional)'}
              </label>
              <input
                type="text"
                value={editing.durationEn || ''}
                onChange={(e) => setEditing({ ...editing, durationEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر الحالي (عربي - اختياري)' : 'Current Price (AR - Optional)'}
              </label>
              <input
                type="text"
                value={editing.priceLabelAr || ''}
                onChange={(e) => setEditing({ ...editing, priceLabelAr: e.target.value })}
                placeholder={lang === 'ar' ? 'فارغ = عند الطلب' : 'Empty = upon request'}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر الحالي (إنجليزي - اختياري)' : 'Current Price (EN - Optional)'}
              </label>
              <input
                type="text"
                value={editing.priceLabelEn || ''}
                onChange={(e) => setEditing({ ...editing, priceLabelEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر السابق (عربي - للخصم الفعلي فقط)' : 'Previous Price (AR - Optional)'}
              </label>
              <input
                type="text"
                value={editing.previousPriceAr || ''}
                onChange={(e) => setEditing({ ...editing, previousPriceAr: e.target.value })}
                placeholder={lang === 'ar' ? 'يظهر مشطوباً عند وجود سعر حالي' : 'Strikethrough if discounted'}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السعر السابق (إنجليزي - اختياري)' : 'Previous Price (EN - Optional)'}
              </label>
              <input
                type="text"
                value={editing.previousPriceEn || ''}
                onChange={(e) => setEditing({ ...editing, previousPriceEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تاريخ بداية العرض (اختياري)' : 'Valid From (Optional)'}
              </label>
              <input
                type="date"
                dir="ltr"
                value={editing.validFrom || ''}
                onChange={(e) => setEditing({ ...editing, validFrom: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تاريخ نهاية العرض (اختياري)' : 'Valid Until (Optional)'}
              </label>
              <input
                type="date"
                dir="ltr"
                value={editing.validUntil || ''}
                onChange={(e) => setEditing({ ...editing, validUntil: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'ترتيب الظهور' : 'Display Order'}
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={editing.sortOrder ?? 1}
                onChange={(e) =>
                  setEditing({ ...editing, sortOrder: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <ImageUrlInput
            lang={lang}
            onToast={onToast}
            label={lang === 'ar' ? 'صورة العرض (رفع من الجهاز أو اختيار صورة)' : 'Offer Image'}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-neutral-100">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'تفعيل العرض وظهوره للزوار' : 'Active & Visible on Site'}</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium border border-neutral-300 rounded-lg"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#050505] border border-[#C9982D]/75 text-[#EDD5A4] text-xs font-bold rounded-lg disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? '...' : lang === 'ar' ? 'حفظ العرض' : 'Save Offer'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
            <tr>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'العرض' : 'Offer'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التصنيف' : 'Category'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'السعر' : 'Price'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الصلاحية' : 'Validity'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {displayedOffers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-xs text-neutral-500">
                  {lang === 'ar' ? 'لا توجد عروض مسجلة ضمن هذا التصنيف.' : 'No offers in this category.'}
                </td>
              </tr>
            ) : (
              displayedOffers.map((o) => {
                const cat = inferOfferServiceCategory(o);
                const catLabel =
                  lang === 'ar' ? OFFER_CATEGORY_LABEL_MAP[cat].ar : OFFER_CATEGORY_LABEL_MAP[cat].en;
                const price = (lang === 'ar' ? o.priceLabelAr : o.priceLabelEn)?.trim();
                const prev = (lang === 'ar' ? o.previousPriceAr : o.previousPriceEn)?.trim();
                const validNow = isOfferCurrentlyValid(o);

                return (
                  <tr key={o.id} className="hover:bg-neutral-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0">
                          <SmartImage
                            src={o.imageUrl}
                            alt={lang === 'ar' ? o.titleAr : o.titleEn}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#050505] truncate max-w-[220px]">
                            {lang === 'ar' ? o.titleAr : o.titleEn}
                          </p>
                          {(o.destinationAr || o.destinationEn) && (
                            <p className="text-[11px] text-neutral-500 truncate">
                              {lang === 'ar' ? o.destinationAr : o.destinationEn}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#A37C28] whitespace-nowrap">
                      {catLabel}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-700 whitespace-nowrap">
                      {price ? (
                        <div className="space-y-0.5">
                          <span className="font-bold text-[#050505]">{price}</span>
                          {prev && prev !== price && (
                            <span className="block text-[11px] text-neutral-400 line-through">
                              {prev}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-neutral-500">
                          {lang === 'ar' ? 'عند الطلب' : 'On request'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {o.validFrom || o.validUntil
                        ? `${o.validFrom || '—'} → ${o.validUntil || '—'}`
                        : lang === 'ar'
                          ? 'مفتوح'
                          : 'Open'}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {!o.isActive ? (
                        <span className="text-neutral-500 font-medium">
                          {lang === 'ar' ? 'متوقف' : 'Paused'}
                        </span>
                      ) : !validNow ? (
                        <span className="text-amber-700 font-semibold">
                          {lang === 'ar' ? 'خارج الصلاحية' : 'Out of dates'}
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">
                          {lang === 'ar' ? 'مفعل' : 'Active'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          disabled={togglingId === o.id}
                          onClick={() => handleToggleActive(o)}
                          title={
                            o.isActive
                              ? lang === 'ar'
                                ? 'إيقاف العرض مؤقتاً'
                                : 'Pause Offer'
                              : lang === 'ar'
                                ? 'تفعيل العرض'
                                : 'Activate Offer'
                          }
                          className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                            o.isActive
                              ? 'text-amber-700 hover:text-amber-900'
                              : 'text-emerald-700 hover:text-emerald-900'
                          }`}
                        >
                          {o.isActive ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'إيقاف' : 'Pause'}</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'تفعيل' : 'Activate'}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...o,
                              category: inferOfferServiceCategory(o),
                            })
                          }
                          className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                        >
                          {lang === 'ar' ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteOffer(o.id);
                            logAdminMutation(
                              `حذف عرض سفر: ${o.titleAr}`,
                              `Deleted offer: ${o.titleEn}`,
                              `offers/${o.id}`,
                              'warning'
                            );
                            await onRefresh();
                            onToast('success', lang === 'ar' ? 'تم حذف العرض.' : 'Offer deleted.');
                          }}
                          className="text-xs text-red-600 hover:text-red-800"
                          aria-label={lang === 'ar' ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------- SERVICES MANAGER ----------------
export const ServicesManager: React.FC<{
  lang: Language;
  services: TravelService[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, services, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<TravelService | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: `svc-${Date.now()}`,
      slug: `service-${Date.now()}`,
      category: 'hajj-umrah-visas',
      titleAr: '',
      titleEn: '',
      shortDescAr: '',
      shortDescEn: '',
      fullDescAr: '',
      fullDescEn: '',
      bookingType: 'umrah',
      imageUrl: GENERATED_IMAGES.internationalAirportHub,
      featuresAr: [],
      featuresEn: [],
      isActive: true,
      sortOrder: services.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveService(editing);
      logAdminMutation(
        `حفظ أو تعديل خدمة: ${editing.titleAr}`,
        `Saved service: ${editing.titleEn}`,
        `services/${editing.id}`
      );
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ الخدمة.' : 'Service saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ الخدمة.' : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-[#050505]">
          {lang === 'ar' ? 'إدارة الخدمات' : 'Manage Services'}
        </h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة خدمة' : 'Add Service'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Slug (URL)</label>
              <input
                type="text"
                required
                dir="ltr"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'اسم الخدمة (عربي)' : 'Title (Arabic)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleAr}
                onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'اسم الخدمة (إنجليزي)' : 'Title (English)'}
              </label>
              <input
                type="text"
                required
                value={editing.titleEn}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف المختصر (عربي)' : 'Short Desc (AR)'}
              </label>
              <textarea
                rows={2}
                required
                value={editing.shortDescAr}
                onChange={(e) => setEditing({ ...editing, shortDescAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الوصف المختصر (إنجليزي)' : 'Short Desc (EN)'}
              </label>
              <textarea
                rows={2}
                required
                value={editing.shortDescEn}
                onChange={(e) => setEditing({ ...editing, shortDescEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'التفاصيل الكاملة (عربي)' : 'Full Desc (AR)'}
              </label>
              <textarea
                rows={3}
                required
                value={editing.fullDescAr}
                onChange={(e) => setEditing({ ...editing, fullDescAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'التفاصيل الكاملة (إنجليزي)' : 'Full Desc (EN)'}
              </label>
              <textarea
                rows={3}
                required
                value={editing.fullDescEn}
                onChange={(e) => setEditing({ ...editing, fullDescEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'القسم الرئيسي للخدمة' : 'Service Division'}
              </label>
              <select
                value={editing.category || 'hajj-umrah-visas'}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as ServiceCategoryKey })
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {lang === 'ar' ? cat.titleAr : cat.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'نوع الحجز الذكي المرتبط' : 'Smart Booking Type'}
              </label>
              <select
                value={editing.bookingType}
                onChange={(e) =>
                  setEditing({ ...editing, bookingType: e.target.value as ServiceBookingType })
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
              >
                {(Object.keys(SERVICE_TYPE_LABELS) as ServiceBookingType[]).map((k) => (
                  <option key={k} value={k}>
                    {lang === 'ar' ? SERVICE_TYPE_LABELS[k].ar : SERVICE_TYPE_LABELS[k].en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الترتيب' : 'Sort Order'}
              </label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) || 1 })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <ImageUrlInput
            label={lang === 'ar' ? 'صورة الخدمة' : 'Service Image'}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'مفعلة' : 'Active'}</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs border border-neutral-300 rounded-lg"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
              >
                {saving ? '...' : lang === 'ar' ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
            <tr>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الخدمة' : 'Service'}</th>
              <th className="py-3 px-4 text-start">Slug</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-neutral-50/70">
                <td className="py-3 px-4 font-semibold text-[#050505]">
                  {lang === 'ar' ? s.titleAr : s.titleEn}
                </td>
                <td className="py-3 px-4 font-mono text-xs text-neutral-500">{s.slug}</td>
                <td className="py-3 px-4 text-xs">
                  {s.isActive ? (lang === 'ar' ? 'مفعلة' : 'Active') : (lang === 'ar' ? 'مخفية' : 'Hidden')}
                </td>
                <td className="py-3 px-4 text-end space-x-2 space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditing(s)}
                    className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                  >
                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteService(s.id);
                      logAdminMutation(
                        `حذف خدمة: ${s.titleAr}`,
                        `Deleted service: ${s.titleEn}`,
                        `services/${s.id}`,
                        'warning'
                      );
                      await onRefresh();
                      onToast('success', lang === 'ar' ? 'تم حذف الخدمة.' : 'Service deleted.');
                    }}
                    className="text-xs text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------- DESTINATIONS MANAGER ----------------
export const DestinationsManager: React.FC<{
  lang: Language;
  destinations: Destination[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, destinations, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<Destination | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: `dest-${Date.now()}`,
      nameAr: '',
      nameEn: '',
      countryAr: '',
      countryEn: '',
      descriptionAr: '',
      descriptionEn: '',
      bestSeasonAr: '',
      bestSeasonEn: '',
      imageUrl: GENERATED_IMAGES.destinationBosphorus,
      isActive: true,
      sortOrder: destinations.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveDestination(editing);
      logAdminMutation(
        `حفظ أو تعديل وجهة: ${editing.nameAr}`,
        `Saved destination: ${editing.nameEn}`,
        `destinations/${editing.id}`
      );
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ الوجهة.' : 'Destination saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ الوجهة.' : 'Failed to save destination.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-[#050505]">
          {lang === 'ar' ? 'إدارة الوجهات السياحية' : 'Manage Destinations'}
        </h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة وجهة' : 'Add Destination'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'اسم المدينة (عربي)' : 'City Name (AR)'}
              value={editing.nameAr}
              onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'اسم المدينة (إنجليزي)' : 'City Name (EN)'}
              value={editing.nameEn}
              onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'الدولة (عربي)' : 'Country (AR)'}
              value={editing.countryAr}
              onChange={(e) => setEditing({ ...editing, countryAr: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'الدولة (إنجليزي)' : 'Country (EN)'}
              value={editing.countryEn}
              onChange={(e) => setEditing({ ...editing, countryEn: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder={lang === 'ar' ? 'الوصف (عربي)' : 'Description (AR)'}
              value={editing.descriptionAr}
              onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder={lang === 'ar' ? 'الوصف (إنجليزي)' : 'Description (EN)'}
              value={editing.descriptionEn}
              onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>

          <ImageUrlInput
            label={lang === 'ar' ? 'صورة الوجهة' : 'Destination Image'}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'مفعلة' : 'Active'}</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs border border-neutral-300 rounded-lg"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
              >
                {saving ? '...' : lang === 'ar' ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
            <tr>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الوجهة' : 'Destination'}</th>
              <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الدولة' : 'Country'}</th>
              <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {destinations.map((d) => (
              <tr key={d.id} className="hover:bg-neutral-50/70">
                <td className="py-3 px-4 font-semibold text-[#050505]">
                  {lang === 'ar' ? d.nameAr : d.nameEn}
                </td>
                <td className="py-3 px-4 text-neutral-600">
                  {lang === 'ar' ? d.countryAr : d.countryEn}
                </td>
                <td className="py-3 px-4 text-end space-x-2 space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditing(d)}
                    className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                  >
                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteDestination(d.id);
                      logAdminMutation(
                        `حذف وجهة: ${d.nameAr}`,
                        `Deleted destination: ${d.nameEn}`,
                        `destinations/${d.id}`,
                        'warning'
                      );
                      await onRefresh();
                      onToast('success', lang === 'ar' ? 'تم حذف الوجهة.' : 'Destination deleted.');
                    }}
                    className="text-xs text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------- SITE IMAGES MANAGER ----------------
export const SiteImagesManager: React.FC<{
  lang: Language;
  images: SiteImage[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, images, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<SiteImage | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: `img-${Date.now()}`,
      slotKey: `slot_${Date.now()}`,
      titleAr: '',
      titleEn: '',
      category: 'general',
      imageUrl: GENERATED_IMAGES.heroMakkah,
      altAr: '',
      altEn: '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveSiteImage(editing);
      logAdminMutation(
        `حفظ أو تعديل صورة موقع: ${editing.slotKey}`,
        `Saved site image: ${editing.slotKey}`,
        `site_images/${editing.id}`
      );
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ الصورة.' : 'Image saved.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ الصورة.' : 'Failed to save image.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold text-[#050505]">
          {lang === 'ar' ? 'إدارة صور الموقع' : 'Manage Site Images'}
        </h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة صورة' : 'Add Image'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              dir="ltr"
              placeholder="slot_key"
              value={editing.slotKey}
              onChange={(e) => setEditing({ ...editing, slotKey: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'العنوان (عربي)' : 'Title (AR)'}
              value={editing.titleAr}
              onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={lang === 'ar' ? 'العنوان (إنجليزي)' : 'Title (EN)'}
              value={editing.titleEn}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              className="px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>

          <ImageUrlInput
            label={lang === 'ar' ? 'رابط أو مسار الصورة' : 'Image Path / URL'}
            value={editing.imageUrl}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs border border-neutral-300 rounded-lg"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
            >
              {saving ? '...' : lang === 'ar' ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {images.map((img) => (
          <div key={img.id} className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            <img
              src={img.imageUrl}
              alt={lang === 'ar' ? img.titleAr : img.titleEn}
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover bg-neutral-100"
            />
            <div className="p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#050505] truncate">
                  {lang === 'ar' ? img.titleAr : img.titleEn}
                </p>
                <p className="font-mono text-[11px] text-neutral-500 truncate">{img.slotKey}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(img)}
                  className="text-xs font-semibold text-[#050505]"
                >
                  {lang === 'ar' ? 'تعديل' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminDeleteSiteImage(img.id);
                    logAdminMutation(
                      `حذف صورة موقع: ${img.slotKey}`,
                      `Deleted site image: ${img.slotKey}`,
                      `site_images/${img.id}`,
                      'warning'
                    );
                    await onRefresh();
                    onToast('success', lang === 'ar' ? 'تم حذف الصورة.' : 'Deleted.');
                  }}
                  className="text-xs text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------- SITE SETTINGS & ADMINS MANAGER ----------------
export const SiteSettingsManager: React.FC<{
  lang: Language;
  settings: SiteSettings;
  admins: AdminUser[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, settings, admins, onRefresh, onToast }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveSiteSettings(form);
      logAdminMutation(
        'تحديث إعدادات الشركة والساعة وتوقيت الواجهة',
        'Updated company settings and live clock preferences',
        'site_settings/general'
      );
      await onRefresh();
      onToast('success', lang === 'ar' ? 'تم تحديث إعدادات الشركة والمحتوى.' : 'Settings updated.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ الإعدادات.' : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    try {
      await adminAddAdmin(newAdminUid.trim(), newAdminEmail.trim(), newAdminName.trim());
      logAdminMutation(
        `منح صلاحية مدير لحساب: ${newAdminEmail.trim()}`,
        `Granted admin RBAC access to ${newAdminEmail.trim()}`,
        `admins/${newAdminUid.trim()}`,
        'warning'
      );
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await onRefresh();
      onToast('success', lang === 'ar' ? 'تمت إضافة المشرف.' : 'Admin added.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر إضافة المشرف.' : 'Failed to add admin.');
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#050505]">
            {lang === 'ar' ? 'معلومات الشركة والتواصل ومحتوى الرئيسية' : 'Company Info, Contact & Homepage Copy'}
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#050505] text-white text-xs font-bold rounded-lg"
          >
            <Save className="w-4 h-4 text-[#C9982D]" />
            <span>{saving ? '...' : lang === 'ar' ? 'حفظ التغييرات' : 'Save Settings'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'اسم الشركة (عربي)' : 'Company Name (AR)'}
            </label>
            <input
              type="text"
              required
              value={form.companyNameAr}
              onChange={(e) => setForm({ ...form, companyNameAr: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'اسم الشركة (إنجليزي)' : 'Company Name (EN)'}
            </label>
            <input
              type="text"
              required
              value={form.companyNameEn}
              onChange={(e) => setForm({ ...form, companyNameEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'عنوان الصفحة الرئيسية (عربي)' : 'Hero Headline (AR)'}
            </label>
            <input
              type="text"
              required
              value={form.heroTitleAr}
              onChange={(e) => setForm({ ...form, heroTitleAr: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'عنوان الصفحة الرئيسية (إنجليزي)' : 'Hero Headline (EN)'}
            </label>
            <input
              type="text"
              required
              value={form.heroTitleEn}
              onChange={(e) => setForm({ ...form, heroTitleEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'النص التعريفي في الرئيسية (عربي)' : 'Hero Subtitle (AR)'}
            </label>
            <textarea
              rows={2}
              required
              value={form.heroSubtitleAr}
              onChange={(e) => setForm({ ...form, heroSubtitleAr: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'النص التعريفي في الرئيسية (إنجليزي)' : 'Hero Subtitle (EN)'}
            </label>
            <textarea
              rows={2}
              required
              value={form.heroSubtitleEn}
              onChange={(e) => setForm({ ...form, heroSubtitleEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
        </div>

        <ImageUrlInput
          label={lang === 'ar' ? 'صورة الخلفية الرئيسية (Hero)' : 'Hero Background Image'}
          value={form.heroImageUrl || ''}
          onChange={(url) => setForm({ ...form, heroImageUrl: url })}
        />

        <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'هاتف فرع السعودية' : 'KSA Phone'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.phoneSaudi || ''}
              onChange={(e) => setForm({ ...form, phoneSaudi: e.target.value, phone: e.target.value })}
              placeholder="+966556053502"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'واتساب السعودية' : 'KSA WhatsApp'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.whatsappSaudi || ''}
              onChange={(e) => setForm({ ...form, whatsappSaudi: e.target.value, whatsapp: e.target.value })}
              placeholder="+966556053502"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'هاتف فرع اليمن' : 'Yemen Phone'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.phoneYemen || ''}
              onChange={(e) => setForm({ ...form, phoneYemen: e.target.value })}
              placeholder="+967771892469"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'واتساب اليمن' : 'Yemen WhatsApp'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.whatsappYemen || ''}
              onChange={(e) => setForm({ ...form, whatsappYemen: e.target.value })}
              placeholder="+967771892469"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
            </label>
            <input
              type="email"
              dir="ltr"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'الموقع الجغرافي / العنوان (عربي)' : 'Address (AR)'}
            </label>
            <input
              type="text"
              value={form.addressAr || ''}
              onChange={(e) => setForm({ ...form, addressAr: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'الموقع الجغرافي / العنوان (إنجليزي)' : 'Address (EN)'}
            </label>
            <input
              type="text"
              value={form.addressEn || ''}
              onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {lang === 'ar' ? 'ساعات العمل (عربي)' : 'Working Hours (AR)'}
            </label>
            <input
              type="text"
              value={form.workingHoursAr || ''}
              onChange={(e) => setForm({ ...form, workingHoursAr: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="url"
            dir="ltr"
            placeholder="Instagram URL"
            value={form.socialInstagram || ''}
            onChange={(e) => setForm({ ...form, socialInstagram: e.target.value })}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
          <input
            type="url"
            dir="ltr"
            placeholder="X (Twitter) URL"
            value={form.socialX || ''}
            onChange={(e) => setForm({ ...form, socialX: e.target.value })}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
          <input
            type="url"
            dir="ltr"
            placeholder="Facebook URL"
            value={form.socialFacebook || ''}
            onChange={(e) => setForm({ ...form, socialFacebook: e.target.value })}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
          <input
            type="url"
            dir="ltr"
            placeholder="Snapchat URL"
            value={form.socialSnapchat || ''}
            onChange={(e) => setForm({ ...form, socialSnapchat: e.target.value })}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
        </div>

        {/* Clock & Hijri Calendar Settings */}
        <div className="pt-4 border-t border-neutral-200 space-y-3">
          <h3 className="text-sm font-bold text-[#050505]">
            {lang === 'ar' ? 'إعدادات الساعة الحية والتقويم الهجري' : 'Live Clock & Hijri Calendar Settings'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'المنطقة الزمنية المعتمدة' : 'Configured Timezone'}
              </label>
              <select
                value={form.timezone || 'Asia/Riyadh'}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {lang === 'ar' ? tz.labelAr : tz.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'تنسيق عرض الوقت' : 'Clock Time Format'}
              </label>
              <select
                value={form.clockFormat || '12h'}
                onChange={(e) =>
                  setForm({ ...form, clockFormat: e.target.value === '24h' ? '24h' : '12h' })
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              >
                <option value="12h">
                  {lang === 'ar' ? 'نظام 12 ساعة (صباحاً / مساءً)' : '12-Hour (AM / PM)'}
                </option>
                <option value="24h">{lang === 'ar' ? 'نظام 24 ساعة' : '24-Hour Format'}</option>
              </select>
            </div>
          </div>
        </div>
      </form>

      {/* Admin Access Registry */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#050505]">
          {lang === 'ar' ? 'صلاحيات المدراء الإضافيين' : 'Authorized Admin Team'}
        </h3>
        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            dir="ltr"
            placeholder="Firebase Auth UID"
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs font-mono"
          />
          <input
            type="email"
            required
            dir="ltr"
            placeholder="admin@domain.com"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
          <input
            type="text"
            placeholder={lang === 'ar' ? 'الاسم' : 'Display Name'}
            value={newAdminName}
            onChange={(e) => setNewAdminName(e.target.value)}
            className="px-3 py-2 rounded-lg border border-neutral-300 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#050505] text-white text-xs font-bold rounded-lg"
          >
            {lang === 'ar' ? 'منح صلاحية الإدارة' : 'Grant Admin Access'}
          </button>
        </form>

        {admins.length > 0 && (
          <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2">
            {admins.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[#050505]">{a.email}</span>
                  <span className="text-neutral-400 mx-2 font-mono">{a.id}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminRemoveAdmin(a.id);
                    logAdminMutation(
                      `إزالة صلاحية مدير: ${a.email}`,
                      `Revoked admin RBAC access from ${a.email}`,
                      `admins/${a.id}`,
                      'warning'
                    );
                    await onRefresh();
                    onToast('success', lang === 'ar' ? 'تمت إزالة الصلاحية.' : 'Removed.');
                  }}
                  className="text-red-600 hover:underline"
                >
                  {lang === 'ar' ? 'إزالة' : 'Remove'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
