import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Factory } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { formatNumberFa, updatePageMeta } from '../lib/format.ts';
import type { IndustrySummary } from '../types/ics.ts';

export function PanelsIndexPage() {
  const [industries, setIndustries] = useState<IndustrySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    updatePageMeta(
      'تابلو برق صنعتی ویژه ۱۷ شاخه صنعت | ICS',
      'انتخاب صنعت کارخانه و مشاهده انواع تابلو برق، تجهیزات مورد نیاز، پروژه نمونه و ثبت سفارش ۶ مرحله‌ای.'
    );
    fetch('/api/industries')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.industries) setIndustries(d.industries);
      })
      .finally(() => setLoading(false));
  }, []);

  const visible = industries.filter(
    (i) =>
      !filterText.trim() ||
      i.nameFa.includes(filterText.trim()) ||
      i.shortFa.includes(filterText.trim())
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 sm:py-12">
      <Breadcrumbs items={[{ label: 'تابلو برق صنعتی' }]} />

      <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-[28px] sm:text-[42px] font-extrabold text-[#0B2239]">
            ۱۷ صنعت، یک استاندارد ساخت
          </h1>
          <p className="text-[15px] text-[#5A6875] mt-2 max-w-[680px]">
            تابلوی سردخانه با تابلوی کارخانه رنگ یا پمپخانه یکسان نیست. صنعت خود را انتخاب کنید تا جزئیات فنی، نیاز به کنترلر و لیست قطعات استاندارد آن را ببینید.
          </p>
        </div>

        <Link
          to="/panels/request"
          className="min-h-[48px] px-6 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[14px] font-bold inline-flex items-center gap-2"
        >
          <span>ثبت مستقیم سفارش تابلو</span>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mb-6 max-w-[420px]">
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="جستجو در ۱۷ صنعت (مثلاً سردخانه، خورشیدی، غذایی)..."
          className="ics-input w-full min-h-[44px] px-4 text-[14px]"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="h-[180px] rounded-[16px] ics-skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((ind) => (
            <Link
              key={ind.slug}
              to={`/panels/${ind.slug}`}
              className="ics-card ics-card-interactive p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#EEF1F5] text-[#0B2239] flex items-center justify-center">
                    <Factory className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-[12px] font-medium text-[#5A6875] tabular-nums-fa">
                    {formatNumberFa(ind.productCount || 0)} قطعه مرتبط
                  </span>
                </div>
                <h2 className="text-[18px] font-extrabold text-[#0F1D2B] mt-4">{ind.nameFa}</h2>
                <p className="text-[13px] text-[#5A6875] mt-2 leading-relaxed">{ind.shortFa}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0B2239]">
                <span>مشاهده صفحه تخصصی این صنعت</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
