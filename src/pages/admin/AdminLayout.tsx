import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ClipboardList,
  DollarSign,
  Factory,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Package,
} from 'lucide-react';
import { IcsLogo } from '../../components/IcsLogo.tsx';
import { useAdminAuth } from './AdminAuthContext.tsx';

const ROLE_LABELS: Record<string, string> = {
  owner: 'مالک و مدیرکل',
  sales: 'مدیر فروش و قیمت‌گذاری',
  engineer: 'مهندس فنی و تایید مشاوره',
};

export function AdminLayout() {
  const { adminUser, loading, authError, signInGoogle, logout } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="ics-card p-8 max-w-[400px] w-full text-center space-y-3">
          <div className="h-8 w-40 mx-auto rounded ics-skeleton" />
          <p className="text-[13px] text-[#5A6875]">در حال بررسی نشست مدیریت...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-4">
        <div className="ics-card p-8 max-w-[440px] w-full space-y-6 text-center">
          <div className="flex justify-center">
            <IcsLogo variant="stacked" size={44} />
          </div>
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#EEF1F5] text-[#0B2239] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-[20px] font-extrabold text-[#0B2239]">
              ورود به کارتابل مدیریت داخلی
            </h1>
            <p className="text-[13px] text-[#5A6875]">
              دسترسی به مدیریت کالاها، قیمت‌ها و تایید پاسخ‌های مهندسی فقط برای پرسنل احرازهویت‌شده امکان‌پذیر است.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-[12px] bg-[#FDECEC] text-[#D93A3A] text-[13px]">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={signInGoogle}
            className="min-h-[48px] w-full rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[14px] font-bold cursor-pointer"
          >
            ورود با حساب گوگل تاییدشده
          </button>

          <Link to="/" className="block text-[13px] text-[#5A6875] hover:text-[#0B2239]">
            بازگشت به نمای عمومی سایت
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { to: '/admin', label: 'داشبورد', icon: LayoutDashboard, end: true },
    { to: '/admin/products', label: 'محصولات', icon: Package },
    { to: '/admin/prices', label: 'مدیریت قیمت', icon: DollarSign },
    { to: '/admin/quotes', label: 'درخواست‌ها و استعلام', icon: ClipboardList },
    { to: '/admin/consultations', label: 'تایید مشاوره‌ها', icon: MessageSquare },
    { to: '/admin/industries', label: 'صنایع ۱۷گانه', icon: Factory },
    { to: '/admin/media', label: 'کتابخانه تصاویر', icon: ImageIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <header className="bg-[#0B2239] text-white border-b border-[#163452]">
        <div className="max-w-[1360px] mx-auto px-4 h-[60px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="shrink-0">
              <IcsLogo variant="horizontal" size={30} darkSurface />
            </Link>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-bold text-[#38BDF8]">
              {ROLE_LABELS[adminUser.role] || adminUser.role}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[12px]">
            <span className="hidden md:inline text-[#CBD5E1]">{adminUser.email}</span>
            <Link
              to="/"
              className="px-3 py-1.5 rounded-[10px] border border-white/20 text-[#CBD5E1] hover:text-white"
            >
              مشاهده سایت
            </Link>
            <button
              type="button"
              onClick={logout}
              className="min-h-[36px] px-3 rounded-[10px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        <div className="bg-[#0F2A46] border-t border-[#163452]">
          <div className="max-w-[1360px] mx-auto px-4 flex items-center gap-1 overflow-x-auto py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `shrink-0 min-h-[38px] px-3 rounded-[10px] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                      isActive
                        ? 'bg-[#E8730C] text-white font-bold'
                        : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
