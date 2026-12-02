import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Send, ShieldCheck } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { formatFullDateTimeFa, formatNumberFa, formatPriceFa, updatePageMeta } from '../lib/format.ts';

interface TrackResponse {
  type: 'consultation' | 'panel_request' | 'rfq';
  code: string;
  customerName: string;
  industryNameFa?: string;
  status: string;
  createdAt: string;
  repliedAt?: string | null;
  engineerName?: string | null;
  humanReply?: string | null;
  confirmedItems?: Array<{
    sku: string;
    quantity: number;
    reasonFa: string;
    productSlug: string;
    nameFa: string;
    priceToman: number;
    unit: string;
  }>;
  messages?: Array<{
    sender: 'customer' | 'engineer';
    authorName: string;
    text: string;
    timestamp: string;
  }>;
  items?: Array<{ sku: string; nameFa: string; qty: number; priceToman: number }>;
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'ثبت‌شده — در انتظار بررسی مهندس',
  ai_done: 'در صف تایید مهندس مسئول',
  reviewing: 'در حال بررسی توسط کارشناس فنی',
  human_answered: 'پاسخ تاییدشده مهندس آماده است',
  closed: 'پرونده بسته شده است',
  new: 'درخواست جدید ثبت شده است',
  quoted: 'پیش‌فاکتور صادر شده است',
  won: 'تایید و در حال ساخت',
};

export function TrackPage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [lookupInput, setLookupInput] = useState(code || '');
  const [data, setData] = useState<TrackResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(code));
  const [error, setError] = useState<string | null>(null);

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const fetchStatus = useCallback(async (targetCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/track/${encodeURIComponent(targetCode)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'کد پیگیری یافت نشد');
      setData(json as TrackResponse);
      updatePageMeta(`پیگیری درخواست ${json.code} | ICS`, 'مشاهده وضعیت درخواست تابلو برق، مشاوره فنی یا پیش‌فاکتور.');
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (code) {
      fetchStatus(code);
    } else {
      updatePageMeta('پیگیری درخواست | ICS', 'وارد کردن کد پیگیری برای مشاهده پاسخ مهندس و وضعیت سفارش.');
    }
  }, [code, fetchStatus]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupInput.trim();
    if (clean) navigate(`/track/${encodeURIComponent(clean)}`);
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/track/${encodeURIComponent(data.code)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: replyText }),
      });
      if (res.ok) {
        setReplyText('');
        await fetchStatus(data.code);
      }
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 py-8 sm:py-12 space-y-6">
      <Breadcrumbs items={[{ label: 'پیگیری درخواست' }]} />

      <div className="ics-card p-6 space-y-4">
        <h1 className="text-[22px] sm:text-[28px] font-extrabold text-[#0B2239]">
          پیگیری درخواست و پاسخ مهندس
        </h1>
        <form onSubmit={handleLookup} className="flex flex-wrap gap-2.5">
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="کد پیگیری خود را وارد کنید..."
            className="ics-input flex-1 min-w-[200px] min-h-[44px] px-4 text-[14px] font-mono-ltr"
          />
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-[12px] bg-[#0B2239] text-white text-[14px] font-bold cursor-pointer"
          >
            جستجو
          </button>
        </form>
      </div>

      {loading && <div className="h-[240px] rounded-[16px] ics-skeleton" />}

      {error && (
        <div className="p-5 rounded-[16px] bg-[#FDECEC] border border-[#F5B8B8] text-[#D93A3A] text-[14px] font-bold">
          {error}
        </div>
      )}

      {data && !loading && (
        <div className="ics-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E3E8ED]">
            <div>
              <div className="text-[12px] text-[#5A6875]">کد پرونده</div>
              <div className="text-[20px] font-extrabold font-mono-ltr text-[#0B2239]">{data.code}</div>
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-bold inline-flex items-center gap-1.5 ${
                data.status === 'human_answered' || data.status === 'quoted'
                  ? 'bg-[#E8F7F1] text-[#1E9E6A]'
                  : 'bg-[#EEF1F5] text-[#0B2239]'
              }`}
            >
              {data.status === 'human_answered' ? (
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Clock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{STATUS_LABELS[data.status] || data.status}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
            <div className="p-3 rounded-[12px] bg-[#F6F7F9]">
              <span className="text-[#5A6875]">ثبت‌کننده: </span>
              <strong className="text-[#0F1D2B]">{data.customerName || 'کارفرما'}</strong>
            </div>
            {data.industryNameFa && (
              <div className="p-3 rounded-[12px] bg-[#F6F7F9]">
                <span className="text-[#5A6875]">صنعت: </span>
                <strong className="text-[#0F1D2B]">{data.industryNameFa}</strong>
              </div>
            )}
            <div className="p-3 rounded-[12px] bg-[#F6F7F9]">
              <span className="text-[#5A6875]">زمان ثبت: </span>
              <strong className="text-[#0F1D2B]">{formatFullDateTimeFa(data.createdAt)}</strong>
            </div>
          </div>

          {/* Consultation Thread & Human Reply */}
          {data.type === 'consultation' && (
            <div className="space-y-5">
              {data.humanReply ? (
                <div className="p-5 rounded-[16px] bg-[#E8F7F1]/60 border border-[#BFE8D7] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-[#1E9E6A]">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>پاسخ تاییدشده: {data.engineerName}</span>
                    </span>
                    {data.repliedAt && (
                      <span className="text-[12px] text-[#5A6875]">
                        {formatFullDateTimeFa(data.repliedAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-[14px] text-[#0F1D2B] leading-relaxed whitespace-pre-line">
                    {data.humanReply}
                  </p>
                </div>
              ) : (
                <div className="p-5 rounded-[16px] bg-[#EEF1F5] border border-[#E3E8ED] text-[14px] text-[#0B2239]">
                  درخواست شما ثبت شده و در صف بررسی مهندس فنی ICS قرار دارد. به محض تایید و ثبت پاسخ نهایی، پیامک اطلاع‌رسانی برای شما ارسال می‌شود.
                </div>
              )}

              {/* Confirmed BOM items */}
              {(data.confirmedItems?.length || 0) > 0 && (
                <div>
                  <h2 className="text-[16px] font-extrabold text-[#0B2239] mb-3">
                    لیست قطعات تاییدشده توسط مهندس
                  </h2>
                  <div className="overflow-x-auto border border-[#E3E8ED] rounded-[12px]">
                    <table className="w-full text-[13px] border-collapse">
                      <thead className="bg-[#EEF1F5] text-[#5A6875]">
                        <tr>
                          <th className="py-2.5 px-3 text-right">نام قطعه</th>
                          <th className="py-2.5 px-3 text-left">کد فنی</th>
                          <th className="py-2.5 px-3 text-right">تعداد</th>
                          <th className="py-2.5 px-3 text-right">قیمت روز واحد</th>
                          <th className="py-2.5 px-3 text-right">علت انتخاب</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E3E8ED]">
                        {data.confirmedItems!.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3 font-bold">
                              {item.productSlug ? (
                                <Link to={`/product/${item.productSlug}`} className="text-[#0B2239] hover:underline">
                                  {item.nameFa}
                                </Link>
                              ) : (
                                item.nameFa
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono-ltr text-[12px]">{item.sku}</td>
                            <td className="py-2.5 px-3 tabular-nums-fa">
                              {formatNumberFa(item.quantity)} {item.unit}
                            </td>
                            <td className="py-2.5 px-3 font-bold tabular-nums-fa">
                              {item.priceToman > 0 ? `${formatPriceFa(item.priceToman)} تومان` : 'استعلام'}
                            </td>
                            <td className="py-2.5 px-3 text-[#5A6875]">{item.reasonFa}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Messages Thread */}
              {(data.messages?.length || 0) > 0 && (
                <div className="space-y-3 pt-2 border-t border-[#E3E8ED]">
                  <h3 className="text-[14px] font-bold text-[#5A6875]">تاریخچه مکالمه پرونده</h3>
                  {data.messages!.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-[12px] text-[13px] ${
                        m.sender === 'engineer'
                          ? 'bg-[#E8F7F1]/50 border border-[#BFE8D7]'
                          : 'bg-[#F6F7F9] border border-[#E3E8ED]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#5A6875] mb-1">
                        <strong className="text-[#0F1D2B]">{m.authorName}</strong>
                        <span>{formatFullDateTimeFa(m.timestamp)}</span>
                      </div>
                      <p className="text-[#0F1D2B] whitespace-pre-line">{m.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Inline customer follow-up */}
              {data.status !== 'closed' && (
                <form onSubmit={handleSendFollowUp} className="pt-3 border-t border-[#E3E8ED] space-y-2.5">
                  <label className="block text-[13px] font-bold text-[#0F1D2B]">
                    ارسال پیام یا سوال تکمیلی در همین پرونده
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="پاسخ یا سوال تکمیلی خود را بنویسید..."
                      className="ics-input flex-1 min-w-[200px] min-h-[44px] px-3.5 text-[13px]"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>ارسال پیام</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Panel Request Summary */}
          {data.type === 'panel_request' && data.humanReply && (
            <div className="p-5 rounded-[12px] bg-[#E8F7F1]/60 border border-[#BFE8D7] space-y-1.5">
              <div className="text-[13px] font-bold text-[#1E9E6A]">
                یادداشت مهندس ({data.engineerName || 'تیم فنی ICS'}):
              </div>
              <p className="text-[14px] text-[#0F1D2B]">{data.humanReply}</p>
            </div>
          )}

          {/* RFQ Summary */}
          {data.type === 'rfq' && data.items && (
            <div className="overflow-x-auto border border-[#E3E8ED] rounded-[12px]">
              <table className="w-full text-[13px]">
                <thead className="bg-[#EEF1F5] text-[#5A6875]">
                  <tr>
                    <th className="py-2.5 px-3 text-right">نام کالا</th>
                    <th className="py-2.5 px-3 text-left">کد فنی</th>
                    <th className="py-2.5 px-3 text-right">تعداد</th>
                    <th className="py-2.5 px-3 text-right">قیمت ثبت‌شده</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8ED]">
                  {data.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-bold">{item.nameFa}</td>
                      <td className="py-2.5 px-3 text-left font-mono-ltr text-[12px]">{item.sku}</td>
                      <td className="py-2.5 px-3 tabular-nums-fa">{formatNumberFa(item.qty)}</td>
                      <td className="py-2.5 px-3 tabular-nums-fa">
                        {item.priceToman > 0 ? `${formatPriceFa(item.priceToman)} تومان` : 'استعلام'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
