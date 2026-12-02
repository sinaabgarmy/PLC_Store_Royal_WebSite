import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Factory,
  Flame,
  PhoneCall,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { formatNumberFa, toPersianDigits, updatePageMeta } from '../lib/format.ts';
import type { IndustrySummary } from '../types/ics.ts';

const STANDARD_KW_OPTIONS = [
  0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110, 132, 160, 200, 250,
];

const CONTROL_GOALS = [
  { id: 'line', label: 'خط تولید', desc: 'کنترل هم‌زمان چند دستگاه، سنسور و نوار نقاله' },
  { id: 'motor_pump', label: 'موتور و پمپ', desc: 'راه‌اندازی، حفاظت و کنترل دور موتور یا پمپ' },
  { id: 'cold_storage', label: 'سردخانه', desc: 'مدیریت دما، یخ‌زدایی، نوبت‌بندی کمپرسور و آلارم' },
  { id: 'power_dist', label: 'توزیع برق', desc: 'تابلو اصلی، تقسیم برق کارخانه، بانک خازن یا چنج‌اور' },
  { id: 'solar', label: 'نیروگاه خورشیدی', desc: 'کمباینر جریان مستقیم و متناوب و حفاظت پنل‌ها' },
  { id: 'unsure', label: 'نمی‌دانم، راهنمایی می‌خواهم', desc: 'مهندس ما بر اساس کارکرد کارخانه پیشنهاد می‌دهد' },
];

const POWER_OPTIONS = [
  { id: 'three_phase_380v', label: 'سه‌فاز ۳۸۰ ولت (صنعتی)' },
  { id: 'single_phase_220v', label: 'تک‌فاز ۲۲۰ ولت (کارگاهی / خانگی)' },
  { id: 'unsure', label: 'مطمئن نیستم' },
];

const ENV_OPTIONS = [
  { id: 'indoor_clean', label: 'داخل سالن تمیز و مسقف', desc: 'بدون رطوبت یا گردوغبار خاص' },
  { id: 'dusty', label: 'محیط دارای گردوغبار یا براده', desc: 'مانند سیمان، سنگ‌شکن، نجاری یا فولاد' },
  { id: 'humid_outdoor', label: 'مرطوب یا نصب در فضای باز', desc: 'در معرض باران، آفتاب یا بخار آب' },
  { id: 'washdown_hygienic', label: 'قابل شستشو و بهداشتی', desc: 'شستشوی روزانه سالن غذایی یا دارویی' },
  { id: 'hazardous_ex', label: 'محیط دارای گاز یا بخار قابل اشتعال', desc: 'مخازن حلال، رنگ، الکل یا پالایشگاه' },
];

interface MotorRow {
  count: number;
  kw: number;
}

export function PanelRequestPage() {
  const navigate = useNavigate();
  const { code: confirmedCode } = useParams<{ code: string }>();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [industries, setIndustries] = useState<IndustrySummary[]>([]);

  // Form State
  const [industrySlug, setIndustrySlug] = useState(searchParams.get('industry') || '');
  const [goal, setGoal] = useState('');
  const [motors, setMotors] = useState<MotorRow[]>([{ count: 1, kw: 5.5 }]);
  const [powerSupply, setPowerSupply] = useState('three_phase_380v');
  const [environment, setEnvironment] = useState('indoor_clean');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Escape hatch modal
  const [callbackModalOpen, setCallbackModalOpen] = useState(false);
  const [callbackPhone, setCallbackPhone] = useState('');
  const [callbackNote, setCallbackNote] = useState('');
  const [callbackSubmitting, setCallbackSubmitting] = useState(false);

  useEffect(() => {
    updatePageMeta(
      confirmedCode ? `ثبت درخواست ${confirmedCode} | ICS` : 'سفارش گام‌به‌گام تابلو برق صنعتی | ICS',
      'در ۶ قدم ساده و بدون اصطلاحات پیچیده مشخصات تابلو برق کارخانه را ثبت کنید.'
    );
    fetch('/api/industries')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.industries) {
          setIndustries(d.industries);
          if (!industrySlug && d.industries[0]) {
            setIndustrySlug(searchParams.get('industry') || '');
          }
        }
      });
  }, [confirmedCode, searchParams, industrySlug]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('حجم تصویر پیوست نباید بیش از ۲ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentPreview(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || phone.trim().length < 8) {
      setError('لطفاً شماره تماس معتبر وارد کنید.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/panel-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          industrySlug: industrySlug || 'general-workshops',
          isCallbackOnly: false,
          answers: { goal, motors, powerSupply, environment, note },
          attachments: attachmentPreview ? [attachmentPreview] : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت درخواست');
      navigate(`/panels/request/${encodeURIComponent(json.code)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callbackPhone.trim() || callbackPhone.trim().length < 8) {
      setError('شماره تماس معتبر وارد کنید.');
      return;
    }
    setCallbackSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/panel-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: callbackPhone,
          industrySlug: industrySlug || 'general-workshops',
          isCallbackOnly: true,
          answers: { stoppedAtStep: step, note: callbackNote },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت شماره');
      setCallbackModalOpen(false);
      navigate(`/panels/request/${encodeURIComponent(json.code)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت تماس');
    } finally {
      setCallbackSubmitting(false);
    }
  };

  // Confirmation View
  if (confirmedCode) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-12">
        <div className="ics-card p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#E8F7F1] text-[#1E9E6A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#0B2239]">
            درخواست شما با موفقیت ثبت شد
          </h1>
          <p className="text-[15px] text-[#0F1D2B] leading-relaxed">
            تا ۲۴ ساعت کاری، پیش‌نویس فنی و لیست قطعات را برای شما می‌فرستیم. قبل از ارسال، یک مهندس آن را بررسی می‌کند.
          </p>

          <div className="rounded-[12px] bg-[#EEF1F5] border border-[#E3E8ED] p-4 inline-block">
            <div className="text-[12px] text-[#5A6875]">کد پیگیری پرونده شما</div>
            <div className="text-[22px] font-extrabold text-[#0B2239] font-mono-ltr mt-1">
              {confirmedCode}
            </div>
          </div>

          <p className="text-[13px] text-[#5A6875]">
            لینک پیگیری برای شماره تماس ثبت‌شده پیامک شد.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/track/${encodeURIComponent(confirmedCode)}`}
              className="min-h-[48px] px-6 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[14px] font-bold inline-flex items-center"
            >
              مشاهده صفحه پیگیری درخواست
            </Link>
            <Link
              to="/shop"
              className="min-h-[48px] px-5 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[#0B2239] text-[14px] font-bold inline-flex items-center"
            >
              بازگشت به فروشگاه قطعات
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((step / 6) * 100);

  return (
    <div className="max-w-[960px] mx-auto px-4 py-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: 'تابلو برق', to: '/panels' },
          { label: 'ثبت درخواست تابلو' },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[24px] sm:text-[32px] font-extrabold text-[#0B2239]">
            ثبت سفارش تابلو برق کارخانه
          </h1>
          <p className="text-[14px] text-[#5A6875] mt-1">
            در هر قدم فقط یک سوال ساده؛ هیچ دانش تخصصی برق لازم نیست.
          </p>
        </div>

        {/* Non-technical escape hatch available on every step */}
        <button
          type="button"
          onClick={() => setCallbackModalOpen(true)}
          className="min-h-[44px] px-4 rounded-[12px] border border-[#0B2239] bg-white hover:bg-[#EEF1F5] text-[#0B2239] text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          <span>نمی‌فهمم، با من تماس بگیرید</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="ics-card p-5 mb-6">
        <div className="flex items-center justify-between text-[13px] font-bold text-[#0B2239] mb-2">
          <span className="tabular-nums-fa">
            قدم {formatNumberFa(step)} از ۶
          </span>
          <span className="text-[#5A6875] tabular-nums-fa">
            {formatNumberFa(progressPct)}٪ تکمیل شده
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#EEF1F5] overflow-hidden">
          <div
            className="h-full bg-[#0B2239] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-[12px] bg-[#FDECEC] border border-[#F5B8B8] text-[#D93A3A] text-[14px] font-medium">
          {error}
        </div>
      )}

      <div className="ics-card p-6 sm:p-8">
        {/* Step 1: Industry */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              ۱. کارخانه یا مجموعه شما در چه زمینه‌ای فعالیت می‌کند؟
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {industries.map((ind) => {
                const selected = industrySlug === ind.slug;
                return (
                  <button
                    key={ind.slug}
                    type="button"
                    onClick={() => {
                      setIndustrySlug(ind.slug);
                      setStep(2);
                    }}
                    className={`min-h-[76px] p-3.5 rounded-[12px] border text-right flex flex-col justify-between gap-1.5 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0B2239] text-white border-[#0B2239]'
                        : 'bg-[#F6F7F9] hover:bg-[#EEF1F5] text-[#0F1D2B] border-[#E3E8ED]'
                    }`}
                  >
                    <Factory
                      className={`w-4 h-4 ${selected ? 'text-[#38BDF8]' : 'text-[#0B2239]'}`}
                      aria-hidden="true"
                    />
                    <span className="text-[13px] font-bold">{ind.nameFa}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: What to control */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              ۲. این تابلو قرار است چه بخشی را کنترل یا راه‌اندازی کند؟
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CONTROL_GOALS.map((g) => {
                const selected = goal === g.label;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setGoal(g.label);
                      setStep(3);
                    }}
                    className={`p-4 rounded-[12px] border text-right space-y-1 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#0B2239] text-white border-[#0B2239]'
                        : 'bg-[#F6F7F9] hover:bg-[#EEF1F5] text-[#0F1D2B] border-[#E3E8ED]'
                    }`}
                  >
                    <div className="text-[15px] font-extrabold">{g.label}</div>
                    <div className={`text-[12px] ${selected ? 'text-[#CBD5E1]' : 'text-[#5A6875]'}`}>
                      {g.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Motors repeatable builder */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
                ۳. چند موتور یا دستگاه پرمصرف به این تابلو وصل می‌شود؟
              </h2>
              <p className="text-[13px] text-[#5A6875] mt-1">
                توان روی پلاک موتور را از لیست استاندارد انتخاب کنید (اگر توان‌ها متفاوت است، ردیف جدید اضافه کنید).
              </p>
            </div>

            <div className="space-y-3">
              {motors.map((row, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[12px] font-medium text-[#5A6875] mb-1">
                      تعداد موتور هم‌توان
                    </label>
                    <select
                      value={row.count}
                      onChange={(e) => {
                        const next = [...motors];
                        next[idx] = { ...next[idx], count: Number(e.target.value) };
                        setMotors(next);
                      }}
                      className="ics-input w-full min-h-[44px] px-3 text-[14px] tabular-nums-fa"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {formatNumberFa(n)} دستگاه
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-6">
                    <label className="block text-[12px] font-medium text-[#5A6875] mb-1">
                      توان استاندارد موتور (کیلووات)
                    </label>
                    <select
                      value={row.kw}
                      onChange={(e) => {
                        const next = [...motors];
                        next[idx] = { ...next[idx], kw: Number(e.target.value) };
                        setMotors(next);
                      }}
                      className="ics-input w-full min-h-[44px] px-3 text-[14px] tabular-nums-fa"
                    >
                      {STANDARD_KW_OPTIONS.map((kw) => (
                        <option key={kw} value={kw}>
                          {toPersianDigits(kw)} کیلووات
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    {motors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMotors(motors.filter((_, i) => i !== idx))}
                        aria-label="حذف این ردیف موتور"
                        className="min-w-[44px] min-h-[44px] rounded-[12px] border border-[#E3E8ED] bg-white text-[#D93A3A] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMotors([...motors, { count: 1, kw: 2.2 }])}
              className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[13px] font-bold text-[#0B2239] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>افزودن ردیف موتور با توان دیگر</span>
            </button>
          </div>
        )}

        {/* Step 4: Power Supply */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              ۴. برق ورودی محل نصب تابلو چیست؟
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {POWER_OPTIONS.map((opt) => {
                const selected = powerSupply === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPowerSupply(opt.id);
                      setStep(5);
                    }}
                    className={`min-h-[84px] p-4 rounded-[12px] border text-right font-bold text-[14px] cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#0B2239] text-white border-[#0B2239]'
                        : 'bg-[#F6F7F9] hover:bg-[#EEF1F5] text-[#0F1D2B] border-[#E3E8ED]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Environment */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              ۵. تابلو در چه محیطی نصب می‌شود؟
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ENV_OPTIONS.map((env) => {
                const selected = environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      setEnvironment(env.id);
                      setStep(6);
                    }}
                    className={`p-4 rounded-[12px] border text-right flex items-start gap-3 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#0B2239] text-white border-[#0B2239]'
                        : 'bg-[#F6F7F9] hover:bg-[#EEF1F5] text-[#0F1D2B] border-[#E3E8ED]'
                    }`}
                  >
                    {env.id === 'hazardous_ex' ? (
                      <Flame className="w-5 h-5 text-[#E8730C] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck
                        className={`w-5 h-5 shrink-0 mt-0.5 ${selected ? 'text-[#38BDF8]' : 'text-[#0B2239]'}`}
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <div className="text-[14px] font-extrabold">{env.label}</div>
                      <div className={`text-[12px] mt-0.5 ${selected ? 'text-[#CBD5E1]' : 'text-[#5A6875]'}`}>
                        {env.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 6: Contact & Old Panel Photo */}
        {step === 6 && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
              ۶. شماره تماس برای ارسال پیش‌نویس فنی و لیست قطعات
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1.5">
                  نام یا نام کارخانه (اختیاری)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثلاً: کارخانه صنایع چوب سپهر"
                  className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1.5">
                  شماره موبایل یا تلفن تماس (الزامی)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="ics-input w-full min-h-[44px] px-3.5 text-[14px] tabular-nums-fa"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1.5">
                عکس از تابلوی فعلی یا پلاک دستگاه (اختیاری)
              </label>
              <label className="min-h-[48px] px-4 py-3 rounded-[12px] border border-dashed border-[#8B97A3] bg-[#F6F7F9] hover:bg-[#EEF1F5] flex items-center justify-center gap-2 text-[13px] font-medium text-[#0B2239] cursor-pointer">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{attachmentPreview ? 'تغییر عکس انتخاب‌شده' : 'انتخاب عکس از گوشی یا کامپیوتر'}</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
              {attachmentPreview && (
                <img
                  src={attachmentPreview}
                  alt="پیش‌نمایش عکس کارگاه"
                  className="mt-3 max-h-[160px] rounded-[12px] border border-[#E3E8ED]"
                />
              )}
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1.5">
                توضیح کوتاه تکمیلی (اختیاری)
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="اگر زمان تحویل خاصی مد نظرتان است یا نکته مهمی وجود دارد بنویسید..."
                className="ics-input w-full p-3.5 text-[14px]"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] w-full sm:w-auto px-8 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] disabled:opacity-60 text-white text-[15px] font-bold cursor-pointer"
              >
                {submitting ? 'در حال ثبت درخواست...' : 'ارسال نهایی و دریافت کد پیگیری'}
              </button>
            </div>
          </form>
        )}

        {/* Step Footer Nav */}
        <div className="mt-8 pt-5 border-t border-[#E3E8ED] flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-white text-[13px] font-bold text-[#0F1D2B] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>مرحله قبل</span>
          </button>

          {step < 6 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(6, s + 1))}
              className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] hover:bg-[#133252] text-white text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>ادامه</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Callback Escape Hatch Modal */}
      {callbackModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCallbackSubmit}
            className="bg-white rounded-[16px] border border-[#E3E8ED] max-w-[440px] w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-[18px] font-extrabold text-[#0B2239]">
              تماس مستقیم مهندس برای راهنمایی
            </h3>
            <p className="text-[13px] text-[#5A6875]">
              نیازی به پر کردن گزینه‌های فنی نیست؛ شماره خود را بگذارید تا همکاران ما با شما تماس بگیرند و جزئیات را بپرسند.
            </p>
            <div>
              <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1">
                شماره تماس شما
              </label>
              <input
                type="tel"
                required
                value={callbackPhone}
                onChange={(e) => setCallbackPhone(e.target.value)}
                placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#0F1D2B] mb-1">
                ساعت مناسب یا موضوع کلی (اختیاری)
              </label>
              <input
                type="text"
                value={callbackNote}
                onChange={(e) => setCallbackNote(e.target.value)}
                placeholder="مثلاً: تابلو موتورخانه، تماس عصرها"
                className="ics-input w-full min-h-[44px] px-3.5 text-[14px]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCallbackModalOpen(false)}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] text-[13px] font-medium cursor-pointer"
              >
                بستن
              </button>
              <button
                type="submit"
                disabled={callbackSubmitting}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold cursor-pointer"
              >
                {callbackSubmitting ? 'در حال ثبت...' : 'ثبت درخواست تماس'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
