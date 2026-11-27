import { FileSpreadsheet, Printer, Send, AlertTriangle, CheckCircle2, Plus, Minus, Trash2 } from 'lucide-react';
import { exportBomToCsv, formatNumberFa, formatToman } from '../lib/formatters.ts';
import type { GeneratedBomReport } from '../types/automation.ts';

interface BomReportCardProps {
  projectTitle: string;
  companyName: string;
  report: GeneratedBomReport;
  aiNotesFa?: string;
  onUpdateItemQty?: (sku: string, delta: number) => void;
  onRemoveItem?: (sku: string) => void;
  onSubmitToEplan?: () => void;
  submitting?: boolean;
  submittedCode?: string;
  submitLabel?: string;
}

export function BomReportCard({
  projectTitle,
  companyName,
  report,
  aiNotesFa,
  onUpdateItemQty,
  onRemoveItem,
  onSubmitToEplan,
  submitting = false,
  submittedCode = '',
  submitLabel = 'ثبت و ارسال برای طراحی EPLAN',
}: BomReportCardProps) {
  const { calculations } = report;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden space-y-6 p-6 sm:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#0284C7]">گزارش فنی و لیست خودکار قطعات (BOM)</div>
          <h2 className="text-xl font-bold text-slate-900">{projectTitle || 'تابلوی برق سفارشی'}</h2>
          {companyName && (
            <div className="text-xs text-slate-500">کارفرما: {companyName}</div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportBomToCsv(projectTitle, companyName, report)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>خروجی اکسل (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>چاپ / PDF</span>
          </button>

          {onSubmitToEplan && (
            <button
              type="button"
              onClick={onSubmitToEplan}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'در حال ثبت...' : submitLabel}</span>
            </button>
          )}
        </div>
      </div>

      {submittedCode && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-sm text-emerald-900 no-print">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            پروژه با کد رهگیری <strong className="font-mono">{submittedCode}</strong> در سامانه ثبت و برای تیم طراحی EPLAN ارسال شد.
          </div>
        </div>
      )}

      {/* Key Electrical Specs Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs text-slate-500">توان و جریان برآوردی</div>
          <div className="text-base font-bold text-slate-900 tabular-nums" dir="ltr">
            {calculations.totalPowerKw} kW · {calculations.estimatedCurrentA} A
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-slate-500">کلید اصلی و کابل ورودی</div>
          <div className="text-base font-bold text-slate-900 tabular-nums" dir="ltr">
            {calculations.recommendedMainBreakerA} A · {calculations.mainCableCrossSectionMm2} mm²
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-slate-500">ابعاد بدنه و حفاظت</div>
          <div className="text-base font-bold text-slate-900 tabular-nums" dir="ltr">
            {calculations.recommendedEnclosureSizeCm} cm ({calculations.ipRating})
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-slate-500">برآورد نقشه‌های EPLAN</div>
          <div className="text-base font-bold text-slate-900 tabular-nums">
            حدود {formatNumberFa(calculations.eplanPagesEstimate)} صفحه شماتیک
          </div>
        </div>
      </div>

      {/* Warnings if present */}
      {report.warningsFa.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>نکات ایمنی و هشدارهای مهندسی</span>
          </div>
          <ul className="space-y-1 text-xs text-amber-900 leading-relaxed">
            {report.warningsFa.map((w, idx) => (
              <li key={idx}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary & AI Note */}
      <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
        <p>{report.engineeringSummaryFa}</p>
        <p className="text-xs text-slate-500">{calculations.thermalNoteFa}</p>
        {aiNotesFa && (
          <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed">
            <div className="font-bold text-[#0284C7] mb-1">تحلیل تکمیلی مهندس هوشمند:</div>
            <p>{aiNotesFa}</p>
          </div>
        )}
      </div>

      {/* Itemized BOM Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">شرح قطعه و کد فنی</th>
              <th className="py-3 px-4">کاربرد در تابلو</th>
              <th className="py-3 px-4 text-center">تعداد</th>
              <th className="py-3 px-4 text-left">قیمت واحد</th>
              <th className="py-3 px-4 text-left">جمع</th>
              {onUpdateItemQty && <th className="py-3 px-3 no-print">ویرایش</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
            {report.items.map((item, idx) => (
              <tr key={item.sku} className="hover:bg-slate-50/50">
                <td className="py-3 px-4 tabular-nums text-slate-500">{formatNumberFa(idx + 1)}</td>
                <td className="py-3 px-4">
                  <div className="font-semibold text-slate-900">{item.nameFa}</div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5" dir="ltr">
                    {item.brand} · {item.sku}
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{item.engineeringReasonFa}</td>
                <td className="py-3 px-4 text-center tabular-nums font-semibold">
                  {formatNumberFa(item.quantity)} {item.unit}
                </td>
                <td className="py-3 px-4 text-left tabular-nums text-slate-700 whitespace-nowrap">
                  {formatToman(item.unitPriceToman)}
                </td>
                <td className="py-3 px-4 text-left tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                  {formatToman(item.totalPriceToman)}
                </td>
                {onUpdateItemQty && (
                  <td className="py-3 px-3 no-print">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateItemQty(item.sku, 1)}
                        className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                        aria-label="افزایش"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateItemQty(item.sku, -1)}
                        className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                        aria-label="کاهش"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      {onRemoveItem && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.sku)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          aria-label="حذف"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals & EPLAN Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-7 space-y-2">
          <div className="text-xs font-bold text-slate-800">چک‌لیست ارسال به طراح EPLAN:</div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {report.eplanBriefListFa.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>جمع تجهیزات BOM:</span>
            <span className="tabular-nums font-medium">{formatToman(report.subtotalToman)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>طراحی EPLAN، مونتاژ و تست (۱۴٪):</span>
            <span className="tabular-nums font-medium">{formatToman(report.assemblyAndEplanFeeToman)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
            <span>جمع کل برآورد پروژه:</span>
            <span className="tabular-nums text-[#0284C7]">{formatToman(report.grandTotalToman)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
