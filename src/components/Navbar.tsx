import { ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { formatNumberFa } from '../lib/formatters.ts';

export type ActiveTab = 'home' | 'store' | 'configurator' | 'consultant' | 'technician' | 'projects';

interface NavbarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'home', label: 'خانه' },
  { id: 'store', label: 'فروشگاه قطعات' },
  { id: 'configurator', label: 'طراحی تابلو و BOM' },
  { id: 'consultant', label: 'مشاور هوشمند' },
  { id: 'technician', label: 'پنل کارشناس فنی' },
  { id: 'projects', label: 'پروژه‌ها و EPLAN' },
];

export function BrandMark() {
  // جایگزینی لوگوی شرکت: در آینده می‌توانید فایل تصویر لوگوی خود را در این بخش قرار دهید
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="24" height="24" rx="5" fill="#0F172A" />
        <rect x="7" y="7" width="6" height="14" rx="1.5" fill="#0284C7" />
        <rect x="15" y="7" width="6" height="6" rx="1.5" fill="#FFFFFF" />
        <rect x="15" y="15" width="6" height="6" rx="1.5" fill="#94A3B8" />
      </svg>
      <span className="text-lg font-bold tracking-tight text-slate-900">تابلو صنعت</span>
    </span>
  );
}

export function Navbar({ activeTab, onNavigate, cartCount, onOpenCart }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: ActiveTab) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark (replaceable company logo) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0284C7] rounded-md cursor-pointer"
        >
          <BrandMark />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="منوی اصلی">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0284C7] border-[#0284C7]'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>لیست قطعات</span>
            {cartCount > 0 && (
              <span className="tabular-nums bg-[#0284C7] text-white text-xs px-1.5 py-0.5 rounded-md">
                {formatNumberFa(cartCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            aria-label="باز کردن منو"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === item.id
                  ? 'bg-sky-50 text-[#0284C7]'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
