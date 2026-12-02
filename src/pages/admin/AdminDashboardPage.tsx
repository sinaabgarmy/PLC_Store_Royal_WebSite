import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, ClipboardList, Eye, MessageSquare, Package } from 'lucide-react';
import { formatFullDateTimeFa, formatNumberFa, formatPriceFa, updatePageMeta } from '../../lib/format.ts';
import type { ProductItem } from '../../types/ics.ts';
import { useAdminAuth } from './AdminAuthContext.tsx';

interface DashboardData {
  kpis: {
    activeProductsCount: number;
    pendingConsultations: number;
    pendingPanelRequests: number;
    pendingRfqs: number;
    openPriceReports: number;
    stalePriceCount: number;
    lowStockCount: number;
  };
  topViewed: ProductItem[];
  staleProducts: ProductItem[];
  lowStockProducts: ProductItem[];
  recentLogs: Array<{
    id: number;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

export function AdminDashboardPage() {
  const { adminFetch } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updatePageMeta('داشبورد مدیریت | ICS', 'نمای کلی درخواست‌ها، کالاهای کم‌موجودی و گزارش قیمت‌های بالای ۳۰ روز.');
    adminFetch('/api/admin/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .finally(() => setLoading(false));
  }, [adminFetch]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[110px] rounded-[16px] ics-skeleton" />
          ))}
        </div>
        <div className="h-[300px] rounded-[16px] ics-skeleton" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[22px] font-extrabold text-[#0B2239]">نمای کلی عملیات و کارتابل‌ها</h1>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/consultations" className="ics-card p-5 space-y-1.5 hover:border-[#0B2239]">
          <div className="flex items-center justify-between text-[#5A6875] text-[12px]">
            <span>مشاوره‌های در انتظار تایید</span>
            <MessageSquare className="w-4 h-4 text-[#E8730C]" aria-hidden="true" />
          </div>
          <div className="text-[26px] font-extrabold text-[#0B2239] tabular-nums-fa">
            {formatNumberFa(data.kpis.pendingConsultations)}
          </div>
        </Link>

        <Link to="/admin/quotes" className="ics-card p-5 space-y-1.5 hover:border-[#0B2239]">
          <div className="flex items-center justify-between text-[#5A6875] text-[12px]">
            <span>سفارش تابلو و استعلام باز</span>
            <ClipboardList className="w-4 h-4 text-[#0B2239]" aria-hidden="true" />
          </div>
          <div className="text-[26px] font-extrabold text-[#0B2239] tabular-nums-fa">
            {formatNumberFa(data.kpis.pendingPanelRequests + data.kpis.pendingRfqs)}
          </div>
        </Link>

        <Link to="/admin/prices" className="ics-card p-5 space-y-1.5 hover:border-[#C9820B]">
          <div className="flex items-center justify-between text-[#5A6875] text-[12px]">
            <span>قیمت به‌روزنشده بالای ۳۰ روز</span>
            <Clock className="w-4 h-4 text-[#C9820B]" aria-hidden="true" />
          </div>
          <div className="text-[26px] font-extrabold text-[#C9820B] tabular-nums-fa">
            {formatNumberFa(data.kpis.stalePriceCount)}
          </div>
        </Link>

        <Link to="/admin/products" className="ics-card p-5 space-y-1.5 hover:border-[#0B2239]">
          <div className="flex items-center justify-between text-[#5A6875] text-[12px]">
            <span>کالای کم‌موجودی (۳ عدد یا کمتر)</span>
            <Package className="w-4 h-4 text-[#D93A3A]" aria-hidden="true" />
          </div>
          <div className="text-[26px] font-extrabold text-[#D93A3A] tabular-nums-fa">
            {formatNumberFa(data.kpis.lowStockCount)}
          </div>
        </Link>
      </div>

      {/* Stale Price Report (> 30 days) */}
      <div className="ics-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0B2239]">
            <AlertTriangle className="w-5 h-5 text-[#C9820B]" aria-hidden="true" />
            <span>کالاهایی که بیش از ۳۰ روز قیمتشان به‌روز نشده</span>
          </div>
          <Link to="/admin/prices" className="text-[13px] font-bold text-[#E8730C] hover:underline">
            به‌روزرسانی در مدیریت قیمت
          </Link>
        </div>

        {data.staleProducts.length === 0 ? (
          <div className="text-[13px] text-[#1E9E6A] font-medium">
            همه کالاهای قیمت‌دار در ۳۰ روز اخیر به‌روزرسانی شده‌اند.
          </div>
        ) : (
          <div className="divide-y divide-[#E3E8ED]">
            {data.staleProducts.map((p) => (
              <div key={p.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                <div>
                  <span className="font-bold text-[#0F1D2B]">{p.nameFa}</span>
                  <span className="font-mono-ltr text-[12px] text-[#8B97A3] mr-2">{p.sku}</span>
                </div>
                <div className="flex items-center gap-4 tabular-nums-fa">
                  <span className="font-bold">{formatPriceFa(p.priceToman)} تومان</span>
                  <span className="text-[#C9820B] text-[12px]">
                    آخرین ثبت: {formatFullDateTimeFa(p.priceUpdatedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Viewed */}
        <div className="ics-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-extrabold text-[#0B2239]">
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>۱۰ کالای پربازدید</span>
          </div>
          <div className="divide-y divide-[#E3E8ED]">
            {data.topViewed.map((p) => (
              <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-[13px]">
                <span className="truncate font-medium">{p.nameFa}</span>
                <span className="shrink-0 font-bold tabular-nums-fa text-[#0B2239]">
                  {formatNumberFa(p.viewCount)} بازدید
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Audit Logs */}
        <div className="ics-card p-5 space-y-3">
          <h2 className="text-[15px] font-extrabold text-[#0B2239]">آخرین تغییرات ثبت‌شده (گزارش ممیزی)</h2>
          <div className="divide-y divide-[#E3E8ED]">
            {data.recentLogs.slice(0, 10).map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                <div>
                  <strong className="text-[#0F1D2B]">{log.action}</strong>
                  <span className="text-[#5A6875] mr-1.5">({log.actorEmail})</span>
                </div>
                <span className="text-[#8B97A3] shrink-0">{formatFullDateTimeFa(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
