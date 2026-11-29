import { useEffect, useMemo, useState } from 'react';
import { Send, Search, Clock, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { FACTORY_INDUSTRY_META } from '../data/catalog.ts';
import { generateBomFromConfigurator } from '../lib/bomEngine.ts';
import type {
  CatalogPart,
  FactoryIndustryType,
  GeneratedBomReport,
  PanelApplicationType,
  PanelConfiguratorInput,
  SavedProjectRecord,
} from '../types/automation.ts';
import { BomReportCard } from './BomReportCard.tsx';

interface PanelHubViewProps {
  catalog: CatalogPart[];
  initialIndustry: FactoryIndustryType;
  onProjectSaved: (project: SavedProjectRecord) => void;
}

const INDUSTRY_OPTIONS: FactoryIndustryType[] = [
  'food_pharma',
  'chemical_petro',
  'packaging_line',
  'heavy_steel_cement',
  'water_pump_hvac',
  'general_custom',
];

const APPLICATION_TYPES: Array<{ id: PanelApplicationType; title: string; desc: string }> = [
  {
    id: 'plc_automation',
    title: 'تابلوی کنترل PLC و خط تولید',
    desc: 'برای ماشین‌آلات اتوماتیک، سنسورها، جک‌ها و صفحه نمایش لمسی',
  },
  {
    id: 'motor_vfd',
    title: 'تابلوی راه‌انداز موتور و اینورتر',
    desc: 'کنترل سرعت موتورها، کاهش ضربه مکانیکی و صرفه‌جویی برق',
  },
  {
    id: 'pump_booster',
    title: 'تابلوی پمپ‌خانه و تاسیسات',
    desc: 'کنترل فشار ثابت و نوبت‌دهی خودکار بین پمپ‌ها',
  },
  {
    id: 'power_distribution',
    title: 'تابلوی توزیع و حفاظت اصلی',
    desc: 'تقسیم برق کارخانه با کلیدهای اتوماتیک و حفاظت خط',
  },
];

interface TrackedConsultationResult {
  trackingCode: string;
  status: 'pending_owner_review' | 'approved';
  companyName: string;
  factoryIndustry: FactoryIndustryType;
  factoryProductDesc?: string;
  verifiedReplyFa?: string;
  verifiedArchitectureFa?: string;
  verifiedBomReport?: GeneratedBomReport;
}

export function PanelHubView({
  catalog,
  initialIndustry,
  onProjectSaved,
}: PanelHubViewProps) {
  const [mode, setMode] = useState<'configurator' | 'consultation'>('configurator');

  // Configurator state
  const [form, setForm] = useState<PanelConfiguratorInput>({
    projectTitle: 'تابلوی کنترل خط تولید اختصاصی',
    companyName: '',
    contactPhone: '',
    factoryIndustry: initialIndustry,
    factoryProductDesc: '',
    applicationType: 'plc_automation',
    voltageSystem: '3phase_380v',
    brandPreference: 'Siemens',
    motorCount: 2,
    avgMotorKw: 3.7,
    useVfdForMotors: true,
    digitalInputs: 12,
    digitalOutputs: 8,
    analogInputs: 2,
    hmiSize: '7inch',
    environment:
      initialIndustry === 'food_pharma'
        ? 'washdown_hygienic'
        : initialIndustry === 'chemical_petro'
          ? 'hazardous_atex'
          : 'factory_dust',
    includeEmergencySafety: true,
    notes: '',
  });
  const [customOverrides, setCustomOverrides] = useState<Record<string, number>>({});
  const [removedSkus, setRemovedSkus] = useState<string[]>([]);
  const [submittingConfig, setSubmittingConfig] = useState(false);
  const [configError, setConfigError] = useState('');
  const [submittedConfigCode, setSubmittedConfigCode] = useState('');

  // Consultation Request & Tracking state (Human-in-the-loop)
  const [consName, setConsName] = useState('');
  const [consCompany, setConsCompany] = useState('');
  const [consPhone, setConsPhone] = useState('');
  const [consIndustry, setConsIndustry] = useState<FactoryIndustryType>(initialIndustry);
  const [consProduct, setConsProduct] = useState('');
  const [consMessage, setConsMessage] = useState('');
  const [sendingCons, setSendingCons] = useState(false);
  const [consError, setConsError] = useState('');
  const [createdTrackingCode, setCreatedTrackingCode] = useState('');

  const [trackInput, setTrackInput] = useState('ICS-200');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedResult, setTrackedResult] = useState<TrackedConsultationResult | null>(null);

  useEffect(() => {
    setForm((prev) => ({ ...prev, factoryIndustry: initialIndustry }));
    setConsIndustry(initialIndustry);
  }, [initialIndustry]);

  const baseReport = useMemo(() => generateBomFromConfigurator(form, catalog), [form, catalog]);

  const activeReport: GeneratedBomReport = useMemo(() => {
    const items = baseReport.items
      .filter((item) => !removedSkus.includes(item.sku))
      .map((item) => ({
        ...item,
        quantity: customOverrides[item.sku] ?? item.quantity,
      }));
    return { ...baseReport, items };
  }, [baseReport, customOverrides, removedSkus]);

  const handleUpdateQty = (sku: string, delta: number) => {
    const current = activeReport.items.find((i) => i.sku === sku)?.quantity ?? 1;
    setCustomOverrides((prev) => ({ ...prev, [sku]: Math.max(1, current + delta) }));
  };

  const handleRemoveItem = (sku: string) => {
    setRemovedSkus((prev) => [...prev, sku]);
  };

  const handleSubmitPanelProject = async () => {
    if (!form.companyName.trim() || !form.contactPhone.trim()) {
      setConfigError('لطفاً نام شرکت و شماره تماس را برای ثبت و طراحی EPLAN وارد کنید.');
      return;
    }
    setSubmittingConfig(true);
    setConfigError('');
    try {
      const resp = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'customer_configurator',
          companyName: form.companyName.trim(),
          factoryIndustry: form.factoryIndustry,
          factoryProductDesc: form.factoryProductDesc.trim(),
          contactName: 'مالک / مدیر کارخانه',
          contactPhone: form.contactPhone.trim(),
          projectTitle: form.projectTitle.trim() || 'تابلوی اختصاصی',
          report: activeReport,
          configData: form,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در ثبت پروژه');
      setSubmittedConfigCode(data.project.projectCode);
      onProjectSaved(data.project);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'خطای ارتباط با سرور');
    } finally {
      setSubmittingConfig(false);
    }
  };

  const handleSendConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consCompany.trim() || !consPhone.trim() || !consMessage.trim()) {
      setConsError('نام شرکت، شماره تماس و توضیح نیاز خط تولید الزامی است.');
      return;
    }
    setSendingCons(true);
    setConsError('');
    setCreatedTrackingCode('');
    try {
      const resp = await fetch('/api/consultations/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: consName.trim(),
          companyName: consCompany.trim(),
          contactPhone: consPhone.trim(),
          factoryIndustry: consIndustry,
          factoryProductDesc: consProduct.trim(),
          customerMessage: consMessage.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در ثبت مشاوره');
      setCreatedTrackingCode(data.trackingCode);
      setTrackInput(data.trackingCode);
      setConsMessage('');
    } catch (err) {
      setConsError(err instanceof Error ? err.message : 'خطا در ثبت درخواست');
    } finally {
      setSendingCons(false);
    }
  };

  const handleLookupTracking = async (codeToLookup?: string) => {
    const code = (codeToLookup ?? trackInput).trim();
    if (!code) return;
    setTrackingLoading(true);
    setTrackError('');
    try {
      const resp = await fetch(`/api/consultations/track/${encodeURIComponent(code)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'کد پیگیری یافت نشد');
      setTrackedResult(data);
    } catch (err) {
      setTrackedResult(null);
      setTrackError(err instanceof Error ? err.message : 'خطا در استعلام');
    } finally {
      setTrackingLoading(false);
    }
  };

  const selectedIndustryMeta = FACTORY_INDUSTRY_META[form.factoryIndustry];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 no-print">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#0284C7]">مرکز طراحی مهندسی ICS</div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            طراحی تابلوی اختصاصی کارخانه و مشاوره مهندسی تاییدشده
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            نوع کارخانه خود را مشخص کنید تا یا به‌صورت آنی لیست تجهیزات (BOM) را دریافت کنید، یا درخواست مشاوره بفرستید تا پس از بررسی و تایید مدیر فنی به دست شما برسد.
          </p>
        </div>

        {/* Clean Segmented Mode Switcher */}
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setMode('configurator')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'configurator'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ساخت خودکار BOM تابلو
          </button>
          <button
            type="button"
            onClick={() => setMode('consultation')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'consultation'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            مشاوره با تایید مدیر و پیگیری
          </button>
        </div>
      </div>

      {mode === 'configurator' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Configurator Form */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6 no-print">
            {/* 1. Industry Selection */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">۱. نوع کارخانه و محصول تولیدی</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">حوزه صنعت کارخانه *</label>
                <select
                  value={form.factoryIndustry}
                  onChange={(e) => {
                    const ind = e.target.value as FactoryIndustryType;
                    setCustomOverrides({});
                    setRemovedSkus([]);
                    setForm({
                      ...form,
                      factoryIndustry: ind,
                      environment:
                        ind === 'food_pharma'
                          ? 'washdown_hygienic'
                          : ind === 'chemical_petro'
                            ? 'hazardous_atex'
                            : 'factory_dust',
                    });
                  }}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {INDUSTRY_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {FACTORY_INDUSTRY_META[k].labelFa}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {selectedIndustryMeta.descFa}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  محصول یا خط تولید دقیق شما چیست؟
                </label>
                <input
                  type="text"
                  value={form.factoryProductDesc}
                  onChange={(e) => setForm({ ...form, factoryProductDesc: e.target.value })}
                  placeholder="مثلاً: تولید آبمیوه، خط رزین صنعتی، سنگ‌بری یا بسته‌بندی"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* 2. Company & Contact */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">۲. مشخصات کارفرما</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">نام کارخانه / شرکت *</label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="نام شرکت..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">شماره تماس *</label>
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="0912..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">عنوان پروژه</label>
                <input
                  type="text"
                  value={form.projectTitle}
                  onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* 3. Panel Type */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">۳. نوع تابلوی مورد نیاز</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {APPLICATION_TYPES.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setCustomOverrides({});
                      setRemovedSkus([]);
                      setForm({ ...form, applicationType: app.id });
                    }}
                    className={`text-right p-3 rounded-lg border transition-colors cursor-pointer ${
                      form.applicationType === app.id
                        ? 'border-[#0284C7] bg-sky-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{app.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{app.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Power & Signals */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">۴. موتورها و سنسورها</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">تعداد موتورها</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={form.motorCount}
                    onChange={(e) => setForm({ ...form, motorCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">توان متوسط موتور (kW)</label>
                  <input
                    type="number"
                    min={0.5}
                    max={45}
                    step={0.5}
                    value={form.avgMotorKw}
                    onChange={(e) => setForm({ ...form, avgMotorKw: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">سنسور (DI)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.digitalInputs}
                    onChange={(e) => setForm({ ...form, digitalInputs: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">شیر/رله (DO)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.digitalOutputs}
                    onChange={(e) => setForm({ ...form, digitalOutputs: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">دما/فشار (AI)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.analogInputs}
                    onChange={(e) => setForm({ ...form, analogInputs: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">برند تجهیزات</label>
                  <select
                    value={form.brandPreference}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        brandPreference: e.target.value as PanelConfiguratorInput['brandPreference'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Siemens">زیمنس (Siemens)</option>
                    <option value="Delta">دلتا (Delta)</option>
                    <option value="Mixed_Economic">ترکیبی مهندسی</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">صفحه نمایش (HMI)</label>
                  <select
                    value={form.hmiSize}
                    onChange={(e) =>
                      setForm({ ...form, hmiSize: e.target.value as PanelConfiguratorInput['hmiSize'] })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="none">بدون نمایشگر</option>
                    <option value="7inch">لمسی ۷ اینچ</option>
                    <option value="10inch">لمسی ۱۰ اینچ</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.useVfdForMotors}
                  onChange={(e) => setForm({ ...form, useVfdForMotors: e.target.checked })}
                />
                <span>کنترل دور موتورها با اینورتر (VFD) برای کاهش مصرف برق و استارت نرم</span>
              </label>
            </div>

            {configError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                {configError}
              </div>
            )}
          </div>

          {/* Live BOM */}
          <div className="lg:col-span-7">
            <BomReportCard
              projectTitle={form.projectTitle}
              companyName={form.companyName}
              report={activeReport}
              onUpdateItemQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onSubmitToEplan={handleSubmitPanelProject}
              submitting={submittingConfig}
              submittedCode={submittedConfigCode}
            />
          </div>
        </div>
      ) : (
        /* Human-in-the-loop Consultation & Tracking Mode */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submit New Request */}
          <form
            onSubmit={handleSendConsultation}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 no-print"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">ثبت درخواست مشاوره تخصصی</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                نیاز کارخانه خود را بنویسید. سیستم هوشمند پیش‌نویس فنی را برای مهندس ارشد ICS آماده می‌کند و پاسخ فقط پس از <strong>بررسی و تایید نهایی مدیر مجموعه</strong> به دست شما می‌رسد.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نام و نام خانوادگی</label>
                <input
                  type="text"
                  value={consName}
                  onChange={(e) => setConsName(e.target.value)}
                  placeholder="آقای / خانم..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نام کارخانه / شرکت *</label>
                <input
                  type="text"
                  value={consCompany}
                  onChange={(e) => setConsCompany(e.target.value)}
                  placeholder="نام کارخانه..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">شماره تماس *</label>
                <input
                  type="tel"
                  value={consPhone}
                  onChange={(e) => setConsPhone(e.target.value)}
                  placeholder="0912..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نوع کارخانه *</label>
                <select
                  value={consIndustry}
                  onChange={(e) => setConsIndustry(e.target.value as FactoryIndustryType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {INDUSTRY_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {FACTORY_INDUSTRY_META[k].labelFa}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                کارخانه شما دقیقاً چه محصولی تولید می‌کند؟
              </label>
              <input
                type="text"
                value={consProduct}
                onChange={(e) => setConsProduct(e.target.value)}
                placeholder="مثلاً: رنگ صنعتی، لبنیات، پروفیل آلومینیوم، بسته‌بندی دارو..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                شرح دستگاه، موتورها یا هدفی که می‌خواهید *
              </label>
              <textarea
                rows={4}
                value={consMessage}
                onChange={(e) => setConsMessage(e.target.value)}
                placeholder="به زبان ساده توضیح دهید دستگاه شما چه کاری انجام می‌دهد و چه تجهیزات یا کنترل‌هایی لازم دارید..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg resize-none"
                required
              />
            </div>

            {consError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{consError}</span>
              </div>
            )}

            {createdTrackingCode && (
              <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Clock className="w-4 h-4 text-[#0284C7]" />
                  <span>درخواست شما با کد پیگیری {createdTrackingCode} ثبت و برای بررسی مدیر ارسال شد</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  پیش‌نویس فنی جهت بازبینی به پنل مدیریت ارسال شده است. پس از تایید مدیر، پاسخ نهایی و BOM را با کد{' '}
                  <strong className="font-mono">{createdTrackingCode}</strong> در کادر روبرو مشاهده خواهید کرد.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={sendingCons}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {sendingCons ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال ثبت و آماده‌سازی پیش‌نویس مهندسی...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>ارسال درخواست برای بررسی و تایید مهندس ICS</span>
                </>
              )}
            </button>
          </form>

          {/* Tracking Lookup & Verified Answer Display */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">پیگیری پاسخ تاییدشده و لیست BOM</h2>
                <p className="text-xs text-slate-500">
                  کد پیگیری خود را وارد کنید (نمونه تاییدشده آماده برای مشاهده: <span className="font-mono">ICS-200</span>)
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder="مثلاً ICS-200"
                  className="flex-1 px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => handleLookupTracking()}
                  disabled={trackingLoading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0284C7] hover:bg-sky-700 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  <span>استعلام کد</span>
                </button>
              </div>

              {trackError && <p className="text-xs text-rose-600">{trackError}</p>}
            </div>

            {trackedResult && trackedResult.status === 'pending_owner_review' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                  <Clock className="w-4 h-4 text-amber-700" />
                  <span>کد {trackedResult.trackingCode} — در انتظار بررسی و تایید مدیر فنی</span>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed">
                  درخواست کارخانه «{trackedResult.companyName}» دریافت شده و پیش‌نویس مهندسی در کارتابل مدیر مجموعه در حال بررسی است تا پس از تایید نهایی برای شما منتشر شود.
                </p>
              </div>
            )}

            {trackedResult && trackedResult.status === 'approved' && (
              <div className="space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                    <span>پاسخ رسمی و تاییدشده توسط مهندسی ICS ({trackedResult.trackingCode})</span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">{trackedResult.verifiedReplyFa}</p>
                  {trackedResult.verifiedArchitectureFa && (
                    <div className="p-3 bg-white border border-emerald-200 rounded-lg text-xs text-slate-700">
                      <strong>معماری تاییدشده تابلو: </strong>
                      {trackedResult.verifiedArchitectureFa}
                    </div>
                  )}
                </div>

                {trackedResult.verifiedBomReport && (
                  <BomReportCard
                    projectTitle={`BOM تاییدشده (${trackedResult.trackingCode})`}
                    companyName={trackedResult.companyName}
                    report={trackedResult.verifiedBomReport}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
