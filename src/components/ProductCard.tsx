import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, GitCompare, Plus } from 'lucide-react';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import { formatPercentFa, formatPriceFa, formatShortDateFa } from '../lib/format.ts';
import type { ProductItem } from '../types/ics.ts';
import { PlaceholderFrame } from './PlaceholderFrame.tsx';
import { Sparkline } from './Sparkline.tsx';

interface ProductCardProps {
  product: ProductItem;
  showMarketRef?: boolean;
}

export function ProductCard({ product, showMarketRef = true }: ProductCardProps) {
  const navigate = useNavigate();
  const { addToQuote, compareSlugs, toggleCompare } = useQuoteCompare();
  const [justAdded, setJustAdded] = useState(false);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  const inCompare = compareSlugs.includes(product.slug);
  const hasPrice = product.priceToman > 0;
  const pct = product.change30dPct !== 0 ? product.change30dPct : product.change7dPct;
  const direction: 'up' | 'down' | 'flat' = pct > 0.1 ? 'up' : pct < -0.1 ? 'down' : 'flat';

  const handleQuoteAction = () => {
    addToQuote(product, product.moq || 1);
    if (!hasPrice) {
      navigate(`/quote?prefill=${encodeURIComponent(product.sku)}`);
      return;
    }
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const handleCompare = () => {
    const res = toggleCompare(product.slug);
    if (res.limitReached) {
      setCompareNotice('حداکثر ۴ کالا هم‌زمان قابل مقایسه است.');
      setTimeout(() => setCompareNotice(null), 2200);
    }
  };

  return (
    <article className="ics-card ics-card-interactive flex flex-col overflow-hidden">
      <Link
        to={`/product/${product.slug}`}
        className="block relative aspect-[4/3] w-full bg-[#EEF1F5] overflow-hidden border-b border-[#E3E8ED]"
      >
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.nameFa}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-200 hover:scale-[1.02]"
          />
        ) : (
          <PlaceholderFrame kind="product" className="w-full h-full border-0" />
        )}

        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
            product.stockQty > 0
              ? 'bg-[#E8F7F1] text-[#1E9E6A] border border-[#BFE8D7]'
              : 'bg-white/95 text-[#5A6875] border border-[#E3E8ED]'
          }`}
        >
          {product.stockQty > 0 ? 'موجود در انبار' : 'استعلام موجودی'}
        </span>
      </Link>

      <div className="p-4 flex flex-col flex-1 gap-2.5">
        <div className="text-[12px] text-[#5A6875] truncate">
          <span>{product.brandNameFa}</span>
          <span className="mx-1.5">·</span>
          <span>{product.categoryNameFa}</span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[15px] font-bold text-[#0F1D2B] hover:text-[#0B2239] line-clamp-2 min-h-[44px]"
        >
          {product.nameFa}
        </Link>

        <div className="font-mono-ltr text-[12px] text-[#8B97A3] truncate">{product.sku}</div>

        {/* Price + comparison block */}
        <div className="mt-auto pt-2.5 border-t border-[#E3E8ED]">
          {hasPrice ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-[18px] font-extrabold text-[#0F1D2B] tabular-nums-fa">
                    {formatPriceFa(product.priceToman)}
                  </span>
                  <span className="text-[12px] text-[#5A6875]">تومان</span>
                </div>
                <Sparkline points={product.sparkline30d} direction={direction} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 mt-1.5 min-h-[22px]">
                {direction !== 'flat' ? (
                  <span
                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-medium tabular-nums-fa ${
                      direction === 'down'
                        ? 'bg-[#E8F7F1] text-[#1E9E6A]'
                        : 'bg-[#FDECEC] text-[#D93A3A]'
                    }`}
                  >
                    {direction === 'down' ? (
                      <ArrowDown className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ArrowUp className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{formatPercentFa(pct)}</span>
                    {product.lastChangeDate && (
                      <span className="mr-1 opacity-85">
                        از {formatShortDateFa(product.lastChangeDate)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-[11px] text-[#8B97A3]">
                    {product.priceUpdatedAt
                      ? `به‌روزرسانی ${formatShortDateFa(product.priceUpdatedAt)}`
                      : 'ثبت قیمت'}
                  </span>
                )}
              </div>

              {showMarketRef && product.marketRefToman > 0 && (
                <div className="text-[11px] text-[#5A6875] mt-1 truncate tabular-nums-fa">
                  مرجع بازار: {formatPriceFa(product.marketRefToman)} تومان
                </div>
              )}
            </>
          ) : (
            <div className="py-1">
              <div className="text-[14px] font-bold text-[#0B2239]">نیازمند استعلام قیمت روز</div>
              <div className="text-[11px] text-[#5A6875] mt-0.5">
                ثبت فوری پیش‌فاکتور بر اساس مشخصات
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-12 gap-2 mt-3">
            <button
              type="button"
              onClick={handleQuoteAction}
              className="col-span-8 min-h-[44px] px-3 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>اضافه شد</span>
                </>
              ) : hasPrice ? (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>افزودن به استعلام</span>
                </>
              ) : (
                <span>استعلام قیمت</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleCompare}
              aria-pressed={inCompare}
              className={`col-span-4 min-h-[44px] px-2 rounded-[12px] border text-[12px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                inCompare
                  ? 'bg-[#0B2239] text-white border-[#0B2239]'
                  : 'bg-white text-[#5A6875] border-[#E3E8ED] hover:border-[#0B2239] hover:text-[#0B2239]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{inCompare ? 'انتخاب' : 'مقایسه'}</span>
            </button>
          </div>

          {compareNotice && (
            <div className="mt-2 text-[11px] text-[#C9820B] font-medium">{compareNotice}</div>
          )}
        </div>
      </div>
    </article>
  );
}
