import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, ChevronDown, MapPin, Phone, ShieldCheck, Users, Wrench } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { updatePageMeta } from '../lib/format.ts';

export function AboutPage() {
  useEffect(() => {
    updatePageMeta(
      'درباره کارگاه، ضمانت ۴۸ ساعته و تیم فنی | ICS',
      'استاندارد ساخت تابلو برق صنعتی، تست ۴۸ ساعته کارگاهی، شرایط گارانتی و بازگشت کالا.'
    );
  }, []);

  return (
    <div className="max-w-[1120px] mx-auto px-4 py-8 sm:py-12 space-y-10">
      <Breadcrumbs items={[{ label: 'درباره کارگاه و شرایط ضمانت' }]} />

      <div className="ics-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
          <h1 className="text-[26px] sm:text-[34px] font-extrabold text-[#0B2239]">
            درباره کارگاه سیستم‌های کنترل هوشمند
          </h1>
          <p className="text-[14px] text-[#0F1D2B] leading-relaxed">
            مجموعه ما روی دو محور روشن کار می‌کند: تامین شفاف قطعات اتوماسیون صنعتی با سابقه قیمت قابل ردیابی، و طراحی و مونتاژ تابلو برق صنعتی متناسب با شرایط واقعی کارخانه.
          </p>
          <p className="text-[14px] text-[#5A6875] leading-relaxed">
            هر تابلو پس از پایان سیم‌بندی، ۴۸ ساعت در کارگاه تست عملکرد و حرارتی می‌شود تا در زمان نصب در کارخانه، خط تولید متوقف نشود.
          </p>
        </div>
        <div className="lg:col-span-5 min-h-[240px]">
          <img
            src="/src/assets/images/process_eplan_workshop_1795713579878.jpg"
            alt="کارگاه طراحی نقشه و مونتاژ تابلو برق"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Warranty & Return Conditions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ics-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0B2239]">
            <Wrench className="w-5 h-5" aria-hidden="true" />
            <span>ضمانت تابلوهای ساخته‌شده</span>
          </div>
          <ul className="space-y-2 text-[13px] text-[#5A6875] list-disc pr-5">
            <li>تمامی تابلوها قبل از تحویل به مدت ۴۸ ساعت تحت تست عملکرد مدار فرمان قرار می‌گیرند.</li>
            <li>نقشه کامل سیم‌کشی و فهرست دقیق قطعات (با کد فنی) همراه تابلو تحویل داده می‌شود.</li>
            <li>کیفیت اتصالات، سرسیم‌زنی، شینه‌بندی و رفع عیوب مونتاژ به صورت مکتوب ضمانت می‌شود.</li>
          </ul>
        </div>

        <div className="ics-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0B2239]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <span>شرایط بازگشت و تعویض قطعات</span>
          </div>
          <ul className="space-y-2 text-[13px] text-[#5A6875] list-disc pr-5">
            <li>قطعات آکبند و بازنشده با کارتن سالم تا ۷ روز کاری قابل تعویض یا مرجوع هستند.</li>
            <li>کالایی که به برق متصل شده یا پلمپ سازنده آن مخدوش شده باشد، پس از بررسی فنی مشمول شرایط گارانتی برند خواهد بود.</li>
            <li>شماره سریال تجهیزات تحویلی در فاکتور رسمی ثبت می‌شود.</li>
          </ul>
        </div>
      </div>

      {/* Honest Licenses & Team Placeholders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ics-card p-6 bg-[#EEF1F5]/70 space-y-3">
          <h2 className="text-[16px] font-extrabold text-[#0F1D2B]">مجوزها و اطلاعات ثبتی</h2>
          <p className="text-[13px] text-[#5A6875]">
            شماره ثبت، شناسه ملی و نماد اعتماد الکترونیک: «عدد تأییدشده موجود نیست» — اسناد ثبتی تاییدشده پس از درج در پنل مدیریت در این صفحه منتشر می‌شوند.
          </p>
        </div>

        <div className="ics-card p-6 bg-[#EEF1F5]/70 space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#0F1D2B]">
            <Users className="w-5 h-5" aria-hidden="true" />
            <span>اعضای تیم مهندسی و مونتاژ</span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-white rounded-[12px] p-3 border border-[#E3E8ED] space-y-2">
              <PlaceholderFrame kind="panel" className="h-24 rounded-[8px]" />
              <div className="text-[12px] font-bold text-[#0F1D2B]">سرپرست طراحی تابلو</div>
              <div className="text-[11px] text-[#5A6875]">نام و عکس پس از تایید درج می‌شود</div>
            </div>
            <div className="bg-white rounded-[12px] p-3 border border-[#E3E8ED] space-y-2">
              <PlaceholderFrame kind="panel" className="h-24 rounded-[8px]" />
              <div className="text-[12px] font-bold text-[#0F1D2B]">مسئول تست و کنترل کیفیت</div>
              <div className="text-[11px] text-[#5A6875]">نام و عکس پس از تایید درج می‌شود</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  useEffect(() => {
    updatePageMeta(
      'تماس با کارگاه و نشانی حضور | ICS',
      'شماره‌های تماس مستقیم، نشانی کارگاه مونتاژ تابلو برق در شهرک صنعتی شمس‌آباد و ساعت پاسخگویی.'
    );
  }, []);

  return (
    <div className="max-w-[1040px] mx-auto px-4 py-8 sm:py-12 space-y-8">
      <Breadcrumbs items={[{ label: 'تماس و نشانی کارگاه' }]} />

      <div className="ics-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-5">
          <h1 className="text-[26px] font-extrabold text-[#0B2239]">
            ارتباط با واحد مهندسی و فروش
          </h1>
          <p className="text-[14px] text-[#5A6875]">
            شنبه تا چهارشنبه از ساعت ۸:۳۰ تا ۱۷:۰۰ و پنج‌شنبه‌ها تا ۱۳:۰۰ پاسخگوی تماس کارفرمایان هستیم.
          </p>

          <div className="space-y-3 text-[14px]">
            <a
              href="tel:+982188776655"
              className="min-h-[48px] px-4 rounded-[12px] bg-[#0B2239] text-white font-bold flex items-center gap-2.5"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums-fa">تلفن ثابت کارگاه: ۰۲۱-۸۸۷۷۶۶۵۵</span>
            </a>

            <a
              href="tel:+989123456789"
              className="min-h-[48px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white text-[#0B2239] font-bold flex items-center gap-2.5"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums-fa">همراه کارشناس فنی: ۰۹۱۲-۳۴۵۶۷۸۹</span>
            </a>
          </div>

          <div className="p-4 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] space-y-1.5 text-[13px]">
            <div className="flex items-center gap-2 font-bold text-[#0F1D2B]">
              <MapPin className="w-4 h-4 text-[#E8730C]" aria-hidden="true" />
              <span>نشانی کارگاه و انبار</span>
            </div>
            <p className="text-[#5A6875]">
              تهران، جاده قدیم قم، شهرک صنعتی شمس‌آباد، بلوار نارنجستان — امکان بازدید و تحویل حضوری تابلو پس از هماهنگی تلفنی.
            </p>
          </div>
        </div>

        <div className="rounded-[16px] overflow-hidden border border-[#E3E8ED] bg-[#EEF1F5] min-h-[280px] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-extrabold text-[#0B2239]">موقعیت شهرک صنعتی شمس‌آباد</h2>
            <p className="text-[13px] text-[#5A6875] mt-1">
              مختصات جغرافیایی حدودی کارگاه جهت مسیریابی خودروهای حمل تابلو:
            </p>
            <div className="mt-3 font-mono-ltr text-[13px] text-[#0F1D2B] bg-white px-3 py-2 rounded-[10px] border border-[#E3E8ED] inline-block">
              35.3441° N, 51.2392° E
            </div>
          </div>

          <div className="pt-6 space-y-2">
            <Link
              to="/panels/request"
              className="min-h-[44px] w-full rounded-[12px] bg-[#E8730C] text-white text-[14px] font-bold flex items-center justify-center"
            >
              ثبت سفارش آنلاین تابلو برق
            </Link>
            <Link
              to="/consult"
              className="min-h-[44px] w-full rounded-[12px] bg-white border border-[#E3E8ED] text-[#0B2239] text-[14px] font-bold flex items-center justify-center"
            >
              ارسال سوال فنی برای مهندس
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: 'آیا برای سفارش تابلو برق حتماً باید نقشه یا لیست قطعه داشته باشم؟',
    a: 'خیر. در فرم ۶ مرحله‌ای ثبت سفارش تابلو، فقط صنعت کارخانه، توان موتورها از لیست کشویی و شرایط محیط را انتخاب می‌کنید و مهندسان ما لیست قطعات و طراحی را آماده می‌کنند.',
  },
  {
    q: 'قیمت درج‌شده در سایت قطعی است یا تغییر می‌کند؟',
    a: 'قیمت اقلام قیمت‌دار با تاریخ دقیق به‌روزرسانی نمایش داده می‌شود. برای کالاهایی که نیاز به بررسی ابعاد یا نرخ روز مس دارند، گزینه «استعلام قیمت» پیش‌بینی شده تا پیش‌فاکتور دقیق صادر شود.',
  },
  {
    q: 'تست ۴۸ ساعته کارگاهی چه چیزی را شامل می‌شود؟',
    a: 'پس از اتمام سیم‌بندی، تابلو به برق متصل می‌شود، عملکرد تمامی کنتاکتورها، درایوها، ورودی سنسورها و قطع اضطراری تست و دمای اتصالات با دوربین یا ترمومتر کنترل می‌شود.',
  },
  {
    q: 'آیا پاسخ بخش مشاوره به صورت مستقیم و خودکار ارسال می‌شود؟',
    a: 'خیر. تمام درخواست‌های مشاوره ابتدا به کارتابل مهندس می‌روند و تنها پس از بررسی فنی، تعیین قطعات و تایید نهایی مهندس برای مشتری پیامک می‌شوند.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [articles, setArticles] = useState<Array<{ slug: string; titleFa: string; excerptFa: string }>>([]);

  useEffect(() => {
    updatePageMeta('پرسش‌های متداول خرید قطعه و سفارش تابلو برق | ICS', 'پاسخ روشن به پرسش‌های رایج کارفرمایان درباره قیمت، گارانتی و زمان ساخت.');
    fetch('/api/articles')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.articles) setArticles(d.articles);
      });
  }, []);

  return (
    <div className="max-w-[960px] mx-auto px-4 py-8 sm:py-12 space-y-10">
      <Breadcrumbs items={[{ label: 'پرسش‌های متداول' }]} />

      <div>
        <h1 className="text-[26px] sm:text-[34px] font-extrabold text-[#0B2239]">پرسش‌های متداول</h1>
        <p className="text-[14px] text-[#5A6875] mt-1">پاسخ کوتاه و روشن به سوالات رایج کارفرمایان و خریداران قطعات.</p>
      </div>

      <div className="ics-card divide-y divide-[#E3E8ED]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="p-5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-3 text-right font-extrabold text-[15px] text-[#0F1D2B] cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 text-[#5A6875] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-[14px] text-[#5A6875] leading-relaxed">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>

      {articles.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-[20px] font-extrabold text-[#0B2239]">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
            <h2>مقالات راهنمای انتخاب تابلو و قطعه</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {articles.map((art) => (
              <Link key={art.slug} to={`/blog/${art.slug}`} className="ics-card ics-card-interactive p-5 space-y-2">
                <h3 className="text-[15px] font-extrabold text-[#0F1D2B]">{art.titleFa}</h3>
                <p className="text-[13px] text-[#5A6875] line-clamp-3">{art.excerptFa}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<{
    slug: string;
    titleFa: string;
    excerptFa: string;
    bodyFa: string;
    industrySlug: string;
    seoTitle: string;
    seoDescription: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/articles/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.article) {
          setArticle(d.article);
          updatePageMeta(d.article.seoTitle, d.article.seoDescription);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="max-w-[820px] mx-auto px-4 py-8 sm:py-12 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'مقالات فنی', to: '/faq' },
          { label: article?.titleFa || 'مقاله' },
        ]}
      />

      {loading ? (
        <div className="h-[320px] rounded-[16px] ics-skeleton" />
      ) : article ? (
        <article className="ics-card p-6 sm:p-8 space-y-5">
          <h1 className="text-[24px] sm:text-[30px] font-extrabold text-[#0B2239]">{article.titleFa}</h1>
          <p className="text-[15px] text-[#5A6875] font-medium">{article.excerptFa}</p>
          <div className="pt-4 border-t border-[#E3E8ED] text-[15px] text-[#0F1D2B] leading-loose whitespace-pre-line">
            {article.bodyFa}
          </div>
          {article.industrySlug && (
            <div className="pt-4 border-t border-[#E3E8ED] flex flex-wrap gap-3">
              <Link
                to={`/panels/${article.industrySlug}`}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white text-[13px] font-bold inline-flex items-center"
              >
                مشاهده صفحه تخصصی این صنعت
              </Link>
              <Link
                to={`/panels/request?industry=${encodeURIComponent(article.industrySlug)}`}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold inline-flex items-center"
              >
                استعلام قیمت تابلو
              </Link>
            </div>
          )}
        </article>
      ) : (
        <div className="ics-card p-8 text-center">مقاله یافت نشد.</div>
      )}
    </div>
  );
}
