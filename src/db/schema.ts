import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ProductSpecRow {
  group: 'برق' | 'مکانیکی' | 'محیطی' | 'ارتباطات';
  label: string;
  value: string;
}

export interface IndustryPanelTypeItem {
  nameFa: string;
  descFa: string;
}

export interface IndustryCaseItem {
  slug: string;
  titleFa: string;
  scopeFa: string;
  resultFa: string;
  yearFa: string;
  imageUrl: string;
  clientPermissionFa: string;
}

export interface ConsultationMessageItem {
  sender: 'customer' | 'engineer';
  authorName: string;
  text: string;
  timestamp: string;
}

export interface BomDraftItem {
  sku: string;
  quantity: number;
  reasonFa: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('مدیر سامانه'),
  role: text('role').notNull().default('engineer'), // owner | sales | engineer
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const brands = pgTable('brands', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameFa: text('name_fa').notNull(),
  nameEn: text('name_en').notNull(),
  countryFa: text('country_fa').notNull(),
  summaryFa: text('summary_fa').notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  parentSlug: text('parent_slug'),
  nameFa: text('name_fa').notNull(),
  iconName: text('icon_name').notNull().default('Cpu'),
  introFa: text('intro_fa').notNull(),
  subCategories: jsonb('sub_categories').$type<Array<{ slug: string; nameFa: string }>>().notNull().default([]),
  facets: jsonb('facets').$type<string[]>().notNull().default([]),
});

export const industries = pgTable('industries', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameFa: text('name_fa').notNull(),
  shortFa: text('short_fa').notNull(),
  painPointsFa: text('pain_points_fa').notNull(),
  panelTypes: jsonb('panel_types').$type<IndustryPanelTypeItem[]>().notNull().default([]),
  plcAnswerYes: boolean('plc_answer_yes').notNull().default(true),
  plcReasonFa: text('plc_reason_fa').notNull(),
  checklistCategorySlugs: jsonb('checklist_category_slugs').$type<string[]>().notNull().default([]),
  specialNotesFa: text('special_notes_fa').notNull().default(''),
  heroImage: text('hero_image').notNull().default(''),
  cases: jsonb('cases').$type<IndustryCaseItem[]>().notNull().default([]),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sku: text('sku').notNull().unique(),
  nameFa: text('name_fa').notNull(),
  nameEn: text('name_en').notNull().default(''),
  brandSlug: text('brand_slug').notNull(),
  categorySlug: text('category_slug').notNull(),
  subCategorySlug: text('sub_category_slug').notNull().default(''),
  summaryFa: text('summary_fa').notNull(),
  descriptionFa: text('description_fa').notNull().default(''),
  specs: jsonb('specs').$type<ProductSpecRow[]>().notNull().default([]),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  datasheetUrl: text('datasheet_url').notNull().default(''),
  unit: text('unit').notNull().default('عدد'),
  moq: integer('moq').notNull().default(1),
  leadTimeDays: integer('lead_time_days').notNull().default(1),
  stockQty: integer('stock_qty').notNull().default(0),
  warehouseName: text('warehouse_name').notNull().default('انبار مرکزی تهران'),
  isActive: boolean('is_active').notNull().default(true),
  isDeleted: boolean('is_deleted').notNull().default(false),
  viewCount: integer('view_count').notNull().default(0),
  industries: jsonb('industries').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Immutable append-only price history ledger
export const priceRecords = pgTable('price_records', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  priceToman: integer('price_toman').notNull(), // 0 means quote-required
  marketRefToman: integer('market_ref_toman').notNull().default(0),
  marketRefSource: text('market_ref_source').notNull().default('میانگین بازار صنعتی لاله‌زار'),
  source: text('source').notNull().default('admin'), // admin | import | reference | seed
  actorEmail: text('actor_email').notNull().default('system'),
  note: text('note').notNull().default(''),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});

export const panelRequests = pgTable('panel_requests', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  customerName: text('customer_name').notNull().default(''),
  phone: text('phone').notNull(),
  industrySlug: text('industry_slug').notNull(),
  answers: jsonb('answers').$type<Record<string, unknown>>().notNull().default({}),
  attachments: jsonb('attachments').$type<string[]>().notNull().default([]),
  isCallbackOnly: boolean('is_callback_only').notNull().default(false),
  status: text('status').notNull().default('new'), // new | reviewing | quoted | won | lost
  assignedTo: text('assigned_to').notNull().default(''),
  internalNotes: text('internal_notes').notNull().default(''),
  humanReply: text('human_reply').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const consultations = pgTable('consultations', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  customerName: text('customer_name').notNull().default(''),
  phone: text('phone').notNull(),
  industrySlug: text('industry_slug').notNull().default('general-workshops'),
  messages: jsonb('messages').$type<ConsultationMessageItem[]>().notNull().default([]),
  aiDraftReply: text('ai_draft_reply').notNull().default(''),
  aiDraftArchitecture: text('ai_draft_architecture').notNull().default(''),
  aiDraftQuestions: jsonb('ai_draft_questions').$type<string[]>().notNull().default([]),
  aiDraftItems: jsonb('ai_draft_items').$type<BomDraftItem[]>().notNull().default([]),
  status: text('status').notNull().default('ai_done'), // draft | ai_done | reviewing | human_answered | closed
  assignedTo: text('assigned_to').notNull().default(''),
  humanReply: text('human_reply').notNull().default(''),
  confirmedItems: jsonb('confirmed_items').$type<BomDraftItem[]>().notNull().default([]),
  repliedAt: timestamp('replied_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rfqs = pgTable('rfqs', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  items: jsonb('items').$type<Array<{ productId: number; sku: string; nameFa: string; qty: number; priceToman: number }>>().notNull().default([]),
  customerName: text('customer_name').notNull().default(''),
  phone: text('phone').notNull(),
  company: text('company').notNull().default(''),
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('new'), // new | reviewing | quoted | closed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const priceReports = pgTable('price_reports', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  sku: text('sku').notNull(),
  reportedPriceToman: integer('reported_price_toman').notNull(),
  message: text('message').notNull().default(''),
  phone: text('phone').notNull().default(''),
  status: text('status').notNull().default('open'), // open | resolved
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  url: text('url').notNull(),
  title: text('title').notNull(),
  altFa: text('alt_fa').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  beforeData: jsonb('before_data').$type<Record<string, unknown> | null>(),
  afterData: jsonb('after_data').$type<Record<string, unknown> | null>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleFa: text('title_fa').notNull(),
  excerptFa: text('excerpt_fa').notNull(),
  bodyFa: text('body_fa').notNull(),
  industrySlug: text('industry_slug').notNull().default(''),
  seoTitle: text('seo_title').notNull(),
  seoDescription: text('seo_description').notNull(),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
});
