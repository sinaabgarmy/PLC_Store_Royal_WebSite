import React, { useCallback, useEffect, useState } from 'react';
import { History, Percent, Save, Upload } from 'lucide-react';
import { formatFullDateTimeFa, formatPriceFa, updatePageMeta } from '../../lib/format.ts';
import type { BrandItem, CategorySummary, ProductItem } from '../../types/ics.ts';
import { useAdminAuth } from './AdminAuthContext.tsx';

interface CsvDiffRow {
  rowNumber: number;
  sku: string;
  productId?: number;
  nameFa?: string;
  oldPriceToman: number;
  newPriceToman: number;
  newMarketRefToman: number;
  note: string;
  status: 'changed' | 'unchanged' | 'rejected';
  reason?: string;
}

export function AdminPricesPage() {
  const { adminUser, adminFetch } = useAdminAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [editedPrices, setEditedPrices] = useState<Record<number, { price: string; ref: string }>>({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Bulk percentage state
  const [bulkBrand, setBulkBrand] = useState('');
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkPercent, setBulkPercent] = useState('');

  // CSV Import state
  const [csvText, setCsvText] = useState('');
  const [csvPreview, setCsvPreview] = useState<{
    summary: { changed: number; unchanged: number; rejected: number };
    rows: CsvDiffRow[];
  } | null>(null);

  // History Modal
  const [historyTitle, setHistoryTitle] = useState('');
  const [historyRows, setHistoryRows] = useState<
    Array<{ id: number; priceToman: number; marketRefToman: number; source: string; actorEmail: string; note: string; recordedAt: string }>
  >([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/products');
      if (res.ok) {
        const d = await res.json();
        const active = (d.products as ProductItem[]).filter((p) => !p.isDeleted);
        setProducts(active);
        setBrands(d.brands || []);
        setCategories(d.categories || []);
        const map: Record<number, { price: string; ref: string }> = {};
        for (const p of active) {
          map[p.id] = { price: String(p.priceToman), ref: String(p.marketRefToman) };
        }
        setEditedPrices(map);
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    updatePageMeta('مدیریت قیمت و دفتر کل تغییرات | پنل ICS', 'ویرایش گروهی، تغییر درصدی و ایمپورت CSV با پیش‌نمایش تغییرات.');
    loadData();
  }, [loadData]);

  const canPrice = adminUser?.role === 'owner' || adminUser?.role === 'sales';

  const handleSaveInline = async () => {
    const updates = products
      .filter((p) => {
        const ed = editedPrices[p.id];
        return ed && (Number(ed.price) !== p.priceToman || Number(ed.ref) !== p.marketRefToman);
      })
      .map((p) => ({
        productId: p.id,
        priceToman: Number(editedPrices[p.id].price || 0),
        marketRefToman: Number(editedPrices[p.id].ref || 0),
        note: 'به‌روزرسانی ردیفی در پنل مدیریت قیمت',
      }));

    if (updates.length === 0) {
      setMessage('تغییری برای ثبت وجود ندارد.');
      return;
    }
    const res = await adminFetch('/api/admin/prices/update', {
      method: 'POST',
      body: JSON.stringify({ updates }),
    });
    const json = await res.json();
    if (res.ok) {
      setMessage(`${json.appliedCount} تغییر قیمت با موفقیت در تاریخچه ثبت شد.`);
      await loadData();
    } else {
      setMessage(json.error || 'خطا در ثبت قیمت‌ها');
    }
  };

  const handleBulkPercent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/prices/bulk-percent', {
      method: 'POST',
      body: JSON.stringify({
        brandSlug: bulkBrand,
        categorySlug: bulkCategory,
        percent: Number(bulkPercent),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMessage(`تغییر ${bulkPercent}٪ برای ${json.updatedCount} کالا ثبت شد.`);
      setBulkPercent('');
      await loadData();
    } else {
      setMessage(json.error || 'خطا در اعمال درصد');
    }
  };

  const handleCsvPreview = async () => {
    const res = await adminFetch('/api/admin/prices/csv-preview', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    });
    const json = await res.json();
    if (res.ok) setCsvPreview(json);
    else setMessage(json.error || 'خطا در بررسی فایل');
  };

  const handleCsvCommit = async () => {
    if (!csvPreview) return;
    const res = await adminFetch('/api/admin/prices/csv-commit', {
      method: 'POST',
      body: JSON.stringify({ rows: csvPreview.rows }),
    });
    const json = await res.json();
    if (res.ok) {
      setMessage(`${json.committedCount} ردیف از فایل با موفقیت اعمال شد.`);
      setCsvPreview(null);
      setCsvText('');
      await loadData();
    }
  };

  const openHistory = async (p: ProductItem) => {
    const res = await adminFetch(`/api/admin/products/${p.id}/prices`);
    if (res.ok) {
      const json = await res.json();
      setHistoryTitle(`${p.nameFa} (${p.sku})`);
      setHistoryRows(json.history || []);
      setHistoryOpen(true);
    }
  };

  if (!canPrice) {
    return (
      <div className="ics-card p-8 text-center text-[#5A6875]">
        دسترسی تغییر قیمت فقط برای نقش‌های «مالک» و «فروش» مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold text-[#0B2239]">مدیریت قیمت و دفتر کل تغییرناپذیر</h1>
          <p className="text-[13px] text-[#5A6875]">
            هر تغییر قیمت یک رکورد جدید با نام کاربر و ساعت دقیق می‌سازد و نمودار تاریخچه مشتری بلافاصله به‌روز می‌شود.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveInline}
          className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>ثبت تغییرات ویرایش‌شده جدول</span>
        </button>
      </div>

      {message && (
        <div className="p-3.5 rounded-[12px] bg-[#EEF1F5] border border-[#0B2239]/20 text-[#0B2239] text-[13px] font-bold">
          {message}
        </div>
      )}

      {/* Bulk % and CSV Import */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleBulkPercent} className="ics-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-extrabold text-[#0B2239]">
            <Percent className="w-4 h-4" aria-hidden="true" />
            <span>تغییر درصدی گروهی (برند یا دسته)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={bulkBrand}
              onChange={(e) => setBulkBrand(e.target.value)}
              className="ics-input min-h-[40px] px-2.5 text-[13px]"
            >
              <option value="">همه برندها</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.slug}>{b.nameFa}</option>
              ))}
            </select>
            <select
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value)}
              className="ics-input min-h-[40px] px-2.5 text-[13px]"
            >
              <option value="">همه دسته‌ها</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.nameFa}</option>
              ))}
            </select>
            <input
              type="number"
              required
              step="0.5"
              value={bulkPercent}
              onChange={(e) => setBulkPercent(e.target.value)}
              placeholder="درصد (مثلاً 5 یا -3)"
              className="ics-input min-h-[40px] px-3 text-[13px]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-[10px] bg-[#0B2239] text-white text-[13px] font-bold cursor-pointer"
          >
            اعمال درصد روی گروه انتخابی
          </button>
        </form>

        <div className="ics-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-extrabold text-[#0B2239]">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>به‌روزرسانی گروهی از متن CSV با پیش‌نمایش اختلاف</span>
          </div>
          <textarea
            rows={2}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="فرمت هر خط: SKU,قیمت_جدید,قیمت_مرجع,توضیح (مثلاً DOP-107BV,9200000,10100000,کاهش هفتگی)"
            className="ics-input w-full p-2.5 text-[12px] font-mono-ltr"
          />
          <button
            type="button"
            onClick={handleCsvPreview}
            disabled={!csvText.trim()}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#0B2239] text-white text-[13px] font-bold disabled:opacity-50 cursor-pointer"
          >
            پیش‌نمایش تغییرات قبل از ثبت
          </button>
        </div>
      </div>

      {/* CSV Diff Preview Table */}
      {csvPreview && (
        <div className="ics-card p-5 space-y-4 border-2 border-[#0B2239]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px] font-bold">
              خلاصه تحلیل فایل: {csvPreview.summary.changed} تغییریافته · {csvPreview.summary.unchanged} بدون تغییر ·{' '}
              <span className="text-[#D93A3A]">{csvPreview.summary.rejected} نامعتبر</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCsvPreview(null)}
                className="min-h-[38px] px-3 rounded-[10px] border border-[#E3E8ED] text-[12px] cursor-pointer"
              >
                لغو
              </button>
              <button
                type="button"
                onClick={handleCsvCommit}
                disabled={csvPreview.summary.changed === 0}
                className="min-h-[38px] px-4 rounded-[10px] bg-[#1E9E6A] text-white text-[12px] font-bold cursor-pointer"
              >
                تایید و ثبت نهایی تغییرات
              </button>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[240px]">
            <table className="w-full text-[12px]">
              <thead className="bg-[#EEF1F5]">
                <tr>
                  <th className="p-2 text-right">کد فنی</th>
                  <th className="p-2 text-right">قیمت قبلی</th>
                  <th className="p-2 text-right">قیمت جدید</th>
                  <th className="p-2 text-right">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8ED]">
                {csvPreview.rows.map((r) => (
                  <tr key={r.rowNumber}>
                    <td className="p-2 font-mono-ltr">{r.sku}</td>
                    <td className="p-2 tabular-nums-fa">{formatPriceFa(r.oldPriceToman)}</td>
                    <td className="p-2 font-bold tabular-nums-fa">{formatPriceFa(r.newPriceToman)}</td>
                    <td className="p-2">
                      {r.status === 'changed' && <span className="text-[#1E9E6A] font-bold">آماده ثبت</span>}
                      {r.status === 'unchanged' && <span className="text-[#8B97A3]">بدون تغییر</span>}
                      {r.status === 'rejected' && <span className="text-[#D93A3A]">{r.reason}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inline Editable Grid */}
      {loading ? (
        <div className="h-[320px] rounded-[16px] ics-skeleton" />
      ) : (
        <div className="ics-card overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px] border-collapse">
            <thead className="bg-[#EEF1F5] border-b border-[#E3E8ED] text-[#5A6875]">
              <tr>
                <th className="py-3 px-3 text-right">نام کالا و کد فنی</th>
                <th className="py-3 px-3 text-right">قیمت فروش (تومان)</th>
                <th className="py-3 px-3 text-right">مرجع بازار (تومان)</th>
                <th className="py-3 px-3 text-right">آخرین ثبت</th>
                <th className="py-3 px-3 text-left">سابقه</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8ED]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#F6F7F9]">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-[#0F1D2B]">{p.nameFa}</div>
                    <div className="font-mono-ltr text-[11px] text-[#8B97A3]">{p.sku}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min="0"
                      value={editedPrices[p.id]?.price ?? String(p.priceToman)}
                      onChange={(e) =>
                        setEditedPrices((prev) => ({
                          ...prev,
                          [p.id]: { ...prev[p.id], price: e.target.value },
                        }))
                      }
                      className="ics-input w-40 min-h-[38px] px-2.5 text-[13px] tabular-nums-fa"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min="0"
                      value={editedPrices[p.id]?.ref ?? String(p.marketRefToman)}
                      onChange={(e) =>
                        setEditedPrices((prev) => ({
                          ...prev,
                          [p.id]: { ...prev[p.id], ref: e.target.value },
                        }))
                      }
                      className="ics-input w-40 min-h-[38px] px-2.5 text-[13px] tabular-nums-fa"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-[12px] text-[#5A6875]">
                    {formatFullDateTimeFa(p.priceUpdatedAt)}
                  </td>
                  <td className="py-2.5 px-3 text-left">
                    <button
                      type="button"
                      onClick={() => openHistory(p)}
                      className="min-h-[36px] px-3 rounded-[8px] border border-[#E3E8ED] text-[12px] font-bold inline-flex items-center gap-1 hover:bg-[#EEF1F5] cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>تاریخچه</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] border border-[#E3E8ED] max-w-[700px] w-full max-h-[85vh] flex flex-col overflow-hidden p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-[#0B2239]">تاریخچه تغییرناپذیر قیمت: {historyTitle}</h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="px-3 py-1 rounded-[8px] border border-[#E3E8ED] text-[12px] cursor-pointer"
              >
                بستن
              </button>
            </div>
            <div className="overflow-y-auto">
              <table className="w-full text-[12px]">
                <thead className="bg-[#EEF1F5]">
                  <tr>
                    <th className="p-2 text-right">تاریخ</th>
                    <th className="p-2 text-right">قیمت (تومان)</th>
                    <th className="p-2 text-right">ثبت‌کننده</th>
                    <th className="p-2 text-right">توضیح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8ED]">
                  {historyRows.map((h) => (
                    <tr key={h.id}>
                      <td className="p-2">{formatFullDateTimeFa(h.recordedAt)}</td>
                      <td className="p-2 font-bold tabular-nums-fa">{formatPriceFa(h.priceToman)}</td>
                      <td className="p-2">{h.actorEmail}</td>
                      <td className="p-2 text-[#5A6875]">{h.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
