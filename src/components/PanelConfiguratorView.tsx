import { useEffect, useMemo, useState } from 'react';
import { generateBomFromConfigurator } from '../lib/bomEngine.ts';
import type {
  GeneratedBomReport,
  PanelApplicationType,
  PanelConfiguratorInput,
  SavedProjectRecord,
} from '../types/automation.ts';
import { BomReportCard } from './BomReportCard.tsx';

interface PanelConfiguratorViewProps {
  externalReport: GeneratedBomReport | null;
  externalTitle?: string;
  onClearExternalReport: () => void;
  onProjectSaved: (project: SavedProjectRecord) => void;
}

const DEFAULT_CONFIG: PanelConfiguratorInput = {
  projectTitle: 'تابلوی کنترل خط تولید جدید',
  companyName: '',
  contactPhone: '',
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
  environment: 'factory_dust',
  includeEmergencySafety: true,
  notes: '',
};

const APPLICATION_TYPES: Array<{ id: PanelApplicationType; title: string; desc: string }> = [
  {
    id: 'plc_automation',
    title: 'تابلوی کنترل PLC و خط تولید',
    desc: 'برای دستگاه‌های اتوماتیک، سنسورها، جک‌های بادی و نمایشگر لمسی',
  },
  {
    id: 'motor_vfd',
    title: 'تابلوی راه‌انداز موتور و اینورتر',
    desc: 'برای کنترل سرعت موتورها، کاهش ضربه مکانیکی و صرفه‌جویی برق',
  },
  {
    id: 'pump_booster',
    title: 'تابلوی پمپ‌خانه و بوسترپمپ',
    desc: 'کنترل فشار ثابت و نوبت‌دهی بین پمپ‌های صنعتی',
  },
  {
    id: 'power_distribution',
    title: 'تابلوی توزیع برق و حفاظت اصلی',
    desc: 'تقسیم برق کارگاه با کلیدهای اتوماتیک و مینیاتوری بدون نیاز به PLC',
  },
];

export function PanelConfiguratorView({
  externalReport,
  externalTitle,
  onClearExternalReport,
  onProjectSaved,
}: PanelConfiguratorViewProps) {
  const [form, setForm] = useState<PanelConfiguratorInput>(DEFAULT_CONFIG);
  const [customOverrides, setCustomOverrides] = useState<Record<string, number>>({});
  const [removedSkus, setRemovedSkus] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedCode, setSubmittedCode] = useState('');

  useEffect(() => {
    if (externalTitle) {
      setForm((prev) => ({ ...prev, projectTitle: externalTitle }));
    }
  }, [externalTitle]);

  const baseReport = useMemo(() => {
    if (externalReport) return externalReport;
    return generateBomFromConfigurator(form);
  }, [externalReport, form]);

  const activeReport: GeneratedBomReport = useMemo(() => {
    const updatedItems = baseReport.items
      .filter((item) => !removedSkus.includes(item.sku))
      .map((item) => {
        const qty = customOverrides[item.sku] ?? item.quantity;
        return {
          ...item,
          quantity: qty,
          totalPriceToman: qty * item.unitPriceToman,
        };
      });
    const subtotalToman = updatedItems.reduce((s, i) => s + i.totalPriceToman, 0);
    const assemblyAndEplanFeeToman = Math.round(subtotalToman * 0.14);
    return {
      ...baseReport,
      items: updatedItems,
      subtotalToman,
      assemblyAndEplanFeeToman,
      grandTotalToman: subtotalToman + assemblyAndEplanFeeToman,
    };
  }, [baseReport, customOverrides, removedSkus]);

  const handleUpdateQty = (sku: string, delta: number) => {
    const current = activeReport.items.find((i) => i.sku === sku)?.quantity ?? 1;
    const next = Math.max(1, current + delta);
    setCustomOverrides((prev) => ({ ...prev, [sku]: next }));
  };

  const handleRemoveItem = (sku: string) => {
    setRemovedSkus((prev) => [...prev, sku]);
  };

  const resetAdjustments = () => {
    setCustomOverrides({});
    setRemovedSkus([]);
    setSubmittedCode('');
    if (externalReport) onClearExternalReport();
  };

  const handleSubmitProject = async () => {
    if (!form.companyName.trim() || !form.contactPhone.trim()) {
      setErrorMsg('برای ثبت و ارسال به تیم EPLAN، لطفاً نام شرکت و شماره تماس را در فرم مشخصات وارد کنید.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: externalReport ? 'ai_consultant' : 'customer_configurator',
          companyName: form.companyName.trim(),
          contactName: 'سفارش آنلاین کارفرما',
          contactPhone: form.contactPhone.trim(),
          projectTitle: form.projectTitle.trim() || 'تابلوی سفارشی',
          report: activeReport,
          configData: form,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در ثبت پروژه');
      setSubmittedCode(data.project.projectCode);
      onProjectSaved(data.project);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطای ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#0284C7]">طراحی سریع بدون نیاز به دانش فنی</div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            پیکربندی تابلوی برق و صدور خودکار BOM
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            مشخصات دستگاه یا خط تولید خود را انتخاب کنید؛ سیستم به‌صورت آنی لیست کامل تجهیزات، برآورد هزینه و اطلاعات طراحی EPLAN را می‌سازد.
          </p>
        </div>

        {externalReport && (
          <button
            type="button"
            onClick={resetAdjustments}
            className="px-4 py-2 text-xs font-medium text-[#0284C7] bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer"
          >
            بازگشت به حالت پیکربندی دستی
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form Controls (RTL right side) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6 no-print">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">۱. مشخصات کارفرما و پروژه</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  نام شرکت یا کارخانه *
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="مثلاً: کارخانه صنایع بسته‌بندی پارس"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">شماره تماس *</label>
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="0912..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">عنوان تابلو</label>
                  <input
                    type="text"
                    value={form.projectTitle}
                    onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
            </div>
          </div>

          {!externalReport && (
            <>
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900">۲. نوع کاربری تابلو</h2>
                <div className="space-y-2">
                  {APPLICATION_TYPES.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        resetAdjustments();
                        setForm({ ...form, applicationType: app.id });
                      }}
                      className={`w-full text-right p-3 rounded-lg border transition-colors cursor-pointer ${
                        form.applicationType === app.id
                          ? 'border-[#0284C7] bg-sky-50/60'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">{app.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{app.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900">۳. برق ورودی، موتورها و برند</h2>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">برق کارخانه</label>
                    <select
                      value={form.voltageSystem}
                      onChange={(e) =>
                        setForm({ ...form, voltageSystem: e.target.value as PanelConfiguratorInput['voltageSystem'] })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="3phase_380v">سه‌فاز ۳۸۰ ولت</option>
                      <option value="1phase_220v">تک‌فاز ۲۲۰ ولت</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">برند اصلی تجهیزات</label>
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
                      <option value="Siemens">زیمنس (رده ممتاز اروپایی)</option>
                      <option value="Delta">دلتا (اقتصادی و مطمئن)</option>
                      <option value="Mixed_Economic">ترکیبی مهندسی</option>
                    </select>
                  </div>
                </div>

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
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      توان متوسط هر موتور (kW)
                    </label>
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

                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.useVfdForMotors}
                    onChange={(e) => setForm({ ...form, useVfdForMotors: e.target.checked })}
                    className="mt-1"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-800">استفاده از اینورتر (کنترل دور نرم موتور)</div>
                    <div className="text-slate-500">باعث نرمی استارت، کاهش خرابی مکانیکی و کاهش مصرف برق می‌شود</div>
                  </div>
                </label>
              </div>

              {form.applicationType !== 'power_distribution' && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h2 className="text-base font-bold text-slate-900">۴. سنسورها و صفحه نمایش اپراتور</h2>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        تعداد سنسور/شستی
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={64}
                        value={form.digitalInputs}
                        onChange={(e) => setForm({ ...form, digitalInputs: Number(e.target.value) })}
                        className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        تعداد شیر برقی/رله
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={64}
                        value={form.digitalOutputs}
                        onChange={(e) => setForm({ ...form, digitalOutputs: Number(e.target.value) })}
                        className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        سنسور دما/فشار
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={16}
                        value={form.analogInputs}
                        onChange={(e) => setForm({ ...form, analogInputs: Number(e.target.value) })}
                        className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">نمایشگر لمسی (HMI)</label>
                      <select
                        value={form.hmiSize}
                        onChange={(e) =>
                          setForm({ ...form, hmiSize: e.target.value as PanelConfiguratorInput['hmiSize'] })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="none">بدون نمایشگر (فقط کلید و لامپ)</option>
                        <option value="7inch">نمایشگر لمسی ۷ اینچ</option>
                        <option value="10inch">نمایشگر لمسی ۱۰ اینچ عریض</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">محیط نصب تابلو</label>
                      <select
                        value={form.environment}
                        onChange={(e) =>
                          setForm({ ...form, environment: e.target.value as PanelConfiguratorInput['environment'] })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="indoor_clean">اتاق کنترل تمیز</option>
                        <option value="factory_dust">سوله صنعتی (دارای گردوغبار)</option>
                        <option value="outdoor_humid">فضای باز یا مرطوب (IP65)</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.includeEmergencySafety}
                      onChange={(e) => setForm({ ...form, includeEmergencySafety: e.target.checked })}
                    />
                    <span>شامل سیستم ایمنی توقف اضطراری (Safety Relay + Emergency Stop)</span>
                  </label>
                </div>
              )}
            </>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Right Live Auto-BOM Report */}
        <div className="lg:col-span-7">
          <BomReportCard
            projectTitle={form.projectTitle}
            companyName={form.companyName}
            report={activeReport}
            onUpdateItemQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onSubmitToEplan={handleSubmitProject}
            submitting={submitting}
            submittedCode={submittedCode}
          />
        </div>
      </div>
    </div>
  );
}
