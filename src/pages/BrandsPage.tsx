import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { formatNumberFa, updatePageMeta } from '../lib/format.ts';
import type { BrandItem, ProductItem } from '../types/ics.ts';

export function BrandsPage() {
  const { brand: brandSlug } = useParams<{ brand?: string }>();
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [brandDetail, setBrandDetail] = useState<{ brand: BrandItem; products: ProductItem[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (brandSlug) {
      fetch(`/api/brands/${encodeURIComponent(brandSlug)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          setBrandDetail(json);
          if (json?.brand) {
            updatePageMeta(
              `تجهیزات برند ${json.brand.nameFa} | ICS`,
              `${json.brand.summaryFa} — قیمت روز و مشخصات فنی قطعات.`
            );
          }
        })
        .finally(() => setLoading(false));
    } else {
      updatePageMeta('برندهای اتوماسیون صنعتی و تابلو برق | ICS', 'فهرست برندهای تاییدشده در فروشگاه قطعات اتوماسیون صنعتی.');
      fetch('/api/brands')
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.brands) setBrands(json.brands);
        })
        .finally(() => setLoading(false));
    }
  }, [brandSlug]);

  if (brandSlug) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
        <Breadcrumbs
          items={[
            { label: 'برندها', to: '/brands' },
            { label: brandDetail?.brand.nameFa || brandSlug },
          ]}
        />

        {loading ? (
          <div className="h-[220px] rounded-[16px] ics-skeleton" />
        ) : brandDetail ? (
          <>
            <div className="ics-card p-6 sm:p-8 space-y-2">
              <div className="text-[12px] font-bold text-[#5A6875]">کشور مبدا: {brandDetail.brand.countryFa}</div>
              <h1 className="text-[26px] sm:text-[34px] font-extrabold text-[#0B2239]">
                تجهیزات برند {brandDetail.brand.nameFa}
              </h1>
              <p className="text-[14px] text-[#5A6875] max-w-[700px]">{brandDetail.brand.summaryFa}</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {brandDetail.products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        ) : (
          <div className="ics-card p-8 text-center">برند یافت نشد.</div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'برندهای تجهیزات' }]} />
      <div>
        <h1 className="text-[26px] sm:text-[36px] font-extrabold text-[#0B2239]">
          برندهای تجهیزات اتوماسیون و تابلو برق
        </h1>
        <p className="text-[14px] text-[#5A6875] mt-1">
          انتخاب برند برای مشاهده موجودی و مقایسه قیمت کالاهای آن برند.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[160px] rounded-[16px] ics-skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {brands.map((b) => (
            <Link key={b.slug} to={`/brands/${b.slug}`} className="ics-card ics-card-interactive p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <Award className="w-5 h-5 text-[#0B2239]" aria-hidden="true" />
                  <span className="text-[12px] text-[#5A6875] tabular-nums-fa">
                    {formatNumberFa(b.productCount || 0)} کالا
                  </span>
                </div>
                <h2 className="text-[18px] font-extrabold text-[#0F1D2B] mt-3">{b.nameFa}</h2>
                <div className="text-[12px] text-[#8B97A3] mt-0.5">{b.countryFa}</div>
                <p className="text-[13px] text-[#5A6875] mt-2">{b.summaryFa}</p>
              </div>
              <div className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0B2239]">
                <span>مشاهده محصولات</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
