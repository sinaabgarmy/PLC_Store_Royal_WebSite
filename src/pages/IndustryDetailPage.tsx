import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Info, Layers, ShieldAlert } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { GlossaryTerm } from '../components/GlossaryTerm.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { updatePageMeta } from '../lib/format.ts';
import type { IndustryDetail, ProductItem } from '../types/ics.ts';

interface IndustryApiResponse {
  industry: IndustryDetail;
  checklistItems: Array<{ slug: string; nameFa: string; introFa: string }>;
  relatedProducts: ProductItem[];
}

export function IndustryDetailPage() {
  const { industry: slug } = useParams<{ industry: string }>();
  const [data, setData] = useState<IndustryApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    fetch(`/api/industries/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('صنعت مورد نظر یافت نشد.');
        return (await r.json()) as IndustryApiResponse;
      })
      .then((json) => {
        setData(json);
        updatePageMeta(
          `تابلو برق ${json.industry.nameFa} | ICS`,
          `${json.industry.shortFa} — انواع تابلوها، نیاز به کنترلر و لیست قطعات استاندارد.`
        );
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-10 space-y-6">
        <div className="h-8 w-64 rounded-lg ics-skeleton" />
        <div className="h-[220px] rounded-[16px] ics-skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-[240px] rounded-[16px] ics-skeleton" />
          <div className="h-[240px] rounded-[16px] ics-skeleton" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-12">
        <div className="ics-card p-8 text-center space-y-4">
          <h1 className="text-[22px] font-extrabold text-[#0F1D2B]">صنعت مورد نظر پیدا نشد</h1>
          <Link
            to="/panels"
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white font-bold inline-flex items-center"
          >
            بازگشت به فهرست ۱۷ صنعت
          </Link>
        </div>
      </div>
    );
  }

  const { industry, checklistItems, relatedProducts } = data;
  const mainCase = industry.cases[0];

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 sm:py-12 space-y-12">
      <div>
        <Breadcrumbs
          items={[
            { label: 'تابلو برق', to: '/panels' },
            { label: industry.nameFa },
          ]}
        />

        {/* Hero 7/5 Split + Block (a) Pain Points & Block (f) 2 CTAs */}
        <div className="ics-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#EEF1F5] text-[#0B2239] text-[12px] font-bold">
                طراحی و ساخت تخصصی تابلو برق
              </span>
              <h1 className="text-[26px] sm:text-[36px] font-extrabold text-[#0B2239] mt-3">
                تابلو برق صنعت {industry.nameFa}
              </h1>
              <p className="text-[15px] text-[#0F1D2B] font-medium mt-2">{industry.shortFa}</p>

              {/* Block (a): Three real pain points */}
              <div className="mt-5 p-4 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED]">
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#0B2239] mb-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#C9820B]" aria-hidden="true" />
                  <span>چالش‌های واقعی برق و کنترل در این صنعت</span>
                </div>
                <p className="text-[14px] text-[#5A6875] leading-relaxed">
                  {industry.painPointsFa}
                </p>
              </div>
            </div>

            {/* Block (f): Two CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/panels/request?industry=${encodeURIComponent(industry.slug)}`}
                className="min-h-[48px] px-6 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[14px] font-bold inline-flex items-center gap-2"
              >
                <span>استعلام قیمت تابلو</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={`/shop?industry=${encodeURIComponent(industry.slug)}`}
                className="min-h-[48px] px-5 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[#0B2239] text-[14px] font-bold inline-flex items-center"
              >
                مشاهده قطعات این صنعت
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[240px] bg-[#EEF1F5]">
            {industry.heroImage ? (
              <img
                src={industry.heroImage}
                alt={`تابلو برق صنعت ${industry.nameFa}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <PlaceholderFrame kind="panel" className="w-full h-full border-0" />
            )}
          </div>
        </div>
      </div>

      {/* Block (b): 4-6 Panel Types built for this branch */}
      <section>
        <h2 className="text-[22px] sm:text-[28px] font-extrabold text-[#0F1D2B] mb-5">
          انواع تابلوهایی که برای {industry.nameFa} می‌سازیم
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {industry.panelTypes.map((pt, idx) => (
            <div key={idx} className="ics-card p-5 space-y-2">
              <div className="text-[12px] font-bold text-[#8B97A3] tabular-nums-fa">
                مدل {idx + 1}
              </div>
              <h3 className="text-[16px] font-extrabold text-[#0F1D2B]">{pt.nameFa}</h3>
              <p className="text-[13px] text-[#5A6875] leading-relaxed">{pt.descFa}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Block (c): PLC Yes/No + Special Industry Notes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 ics-card p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              آیا این صنعت به کنترلر قابل برنامه‌ریزی نیاز دارد؟
            </h2>
            <span
              className={`px-3 py-1 rounded-full text-[13px] font-bold ${
                industry.plcAnswerYes
                  ? 'bg-[#E8F7F1] text-[#1E9E6A]'
                  : 'bg-[#EEF1F5] text-[#0B2239]'
              }`}
            >
              {industry.plcAnswerYes ? 'بله، در اغلب خطوط' : 'بسته به مقیاس خط'}
            </span>
          </div>

          <div className="text-[14px] text-[#0F1D2B] leading-relaxed">
            <GlossaryTerm
              termFa="کنترلر منطقی قابل برنامه‌ریزی"
              glossFa="مغز دیجیتال تابلو برای فرمان خودکار موتورها و سنسورها"
              detailFa="این تجهیز جایگزین ده‌ها تایمر و رله سیم‌کشی‌شده می‌شود و تغییر برنامه خط تولید را بدون باز کردن سیم‌های تابلو ممکن می‌کند."
            />
          </div>

          <p className="text-[14px] text-[#5A6875] leading-relaxed pt-1">
            {industry.plcReasonFa}
          </p>
        </div>

        <div className="lg:col-span-5 ics-card p-6 bg-[#EEF1F5]/70 space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-extrabold text-[#0B2239]">
            <Info className="w-5 h-5" aria-hidden="true" />
            <span>الزامات اختصاصی طراحی این شاخه</span>
          </div>
          <p className="text-[14px] text-[#0F1D2B] leading-relaxed">
            {industry.specialNotesFa || 'طراحی بر اساس شرایط دمایی، رطوبت و توان موتورهای کارخانه انجام می‌شود.'}
          </p>
        </div>
      </section>

      {/* Block (d): Parts Checklist Linked to Shop Categories */}
      <section>
        <h2 className="text-[22px] font-extrabold text-[#0F1D2B] mb-4">
          فهرست دسته‌های قطعات داخل این تابلوها
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {checklistItems.map((cat) => (
            <Link
              key={cat.slug}
              to={`/shop/${cat.slug}?industry=${encodeURIComponent(industry.slug)}`}
              className="ics-card ics-card-interactive p-5 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-[#1E9E6A] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0B2239]" aria-hidden="true" />
                  <span className="text-[15px] font-bold text-[#0F1D2B]">{cat.nameFa}</span>
                </div>
                <p className="text-[12px] text-[#5A6875] mt-1 line-clamp-2">{cat.introFa}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Block (e): Case Study */}
      {mainCase && (
        <section>
          <h2 className="text-[22px] font-extrabold text-[#0F1D2B] mb-4">
            نمونه پروژه ثبت‌شده در این صنعت
          </h2>
          <div className="ics-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 min-h-[220px]">
              {mainCase.imageUrl ? (
                <img
                  src={mainCase.imageUrl}
                  alt={mainCase.titleFa}
                  className="w-full h-full object-cover"
                />
              ) : (
                <PlaceholderFrame kind="panel" className="w-full h-full border-0" />
              )}
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#EEF1F5] text-[12px] text-[#5A6875]">
                  {mainCase.clientPermissionFa}
                </span>
                <h3 className="text-[20px] font-extrabold text-[#0F1D2B]">{mainCase.titleFa}</h3>
                <p className="text-[14px] text-[#5A6875]">{mainCase.scopeFa}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E3E8ED] text-[13px]">
                <div>
                  <span className="text-[#5A6875]">نتیجه اندازه‌گیری‌شده: </span>
                  <strong className="text-[#0F1D2B]">{mainCase.resultFa}</strong>
                </div>
                <div>
                  <span className="text-[#5A6875]">زمان اجرا: </span>
                  <strong className="text-[#0F1D2B]">{mainCase.yearFa}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Related Catalog Parts */}
      {relatedProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-[22px] font-extrabold text-[#0F1D2B]">
              تجهیزات پیشنهادی برای صنعت {industry.nameFa}
            </h2>
            <Link
              to={`/shop?industry=${encodeURIComponent(industry.slug)}`}
              className="text-[13px] font-bold text-[#0B2239] hover:underline"
            >
              مشاهده همه قطعات این صنعت
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
