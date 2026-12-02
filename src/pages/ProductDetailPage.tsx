import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileDown,
  Flag,
  GitCompare,
  MessageSquare,
  Plus,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { PriceHistoryChart } from '../components/PriceHistoryChart.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useQuoteCompare } from '../context/QuoteCompareContext.tsx';
import {
  formatFullDateTimeFa,
  formatNumberFa,
  formatPercentFa,
  formatPriceFa,
  updatePageMeta,
} from '../lib/format.ts';
import type { BrandItem, PriceRecordPoint, ProductItem } from '../types/ics.ts';

interface ProductDetailResponse {
  product: ProductItem;
  brand: BrandItem | null;
  category: { slug: string; nameFa: string } | null;
  relatedIndustries: Array<{ slug: string; nameFa: string; shortFa: string }>;
  usedInPanels: Array<{ industrySlug: string; industryNameFa: string; panelNameFa: string }>;
  equivalentParts: ProductItem[];
  frequentlyBoughtTogether: ProductItem[];
  priceHistory: PriceRecordPoint[];
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToQuote, compareSlugs, toggleCompare } = useQuoteCompare();

  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Price report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportPrice, setReportPrice] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [reportPhone, setReportPhone] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setSelectedImgIdx(0);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: ProductDetailResponse | null) => {
        setData(json);
        if (json?.product) {
          updatePageMeta(
            `${json.product.nameFa} (${json.product.sku}) | ICS`,
            `${json.product.summaryFa} — قیمت روز، مقایسه با مرجع بازار و نمودار سابقه قیمت.`
          );

          // Inject JSON-LD Product + BreadcrumbList
          const ldId = 'ics-product-jsonld';
          let scriptEl = document.getElementById(ldId) as HTMLScriptElement | null;
          if (!scriptEl) {
            scriptEl = document.createElement('script');
            scriptEl.id = ldId;
            scriptEl.type = 'application/ld+json';
            document.head.appendChild(scriptEl);
          }
          const jsonLd = {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Product',
                name: json.product.nameFa,
                sku: json.product.sku,
                brand: { '@type': 'Brand', name: json.product.brandNameFa },
                description: json.product.summaryFa,
                image: json.product.images,
                offers:
                  json.product.priceToman > 0
                    ? {
                        '@type': 'Offer',
                        priceCurrency: 'IRT',
                        price: json.product.priceToman,
                        availability:
                          json.product.stockQty > 0
                            ? 'https://schema.org/InStock'
                            : 'https://schema.org/PreOrder',
                        priceValidUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                      }
                    : undefined,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'فروشگاه قطعات', item: `${window.location.origin}/shop` },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: json.product.categoryNameFa,
                    item: `${window.location.origin}/shop/${json.product.categorySlug}`,
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: json.product.nameFa,
                    item: window.location.href,
                  },
                ],
              },
            ],
          };
          scriptEl.textContent = JSON.stringify(jsonLd);
        }
      })
      .finally(() => setLoading(false));

    return () => {
      document.getElementById('ics-product-jsonld')?.remove();
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-10 space-y-6">
        <div className="h-6 w-72 rounded ics-skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-[460px] rounded-[16px] ics-skeleton" />
          <div className="lg:col-span-5 h-[460px] rounded-[16px] ics-skeleton" />
        </div>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-12">
        <div className="ics-card p-8 text-center space-y-4">
          <h1 className="text-[22px] font-extrabold text-[#0F1D2B]">کالای مورد نظر یافت نشد</h1>
          <Link
            to="/shop"
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white font-bold inline-flex items-center"
          >
            بازگشت به فروشگاه قطعات
          </Link>
        </div>
      </div>
    );
  }

  const { product, relatedIndustries, usedInPanels, equivalentParts, frequentlyBoughtTogether, priceHistory } = data;
  const hasPrice = product.priceToman > 0;
  const inCompare = compareSlugs.includes(product.slug);
  const activeImg = product.images[selectedImgIdx] || '';

  const copySku = () => {
    navigator.clipboard?.writeText(product.sku);
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 1500);
  };

  const handleQuote = () => {
    addToQuote(product, product.moq || 1);
    if (!hasPrice) {
      navigate(`/quote?prefill=${encodeURIComponent(product.sku)}`);
      return;
    }
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/price-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        sku: product.sku,
        reportedPriceToman: Number(reportPrice || 0),
        message: reportMsg,
        phone: reportPhone,
      }),
    });
    if (res.ok) {
      setReportDone(true);
      setTimeout(() => {
        setReportOpen(false);
        setReportDone(false);
        setReportMsg('');
        setReportPrice('');
      }, 1600);
    }
  };

  const specGroups: Array<'برق' | 'مکانیکی' | 'محیطی' | 'ارتباطات'> = [
    'برق',
    'مکانیکی',
    'محیطی',
    'ارتباطات',
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 sm:py-10 space-y-10">
      <Breadcrumbs
        items={[
          { label: 'فروشگاه قطعات', to: '/shop' },
          { label: product.categoryNameFa, to: `/shop/${product.categorySlug}` },
          { label: product.nameFa },
        ]}
      />

      {/* Main 7 / 5 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left (7 cols in LTR logic / visual main column): Gallery + Specs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="ics-card p-4 sm:p-5 space-y-3">
            <div className="aspect-[4/3] w-full rounded-[12px] overflow-hidden bg-[#EEF1F5] border border-[#E3E8ED]">
              {activeImg ? (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="بزرگ‌نمایی تصویر کالا"
                  className="w-full h-full cursor-zoom-in block"
                >
                  <img
                    src={activeImg}
                    alt={product.nameFa}
                    className="w-full h-full object-cover"
                  />
                </button>
              ) : (
                <PlaceholderFrame kind="product" className="w-full h-full border-0" />
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {product.images.slice(0, 4).map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImgIdx(idx)}
                    className={`aspect-[4/3] rounded-[10px] overflow-hidden border-2 cursor-pointer ${
                      idx === selectedImgIdx ? 'border-[#0B2239]' : 'border-[#E3E8ED]'
                    }`}
                  >
                    <img src={img} alt={`${product.nameFa} تصویر ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Summary & Description */}
          <div className="ics-card p-5 sm:p-6 space-y-3">
            <h2 className="text-[18px] font-extrabold text-[#0F1D2B]">معرفی و کاربرد تجهیز</h2>
            <p className="text-[14px] text-[#0F1D2B] leading-relaxed">{product.summaryFa}</p>
            {product.descriptionFa && (
              <p className="text-[14px] text-[#5A6875] leading-relaxed">{product.descriptionFa}</p>
            )}

            {product.datasheetUrl && (
              <div className="pt-2">
                <a
                  href={product.datasheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] bg-[#F6F7F9] hover:bg-[#EEF1F5] text-[#0B2239] text-[13px] font-bold inline-flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  <span>دریافت برگه مشخصات فنی سازنده</span>
                </a>
              </div>
            )}
          </div>

          {/* Grouped Technical Specs Table */}
          <div className="ics-card p-5 sm:p-6 space-y-5">
            <h2 className="text-[18px] font-extrabold text-[#0F1D2B]">جدول مشخصات فنی</h2>
            {specGroups.map((grp) => {
              const rows = product.specs.filter((s) => s.group === grp);
              if (rows.length === 0) return null;
              return (
                <div key={grp}>
                  <h3 className="text-[13px] font-bold text-[#0B2239] bg-[#EEF1F5] px-3 py-1.5 rounded-[8px] mb-2">
                    مشخصات {grp}
                  </h3>
                  <table className="w-full text-[13px] border-collapse">
                    <tbody>
                      {rows.map((row, idx) => (
                        <tr key={idx} className="border-b border-[#E3E8ED] odd:bg-[#F6F7F9]">
                          <th className="py-2.5 px-3 text-right font-medium text-[#5A6875] w-[42%]">
                            {row.label}
                          </th>
                          <td className="py-2.5 px-3 text-left font-mono-ltr font-semibold text-[#0F1D2B]">
                            {row.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>

          {/* Industries chip row */}
          {relatedIndustries.length > 0 && (
            <div className="ics-card p-5 sm:p-6">
              <h2 className="text-[16px] font-extrabold text-[#0F1D2B] mb-3">
                مناسب برای این صنایع
              </h2>
              <div className="flex flex-wrap gap-2">
                {relatedIndustries.map((ind) => (
                  <Link
                    key={ind.slug}
                    to={`/panels/${ind.slug}`}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF1F5] hover:bg-[#0B2239] hover:text-white text-[13px] font-medium text-[#0B2239] transition-colors inline-flex items-center"
                  >
                    {ind.nameFa}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right (5 cols): Sticky Buy Box */}
        <aside className="lg:col-span-5 ics-card p-5 sm:p-6 lg:sticky lg:top-[80px] space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5A6875]">
              <Link to={`/brands/${product.brandSlug}`} className="font-bold text-[#0B2239] hover:underline">
                {product.brandNameFa}
              </Link>
              <span>·</span>
              <Link to={`/shop/${product.categorySlug}`} className="hover:underline">
                {product.categoryNameFa}
              </Link>
            </div>

            <h1 className="text-[20px] sm:text-[24px] font-extrabold text-[#0F1D2B] mt-2">
              {product.nameFa}
            </h1>

            <div className="flex items-center gap-2 mt-2.5">
              <span className="text-[12px] text-[#5A6875]">کد فنی:</span>
              <code className="font-mono-ltr text-[13px] bg-[#EEF1F5] px-2.5 py-1 rounded-[8px] text-[#0F1D2B]">
                {product.sku}
              </code>
              <button
                type="button"
                onClick={copySku}
                aria-label="کپی کد فنی"
                className="min-w-[36px] min-h-[36px] rounded-[8px] border border-[#E3E8ED] flex items-center justify-center text-[#5A6875] hover:text-[#0B2239] cursor-pointer"
              >
                {copiedSku ? <Check className="w-4 h-4 text-[#1E9E6A]" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Stale price warning (> 30 days) */}
          {product.isStalePrice && (
            <div className="p-3.5 rounded-[12px] bg-[#FEF6E7] border border-[#F5D69B] flex items-start gap-2.5 text-[12px] text-[#8F5905]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C9820B]" aria-hidden="true" />
              <span>
                قیمت این کالا بیش از ۳۰ روز پیش ثبت شده است. پیش از پرداخت نهایی، از طریق «افزودن به استعلام» موجودی و قیمت روز را قطعی کنید.
              </span>
            </div>
          )}

          {/* Price Comparison Block */}
          <div className="p-4 rounded-[16px] bg-[#F6F7F9] border border-[#E3E8ED] space-y-2.5">
            {hasPrice ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#5A6875]">قیمت فروش امروز:</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[28px] font-extrabold text-[#0F1D2B] tabular-nums-fa">
                      {formatPriceFa(product.priceToman)}
                    </span>
                    <span className="text-[13px] text-[#5A6875]">تومان</span>
                  </div>
                </div>

                {product.marketRefToman > 0 && (
                  <div className="pt-2 border-t border-[#E3E8ED] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#5A6875]">
                      قیمت مرجع بازار (منبع: {product.marketRefSource}):
                    </span>
                    <div className="flex items-center gap-2 tabular-nums-fa">
                      <span className="font-bold text-[#0F1D2B]">
                        {formatPriceFa(product.marketRefToman)} تومان
                      </span>
                      {product.marketDiffPct !== null && product.marketDiffPct !== 0 && (
                        <span
                          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-bold ${
                            product.marketDiffPct < 0
                              ? 'bg-[#E8F7F1] text-[#1E9E6A]'
                              : 'bg-[#FDECEC] text-[#D93A3A]'
                          }`}
                        >
                          {product.marketDiffPct < 0 ? (
                            <ArrowDown className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <ArrowUp className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>
                            {formatPercentFa(product.marketDiffPct)}{' '}
                            {product.marketDiffPct < 0 ? 'کمتر از مرجع' : 'بیشتر از مرجع'}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="text-[12px] text-[#5A6875] pt-1">
                  آخرین به‌روزرسانی: {formatFullDateTimeFa(product.priceUpdatedAt)}
                </div>
              </>
            ) : (
              <div>
                <div className="text-[18px] font-extrabold text-[#0B2239]">
                  قیمت بر اساس استعلام روز
                </div>
                <p className="text-[13px] text-[#5A6875] mt-1">
                  این کالا به دلیل نوسان ماده اولیه یا ساخت سفارشی، پیش‌فاکتور آنی می‌گیرد.
                </p>
              </div>
            )}
          </div>

          {/* Inventory & Logistics Meta */}
          <div className="grid grid-cols-2 gap-3 text-[13px]">
            <div className="p-3 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED]">
              <div className="text-[11px] text-[#5A6875]">وضعیت انبار</div>
              <div
                className={`font-bold mt-0.5 ${
                  product.stockQty > 0 ? 'text-[#1E9E6A]' : 'text-[#5A6875]'
                }`}
              >
                {product.stockQty > 0
                  ? `موجود (${formatNumberFa(product.stockQty)} ${product.unit})`
                  : 'استعلام موجودی'}
              </div>
            </div>

            <div className="p-3 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED]">
              <div className="text-[11px] text-[#5A6875]">زمان آماده‌سازی</div>
              <div className="font-bold text-[#0F1D2B] mt-0.5 tabular-nums-fa">
                {product.leadTimeDays <= 1
                  ? 'ارسال همان روز یا فردا'
                  : `${formatNumberFa(product.leadTimeDays)} روز کاری`}
              </div>
            </div>

            <div className="p-3 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED]">
              <div className="text-[11px] text-[#5A6875]">حداقل سفارش</div>
              <div className="font-bold text-[#0F1D2B] mt-0.5 tabular-nums-fa">
                {formatNumberFa(product.moq)} {product.unit}
              </div>
            </div>

            <div className="p-3 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED]">
              <div className="text-[11px] text-[#5A6875]">انبار ارسال</div>
              <div className="font-bold text-[#0F1D2B] mt-0.5 truncate">{product.warehouseName}</div>
            </div>
          </div>

          {/* CTAs */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleQuote}
              className="min-h-[48px] w-full rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[15px] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-5 h-5" aria-hidden="true" />
                  <span>به لیست استعلام اضافه شد</span>
                </>
              ) : hasPrice ? (
                <>
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>افزودن به استعلام</span>
                </>
              ) : (
                <span>استعلام قیمت روز</span>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to={`/consult?sku=${encodeURIComponent(product.sku)}`}
                className="min-h-[44px] rounded-[12px] border border-[#E3E8ED] bg-white hover:bg-[#EEF1F5] text-[#0B2239] text-[13px] font-bold flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>مشاوره با کارشناس</span>
              </Link>

              <button
                type="button"
                onClick={() => toggleCompare(product.slug)}
                className={`min-h-[44px] rounded-[12px] border text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  inCompare
                    ? 'bg-[#0B2239] text-white border-[#0B2239]'
                    : 'bg-white text-[#0B2239] border-[#E3E8ED] hover:bg-[#EEF1F5]'
                }`}
              >
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                <span>{inCompare ? 'حذف از مقایسه' : 'افزودن به مقایسه'}</span>
              </button>
            </div>
          </div>

          {/* Trust Row */}
          <div className="pt-3 border-t border-[#E3E8ED] space-y-2 text-[12px] text-[#5A6875]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1E9E6A] shrink-0" aria-hidden="true" />
              <span>ضمانت اصالت قطعه و امکان تعویض تا ۷ روز برای کالای بازنشده</span>
            </div>
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#0B2239] shrink-0" aria-hidden="true" />
              <span>۴۸ ساعت تست کارگاهی برای تابلوهای مونتاژشده</span>
            </div>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#5A6875] hover:text-[#D93A3A] pt-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="underline">قیمت مغایر دیدید؟ قیمت را گزارش دهید</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Full Width Price History Chart */}
      <PriceHistoryChart
        history={priceHistory}
        currentPrice={product.priceToman}
        marketRefPrice={product.marketRefToman}
        marketRefSource={product.marketRefSource}
      />

      {/* Used in Similar Panels */}
      {usedInPanels.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
            کاربرد این قطعه در تابلوهای مشابه
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {usedInPanels.map((item, idx) => (
              <Link
                key={idx}
                to={`/panels/${item.industrySlug}`}
                className="ics-card ics-card-interactive p-5 space-y-1.5"
              >
                <div className="text-[12px] font-bold text-[#0B2239]">{item.industryNameFa}</div>
                <div className="text-[15px] font-extrabold text-[#0F1D2B]">{item.panelNameFa}</div>
                <div className="text-[12px] text-[#5A6875]">مشاهده ساختار و لیست قطعات این صنعت</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Equivalent Parts */}
      {equivalentParts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">قطعات جایگزین و هم‌رده</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {equivalentParts.map((eqP) => (
              <ProductCard key={eqP.id} product={eqP} />
            ))}
          </div>
        </section>
      )}

      {/* Frequently Bought Together */}
      {frequentlyBoughtTogether.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[20px] font-extrabold text-[#0F1D2B]">
            قطعاتی که معمولاً همراه این تجهیز سفارش داده می‌شوند
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {frequentlyBoughtTogether.map((coP) => (
              <ProductCard key={coP.id} product={coP} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Image Modal */}
      {zoomOpen && activeImg && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1D2B]/80 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div className="relative max-w-[900px] w-full bg-white rounded-[16px] overflow-hidden p-2">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="بستن بزرگ‌نمایی"
              className="absolute top-4 left-4 min-w-[44px] min-h-[44px] rounded-full bg-white border border-[#E3E8ED] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <img src={activeImg} alt={product.nameFa} className="w-full max-h-[82vh] object-contain" />
          </div>
        </div>
      )}

      {/* Report Wrong Price Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="bg-white rounded-[16px] border border-[#E3E8ED] max-w-[440px] w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-[18px] font-extrabold text-[#0B2239]">گزارش مغایرت قیمت</h3>
            {reportDone ? (
              <div className="p-4 rounded-[12px] bg-[#E8F7F1] text-[#1E9E6A] text-[14px] font-bold">
                گزارش شما در کارتابل مدیریت قیمت ثبت شد. با تشکر از اطلاع‌رسانی شما.
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[13px] font-bold mb-1">
                    قیمت مشاهده‌شده در بازار (تومان)
                  </label>
                  <input
                    type="number"
                    required
                    value={reportPrice}
                    onChange={(e) => setReportPrice(e.target.value)}
                    placeholder="مثلاً ۲۵۰۰۰۰۰۰"
                    className="ics-input w-full min-h-[44px] px-3 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold mb-1">توضیح یا منبع</label>
                  <textarea
                    rows={3}
                    value={reportMsg}
                    onChange={(e) => setReportMsg(e.target.value)}
                    placeholder="توضیح کوتاه درباره موجودی یا قیمت روز..."
                    className="ics-input w-full p-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold mb-1">شماره تماس (اختیاری)</label>
                  <input
                    type="tel"
                    value={reportPhone}
                    onChange={(e) => setReportPhone(e.target.value)}
                    className="ics-input w-full min-h-[44px] px-3 text-[13px]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] text-[13px] cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold cursor-pointer"
                  >
                    ثبت گزارش
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
