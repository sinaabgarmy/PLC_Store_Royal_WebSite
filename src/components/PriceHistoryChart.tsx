import React, { useMemo, useState } from 'react';
import { formatFullDateTimeFa, formatPriceFa, formatShortDateFa } from '../lib/format.ts';
import type { PriceRecordPoint } from '../types/ics.ts';

interface PriceHistoryChartProps {
  history: PriceRecordPoint[];
  currentPrice: number;
  marketRefPrice: number;
  marketRefSource: string;
}

type RangeKey = '1M' | '3M' | '1Y' | 'ALL';

const RANGE_LABELS: Array<{ key: RangeKey; label: string; days: number | null }> = [
  { key: '1M', label: '۱ ماه', days: 30 },
  { key: '3M', label: '۳ ماه', days: 90 },
  { key: '1Y', label: '۱ سال', days: 365 },
  { key: 'ALL', label: 'همه', days: null },
];

export function PriceHistoryChart({
  history,
  currentPrice,
  marketRefPrice,
  marketRefSource,
}: PriceHistoryChartProps) {
  const [range, setRange] = useState<RangeKey>('3M');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showTableFallback, setShowTableFallback] = useState(false);

  const filtered = useMemo(() => {
    const priced = history.filter((h) => h.priceToman > 0);
    const meta = RANGE_LABELS.find((r) => r.key === range);
    if (!meta || !meta.days) return priced;
    const cutoff = Date.now() - meta.days * 86400000;
    const sub = priced.filter((h) => new Date(h.recordedAt).getTime() >= cutoff);
    return sub.length >= 2 ? sub : priced;
  }, [history, range]);

  const width = 820;
  const height = 260;
  const padLeft = 24;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allYValues = useMemo(() => {
    const vals = filtered.map((d) => d.priceToman);
    if (marketRefPrice > 0) vals.push(marketRefPrice);
    if (currentPrice > 0) vals.push(currentPrice);
    return vals;
  }, [filtered, marketRefPrice, currentPrice]);

  if (filtered.length === 0) {
    return (
      <div className="ics-card p-6 text-center text-[#5A6875]">
        سابقه قیمتی ثبت‌شده‌ای برای این کالا وجود ندارد. قیمت این تجهیز بر اساس استعلام روز اعلام می‌شود.
      </div>
    );
  }

  const rawMin = Math.min(...allYValues);
  const rawMax = Math.max(...allYValues);
  const paddingY = (rawMax - rawMin || rawMax * 0.1 || 100000) * 0.15;
  const minVal = Math.max(0, rawMin - paddingY);
  const maxVal = rawMax + paddingY;
  const span = maxVal - minVal || 1;

  const mapX = (idx: number) =>
    filtered.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (filtered.length - 1)) * plotW;
  const mapY = (val: number) => padTop + plotH - ((val - minVal) / span) * plotH;

  const pointsAttr = filtered
    .map((pt, idx) => `${mapX(idx).toFixed(1)},${mapY(pt.priceToman).toFixed(1)}`)
    .join(' ');

  const activeIdx =
    selectedIndex !== null && selectedIndex < filtered.length
      ? selectedIndex
      : filtered.length - 1;
  const activePoint = filtered[activeIdx];

  return (
    <div className="ics-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-[18px] font-extrabold text-[#0F1D2B]">
            نمودار سابقه قیمت در طول زمان
          </h2>
          <p className="text-[13px] text-[#5A6875] mt-0.5">
            مقایسه قیمت ثبت‌شده فروشگاه با خط میانگین مرجع بازار (کلیک یا لمس روی نقاط برای جزئیات)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[12px] bg-[#EEF1F5] p-1 border border-[#E3E8ED]">
            {RANGE_LABELS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setRange(item.key);
                  setSelectedIndex(null);
                }}
                className={`min-h-[36px] px-3 rounded-[9px] text-[13px] font-medium transition-colors cursor-pointer ${
                  range === item.key
                    ? 'bg-[#0B2239] text-white'
                    : 'text-[#5A6875] hover:text-[#0F1D2B]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowTableFallback((v) => !v)}
            className="min-h-[44px] px-3 rounded-[12px] border border-[#E3E8ED] bg-white text-[13px] font-medium text-[#0B2239] hover:bg-[#EEF1F5] transition-colors cursor-pointer"
          >
            {showTableFallback ? 'نمایش نمودار' : 'نمایش جدول عددی'}
          </button>
        </div>
      </div>

      {/* Selected point readout */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-[#EEF1F5] border border-[#E3E8ED] px-4 py-3 mb-4 text-[13px]">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="text-[#5A6875]">تاریخ: </span>
              <strong className="text-[#0F1D2B]">
                {formatFullDateTimeFa(activePoint.recordedAt)}
              </strong>
            </div>
            <div>
              <span className="text-[#5A6875]">قیمت ثبت‌شده: </span>
              <strong className="text-[#0B2239] tabular-nums-fa text-[15px]">
                {formatPriceFa(activePoint.priceToman)} تومان
              </strong>
            </div>
            {activePoint.marketRefToman > 0 && (
              <div>
                <span className="text-[#5A6875]">قیمت مرجع بازار: </span>
                <strong className="text-[#5A6875] tabular-nums-fa">
                  {formatPriceFa(activePoint.marketRefToman)} تومان
                </strong>
              </div>
            )}
          </div>
          {activePoint.note && <span className="text-[12px] text-[#5A6875]">{activePoint.note}</span>}
        </div>
      )}

      {!showTableFallback ? (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[460px] h-auto select-none"
            role="img"
            aria-label="نمودار تاریخچه قیمت محصول"
          >
            {/* Horizontal guide lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
              const y = padTop + plotH * t;
              return (
                <line
                  key={idx}
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E3E8ED"
                  strokeWidth="1"
                />
              );
            })}

            {/* Market Reference Line */}
            {marketRefPrice > 0 && (
              <line
                x1={padLeft}
                y1={mapY(marketRefPrice)}
                x2={width - padRight}
                y2={mapY(marketRefPrice)}
                stroke="#8B97A3"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            )}

            {/* Current Price Line */}
            {currentPrice > 0 && (
              <line
                x1={padLeft}
                y1={mapY(currentPrice)}
                x2={width - padRight}
                y2={mapY(currentPrice)}
                stroke="#1E9E6A"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            )}

            {/* Main Price Series */}
            <polyline
              fill="none"
              stroke="#0B2239"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pointsAttr}
            />

            {/* Interactive keyboard-focusable points */}
            {filtered.map((pt, idx) => {
              const cx = mapX(idx);
              const cy = mapY(pt.priceToman);
              const isSelected = idx === activeIdx;
              return (
                <g key={pt.id || idx}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? '#E8730C' : '#FFFFFF'}
                    stroke={isSelected ? '#FFFFFF' : '#0B2239'}
                    strokeWidth="2"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={16}
                    fill="transparent"
                    className="cursor-pointer"
                    tabIndex={0}
                    role="button"
                    aria-label={`${formatShortDateFa(pt.recordedAt)}: ${formatPriceFa(pt.priceToman)} تومان`}
                    onClick={() => setSelectedIndex(idx)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedIndex(idx);
                      }
                    }}
                  />
                </g>
              );
            })}

            {/* Date ticks */}
            {filtered.length >= 2 && (
              <>
                <text
                  x={padLeft}
                  y={height - 10}
                  textAnchor="start"
                  fontSize="11"
                  fill="#5A6875"
                >
                  {formatShortDateFa(filtered[0].recordedAt)}
                </text>
                <text
                  x={padLeft + plotW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#5A6875"
                >
                  {formatShortDateFa(filtered[Math.floor(filtered.length / 2)].recordedAt)}
                </text>
                <text
                  x={width - padRight}
                  y={height - 10}
                  textAnchor="end"
                  fontSize="11"
                  fill="#5A6875"
                >
                  {formatShortDateFa(filtered[filtered.length - 1].recordedAt)}
                </text>
              </>
            )}
          </svg>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-5 mt-3 pt-3 border-t border-[#E3E8ED] text-[12px] text-[#5A6875]">
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-0.5 bg-[#0B2239] inline-block" />
              روند قیمت ثبت‌شده
            </span>
            {currentPrice > 0 && (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 border-t border-dashed border-[#1E9E6A] inline-block" />
                قیمت فعلی ({formatPriceFa(currentPrice)} تومان)
              </span>
            )}
            {marketRefPrice > 0 && (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-[#8B97A3] inline-block" />
                قیمت مرجع بازار ({formatPriceFa(marketRefPrice)} تومان — منبع: {marketRefSource || 'بازار تهران'})
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-[#E3E8ED] text-[#5A6875]">
                <th className="py-2.5 px-3 text-right font-medium">تاریخ ثبت</th>
                <th className="py-2.5 px-3 text-right font-medium">قیمت فروش (تومان)</th>
                <th className="py-2.5 px-3 text-right font-medium">مرجع بازار (تومان)</th>
                <th className="py-2.5 px-3 text-right font-medium">توضیح</th>
              </tr>
            </thead>
            <tbody>
              {[...filtered].reverse().map((row, idx) => (
                <tr key={row.id || idx} className="border-b border-[#E3E8ED] odd:bg-[#F6F7F9]">
                  <td className="py-2.5 px-3">{formatFullDateTimeFa(row.recordedAt)}</td>
                  <td className="py-2.5 px-3 font-bold tabular-nums-fa">
                    {formatPriceFa(row.priceToman)} تومان
                  </td>
                  <td className="py-2.5 px-3 text-[#5A6875] tabular-nums-fa">
                    {row.marketRefToman > 0 ? `${formatPriceFa(row.marketRefToman)} تومان` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-[#5A6875]">{row.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
