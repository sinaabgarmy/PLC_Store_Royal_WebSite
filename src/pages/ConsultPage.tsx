import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { formatNumberFa, updatePageMeta } from '../lib/format.ts';
import type { IndustrySummary } from '../types/ics.ts';

export function ConsultPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const skuPrefill = searchParams.get('sku') || '';

  const [industries, setIndustries] = useState<IndustrySummary[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [industrySlug, setIndustrySlug] = useState('general-workshops');
  const [message, setMessage] = useState(
    skuPrefill ? `درباره قطعه با کد فنی ${skuPrefill} سوال فنی یا درخواست جایگزین دارم: ` : ''
  );

  const [trackCodeInput, setTrackCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    updatePageMeta(
      'مشاوره مهندسی و تامین قطعه با تایید کارشناس | ICS',
      'پرسش فنی درباره انتخاب قطعه یا تابلو برق کارخانه؛ بررسی و تایید توسط مهندس قبل از ارسال پاسخ.'
    );
    fetch('/api/industries')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.industries) setIndustries(d.industries);
      });
  }, []);

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || phone.trim().length < 8) {
      setError('شماره تماس معتبر برای دریافت لینک پاسخ الزامی است.');
      return;
    }
    if (!message.trim()) {
      setError('لطفاً سوال یا شرح نیاز خط تولید خود را بنویسید.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/consultations/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          industrySlug,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت مشاوره');
      setCreatedResult({ code: json.code, message: json.message });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackCodeInput.trim();
    if (clean) navigate(`/track/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 py-8 sm:py-12 space-y-8">
      <Breadcrumbs items={[{ label: 'مشاوره فنی و پیگیری' }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Main Form */}
        <div className="lg:col-span-7 ics-card p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-[24px] sm:text-[30px] font-extrabold text-[#0B2239]">
              مشاوره فنی انتخاب قطعه و طراحی تابلو
            </h1>
            <p className="text-[14px] text-[#5A6875] mt-1.5">
              سوال خود را به زبان ساده بنویسید. پیش‌نویس فنی آماده و پیش از ارسال، حتماً توسط مهندس باسابقه بازبینی و تایید می‌شود.
            </p>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[#EEF1F5] border border-[#E3E8ED] flex items-start gap-2.5 text-[13px] text-[#0B2239]">
            <ShieldCheck className="w-5 h-5 text-[#1E9E6A] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              هیچ پاسخ خودکاری بدون تایید و امضای مهندس به مشتری نمایش داده نمی‌شود تا از خطای انتخاب تجهیز جلوگیری شود.
            </span>
          </div>

          {createdResult ? (
            <div className="p-6 rounded-[16px] bg-[#E8F7F1] border border-[#BFE8D7] space-y-4">
              <div className="flex items-center gap-2 text-[#1E9E6A] font-extrabold text-[17px]">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <span>پرونده مشاوره ثبت شد</span>
              </div>
              <p className="text-[14px] text-[#0F1D2B] leading-relaxed">{createdResult.message}</p>
              <div className="bg-white rounded-[12px] p-3.5 border border-[#BFE8D7] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[12px] text-[#5A6875] block">کد پیگیری شما</span>
                  <strong className="text-[18px] font-mono-ltr text-[#0B2239]">{createdResult.code}</strong>
                </div>
                <Link
                  to={`/track/${encodeURIComponent(createdResult.code)}`}
                  className="min-h-[44px] px-4 rounded-[12px] bg-[#0B2239] text-white text-[13px] font-bold inline-flex items-center"
                >
                  مشاهده وضعیت پرونده
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConsultSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-[12px] bg-[#FDECEC] text-[#D93A3A] text-[13px] font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-bold mb-1">نام یا نام کارخانه</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثلاً: آقای کریمی"
                    className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
                  />
                </div>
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
              </div>

              <div>
                <label className="block text-[13px] font-bold mb-1">صنعت یا نوع کارگاه</label>
                <select
                  value={industrySlug}
                  onChange={(e) => setIndustrySlug(e.target.value)}
                  className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
                >
                  {industries.map((ind) => (
                    <option key={ind.slug} value={ind.slug}>
                      {ind.nameFa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[13px] font-bold">شرح نیاز، توان دستگاه‌ها یا سوال شما</label>
                  <span className="text-[11px] text-[#8B97A3] tabular-nums-fa">
                    {formatNumberFa(message.length)} / ۲۰۰۰ کاراکتر
                  </span>
                </div>
                <textarea
                  rows={5}
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="توضیح دهید دستگاه شما چیست، چند موتور دارد یا دنبال جایگزین چه قطعه‌ای هستید..."
                  className="ics-input w-full p-3.5 text-[14px]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] px-7 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] disabled:opacity-60 text-white text-[15px] font-bold cursor-pointer"
              >
                {submitting ? 'در حال ثبت و بررسی...' : 'ارسال برای بررسی مهندس'}
              </button>
            </form>
          )}
        </div>

        {/* Tracking Sidebar (Clean empty input, NO hardcoded sample code) */}
        <aside className="lg:col-span-5 ics-card p-6 space-y-4">
          <h2 className="text-[18px] font-extrabold text-[#0B2239]">
            قبلاً درخواست ثبت کرده‌اید؟
          </h2>
          <p className="text-[13px] text-[#5A6875]">
            کد پیگیری پیامک‌شده را وارد کنید تا پاسخ تاییدشده مهندس، لیست قطعات پیشنهادی و قیمت روز را ببینید.
          </p>

          <form onSubmit={handleTrackSubmit} className="space-y-3">
            <input
              type="text"
              value={trackCodeInput}
              onChange={(e) => setTrackCodeInput(e.target.value)}
              placeholder="کد پیگیری را وارد کنید..."
              className="ics-input w-full min-h-[44px] px-3.5 text-[14px] font-mono-ltr"
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>مشاهده وضعیت درخواست</span>
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
