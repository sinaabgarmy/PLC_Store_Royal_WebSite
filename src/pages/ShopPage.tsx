import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { MarketStrip, type MarketStripData } from '../components/MarketStrip.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { formatNumberFa, formatPriceFa, updatePageMeta } from '../lib/format.ts';
import type { ProductItem } from '../types/ics.ts';

interface ShopApiResponse {
  items: ProductItem[];
  total: number;
  page: number;
  totalPages: number;
  activeCategory: {
    slug: string;
    nameFa: string;
    introFa: string;
    subCategories: Array<{ slug: string; nameFa: string }>;
  } | null;
  priceBounds: { min: number; max: number };
  alternatives: ProductItem[];
  facets: {
    categories: Array<{ slug: string; nameFa: string; subCategories: Array<{ slug: string; nameFa: string }>; count: number }>;
    brands: Array<{ slug: string; nameFa: string; count: number }>;
    industries: Array<{ slug: string; nameFa: string; count: number }>;
    technical: Record<string, Array<{ value: string; count: number }>>;
  };
}

const TECH_FACET_LABELS: Record<string, string> = {
  outputType: 'نوع خروجی',
  ipRating: 'درجه حفاظت',
  powerKw: 'توان نامی',
  poles: 'تعداد پل',
  crossSectionMm2: 'سطح مقطع سیم',
  voltage: 'ولتاژ کاری',
};

const SORT_OPTIONS = [
  { key: 'views', label: 'پربازدیدترین' },
  { key: 'cheapest', label: 'ارزان‌ترین' },
  { key: 'expensive', label: 'گران‌ترین' },
  { key: 'drop', label: 'بیشترین کاهش قیمت' },
  { key: 'newest', label: 'جدیدترین' },
];

export function ShopPage() {
  const { category, sub } = useParams<{ category?: string; sub?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [data, setData] = useState<ShopApiResponse | null>(null);
  const [marketStrip, setMarketStrip] = useState<MarketStripData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const brand = searchParams.get('brand') || '';
  const industry = searchParams.get('industry') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'views';
  const page = Number(searchParams.get('page') || 1);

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
    if (sub) params.set('sub', sub);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: ShopApiResponse | null) => {
        if (json) {
          setData(json);
          const catTitle = json.activeCategory ? `${json.activeCategory.nameFa} | فروشگاه قطعات ICS` : 'فروشگاه قطعات اتوماسیون صنعتی | ICS';
          const catDesc =
            json.activeCategory?.introFa ||
            'جستجو، فیلتر فنی و مقایسه قیمت قطعات اتوماسیون صنعتی، کنترلر، درایو، سرسیم و تجهیزات تابلو برق.';
          updatePageMeta(catTitle, catDesc);
        }
      })
      .finally(() => setLoading(false));
  }, [category, sub, searchParams]);

  const setFilterParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
    if (category) navigate('/shop');
  };

  const filterRailContent = (
    <div className="space-y-6">
      {/* Stock Toggle */}
      <label className="flex items-center justify-between gap-3 p-3.5 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] cursor-pointer">
        <span className="text-[13px] font-bold text-[#0F1D2B]">فقط کالاهای موجود در انبار</span>
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => setFilterParam('inStock', e.target.checked ? 'true' : null)}
          className="w-4 h-4 accent-[#0B2239]"
        />
      </label>

      {/* Categories */}
      <div>
        <h3 className="text-[13px] font-extrabold text-[#0B2239] mb-2.5">دسته‌بندی تجهیزات</h3>
        <div className="space-y-1 max-h-[260px] overflow-y-auto pl-1">
          <Link
            to={`/shop${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
            className={`block px-2.5 py-1.5 rounded-[8px] text-[13px] ${
              !category ? 'bg-[#0B2239] text-white font-bold' : 'text-[#5A6875] hover:bg-[#EEF1F5]'
            }`}
          >
            همه دسته‌ها
          </Link>
          {(data?.facets.categories || []).map((c) => (
            <Link
              key={c.slug}
              to={`/shop/${c.slug}`}
              onClick={() => setMobileFilterOpen(false)}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[13px] ${
                category === c.slug
                  ? 'bg-[#0B2239] text-white font-bold'
                  : 'text-[#0F1D2B] hover:bg-[#EEF1F5]'
              }`}
            >
              <span className="truncate">{c.nameFa}</span>
              <span className="text-[11px] opacity-75 tabular-nums-fa">{formatNumberFa(c.count)}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div>
        <h3 className="text-[13px] font-extrabold text-[#0B2239] mb-2.5">برند سازنده</h3>
        <div className="space-y-1 max-h-[200px] overflow-y-auto pl-1">
          {(data?.facets.brands || [])
            .filter((b) => b.count > 0 || b.slug === brand)
            .map((b) => (
              <button
                key={b.slug}
                type="button"
                onClick={() => setFilterParam('brand', brand === b.slug ? null : b.slug)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[13px] cursor-pointer ${
                  brand === b.slug
                    ? 'bg-[#0B2239] text-white font-bold'
                    : 'text-[#0F1D2B] hover:bg-[#EEF1F5]'
                }`}
              >
                <span>{b.nameFa}</span>
                <span className="text-[11px] opacity-75 tabular-nums-fa">{formatNumberFa(b.count)}</span>
              </button>
            ))}
        </div>
      </div>

      {/* Industry Filter */}
      <div>
        <h3 className="text-[13px] font-extrabold text-[#0B2239] mb-2.5">مناسب برای صنعت</h3>
        <select
          value={industry}
          onChange={(e) => setFilterParam('industry', e.target.value || null)}
          className="ics-input w-full min-h-[42px] px-3 text-[13px]"
        >
          <option value="">همه ۱۷ صنعت</option>
          {(data?.facets.industries || []).map((ind) => (
            <option key={ind.slug} value={ind.slug}>
              {ind.nameFa} ({formatNumberFa(ind.count)})
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-[13px] font-extrabold text-[#0B2239] mb-2.5">محدوده قیمت (تومان)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={minPrice}
            onChange={(e) => setFilterParam('minPrice', e.target.value || null)}
            placeholder="از..."
            className="ics-input min-h-[40px] px-2.5 text-[12px] tabular-nums-fa"
          />
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setFilterParam('maxPrice', e.target.value || null)}
            placeholder="تا..."
            className="ics-input min-h-[40px] px-2.5 text-[12px] tabular-nums-fa"
          />
        </div>
        {data?.priceBounds && (
          <div className="text-[11px] text-[#8B97A3] mt-1.5 tabular-nums-fa">
            بازه این دسته: {formatPriceFa(data.priceBounds.min)} تا {formatPriceFa(data.priceBounds.max)} تومان
          </div>
        )}
      </div>

      {/* Dynamic Technical Facets */}
      {Object.entries(data?.facets.technical || {}).map(([facetKey, options]) => {
        const activeVal = searchParams.get(facetKey) || '';
        return (
          <div key={facetKey}>
            <h3 className="text-[13px] font-extrabold text-[#0B2239] mb-2">
              {TECH_FACET_LABELS[facetKey] || facetKey}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterParam(facetKey, activeVal === opt.value ? null : opt.value)}
                  className={`px-2.5 py-1 rounded-full text-[12px] border cursor-pointer ${
                    activeVal === opt.value
                      ? 'bg-[#0B2239] text-white border-[#0B2239]'
                      : 'bg-white text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
                  }`}
                >
                  <span className="font-mono-ltr">{opt.value}</span>
                  <span className="mr-1 opacity-70 tabular-nums-fa">({formatNumberFa(opt.count)})</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const crumbs = [{ label: 'فروشگاه قطعات', to: '/shop' }];
  if (data?.activeCategory) {
    crumbs.push({ label: data.activeCategory.nameFa, to: `/shop/${data.activeCategory.slug}` });
  }
  if (sub && data?.activeCategory) {
    const subObj = data.activeCategory.subCategories.find((s) => s.slug === sub);
    if (subObj) crumbs.push({ label: subObj.nameFa, to: `/shop/${data.activeCategory.slug}/${sub}` });
  }

  return (
    <div>
      <MarketStrip data={marketStrip} />

      <div className="max-w-[1280px] mx-auto px-4 py-8">
        <Breadcrumbs items={crumbs} />

        {/* Category Intro Landing Header */}
        <div className="ics-card p-5 sm:p-6 mb-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[24px] sm:text-[32px] font-extrabold text-[#0B2239]">
                {data?.activeCategory ? data.activeCategory.nameFa : 'فروشگاه تجهیزات اتوماسیون و تابلو برق'}
              </h1>
              <p className="text-[14px] text-[#5A6875] mt-1.5 max-w-[760px]">
                {data?.activeCategory
                  ? data.activeCategory.introFa
                  : 'تمامی ۱۹ رده قطعات اتوماسیون، تجهیزات حفاظت، شینه‌بندی، سرسیم و لوازم نصب صنعتی با قیمت روز و نمودار مقایسه بازار.'}
              </p>
            </div>
            {q && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EEF1F5] text-[13px]">
                <span>نتایج جستجو برای: <strong>{q}</strong></span>
                <button
                  type="button"
                  onClick={() => setFilterParam('q', null)}
                  className="text-[#D93A3A] cursor-pointer"
                  aria-label="حذف عبارت جستجو"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {data?.activeCategory && data.activeCategory.subCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E3E8ED]">
              <Link
                to={`/shop/${data.activeCategory.slug}`}
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold border ${
                  !sub
                    ? 'bg-[#0B2239] text-white border-[#0B2239]'
                    : 'bg-[#F6F7F9] text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
                }`}
              >
                همه زیرمجموعه‌ها
              </Link>
              {data.activeCategory.subCategories.map((sc) => (
                <Link
                  key={sc.slug}
                  to={`/shop/${data.activeCategory!.slug}/${sc.slug}`}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium border ${
                    sub === sc.slug
                      ? 'bg-[#0B2239] text-white border-[#0B2239]'
                      : 'bg-white text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
                  }`}
                >
                  {sc.nameFa}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Filter Rail */}
          <aside className="hidden lg:block lg:col-span-3 ics-card p-5 sticky top-[80px]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E3E8ED]">
              <div className="flex items-center gap-2 text-[14px] font-extrabold text-[#0B2239]">
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>فیلترهای فنی</span>
              </div>
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[12px] text-[#5A6875] hover:text-[#D93A3A] cursor-pointer"
              >
                پاک کردن
              </button>
            </div>
            {filterRailContent}
          </aside>

          {/* Main Product Listing */}
          <div className="lg:col-span-9 space-y-5">
            {/* Sort Bar + Live Count + Mobile Filter Trigger */}
            <div className="ics-card p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden min-h-[44px] px-3.5 rounded-[12px] border border-[#E3E8ED] bg-[#F6F7F9] text-[13px] font-bold text-[#0B2239] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Filter className="w-4 h-4" aria-hidden="true" />
                  <span>فیلترها</span>
                </button>
                <span className="text-[13px] text-[#5A6875] tabular-nums-fa">
                  <strong className="text-[#0F1D2B]">{formatNumberFa(data?.total || 0)}</strong> کالا یافت شد
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFilterParam('sort', opt.key)}
                    className={`min-h-[38px] px-3 rounded-[10px] text-[12px] font-medium transition-colors cursor-pointer ${
                      sort === opt.key
                        ? 'bg-[#0B2239] text-white font-bold'
                        : 'text-[#5A6875] hover:bg-[#EEF1F5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-[360px] rounded-[16px] ics-skeleton" />
                ))}
              </div>
            ) : (data?.items.length || 0) > 0 ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {data!.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {data!.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    {Array.from({ length: data!.totalPages }, (_, i) => i + 1).map((pNum) => (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setFilterParam('page', String(pNum))}
                        className={`min-w-[44px] min-h-[44px] rounded-[12px] border text-[13px] font-bold tabular-nums-fa cursor-pointer ${
                          pNum === page
                            ? 'bg-[#0B2239] text-white border-[#0B2239]'
                            : 'bg-white text-[#0F1D2B] border-[#E3E8ED] hover:bg-[#EEF1F5]'
                        }`}
                      >
                        {formatNumberFa(pNum)}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="ics-card p-6 sm:p-8 space-y-5">
                <div className="text-center space-y-2">
                  <h2 className="text-[18px] font-extrabold text-[#0F1D2B]">
                    نتیجه‌ای با این فیلترها پیدا نشد، اما این قطعات جایگزین موجود هستند
                  </h2>
                  <p className="text-[13px] text-[#5A6875]">
                    می‌توانید فیلترها را پاک کنید یا کد فنی مد نظرتان را برای تامین مستقیم ارسال کنید.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white text-[13px] font-bold cursor-pointer"
                    >
                      پاک کردن همه فیلترها
                    </button>
                    <Link
                      to="/consult"
                      className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold inline-flex items-center"
                    >
                      درخواست تامین قطعه خاص
                    </Link>
                  </div>
                </div>

                {(data?.alternatives.length || 0) > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#E3E8ED]">
                    {data!.alternatives.map((alt) => (
                      <ProductCard key={alt.id} product={alt} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/45 flex flex-col justify-end lg:hidden">
          <div className="bg-white rounded-t-[20px] max-h-[85vh] flex flex-col">
            <div className="p-4 border-b border-[#E3E8ED] flex items-center justify-between">
              <span className="text-[15px] font-extrabold text-[#0B2239]">فیلترهای کالا</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] border border-[#E3E8ED] cursor-pointer"
                aria-label="بستن فیلترها"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1">{filterRailContent}</div>
            <div className="p-4 border-t border-[#E3E8ED] bg-white flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  clearAllFilters();
                  setMobileFilterOpen(false);
                }}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] text-[13px] font-bold cursor-pointer"
              >
                پاک کردن
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 min-h-[44px] rounded-[12px] bg-[#0B2239] text-white text-[14px] font-bold tabular-nums-fa cursor-pointer"
              >
                نمایش {formatNumberFa(data?.total || 0)} کالا
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
