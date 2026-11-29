import { useState } from 'react';
import { Plus, Trash2, Calculator, Loader2, AlertCircle } from 'lucide-react';
import { FACTORY_INDUSTRY_META } from '../data/catalog.ts';
import type {
  FactoryIndustryType,
  GeneratedBomReport,
  SavedProjectRecord,
  TechnicianMotorEntry,
  TechnicianSurveyInput,
} from '../types/automation.ts';
import { BomReportCard } from './BomReportCard.tsx';

interface TechnicianPortalViewProps {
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

const INITIAL_SURVEY: TechnicianSurveyInput = {
  technicianName: '',
  visitDate: '1405/09/09',
  companyName: '',
  factoryIndustry: 'packaging_line',
  factoryProductDesc: '',
  factoryContactName: '',
  factoryPhone: '',
  cityAndAddress: '',
  mainsVoltage: '3phase_380v',
  existingMainFuseA: 63,
  earthingAvailable: 'yes_tn_s',
  ambientTempC: 32,
  environmentType: 'factory_dust',
  maxCabinetWidthCm: 100,
  maxCabinetHeightCm: 180,
  cableEntryDirection: 'bottom',
  motors: [
    { label: 'موتور نوار نقاله اصلی', powerKw: 3.7, startMethod: 'vfd', quantity: 1 },
    { label: 'پمپ سیرکوله', powerKw: 2.2, startMethod: 'dol', quantity: 1 },
  ],
  sensorCountDI: 12,
  valveOrRelayCountDO: 8,
  analogTransmitterCount: 1,
  hmiSize: '7inch',
  brandPreference: 'Delta',
  fieldNotes: '',
};

export function TechnicianPortalView({ onProjectSaved }: TechnicianPortalViewProps) {
  const [survey, setSurvey] = useState<TechnicianSurveyInput>(INITIAL_SURVEY);
  const [includeAiReview, setIncludeAiReview] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiWarning, setAiWarning] = useState('');
  const [report, setReport] = useState<GeneratedBomReport | null>(null);
  const [aiNotesFa, setAiNotesFa] = useState<string | undefined>(undefined);
  const [submittedCode, setSubmittedCode] = useState('');

  const addMotorRow = () => {
    setSurvey({
      ...survey,
      motors: [...survey.motors, { label: '', powerKw: 3.7, startMethod: 'dol', quantity: 1 }],
    });
  };

  const updateMotor = (idx: number, patch: Partial<TechnicianMotorEntry>) => {
    const next = survey.motors.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    setSurvey({ ...survey, motors: next });
  };

  const removeMotor = (idx: number) => {
    setSurvey({ ...survey, motors: survey.motors.filter((_, i) => i !== idx) });
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!survey.technicianName.trim() || !survey.companyName.trim()) {
      setErrorMsg('نام کارشناس بازدیدکننده و نام شرکت مشتری الزامی است.');
      return;
    }

    setAnalyzing(true);
    setErrorMsg('');
    setAiWarning('');
    setSubmittedCode('');

    try {
      const resp = await fetch('/api/technician/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ survey, includeAiReview }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در پردازش داده‌ها');

      setReport(data.report);
      setAiNotesFa(data.aiEngineeringNotesFa);
      if (data.aiWarning) setAiWarning(data.aiWarning);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در پردازش اطلاعات بازدید');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveSurveyProject = async () => {
    if (!report) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'technician_survey',
          companyName: survey.companyName.trim(),
          factoryIndustry: survey.factoryIndustry,
          factoryProductDesc: survey.factoryProductDesc.trim(),
          contactName: survey.factoryContactName.trim() || 'نماینده کارخانه',
          contactPhone: survey.factoryPhone.trim() || '-',
          projectTitle: `بازدید فنی کارخانه ${survey.companyName.trim()}`,
          report,
          surveyData: survey,
          aiEngineeringNotesFa: aiNotesFa,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در ذخیره گزارش بازدید');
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
      <div className="space-y-2 no-print">
        <div className="text-xs font-medium text-[#0284C7]">سامانه میدانی اعزام تکنسین ICS</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          ثبت داده‌های بازدید کارشناس و پردازش خودکار مهندسی
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          اپراتور یا تکنسین اعزامی به کارخانه اطلاعات برق محل، نوع صنعت، موتورها و شرایط محیطی را ثبت می‌کند؛ سامانه بلافاصله خطاهای کارگاه را بررسی و گزارش فنی + BOM دقیق (بدون قیمت) را برای طراحی EPLAN صادر می‌کند.
        </p>
      </div>

      <form onSubmit={handleAnalyze} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8 no-print">
        {/* Section 1: Visit, Industry & Client */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-900">۱. اطلاعات بازدید، نوع کارخانه و کارفرما</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نام کارشناس / تکنسین *</label>
              <input
                type="text"
                value={survey.technicianName}
                onChange={(e) => setSurvey({ ...survey, technicianName: e.target.value })}
                placeholder="مثلاً: مهندس محمدی"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نام شرکت / کارخانه *</label>
              <input
                type="text"
                value={survey.companyName}
                onChange={(e) => setSurvey({ ...survey, companyName: e.target.value })}
                placeholder="نام کارخانه مشتری"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نوع صنعت کارخانه</label>
              <select
                value={survey.factoryIndustry}
                onChange={(e) =>
                  setSurvey({ ...survey, factoryIndustry: e.target.value as FactoryIndustryType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {INDUSTRY_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {FACTORY_INDUSTRY_META[k].labelFa}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">محصول تولیدی کارخانه</label>
              <input
                type="text"
                value={survey.factoryProductDesc}
                onChange={(e) => setSurvey({ ...survey, factoryProductDesc: e.target.value })}
                placeholder="مثلاً: رنگ و رزین / لبنیات / سنگ"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">رابط فنی کارخانه</label>
              <input
                type="text"
                value={survey.factoryContactName}
                onChange={(e) => setSurvey({ ...survey, factoryContactName: e.target.value })}
                placeholder="آقای / خانم ..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">شماره تماس کارخانه</label>
              <input
                type="tel"
                value={survey.factoryPhone}
                onChange={(e) => setSurvey({ ...survey, factoryPhone: e.target.value })}
                placeholder="0912..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Electrical Site Conditions */}
        <div className="space-y-4 pt-6 border-t border-slate-200">
          <h2 className="text-base font-bold text-slate-900">۲. وضعیت برق کارگاه، ارت و شرایط محیطی</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">شبکه برق ورودی</label>
              <select
                value={survey.mainsVoltage}
                onChange={(e) =>
                  setSurvey({ ...survey, mainsVoltage: e.target.value as TechnicianSurveyInput['mainsVoltage'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="3phase_380v">سه‌فاز ۳۸۰ ولت</option>
                <option value="1phase_220v">تک‌فاز ۲۲۰ ولت</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">فیوز اصلی فعلی کارگاه (آمپر)</label>
              <input
                type="number"
                min={0}
                value={survey.existingMainFuseA}
                onChange={(e) => setSurvey({ ...survey, existingMainFuseA: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">وضعیت سیستم ارت (Earthing)</label>
              <select
                value={survey.earthingAvailable}
                onChange={(e) =>
                  setSurvey({
                    ...survey,
                    earthingAvailable: e.target.value as TechnicianSurveyInput['earthingAvailable'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="yes_tn_s">دارای ارت استاندارد (TN-S)</option>
                <option value="yes_tt">دارای ارت مجزا (TT)</option>
                <option value="no_needs_earth">فاقد چاه ارت (نیازمند اجرا)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">دمای محیط سوله (°C)</label>
              <input
                type="number"
                min={-10}
                max={65}
                value={survey.ambientTempC}
                onChange={(e) => setSurvey({ ...survey, ambientTempC: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نوع محیط نصب</label>
              <select
                value={survey.environmentType}
                onChange={(e) =>
                  setSurvey({
                    ...survey,
                    environmentType: e.target.value as TechnicianSurveyInput['environmentType'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="indoor_clean">اتاق برق تمیز</option>
                <option value="factory_dust">سوله دارای گردوغبار</option>
                <option value="washdown_hygienic">محیط شستشوی مداوم (غذایی)</option>
                <option value="hazardous_atex">دارای بخارات شیمیایی (ATEX)</option>
                <option value="outdoor_humid">فضای باز یا مرطوب</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">حداکثر عرض فضای نصب (cm)</label>
              <input
                type="number"
                min={30}
                value={survey.maxCabinetWidthCm}
                onChange={(e) => setSurvey({ ...survey, maxCabinetWidthCm: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">حداکثر ارتفاع فضای نصب (cm)</label>
              <input
                type="number"
                min={40}
                value={survey.maxCabinetHeightCm}
                onChange={(e) => setSurvey({ ...survey, maxCabinetHeightCm: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">جهت ورود کابل‌ها</label>
              <select
                value={survey.cableEntryDirection}
                onChange={(e) =>
                  setSurvey({
                    ...survey,
                    cableEntryDirection: e.target.value as TechnicianSurveyInput['cableEntryDirection'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="bottom">از کف تابلو (Bottom Entry)</option>
                <option value="top">از سقف تابلو (Top Entry)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Motors & Loads */}
        <div className="space-y-4 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-slate-900">۳. لیست موتورها و بارهای قدرت برداشت‌شده</h2>
            <button
              type="button"
              onClick={addMotorRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0284C7] bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن موتور جدید</span>
            </button>
          </div>

          <div className="space-y-3">
            {survey.motors.map((m, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[11px] text-slate-600 mb-1">نام موتور / بخش</label>
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => updateMotor(idx, { label: e.target.value })}
                    placeholder="مثلاً میکسر اصلی"
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-600 mb-1">توان (kW)</label>
                  <input
                    type="number"
                    min={0.3}
                    step={0.1}
                    value={m.powerKw}
                    onChange={(e) => updateMotor(idx, { powerKw: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-slate-600 mb-1">نوع راه‌اندازی</label>
                  <select
                    value={m.startMethod}
                    onChange={(e) =>
                      updateMotor(idx, { startMethod: e.target.value as TechnicianMotorEntry['startMethod'] })
                    }
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                  >
                    <option value="vfd">اینورتر (درایو)</option>
                    <option value="dol">مستقیم (کنتاکتور)</option>
                    <option value="star_delta">ستاره-مثلث</option>
                    <option value="soft_starter">سافت استارتر</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-600 mb-1">تعداد</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={m.quantity}
                    onChange={(e) => updateMotor(idx, { quantity: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeMotor(idx)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                    aria-label="حذف موتور"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: I/O, HMI & Field Notes */}
        <div className="space-y-4 pt-6 border-t border-slate-200">
          <h2 className="text-base font-bold text-slate-900">۴. تعداد سیگنال‌ها، نمایشگر و یادداشت میدانی</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">سنسور و کلید (DI)</label>
              <input
                type="number"
                min={0}
                value={survey.sensorCountDI}
                onChange={(e) => setSurvey({ ...survey, sensorCountDI: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">شیر و رله (DO)</label>
              <input
                type="number"
                min={0}
                value={survey.valveOrRelayCountDO}
                onChange={(e) => setSurvey({ ...survey, valveOrRelayCountDO: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">آنالوگ (AI)</label>
              <input
                type="number"
                min={0}
                value={survey.analogTransmitterCount}
                onChange={(e) => setSurvey({ ...survey, analogTransmitterCount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نمایشگر HMI</label>
              <select
                value={survey.hmiSize}
                onChange={(e) =>
                  setSurvey({ ...survey, hmiSize: e.target.value as TechnicianSurveyInput['hmiSize'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="none">ندارد</option>
                <option value="7inch">۷ اینچ</option>
                <option value="10inch">۱۰ اینچ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">برند PLC</label>
              <select
                value={survey.brandPreference}
                onChange={(e) =>
                  setSurvey({
                    ...survey,
                    brandPreference: e.target.value as TechnicianSurveyInput['brandPreference'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Siemens">زیمنس</option>
                <option value="Delta">دلتا</option>
                <option value="Mixed_Economic">ترکیبی</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              گزارش مشاهدات میدانی تکنسین
            </label>
            <textarea
              rows={3}
              value={survey.fieldNotes}
              onChange={(e) => setSurvey({ ...survey, fieldNotes: e.target.value })}
              placeholder="مشاهدات خود را وارد کنید تا در گزارش EPLAN لحاظ شود..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAiReview}
                onChange={(e) => setIncludeAiReview(e.target.checked)}
              />
              <span>دریافت جمع‌بندی مهندسی هوشمند برای طراح EPLAN</span>
            </label>

            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال پردازش و اعتبارسنجی...</span>
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4" />
                  <span>پردازش داده‌ها و صدور گزارش فنی و BOM</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-sm text-rose-800 no-print">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {aiWarning && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 no-print">
          {aiWarning}
        </div>
      )}

      {report && (
        <BomReportCard
          projectTitle={`بازدید فنی کارخانه ${survey.companyName}`}
          companyName={survey.companyName}
          report={report}
          aiNotesFa={aiNotesFa}
          onSubmitToEplan={handleSaveSurveyProject}
          submitting={submitting}
          submittedCode={submittedCode}
          submitLabel="ذخیره نهایی در سامانه و ارجاع به EPLAN"
        />
      )}
    </div>
  );
}
