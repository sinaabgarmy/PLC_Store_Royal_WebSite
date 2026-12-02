import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Factory, Layers, Package, Search, X } from 'lucide-react';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import { formatPriceFa } from '../lib/format.ts';
import type { CategorySummary, ProductItem } from '../types/ics.ts';

interface SearchBarProps {
  variant?: 'hero' | 'compact';
  categories?: CategorySummary[];
  initialQuery?: string;
  onNavigate?: () => void;
}

interface SearchResults {
  products: ProductItem[];
  categories: Array<{ slug: string; nameFa: string }>;
  industries: Array<{ slug: string; nameFa: string; shortFa: string }>;
  fallbackAlternatives: ProductItem[];
}

export function SearchBar({
  variant = 'compact',
  categories = [],
  initialQuery = '',
  onNavigate,
}: SearchBarProps) {
  const navigate = useNavigate();
  const { recentSearches, recordSearch } = useQuoteCompare();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCat, setSelectedCat] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const qTrim = query.trim();
    if (!qTrim && !open) return;

    const timer = setTimeout(async () => {
      if (!qTrim) {
        setResults(null);
        return;
      }
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: qTrim });
        if (selectedCat) params.set('category', selectedCat);
        const res = await fetch(`/api/search?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as SearchResults;
          setResults(data);
          setActiveIdx(-1);
        }
      } catch {
        // ignore network hiccup during typing
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, selectedCat, open]);

  const flatSuggestions: Array<{ url: string; label: string }> = results
    ? [
        ...results.products.map((p) => ({ url: `/product/${p.slug}`, label: p.nameFa })),
        ...results.categories.map((c) => ({ url: `/shop/${c.slug}`, label: c.nameFa })),
        ...results.industries.map((i) => ({ url: `/panels/${i.slug}`, label: i.nameFa })),
      ]
    : [];

  const submitSearch = (targetUrl?: string) => {
    const qTrim = query.trim();
    if (targetUrl) {
      if (qTrim) recordSearch(qTrim);
      setOpen(false);
      onNavigate?.();
      navigate(targetUrl);
      return;
    }
    if (qTrim) recordSearch(qTrim);
    const params = new URLSearchParams();
    if (qTrim) params.set('q', qTrim);
    const base = selectedCat ? `/shop/${selectedCat}` : '/shop';
    const full = params.toString() ? `${base}?${params.toString()}` : base;
    setOpen(false);
    onNavigate?.();
    navigate(full);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatSuggestions.length > 0) {
        setActiveIdx((prev) => (prev + 1) % flatSuggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatSuggestions.length > 0) {
        setActiveIdx((prev) => (prev <= 0 ? flatSuggestions.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0 && flatSuggestions[activeIdx]) {
        submitSearch(flatSuggestions[activeIdx].url);
      } else {
        submitSearch();
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const isHero = variant === 'hero';
  const hasQuery = query.trim().length > 0;
  const totalFound =
    (results?.products.length || 0) +
    (results?.categories.length || 0) +
    (results?.industries.length || 0);

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch();
        }}
        className={`flex items-stretch bg-white border border-[#E3E8ED] transition-shadow ${
          isHero
            ? 'h-[56px] rounded-[16px] shadow-[0_8px_24px_rgba(15,29,43,0.08)] p-1.5'
            : 'h-[44px] rounded-[12px] p-1'
        } focus-within:border-[#0B2239]`}
      >
        {isHero && categories.length > 0 && (
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            aria-label="فیلتر دسته‌بندی جستجو"
            className="hidden sm:block bg-[#EEF1F5] text-[#0F1D2B] text-[13px] font-medium rounded-[10px] px-3 border-0 focus:outline-none ml-1.5 max-w-[175px] truncate cursor-pointer"
          >
            <option value="">همه دسته‌ها</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.nameFa}
              </option>
            ))}
          </select>
        )}

        <div className="relative flex-1 flex items-center min-w-0">
          <Search
            className="w-4 h-4 text-[#8B97A3] mr-2.5 shrink-0 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isHero
                ? 'جستجوی کد فنی، نام قطعه، برند یا نوع تابلو (مثلاً ۶ES7 یا سرسیم ۱.۵)...'
                : 'جستجوی کد فنی، قطعه یا صنعت...'
            }
            className={`w-full bg-transparent px-2.5 text-[#0F1D2B] placeholder:text-[#8B97A3] focus:outline-none min-w-0 ${
              isHero ? 'text-[15px]' : 'text-[13px]'
            }`}
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults(null);
              }}
              aria-label="پاک کردن متن جستجو"
              className="p-1.5 text-[#8B97A3] hover:text-[#0F1D2B] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className={`shrink-0 font-bold text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            isHero
              ? 'px-5 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-[14px]'
              : 'px-3.5 rounded-[9px] bg-[#0B2239] hover:bg-[#133252] text-[12px]'
          }`}
        >
          <span>جستجو</span>
        </button>
      </form>

      {/* Dropdown results */}
      {open && (hasQuery || recentSearches.length > 0) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#E3E8ED] rounded-[16px] shadow-[0_8px_24px_rgba(15,29,43,0.08)] z-50 max-h-[75vh] overflow-y-auto p-3"
        >
          {!hasQuery && recentSearches.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#5A6875] px-2 pb-2">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>جستجوهای اخیر شما</span>
              </div>
              <div className="flex flex-wrap gap-2 px-2 pb-1">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 rounded-full bg-[#EEF1F5] hover:bg-[#E3E8ED] text-[12px] text-[#0F1D2B] cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasQuery && loading && (
            <div className="p-4 text-[13px] text-[#5A6875] text-center">در حال جستجو...</div>
          )}

          {hasQuery && !loading && results && totalFound > 0 && (
            <div className="space-y-3">
              {results.products.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-bold text-[#5A6875]">
                    <Package className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>قطعات</span>
                  </div>
                  <div className="divide-y divide-[#E3E8ED]">
                    {results.products.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => submitSearch(`/product/${p.slug}`)}
                        className="w-full text-right px-2.5 py-2.5 hover:bg-[#F6F7F9] rounded-[10px] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#0F1D2B] truncate">
                            {p.nameFa}
                          </div>
                          <div className="text-[11px] text-[#5A6875] flex items-center gap-2 mt-0.5">
                            <span>{p.brandNameFa}</span>
                            <span>·</span>
                            <span className="font-mono-ltr text-[#8B97A3]">{p.sku}</span>
                          </div>
                        </div>
                        <div className="shrink-0 text-[13px] font-bold text-[#0B2239] tabular-nums-fa">
                          {p.priceToman > 0 ? `${formatPriceFa(p.priceToman)} تومان` : 'استعلام قیمت'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.categories.length > 0 && (
                <div className="pt-2 border-t border-[#E3E8ED]">
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-bold text-[#5A6875]">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>دسته‌ها</span>
                  </div>
                  <div className="flex flex-wrap gap-2 px-2 py-1">
                    {results.categories.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => submitSearch(`/shop/${c.slug}`)}
                        className="px-3 py-1.5 rounded-full bg-[#EEF1F5] hover:bg-[#E3E8ED] text-[12px] font-medium text-[#0B2239] cursor-pointer"
                      >
                        {c.nameFa}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.industries.length > 0 && (
                <div className="pt-2 border-t border-[#E3E8ED]">
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-bold text-[#5A6875]">
                    <Factory className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>صفحات صنعت</span>
                  </div>
                  <div className="space-y-1 px-1">
                    {results.industries.map((ind) => (
                      <button
                        key={ind.slug}
                        type="button"
                        onClick={() => submitSearch(`/panels/${ind.slug}`)}
                        className="w-full text-right px-2.5 py-2 hover:bg-[#F6F7F9] rounded-[10px] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="text-[13px] font-medium text-[#0F1D2B]">
                          تابلو برق صنعت {ind.nameFa}
                        </span>
                        <ArrowLeft className="w-3.5 h-3.5 text-[#8B97A3]" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {hasQuery && !loading && results && totalFound === 0 && (
            <div className="p-3 space-y-3">
              <div className="text-[13px] font-bold text-[#0F1D2B]">
                نتیجه‌ای برای «{query}» پیدا نشد، اما این قطعات جایگزین پرکاربرد هستند:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.fallbackAlternatives.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => submitSearch(`/product/${alt.slug}`)}
                    className="text-right p-2.5 rounded-[12px] border border-[#E3E8ED] hover:bg-[#F6F7F9] cursor-pointer"
                  >
                    <div className="text-[12px] font-bold text-[#0F1D2B] truncate">{alt.nameFa}</div>
                    <div className="text-[11px] font-mono-ltr text-[#8B97A3] mt-0.5">{alt.sku}</div>
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-[#E3E8ED] flex items-center justify-between gap-3">
                <span className="text-[12px] text-[#5A6875]">
                  قطعه خاص یا کمیاب می‌خواهید؟
                </span>
                <Link
                  to="/consult"
                  onClick={() => setOpen(false)}
                  className="text-[12px] font-bold text-[#E8730C] hover:underline"
                >
                  ثبت درخواست تامین و مشاوره
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
