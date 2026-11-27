import { useState } from 'react';
import { FileSpreadsheet, ChevronDown, ChevronUp } from 'lucide-react';
import { exportBomToCsv, formatDateFa, formatNumberFa, formatToman } from '../lib/formatters.ts';
import type { ProjectWorkflowStage, SavedProjectRecord } from '../types/automation.ts';
import { BomReportCard } from './BomReportCard.tsx';

interface ProjectsViewProps {
  projects: SavedProjectRecord[];
  loading: boolean;
  onStageChange: (id: string, stage: ProjectWorkflowStage) => Promise<void>;
}

const STAGES: ProjectWorkflowStage[] = [
  'ثبت اولیه',
  'در دست طراحی EPLAN',
  'BOM تایید شده',
  'در حال مونتاژ و تست',
  'آماده تحویل',
];

const SOURCE_LABELS: Record<SavedProjectRecord['source'], string> = {
  customer_configurator: 'سفارش آنلاین کارفرما',
  technician_survey: 'گزارش بازدید کارشناس',
  ai_consultant: 'پیشنهاد مشاور هوشمند',
};

export function ProjectsView({ projects, loading, onStageChange }: ProjectsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(projects[0]?.id ?? null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStageSelect = async (id: string, stage: ProjectWorkflowStage) => {
    setUpdatingId(id);
    try {
      await onStageChange(id, stage);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 no-print">
        <div className="text-xs font-medium text-[#0284C7]">کارتابل مهندسی و پیگیری سفارشات</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          پروژه‌های ثبت‌شده، BOM خودکار و وضعیت طراحی EPLAN
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          تمامی درخواست‌های مشتریان و داده‌های ارسال‌شده توسط تکنسین‌ها در این بخش ذخیره می‌شوند. مهندس طراح می‌تواند وضعیت EPLAN هر پروژه را به‌روزرسانی کند و فایل اکسل BOM را دریافت نماید.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          در حال بارگذاری لیست پروژه‌ها...
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          هنوز پروژه‌ای ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((proj) => {
            const isExpanded = expandedId === proj.id;
            return (
              <div
                key={proj.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800" dir="ltr">
                        {proj.projectCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{SOURCE_LABELS[proj.source]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateFa(proj.createdAt)}</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      {proj.projectTitle}
                    </h2>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>کارفرما: {proj.companyName}</span>
                      <span>تماس: {proj.contactPhone || '-'}</span>
                      <span className="tabular-nums">
                        اقلام BOM: {formatNumberFa(proj.report.items.length)} ردیف
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        برآورد کل: {formatToman(proj.report.grandTotalToman)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      value={proj.stage}
                      disabled={updatingId === proj.id}
                      onChange={(e) =>
                        handleStageSelect(proj.id, e.target.value as ProjectWorkflowStage)
                      }
                      className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-800 cursor-pointer"
                      aria-label="تغییر مرحله پروژه"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => exportBomToCsv(proj.projectTitle, proj.companyName, proj.report)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                      <span>اکسل BOM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : proj.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'بستن جزئیات' : 'مشاهده گزارش و BOM'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-6">
                    <BomReportCard
                      projectTitle={`${proj.projectCode} — ${proj.projectTitle}`}
                      companyName={proj.companyName}
                      report={proj.report}
                      aiNotesFa={proj.aiEngineeringNotesFa}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
