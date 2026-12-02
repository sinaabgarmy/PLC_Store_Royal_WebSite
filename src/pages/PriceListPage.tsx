import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Download, Eye, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { MarketStrip, type MarketStripData } from '../components/MarketStrip.tsx';
import {
  formatFullDateTimeFa,
  formatPercentFa,
  formatPriceFa,
  updatePageMeta,
} from '../lib/format.ts';
import type { ProductItem } from '../types/ics.ts';

interface PriceListResponse {
  items: ProductItem[];
  categories: Array<{ slug: string; nameFa: string }>;
  brands: Array<{ slug: string; nameFa: string }>;
  widgets: {
    windowDays: 7 | 30;
    topRisers: ProductItem[];
    topFallers: ProductItem[];
    mostViewed: ProductItem[];
    newest: ProductItem[];
  };
}

export function PriceListPage() {
  const { category } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<PriceListResponse | null>(null);
  const [marketStrip, setMarketStrip] = useState<MarketStripData | null>(null);
  const [loading, setLoading] = useState(true);

  const brand = searchParams.get('brand') || '';
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'name';
  const windowDays = searchParams.get('window') === '7' ? 7 : 30;

  useEffect(() => {
    fetch('/api/home')
      .then((r) => (r.ok ? r.json() : null))
      .then((h) => {
        if (h?.marketStrip) setMarketStrip(h.marketStrip);
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(searchParams);
    if (category) params.set('category', category);

    fetch(`/api/price-list?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: PriceListResponse | null) => {
        if (json) {
          setData(json);
          const catObj = category ? json.categories.find((c) => c.slug === category) : null;
          updatePageMeta(
            catObj ? `لیست قیمت ${catObj.nameFa} | ICS` : 'لیست قیمت زنده تجهیزات اتوماسیون و تابلو برق | ICS',
            'جدول قابل مرتب‌سازی قیمت روز قطعات، بیشترین افزایش و کاهش ۷ و ۳۰ روزه و خروجی اکسل.'
          );
        }
      })
      .finally(() => setLoading(false));
  }, [category, searchParams]);

  const updateParam = (key: string, val: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next);
  };

  const csvUrl = (() => {
    const params = new URLSearchParams(searchParams);
    if (category) params.set('category', category);
    params.set('format', 'csv');
    return `/api/price-list?${params.toString()}`;
  })();

  return (
    <div>
      <MarketStrip data={marketStrip} />

      <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
        <Breadcrumbs
          items={[
            { label: 'لیست قیمت زنده', to: '/price-list' },
            ...(category && data
              ? [{ label: data.categories.find((c) => c.slug === category)?.nameFa || category }]
              : []),
          ]}
        />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[36px] font-extrabold text-[#0B2239]">
              لیست قیمت زنده و نوسانات بازار
            </h1>
            <p className="text-[14px] text-[#5A6875] mt-1">
              هر تغییر قیمت به صورت ثبت تغییرناپذیر ذخیره می‌شود؛ مقایسه هم‌زمان تغییرات ۷ و ۳۰ روزه.
            </p>
          </div>

          <a
            href={csvUrl}
            download
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[13px] font-bold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>خروجی جدول برای خرید سازمانی</span>
          </a>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Link
            to="/price-list"
            className={`shrink-0 min-h-[38px] px-3.5 rounded-full text-[13px] font-bold border inline-flex items-center ${
              !category
                ? 'bg-[#0B2239] text-white border-[#0B2239]'
                : 'bg-white text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
            }`}
          >
            همه دسته‌ها
          </Link>
          {(data?.categories || []).map((c) => (
            <Link
              key={c.slug}
              to={`/price-list/${c.slug}`}
              className={`shrink-0 min-h-[38px] px-3.5 rounded-full text-[13px] font-medium border inline-flex items-center ${
                category === c.slug
                  ? 'bg-[#0B2239] text-white border-[#0B2239] font-bold'
                  : 'bg-white text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
              }`}
            >
              {c.nameFa}
            </Link>
          ))}
        </div>

        {/* Filters + Window Toggle */}
        <div className="ics-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <input
              type="text"
              value={q}
              onChange={(e) => updateParam('q', e.target.value || null)}
              placeholder="فیلتر سریع با کد فنی یا نام کالا..."
              className="ics-input min-h-[42px] px-3.5 text-[13px] min-w-[220px] flex-1 max-w-[320px]"
            />

            <select
              value={brand}
              onChange={(e) => updateParam('brand', e.target.value || null)}
              className="ics-input min-h-[42px] px-3 text-[13px]"
            >
              <option value="">همه برندها</option>
              {(data?.brands || []).map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.nameFa}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="ics-input min-h-[42px] px-3 text-[13px]"
            >
              <option value="name">مرتب‌سازی: حروف الفبا</option>
              <option value="priceAsc">ارزان‌ترین</option>
              <option value="priceDesc">گران‌ترین</option>
              <option value="changeAsc">بیشترین کاهش</option>
              <option value="changeDesc">بیشترین افزایش</option>
              <option value="updated">تازه‌ترین تغییر</option>
              <option value="sku">کد فنی</option>
            </select>
          </div>

          <div className="inline-flex rounded-[12px] bg-[#EEF1F5] p-1 border border-[#E3E8ED]">
            <button
              type="button"
              onClick={() => updateParam('window', '7')}
              className={`min-h-[36px] px-3 rounded-[9px] text-[12px] font-bold cursor-pointer ${
                windowDays === 7 ? 'bg-[#0B2239] text-white' : 'text-[#5A6875]'
              }`}
            >
              بازه ۷ روزه
            </button>
            <button
              type="button"
              onClick={() => updateParam('window', '30')}
              className={`min-h-[36px] px-3 rounded-[9px] text-[12px] font-bold cursor-pointer ${
                windowDays === 30 ? 'bg-[#0B2239] text-white' : 'text-[#5A6875]'
              }`}
            >
              بازه ۳۰ روزه
            </button>
          </div>
        </div>

        {/* Desktop Table & Mobile Stacked Cards (<640px) */}
        {loading ? (
          <div className="h-[340px] rounded-[16px] ics-skeleton" />
        ) : (
          <div className="ics-card overflow-hidden">
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead className="bg-[#EEF1F5] border-b border-[#E3E8ED] text-[#5A6875]">
                  <tr>
                    <th className="py-3 px-4 text-right font-bold">نام کالا</th>
                    <th className="py-3 px-4 text-right font-bold">برند</th>
                    <th className="py-3 px-4 text-left font-bold">کد فنی</th>
                    <th className="py-3 px-4 text-right font-bold">قیمت واحد (تومان)</th>
                    <th className="py-3 px-4 text-right font-bold">تغییر {windowDays === 7 ? '۷' : '۳۰'} روز</th>
                    <th className="py-3 px-4 text-right font-bold">آخرین تغییر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8ED]">
                  {(data?.items || []).map((item) => {
                    const pct = windowDays === 7 ? item.change7dPct : item.change30dPct;
                    return (
                      <tr key={item.id} className="hover:bg-[#F6F7F9]">
                        <td className="py-3 px-4 font-bold text-[#0F1D2B]">
                          <Link to={`/product/${item.slug}`} className="hover:text-[#0B2239] hover:underline">
                            {item.nameFa}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-[#5A6875]">{item.brandNameFa}</td>
                        <td className="py-3 px-4 text-left font-mono-ltr text-[12px] text-[#5A6875]">
                          {item.sku}
                        </td>
                        <td className="py-3 px-4 font-extrabold text-[#0B2239] tabular-nums-fa">
                          {item.priceToman > 0 ? `${formatPriceFa(item.priceToman)} تومان` : 'استعلام قیمت'}
                        </td>
                        <td className="py-3 px-4 tabular-nums-fa">
                          {item.priceToman > 0 && pct !== 0 ? (
                            <span
                              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[12px] font-bold ${
                                pct < 0 ? 'bg-[#E8F7F1] text-[#1E9E6A]' : 'bg-[#FDECEC] text-[#D93A3A]'
                              }`}
                            >
                              {pct < 0 ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />}
                              <span>{formatPercentFa(pct)}</span>
                            </span>
                          ) : (
                            <span className="text-[#8B97A3]">بدون تغییر</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[12px] text-[#5A6875]">
                          {formatFullDateTimeFa(item.priceUpdatedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked key-value cards */}
            <div className="sm:hidden divide-y divide-[#E3E8ED]">
              {(data?.items || []).map((item) => {
                const pct = windowDays === 7 ? item.change7dPct : item.change30dPct;
                return (
                  <Link key={item.id} to={`/product/${item.slug}`} className="block p-4 space-y-2">
                    <div className="text-[14px] font-bold text-[#0F1D2B]">{item.nameFa}</div>
                    <div className="flex items-center justify-between text-[12px] text-[#5A6875]">
                      <span>{item.brandNameFa}</span>
                      <span className="font-mono-ltr">{item.sku}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[15px] font-extrabold text-[#0B2239] tabular-nums-fa">
                        {item.priceToman > 0 ? `${formatPriceFa(item.priceToman)} تومان` : 'استعلام قیمت'}
                      </span>
                      {item.priceToman > 0 && pct !== 0 && (
                        <span
                          className={`text-[12px] font-bold px-2 py-0.5 rounded-full tabular-nums-fa ${
                            pct < 0 ? 'bg-[#E8F7F1] text-[#1E9E6A]' : 'bg-[#FDECEC] text-[#D93A3A]'
                          }`}
                        >
                          {formatPercentFa(pct)}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Movement Widgets (4 lists) */}
        {data?.widgets && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="ics-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#1E9E6A]">
                <TrendingDown className="w-5 h-5" aria-hidden="true" />
                <span>بیشترین کاهش قیمت ({windowDays === 7 ? '۷ روز' : '۳۰ روز'})</span>
              </div>
              <div className="divide-y divide-[#E3E8ED]">
                {data.widgets.topFallers.map((p) => (
                  <Link key={p.id} to={`/product/${p.slug}`} className="py-2.5 flex items-center justify-between gap-3 text-[13px] hover:text-[#0B2239]">
                    <span className="truncate font-medium">{p.nameFa}</span>
                    <span className="shrink-0 font-bold text-[#1E9E6A] tabular-nums-fa">
                      {formatPercentFa(windowDays === 7 ? p.change7dPct : p.change30dPct)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="ics-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#D93A3A]">
                <TrendingUp className="w-5 h-5" aria-hidden="true" />
                <span>بیشترین افزایش قیمت ({windowDays === 7 ? '۷ روز' : '۳۰ روز'})</span>
              </div>
              <div className="divide-y divide-[#E3E8ED]">
                {data.widgets.topRisers.map((p) => (
                  <Link key={p.id} to={`/product/${p.slug}`} className="py-2.5 flex items-center justify-between gap-3 text-[13px] hover:text-[#0B2239]">
                    <span className="truncate font-medium">{p.nameFa}</span>
                    <span className="shrink-0 font-bold text-[#D93A3A] tabular-nums-fa">
                      {formatPercentFa(windowDays === 7 ? p.change7dPct : p.change30dPct)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="ics-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0B2239]">
                <Eye className="w-5 h-5" aria-hidden="true" />
                <span>پربازدیدترین کالاهای صنعتی</span>
              </div>
              <div className="divide-y divide-[#E3E8ED]">
                {data.widgets.mostViewed.map((p) => (
                  <Link key={p.id} to={`/product/${p.slug}`} className="py-2.5 flex items-center justify-between gap-3 text-[13px] hover:text-[#0B2239]">
                    <span className="truncate font-medium">{p.nameFa}</span>
                    <span className="shrink-0 font-bold text-[#0B2239] tabular-nums-fa">
                      {p.priceToman > 0 ? `${formatPriceFa(p.priceToman)} تومان` : 'استعلام'}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="ics-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0B2239]">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
                <span>تازه‌ترین کالاهای اضافه‌شده</span>
              </div>
              <div className="divide-y divide-[#E3E8ED]">
                {data.widgets.newest.map((p) => (
                  <Link key={p.id} to={`/product/${p.slug}`} className="py-2.5 flex items-center justify-between gap-3 text-[13px] hover:text-[#0B2239]">
                    <span className="truncate font-medium">{p.nameFa}</span>
                    <span className="shrink-0 font-mono-ltr text-[12px] text-[#5A6875]">{p.sku}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pricing Methodology Explanation */}
        <section id="pricing-method" className="ics-card p-6 bg-[#EEF1F5]/70 space-y-2">
          <h2 className="text-[16px] font-extrabold text-[#0B2239]">چطور قیمت‌ها و مرجع بازار ثبت می‌شوند؟</h2>
          <p className="text-[13px] text-[#5A6875] leading-relaxed">
            هر تغییر قیمت به عنوان یک رکورد مستقل با تاریخ و نام مسئول قیمت‌گذاری ذخیره می‌شود و سابقه قبلی هرگز پاک نمی‌شود. عدد «مرجع بازار» میانگین استعلام از تامین‌کنندگان همکار است و صرفاً برای مقایسه شفاف نمایش داده می‌شود؛ قیمت فروش کارگاه قیمت اصلی ثبت‌شده در ردیف اول است.
          </p>
        </section>
      </div>
    </div>
  );
}
