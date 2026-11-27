import { useState } from 'react';
import { X, Plus, Minus, Trash2, FileSpreadsheet, Send, CheckCircle2 } from 'lucide-react';
import { buildBomFromCatalogSkus } from '../lib/bomEngine.ts';
import { exportBomToCsv, formatToman } from '../lib/formatters.ts';
import type { CatalogPart, SavedProjectRecord } from '../types/automation.ts';

export interface CartItem {
  part: CatalogPart;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (sku: string, delta: number) => void;
  onRemoveItem: (sku: string) => void;
  onClearCart: () => void;
  onProjectSaved: (project: SavedProjectRecord) => void;
}

export function CartDrawer({
  isOpen,
  onClose,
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

  const subtotal = items.reduce((s, i) => s + i.part.priceToman * i.quantity, 0);
  const engineeringFee = Math.round(subtotal * 0.14);
  const grandTotal = subtotal + engineeringFee;

  const buildReport = () =>
    buildBomFromCatalogSkus(
      items.map((i) => ({
        sku: i.part.sku,
        quantity: i.quantity,
        reasonFa: 'انتخاب مستقیم از فروشگاه قطعات',
      })),
      projectTitle || 'سفارش قطعات و ساخت تابلو'
    );

  const handleExportCsv = () => {
    if (items.length === 0) return;
    exportBomToCsv(projectTitle || 'لیست_قطعات_فروشگاه', companyName || 'مشتری', buildReport());
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!companyName.trim() || !contactPhone.trim()) {
      setErrorMsg('لطفاً نام شرکت/کارخانه و شماره تماس را وارد کنید.');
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
          source: 'customer_configurator',
          companyName: companyName.trim(),
          contactName: 'سفارش مستقیم فروشگاه',
          contactPhone: contactPhone.trim(),
          projectTitle: projectTitle.trim() || `لیست قطعات ${companyName.trim()}`,
          report,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'خطا در ثبت سفارش');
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
            <h2 className="text-lg font-bold text-slate-900">لیست قطعات و پیش‌فاکتور BOM</h2>
            <p className="text-xs text-slate-500">ارسال مستقیم قطعات انتخاب‌شده برای طراحی EPLAN</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            aria-label="بستن سبد"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {savedCode && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>پروژه با کد {savedCode} ثبت و به تیم EPLAN ارسال شد</span>
              </div>
              <p className="text-xs text-emerald-800">
                می‌توانید از بخش «پروژه‌ها و EPLAN» وضعیت طراحی و لیست کامل BOM را پیگیری کنید.
              </p>
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-12 space-y-2 text-slate-500">
              <p className="text-sm font-medium text-slate-700">هنوز قطعه‌ای به لیست اضافه نشده است</p>
              <p className="text-xs">
                می‌توانید از فروشگاه قطعه اضافه کنید یا از «طراحی تابلو و BOM» لیست خودکار بسازید.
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
                      <div className="text-xs text-slate-500 tabular-nums">
                        {formatToman(part.priceToman)} × {quantity} {part.unit}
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

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>جمع تجهیزات:</span>
                  <span className="tabular-nums font-medium">{formatToman(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>طراحی EPLAN، مونتاژ و تست (۱۴٪):</span>
                  <span className="tabular-nums font-medium">{formatToman(engineeringFee)}</span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold pt-2 border-t border-slate-200">
                  <span>جمع کل برآورد:</span>
                  <span className="tabular-nums">{formatToman(grandTotal)}</span>
                </div>
              </div>

              <form onSubmit={handleSubmitOrder} className="space-y-3 pt-2 border-t border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">ارسال لیست برای طراحی EPLAN و پیش‌فاکتور رسمی</h3>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="نام شرکت یا کارخانه *"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  required
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="شماره تماس مدیر یا کارشناس *"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  required
                />
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="عنوان پروژه (مثلاً تابلوی خط بسته‌بندی)"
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
                    <span>{submitting ? 'در حال ثبت...' : 'ارسال برای طراحی EPLAN'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>اکسل BOM</span>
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
