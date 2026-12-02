import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import { formatPercentFa, formatPriceFa, updatePageMeta } from '../lib/format.ts';
import type { ProductItem } from '../types/ics.ts';

export function ComparePage() {
  const { compareSlugs, removeCompare, clearCompare, addToQuote } = useQuoteCompare();
  const [items, setItems] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updatePageMeta('مقایسه فنی و قیمتی قطعات | ICS', 'مقایسه هم‌زمان تا ۴ تجهیز صنعتی کنار هم.');
    if (compareSlugs.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all(
      compareSlugs.map((slug) =>
        fetch(`/api/products/${encodeURIComponent(slug)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => (d?.product as ProductItem) || null)
      )
    )
      .then((res) => setItems(res.filter((x): x is ProductItem => Boolean(x))))
      .finally(() => setLoading(false));
  }, [compareSlugs]);

  const allSpecLabels = Array.from(
    new Set(items.flatMap((i) => i.specs.map((s) => s.label)))
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'مقایسه قطعات' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[32px] font-extrabold text-[#0B2239]">
            مقایسه فنی و قیمتی قطعات
          </h1>
          <p className="text-[14px] text-[#5A6875] mt-1">
            مقایسه مستقیم قیمت فروش، مرجع بازار و جدول مشخصات تا ۴ کالا کنار هم.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white text-[13px] font-bold text-[#D93A3A] cursor-pointer"
          >
            پاک کردن لیست مقایسه
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-[320px] rounded-[16px] ics-skeleton" />
      ) : items.length === 0 ? (
        <div className="ics-card p-8 text-center space-y-4">
          <p className="text-[15px] text-[#5A6875]">هنوز کالایی برای مقایسه انتخاب نکرده‌اید.</p>
          <Link
            to="/shop"
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white text-[13px] font-bold inline-flex items-center"
          >
            انتخاب کالا از فروشگاه
          </Link>
        </div>
      ) : (
        <div className="ics-card overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-[#E3E8ED] align-top">
                <th className="p-4 text-right w-[180px] bg-[#F6F7F9] font-bold text-[#5A6875]">
                  مشخصات مقایسه
                </th>
                {items.map((item) => (
                  <th key={item.id} className="p-4 text-right align-top min-w-[210px]">
                    <div className="aspect-[4/3] w-full rounded-[10px] overflow-hidden bg-[#EEF1F5] mb-3 border border-[#E3E8ED]">
                      {item.images[0] ? (
                        <img src={item.images[0]} alt={item.nameFa} className="w-full h-full object-cover" />
                      ) : (
                        <PlaceholderFrame kind="product" className="w-full h-full border-0" />
                      )}
                    </div>
                    <Link to={`/product/${item.slug}`} className="text-[14px] font-extrabold text-[#0F1D2B] hover:underline block">
                      {item.nameFa}
                    </Link>
                    <div className="font-mono-ltr text-[11px] text-[#8B97A3] mt-1">{item.sku}</div>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => addToQuote(item, item.moq || 1)}
                        className="flex-1 min-h-[38px] px-3 rounded-[10px] bg-[#E8730C] text-white text-[12px] font-bold cursor-pointer"
                      >
                        افزودن به استعلام
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCompare(item.slug)}
                        aria-label="حذف از مقایسه"
                        className="min-w-[38px] min-h-[38px] rounded-[10px] border border-[#E3E8ED] text-[#D93A3A] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8ED]">
              <tr>
                <td className="p-3.5 bg-[#F6F7F9] font-bold text-[#5A6875]">قیمت فروش امروز</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3.5 font-extrabold text-[#0B2239] tabular-nums-fa">
                    {item.priceToman > 0 ? `${formatPriceFa(item.priceToman)} تومان` : 'استعلام قیمت'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 bg-[#F6F7F9] font-bold text-[#5A6875]">قیمت مرجع بازار</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3.5 text-[#5A6875] tabular-nums-fa">
                    {item.marketRefToman > 0 ? `${formatPriceFa(item.marketRefToman)} تومان` : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 bg-[#F6F7F9] font-bold text-[#5A6875]">تغییر ۳۰ روزه</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3.5 font-bold tabular-nums-fa">
                    {item.change30dPct !== 0 ? formatPercentFa(item.change30dPct) : 'ثابت'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 bg-[#F6F7F9] font-bold text-[#5A6875]">برند</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3.5">{item.brandNameFa}</td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 bg-[#F6F7F9] font-bold text-[#5A6875]">موجودی انبار</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3.5">
                    {item.stockQty > 0 ? 'موجود در انبار' : 'استعلام موجودی'}
                  </td>
                ))}
              </tr>
              {allSpecLabels.map((label) => (
                <tr key={label}>
                  <td className="p-3.5 bg-[#F6F7F9] font-medium text-[#5A6875]">{label}</td>
                  {items.map((item) => {
                    const found = item.specs.find((s) => s.label === label);
                    return (
                      <td key={item.id} className="p-3.5 font-mono-ltr text-[12px]">
                        {found ? found.value : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
