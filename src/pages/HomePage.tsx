import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Clock,
  Factory,
  MapPin,
  Phone,
  ShieldCheck,
  TrendingDown,
  Wrench,
} from 'lucide-react';
import { MarketStrip, type MarketStripData } from '../components/MarketStrip.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { formatNumberFa, formatPercentFa, updatePageMeta } from '../lib/format.ts';
import type { CategorySummary, IndustrySummary, ProductItem } from '../types/ics.ts';

interface HomeApiResponse {
  marketStrip: MarketStripData;
  featuredParts: ProductItem[];
  biggestDrops: ProductItem[];
  industries: IndustrySummary[];
  categories: CategorySummary[];
}

const HERO_CHIPS = [
  { label: 'تابلو سردخانه', to: '/panels/cold-storage' },
  { label: 'کنترلر زیمنس ۱۲۰۰', to: '/shop?q=1214C' },
  { label: 'شینه و سرسیم', to: '/shop/ferrules-lugs' },
  { label: 'تابلو پمپخانه', to: '/panels/water-wastewater-pumps' },
  { label: 'اینورتر ۲۲ کیلووات', to: '/shop?q=22kW' },
  { label: 'تابلو ضدانفجار', to: '/panels/petrochemical-refining' },
];

export function HomePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<HomeApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updatePageMeta(
      'ICS | تابلو برق صنعتی، قطعات اتوماسیون و مقایسه قیمت',
      'جستجو و مقایسه قیمت قطعات اتوماسیون صنعتی با نمودار سابقه قیمت، و سفارش ساخت تابلو برق برای ۱۷ شاخه صنعت.'
    );

    fetch('/api/home')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: HomeApiResponse | null) => {
        if (json) setData(json);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Block 4 (Market strip docked right under header on home or below hero - placing directly under header gives immediate live signal too) */}
      <MarketStrip data={data?.marketStrip || null} />

      {/* Block 2: Search-First Hero (no jargon, no negative-margin overlaps) */}
      <section className="bg-white border-b border-[#E3E8ED]">
        <div className="max-w-[1280px] mx-auto px-4 py-10 sm:py-16">
          <div className="max-w-[820px] mx-auto text-center">
            <h1 className="text-[28px] sm:text-[36px] lg:text-[48px] font-extrabold text-[#0B2239] tracking-tight">
              چه تابلویی لازم دارید یا دنبال چه قطعه‌ای هستید؟
            </h1>
            <p className="text-[15px] sm:text-[16px] text-[#5A6875] mt-3 max-w-[620px] mx-auto">
              قیمت روز قطعات اتوماسیون را همراه با نمودار تغییرات بررسی کنید، یا مشخصات خط تولید خود را ثبت کنید تا نقشه و لیست قطعات تاییدشده آماده شود.
            </p>

            <div className="mt-7">
              <SearchBar variant="hero" categories={data?.categories || []} />
            </div>

            {/* 6 clickable real customer chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {HERO_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => navigate(chip.to)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF1F5] hover:bg-[#E3E8ED] border border-[#E3E8ED] text-[13px] font-medium text-[#0F1D2B] transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Block 3: Two-Path Split (side by side, 240px height on desktop, clean gap, zero overlap) */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
              to="/panels/request"
              className="ics-card ics-card-interactive overflow-hidden grid grid-cols-12 min-h-[220px] md:h-[240px]"
            >
              <div className="col-span-7 p-6 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EEF1F5] text-[#0B2239] text-[12px] font-bold">
                    سفارش ساخت تابلو کارخانه
                  </span>
                  <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#0F1D2B] mt-3">
                    تابلو برق می‌خواهم
                  </h2>
                  <p className="text-[14px] text-[#5A6875] mt-2">
                    تا ۲۴ ساعت کاری، پیش‌نویس فنی رایگان با تایید مهندس
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#E8730C] mt-4">
                  <span>شروع ثبت درخواست ۶ مرحله‌ای</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div className="col-span-5 bg-[#EEF1F5] h-full">
                <img
                  src="/src/assets/images/hero_plc_panel_1795713577332.jpg"
                  alt="تابلو برق صنعتی مونتاژشده در کارگاه"
                  className="w-full h-full object-cover"
                />
              </div>
            </Link>

            <Link
              to="/shop"
              className="ics-card ics-card-interactive overflow-hidden grid grid-cols-12 min-h-[220px] md:h-[240px]"
            >
              <div className="col-span-7 p-6 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EEF1F5] text-[#0B2239] text-[12px] font-bold">
                    تامین تجهیزات و لوازم نصب
                  </span>
                  <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#0F1D2B] mt-3">
                    قطعه می‌خواهم
                  </h2>
                  <p className="text-[14px] text-[#5A6875] mt-2">
                    مشاهده قیمت روز، مقایسه با مرجع بازار و نمودار سابقه قیمت
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#0B2239] mt-4">
                  <span>ورود به فروشگاه قطعات</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div className="col-span-5 bg-[#EEF1F5] h-full">
                <img
                  src="/src/assets/images/cat_plc_controller_1795713579020.jpg"
                  alt="قطعات کنترلر و تجهیزات تابلو برق صنعتی"
                  className="w-full h-full object-cover"
                />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Block 5: 17 Industries Grid */}
      <section className="max-w-[1280px] mx-auto px-4 py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-[28px] sm:text-[42px] font-extrabold text-[#0B2239] leading-tight">
              ۱۷ صنعت، یک استاندارد ساخت
            </div>
            <p className="text-[15px] text-[#5A6875] mt-2">
              صنعت کارخانه خود را انتخاب کنید تا نوع تابلو، نیاز به کنترلر و فهرست قطعات مناسب را ببینید.
            </p>
          </div>
          <Link
            to="/panels"
            className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[13px] font-bold text-[#0B2239] inline-flex items-center gap-1.5"
          >
            <span>فهرست کامل صنایع</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-[132px] rounded-[16px] ics-skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.industries || []).map((ind) => (
              <Link
                key={ind.slug}
                to={`/panels/${ind.slug}`}
                className="ics-card ics-card-interactive p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-[10px] bg-[#EEF1F5] text-[#0B2239] flex items-center justify-center shrink-0">
                    <Factory className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-medium text-[#5A6875] bg-[#F6F7F9] border border-[#E3E8ED] px-2 py-0.5 rounded-full tabular-nums-fa">
                    {formatNumberFa(ind.panelTypeCount || 4)} مدل تابلو
                  </span>
                </div>

                <div>
                  <h3 className="text-[15px] font-extrabold text-[#0F1D2B]">{ind.nameFa}</h3>
                  <p className="text-[12px] text-[#5A6875] mt-1 line-clamp-2">{ind.shortFa}</p>
                </div>

                <div className="text-[11px] font-medium text-[#0B2239] tabular-nums-fa">
                  {formatNumberFa(ind.productCount || 0)} قطعه مرتبط
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Block 6: "چرا ICS" — Four Factual / Honest Blocks */}
      <section className="bg-white border-y border-[#E3E8ED]">
        <div className="max-w-[1280px] mx-auto px-4 py-12 sm:py-16">
          <div className="max-w-[680px] mb-8">
            <h2 className="text-[24px] sm:text-[28px] font-extrabold text-[#0F1D2B]">
              چرا کارخانه‌ها تابلو و قطعه را از این کارگاه می‌گیرند؟
            </h2>
            <p className="text-[14px] text-[#5A6875] mt-1.5">
              اطلاعات قابل راستی‌آزمایی کارگاه ما بدون شعار و عددسازی:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-[16px] bg-[#F6F7F9] border border-[#E3E8ED] p-5 space-y-2">
              <Wrench className="w-5 h-5 text-[#0B2239]" aria-hidden="true" />
              <div className="text-[22px] font-extrabold text-[#0B2239] tabular-nums-fa">
                ۴۸ ساعت تست کارگاهی
              </div>
              <p className="text-[13px] text-[#5A6875]">
                هر تابلو پیش از ارسال ۴۸ ساعت زیر بار آزمایشی، تست حرارتی و بررسی توالی فرمان قرار می‌گیرد.
              </p>
            </div>

            <div className="rounded-[16px] bg-[#F6F7F9] border border-[#E3E8ED] p-5 space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#0B2239]" aria-hidden="true" />
              <div className="text-[20px] font-extrabold text-[#0B2239]">
                ضمانت مکتوب قطعه و مونتاژ
              </div>
              <p className="text-[13px] text-[#5A6875]">
                شماره سریال تجهیزات ثبت و شرایط بازگشت کالای استفاده نشده و خدمات پس از تحویل در فاکتور قید می‌شود.
              </p>
            </div>

            <div className="rounded-[16px] bg-[#EEF1F5] border border-[#E3E8ED] p-5 space-y-2">
              <Clock className="w-5 h-5 text-[#5A6875]" aria-hidden="true" />
              <div className="text-[16px] font-bold text-[#0F1D2B]">
                سابقه فعالیت کارگاه
              </div>
              <div className="text-[14px] font-bold text-[#5A6875]">
                «عدد تأییدشده موجود نیست»
              </div>
              <p className="text-[12px] text-[#5A6875]">
                پس از ثبت رسمی اسناد تاریخ تاسیس در پنل مدیریت نمایش داده می‌شود.
              </p>
            </div>

            <div className="rounded-[16px] bg-[#EEF1F5] border border-[#E3E8ED] p-5 space-y-2">
              <Building2 className="w-5 h-5 text-[#5A6875]" aria-hidden="true" />
              <div className="text-[16px] font-bold text-[#0F1D2B]">
                تعداد تابلوهای تحویل‌شده
              </div>
              <div className="text-[14px] font-bold text-[#5A6875]">
                «عدد تأییدشده موجود نیست»
              </div>
              <p className="text-[12px] text-[#5A6875]">
                آمار پروژه‌ها تنها با مستندات تحویل و رضایت کارفرما منتشر می‌شود.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Block 7: Featured 8 Parts */}
      <section className="max-w-[1280px] mx-auto px-4 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[22px] sm:text-[28px] font-extrabold text-[#0F1D2B]">
              قطعات پرکاربرد با قیمت روز
            </h2>
            <p className="text-[14px] text-[#5A6875] mt-1">
              مقایسه قیمت فروش با میانگین بازار و روند تغییر ۳۰ روزه
            </p>
          </div>
          <Link
            to="/shop"
            className="min-h-[44px] px-4 rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[13px] font-bold inline-flex items-center gap-1.5"
          >
            <span>همه دسته‌ها و قطعات</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-[360px] rounded-[16px] ics-skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {(data?.featuredParts || []).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Block 8: Biggest Price Drops This Week (4 cards) */}
      {(data?.biggestDrops?.length || 0) > 0 && (
        <section className="bg-white border-y border-[#E3E8ED]">
          <div className="max-w-[1280px] mx-auto px-4 py-12 sm:py-16">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[12px] bg-[#E8F7F1] text-[#1E9E6A] flex items-center justify-center">
                  <TrendingDown className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#0F1D2B]">
                    بیشترین کاهش قیمت ثبت‌شده
                  </h2>
                  <p className="text-[13px] text-[#5A6875]">
                    بر اساس سابقه واقعی ثبت‌شده در دفتر کل قیمت‌ها (بدون حراج نمایشی)
                  </p>
                </div>
              </div>
              <Link
                to="/price-list?sort=changeAsc"
                className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] hover:bg-[#EEF1F5] text-[13px] font-bold text-[#0B2239] inline-flex items-center gap-1.5"
              >
                <span>فهرست کامل کاهش‌ها</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {data!.biggestDrops.map((product) => (
                <div key={product.id} className="space-y-1.5">
                  <div className="text-[12px] font-bold text-[#1E9E6A] px-1 tabular-nums-fa">
                    کاهش ثبت‌شده: {formatPercentFa(product.change30dPct)}
                  </div>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Block 9: Case Gallery Band (Asymmetric 7/5 + 5/7 Editorial Rhythm) */}
      <section className="max-w-[1280px] mx-auto px-4 py-12 sm:py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] sm:text-[28px] font-extrabold text-[#0F1D2B]">
              روند ساخت و مستندسازی در کارگاه
            </h2>
            <p className="text-[14px] text-[#5A6875] mt-1">
              نمای واقعی از تابلوهای مونتاژشده و پرونده‌های فنی؛ عکس‌های سایت کارفرما تنها پس از کسب مجوز منتشر می‌شوند.
            </p>
          </div>
          <Link
            to="/projects"
            className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[13px] font-bold text-[#0B2239] inline-flex items-center"
          >
            گالری پروژه‌ها
          </Link>
        </div>

        {/* 7/5 split */}
        <div className="ics-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 bg-[#EEF1F5] min-h-[240px]">
            <img
              src="/src/assets/images/process_eplan_workshop_1795713579878.jpg"
              alt="بخش مهندسی، طراحی نقشه و تست کارگاهی تابلو برق"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <span className="text-[12px] font-bold text-[#0B2239] bg-[#EEF1F5] px-3 py-1 rounded-full self-start">
              استاندارد طراحی و مستندسازی
            </span>
            <h3 className="text-[20px] font-extrabold text-[#0F1D2B]">
              نقشه کامل سیم‌کشی و تست ۴۸ ساعته روی هر تابلو
            </h3>
            <p className="text-[14px] text-[#5A6875]">
              تمامی سیم‌ها با شماره فنی چاپ‌شده و سرسیم استاندارد بسته می‌شوند تا تعمیرکار کارخانه سال‌ها بعد هم بدون حدس زدن، مدار را عیب‌یابی کند.
            </p>
            <div className="pt-2">
              <Link
                to="/panels/request"
                className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[13px] font-bold inline-flex items-center"
              >
                ثبت سفارش تابلو برق
              </Link>
            </div>
          </div>
        </div>

        {/* 5/7 split */}
        <div className="ics-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-3 order-2 lg:order-1">
            <span className="text-[12px] font-bold text-[#5A6875] bg-[#EEF1F5] px-3 py-1 rounded-full self-start">
              سردخانه و زنجیره سرد
            </span>
            <h3 className="text-[20px] font-extrabold text-[#0F1D2B]">
              نمونه تابلو کنترل سردخانه دو مداره با نوبت‌بندی کمپرسور
            </h3>
            <p className="text-[14px] text-[#5A6875]">
              نتیجه کارکرد میدانی: «عدد تأییدشده موجود نیست» (پس از تایید کارفرما در پرونده ثبت می‌شود).
            </p>
            <div>
              <Link
                to="/panels/cold-storage"
                className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] hover:bg-[#EEF1F5] text-[#0B2239] text-[13px] font-bold inline-flex items-center gap-1.5"
              >
                <span>مشاهده مشخصات تابلوهای سردخانه</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7 min-h-[240px] order-1 lg:order-2">
            <PlaceholderFrame kind="panel" className="w-full h-full border-0" />
          </div>
        </div>
      </section>

      {/* Block 10: Iranian Trust Block */}
      <section className="bg-white border-t border-[#E3E8ED]">
        <div className="max-w-[1280px] mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-[16px] bg-[#F6F7F9] border border-[#E3E8ED] p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#0B2239] font-extrabold text-[15px]">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>کارگاه مونتاژ و دفتر فنی</span>
              </div>
              <p className="text-[13px] text-[#5A6875]">
                تهران، شهرک صنعتی شمس‌آباد — امکان بازدید حضوری کارفرما هنگام تست نهایی تابلو فراهم است.
              </p>
              <div className="flex flex-col gap-2 pt-1 text-[13px]">
                <a href="tel:+982188776655" className="font-bold text-[#0B2239] inline-flex items-center gap-1.5">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span className="tabular-nums-fa">تلفن ثابت: ۰۲۱-۸۸۷۷۶۶۵۵</span>
                </a>
                <a href="tel:+989123456789" className="font-bold text-[#0B2239] inline-flex items-center gap-1.5">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span className="tabular-nums-fa">همراه مهندس: ۰۹۱۲-۳۴۵۶۷۸۹</span>
                </a>
              </div>
            </div>

            <div className="rounded-[16px] bg-[#F6F7F9] border border-[#E3E8ED] p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#0B2239] font-extrabold text-[15px]">
                <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                <span>شرایط گارانتی و بازگشت کالا</span>
              </div>
              <p className="text-[13px] text-[#5A6875]">
                کلیه تابلوها با ۴۸ ساعت تست کارگاهی تحویل می‌شوند. قطعات نصب‌نشده تا ۷ روز کاری با بسته‌بندی اصلی قابل تعویض هستند.
              </p>
              <Link to="/about" className="inline-block text-[13px] font-bold text-[#0B2239] hover:underline">
                مطالعه متن کامل ضمانت و بازگشت
              </Link>
            </div>

            <div className="rounded-[16px] bg-[#EEF1F5] border border-[#E3E8ED] p-5 space-y-2">
              <div className="text-[14px] font-extrabold text-[#0F1D2B]">
                اطلاعات حقوقی و نماد اعتماد
              </div>
              <p className="text-[13px] text-[#5A6875]">
                «محل درج نماد اعتماد الکترونیک و شماره ثبت شرکت پس از تکمیل مدارک حقوقی»
              </p>
              <p className="text-[12px] text-[#8B97A3]">
                مطابق قانون تجارت الکترونیک، تنها مجوزها و شناسه‌های تاییدشده واقعی در این بخش قرار می‌گیرند.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
