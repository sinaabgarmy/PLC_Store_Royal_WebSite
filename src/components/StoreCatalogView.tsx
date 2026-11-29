import { useMemo, useState } from 'react';
import { Search, Plus, Check, X } from 'lucide-react';
import { CATEGORY_LABELS, FACTORY_INDUSTRY_META } from '../data/catalog.ts';
import type { CatalogPart, FactoryIndustryType, PartCategory } from '../types/automation.ts';
import { SafeImage } from './SafeImage.tsx';

interface StoreCatalogViewProps {
  catalog: CatalogPart[];
  onAddPart: (part: CatalogPart) => void;
  cartQuantities: Record<string, number>;
}

const CATEGORIES: Array<PartCategory | 'all'> = [
  'all',
  'plc',
  'io',
  'hmi',
  'vfd',
  'switchgear',
  'power',
  'enclosure',
  'sensor_tool',
];

const INDUSTRY_FILTERS: Array<FactoryIndustryType | 'all'> = [
  'all',
  'food_pharma',
  'chemical_petro',
  'packaging_line',
  'heavy_steel_cement',
  'water_pump_hvac',
];

export function StoreCatalogView({ catalog, onAddPart, cartQuantities }: StoreCatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<PartCategory | 'all'>('all');
  const [selectedIndustry, setSelectedIndustry] = useState<FactoryIndustryType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePart, setActivePart] = useState<CatalogPart | null>(null);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((part) => {
      if (selectedCategory !== 'all' && part.category !== selectedCategory) return false;
      if (selectedIndustry !== 'all' && !part.industries.includes(selectedIndustry)) return false;
      if (q) {
        const hay = `${part.nameFa} ${part.sku} ${part.brand} ${part.summaryFa}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [catalog, selectedCategory, selectedIndustry, searchQuery]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#0284C7]">کاتالوگ رسمی قطعات ICS</div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            تجهیزات PLC، اتوماسیون صنعتی و تابلو برق
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            برای ثبت استعلام و دریافت پیش‌فاکتور رسمی بدون خطا، قطعات مورد نظر خود را به لیست استعلام اضافه کنید.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس نام، برند یا کد فنی..."
            className="w-full pr-10 pl-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
          />
        </div>
      </div>

      {/* Category & Industry Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">کاربرد در صنعت:</span>
          {INDUSTRY_FILTERS.map((ind) => (
            <button
              key={ind}
              type="button"
              onClick={() => setSelectedIndustry(ind)}
              className={`px-3 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedIndustry === ind
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {ind === 'all' ? 'همه صنایع' : FACTORY_INDUSTRY_META[ind].shortFa}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filteredParts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800">تجهیزی با این فیلتر یافت نشد</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedIndustry('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 text-xs font-medium text-[#0284C7] bg-sky-50 rounded-lg cursor-pointer"
          >
            نمایش همه قطعات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredParts.map((part) => {
            const qtyInCart = cartQuantities[part.sku] ?? 0;
            return (
              <div
                key={part.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActivePart(part)}
                    className="block w-full aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                  >
                    <SafeImage
                      src={part.imageUrl}
                      alt={part.nameFa}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {part.brand} · {part.categoryFa}
                      </span>
                      <span className="font-mono text-[11px]" dir="ltr">
                        {part.sku}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePart(part)}
                      className="text-right block w-full cursor-pointer"
                    >
                      <h3 className="text-base font-semibold text-slate-900 hover:text-[#0284C7] transition-colors leading-snug">
                        {part.nameFa}
                      </h3>
                    </button>

                    <p className="text-xs text-slate-600 leading-relaxed">{part.summaryFa}</p>

                    <div className="text-xs text-slate-500 pt-1">
                      {part.specs.join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs font-medium text-slate-600">{part.leadTimeFa}</div>

                  <button
                    type="button"
                    onClick={() => onAddPart(part)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      qtyInCart > 0
                        ? 'bg-[#0284C7] text-white hover:bg-sky-700'
                        : 'bg-[#0F172A] text-white hover:bg-slate-800'
                    }`}
                  >
                    {qtyInCart > 0 ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{qtyInCart > 0 ? `در لیست (${qtyInCart})` : 'افزودن به استعلام'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activePart && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setActivePart(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="bg-slate-100 aspect-[4/3] md:aspect-auto">
                <SafeImage
                  src={activePart.imageUrl}
                  alt={activePart.nameFa}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {activePart.brand} · {activePart.categoryFa}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActivePart(null)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                      aria-label="بستن جزئیات"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {activePart.nameFa}
                  </h3>

                  <div className="text-xs font-mono text-slate-500" dir="ltr">
                    SKU: {activePart.sku}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{activePart.summaryFa}</p>

                  <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                    {activePart.specs.map((sp) => (
                      <li key={sp}>• {sp}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  <div className="text-xs font-medium text-slate-600">{activePart.leadTimeFa}</div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddPart(activePart);
                      setActivePart(null);
                    }}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    افزودن به لیست استعلام
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
