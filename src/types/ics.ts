export interface ProductSpecRow {
  group: 'برق' | 'مکانیکی' | 'محیطی' | 'ارتباطات';
  label: string;
  value: string;
}

export interface ProductItem {
  id: number;
  slug: string;
  sku: string;
  nameFa: string;
  nameEn: string;
  brandSlug: string;
  brandNameFa: string;
  categorySlug: string;
  categoryNameFa: string;
  subCategorySlug: string;
  summaryFa: string;
  descriptionFa: string;
  specs: ProductSpecRow[];
  images: string[];
  datasheetUrl: string;
  unit: string;
  moq: number;
  leadTimeDays: number;
  stockQty: number;
  warehouseName: string;
  isActive: boolean;
  isDeleted: boolean;
  viewCount: number;
  industries: string[];
  createdAt: string;
  updatedAt: string;
  priceToman: number;
  marketRefToman: number;
  marketRefSource: string;
  priceUpdatedAt: string | null;
  isStalePrice: boolean;
  change7dPct: number;
  change30dPct: number;
  lastChangeDate: string | null;
  marketDiffPct: number | null;
  sparkline30d: number[];
}

export interface CategorySummary {
  slug: string;
  nameFa: string;
  iconName: string;
  introFa?: string;
  subCategories: Array<{ slug: string; nameFa: string }>;
  productCount?: number;
}

export interface BrandItem {
  id: number;
  slug: string;
  nameFa: string;
  nameEn: string;
  countryFa: string;
  summaryFa: string;
  productCount?: number;
}

export interface IndustrySummary {
  slug: string;
  nameFa: string;
  shortFa: string;
  heroImage: string;
  panelTypeCount?: number;
  productCount?: number;
}

export interface IndustryDetail extends IndustrySummary {
  painPointsFa: string;
  panelTypes: Array<{ nameFa: string; descFa: string }>;
  plcAnswerYes: boolean;
  plcReasonFa: string;
  checklistCategorySlugs: string[];
  specialNotesFa: string;
  cases: Array<{
    slug: string;
    titleFa: string;
    scopeFa: string;
    resultFa: string;
    yearFa: string;
    imageUrl: string;
    clientPermissionFa: string;
  }>;
}

export interface PriceRecordPoint {
  id: number;
  priceToman: number;
  marketRefToman: number;
  marketRefSource: string;
  source: string;
  note: string;
  recordedAt: string;
}

export interface QuoteItem {
  productId: number;
  slug: string;
  sku: string;
  nameFa: string;
  brandNameFa: string;
  unit: string;
  priceToman: number;
  imageUrl: string;
  qty: number;
  note?: string;
}
