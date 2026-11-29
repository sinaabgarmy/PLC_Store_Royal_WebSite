import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  LogOut,
} from 'lucide-react';
import { CATEGORY_LABELS, FACTORY_INDUSTRY_META } from '../data/catalog.ts';
import { exportBomToCsv, formatDateFa, formatNumberFa } from '../lib/formatters.ts';
import type {
  CatalogPart,
  ConsultantRecommendationItem,
  ConsultationRequestRecord,
  FactoryIndustryType,
  PartCategory,
  ProjectWorkflowStage,
  SavedProjectRecord,
} from '../types/automation.ts';
import { BomReportCard } from './BomReportCard.tsx';

interface OwnerPortalViewProps {
  catalog: CatalogPart[];
  onCatalogChanged: () => void;
}

const STAGES: ProjectWorkflowStage[] = [
  'ثبت اولیه',
  'در دست طراحی EPLAN',
  'BOM تایید شده',
  'در حال مونتاژ و تست',
  'آماده تحویل',
];

const INDUSTRY_OPTIONS: FactoryIndustryType[] = [
  'food_pharma',
  'chemical_petro',
  'packaging_line',
  'heavy_steel_cement',
  'water_pump_hvac',
  'general_custom',
];

export function OwnerPortalView({ catalog, onCatalogChanged }: OwnerPortalViewProps) {
  // Token kept strictly in React memory (never localStorage)
  const [token, setToken] = useState<string>('');
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [subTab, setSubTab] = useState<'approvals' | 'products' | 'projects'>('approvals');

  // Consultations Queue State
  const [consultations, setConsultations] = useState<ConsultationRequestRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftReply, setDraftReply] = useState('');
  const [draftArch, setDraftArch] = useState('');
  const [draftItems, setDraftItems] = useState<ConsultantRecommendationItem[]>([]);
  const [approving, setApproving] = useState(false);

  // Add Product State
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Siemens');
  const [newCategory, setNewCategory] = useState<PartCategory>('plc');
  const [newUnit, setNewUnit] = useState('دستگاه');
  const [newSummary, setNewSummary] = useState('');
  const [newSpecs, setNewSpecs] = useState('');
  const [newIndustries, setNewIndustries] = useState<FactoryIndustryType[]>(['general_custom']);
  const [addingProduct, setAddingProduct] = useState(false);
  const [productMsg, setProductMsg] = useState('');

  // Projects State
  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [expandedProjId, setExpandedProjId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, []);

  const loadOwnerData = useCallback(async (authToken: string) => {
    const headers = { Authorization: `Bearer ${authToken}` };
    const [consRes, projRes] = await Promise.all([
      fetch('/api/admin/consultations', { headers }),
      fetch('/api/projects', { headers }),
    ]);
    if (consRes.ok) {
      const cData = await consRes.json();
      setConsultations(cData.consultations ?? []);
    }
    if (projRes.ok) {
      const pData = await projRes.json();
      setProjects(pData.projects ?? []);
    }
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در احراز هویت');
      setToken(data.token);
      setNeedsSetup(false);
      setPasswordInput('');
      await loadOwnerData(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطای ورود');
    }
  };

  const openEditor = (c: ConsultationRequestRecord) => {
    setEditingId(c.id);
    setDraftReply(c.verifiedReplyFa ?? c.aiDraftReplyFa);
    setDraftArch(c.verifiedArchitectureFa ?? c.aiDraftArchitectureFa);
    setDraftItems(c.aiDraftItems.map((i) => ({ ...i })));
  };

  const handleApproveConsultation = async (id: string) => {
    setApproving(true);
    try {
      const resp = await fetch(`/api/admin/consultations/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verifiedReplyFa: draftReply,
          verifiedArchitectureFa: draftArch,
          items: draftItems,
        }),
      });
      if (resp.ok) {
        setEditingId(null);
        await loadOwnerData(token);
      }
    } finally {
      setApproving(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingProduct(true);
    setProductMsg('');
    try {
      const resp = await fetch('/api/catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sku: newSku,
          nameFa: newName,
          brand: newBrand,
          category: newCategory,
          unit: newUnit,
          summaryFa: newSummary,
          specs: newSpecs.split('،').map((s) => s.trim()).filter(Boolean),
          industries: newIndustries,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'خطا در ثبت محصول');
      setProductMsg(`محصول «${data.part.nameFa}» با موفقیت به فروشگاه اضافه شد.`);
      setNewSku('');
      setNewName('');
      setNewSummary('');
      setNewSpecs('');
      onCatalogChanged();
    } catch (err) {
      setProductMsg(err instanceof Error ? err.message : 'خطا');
    } finally {
      setAddingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const resp = await fetch(`/api/catalog/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.ok) {
      onCatalogChanged();
    }
  };

  const handleStageChange = async (id: string, stage: ProjectWorkflowStage) => {
    const resp = await fetch(`/api/projects/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ stage }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
    }
  };

  const toggleIndustry = (ind: FactoryIndustryType) => {
    setNewIndustries((prev) =>
      prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
    );
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-500">
        در حال بررسی وضعیت پنل مدیریت...
      </div>
    );
  }

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form
          onSubmit={handleAuthSubmit}
          className="bg-white border border-slate-200 rounded-xl p-8 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#060E1C] text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {needsSetup ? 'تنظیم اولیه رمز پنل مدیریت ICS' : 'ورود به پنل مدیریت و تایید مشاوره‌ها'}
              </h1>
              <p className="text-xs text-slate-500">
                {needsSetup
                  ? 'برای اولین ورود، یک رمز عبور حداقل ۶ کاراکتری برای مدیر وب‌سایت تعیین کنید.'
                  : 'مخصوص مدیر مجموعه جهت تایید پاسخ هوش مصنوعی و افزودن محصولات'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {needsSetup ? 'تعیین رمز مدیریت جدید *' : 'رمز عبور مدیر *'}
            </label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="حداقل ۶ کاراکتر"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>

          {authError && <p className="text-xs text-rose-600">{authError}</p>}

          <button
            type="submit"
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            {needsSetup ? 'ثبت رمز و ورود به پنل' : 'ورود به پنل مدیریت'}
          </button>
        </form>
      </div>
    );
  }

  const pendingCount = consultations.filter((c) => c.status === 'pending_owner_review').length;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#0284C7]">مدیریت یکپارچه ICS</div>
          <h1 className="text-2xl font-bold text-slate-900">
            پنل مدیر وب‌سایت: تایید مشاوره AI، محصولات و کارتابل EPLAN
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setToken('')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج از مدیریت</span>
        </button>
      </div>

      {/* Admin Sub-tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-200/70 rounded-xl w-fit no-print">
        <button
          type="button"
          onClick={() => setSubTab('approvals')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
            subTab === 'approvals' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          تایید پاسخ‌های هوش مصنوعی ({formatNumberFa(pendingCount)} در انتظار)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('products')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
            subTab === 'products' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          افزودن و مدیریت محصولات ({formatNumberFa(catalog.length)})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('projects')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
            subTab === 'projects' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          پروژه‌ها و EPLAN ({formatNumberFa(projects.length)})
        </button>
      </div>

      {/* 1. AI Consultation Verification Queue */}
      {subTab === 'approvals' && (
        <div className="space-y-4">
          {consultations.map((c) => {
            const isEditing = editingId === c.id;
            const industryLabel =
              FACTORY_INDUSTRY_META[c.factoryIndustry]?.labelFa ?? 'عمومی';

            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900" dir="ltr">
                        {c.trackingCode}
                      </span>
                      <span>·</span>
                      <span>{industryLabel}</span>
                      <span>·</span>
                      <span>{formatDateFa(c.createdAt)}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      {c.companyName} ({c.customerName} — {c.contactPhone})
                    </h2>
                    {c.factoryProductDesc && (
                      <div className="text-xs text-slate-600">محصول کارخانه: {c.factoryProductDesc}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-md ${
                        c.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {c.status === 'approved' ? 'تایید و ارسال شده به مشتری' : 'در انتظار بررسی مدیر'}
                    </span>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => openEditor(c)}
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        {c.status === 'approved' ? 'ویرایش مجدد' : 'بررسی و تایید نهایی'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-800">
                  <strong className="text-slate-900">پیام کارفرما: </strong>
                  {c.customerMessage}
                </div>

                {isEditing ? (
                  <div className="space-y-4 pt-3 border-t border-slate-200">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        پیش‌نویس پاسخ مهندسی هوش مصنوعی (قابل ویرایش پیش از ارسال به مشتری):
                      </label>
                      <textarea
                        rows={4}
                        value={draftReply}
                        onChange={(e) => setDraftReply(e.target.value)}
                        className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        خلاصه معماری تابلو:
                      </label>
                      <input
                        type="text"
                        value={draftArch}
                        onChange={(e) => setDraftArch(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">قطعات پیشنهادی BOM:</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems([
                              ...draftItems,
                              {
                                sku: catalog[0]?.sku ?? '',
                                quantity: 1,
                                reasonFa: 'افزوده شده توسط مدیر فنی',
                              },
                            ])
                          }
                          className="text-xs font-semibold text-[#0284C7] cursor-pointer"
                        >
                          + افزودن قطعه
                        </button>
                      </div>

                      {draftItems.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <select
                            value={item.sku}
                            onChange={(e) =>
                              setDraftItems(
                                draftItems.map((d, i) => (i === idx ? { ...d, sku: e.target.value } : d))
                              )
                            }
                            className="sm:col-span-5 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            {catalog.map((p) => (
                              <option key={p.sku} value={p.sku}>
                                {p.sku} — {p.nameFa}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              setDraftItems(
                                draftItems.map((d, i) =>
                                  i === idx ? { ...d, quantity: Number(e.target.value) } : d
                                )
                              )
                            }
                            className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums"
                          />
                          <input
                            type="text"
                            value={item.reasonFa}
                            onChange={(e) =>
                              setDraftItems(
                                draftItems.map((d, i) =>
                                  i === idx ? { ...d, reasonFa: e.target.value } : d
                                )
                              )
                            }
                            className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                          />
                          <button
                            type="button"
                            onClick={() => setDraftItems(draftItems.filter((_, i) => i !== idx))}
                            className="sm:col-span-1 text-rose-600 p-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        disabled={approving}
                        onClick={() => handleApproveConsultation(c.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{approving ? 'در حال ثبت...' : 'تایید نهایی و انتشار برای مشتری'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600 leading-relaxed">
                    <strong>خلاصه پیش‌نویس AI: </strong>
                    {c.aiDraftReplyFa}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Add & Manage Products (No Prices) */}
      {subTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddProduct}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">افزودن محصول جدید به کاتالوگ (بدون قیمت)</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">کد فنی (SKU) *</label>
                <input
                  type="text"
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value)}
                  placeholder="مثلاً SIE-1215C"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  dir="ltr"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">برند *</label>
                <input
                  type="text"
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نام کامل محصول به فارسی *</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثلاً سنسور القایی ضدانفجار پپرل اند فوکس"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">دسته‌بندی *</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as PartCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {(Object.keys(CATEGORY_LABELS) as Array<PartCategory | 'all'>)
                    .filter((k): k is PartCategory => k !== 'all')
                    .map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">واحد شمارش</label>
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">توضیح کاربرد برای مشتری</label>
              <textarea
                rows={2}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                className="w-full p-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                مشخصات فنی کوتاه (با ویرگول فارسی «،» جدا کنید)
              </label>
              <input
                type="text"
                value={newSpecs}
                onChange={(e) => setNewSpecs(e.target.value)}
                placeholder="تغذیه 24V، خروجی PNP، حفاظت IP67"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">مناسب برای صنایع:</div>
              <div className="flex flex-wrap gap-2">
                {INDUSTRY_OPTIONS.map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleIndustry(ind)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      newIndustries.includes(ind)
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {FACTORY_INDUSTRY_META[ind].shortFa}
                  </button>
                ))}
              </div>
            </div>

            {productMsg && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg text-xs text-slate-800">
                {productMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={addingProduct}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{addingProduct ? 'در حال ثبت...' : 'افزودن به فروشگاه ICS'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 font-bold text-sm text-slate-900">
              لیست تجهیزات فعال در فروشگاه ({formatNumberFa(catalog.length)} کالا)
            </div>
            <div className="divide-y divide-slate-200 max-h-[640px] overflow-y-auto">
              {catalog.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.nameFa}</div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono" dir="ltr">
                        {p.sku}
                      </span>{' '}
                      · {p.brand} · {p.categoryFa}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                    title="حذف محصول"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Projects & EPLAN Workflow */}
      {subTab === 'projects' && (
        <div className="space-y-4">
          {projects.map((proj) => {
            const isExpanded = expandedProjId === proj.id;
            return (
              <div key={proj.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900" dir="ltr">
                        {proj.projectCode}
                      </span>
                      <span>·</span>
                      <span>{formatDateFa(proj.createdAt)}</span>
                      {proj.factoryIndustry && (
                        <>
                          <span>·</span>
                          <span>{FACTORY_INDUSTRY_META[proj.factoryIndustry]?.shortFa}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{proj.projectTitle}</h3>
                    <div className="text-xs text-slate-600">
                      کارفرما: {proj.companyName} · تماس: {proj.contactPhone || '-'} · اقلام BOM:{' '}
                      {formatNumberFa(proj.report.items.length)} ردیف
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      value={proj.stage}
                      onChange={(e) =>
                        handleStageChange(proj.id, e.target.value as ProjectWorkflowStage)
                      }
                      className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-800 cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                      <span>اکسل BOM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedProjId(isExpanded ? null : proj.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      <span>{isExpanded ? 'بستن' : 'مشاهده BOM و EPLAN'}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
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
