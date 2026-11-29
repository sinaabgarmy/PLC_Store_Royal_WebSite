import { ClipboardList, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { formatNumberFa } from '../lib/formatters.ts';

export type ActiveTab = 'home' | 'store' | 'panel_hub' | 'technician' | 'owner';

interface NavbarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'home', label: 'خانه' },
  { id: 'store', label: 'فروشگاه قطعات' },
  { id: 'panel_hub', label: 'طراحی تابلو و مشاوره' },
  { id: 'technician', label: 'ثبت بازدید کارشناس' },
  { id: 'owner', label: 'پنل مدیریت' },
];

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <span className="w-10 h-10 rounded-lg overflow-hidden bg-[#040B16] border border-sky-500/30 flex items-center justify-center shrink-0">
        <img
          src="/assets/aistudio/image_cc3100e8.png"
          alt="ICS Intelligent Control Systems"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-110"
        />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-white">ICS کنترل هوشمند</span>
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
    <header className="sticky top-0 z-40 bg-[#060E1C]/95 backdrop-blur border-b border-slate-800 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Company Logo Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded-md cursor-pointer"
        >
          <BrandMark />
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="منوی اصلی">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-sky-400 border-sky-400'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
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
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#060E1C] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#0284C7]" />
            <span>لیست استعلام</span>
            {cartCount > 0 && (
              <span className="tabular-nums bg-[#0284C7] text-white text-xs px-1.5 py-0.5 rounded-md">
                {formatNumberFa(cartCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer"
            aria-label="باز کردن منو"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#060E1C] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === item.id
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'text-slate-200 hover:bg-slate-800'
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
