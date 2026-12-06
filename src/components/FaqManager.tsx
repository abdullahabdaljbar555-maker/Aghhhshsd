import React, { useState } from 'react';
import { HelpCircle, Plus, Trash2 } from 'lucide-react';
import { adminDeleteFaq, adminSaveFaq, logSecurityEvent } from '../services/firestoreService';
import type { FaqCategory, FaqItem, Language } from '../types';

const FAQ_CATEGORIES: { value: FaqCategory; labelAr: string; labelEn: string }[] = [
  { value: 'general', labelAr: 'عام واستفسارات الحجز', labelEn: 'General & Booking' },
  { value: 'hajj_umrah', labelAr: 'الحج والعمرة', labelEn: 'Hajj & Umrah' },
  { value: 'flights', labelAr: 'تذاكر الطيران', labelEn: 'Flight Tickets' },
  { value: 'visas', labelAr: 'التأشيرات والموافقات', labelEn: 'Visas & Clearances' },
  { value: 'transport', labelAr: 'النقل الدولي', labelEn: 'International Transport' },
];

export const FaqManager: React.FC<{
  lang: Language;
  faqs: FaqItem[];
  actorEmail?: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}> = ({ lang, faqs, actorEmail, onRefresh, onToast }) => {
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditing({
      id: `faq-${Date.now()}`,
      questionAr: '',
      questionEn: '',
      answerAr: '',
      answerEn: '',
      category: 'general',
      isActive: true,
      sortOrder: faqs.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveFaq(editing);
      await logSecurityEvent({
        eventType: 'admin_action',
        severity: 'info',
        actorEmail,
        summaryAr: `حفظ أو تعديل سؤال شائع: ${editing.questionAr.slice(0, 60)}`,
        summaryEn: `Saved FAQ item: ${editing.questionEn.slice(0, 60)}`,
        targetPath: `faqs/${editing.id}`,
      });
      await onRefresh();
      setEditing(null);
      onToast('success', lang === 'ar' ? 'تم حفظ السؤال الشائع بنجاح.' : 'FAQ saved successfully.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حفظ السؤال الشائع.' : 'Failed to save FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FaqItem) => {
    try {
      await adminDeleteFaq(item.id);
      await logSecurityEvent({
        eventType: 'admin_action',
        severity: 'warning',
        actorEmail,
        summaryAr: `حذف سؤال شائع: ${item.questionAr.slice(0, 60)}`,
        summaryEn: `Deleted FAQ item: ${item.questionEn.slice(0, 60)}`,
        targetPath: `faqs/${item.id}`,
      });
      await onRefresh();
      onToast('success', lang === 'ar' ? 'تم حذف السؤال الشائع.' : 'FAQ deleted.');
    } catch {
      onToast('error', lang === 'ar' ? 'تعذر حذف السؤال الشائع.' : 'Failed to delete FAQ.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-[#C9982D]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#050505]">
              {lang === 'ar' ? 'إدارة الأسئلة الشائعة' : 'Manage Frequently Asked Questions'}
            </h2>
            <p className="text-xs text-neutral-500">
              {lang === 'ar'
                ? 'تحديث الأسئلة والأجوبة الظاهرة للزوار في الصفحة الرئيسية وصفحة الأسئلة الشائعة.'
                : 'Manage questions displayed on the homepage preview and dedicated FAQ center.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#050505] text-[#EDD5A4] border border-[#C9982D]/60 hover:bg-[#141414] text-xs font-bold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4 text-[#C9982D]" />
          <span>{lang === 'ar' ? 'إضافة سؤال جديد' : 'Add FAQ'}</span>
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
                value={editing.category || 'general'}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as FaqCategory })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              >
                {FAQ_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {lang === 'ar' ? c.labelAr : c.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'ترتيب العرض' : 'Sort Order'}
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                <span>{lang === 'ar' ? 'مفعل وظاهر للزوار' : 'Active & Visible'}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السؤال (عربي)' : 'Question (Arabic)'}
              </label>
              <input
                type="text"
                required
                maxLength={300}
                value={editing.questionAr}
                onChange={(e) => setEditing({ ...editing, questionAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'السؤال (إنجليزي)' : 'Question (English)'}
              </label>
              <input
                type="text"
                required
                maxLength={300}
                dir="ltr"
                value={editing.questionEn}
                onChange={(e) => setEditing({ ...editing, questionEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الإجابة (عربي)' : 'Answer (Arabic)'}
              </label>
              <textarea
                rows={4}
                required
                maxLength={2000}
                value={editing.answerAr}
                onChange={(e) => setEditing({ ...editing, answerAr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {lang === 'ar' ? 'الإجابة (إنجليزي)' : 'Answer (English)'}
              </label>
              <textarea
                rows={4}
                required
                maxLength={2000}
                dir="ltr"
                value={editing.answerEn}
                onChange={(e) => setEditing({ ...editing, answerEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9982D]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs border border-neutral-300 rounded-lg hover:border-[#050505]"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#050505] text-[#EDD5A4] border border-[#C9982D]/60 text-xs font-bold rounded-lg disabled:opacity-60"
            >
              {saving ? '...' : lang === 'ar' ? 'حفظ السؤال' : 'Save FAQ'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
        {faqs.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            {lang === 'ar'
              ? 'لا توجد أسئلة مضافة بعد. اضغط على «إضافة سؤال جديد» أو «مزامنة القوالب الافتراضية».'
              : 'No FAQs found yet. Add a question or sync default catalog.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-600">
              <tr>
                <th className="py-3 px-4 text-start">#</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'السؤال' : 'Question'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'التصنيف' : 'Category'}</th>
                <th className="py-3 px-4 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                <th className="py-3 px-4 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {faqs.map((item) => {
                const catMeta = FAQ_CATEGORIES.find((c) => c.value === (item.category || 'general'));
                return (
                  <tr key={item.id} className="hover:bg-neutral-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-neutral-500 tabular-nums">
                      {item.sortOrder}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#050505]">
                        {lang === 'ar' ? item.questionAr : item.questionEn}
                      </p>
                      <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                        {lang === 'ar' ? item.answerAr : item.answerEn}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600 whitespace-nowrap">
                      {catMeta ? (lang === 'ar' ? catMeta.labelAr : catMeta.labelEn) : item.category}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${
                          item.isActive
                            ? 'bg-[#FAF5E8] text-[#8B691E] border-[#C9982D]/45'
                            : 'bg-neutral-100 text-neutral-500 border-neutral-200'
                        }`}
                      >
                        {item.isActive
                          ? lang === 'ar'
                            ? 'مفعل'
                            : 'Active'
                          : lang === 'ar'
                            ? 'مخفي'
                            : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap space-x-2 space-x-reverse">
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        className="text-xs font-semibold text-[#050505] hover:text-[#A37C28]"
                      >
                        {lang === 'ar' ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="text-xs text-red-600 hover:text-red-800 inline-flex items-center"
                        aria-label="Delete FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
