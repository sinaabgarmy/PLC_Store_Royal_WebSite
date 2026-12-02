import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, GitCompare, Menu, Phone, Search, X } from 'lucide-react';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import { formatFullDateTimeFa, formatNumberFa } from '../lib/format.ts';
import { IcsLogo } from './IcsLogo.tsx';
import { SearchBar } from './SearchBar.tsx';

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { quoteItems, compareSlugs, clearCompare } = useQuoteCompare();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const isHome = pathname === '/';
  const totalQuoteCount = quoteItems.reduce((sum, i) => sum + i.qty, 0);

  const navLinks = [
    { to: '/panels', label: 'تابلو برق' },
    { to: '/shop', label: 'فروشگاه قطعات' },
    { to: '/price-list', label: 'لیست قیمت' },
    { to: '/consult', label: 'مشاوره' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F1D2B]">
      {/* Sticky 56-64px Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E3E8ED] h-[64px]">
        <div className="max-w-[1280px] mx-auto px-4 h-full flex items-center justify-between gap-3">
          {/* Right: Logo + 4 Nav Items */}
          <div className="flex items-center gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] border border-[#E3E8ED] text-[#0B2239] cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <Link to="/" className="shrink-0" aria-label="صفحه اصلی سیستم‌های کنترل هوشمند">
              <IcsLogo variant="horizontal" size={34} />
            </Link>

            <nav aria-label="منوی اصلی" className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-[10px] text-[14px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EEF1F5] text-[#0B2239] font-bold'
                        : 'text-[#5A6875] hover:text-[#0B2239] hover:bg-[#F6F7F9]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Center: Compact Search on non-home desktop */}
          {!isHome && (
            <div className="hidden md:block flex-1 max-w-[380px]">
              <SearchBar variant="compact" />
            </div>
          )}

          {/* Left: Mobile search icon + Quick Call + RFQ badge */}
          <div className="flex items-center gap-2 shrink-0">
            {!isHome && (
              <button
                type="button"
                onClick={() => setMobileSearchOpen(true)}
                aria-label="جستجو در قطعات و تابلوها"
                className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] border border-[#E3E8ED] text-[#0B2239] cursor-pointer"
              >
                <Search className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <Link
              to="/quote"
              aria-label="لیست استعلام قیمت"
              className="relative min-w-[44px] min-h-[44px] px-3 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[#0B2239] flex items-center justify-center gap-1.5 text-[13px] font-medium transition-colors"
            >
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">استعلام</span>
              {totalQuoteCount > 0 && (
                <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#0B2239] text-white text-[11px] font-bold flex items-center justify-center tabular-nums-fa">
                  {formatNumberFa(totalQuoteCount)}
                </span>
              )}
            </Link>

            <a
              href="tel:+982188776655"
              className="min-h-[44px] px-3.5 rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[13px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>تماس سریع</span>
            </a>
          </div>
        </div>
      </header>

      {/* Mobile Search Overlay */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/40 flex flex-col">
          <div className="bg-white p-4 border-b border-[#E3E8ED] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#0F1D2B]">جستجوی سریع کالا و تابلو</span>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                aria-label="بستن جستجو"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] border border-[#E3E8ED] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <SearchBar variant="compact" onNavigate={() => setMobileSearchOpen(false)} />
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/40 flex">
          <div className="w-[300px] max-w-[85vw] bg-white h-full p-5 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E3E8ED]">
                <IcsLogo variant="horizontal" size={30} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="بستن منو"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] border border-[#E3E8ED] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="mt-4 flex flex-col gap-1.5">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 rounded-[12px] flex items-center text-[15px] font-bold text-[#0F1D2B] hover:bg-[#EEF1F5]"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/quote"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-[12px] flex items-center justify-between text-[15px] font-medium text-[#5A6875] hover:bg-[#EEF1F5]"
                >
                  <span>لیست استعلام قیمت</span>
                  {totalQuoteCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0B2239] text-white text-[12px] tabular-nums-fa">
                      {formatNumberFa(totalQuoteCount)}
                    </span>
                  )}
                </Link>
                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-[12px] flex items-center text-[14px] text-[#5A6875] hover:bg-[#EEF1F5]"
                >
                  درباره کارگاه و گارانتی
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-[12px] flex items-center text-[14px] text-[#5A6875] hover:bg-[#EEF1F5]"
                >
                  تماس و نشانی کارگاه
                </Link>
              </nav>
            </div>

            <div className="pt-4 border-t border-[#E3E8ED] space-y-2 text-[13px]">
              <a
                href="tel:+982188776655"
                className="min-h-[44px] w-full rounded-[12px] bg-[#0B2239] text-white font-bold flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>۰۲۱-۸۸۷۷۶۶۵۵</span>
              </a>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Compare Tray Bar */}
      {compareSlugs.length > 0 && pathname !== '/compare' && (
        <div className="sticky bottom-3 z-30 max-w-[1280px] w-full mx-auto px-4 pointer-events-none">
          <div className="pointer-events-auto bg-[#0B2239] text-white rounded-[16px] px-4 py-3 shadow-[0_8px_24px_rgba(15,29,43,0.18)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px]">
              <GitCompare className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>
                <strong className="tabular-nums-fa">{formatNumberFa(compareSlugs.length)}</strong> کالا در صف مقایسه انتخاب شده است
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="min-h-[38px] px-3 rounded-[10px] border border-white/20 text-[12px] text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                پاک کردن
              </button>
              <Link
                to="/compare"
                className="min-h-[38px] px-4 rounded-[10px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[13px] font-bold flex items-center"
              >
                مقایسه جدول مشخصات
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 4-Column Trust Footer (No /admin link ever!) */}
      <footer className="bg-[#0B2239] text-white mt-16 border-t border-[#163452]">
        <div className="max-w-[1280px] mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <IcsLogo variant="horizontal" size={34} showTagline darkSurface />
            <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
              تولیدکننده تابلوهای توزیع و فرمان صنعتی و تامین‌کننده قطعات اتوماسیون با شفافیت قیمت و ۴۸ ساعت تست کارگاهی پیش از تحویل.
            </p>
            <div className="text-[12px] text-[#8B97A3]">
              آخرین به‌روزرسانی فهرست قیمت: {formatFullDateTimeFa(new Date().toISOString())}
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-bold text-white mb-3">صنایع تخصصی</h3>
            <ul className="space-y-2 text-[13px] text-[#CBD5E1]">
              <li><Link to="/panels/cold-storage" className="hover:text-white">سردخانه و زنجیره سرد</Link></li>
              <li><Link to="/panels/solar-renewable" className="hover:text-white">نیروگاه خورشیدی</Link></li>
              <li><Link to="/panels/petrochemical-refining" className="hover:text-white">پتروشیمی و پالایش</Link></li>
              <li><Link to="/panels/food-dairy" className="hover:text-white">صنایع غذایی و لبنی</Link></li>
              <li><Link to="/panels/water-wastewater-pumps" className="hover:text-white">آب، فاضلاب و پمپخانه</Link></li>
              <li><Link to="/panels" className="text-[#38BDF8] hover:underline font-medium">مشاهده همه ۱۷ صنعت</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[14px] font-bold text-white mb-3">دسته‌بندی و خدمات</h3>
            <ul className="space-y-2 text-[13px] text-[#CBD5E1]">
              <li><Link to="/shop/plc" className="hover:text-white">کنترلرهای صنعتی و ماژول</Link></li>
              <li><Link to="/shop/vfd-drives" className="hover:text-white">اینورتر و سافت‌استارتر</Link></li>
              <li><Link to="/shop/ferrules-lugs" className="hover:text-white">سرسیم، کابلشو و ترمینال</Link></li>
              <li><Link to="/shop/motor-jacks" className="hover:text-white">جک، پایه و راست‌کننده موتور</Link></li>
              <li><Link to="/brands" className="hover:text-white">برندهای تجهیزات</Link></li>
              <li><Link to="/price-list" className="hover:text-white">لیست قیمت لحظه‌ای و روش قیمت‌گذاری</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[14px] font-bold text-white mb-3">اطمینان و تماس</h3>
            <ul className="space-y-2.5 text-[13px] text-[#CBD5E1]">
              <li>
                <a href="tel:+982188776655" className="hover:text-white inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span className="tabular-nums-fa">تلفن دفتر مهندسی: ۰۲۱-۸۸۷۷۶۶۵۵</span>
                </a>
              </li>
              <li>
                <a href="tel:+989123456789" className="hover:text-white inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span className="tabular-nums-fa">همراه کارشناس فنی: ۰۹۱۲-۳۴۵۶۷۸۹</span>
                </a>
              </li>
              <li className="text-[#CBD5E1]">تهران، شهرک صنعتی شمس‌آباد (نشانی دقیق کارگاه در صفحه تماس)</li>
              <li className="flex flex-wrap gap-3 pt-1">
                <Link to="/about" className="text-[#38BDF8] hover:underline">درباره و گارانتی</Link>
                <Link to="/faq" className="text-[#38BDF8] hover:underline">پرسش‌های متداول</Link>
                <Link to="/projects" className="text-[#38BDF8] hover:underline">نمونه پروژه‌ها</Link>
                <Link to="/contact" className="text-[#38BDF8] hover:underline">تماس و نقشه</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#163452]">
          <div className="max-w-[1280px] mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#8B97A3]">
            <span>© سیستم‌های کنترل هوشمند — تمامی حقوق محفوظ است.</span>
            <span>هر تابلو پیش از ارسال ۴۸ ساعت در کارگاه تست عملکرد می‌شود.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
