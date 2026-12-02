import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Send, Trash2 } from 'lucide-react';
import { formatFullDateTimeFa, formatPriceFa, updatePageMeta } from '../../lib/format.ts';
import type { IndustryDetail } from '../../types/ics.ts';
import { useAdminAuth } from './AdminAuthContext.tsx';

// ==================== /admin/quotes ====================
export function AdminQuotesPage() {
  const { adminFetch } = useAdminAuth();
  const [data, setData] = useState<{
    panelRequests: Array<{
      id: number;
      code: string;
      customerName: string;
      phone: string;
      industrySlug: string;
      isCallbackOnly: boolean;
      status: string;
      humanReply: string;
      internalNotes: string;
      answers: Record<string, unknown>;
      createdAt: string;
    }>;
    rfqs: Array<{
      id: number;
      code: string;
      customerName: string;
      phone: string;
      company: string;
      status: string;
      items: Array<{ sku: string; nameFa: string; qty: number; priceToman: number }>;
      note: string;
      createdAt: string;
    }>;
    priceReports: Array<{
      id: number;
      sku: string;
      reportedPriceToman: number;
      message: string;
      phone: string;
      status: string;
      createdAt: string;
    }>;
  } | null>(null);

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/requests');
    if (res.ok) setData(await res.json());
  }, [adminFetch]);

  useEffect(() => {
    updatePageMeta('درخواست‌های ساخت تابلو و استعلام قیمت | پنل ICS', 'مدیریت سفارش‌های تابلو، استعلام‌ها و گزارش قیمت.');
    load();
  }, [load]);

  const updateStatus = async (type: 'panel' | 'rfq' | 'price_report', id: number, status: string, humanReply?: string) => {
    await adminFetch(`/api/admin/requests/${type}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(humanReply !== undefined ? { humanReply } : {}) }),
    });
    await load();
  };

  if (!data) return <div className="h-[300px] rounded-[16px] ics-skeleton" />;

  return (
    <div className="space-y-8">
      <h1 className="text-[22px] font-extrabold text-[#0B2239]">کارتابل درخواست‌های تابلو، استعلام و گزارش قیمت</h1>

      {/* Panel Requests */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-extrabold text-[#0F1D2B]">سفارش‌های تابلو برق و درخواست‌های تماس</h2>
        <div className="space-y-3">
          {data.panelRequests.map((req) => (
            <div key={req.id} className="ics-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-ltr font-bold text-[#0B2239]">{req.code}</span>
                  <span className="font-bold">{req.customerName}</span>
                  <a href={`tel:${req.phone}`} className="text-[13px] text-[#E8730C] font-bold">{req.phone}</a>
                  {req.isCallbackOnly && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF6E7] text-[#C9820B] text-[11px] font-bold">
                      درخواست تماس راهنمایی
                    </span>
                  )}
                </div>
                <select
                  value={req.status}
                  onChange={(e) => updateStatus('panel', req.id, e.target.value)}
                  className="ics-input min-h-[36px] px-2.5 text-[12px]"
                >
                  <option value="new">جدید</option>
                  <option value="reviewing">در حال بررسی</option>
                  <option value="quoted">قیمت‌دهی شده</option>
                  <option value="won">تایید و ساخت</option>
                  <option value="lost">بایگانی</option>
                </select>
              </div>
              <pre className="text-[12px] bg-[#F6F7F9] p-3 rounded-[10px] overflow-x-auto font-mono-ltr">
                {JSON.stringify(req.answers, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </section>

      {/* RFQs */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-extrabold text-[#0F1D2B]">لیست‌های استعلام قیمت (RFQ)</h2>
        <div className="space-y-3">
          {data.rfqs.map((r) => (
            <div key={r.id} className="ics-card p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-ltr font-bold">{r.code}</span>
                  <span className="font-bold">{r.customerName} ({r.company || 'کارفرما'})</span>
                  <a href={`tel:${r.phone}`} className="text-[13px] text-[#E8730C] font-bold">{r.phone}</a>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => updateStatus('rfq', r.id, e.target.value)}
                  className="ics-input min-h-[36px] px-2.5 text-[12px]"
                >
                  <option value="new">جدید</option>
                  <option value="reviewing">در دست بررسی</option>
                  <option value="quoted">پیش‌فاکتور صادر شد</option>
                  <option value="closed">بسته شده</option>
                </select>
              </div>
              <div className="text-[12px] text-[#5A6875]">
                {r.items.map((it) => `${it.sku} × ${it.qty}`).join(' | ')}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Price Reports */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-extrabold text-[#0F1D2B]">گزارش‌های مغایرت قیمت از مشتریان</h2>
        <div className="space-y-2.5">
          {data.priceReports.map((pr) => (
            <div key={pr.id} className="ics-card p-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div>
                <strong className="font-mono-ltr">{pr.sku}</strong> — قیمت گزارش‌شده:{' '}
                <strong>{formatPriceFa(pr.reportedPriceToman)} تومان</strong> — {pr.message}
              </div>
              <button
                type="button"
                onClick={() => updateStatus('price_report', pr.id, pr.status === 'open' ? 'resolved' : 'open')}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#E3E8ED] text-[12px] font-bold cursor-pointer"
              >
                {pr.status === 'open' ? 'علامت‌گذاری به عنوان بررسی‌شده' : 'بسته شده'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ==================== /admin/consultations ====================
export function AdminConsultationsPage() {
  const { adminFetch } = useAdminAuth();
  const [list, setList] = useState<
    Array<{
      id: number;
      code: string;
      customerName: string;
      phone: string;
      industrySlug: string;
      aiDraftReply: string;
      aiDraftArchitecture: string;
      aiDraftQuestions: string[];
      aiDraftItems: Array<{ sku: string; quantity: number; reasonFa: string }>;
      humanReply: string;
      confirmedItems: Array<{ sku: string; quantity: number; reasonFa: string }>;
      status: string;
      messages: Array<{ sender: string; authorName: string; text: string; timestamp: string }>;
      createdAt: string;
    }>
  >([]);
  const [draftReplies, setDraftReplies] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/consultations');
    if (res.ok) {
      const d = await res.json();
      setList(d.consultations || []);
      const init: Record<number, string> = {};
      for (const c of d.consultations || []) {
        init[c.id] = c.humanReply || c.aiDraftReply || '';
      }
      setDraftReplies(init);
    }
  }, [adminFetch]);

  useEffect(() => {
    updatePageMeta('صف تایید مشاوره‌های مهندسی | پنل ICS', 'بازبینی پیش‌نویس هوش مصنوعی و ارسال پاسخ تاییدشده مهندس.');
    load();
  }, [load]);

  const sendApprovedReply = async (c: (typeof list)[0]) => {
    setSavingId(c.id);
    try {
      const res = await adminFetch(`/api/admin/consultations/${c.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({
          humanReply: draftReplies[c.id] || c.aiDraftReply,
          confirmedItems: c.confirmedItems.length > 0 ? c.confirmedItems : c.aiDraftItems,
        }),
      });
      if (res.ok) await load();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-extrabold text-[#0B2239]">تایید انسانی مشاوره‌های فنی</h1>
        <p className="text-[13px] text-[#5A6875]">
          مشتری هیچ‌گاه پیش‌نویس اولیه سیستم را نمی‌بیند؛ تنها پس از ویرایش و زدن دکمه «تایید و ارسال» پاسخ مهندس برای مشتری باز می‌شود.
        </p>
      </div>

      <div className="space-y-5">
        {list.map((c) => (
          <div key={c.id} className="ics-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E3E8ED]">
              <div className="flex items-center gap-3">
                <span className="font-mono-ltr font-extrabold text-[#0B2239]">{c.code}</span>
                <span className="font-bold">{c.customerName}</span>
                <a href={`tel:${c.phone}`} className="text-[13px] text-[#E8730C] font-bold">{c.phone}</a>
                <span className="text-[12px] text-[#5A6875]">{formatFullDateTimeFa(c.createdAt)}</span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[12px] font-bold inline-flex items-center gap-1 ${
                  c.status === 'human_answered' ? 'bg-[#E8F7F1] text-[#1E9E6A]' : 'bg-[#FEF6E7] text-[#C9820B]'
                }`}
              >
                {c.status === 'human_answered' && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{c.status === 'human_answered' ? 'تایید و ارسال شده' : 'در انتظار تایید مهندس'}</span>
              </span>
            </div>

            <div className="p-3.5 rounded-[12px] bg-[#F6F7F9] text-[13px]">
              <strong>پیام مشتری:</strong>
              <p className="mt-1 whitespace-pre-line">{c.messages[0]?.text}</p>
            </div>

            {c.aiDraftQuestions.length > 0 && (
              <div className="p-3 rounded-[10px] bg-[#EEF1F5] text-[12px]">
                <strong>سوالات پیشنهادی جهت شفاف‌سازی در تماس با مشتری:</strong>
                <ul className="list-disc pr-5 mt-1">
                  {c.aiDraftQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <label className="block text-[13px] font-bold mb-1.5">
                متن پاسخ نهایی مهندس (قابل ویرایش از روی پیش‌نویس داخلی):
              </label>
              <textarea
                rows={4}
                value={draftReplies[c.id] || ''}
                onChange={(e) => setDraftReplies((prev) => ({ ...prev, [c.id]: e.target.value }))}
                className="ics-input w-full p-3 text-[13px]"
              />
            </div>

            {c.aiDraftItems.length > 0 && (
              <div className="text-[12px] text-[#5A6875]">
                <strong>کدهای قطعه پیشنهادی: </strong>
                {c.aiDraftItems.map((i) => `${i.sku} (${i.quantity})`).join(' · ')}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingId === c.id}
                onClick={() => sendApprovedReply(c)}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#1E9E6A] hover:bg-[#178256] text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{savingId === c.id ? 'در حال ارسال...' : 'تایید مهندس و ارسال پیامک لینک پیگیری'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================== /admin/industries ====================
export function AdminIndustriesPage() {
  const { adminFetch } = useAdminAuth();
  const [industries, setIndustries] = useState<IndustryDetail[]>([]);
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    updatePageMeta('مدیریت محتوای ۱۷ صنعت | پنل ICS', 'ویرایش متن تخصصی و نکات طراحی هر شاخه صنعت.');
    fetch('/api/industries')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.industries) setIndustries(d.industries);
      });
  }, []);

  const handleSave = async (ind: IndustryDetail) => {
    setSavingSlug(ind.slug);
    const res = await adminFetch(`/api/admin/industries/${ind.slug}`, {
      method: 'PATCH',
      body: JSON.stringify({
        shortFa: ind.shortFa,
        painPointsFa: ind.painPointsFa,
        specialNotesFa: ind.specialNotesFa,
      }),
    });
    setSavingSlug(null);
    if (res.ok) setMsg(`تغییرات صنعت «${ind.nameFa}» ذخیره شد.`);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold text-[#0B2239]">مدیریت محتوای ۱۷ شاخه صنعت</h1>
      {msg && <div className="p-3 rounded-[10px] bg-[#E8F7F1] text-[#1E9E6A] text-[13px] font-bold">{msg}</div>}
      <div className="space-y-4">
        {industries.map((ind, idx) => (
          <div key={ind.slug} className="ics-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-extrabold text-[#0F1D2B]">{ind.nameFa}</h2>
              <button
                type="button"
                disabled={savingSlug === ind.slug}
                onClick={() => handleSave(ind)}
                className="min-h-[38px] px-4 rounded-[10px] bg-[#0B2239] text-white text-[12px] font-bold cursor-pointer"
              >
                {savingSlug === ind.slug ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
            </div>
            <textarea
              rows={2}
              value={ind.painPointsFa}
              onChange={(e) => {
                const next = [...industries];
                next[idx] = { ...next[idx], painPointsFa: e.target.value };
                setIndustries(next);
              }}
              className="ics-input w-full p-2.5 text-[13px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================== /admin/media ====================
export function AdminMediaPage() {
  const { adminUser, adminFetch } = useAdminAuth();
  const [media, setMedia] = useState<
    Array<{
      id: number;
      url: string;
      title: string;
      altFa: string;
      isOrphan: boolean;
      usedBy: Array<{ id: number; sku: string; nameFa: string }>;
    }>
  >([]);

  const load = useCallback(async () => {
    const res = await adminFetch('/api/admin/media');
    if (res.ok) {
      const d = await res.json();
      setMedia(d.media || []);
    }
  }, [adminFetch]);

  useEffect(() => {
    updatePageMeta('کتابخانه تصاویر و رهگیری مصرف | پنل ICS', 'مدیریت تصاویر آپلودشده و شناسایی فایل‌های بدون استفاده.');
    load();
  }, [load]);

  const handleDelete = async (id: number) => {
    const res = await adminFetch(`/api/admin/media/${id}`, { method: 'DELETE' });
    if (res.ok) await load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-extrabold text-[#0B2239]">کتابخانه تصاویر و کنترل یکتایی عکس کالاها</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {media.map((m) => (
          <div key={m.id} className="ics-card overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#EEF1F5]">
              <img src={m.url} alt={m.altFa} className="w-full h-full object-cover" />
            </div>
            <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-[12px]">
              <div>
                <div className="font-bold text-[#0F1D2B] truncate">{m.title}</div>
                <div className="text-[#5A6875] mt-1">
                  {m.isOrphan ? (
                    <span className="text-[#C9820B] font-bold">بدون استفاده (قابل حذف)</span>
                  ) : (
                    <span>متصل به: {m.usedBy.map((u) => u.sku).join('، ')}</span>
                  )}
                </div>
              </div>
              {m.isOrphan && adminUser?.role === 'owner' && (
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  className="min-h-[34px] px-3 rounded-[8px] border border-[#D93A3A] text-[#D93A3A] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف تصویر بلااستفاده</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
