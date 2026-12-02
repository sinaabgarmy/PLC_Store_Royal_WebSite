import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Clock } from 'lucide-react';
import { formatFullDateTimeFa, formatNumberFa, formatPercentFa } from '../lib/format.ts';

export interface MarketStripData {
  lastUpdatedAt: string;
  activeSkusCount: number;
  biggestRiser: { slug: string; nameFa: string; sku: string; pct: number } | null;
  biggestFaller: { slug: string; nameFa: string; sku: string; pct: number } | null;
}

export function MarketStrip({ data }: { data: MarketStripData | null }) {
  if (!data) {
    return (
      <div className="bg-[#EEF1F5] border-b border-[#E3E8ED]">
        <div className="max-w-[1280px] mx-auto px-4 py-2 flex items-center gap-3">
          <div className="h-5 w-48 rounded-full ics-skeleton" />
          <div className="h-5 w-36 rounded-full ics-skeleton hidden sm:block" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#EEF1F5] border-b border-[#E3E8ED]">
      <div className="max-w-[1280px] mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
        <div className="flex items-center gap-1.5 text-[#5A6875] font-medium">
          <Clock className="w-3.5 h-3.5 text-[#0B2239]" aria-hidden="true" />
          <span>
            آخرین به‌روزرسانی قیمت‌ها: <strong className="text-[#0F1D2B]">{formatFullDateTimeFa(data.lastUpdatedAt)}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data.biggestFaller && data.biggestFaller.pct < 0 && (
            <Link
              to={`/product/${data.biggestFaller.slug}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E3E8ED] text-[#0F1D2B] hover:border-[#1E9E6A] transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5 text-[#1E9E6A]" aria-hidden="true" />
              <span className="truncate max-w-[150px] sm:max-w-[200px]">
                بیشترین کاهش: {data.biggestFaller.nameFa}
              </span>
              <span className="font-bold text-[#1E9E6A] tabular-nums-fa">
                {formatPercentFa(data.biggestFaller.pct)}
              </span>
            </Link>
          )}

          {data.biggestRiser && data.biggestRiser.pct > 0 && (
            <Link
              to={`/product/${data.biggestRiser.slug}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E3E8ED] text-[#0F1D2B] hover:border-[#D93A3A] transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#D93A3A]" aria-hidden="true" />
              <span className="truncate max-w-[150px] sm:max-w-[200px]">
                بیشترین افزایش: {data.biggestRiser.nameFa}
              </span>
              <span className="font-bold text-[#D93A3A] tabular-nums-fa">
                {formatPercentFa(data.biggestRiser.pct)}
              </span>
            </Link>
          )}

          <Link
            to="/price-list"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E3E8ED] text-[#0B2239] font-medium hover:bg-[#0B2239] hover:text-white transition-colors tabular-nums-fa"
          >
            <span>{formatNumberFa(data.activeSkusCount)} قلم کالای فعال</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
