import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ProductItem, QuoteItem } from '../types/ics.ts';

interface QuoteCompareContextValue {
  quoteItems: QuoteItem[];
  compareSlugs: string[];
  recentSearches: string[];
  addToQuote: (product: ProductItem, qty?: number) => void;
  updateQuoteQty: (productId: number, qty: number) => void;
  removeFromQuote: (productId: number) => void;
  clearQuote: () => void;
  toggleCompare: (slug: string) => { added: boolean; limitReached: boolean };
  removeCompare: (slug: string) => void;
  clearCompare: () => void;
  recordSearch: (term: string) => void;
}

const QuoteCompareContext = createContext<QuoteCompareContextValue | null>(null);

const QUOTE_STORAGE_KEY = 'ics_rfq_items_v2';
const COMPARE_STORAGE_KEY = 'ics_compare_slugs_v2';
const RECENT_SEARCH_KEY = 'ics_recent_searches_v2';

export function QuoteCompareProvider({ children }: { children: React.ReactNode }) {
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as QuoteItem[]) : [];
    } catch {
      return [];
    }
  });

  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(quoteItems));
    } catch {
      // ignore storage quota errors
    }
  }, [quoteItems]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareSlugs));
    } catch {
      // ignore
    }
  }, [compareSlugs]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore
    }
  }, [recentSearches]);

  const addToQuote = (product: ProductItem, qty = product.moq || 1) => {
    setQuoteItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty, priceToman: product.priceToman };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          nameFa: product.nameFa,
          brandNameFa: product.brandNameFa,
          unit: product.unit,
          priceToman: product.priceToman,
          imageUrl: product.images[0] || '',
          qty,
        },
      ];
    });
  };

  const updateQuoteQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      setQuoteItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setQuoteItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, qty } : i))
    );
  };

  const removeFromQuote = (productId: number) => {
    setQuoteItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearQuote = () => setQuoteItems([]);

  const toggleCompare = (slug: string) => {
    if (compareSlugs.includes(slug)) {
      setCompareSlugs((prev) => prev.filter((s) => s !== slug));
      return { added: false, limitReached: false };
    }
    if (compareSlugs.length >= 4) {
      return { added: false, limitReached: true };
    }
    setCompareSlugs((prev) => [...prev, slug]);
    return { added: true, limitReached: false };
  };

  const removeCompare = (slug: string) => {
    setCompareSlugs((prev) => prev.filter((s) => s !== slug));
  };

  const clearCompare = () => setCompareSlugs([]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean || clean.length < 2) return;
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t !== clean)].slice(0, 6));
  };

  return (
    <QuoteCompareContext.Provider
      value={{
        quoteItems,
        compareSlugs,
        recentSearches,
        addToQuote,
        updateQuoteQty,
        removeFromQuote,
        clearQuote,
        toggleCompare,
        removeCompare,
        clearCompare,
        recordSearch,
      }}
    >
      {children}
    </QuoteCompareContext.Provider>
  );
}

export function useQuoteCompare() {
  const ctx = useContext(QuoteCompareContext);
  if (!ctx) throw new Error('useQuoteCompare must be used inside QuoteCompareProvider');
  return ctx;
}
