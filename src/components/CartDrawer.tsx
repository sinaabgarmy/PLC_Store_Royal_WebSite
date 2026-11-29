import { useState } from 'react';
import { X, Plus, Minus, Trash2, FileSpreadsheet, Send, CheckCircle2 } from 'lucide-react';
import { buildBomFromCatalogSkus } from '../lib/bomEngine.ts';
import { exportBomToCsv } from '../lib/formatters.ts';
import type { CatalogPart, SavedProjectRecord } from '../types/automation.ts';

export interface CartItem {
  part: CatalogPart;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: CatalogPart[];
  items: CartItem[];
  onUpdateQty: (sku: string, delta: number) => void;
  onRemoveItem: (sku: string) => void;
  onClearCart: () => void;
  onProjectSaved: (project: SavedProjectRecord) => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  catalog,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onProjectSaved,
}: CartDrawerProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedCode, setSavedCode] = useState('');

  if (!isOpen) return null;

  const buildReport = () =>
    buildBomFromCatalogSkus(
      items.map((i) => ({
        sku: i.part.sku,
        quantity: i.quantity,
        reasonFa: 'انتخاب مستقیم از فروشگاه قطعات ICS',
      })),
      projectTitle || 'درخواست استعلام قطعات و تابلو',
      catalog
    );

  const handleExportCsv = () => {
    if (items.length === 0) return;
    exportBomToCsv(projectTitle || 'لیست_استعلام_قطعات', companyName || 'کارفرما', buildReport());
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!companyName.trim() || !contactPhone.trim()) {
      setErrorMsg('لطفاً نام شرکت/کارفرما و شماره تماس را وارد کنید.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const report = buildReport();
      const resp = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'parts_inquiry',
          companyName: companyName.trim(),
          contactName: 'مشتری فروشگاه قطعات',
          contactPhone: contactPhone.trim(),
          projectTitle: projectTitle.trim() || `استعلام قطعات ${companyName.trim()}`,
          report,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'خطا در ثبت استعلام');
      }
      setSavedCode(data.project.projectCode);
      onProjectSaved(data.project);
      onClearCart();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end no-print" onClick={onClose}>
      <aside
        className="w-full max-w-lg bg-white h-full flex flex-col border-r border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">لیست استعلام قطعات و BOM</h2>
            <p className="text-xs text-slate-500">ارسال لیست قطعات جهت استعلام موجودی، پیش‌فاکتور یا طراحی EPLAN</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            aria-label="بستن لیست"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {savedCode && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>درخواست استعلام شما با کد {savedCode} ثبت شد</span>
              </div>
              <p className="text-xs text-emerald-800">
                کارشناسان فروش و مهندسی ICS پیش‌فاکتور و وضعیت تحویل اقلام را با شما هماهنگ می‌کنند.
              </p>
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-12 space-y-2 text-slate-500">
              <p className="text-sm font-medium text-slate-700">هنوز قطعه‌ای انتخاب نشده است</p>
              <p className="text-xs">
                می‌توانید از فروشگاه قطعات اقلام مورد نیاز را انتخاب کنید یا در بخش طراحی تابلو، لیست خودکار بسازید.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {items.map(({ part, quantity }) => (
                  <div key={part.sku} className="p-4 bg-white flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {part.nameFa}
                      </div>
                      <div className="text-xs text-slate-500 font-mono" dir="ltr">
                        {part.brand} · {part.sku}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(part.sku, 1)}
                        className="w-7 h-7 flex items-center justify-center border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                        aria-label="افزایش تعداد"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(part.sku, -1)}
                        className="w-7 h-7 flex items-center justify-center border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                        aria-label="کاهش تعداد"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(part.sku)}
                        className="w-7 h-7 flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded cursor-pointer mr-1"
                        aria-label="حذف قطعه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmitOrder} className="space-y-3 pt-2 border-t border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">ثبت درخواست استعلام و ارسال به ICS</h3>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="نام شرکت، کارخانه یا خریدار *"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  required
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="شماره تماس *"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  required
                />
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="عنوان پروژه یا دستگاه (اختیاری)"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                />

                {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'در حال ثبت...' : 'ارسال لیست استعلام'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>خروجی اکسل</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
