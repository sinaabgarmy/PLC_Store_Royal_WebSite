import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { CATALOG_PARTS } from '../data/catalog.ts';
import { formatToman } from '../lib/formatters.ts';
import type { CatalogPart } from '../types/automation.ts';
import type { ActiveTab } from './Navbar.tsx';
import { SafeImage } from './SafeImage.tsx';

interface HomeViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onAddPart: (part: CatalogPart) => void;
}

const PROCESS_STEPS = [
  {
    num: '۰۱.',
    title: 'انتخاب نیاز یا مشاوره ساده بدون نیاز به دانش فنی',
    desc: 'مدیر کارخانه یا سرپرست خط نیاز دستگاه را به زبان ساده انتخاب می‌کند یا با مشاور هوشمند گفتگو می‌کند.',
  },
  {
    num: '۰۲.',
    title: 'محاسبه مهندسی و صدور خودکار لیست قطعات (BOM)',
    desc: 'سیستم به‌صورت خودکار آمپر مصرفی، کلید اصلی، PLC، اینورتر و ابعاد بدنه را محاسبه و فایل اکسل BOM را صادر می‌کند.',
  },
  {
    num: '۰۳.',
    title: 'برداشت میدانی کارشناس و انتقال دقیق به EPLAN P8',
    desc: 'در صورت اعزام تکنسین به کارخانه، داده‌های برق محل ثبت شده و نقشه‌های شماتیک و جانمایی به‌صورت دستی در EPLAN ترسیم می‌شود.',
  },
  {
    num: '۰۴.',
    title: 'مونتاژ استاندارد، لیبل‌گذاری و تست عملکرد (FAT)',
    desc: 'تابلو با تجهیزات اصلی، شماره‌گذاری دقیق سیم‌ها مطابق نقشه EPLAN و تست کامل زیر بار تحویل کارخانه می‌شود.',
  },
];

export function HomeView({ onNavigate, onAddPart }: HomeViewProps) {
  const featuredParts = [
    CATALOG_PARTS[0],
    CATALOG_PARTS[8],
    CATALOG_PARTS[6],
    CATALOG_PARTS[11],
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Split */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
            <div className="space-y-6">
              <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
                <span>اتوماسیون صنعتی</span>
                <span aria-hidden="true">·</span>
                <span>طراحی EPLAN P8</span>
                <span aria-hidden="true">·</span>
                <span>ساخت تابلو برق اختصاصی</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-slate-900 leading-[1.3] text-balance">
                سفارش آسان تابلوی برق صنعتی؛ با صدور خودکار لیست قطعات (BOM)
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                نیاز کارخانه یا دستگاه خود را به زبان ساده وارد کنید. سیستم بلافاصله قطعات استاندارد،
                برآورد هزینه و گزارش مهندسی را آماده می‌کند و مستقیماً برای نقشه‌کشی دقیق در نرم‌افزار
                EPLAN به تیم ما می‌فرستد.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('configurator')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>طراحی تابلو و صدور خودکار BOM</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('consultant')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0284C7] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>مشاوره انتخاب قطعات</span>
                </button>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                <span>تضمین اصالت قطعات زیمنس، دلتا و اشنایدر</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                <span>ارسال مستقیم داده‌های بازدید کارشناس</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[320px]">
            <SafeImage
              src="/src/assets/images/hero_plc_panel_1795713577332.jpg"
              alt="نمای داخلی تابلوی برق PLC و اتوماسیون صنعتی مونتاژشده با استاندارد EPLAN"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width 4-Column Metric Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-xl p-6">
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">کمتر از ۲ دقیقه</div>
            <div className="text-xs text-slate-500">زمان محاسبه خودکار BOM و پیش‌فاکتور</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums" dir="ltr">
              EPLAN P8
            </div>
            <div className="text-xs text-slate-500">ترسیم مهندسی نقشه‌های قدرت و فرمان</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">۲۰+ مدل</div>
            <div className="text-xs text-slate-500">تجهیزات اصلی PLC، اینورتر و کلید قدرت</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">۱۰۰٪ تست کارگاهی</div>
            <div className="text-xs text-slate-500">آزمون بار، ایمنی و شماره‌گذاری قبل از ارسال</div>
          </div>
        </div>
      </section>

      {/* Process Documentary Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-xs font-medium text-[#0284C7] mb-2">مستندات فرآیند مهندسی و ساخت</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                چگونه تابلوی کارخانه شما از ایده تا نصب بدون خطا ساخته می‌شود؟
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {PROCESS_STEPS.map((step) => (
                <div key={step.num} className="py-4 flex items-start gap-4">
                  <span className="text-sm font-bold text-[#0284C7] tabular-nums shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('technician')}
                className="px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                ورود به پنل ثبت بازدید کارشناس
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="px-5 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                مشاهده نمونه پروژه‌های EPLAN
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-white">
            <div className="aspect-[16/10] w-full">
              <SafeImage
                src="/src/assets/images/process_eplan_workshop_1795713579878.jpg"
                alt="میز تست مهندسی، نقشه‌های EPLAN و کنترل کیفیت تابلو برق"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
              <span>ایستگاه تست و کنترل کیفیت پیش از ارسال</span>
              <span className="font-mono text-slate-500" dir="ltr">
                IEC 61439 · EPLAN Electric P8
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Catalog Collection */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">تجهیزات پرکاربرد انبار</div>
            <h2 className="text-2xl font-bold text-slate-900">فروشگاه مستقیم قطعات PLC و تابلو برق</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-sm font-semibold text-[#0284C7] hover:text-sky-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>مشاهده تمام قطعات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredParts.map((part) => (
            <div
              key={part.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <SafeImage
                  src={part.imageUrl}
                  alt={part.nameFa}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span>{part.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span>{part.categoryFa}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {part.nameFa}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{part.summaryFa}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatToman(part.priceToman)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddPart(part)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    افزودن به BOM
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
