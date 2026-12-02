import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Edit3, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { PlaceholderFrame } from '../../components/PlaceholderFrame.tsx';
import { formatNumberFa, formatPriceFa, updatePageMeta } from '../../lib/format.ts';
import type { BrandItem, CategorySummary, IndustrySummary, ProductItem, ProductSpecRow } from '../../types/ics.ts';
import { useAdminAuth } from './AdminAuthContext.tsx';

export function AdminProductsPage() {
  const { adminUser, adminFetch } = useAdminAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [industries, setIndustries] = useState<IndustrySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);

  // Modal state
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [sku, setSku] = useState('');
  const [slug, setSlug] = useState('');
  const [nameFa, setNameFa] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [subCategorySlug, setSubCategorySlug] = useState('');
  const [summaryFa, setSummaryFa] = useState('');
  const [descriptionFa, setDescriptionFa] = useState('');
  const [priceToman, setPriceToman] = useState('0');
  const [marketRefToman, setMarketRefToman] = useState('0');
  const [marketRefSource, setMarketRefSource] = useState('میانگین استعلام بازار تهران');
  const [stockQty, setStockQty] = useState('0');
  const [moq, setMoq] = useState('1');
  const [leadTimeDays, setLeadTimeDays] = useState('1');
  const [unit, setUnit] = useState('عدد');
  const [warehouseName, setWarehouseName] = useState('انبار مرکزی تهران');
  const [datasheetUrl, setDatasheetUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [specs, setSpecs] = useState<ProductSpecRow[]>([
    { group: 'برق', label: 'تغذیه', value: '' },
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/products');
      if (res.ok) {
        const d = await res.json();
        setProducts(d.products || []);
        setCategories(d.categories || []);
        setBrands(d.brands || []);
        setIndustries(d.industries || []);
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    updatePageMeta('مدیریت محصولات | پنل ICS', 'ایجاد، ویرایش، کپی و مدیریت تصاویر محصولات.');
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setSku('');
    setSlug('');
    setNameFa('');
    setNameEn('');
    setBrandSlug(brands[0]?.slug || 'siemens');
    setCategorySlug(categories[0]?.slug || 'plc');
    setSubCategorySlug('');
    setSummaryFa('');
    setDescriptionFa('');
    setPriceToman('0');
    setMarketRefToman('0');
    setMarketRefSource('میانگین استعلام بازار تهران');
    setStockQty('5');
    setMoq('1');
    setLeadTimeDays('1');
    setUnit('عدد');
    setWarehouseName('انبار مرکزی تهران');
    setDatasheetUrl('');
    setIsActive(true);
    setImages([]);
    setSelectedIndustries([]);
    setSpecs([{ group: 'برق', label: 'ولتاژ کاری', value: '24VDC' }]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: ProductItem) => {
    setEditingProduct(p);
    setSku(p.sku);
    setSlug(p.slug);
    setNameFa(p.nameFa);
    setNameEn(p.nameEn);
    setBrandSlug(p.brandSlug);
    setCategorySlug(p.categorySlug);
    setSubCategorySlug(p.subCategorySlug);
    setSummaryFa(p.summaryFa);
    setDescriptionFa(p.descriptionFa);
    setPriceToman(String(p.priceToman));
    setMarketRefToman(String(p.marketRefToman));
    setMarketRefSource(p.marketRefSource || 'میانگین استعلام بازار تهران');
    setStockQty(String(p.stockQty));
    setMoq(String(p.moq));
    setLeadTimeDays(String(p.leadTimeDays));
    setUnit(p.unit);
    setWarehouseName(p.warehouseName);
    setDatasheetUrl(p.datasheetUrl);
    setIsActive(p.isActive);
    setImages(p.images || []);
    setSelectedIndustries(p.industries || []);
    setSpecs(p.specs.length > 0 ? p.specs : [{ group: 'برق', label: '', value: '' }]);
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const res = await adminFetch('/api/admin/media', {
        method: 'POST',
        body: JSON.stringify({
          title: nameFa || file.name,
          altFa: nameFa || file.name,
          dataUrl: reader.result,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || 'خطا در آپلود تصویر');
        return;
      }
      setImages((prev) => [...prev, json.media.url]);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    const payload = {
      sku,
      slug,
      nameFa,
      nameEn,
      brandSlug,
      categorySlug,
      subCategorySlug,
      summaryFa,
      descriptionFa,
      priceToman: Number(priceToman || 0),
      marketRefToman: Number(marketRefToman || 0),
      marketRefSource,
      stockQty: Number(stockQty || 0),
      moq: Number(moq || 1),
      leadTimeDays: Number(leadTimeDays || 1),
      unit,
      warehouseName,
      datasheetUrl,
      isActive,
      images,
      industries: selectedIndustries,
      specs: specs.filter((s) => s.label.trim() && s.value.trim()),
    };

    try {
      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PATCH' : 'POST';
      const res = await adminFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ذخیره محصول');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'خطا در ذخیره');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) await loadData();
  };

  const handleRestore = async (id: number) => {
    const res = await adminFetch(`/api/admin/products/${id}/restore`, { method: 'POST' });
    if (res.ok) await loadData();
  };

  const handleDuplicate = async (id: number) => {
    const res = await adminFetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
    if (res.ok) await loadData();
  };

  const canEdit = adminUser?.role === 'owner' || adminUser?.role === 'sales';
  const canDelete = adminUser?.role === 'owner';

  const visible = products.filter((p) => {
    if (!showDeleted && p.isDeleted) return false;
    if (showDeleted && !p.isDeleted) return false;
    if (!search.trim()) return true;
    const s = search.trim().toLowerCase();
    return (
      p.nameFa.toLowerCase().includes(s) ||
      p.sku.toLowerCase().includes(s) ||
      p.brandNameFa.toLowerCase().includes(s)
    );
  });

  const activeCategoryObj = categories.find((c) => c.slug === categorySlug);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold text-[#0B2239]">مدیریت کامل محصولات</h1>
          <p className="text-[13px] text-[#5A6875]">
            ایجاد، ویرایش همه فیلدها، کپی، تصویر اختصاصی یکتا و تنظیم موجودی
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] hover:bg-[#CF6408] text-white text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>افزودن محصول جدید</span>
          </button>
        )}
      </div>

      <div className="ics-card p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو در محصولات با نام یا کد فنی..."
          className="ics-input min-h-[42px] px-3.5 text-[13px] flex-1 min-w-[220px] max-w-[360px]"
        />

        <label className="inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(e) => setShowDeleted(e.target.checked)}
            className="w-4 h-4 accent-[#0B2239]"
          />
          <span>نمایش کالاهای حذف‌شده (بازیابی)</span>
        </label>
      </div>

      {loading ? (
        <div className="h-[300px] rounded-[16px] ics-skeleton" />
      ) : (
        <div className="ics-card overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13px] border-collapse">
            <thead className="bg-[#EEF1F5] border-b border-[#E3E8ED] text-[#5A6875]">
              <tr>
                <th className="py-3 px-3 text-right">تصویر</th>
                <th className="py-3 px-3 text-right">نام و کد فنی</th>
                <th className="py-3 px-3 text-right">دسته / برند</th>
                <th className="py-3 px-3 text-right">قیمت روز</th>
                <th className="py-3 px-3 text-right">موجودی</th>
                <th className="py-3 px-3 text-right">وضعیت</th>
                <th className="py-3 px-3 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8ED]">
              {visible.map((p) => (
                <tr key={p.id} className="hover:bg-[#F6F7F9]">
                  <td className="py-2.5 px-3 w-[76px]">
                    <div className="w-14 h-10 rounded-[8px] overflow-hidden bg-[#EEF1F5] border border-[#E3E8ED]">
                      {p.images[0] ? (
                        <img src={p.images[0]} alt={p.nameFa} className="w-full h-full object-cover" />
                      ) : (
                        <PlaceholderFrame kind="product" className="w-full h-full p-0 text-[9px] border-0" />
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-[#0F1D2B]">{p.nameFa}</div>
                    <div className="font-mono-ltr text-[11px] text-[#8B97A3]">{p.sku}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#5A6875]">
                    {p.categoryNameFa} · {p.brandNameFa}
                  </td>
                  <td className="py-2.5 px-3 font-bold tabular-nums-fa">
                    {p.priceToman > 0 ? `${formatPriceFa(p.priceToman)} تومان` : 'استعلام'}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums-fa">
                    {formatNumberFa(p.stockQty)} {p.unit}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        p.isActive ? 'bg-[#E8F7F1] text-[#1E9E6A]' : 'bg-[#EEF1F5] text-[#5A6875]'
                      }`}
                    >
                      {p.isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {!p.isDeleted && canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="ویرایش کامل"
                            className="min-w-[36px] min-h-[36px] rounded-[8px] border border-[#E3E8ED] flex items-center justify-center hover:bg-[#EEF1F5] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4 text-[#0B2239]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p.id)}
                            title="کپی محصول"
                            className="min-w-[36px] min-h-[36px] rounded-[8px] border border-[#E3E8ED] flex items-center justify-center hover:bg-[#EEF1F5] cursor-pointer"
                          >
                            <Copy className="w-4 h-4 text-[#5A6875]" />
                          </button>
                        </>
                      )}
                      {!p.isDeleted && canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          title="حذف نرم"
                          className="min-w-[36px] min-h-[36px] rounded-[8px] border border-[#E3E8ED] flex items-center justify-center hover:bg-[#FDECEC] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 text-[#D93A3A]" />
                        </button>
                      )}
                      {p.isDeleted && canDelete && (
                        <button
                          type="button"
                          onClick={() => handleRestore(p.id)}
                          className="min-h-[36px] px-3 rounded-[8px] bg-[#0B2239] text-white text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>بازیابی</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D2B]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] border border-[#E3E8ED] max-w-[820px] w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-[#E3E8ED] flex items-center justify-between">
              <h2 className="text-[18px] font-extrabold text-[#0B2239]">
                {editingProduct ? `ویرایش محصول: ${editingProduct.sku}` : 'افزودن محصول جدید'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E3E8ED] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-[10px] bg-[#FDECEC] text-[#D93A3A] text-[13px] font-bold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-bold mb-1">کد فنی (SKU) *</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px] font-mono-ltr"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">شناسه نشانی (Slug)</label>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="اختیاری (خودکار ساخته می‌شود)"
                    className="ics-input w-full min-h-[40px] px-3 text-[13px] font-mono-ltr"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">نام انگلیسی مدل</label>
                  <input
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px] font-mono-ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1">نام کامل فارسی محصول *</label>
                <input
                  required
                  value={nameFa}
                  onChange={(e) => setNameFa(e.target.value)}
                  className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-bold mb-1">برند *</label>
                  <select
                    value={brandSlug}
                    onChange={(e) => setBrandSlug(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  >
                    {brands.map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.nameFa}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">دسته‌بندی *</label>
                  <select
                    value={categorySlug}
                    onChange={(e) => {
                      setCategorySlug(e.target.value);
                      setSubCategorySlug('');
                    }}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nameFa}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">زیرمجموعه</label>
                  <select
                    value={subCategorySlug}
                    onChange={(e) => setSubCategorySlug(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  >
                    <option value="">انتخاب زیرمجموعه...</option>
                    {(activeCategoryObj?.subCategories || []).map((sc) => (
                      <option key={sc.slug} value={sc.slug}>
                        {sc.nameFa}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[12px] font-bold mb-1">قیمت فروش (تومان)</label>
                  <input
                    type="number"
                    min="0"
                    value={priceToman}
                    onChange={(e) => setPriceToman(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">قیمت مرجع بازار (تومان)</label>
                  <input
                    type="number"
                    min="0"
                    value={marketRefToman}
                    onChange={(e) => setMarketRefToman(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">موجودی انبار</label>
                  <input
                    type="number"
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">حداقل سفارش / واحد</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="1"
                      value={moq}
                      onChange={(e) => setMoq(e.target.value)}
                      className="ics-input w-16 min-h-[40px] px-2 text-[13px]"
                    />
                    <input
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="ics-input flex-1 min-h-[40px] px-2 text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-bold mb-1">زمان تحویل (روز کاری)</label>
                  <input
                    type="number"
                    min="0"
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">نام انبار</label>
                  <input
                    value={warehouseName}
                    onChange={(e) => setWarehouseName(e.target.value)}
                    className="ics-input w-full min-h-[40px] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold mb-1">نشانی کاتالوگ فنی (PDF)</label>
                  <input
                    value={datasheetUrl}
                    onChange={(e) => setDatasheetUrl(e.target.value)}
                    placeholder="/datasheets/..."
                    className="ics-input w-full min-h-[40px] px-3 text-[13px] font-mono-ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1">خلاصه کوتاه</label>
                <textarea
                  rows={2}
                  value={summaryFa}
                  onChange={(e) => setSummaryFa(e.target.value)}
                  className="ics-input w-full p-2.5 text-[13px]"
                />
              </div>

              {/* Images with Reorder & Upload */}
              <div className="p-3.5 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold">تصاویر محصول (تصویر یکتا، اولین تصویر اصلی است)</span>
                  <label className="min-h-[36px] px-3 rounded-[8px] bg-[#0B2239] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>آپلود تصویر جدید</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative w-24 h-20 rounded-[8px] overflow-hidden border border-[#E3E8ED] bg-white">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, i) => i !== idx))}
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#D93A3A] text-white text-[11px] flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [img, ...images.filter((_, i) => i !== idx)];
                            setImages(next);
                          }}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0B2239]/80 text-white text-[10px] cursor-pointer"
                        >
                          اصلی شود
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Industries */}
              <div>
                <label className="block text-[12px] font-bold mb-1.5">صنایع مرتبط</label>
                <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto p-2 rounded-[10px] border border-[#E3E8ED]">
                  {industries.map((ind) => {
                    const checked = selectedIndustries.includes(ind.slug);
                    return (
                      <button
                        key={ind.slug}
                        type="button"
                        onClick={() =>
                          setSelectedIndustries(
                            checked
                              ? selectedIndustries.filter((s) => s !== ind.slug)
                              : [...selectedIndustries, ind.slug]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${
                          checked
                            ? 'bg-[#0B2239] text-white border-[#0B2239]'
                            : 'bg-white text-[#5A6875] border-[#E3E8ED]'
                        }`}
                      >
                        {ind.nameFa}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Technical Specs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold">مشخصات فنی</span>
                  <button
                    type="button"
                    onClick={() => setSpecs([...specs, { group: 'برق', label: '', value: '' }])}
                    className="text-[12px] text-[#0B2239] font-bold cursor-pointer"
                  >
                    + افزودن مشخصه
                  </button>
                </div>
                {specs.map((sp, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <select
                      value={sp.group}
                      onChange={(e) => {
                        const next = [...specs];
                        next[idx] = { ...next[idx], group: e.target.value as ProductSpecRow['group'] };
                        setSpecs(next);
                      }}
                      className="col-span-3 ics-input min-h-[36px] px-2 text-[12px]"
                    >
                      <option value="برق">برق</option>
                      <option value="مکانیکی">مکانیکی</option>
                      <option value="محیطی">محیطی</option>
                      <option value="ارتباطات">ارتباطات</option>
                    </select>
                    <input
                      value={sp.label}
                      onChange={(e) => {
                        const next = [...specs];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setSpecs(next);
                      }}
                      placeholder="نام مشخصه"
                      className="col-span-4 ics-input min-h-[36px] px-2 text-[12px]"
                    />
                    <input
                      value={sp.value}
                      onChange={(e) => {
                        const next = [...specs];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setSpecs(next);
                      }}
                      placeholder="مقدار"
                      className="col-span-4 ics-input min-h-[36px] px-2 text-[12px] font-mono-ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setSpecs(specs.filter((_, i) => i !== idx))}
                      className="col-span-1 text-[#D93A3A] text-[14px] font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-[13px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#0B2239]"
                />
                <span>نمایش فعال در فروشگاه عمومی</span>
              </label>

              <div className="pt-3 border-t border-[#E3E8ED] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-[12px] border border-[#E3E8ED] text-[13px] cursor-pointer"
                >
                  بستن
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-6 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold cursor-pointer"
                >
                  {saving ? 'در حال ذخیره...' : 'ذخیره اطلاعات محصول'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
