import { ArrowLeft, CheckCircle2, Factory, Package } from 'lucide-react';
import { FACTORY_INDUSTRY_META } from '../data/catalog.ts';
import type { CatalogPart, FactoryIndustryType } from '../types/automation.ts';
import type { ActiveTab } from './Navbar.tsx';
import { SafeImage } from './SafeImage.tsx';

interface HomeViewProps {
  catalog: CatalogPart[];
  onNavigate: (tab: ActiveTab) => void;
  onSelectIndustryAndGo: (industry: FactoryIndustryType) => void;
  onAddPart: (part: CatalogPart) => void;
}

const PROCESS_STEPS = [
  {
    num: '۰۱.',
    title: 'انتخاب نوع کارخانه و نیازمندی‌های خط تولید',
    desc: 'کارفرما صنعت خود (غذایی، شیمیایی، فولاد، بسته‌بندی و غیره) را مشخص می‌کند تا تجهیزات متناسب با محیط انتخاب شود.',
  },
  {
    num: '۰۲.',
    title: 'بررسی مهندسی و تایید مشاوره توسط مدیر فنی ICS',
    desc: 'پیش‌نویس هوشمند قطعات ابتدا توسط مهندس ارشد مجموعه بررسی و تایید می‌شود و سپس برای شما ارسال می‌گردد.',
  },
  {
    num: '۰۳.',
    title: 'صدور خودکار لیست قطعات (BOM) و طراحی EPLAN P8',
    desc: 'لیست دقیق تجهیزات بدون خطای دستی آماده شده و نقشه‌های کامل قدرت و فرمان در نرم‌افزار EPLAN ترسیم می‌شود.',
  },
  {
    num: '۰۴.',
    title: 'مونتاژ استاندارد، تست کارگاهی و تحویل به کارخانه',
    desc: 'تابلو با قطعات اصلی، شماره‌گذاری دقیق سیم‌ها و آزمون عملکرد کامل تحویل خط تولید شما می‌گردد.',
  },
];

const INDUSTRY_KEYS: FactoryIndustryType[] = [
  'food_pharma',
  'chemical_petro',
  'packaging_line',
  'heavy_steel_cement',
  'water_pump_hvac',
  'general_custom',
];

export function HomeView({
  catalog,
  onNavigate,
  onSelectIndustryAndGo,
  onAddPart,
}: HomeViewProps) {
  const featuredParts = catalog.slice(0, 4);

  return (
    <div className="space-y-20 pb-20">
      {/* Executive Hero Banner */}
      <section className="bg-[#060E1C] text-white border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <div className="text-xs font-medium text-sky-400 flex items-center gap-2">
                  <span>سیستم‌های کنترل هوشمند ICS</span>
                  <span aria-hidden="true">·</span>
                  <span>طراحی تابلو برق صنعتی</span>
                  <span aria-hidden="true">·</span>
                  <span>EPLAN P8</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white leading-[1.3] text-balance">
                  مهندسی دقیق تابلو برق و اتوماسیون، متناسب با صنعت کارخانه شما
                </h1>

                <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                  چه مالک یک کارخانه تولیدی باشید و به تابلوی برق سفارشی نیاز داشته باشید، و چه خریدار تجهیزات استاندارد PLC و درایو؛ در ICS تمام مشخصات فنی، لیست قطعات (BOM) و نقشه‌های EPLAN با تایید مهندسان ارشد آماده می‌شود.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('panel_hub')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#060E1C] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>شروع طراحی تابلو و مشاوره</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('store')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>مشاهده فروشگاه قطعات</span>
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sky-400" />
                  <span>تایید انسانی تمامی مشاوره‌ها پیش از ارسال به کارفرما</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sky-400" />
                  <span>اعزام کارشناس فنی جهت برداشت دقیق خط تولید</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 gap-4">
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[280px] relative">
                <SafeImage
                  src="/src/assets/images/hero_plc_panel_1795713577332.jpg"
                  alt="تابلوی برق صنعتی PLC ساخته‌شده در ICS"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 right-4 bg-[#040B16]/90 backdrop-blur border border-sky-500/30 rounded-lg p-2.5 flex items-center gap-3">
                  <img
                    src="/assets/aistudio/image_cc3100e8.png"
                    alt="ICS Intelligent Control Systems Logo"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded object-cover"
                  />
                  <div className="text-right">
                    <div className="text-xs font-bold text-white">Intelligent Control Systems</div>
                    <div className="text-[11px] text-slate-300">استاندارد صنعتی IEC 61439 · EPLAN</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual Audience Simplified Entry */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => onNavigate('panel_hub')}
            className="text-right bg-white border border-slate-200 hover:border-[#0284C7] rounded-xl p-7 flex items-start justify-between gap-4 transition-colors cursor-pointer group"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0284C7]">
                <Factory className="w-4 h-4" />
                <span>ویژه صاحبان کارخانه‌ها و مدیران تولید</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 group-hover:text-[#0284C7] transition-colors">
                طراحی تابلو برق اختصاصی و مشاوره مهندسی تاییدشده
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                نوع کارخانه خود را انتخاب کنید تا قطعات حفاظتی، بدنه و کنترلر دقیقاً مطابق شرایط تولید شما پیشنهاد و BOM صادر شود.
              </p>
            </div>
            <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-[#0284C7] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-right bg-white border border-slate-200 hover:border-[#0284C7] rounded-xl p-7 flex items-start justify-between gap-4 transition-colors cursor-pointer group"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                <Package className="w-4 h-4" />
                <span>ویژه خریداران قطعات اتوماسیون و برق صنعتی</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 group-hover:text-[#0284C7] transition-colors">
                انتخاب مستقیم قطعات PLC، اینورتر و تجهیزات تابلو
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                جستجوی سریع بین تجهیزات اصلی زیمنس، دلتا، اشنایدر و ابزار دقیق جهت ثبت لیست استعلام و پیش‌فاکتور رسمی.
              </p>
            </div>
            <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-[#0284C7] shrink-0 mt-1" />
          </button>
        </div>
      </section>

      {/* Factory Industry Selector Grid */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#0284C7]">تخصصی برای هر صنعت</div>
          <h2 className="text-2xl font-bold text-slate-900">
            کارخانه شما در کدام حوزه فعالیت می‌کند؟
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            هر صنعت به تجهیزات حفاظتی، بدنه و سنسورهای متفاوتی نیاز دارد. با انتخاب حوزه کاری خود، مستقیماً وارد طراحی متناسب شوید.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {INDUSTRY_KEYS.map((key) => {
            const meta = FACTORY_INDUSTRY_META[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectIndustryAndGo(key)}
                className="text-right bg-white border border-slate-200 hover:border-[#0284C7] rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors cursor-pointer group"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">
                    درجه حفاظت پیشنهادی: <span dir="ltr">{meta.recommendedIp}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0284C7] transition-colors">
                    {meta.labelFa}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{meta.descFa}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 text-xs font-semibold text-[#0284C7] inline-flex items-center gap-1.5">
                  <span>شروع طراحی برای این صنعت</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Engineering Process Documentary */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-xs font-medium text-[#0284C7] mb-2">استاندارد اجرا در ICS</div>
              <h2 className="text-2xl font-bold text-slate-900 text-balance">
                فرآیند شفاف از بازدید کارخانه تا تحویل تابلوی تست‌شده
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {PROCESS_STEPS.map((step) => (
                <div key={step.num} className="py-4 flex items-start gap-4">
                  <span className="text-sm font-bold text-[#0284C7] tabular-nums shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <div className="aspect-[16/10] w-full">
              <SafeImage
                src="/src/assets/images/process_eplan_workshop_1795713579878.jpg"
                alt="میز کنترل کیفیت و نقشه‌های EPLAN در کارگاه ICS"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>تست کارگاهی پیش از ارسال</span>
              <span className="font-mono text-slate-500" dir="ltr">
                EPLAN Electric P8 · IEC 61439
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Catalog (No Prices) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">تجهیزات اصلی انبار</div>
            <h2 className="text-2xl font-bold text-slate-900">بخشی از کاتالوگ قطعات ICS</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-sm font-semibold text-[#0284C7] hover:text-sky-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>مشاهده همه تجهیزات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredParts.map((part) => (
            <div
              key={part.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={part.imageUrl}
                    alt={part.nameFa}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500">
                    {part.brand} · {part.categoryFa}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {part.nameFa}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{part.summaryFa}</p>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">{part.leadTimeFa}</span>
                <button
                  type="button"
                  onClick={() => onAddPart(part)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  افزودن به استعلام
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
