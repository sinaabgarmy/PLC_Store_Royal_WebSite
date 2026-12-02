import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, Minus, Plus, Trash2 } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import { formatNumberFa, formatPriceFa, updatePageMeta } from '../lib/format.ts';

export function QuotePage() {
  const [searchParams] = useSearchParams();
  const prefillSku = searchParams.get('prefill') || '';
  const { quoteItems, updateQuoteQty, removeFromQuote, clearQuote } = useQuoteCompare();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [note, setNote] = useState(
    prefillSku ? `درخواست اعلام قیمت روز و موجودی برای کد فنی ${prefillSku}` : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  useEffect(() => {
    updatePageMeta('لیست استعلام قیمت و پیش‌فاکتور | ICS', 'ثبت درخواست پیش‌فاکتور رسمی قطعات اتوماسیون صنعتی و تابلو برق.');
  }, []);

  const pricedTotal = quoteItems.reduce((sum, item) => sum + (item.priceToman > 0 ? item.priceToman * item.qty : 0), 0);
  const hasUnpricedItems = quoteItems.some((item) => item.priceToman <= 0);

  const exportCsv = () => {
    const header = ['ردیف', 'کد فنی', 'نام کالا', 'برند', 'تعداد', 'واحد', 'قیمت واحد (تومان)'];
    const rows = quoteItems.map((i, idx) => [
      String(idx + 1),
      i.sku,
      i.nameFa,
      i.brandNameFa,
      String(i.qty),
      i.unit,
      i.priceToman > 0 ? String(i.priceToman) : 'استعلام قیمت',
    ]);
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ics-rfq-list.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteItems.length === 0) {
      setError('لیست استعلام خالی است.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setError('شماره تماس معتبر وارد کنید.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: quoteItems.map((i) => ({ productId: i.productId, qty: i.qty })),
          customerName,
          phone,
          company,
          note,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت استعلام');
      setSubmittedCode(json.code);
      clearQuote();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت استعلام');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedCode) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-12">
        <div className="ics-card p-6 sm:p-10 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-[#1E9E6A] mx-auto" aria-hidden="true" />
          <h1 className="text-[24px] font-extrabold text-[#0B2239]">
            درخواست پیش‌فاکتور شما ثبت شد
          </h1>
          <div className="rounded-[12px] bg-[#EEF1F5] border border-[#E3E8ED] p-4 inline-block">
            <div className="text-[12px] text-[#5A6875]">کد پیگیری استعلام</div>
            <div className="text-[22px] font-extrabold font-mono-ltr text-[#0B2239] mt-1">
              {submittedCode}
            </div>
          </div>
          <p className="text-[14px] text-[#5A6875]">
            واحد فروش فنی موجودی و پیش‌فاکتور رسمی را بررسی و لینک پیگیری به شماره شما پیامک شد.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to={`/track/${encodeURIComponent(submittedCode)}`}
              className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white font-bold inline-flex items-center"
            >
              پیگیری درخواست
            </Link>
            <Link
              to="/shop"
              className="min-h-[44px] px-5 rounded-[12px] border border-[#E3E8ED] bg-white font-bold inline-flex items-center"
            >
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'لیست استعلام قیمت' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] sm:text-[32px] font-extrabold text-[#0B2239]">
            لیست استعلام قیمت و پیش‌فاکتور
          </h1>
          <p className="text-[14px] text-[#5A6875] mt-1">
            تعداد اقلام را مشخص کنید و درخواست پیش‌فاکتور رسمی یا استعلام موجودی را ارسال نمایید.
          </p>
        </div>

        {quoteItems.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[13px] font-bold text-[#0B2239] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>دانلود فایل لیست قطعات</span>
          </button>
        )}
      </div>

      {quoteItems.length === 0 ? (
        <div className="ics-card p-8 text-center space-y-4">
          <p className="text-[15px] text-[#5A6875]">هنوز قطعه‌ای به لیست استعلام اضافه نکرده‌اید.</p>
          <Link
            to="/shop"
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white text-[14px] font-bold inline-flex items-center"
          >
            مشاهده فروشگاه قطعات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 ics-card divide-y divide-[#E3E8ED]">
            {quoteItems.map((item) => (
              <div key={item.productId} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${item.slug}`} className="text-[15px] font-bold text-[#0F1D2B] hover:underline block">
                    {item.nameFa}
                  </Link>
                  <div className="text-[12px] text-[#5A6875] mt-1 flex items-center gap-2">
                    <span>{item.brandNameFa}</span>
                    <span>·</span>
                    <span className="font-mono-ltr">{item.sku}</span>
                  </div>
                  <div className="text-[13px] font-bold text-[#0B2239] mt-1.5 tabular-nums-fa">
                    {item.priceToman > 0
                      ? `${formatPriceFa(item.priceToman)} تومان (${item.unit})`
                      : 'نیازمند استعلام قیمت روز'}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateQuoteQty(item.productId, item.qty - 1)}
                    aria-label="کاهش تعداد"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E3E8ED] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[36px] text-center font-bold tabular-nums-fa">
                    {formatNumberFa(item.qty)}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuoteQty(item.productId, item.qty + 1)}
                    aria-label="افزایش تعداد"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E3E8ED] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromQuote(item.productId)}
                    aria-label="حذف از لیست"
                    className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E3E8ED] text-[#D93A3A] flex items-center justify-center mr-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-5 ics-card p-6 space-y-4">
            <h2 className="text-[18px] font-extrabold text-[#0B2239]">تکمیل اطلاعات و ارسال استعلام</h2>

            <div className="p-4 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] space-y-1">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#5A6875]">جمع اقلام قیمت‌دار:</span>
                <strong className="text-[17px] text-[#0B2239] tabular-nums-fa">
                  {formatPriceFa(pricedTotal)} تومان
                </strong>
              </div>
              {hasUnpricedItems && (
                <div className="text-[12px] text-[#C9820B]">
                  برخی اقلام این لیست نیازمند قیمت‌گذاری روز هستند و در پیش‌فاکتور اعلام می‌شوند.
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-[10px] bg-[#FDECEC] text-[#D93A3A] text-[13px]">{error}</div>
            )}

            <div>
              <label className="block text-[13px] font-bold mb-1">شماره تماس (الزامی)</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">نام و نام خانوادگی</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">نام شرکت یا کارخانه</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">توضیحات یا شرایط ارسال</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="ics-input w-full p-3 text-[13px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] w-full rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[15px] font-bold cursor-pointer"
            >
              {submitting ? 'در حال ثبت...' : 'ارسال درخواست استعلام قیمت'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
