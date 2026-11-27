import { useState } from 'react';
import { Send, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { CATALOG_PARTS } from '../data/catalog.ts';
import { buildBomFromCatalogSkus } from '../lib/bomEngine.ts';
import { formatNumberFa, formatToman } from '../lib/formatters.ts';
import type { ConsultantResponse, GeneratedBomReport } from '../types/automation.ts';

interface AiConsultantViewProps {
  onApplyBomToConfigurator: (report: GeneratedBomReport, title: string) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  consultation?: ConsultantResponse;
}

const SAMPLE_PROMPTS = [
  'یک خط بسته‌بندی داریم با ۳ موتور سه‌فاز ۳.۷ کیلووات که باید سرعت‌شان تنظیم شود، ۱۰ سنسور نوری و ۸ شیر برقی. چه PLC و قطعاتی پیشنهاد می‌دهید؟',
  'برای بوستر پمپ آبرسانی کارخانه با ۲ پمپ ۷.۵ کیلووات سه‌فاز و سنسور فشار ۴ تا ۲۰ میلی‌آمپر چه تابلویی لازم داریم؟',
  'می‌خواهیم یک دستگاه پرس هیدرولیک قدیمی را با کنترلر دلتا و صفحه لمسی ۷ اینچ و شستی ایمنی اپراتور به‌روزرسانی کنیم.',
];

export function AiConsultantView({ onApplyBomToConfigurator }: AiConsultantViewProps) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const sendMessage = async (messageText: string) => {
    const trimmed = messageText.trim();
    if (!trimmed || loading) return;

    setErrorMsg('');
    const nextTurns: ChatTurn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(nextTurns);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/consultant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: turns.map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'خطا در دریافت مشاوره');
      }

      const consultation = data.consultation as ConsultantResponse;
      setTurns([
        ...nextTurns,
        {
          role: 'assistant',
          text: consultation.replyFa,
          consultation,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در ارتباط با مشاور هوشمند');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyRecommendation = (consultation: ConsultantResponse) => {
    const bom = buildBomFromCatalogSkus(
      consultation.recommendedItems,
      'پیشنهاد مهندسی مشاور هوشمند'
    );
    onApplyBomToConfigurator(bom, 'تابلوی پیشنهادی مشاور هوشمند');
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <div className="text-xs font-medium text-[#0284C7]">مشاوره فنی قبل از خرید و ساخت</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          مشاور هوشمند انتخاب قطعات و معماری تابلو برق
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
          لازم نیست با اصطلاحات برق صنعتی آشنا باشید. فقط توضیح دهید دستگاه یا خط تولید شما چه کاری انجام می‌دهد؛ مشاور هوشمند قطعات دقیق موجود در انبار را پیشنهاد می‌دهد و لیست BOM را برای شما آماده می‌کند.
        </p>
      </div>

      {/* Quick Scenario Starters */}
      {turns.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="text-sm font-bold text-slate-900">نمونه‌های آماده برای شروع سریع:</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendMessage(sample)}
                className="text-right p-4 rounded-xl border border-slate-200 hover:border-[#0284C7] hover:bg-sky-50/40 transition-colors text-xs text-slate-700 leading-relaxed cursor-pointer flex flex-col justify-between gap-3"
              >
                <span>{sample}</span>
                <span className="text-[#0284C7] font-semibold inline-flex items-center gap-1">
                  <span>استعلام این سناریو</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation Feed */}
      <div className="space-y-6">
        {turns.map((turn, idx) => (
          <div
            key={idx}
            className={`rounded-xl border p-5 sm:p-6 ${
              turn.role === 'user'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-900 border-slate-200 space-y-5'
            }`}
          >
            <div className="text-xs opacity-70 mb-2">
              {turn.role === 'user' ? 'توضیحات شما' : 'پیشنهاد مهندس مشاور'}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-line">{turn.text}</p>

            {turn.consultation && (
              <>
                {turn.consultation.recommendedArchitectureFa && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <span className="font-bold text-slate-900">معماری پیشنهادی تابلو: </span>
                    {turn.consultation.recommendedArchitectureFa}
                  </div>
                )}

                {turn.consultation.clarifyingQuestionsFa.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      برای دقیق‌تر شدن برآورد می‌توانید به این موارد پاسخ دهید:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {turn.consultation.clarifyingQuestionsFa.map((q, qIdx) => (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => setInput(`${q} : `)}
                          className="text-right text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {turn.consultation.recommendedItems.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        تجهیزات پیشنهادی از موجودی انبار
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleApplyRecommendation(turn.consultation!)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0284C7] hover:bg-sky-700 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <span>تولید خودکار BOM و ارسال به EPLAN</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3">قطعه پیشنهادی</th>
                            <th className="py-2.5 px-3">تعداد</th>
                            <th className="py-2.5 px-3">دلیل انتخاب</th>
                            <th className="py-2.5 px-3 text-left">برآورد قیمت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {turn.consultation.recommendedItems.map((rec) => {
                            const part = CATALOG_PARTS.find((p) => p.sku === rec.sku);
                            if (!part) return null;
                            return (
                              <tr key={rec.sku}>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-900">{part.nameFa}</div>
                                  <div className="text-[11px] text-slate-500 font-mono" dir="ltr">
                                    {part.sku}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 tabular-nums font-semibold">
                                  {formatNumberFa(rec.quantity)} {part.unit}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600">{rec.reasonFa}</td>
                                <td className="py-2.5 px-3 text-left tabular-nums font-semibold whitespace-nowrap">
                                  {formatToman(part.priceToman * rec.quantity)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="دستگاه یا خط تولید خود را به زبان ساده توضیح دهید (مثلاً تعداد موتورها، سنسورها، نوع برق کارگاه یا هدفی که می‌خواهید)..."
          className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7] resize-none"
        />
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            پیشنهادها مستقیماً با کد کالاهای موجود در فروشگاه و استاندارد EPLAN هماهنگ است.
          </span>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال تحلیل مهندسی...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>دریافت مشاوره و لیست قطعات</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
