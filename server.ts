import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import compression from 'compression';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  articles,
  auditLogs,
  brands,
  categories,
  consultations,
  industries,
  mediaAssets,
  panelRequests,
  priceRecords,
  priceReports,
  products,
  rfqs,
  users,
  type BomDraftItem,
  type ConsultationMessageItem,
  type ProductSpecRow,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');
const DAY_MS = 86400000;
const STALE_DAYS_THRESHOLD = 30;

// ==================== RATE LIMITING ====================
// Generic in-memory sliding-window rate limiter keyed by client IP.
// NOTE: single-instance only. When scaling to multiple replicas behind a load
// balancer, replace the Maps with a shared Redis store (e.g. rate-limit-redis).
interface RateRule {
  windowMs: number;
  max: number;
}

const rateMaps = new Map<string, Map<string, number[]>>();

function isRateLimited(
  bucket: string,
  key: string,
  { windowMs, max }: RateRule,
): boolean {
  let map = rateMaps.get(bucket);
  if (!map) {
    map = new Map<string, number[]>();
    rateMaps.set(bucket, map);
  }
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (map.get(key) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= max) {
    map.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  map.set(key, timestamps);
  return false;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0]!.trim();
  }
  return req.ip || 'unknown';
}

// Express middleware factory for public endpoints.
function rateLimit(rule: RateRule, bucketName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (isRateLimited(bucketName, getClientIp(req), rule)) {
      res.status(429).json({
        error: 'تعداد درخواست‌ها از این/IP بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
      });
      return;
    }
    next();
  };
}

// Periodic cleanup so the in-memory maps do not grow unboundedly.
setInterval(() => {
  const cutoff = Date.now() - 3600000;
  for (const map of rateMaps.values()) {
    for (const [key, timestamps] of map) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) map.delete(key);
      else map.set(key, fresh);
    }
  }
}, 10 * 60 * 1000).unref();

function cleanText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function normalizePhone(phone: string): string {
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  let out = '';
  for (const ch of phone) {
    const pIdx = persianDigits.indexOf(ch);
    const aIdx = arabicDigits.indexOf(ch);
    if (pIdx >= 0) out += String(pIdx);
    else if (aIdx >= 0) out += String(aIdx);
    else if (/[0-9+]/.test(ch)) out += ch;
  }
  return out.slice(0, 20);
}

function isValidImagePath(url: string): boolean {
  if (!url) return false;
  if (url.includes('aistudio')) return false;
  return (
    url.startsWith('/src/assets/') ||
    url.startsWith('/uploads/') ||
    url.startsWith('https://') ||
    url.startsWith('http://')
  );
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('کلید API جمنای روی سرور پیکربندی نشده است.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function writeAuditLog(params: {
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | number;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
}) {
  try {
    await db.insert(auditLogs).values({
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      beforeData: params.beforeData ?? null,
      afterData: params.afterData ?? null,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

export interface ProjectedProduct {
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

function findClosestRecordBefore(
  records: Array<{ priceToman: number; recordedAt: Date }>,
  targetMs: number
) {
  const priced = records.filter((r) => r.priceToman > 0);
  if (priced.length === 0) return null;
  let candidate = priced[0];
  for (const r of priced) {
    if (r.recordedAt.getTime() <= targetMs) {
      candidate = r;
    } else {
      break;
    }
  }
  return candidate;
}

async function loadProjectedProducts(includeDeleted = false): Promise<ProjectedProduct[]> {
  await ensureSeeded();

  const [allProds, allPrices, allBrands, allCats] = await Promise.all([
    db.select().from(products).orderBy(desc(products.createdAt)),
    db.select().from(priceRecords).orderBy(asc(priceRecords.recordedAt), asc(priceRecords.id)),
    db.select().from(brands),
    db.select().from(categories),
  ]);

  const brandMap = new Map(allBrands.map((b) => [b.slug, b]));
  const catMap = new Map(allCats.map((c) => [c.slug, c]));
  const priceMap = new Map<number, typeof allPrices>();

  for (const pr of allPrices) {
    const arr = priceMap.get(pr.productId);
    if (arr) arr.push(pr);
    else priceMap.set(pr.productId, [pr]);
  }

  const now = Date.now();
  const result: ProjectedProduct[] = [];

  for (const p of allProds) {
    if (!includeDeleted && p.isDeleted) continue;
    const records = priceMap.get(p.id) || [];
    const latest = records.length > 0 ? records[records.length - 1] : null;
    const priceToman = latest ? latest.priceToman : 0;
    const marketRefToman = latest ? latest.marketRefToman : 0;
    const marketRefSource = latest?.marketRefSource || '';
    const priceUpdatedAt = latest ? latest.recordedAt.toISOString() : null;
    const isStalePrice =
      priceToman > 0 && latest ? now - latest.recordedAt.getTime() > STALE_DAYS_THRESHOLD * DAY_MS : false;

    let change7dPct = 0;
    let change30dPct = 0;
    let lastChangeDate: string | null = priceUpdatedAt;

    if (priceToman > 0) {
      const ref7 = findClosestRecordBefore(records, now - 7 * DAY_MS);
      if (ref7 && ref7.priceToman > 0) {
        change7dPct = Math.round(((priceToman - ref7.priceToman) / ref7.priceToman) * 1000) / 10;
      }
      const ref30 = findClosestRecordBefore(records, now - 30 * DAY_MS);
      if (ref30 && ref30.priceToman > 0) {
        change30dPct = Math.round(((priceToman - ref30.priceToman) / ref30.priceToman) * 1000) / 10;
      }

      // Find most recent date where price changed vs previous record
      for (let i = records.length - 1; i >= 1; i--) {
        if (records[i].priceToman !== records[i - 1].priceToman) {
          lastChangeDate = records[i].recordedAt.toISOString();
          break;
        }
      }
    }

    const marketDiffPct =
      priceToman > 0 && marketRefToman > 0
        ? Math.round(((priceToman - marketRefToman) / marketRefToman) * 1000) / 10
        : null;

    const recentPriced = records
      .filter((r) => r.priceToman > 0 && r.recordedAt.getTime() >= now - 45 * DAY_MS)
      .map((r) => r.priceToman);
    const sparkline30d =
      recentPriced.length >= 2
        ? recentPriced.slice(-12)
        : records.filter((r) => r.priceToman > 0).slice(-12).map((r) => r.priceToman);

    const safeImages = (p.images || []).filter(isValidImagePath);

    result.push({
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      nameFa: p.nameFa,
      nameEn: p.nameEn,
      brandSlug: p.brandSlug,
      brandNameFa: brandMap.get(p.brandSlug)?.nameFa || p.brandSlug,
      categorySlug: p.categorySlug,
      categoryNameFa: catMap.get(p.categorySlug)?.nameFa || p.categorySlug,
      subCategorySlug: p.subCategorySlug,
      summaryFa: p.summaryFa,
      descriptionFa: p.descriptionFa,
      specs: p.specs || [],
      images: safeImages,
      datasheetUrl: p.datasheetUrl || '',
      unit: p.unit,
      moq: p.moq,
      leadTimeDays: p.leadTimeDays,
      stockQty: p.stockQty,
      warehouseName: p.warehouseName,
      isActive: p.isActive,
      isDeleted: p.isDeleted,
      viewCount: p.viewCount,
      industries: p.industries || [],
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      priceToman,
      marketRefToman,
      marketRefSource,
      priceUpdatedAt,
      isStalePrice,
      change7dPct,
      change30dPct,
      lastChangeDate,
      marketDiffPct,
      sparkline30d,
    });
  }

  return result;
}

function matchesProductQuery(p: ProjectedProduct, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystacks = [
    p.nameFa,
    p.nameEn,
    p.sku,
    p.brandSlug,
    p.brandNameFa,
    p.categorySlug,
    p.categoryNameFa,
    p.summaryFa,
    ...p.specs.flatMap((s) => [s.label, s.value]),
  ];
  return haystacks.some((h) => (h || '').toLowerCase().includes(q));
}

function extractFacetValue(p: ProjectedProduct, facetKey: string): string | null {
  const specsText = p.specs.map((s) => `${s.label} ${s.value}`).join(' | ').toLowerCase();
  switch (facetKey) {
    case 'outputType': {
      if (specsText.includes('transistor')) return 'ترانزیستور';
      if (specsText.includes('relay')) return 'رله';
      if (specsText.includes('ssr') || specsText.includes('4-20')) return 'جریان / SSR';
      return null;
    }
    case 'ipRating': {
      const m = specsText.match(/ip\s*\d{2}k?/i);
      return m ? m[0].replace(/\s+/g, '').toUpperCase() : null;
    }
    case 'powerKw': {
      const m = specsText.match(/(\d+(?:\.\d+)?)\s*kw/i);
      return m ? `${m[1]} kW` : null;
    }
    case 'poles': {
      if (specsText.includes('3 pole') || specsText.includes('3p')) return '۳ پل';
      if (specsText.includes('2 pole') || specsText.includes('2p')) return '۲ پل';
      if (specsText.includes('4 pole') || specsText.includes('4p')) return '۴ پل';
      return null;
    }
    case 'crossSectionMm2': {
      const m = specsText.match(/(\d+(?:\.\d+)?)\s*mm²/i);
      return m ? `${m[1]} mm²` : null;
    }
    case 'coilVoltage':
    case 'voltage': {
      if (specsText.includes('1000vdc')) return '1000VDC';
      if (specsText.includes('380')) return '380V سه‌فاز';
      if (specsText.includes('220vac') || specsText.includes('230vac') || specsText.includes('220v'))
        return '220V تک‌فاز';
      if (specsText.includes('24vdc')) return '24VDC';
      return null;
    }
    default:
      return null;
  }
}

async function assertUniqueProductImages(
  candidateImages: string[],
  excludeProductId?: number
): Promise<string | null> {
  if (candidateImages.length === 0) return null;
  const activeProds = await db
    .select({ id: products.id, sku: products.sku, nameFa: products.nameFa, images: products.images })
    .from(products)
    .where(eq(products.isDeleted, false));

  for (const img of candidateImages) {
    for (const other of activeProds) {
      if (excludeProductId !== undefined && other.id === excludeProductId) continue;
      if ((other.images || []).includes(img)) {
        return `تصویر انتخاب‌شده هم‌اکنون به کالای دیگری (${other.sku} — ${other.nameFa}) اختصاص دارد. اختصاص تصویر تکراری مجاز نیست.`;
      }
    }
  }
  return null;
}

function generateRandomTrackingCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `${prefix}-${suffix}`;
}

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === 'true') {
  // Required behind Cloud Run / nginx / ALB so req.ip and rate limiting see
  // the real client address instead of the proxy's.
  app.set('trust proxy', 1);
}
app.use(compression());
app.use(express.json({ limit: '6mb' }));

// Basic security headers for API responses (helmet is optional; keep a
// dependency-free fallback so the server runs even without it installed).
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const helmetModule = await import('helmet');
  const helmet = helmetModule.default || helmetModule;
  app.use(
    helmet({
      contentSecurityPolicy: false, // SPA + AI Studio injects inline scripts
      crossOriginEmbedderPolicy: false,
    }),
  );
} catch {
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
}

// Global abuse protection for all API endpoints (per IP).
app.use('/api', rateLimit({ windowMs: 60000, max: 240 }, 'api-global'));

// Stricter limits on write endpoints that trigger AI / DB side effects.
const submitLimiter = rateLimit({ windowMs: 3600000, max: 10 }, 'submit');
app.post('/api/rfqs', submitLimiter);
app.post('/api/panel-requests', submitLimiter);
app.post('/api/price-reports', submitLimiter);
app.post('/api/track/:code/reply', rateLimit({ windowMs: 3600000, max: 20 }, 'track-reply'));

// Serve uploaded media from /public/uploads
if (!fs.existsSync(PUBLIC_UPLOADS_DIR)) {
  fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { maxAge: '7d' }));

// --- Health checks (for uptime monitoring & deployment platforms) ---
let dbHealthy = false;
async function checkDatabase(): Promise<boolean> {
  try {
    await db.select({ id: products.id }).from(products).limit(1);
    return true;
  } catch (err) {
    console.error('Health check: database unreachable:', (err as Error).message);
    return false;
  }
}

app.get('/healthz', (_req: Request, res: Response) => {
  res.json({ ok: true, uptimeSec: Math.round(process.uptime()) });
});

app.get('/api/health', async (_req: Request, res: Response) => {
  dbHealthy = await checkDatabase();
  const payload = {
    ok: dbHealthy,
    database: dbHealthy ? 'up' : 'down',
    aiConsultant: process.env.AI_CONSULTANT_ENABLED !== 'false' && Boolean(process.env.GEMINI_API_KEY),
    version: process.env.APP_VERSION || 'dev',
    time: new Date().toISOString(),
  };
  res.status(dbHealthy ? 200 : 503).json(payload);
});

// Re-check the database periodically so deploys can gate on readiness.
setInterval(async () => {
  dbHealthy = await checkDatabase();
}, 60000).unref();

// ==================== PUBLIC ROUTES ====================

app.get('/api/home', async (_req: Request, res: Response) => {
  try {
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const [allIndustries, allCategories, allBrands] = await Promise.all([
      db.select().from(industries).orderBy(asc(industries.id)),
      db.select().from(categories).orderBy(asc(categories.id)),
      db.select().from(brands).orderBy(asc(brands.id)),
    ]);

    const priced = projected.filter((p) => p.priceToman > 0);
    const sortedByDate = [...priced].sort(
      (a, b) => new Date(b.priceUpdatedAt || 0).getTime() - new Date(a.priceUpdatedAt || 0).getTime()
    );
    const lastUpdatedAt = sortedByDate[0]?.priceUpdatedAt || new Date().toISOString();

    const riser = [...priced].sort((a, b) => b.change30dPct - a.change30dPct)[0] || null;
    const faller = [...priced].sort((a, b) => a.change30dPct - b.change30dPct)[0] || null;

    // Featured 8 products (diverse categories with photos prioritized)
    const withImage = priced.filter((p) => p.images.length > 0);
    const withoutImage = priced.filter((p) => p.images.length === 0);
    const featuredParts = [...withImage, ...withoutImage].slice(0, 8);

    // Top 4 price drops
    const biggestDrops = [...priced]
      .filter((p) => p.change30dPct < 0 || p.change7dPct < 0)
      .sort((a, b) => a.change30dPct - b.change30dPct)
      .slice(0, 4);

    const industryCards = allIndustries.map((ind) => ({
      slug: ind.slug,
      nameFa: ind.nameFa,
      shortFa: ind.shortFa,
      heroImage: ind.heroImage,
      panelTypeCount: ind.panelTypes.length,
      productCount: projected.filter((p) => p.industries.includes(ind.slug)).length,
    }));

    const categoryCards = allCategories.map((c) => ({
      slug: c.slug,
      nameFa: c.nameFa,
      iconName: c.iconName,
      subCategories: c.subCategories,
      productCount: projected.filter((p) => p.categorySlug === c.slug).length,
    }));

    const brandCards = allBrands.map((b) => ({
      ...b,
      productCount: projected.filter((p) => p.brandSlug === b.slug).length,
    }));

    res.json({
      marketStrip: {
        lastUpdatedAt,
        activeSkusCount: projected.length,
        biggestRiser: riser
          ? { slug: riser.slug, nameFa: riser.nameFa, sku: riser.sku, pct: riser.change30dPct }
          : null,
        biggestFaller: faller
          ? { slug: faller.slug, nameFa: faller.nameFa, sku: faller.sku, pct: faller.change30dPct }
          : null,
      },
      featuredParts,
      biggestDrops,
      industries: industryCards,
      categories: categoryCards,
      brands: brandCards,
    });
  } catch (err) {
    console.error('/api/home error:', err);
    res.status(500).json({ error: 'خطا در دریافت اطلاعات صفحه اصلی' });
  }
});

app.get('/api/search', async (req: Request, res: Response) => {
  try {
    const q = cleanText(req.query.q, 120);
    const category = cleanText(req.query.category, 60);
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const [allCategories, allIndustries] = await Promise.all([
      db.select().from(categories),
      db.select().from(industries),
    ]);

    let matchedProds = projected.filter((p) => matchesProductQuery(p, q));
    if (category) {
      matchedProds = matchedProds.filter((p) => p.categorySlug === category);
    }

    const qLower = q.toLowerCase();
    const matchedCategories = qLower
      ? allCategories.filter(
          (c) =>
            c.nameFa.toLowerCase().includes(qLower) ||
            c.slug.toLowerCase().includes(qLower) ||
            c.subCategories.some((s) => s.nameFa.toLowerCase().includes(qLower))
        )
      : allCategories.slice(0, 6);

    const matchedIndustries = qLower
      ? allIndustries.filter(
          (ind) =>
            ind.nameFa.toLowerCase().includes(qLower) ||
            ind.shortFa.toLowerCase().includes(qLower) ||
            ind.specialNotesFa.toLowerCase().includes(qLower)
        )
      : [];

    const fallbackAlternatives =
      matchedProds.length === 0 ? projected.filter((p) => p.images.length > 0).slice(0, 4) : [];

    res.json({
      products: matchedProds.slice(0, 8),
      categories: matchedCategories.slice(0, 6).map((c) => ({
        slug: c.slug,
        nameFa: c.nameFa,
      })),
      industries: matchedIndustries.slice(0, 6).map((i) => ({
        slug: i.slug,
        nameFa: i.nameFa,
        shortFa: i.shortFa,
      })),
      fallbackAlternatives,
    });
  } catch (err) {
    console.error('/api/search error:', err);
    res.status(500).json({ error: 'خطا در جستجوی کالاها' });
  }
});

app.get('/api/products', async (req: Request, res: Response) => {
  try {
    const q = cleanText(req.query.q, 120);
    const category = cleanText(req.query.category, 60);
    const sub = cleanText(req.query.sub, 60);
    const brand = cleanText(req.query.brand, 60);
    const industry = cleanText(req.query.industry, 80);
    const inStockOnly = req.query.inStock === 'true' || req.query.inStock === '1';
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const sort = cleanText(req.query.sort, 30) || 'views';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(4, Number(req.query.limit || 24)));

    const facetFilters: Record<string, string> = {};
    for (const k of ['outputType', 'ipRating', 'powerKw', 'poles', 'crossSectionMm2', 'voltage']) {
      const val = cleanText(req.query[k], 60);
      if (val) facetFilters[k] = val;
    }

    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const [allCategories, allBrands, allIndustries] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.id)),
      db.select().from(brands).orderBy(asc(brands.id)),
      db.select().from(industries).orderBy(asc(industries.id)),
    ]);

    let basePool = projected.filter((p) => {
      if (q && !matchesProductQuery(p, q)) return false;
      if (category && p.categorySlug !== category) return false;
      if (sub && p.subCategorySlug !== sub) return false;
      if (brand && p.brandSlug !== brand) return false;
      if (industry && !p.industries.includes(industry)) return false;
      if (inStockOnly && p.stockQty <= 0) return false;
      if (minPrice > 0 && (p.priceToman <= 0 || p.priceToman < minPrice)) return false;
      if (maxPrice > 0 && p.priceToman > maxPrice) return false;
      for (const [fk, fv] of Object.entries(facetFilters)) {
        if (extractFacetValue(p, fk) !== fv) return false;
      }
      return true;
    });

    // Sort
    basePool = [...basePool].sort((a, b) => {
      switch (sort) {
        case 'cheapest': {
          const pa = a.priceToman > 0 ? a.priceToman : Number.MAX_SAFE_INTEGER;
          const pb = b.priceToman > 0 ? b.priceToman : Number.MAX_SAFE_INTEGER;
          return pa - pb;
        }
        case 'expensive':
          return b.priceToman - a.priceToman;
        case 'drop':
          return a.change30dPct - b.change30dPct;
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'views':
        default:
          return b.viewCount - a.viewCount;
      }
    });

    // Compute live facet counts from context pool (matching q + category)
    const contextPool = projected.filter((p) => {
      if (q && !matchesProductQuery(p, q)) return false;
      if (category && p.categorySlug !== category) return false;
      return true;
    });

    const techFacetCounts: Record<string, Array<{ value: string; count: number }>> = {};
    for (const fk of ['outputType', 'ipRating', 'powerKw', 'poles', 'crossSectionMm2', 'voltage']) {
      const m = new Map<string, number>();
      for (const item of contextPool) {
        const val = extractFacetValue(item, fk);
        if (val) m.set(val, (m.get(val) || 0) + 1);
      }
      if (m.size > 0) {
        techFacetCounts[fk] = Array.from(m.entries()).map(([value, count]) => ({ value, count }));
      }
    }

    const total = basePool.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const items = basePool.slice(offset, offset + limit);

    const activeCategory = category ? allCategories.find((c) => c.slug === category) || null : null;
    const pricedValues = contextPool.filter((p) => p.priceToman > 0).map((p) => p.priceToman);
    const priceBounds = {
      min: pricedValues.length ? Math.min(...pricedValues) : 0,
      max: pricedValues.length ? Math.max(...pricedValues) : 100000000,
    };

    const alternatives =
      total === 0 ? projected.filter((p) => p.images.length > 0).slice(0, 4) : [];

    res.json({
      items,
      total,
      page,
      totalPages,
      activeCategory,
      priceBounds,
      alternatives,
      facets: {
        categories: allCategories.map((c) => ({
          slug: c.slug,
          nameFa: c.nameFa,
          subCategories: c.subCategories,
          count: projected.filter((p) => (!q || matchesProductQuery(p, q)) && p.categorySlug === c.slug)
            .length,
        })),
        brands: allBrands.map((b) => ({
          slug: b.slug,
          nameFa: b.nameFa,
          count: contextPool.filter((p) => p.brandSlug === b.slug).length,
        })),
        industries: allIndustries.map((i) => ({
          slug: i.slug,
          nameFa: i.nameFa,
          count: contextPool.filter((p) => p.industries.includes(i.slug)).length,
        })),
        technical: techFacetCounts,
      },
    });
  } catch (err) {
    console.error('/api/products error:', err);
    res.status(500).json({ error: 'خطا در بازیابی لیست محصولات' });
  }
});

app.get('/api/products/:slug', async (req: Request, res: Response) => {
  try {
    const slug = cleanText(req.params.slug, 140);
    const projected = await loadProjectedProducts(false);
    const product = projected.find((p) => p.slug === slug && p.isActive);
    if (!product) {
      res.status(404).json({ error: 'محصول مورد نظر یافت نشد.' });
      return;
    }

    // Increment view counter cleanly
    await db
      .update(products)
      .set({ viewCount: product.viewCount + 1 })
      .where(eq(products.id, product.id));

    const [historyRows, allBrands, allCats, allInds] = await Promise.all([
      db
        .select()
        .from(priceRecords)
        .where(eq(priceRecords.productId, product.id))
        .orderBy(asc(priceRecords.recordedAt), asc(priceRecords.id)),
      db.select().from(brands),
      db.select().from(categories),
      db.select().from(industries),
    ]);

    const brand = allBrands.find((b) => b.slug === product.brandSlug) || null;
    const category = allCats.find((c) => c.slug === product.categorySlug) || null;
    const relatedIndustries = allInds
      .filter((i) => product.industries.includes(i.slug))
      .map((i) => ({ slug: i.slug, nameFa: i.nameFa, shortFa: i.shortFa }));

    const equivalentParts = projected
      .filter(
        (p) => p.id !== product.id && p.isActive && p.categorySlug === product.categorySlug
      )
      .slice(0, 4);

    // Co-bought complementary parts (ferrules, terminals, power supplies, accessories)
    const complementaryCats = ['ferrules-lugs', 'terminals-rails', 'power-supplies', 'installation-accessories', 'contactors-relays'];
    const frequentlyBoughtTogether = projected
      .filter(
        (p) =>
          p.id !== product.id &&
          p.isActive &&
          p.categorySlug !== product.categorySlug &&
          complementaryCats.includes(p.categorySlug)
      )
      .slice(0, 4);

    // Panel types using this category
    const usedInPanels = allInds
      .filter((i) => product.industries.includes(i.slug) || i.checklistCategorySlugs.includes(product.categorySlug))
      .slice(0, 3)
      .map((i) => ({
        industrySlug: i.slug,
        industryNameFa: i.nameFa,
        panelNameFa: i.panelTypes[0]?.nameFa || `تابلو صنعت ${i.nameFa}`,
      }));

    res.json({
      product: { ...product, viewCount: product.viewCount + 1 },
      brand,
      category,
      relatedIndustries,
      usedInPanels,
      equivalentParts,
      frequentlyBoughtTogether,
      priceHistory: historyRows.map((r) => ({
        id: r.id,
        priceToman: r.priceToman,
        marketRefToman: r.marketRefToman,
        marketRefSource: r.marketRefSource,
        source: r.source,
        note: r.note,
        recordedAt: r.recordedAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('/api/products/:slug error:', err);
    res.status(500).json({ error: 'خطا در بازیابی جزئیات کالا' });
  }
});

app.get('/api/price-list', async (req: Request, res: Response) => {
  try {
    const category = cleanText(req.query.category, 60);
    const brand = cleanText(req.query.brand, 60);
    const q = cleanText(req.query.q, 120);
    const sort = cleanText(req.query.sort, 30) || 'name';
    const windowDays = req.query.window === '7' ? 7 : 30;
    const format = cleanText(req.query.format, 10);

    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const [allCategories, allBrands] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.id)),
      db.select().from(brands).orderBy(asc(brands.id)),
    ]);

    let items = projected.filter((p) => {
      if (category && p.categorySlug !== category) return false;
      if (brand && p.brandSlug !== brand) return false;
      if (q && !matchesProductQuery(p, q)) return false;
      return true;
    });

    items = [...items].sort((a, b) => {
      const ca = windowDays === 7 ? a.change7dPct : a.change30dPct;
      const cb = windowDays === 7 ? b.change7dPct : b.change30dPct;
      switch (sort) {
        case 'priceAsc':
          return (a.priceToman || Number.MAX_SAFE_INTEGER) - (b.priceToman || Number.MAX_SAFE_INTEGER);
        case 'priceDesc':
          return b.priceToman - a.priceToman;
        case 'changeAsc':
          return ca - cb;
        case 'changeDesc':
          return cb - ca;
        case 'updated':
          return new Date(b.priceUpdatedAt || 0).getTime() - new Date(a.priceUpdatedAt || 0).getTime();
        case 'sku':
          return a.sku.localeCompare(b.sku);
        case 'name':
        default:
          return a.nameFa.localeCompare(b.nameFa, 'fa');
      }
    });

    if (format === 'csv') {
      const header = ['کد فنی', 'نام کالا', 'برند', 'دسته‌بندی', 'قیمت واحد (تومان)', 'تغییر ۳۰ روز (٪)', 'موجودی', 'آخرین به‌روزرسانی'];
      const rows = items.map((i) => [
        i.sku,
        i.nameFa,
        i.brandNameFa,
        i.categoryNameFa,
        i.priceToman > 0 ? String(i.priceToman) : 'استعلام قیمت',
        String(i.change30dPct),
        i.stockQty > 0 ? String(i.stockQty) : 'استعلام',
        i.priceUpdatedAt ? new Date(i.priceUpdatedAt).toLocaleDateString('fa-IR') : '-',
      ]);
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="ics-price-list.csv"');
      res.send(csv);
      return;
    }

    const pricedAll = projected.filter((p) => p.priceToman > 0);
    const getPct = (p: ProjectedProduct) => (windowDays === 7 ? p.change7dPct : p.change30dPct);

    const topRisers = [...pricedAll]
      .filter((p) => getPct(p) > 0)
      .sort((a, b) => getPct(b) - getPct(a))
      .slice(0, 10);

    const topFallers = [...pricedAll]
      .filter((p) => getPct(p) < 0)
      .sort((a, b) => getPct(a) - getPct(b))
      .slice(0, 10);

    const mostViewed = [...projected].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10);
    const newest = [...projected]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    res.json({
      items,
      categories: allCategories.map((c) => ({ slug: c.slug, nameFa: c.nameFa })),
      brands: allBrands.map((b) => ({ slug: b.slug, nameFa: b.nameFa })),
      widgets: {
        windowDays,
        topRisers,
        topFallers,
        mostViewed,
        newest,
      },
    });
  } catch (err) {
    console.error('/api/price-list error:', err);
    res.status(500).json({ error: 'خطا در دریافت لیست قیمت' });
  }
});

app.get('/api/industries', async (_req: Request, res: Response) => {
  try {
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const allInds = await db.select().from(industries).orderBy(asc(industries.id));
    res.json({
      industries: allInds.map((ind) => ({
        ...ind,
        productCount: projected.filter((p) => p.industries.includes(ind.slug)).length,
      })),
    });
  } catch {
    res.status(500).json({ error: 'خطا در بازیابی فهرست صنایع' });
  }
});

app.get('/api/industries/:slug', async (req: Request, res: Response) => {
  try {
    const slug = cleanText(req.params.slug, 80);
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const allInds = await db.select().from(industries);
    const found = allInds.find((i) => i.slug === slug);
    if (!found) {
      res.status(404).json({ error: 'صفحه صنعت مورد نظر یافت نشد.' });
      return;
    }

    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.slug, c]));

    const checklistItems = Array.from(new Set(found.checklistCategorySlugs))
      .map((cs) => catMap.get(cs))
      .filter(Boolean)
      .map((c) => ({ slug: c!.slug, nameFa: c!.nameFa, introFa: c!.introFa }));

    const relatedProducts = projected.filter((p) => p.industries.includes(found.slug)).slice(0, 8);

    res.json({
      industry: found,
      checklistItems,
      relatedProducts,
    });
  } catch {
    res.status(500).json({ error: 'خطا در بارگذاری اطلاعات صنعت' });
  }
});

app.get('/api/brands', async (_req: Request, res: Response) => {
  try {
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const allBrands = await db.select().from(brands).orderBy(asc(brands.id));
    res.json({
      brands: allBrands.map((b) => ({
        ...b,
        productCount: projected.filter((p) => p.brandSlug === b.slug).length,
      })),
    });
  } catch {
    res.status(500).json({ error: 'خطا در بازیابی فهرست برندها' });
  }
});

app.get('/api/brands/:brand', async (req: Request, res: Response) => {
  try {
    const slug = cleanText(req.params.brand, 60);
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const rows = await db.select().from(brands).where(eq(brands.slug, slug));
    const brand = rows[0];
    if (!brand) {
      res.status(404).json({ error: 'برند مورد نظر یافت نشد.' });
      return;
    }
    const brandProducts = projected.filter((p) => p.brandSlug === slug);
    res.json({ brand, products: brandProducts });
  } catch {
    res.status(500).json({ error: 'خطا در بارگذاری صفحه برند' });
  }
});

app.get('/api/projects', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const allInds = await db.select().from(industries).orderBy(asc(industries.id));
    const gallery = allInds.flatMap((ind) =>
      (ind.cases || []).map((c) => ({
        ...c,
        industrySlug: ind.slug,
        industryNameFa: ind.nameFa,
      }))
    );
    res.json({ projects: gallery });
  } catch {
    res.status(500).json({ error: 'خطا در بارگذاری گالری پروژه‌ها' });
  }
});

app.get('/api/articles/:slug', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const slug = cleanText(req.params.slug, 140);
    const rows = await db.select().from(articles).where(eq(articles.slug, slug));
    if (!rows[0]) {
      res.status(404).json({ error: 'مقاله مورد نظر یافت نشد.' });
      return;
    }
    res.json({ article: rows[0] });
  } catch {
    res.status(500).json({ error: 'خطا در بارگذاری مقاله' });
  }
});

app.get('/api/articles', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const rows = await db.select().from(articles).orderBy(desc(articles.publishedAt));
    res.json({ articles: rows });
  } catch {
    res.status(500).json({ error: 'خطا در بارگذاری مقالات' });
  }
});

// --- RFQ Submission ---
app.post('/api/rfqs', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const phone = normalizePhone(cleanText(req.body?.phone, 40));
    const customerName = cleanText(req.body?.customerName, 120);
    const company = cleanText(req.body?.company, 120);
    const note = cleanText(req.body?.note, 1000);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!phone || phone.length < 8) {
      res.status(400).json({ error: 'شماره تماس معتبر الزامی است.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'حداقل یک کالا باید در لیست استعلام وجود داشته باشد.' });
      return;
    }

    const projected = await loadProjectedProducts(false);
    const prodById = new Map(projected.map((p) => [p.id, p]));
    const normalizedItems: Array<{ productId: number; sku: string; nameFa: string; qty: number; priceToman: number }> = [];

    for (const r of rawItems) {
      const p = prodById.get(Number(r.productId));
      if (!p) continue;
      normalizedItems.push({
        productId: p.id,
        sku: p.sku,
        nameFa: p.nameFa,
        qty: Math.max(1, Math.min(10000, Number(r.qty) || 1)),
        priceToman: p.priceToman,
      });
    }

    if (normalizedItems.length === 0) {
      res.status(400).json({ error: 'کالای معتبری در لیست استعلام یافت نشد.' });
      return;
    }

    const code = generateRandomTrackingCode('ICS-RFQ');
    const [created] = await db
      .insert(rfqs)
      .values({
        code,
        items: normalizedItems,
        customerName: customerName || 'خریدار محترم',
        phone,
        company,
        note,
        status: 'new',
      })
      .returning();

    console.info(`[SMS-OUTBOX] To ${phone}: استعلام قیمت ${code} ثبت شد. پیگیری: /track/${code}`);
    res.status(201).json({
      rfq: created,
      code,
      trackUrl: `/track/${code}`,
      smsNotice: `لینک پیگیری به شماره ${phone} ارسال شد.`,
    });
  } catch (err) {
    console.error('/api/rfqs error:', err);
    res.status(500).json({ error: 'خطا در ثبت لیست استعلام قیمت' });
  }
});

// --- 6-Step Non-Technical Panel Request & Callback Escape Hatch ---
app.post('/api/panel-requests', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const phone = normalizePhone(cleanText(req.body?.phone, 40));
    const customerName = cleanText(req.body?.customerName, 120);
    const industrySlug = cleanText(req.body?.industrySlug, 80) || 'general-workshops';
    const isCallbackOnly = Boolean(req.body?.isCallbackOnly);
    const answers =
      req.body?.answers && typeof req.body.answers === 'object'
        ? (req.body.answers as Record<string, unknown>)
        : {};
    const rawAttachments = Array.isArray(req.body?.attachments) ? req.body.attachments : [];

    if (!phone || phone.length < 8) {
      res.status(400).json({ error: 'وارد کردن شماره تماس معتبر برای پیگیری الزامی است.' });
      return;
    }

    const savedAttachments: string[] = [];
    for (const att of rawAttachments.slice(0, 3)) {
      if (typeof att !== 'string') continue;
      if (att.startsWith('data:image/')) {
        const match = att.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (match && match[2].length < 3000000) {
          const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
          const filename = `panel-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
          const targetPath = path.resolve(PUBLIC_UPLOADS_DIR, filename);
          if (targetPath.startsWith(PUBLIC_UPLOADS_DIR + path.sep)) {
            fs.writeFileSync(targetPath, Buffer.from(match[2], 'base64'));
            savedAttachments.push(`/uploads/${filename}`);
          }
        }
      }
    }

    const code = generateRandomTrackingCode('ICS-PNL');
    const [created] = await db
      .insert(panelRequests)
      .values({
        code,
        customerName: customerName || 'کارفرما',
        phone,
        industrySlug,
        answers,
        attachments: savedAttachments,
        isCallbackOnly,
        status: 'new',
      })
      .returning();

    console.info(`[SMS-OUTBOX] To ${phone}: درخواست تابلو ${code} ثبت شد. پیگیری: /track/${code}`);
    res.status(201).json({
      request: created,
      code,
      trackUrl: `/track/${code}`,
      message: isCallbackOnly
        ? 'شماره شما ثبت شد. همکاران فنی ICS در اولین زمان کاری با شما تماس می‌گیرند.'
        : 'تا ۲۴ ساعت کاری، پیش‌نویس فنی و لیست قطعات را برای شما می‌فرستیم. قبل از ارسال، یک مهندس آن را بررسی می‌کند.',
    });
  } catch (err) {
    console.error('/api/panel-requests error:', err);
    res.status(500).json({ error: 'خطا در ثبت درخواست ساخت تابلو' });
  }
});

// --- Hardened Human-in-the-Loop AI Consultation ---
app.post('/api/consultations/request', async (req: Request, res: Response) => {
  const clientIp =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.ip) || 'unknown';
  const customerName = cleanText(req.body?.customerName, 120);
  const rawPhone = cleanText(req.body?.phone, 40);
  const phone = normalizePhone(rawPhone);
  const industrySlug = cleanText(req.body?.industrySlug, 80) || 'general-workshops';
  const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!phone || phone.length < 8) {
    res.status(400).json({ error: 'شماره تماس معتبر برای دریافت لینک پیگیری الزامی است.' });
    return;
  }
  if (!rawMessage) {
    res.status(400).json({ error: 'لطفاً شرح نیاز فنی یا سوال خود را بنویسید.' });
    return;
  }
  if (rawMessage.length > 2000) {
    res.status(400).json({ error: 'متن درخواست نباید بیشتر از ۲۰۰۰ کاراکتر باشد.' });
    return;
  }

  if (
    isRateLimited('consult-ip', clientIp, { windowMs: 3600000, max: 5 }) ||
    isRateLimited('consult-phone', phone, { windowMs: 3600000, max: 5 })
  ) {
    res.status(429).json({
      error: 'تعداد درخواست‌های مشاوره در یک ساعت گذشته به سقف مجاز (۵ درخواست) رسیده است. لطفاً ساعتی دیگر تلاش کنید یا مستقیماً تماس بگیرید.',
    });
    return;
  }

  try {
    await ensureSeeded();
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const allInds = await db.select().from(industries);
    const code = generateRandomTrackingCode('ICS-CON');

    const initialMessages: ConsultationMessageItem[] = [
      {
        sender: 'customer',
        authorName: customerName || 'مشتری',
        text: rawMessage,
        timestamp: new Date().toISOString(),
      },
    ];

    const aiEnabled = process.env.AI_CONSULTANT_ENABLED !== 'false';

    let aiDraftReply = '';
    let aiDraftArchitecture = '';
    let aiDraftQuestions: string[] = [];
    let aiDraftItems: BomDraftItem[] = [];
    let detectedIndustry = industrySlug;
    let status: 'draft' | 'ai_done' = 'draft';

    if (aiEnabled && process.env.GEMINI_API_KEY) {
      try {
        const ai = getAiClient();
        const catalogSummary = projected
          .map(
            (p) =>
              `SKU:${p.sku} | نام:${p.nameFa} | دسته:${p.categoryNameFa} | برند:${p.brandNameFa} | صنایع:${p.industries.join(',')}`
          )
          .join('\n');

        const industryList = allInds.map((i) => `${i.slug}: ${i.nameFa}`).join(' | ');

        const systemInstruction = `شما دستیار فنی داخلی شرکت ICS هستید و برای مهندس ارشد پیش‌نویس آماده می‌کنید.
قانون قطعی:
1) هرگز در پاسخ یا خلاصه معماری هیچ قیمت، تومان یا ریال ذکر نکنید.
2) لحن فارسی ساده و بدون اصطلاحات تبلیغاتی باشد.
3) حداکثر ۳ سوال کوتاه شفاف‌سازی مطرح کنید تا مهندس در تماس با مشتری بپرسد.
4) فقط از کدهای SKU مجاز زیر در لیست قطعات پیشنهادی استفاده کنید.

صنایع معتبر: ${industryList}
کاتالوگ مجاز:
${catalogSummary}`;

        const prompt = `درخواست کارفرما (${customerName || 'نامشخص'} - صنعت انتخابی: ${industrySlug}):
${rawMessage}`;

        const aiResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedIndustrySlug: { type: Type.STRING },
                draftReplyFa: { type: Type.STRING },
                draftArchitectureFa: { type: Type.STRING },
                clarifyingQuestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sku: { type: Type.STRING },
                      quantity: { type: Type.INTEGER },
                      reasonFa: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });

        const parsed = JSON.parse((aiResponse.text ?? '{}').trim()) as {
          detectedIndustrySlug?: string;
          draftReplyFa?: string;
          draftArchitectureFa?: string;
          clarifyingQuestions?: string[];
          recommendedItems?: BomDraftItem[];
        };

        const validInds = new Set(allInds.map((i) => i.slug));
        if (parsed.detectedIndustrySlug && validInds.has(parsed.detectedIndustrySlug)) {
          detectedIndustry = parsed.detectedIndustrySlug;
        }
        const validSkus = new Set(projected.map((p) => p.sku));
        // Strip any accidental price words from AI reply
        aiDraftReply = (parsed.draftReplyFa || '')
          .replace(/\d+[\d,٬]*\s*(تومان|ریال)/g, '[قیمت پس از بررسی مهندس]')
          .trim();
        aiDraftArchitecture = (parsed.draftArchitectureFa || '').trim();
        aiDraftQuestions = (parsed.clarifyingQuestions || []).slice(0, 3);
        aiDraftItems = (parsed.recommendedItems || [])
          .filter((item) => validSkus.has(item.sku) && Number(item.quantity) > 0)
          .slice(0, 12);
        status = 'ai_done';

        console.info(`[AI-CONSULT-LOG] code=${code} ip=${clientIp} industry=${detectedIndustry} items=${aiDraftItems.length}`);
      } catch (aiErr) {
        console.warn('AI draft generation skipped/failed, saving as manual engineer review:', aiErr);
        status = 'draft';
      }
    }

    await db.insert(consultations).values({
      code,
      customerName: customerName || 'کارفرما',
      phone,
      industrySlug: detectedIndustry,
      messages: initialMessages,
      aiDraftReply,
      aiDraftArchitecture,
      aiDraftQuestions,
      aiDraftItems,
      status,
    });

    console.info(`[ADMIN-ALERT] مشاوره جدید ${code} برای بررسی مهندس ثبت شد.`);
    // NEVER return aiDraftReply in public response
    res.status(201).json({
      code,
      status,
      trackUrl: `/track/${code}`,
      message:
        'درخواست شما ثبت شد و به کارتابل مهندسان ICS ارسال گردید. پس از بررسی و تایید مهندس مسئول، پاسخ نهایی به شماره شما پیامک می‌شود.',
    });
  } catch (err) {
    console.error('/api/consultations/request error:', err);
    res.status(500).json({ error: 'خطا در ثبت درخواست مشاوره فنی' });
  }
});

// --- Public Request Tracking (consultations, panel requests, RFQs) ---
app.get('/api/track/:code', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const code = cleanText(req.params.code, 40).toUpperCase();
    const projected = await loadProjectedProducts(false);
    const prodBySku = new Map(projected.map((p) => [p.sku, p]));

    const [consRows, panelRows, rfqRows, allInds] = await Promise.all([
      db.select().from(consultations).where(eq(consultations.code, code)),
      db.select().from(panelRequests).where(eq(panelRequests.code, code)),
      db.select().from(rfqs).where(eq(rfqs.code, code)),
      db.select().from(industries),
    ]);

    const indMap = new Map(allInds.map((i) => [i.slug, i.nameFa]));

    if (consRows[0]) {
      const c = consRows[0];
      const isHumanAnswered = c.status === 'human_answered' || c.status === 'closed';
      // Strictly never expose aiDraftReply, aiDraftArchitecture, or aiDraftItems
      const confirmedResolved = isHumanAnswered
        ? (c.confirmedItems || []).map((item) => {
            const p = prodBySku.get(item.sku);
            return {
              ...item,
              productSlug: p?.slug || '',
              nameFa: p?.nameFa || item.sku,
              priceToman: p?.priceToman ?? 0,
              unit: p?.unit || 'عدد',
            };
          })
        : [];

      res.json({
        type: 'consultation',
        code: c.code,
        customerName: c.customerName,
        industrySlug: c.industrySlug,
        industryNameFa: indMap.get(c.industrySlug) || c.industrySlug,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        repliedAt: c.repliedAt ? c.repliedAt.toISOString() : null,
        engineerName: isHumanAnswered ? c.assignedTo || 'مهندس فنی ICS' : null,
        humanReply: isHumanAnswered ? c.humanReply : null,
        confirmedItems: confirmedResolved,
        // Public messages contain only customer messages + already-sent engineer messages
        messages: c.messages || [],
      });
      return;
    }

    if (panelRows[0]) {
      const p = panelRows[0];
      res.json({
        type: 'panel_request',
        code: p.code,
        customerName: p.customerName,
        industrySlug: p.industrySlug,
        industryNameFa: indMap.get(p.industrySlug) || p.industrySlug,
        status: p.status,
        isCallbackOnly: p.isCallbackOnly,
        answers: p.answers,
        humanReply: p.humanReply || null,
        engineerName: p.assignedTo || null,
        createdAt: p.createdAt.toISOString(),
      });
      return;
    }

    if (rfqRows[0]) {
      const r = rfqRows[0];
      res.json({
        type: 'rfq',
        code: r.code,
        customerName: r.customerName,
        company: r.company,
        status: r.status,
        items: r.items,
        note: r.note,
        createdAt: r.createdAt.toISOString(),
      });
      return;
    }

    res.status(404).json({ error: 'درخواستی با این کد پیگیری در سامانه یافت نشد.' });
  } catch (err) {
    console.error('/api/track/:code error:', err);
    res.status(500).json({ error: 'خطا در بررسی کد پیگیری' });
  }
});

app.post('/api/track/:code/reply', async (req: Request, res: Response) => {
  try {
    const code = cleanText(req.params.code, 40).toUpperCase();
    const text = cleanText(req.body?.text, 1500);
    if (!text) {
      res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
      return;
    }

    const rows = await db.select().from(consultations).where(eq(consultations.code, code));
    const c = rows[0];
    if (!c) {
      res.status(404).json({ error: 'پرونده مشاوره یافت نشد.' });
      return;
    }
    if (c.status === 'closed') {
      res.status(400).json({ error: 'این پرونده بسته شده است. لطفاً درخواست جدید ثبت کنید.' });
      return;
    }

    const nextMessages: ConsultationMessageItem[] = [
      ...(c.messages || []),
      {
        sender: 'customer',
        authorName: c.customerName || 'مشتری',
        text,
        timestamp: new Date().toISOString(),
      },
    ];

    await db
      .update(consultations)
      .set({
        messages: nextMessages,
        status: 'reviewing',
      })
      .where(eq(consultations.id, c.id));

    res.json({ ok: true, messages: nextMessages });
  } catch {
    res.status(500).json({ error: 'خطا در ارسال پیام تکمیلی' });
  }
});

// --- Customer Price Report ---
app.post('/api/price-reports', async (req: Request, res: Response) => {
  try {
    const productId = Number(req.body?.productId);
    const sku = cleanText(req.body?.sku, 60);
    const reportedPriceToman = Math.max(0, Number(req.body?.reportedPriceToman || 0));
    const message = cleanText(req.body?.message, 600);
    const phone = normalizePhone(cleanText(req.body?.phone, 40));

    if (!productId || !sku) {
      res.status(400).json({ error: 'مشخصات کالا ناقص است.' });
      return;
    }

    const [created] = await db
      .insert(priceReports)
      .values({
        productId,
        sku,
        reportedPriceToman,
        message,
        phone,
        status: 'open',
      })
      .returning();

    res.status(201).json({ report: created });
  } catch (err) {
    console.error('/api/price-reports error:', err);
    res.status(500).json({ error: 'خطا در ثبت گزارش قیمت' });
  }
});

// ==================== PROTECTED ADMIN ROUTES ====================
app.get('/api/admin/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.adminUser });
});

app.get(
  '/api/admin/dashboard',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (_req: AuthRequest, res: Response) => {
    try {
      const allProjected = await loadProjectedProducts(false);
      const active = allProjected.filter((p) => p.isActive);
      const [allPanelReqs, allCons, allRfqs, allReports, recentLogs] = await Promise.all([
        db.select().from(panelRequests).orderBy(desc(panelRequests.createdAt)),
        db.select().from(consultations).orderBy(desc(consultations.createdAt)),
        db.select().from(rfqs).orderBy(desc(rfqs.createdAt)),
        db.select().from(priceReports).orderBy(desc(priceReports.createdAt)),
        db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(25),
      ]);

      const pendingConsultations = allCons.filter(
        (c) => c.status === 'draft' || c.status === 'ai_done' || c.status === 'reviewing'
      ).length;
      const pendingPanelRequests = allPanelReqs.filter(
        (r) => r.status === 'new' || r.status === 'reviewing'
      ).length;
      const pendingRfqs = allRfqs.filter(
        (r) => r.status === 'new' || r.status === 'reviewing'
      ).length;
      const openPriceReports = allReports.filter((r) => r.status === 'open').length;

      const staleProducts = active.filter((p) => p.isStalePrice);
      const lowStockProducts = active.filter((p) => p.stockQty <= 3);
      const topViewed = [...active].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10);

      res.json({
        kpis: {
          activeProductsCount: active.length,
          pendingConsultations,
          pendingPanelRequests,
          pendingRfqs,
          openPriceReports,
          stalePriceCount: staleProducts.length,
          lowStockCount: lowStockProducts.length,
        },
        topViewed,
        staleProducts,
        lowStockProducts,
        recentLogs,
      });
    } catch (err) {
      console.error('/api/admin/dashboard error:', err);
      res.status(500).json({ error: 'خطا در بارگذاری داشبورد مدیریت' });
    }
  }
);

app.get(
  '/api/admin/products',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (_req: AuthRequest, res: Response) => {
    try {
      const items = await loadProjectedProducts(true);
      const [allCats, allBrands, allInds] = await Promise.all([
        db.select().from(categories).orderBy(asc(categories.id)),
        db.select().from(brands).orderBy(asc(brands.id)),
        db.select().from(industries).orderBy(asc(industries.id)),
      ]);
      res.json({
        products: items,
        categories: allCats,
        brands: allBrands,
        industries: allInds,
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری لیست محصولات' });
    }
  }
);

app.post(
  '/api/admin/products',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const b = req.body || {};
      const sku = cleanText(b.sku, 80).toUpperCase();
      const nameFa = cleanText(b.nameFa, 200);
      const nameEn = cleanText(b.nameEn, 200);
      const slug =
        cleanText(b.slug, 140) ||
        sku.toLowerCase().replace(/[^a-z0-9-]+/g, '-') + '-' + Date.now().toString(36);
      const brandSlug = cleanText(b.brandSlug, 60);
      const categorySlug = cleanText(b.categorySlug, 60);
      const subCategorySlug = cleanText(b.subCategorySlug, 60);
      const summaryFa = cleanText(b.summaryFa, 600);
      const descriptionFa = cleanText(b.descriptionFa, 3000);
      const images = Array.isArray(b.images)
        ? b.images.filter((u: unknown): u is string => typeof u === 'string' && isValidImagePath(u))
        : [];
      const priceToman = Math.max(0, Math.round(Number(b.priceToman || 0)));
      const marketRefToman = Math.max(0, Math.round(Number(b.marketRefToman || 0)));
      const marketRefSource = cleanText(b.marketRefSource, 160) || 'میانگین استعلام بازار تهران';

      if (!sku || !nameFa || !brandSlug || !categorySlug) {
        res.status(400).json({ error: 'کد فنی، نام فارسی، برند و دسته‌بندی الزامی است.' });
        return;
      }

      const [existingSku, existingSlug] = await Promise.all([
        db.select({ id: products.id }).from(products).where(eq(products.sku, sku)),
        db.select({ id: products.id }).from(products).where(eq(products.slug, slug)),
      ]);
      if (existingSku.length > 0) {
        res.status(409).json({ error: `کد فنی ${sku} قبلاً ثبت شده است.` });
        return;
      }
      if (existingSlug.length > 0) {
        res.status(409).json({ error: `شناسه آدرس (Slug) ${slug} تکراری است.` });
        return;
      }

      const dupError = await assertUniqueProductImages(images);
      if (dupError) {
        res.status(409).json({ error: dupError });
        return;
      }

      const specs = Array.isArray(b.specs) ? (b.specs as ProductSpecRow[]) : [];
      const prodIndustries = Array.isArray(b.industries) ? (b.industries as string[]) : [];

      const [created] = await db
        .insert(products)
        .values({
          slug,
          sku,
          nameFa,
          nameEn,
          brandSlug,
          categorySlug,
          subCategorySlug,
          summaryFa: summaryFa || nameFa,
          descriptionFa,
          specs,
          images,
          datasheetUrl: cleanText(b.datasheetUrl, 300),
          unit: cleanText(b.unit, 40) || 'عدد',
          moq: Math.max(1, Number(b.moq || 1)),
          leadTimeDays: Math.max(0, Number(b.leadTimeDays ?? 1)),
          stockQty: Math.max(0, Number(b.stockQty ?? 0)),
          warehouseName: cleanText(b.warehouseName, 100) || 'انبار مرکزی تهران',
          isActive: b.isActive !== false,
          isDeleted: false,
          industries: prodIndustries,
        })
        .returning();

      await db.insert(priceRecords).values({
        productId: created.id,
        priceToman,
        marketRefToman,
        marketRefSource,
        source: 'admin',
        actorEmail: req.adminUser!.email,
        note: 'ثبت اولیه کالا در پنل مدیریت',
      });

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'create_product',
        entityType: 'product',
        entityId: created.id,
        afterData: { sku: created.sku, nameFa: created.nameFa, priceToman },
      });

      res.status(201).json({ product: created });
    } catch (err) {
      console.error('POST /api/admin/products error:', err);
      res.status(500).json({ error: 'خطا در ایجاد کالای جدید' });
    }
  }
);

async function handleUpdateProduct(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    const existingRows = await db.select().from(products).where(eq(products.id, id));
    const existing = existingRows[0];
    if (!existing) {
      res.status(404).json({ error: 'کالای مورد نظر یافت نشد.' });
      return;
    }

    const b = req.body || {};
    const nextSku = b.sku !== undefined ? cleanText(b.sku, 80).toUpperCase() : existing.sku;
    const nextSlug = b.slug !== undefined ? cleanText(b.slug, 140) : existing.slug;
    const nextImages =
      Array.isArray(b.images)
        ? b.images.filter((u: unknown): u is string => typeof u === 'string' && isValidImagePath(u))
        : existing.images;

    if (nextSlug !== existing.slug) {
      const collision = await db.select({ id: products.id }).from(products).where(eq(products.slug, nextSlug));
      if (collision.some((r) => r.id !== id)) {
        res.status(409).json({ error: `شناسه آدرس ${nextSlug} قبلاً برای کالای دیگری ثبت شده است.` });
        return;
      }
    }
    if (nextSku !== existing.sku) {
      const collision = await db.select({ id: products.id }).from(products).where(eq(products.sku, nextSku));
      if (collision.some((r) => r.id !== id)) {
        res.status(409).json({ error: `کد فنی ${nextSku} قبلاً ثبت شده است.` });
        return;
      }
    }

    const dupError = await assertUniqueProductImages(nextImages, id);
    if (dupError) {
      res.status(409).json({ error: dupError });
      return;
    }

    const [updated] = await db
      .update(products)
      .set({
        sku: nextSku,
        slug: nextSlug,
        nameFa: b.nameFa !== undefined ? cleanText(b.nameFa, 200) : existing.nameFa,
        nameEn: b.nameEn !== undefined ? cleanText(b.nameEn, 200) : existing.nameEn,
        brandSlug: b.brandSlug !== undefined ? cleanText(b.brandSlug, 60) : existing.brandSlug,
        categorySlug: b.categorySlug !== undefined ? cleanText(b.categorySlug, 60) : existing.categorySlug,
        subCategorySlug: b.subCategorySlug !== undefined ? cleanText(b.subCategorySlug, 60) : existing.subCategorySlug,
        summaryFa: b.summaryFa !== undefined ? cleanText(b.summaryFa, 600) : existing.summaryFa,
        descriptionFa: b.descriptionFa !== undefined ? cleanText(b.descriptionFa, 3000) : existing.descriptionFa,
        specs: Array.isArray(b.specs) ? (b.specs as ProductSpecRow[]) : existing.specs,
        images: nextImages,
        datasheetUrl: b.datasheetUrl !== undefined ? cleanText(b.datasheetUrl, 300) : existing.datasheetUrl,
        unit: b.unit !== undefined ? cleanText(b.unit, 40) : existing.unit,
        moq: b.moq !== undefined ? Math.max(1, Number(b.moq)) : existing.moq,
        leadTimeDays: b.leadTimeDays !== undefined ? Math.max(0, Number(b.leadTimeDays)) : existing.leadTimeDays,
        stockQty: b.stockQty !== undefined ? Math.max(0, Number(b.stockQty)) : existing.stockQty,
        warehouseName: b.warehouseName !== undefined ? cleanText(b.warehouseName, 100) : existing.warehouseName,
        isActive: b.isActive !== undefined ? Boolean(b.isActive) : existing.isActive,
        industries: Array.isArray(b.industries) ? (b.industries as string[]) : existing.industries,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    // If priceToman or marketRefToman is explicitly passed in edit form, append immutable PriceRecord
    if (b.priceToman !== undefined || b.marketRefToman !== undefined) {
      const latestPrices = await db
        .select()
        .from(priceRecords)
        .where(eq(priceRecords.productId, id))
        .orderBy(desc(priceRecords.recordedAt), desc(priceRecords.id))
        .limit(1);
      const latest = latestPrices[0];
      const nextPrice = b.priceToman !== undefined ? Math.max(0, Math.round(Number(b.priceToman))) : latest?.priceToman || 0;
      const nextRef =
        b.marketRefToman !== undefined ? Math.max(0, Math.round(Number(b.marketRefToman))) : latest?.marketRefToman || 0;
      const nextSource =
        b.marketRefSource !== undefined ? cleanText(b.marketRefSource, 160) : latest?.marketRefSource || 'میانگین استعلام بازار تهران';

      if (!latest || latest.priceToman !== nextPrice || latest.marketRefToman !== nextRef) {
        await db.insert(priceRecords).values({
          productId: id,
          priceToman: nextPrice,
          marketRefToman: nextRef,
          marketRefSource: nextSource,
          source: 'admin',
          actorEmail: req.adminUser!.email,
          note: cleanText(b.priceNote, 200) || 'ویرایش قیمت از فرم کالا',
        });
      }
    }

    await writeAuditLog({
      actorEmail: req.adminUser!.email,
      actorRole: req.adminUser!.role,
      action: 'update_product',
      entityType: 'product',
      entityId: id,
      beforeData: { sku: existing.sku, nameFa: existing.nameFa, stockQty: existing.stockQty, isActive: existing.isActive },
      afterData: { sku: updated.sku, nameFa: updated.nameFa, stockQty: updated.stockQty, isActive: updated.isActive },
    });

    res.json({ product: updated });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'خطا در ویرایش اطلاعات کالا' });
  }
}

app.patch('/api/admin/products/:id', requireAuth, requireRole(['owner', 'sales']), handleUpdateProduct);
app.put('/api/admin/products/:id', requireAuth, requireRole(['owner', 'sales']), handleUpdateProduct);

app.delete(
  '/api/admin/products/:id',
  requireAuth,
  requireRole(['owner']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rows = await db.select().from(products).where(eq(products.id, id));
      if (!rows[0]) {
        res.status(404).json({ error: 'کالا یافت نشد.' });
        return;
      }
      await db.update(products).set({ isDeleted: true, isActive: false, updatedAt: new Date() }).where(eq(products.id, id));
      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'soft_delete_product',
        entityType: 'product',
        entityId: id,
        beforeData: { sku: rows[0].sku, isDeleted: false },
        afterData: { sku: rows[0].sku, isDeleted: true },
      });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف کالا' });
    }
  }
);

app.post(
  '/api/admin/products/:id/restore',
  requireAuth,
  requireRole(['owner']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rows = await db.select().from(products).where(eq(products.id, id));
      if (!rows[0]) {
        res.status(404).json({ error: 'کالا یافت نشد.' });
        return;
      }
      const dupErr = await assertUniqueProductImages(rows[0].images || [], id);
      const safeImages = dupErr ? [] : rows[0].images;

      await db
        .update(products)
        .set({ isDeleted: false, isActive: true, images: safeImages, updatedAt: new Date() })
        .where(eq(products.id, id));
      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'restore_product',
        entityType: 'product',
        entityId: id,
      });
      res.json({ ok: true, clearedDuplicateImages: Boolean(dupErr) });
    } catch {
      res.status(500).json({ error: 'خطا در بازیابی کالا' });
    }
  }
);

app.post(
  '/api/admin/products/:id/duplicate',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rows = await db.select().from(products).where(eq(products.id, id));
      const src = rows[0];
      if (!src) {
        res.status(404).json({ error: 'کالای مبدأ یافت نشد.' });
        return;
      }

      const suffix = Date.now().toString(36).toUpperCase().slice(-4);
      const [dup] = await db
        .insert(products)
        .values({
          slug: `${src.slug}-copy-${suffix.toLowerCase()}`,
          sku: `${src.sku}-COPY-${suffix}`,
          nameFa: `${src.nameFa} (کپی)`,
          nameEn: src.nameEn,
          brandSlug: src.brandSlug,
          categorySlug: src.categorySlug,
          subCategorySlug: src.subCategorySlug,
          summaryFa: src.summaryFa,
          descriptionFa: src.descriptionFa,
          specs: src.specs,
          images: [], // Intentionally blank to enforce unique photo per product
          datasheetUrl: src.datasheetUrl,
          unit: src.unit,
          moq: src.moq,
          leadTimeDays: src.leadTimeDays,
          stockQty: 0,
          warehouseName: src.warehouseName,
          isActive: false,
          isDeleted: false,
          industries: src.industries,
        })
        .returning();

      await db.insert(priceRecords).values({
        productId: dup.id,
        priceToman: 0,
        marketRefToman: 0,
        source: 'admin',
        actorEmail: req.adminUser!.email,
        note: `کپی از ${src.sku}`,
      });

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'duplicate_product',
        entityType: 'product',
        entityId: dup.id,
        afterData: { sourceSku: src.sku, newSku: dup.sku },
      });

      res.status(201).json({ product: dup });
    } catch {
      res.status(500).json({ error: 'خطا در کپی کردن کالا' });
    }
  }
);

// --- Price Management (Immutable Ledger, Bulk %, CSV Diff Preview) ---
app.get(
  '/api/admin/products/:id/prices',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rows = await db
        .select()
        .from(priceRecords)
        .where(eq(priceRecords.productId, id))
        .orderBy(desc(priceRecords.recordedAt), desc(priceRecords.id));
      res.json({ history: rows });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری تاریخچه قیمت' });
    }
  }
);

app.post(
  '/api/admin/prices/update',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
      if (updates.length === 0) {
        res.status(400).json({ error: 'لیست تغییرات قیمت خالی است.' });
        return;
      }

      let appliedCount = 0;
      for (const u of updates) {
        const productId = Number(u.productId);
        const priceToman = Math.max(0, Math.round(Number(u.priceToman ?? 0)));
        const marketRefToman = Math.max(0, Math.round(Number(u.marketRefToman ?? 0)));
        const marketRefSource = cleanText(u.marketRefSource, 160) || 'استعلام بازار تهران';
        const note = cleanText(u.note, 200) || 'ویرایش دستی لیست قیمت';

        if (!productId) continue;

        await db.insert(priceRecords).values({
          productId,
          priceToman,
          marketRefToman,
          marketRefSource,
          source: 'admin',
          actorEmail: req.adminUser!.email,
          note,
        });
        await db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, productId));
        appliedCount++;
      }

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'inline_price_update',
        entityType: 'price_records',
        entityId: `batch-${appliedCount}`,
        afterData: { count: appliedCount },
      });

      res.json({ ok: true, appliedCount });
    } catch (err) {
      console.error('POST /api/admin/prices/update error:', err);
      res.status(500).json({ error: 'خطا در ثبت تغییرات قیمت' });
    }
  }
);

app.post(
  '/api/admin/prices/bulk-percent',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const brandSlug = cleanText(req.body?.brandSlug, 60);
      const categorySlug = cleanText(req.body?.categorySlug, 60);
      const percent = Number(req.body?.percent);
      const note = cleanText(req.body?.note, 200) || `تغییر درصدی گروهی (${percent}%)`;

      if (!Number.isFinite(percent) || percent === 0 || percent < -50 || percent > 200) {
        res.status(400).json({ error: 'درصد تغییر قیمت باید عددی معتبر بین ۵۰- تا ۲۰۰+ باشد.' });
        return;
      }
      if (!brandSlug && !categorySlug) {
        res.status(400).json({ error: 'حداقل یک برند یا یک دسته‌بندی را انتخاب کنید.' });
        return;
      }

      const allProjected = await loadProjectedProducts(false);
      const targets = allProjected.filter((p) => {
        if (p.priceToman <= 0) return false;
        if (brandSlug && p.brandSlug !== brandSlug) return false;
        if (categorySlug && p.categorySlug !== categorySlug) return false;
        return true;
      });

      const multiplier = 1 + percent / 100;
      const insertedRows = targets.map((t) => ({
        productId: t.id,
        priceToman: Math.max(10000, Math.round((t.priceToman * multiplier) / 10000) * 10000),
        marketRefToman: t.marketRefToman,
        marketRefSource: t.marketRefSource || 'میانگین استعلام بازار تهران',
        source: 'admin',
        actorEmail: req.adminUser!.email,
        note,
      }));

      if (insertedRows.length > 0) {
        await db.insert(priceRecords).values(insertedRows);
      }

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'bulk_percent_price_update',
        entityType: 'price_records',
        entityId: `${brandSlug || 'all'}-${categorySlug || 'all'}`,
        afterData: { brandSlug, categorySlug, percent, updatedCount: insertedRows.length },
      });

      res.json({ ok: true, updatedCount: insertedRows.length });
    } catch {
      res.status(500).json({ error: 'خطا در اعمال تغییر قیمت گروهی' });
    }
  }
);

interface ParsedCsvPriceDiffRow {
  rowNumber: number;
  sku: string;
  productId?: number;
  nameFa?: string;
  oldPriceToman: number;
  newPriceToman: number;
  newMarketRefToman: number;
  note: string;
  status: 'changed' | 'unchanged' | 'rejected';
  reason?: string;
}

function parseCsvLines(csvText: string): string[][] {
  return csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(',').map((cell) => cell.replace(/^"|"$/g, '').trim()));
}

app.post(
  '/api/admin/prices/csv-preview',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
      const rows = parseCsvLines(csvText);
      if (rows.length === 0) {
        res.status(400).json({ error: 'محتوای CSV خالی است.' });
        return;
      }

      const projected = await loadProjectedProducts(false);
      const bySku = new Map(projected.map((p) => [p.sku.toUpperCase(), p]));

      const preview: ParsedCsvPriceDiffRow[] = [];
      const startIndex = rows[0][0].toLowerCase().includes('sku') || rows[0][0].includes('کد') ? 1 : 0;

      for (let i = startIndex; i < rows.length; i++) {
        const cols = rows[i];
        const sku = (cols[0] || '').toUpperCase();
        const priceVal = Number((cols[1] || '').replace(/,/g, ''));
        const marketRefVal = cols[2] ? Number(cols[2].replace(/,/g, '')) : 0;
        const note = cols[3] || 'به‌روزرسانی از فایل CSV';

        const prod = bySku.get(sku);
        if (!sku || !prod) {
          preview.push({
            rowNumber: i + 1,
            sku: sku || '(خالی)',
            oldPriceToman: 0,
            newPriceToman: Number.isFinite(priceVal) ? priceVal : 0,
            newMarketRefToman: 0,
            note,
            status: 'rejected',
            reason: 'کد فنی در کاتالوگ یافت نشد',
          });
          continue;
        }
        if (!Number.isFinite(priceVal) || priceVal < 0) {
          preview.push({
            rowNumber: i + 1,
            sku,
            productId: prod.id,
            nameFa: prod.nameFa,
            oldPriceToman: prod.priceToman,
            newPriceToman: 0,
            newMarketRefToman: 0,
            note,
            status: 'rejected',
            reason: 'مبلغ قیمت نامعتبر است',
          });
          continue;
        }

        const roundedPrice = Math.round(priceVal);
        const roundedRef = Number.isFinite(marketRefVal) && marketRefVal > 0 ? Math.round(marketRefVal) : prod.marketRefToman;
        if (roundedPrice === prod.priceToman && roundedRef === prod.marketRefToman) {
          preview.push({
            rowNumber: i + 1,
            sku,
            productId: prod.id,
            nameFa: prod.nameFa,
            oldPriceToman: prod.priceToman,
            newPriceToman: roundedPrice,
            newMarketRefToman: roundedRef,
            note,
            status: 'unchanged',
          });
        } else {
          preview.push({
            rowNumber: i + 1,
            sku,
            productId: prod.id,
            nameFa: prod.nameFa,
            oldPriceToman: prod.priceToman,
            newPriceToman: roundedPrice,
            newMarketRefToman: roundedRef,
            note,
            status: 'changed',
          });
        }
      }

      res.json({
        summary: {
          changed: preview.filter((r) => r.status === 'changed').length,
          unchanged: preview.filter((r) => r.status === 'unchanged').length,
          rejected: preview.filter((r) => r.status === 'rejected').length,
        },
        rows: preview,
      });
    } catch {
      res.status(500).json({ error: 'خطا در تحلیل فایل CSV' });
    }
  }
);

app.post(
  '/api/admin/prices/csv-commit',
  requireAuth,
  requireRole(['owner', 'sales']),
  async (req: AuthRequest, res: Response) => {
    try {
      const rows = Array.isArray(req.body?.rows) ? (req.body.rows as ParsedCsvPriceDiffRow[]) : [];
      const validChanges = rows.filter((r) => r.status === 'changed' && r.productId);
      if (validChanges.length === 0) {
        res.status(400).json({ error: 'ردیف قابل ثبتی وجود ندارد.' });
        return;
      }

      await db.insert(priceRecords).values(
        validChanges.map((c) => ({
          productId: c.productId!,
          priceToman: c.newPriceToman,
          marketRefToman: c.newMarketRefToman,
          marketRefSource: 'به‌روزرسانی فایل CSV همکاران',
          source: 'import',
          actorEmail: req.adminUser!.email,
          note: c.note || 'واردسازی از فایل CSV',
        }))
      );

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'csv_price_commit',
        entityType: 'price_records',
        entityId: `csv-${validChanges.length}`,
        afterData: { committedCount: validChanges.length },
      });

      res.json({ ok: true, committedCount: validChanges.length });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت نهایی قیمت‌های CSV' });
    }
  }
);

// --- Admin Queues (RFQs, Panel Requests, Price Reports, Consultations) ---
app.get(
  '/api/admin/requests',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (_req: AuthRequest, res: Response) => {
    try {
      const [allPanels, allRfqs, allReports] = await Promise.all([
        db.select().from(panelRequests).orderBy(desc(panelRequests.createdAt)),
        db.select().from(rfqs).orderBy(desc(rfqs.createdAt)),
        db.select().from(priceReports).orderBy(desc(priceReports.createdAt)),
      ]);
      res.json({ panelRequests: allPanels, rfqs: allRfqs, priceReports: allReports });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری صف درخواست‌ها' });
    }
  }
);

app.patch(
  '/api/admin/requests/:type/:id',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (req: AuthRequest, res: Response) => {
    try {
      const type = cleanText(req.params.type, 30);
      const id = Number(req.params.id);
      const status = cleanText(req.body?.status, 40);
      const assignedTo = cleanText(req.body?.assignedTo, 120);
      const internalNotes = cleanText(req.body?.internalNotes, 1000);
      const humanReply = cleanText(req.body?.humanReply, 2000);

      if (type === 'panel') {
        await db
          .update(panelRequests)
          .set({
            ...(status ? { status } : {}),
            ...(assignedTo !== undefined ? { assignedTo } : {}),
            ...(internalNotes !== undefined ? { internalNotes } : {}),
            ...(humanReply !== undefined ? { humanReply } : {}),
          })
          .where(eq(panelRequests.id, id));
      } else if (type === 'rfq') {
        await db
          .update(rfqs)
          .set({ ...(status ? { status } : {}) })
          .where(eq(rfqs.id, id));
      } else if (type === 'price_report') {
        await db
          .update(priceReports)
          .set({ ...(status ? { status } : {}) })
          .where(eq(priceReports.id, id));
      } else {
        res.status(400).json({ error: 'نوع درخواست نامعتبر است.' });
        return;
      }

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: `update_${type}_request`,
        entityType: type,
        entityId: id,
        afterData: { status, assignedTo },
      });

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی درخواست' });
    }
  }
);

app.get(
  '/api/admin/consultations',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (_req: AuthRequest, res: Response) => {
    try {
      const list = await db.select().from(consultations).orderBy(desc(consultations.createdAt));
      res.json({ consultations: list });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری پرونده‌های مشاوره' });
    }
  }
);

app.post(
  '/api/admin/consultations/:id/reply',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const humanReply = cleanText(req.body?.humanReply, 3000);
      const confirmedItems = Array.isArray(req.body?.confirmedItems)
        ? (req.body.confirmedItems as BomDraftItem[])
        : [];
      const closeThread = Boolean(req.body?.closeThread);

      const rows = await db.select().from(consultations).where(eq(consultations.id, id));
      const c = rows[0];
      if (!c) {
        res.status(404).json({ error: 'پرونده مشاوره یافت نشد.' });
        return;
      }
      if (!humanReply) {
        res.status(400).json({ error: 'متن پاسخ تاییدشده مهندس الزامی است.' });
        return;
      }

      const engineerAuthor = `${req.adminUser!.displayName} (${req.adminUser!.role === 'owner' ? 'مدیر فنی' : 'مهندس ICS'})`;
      const nextMessages: ConsultationMessageItem[] = [
        ...(c.messages || []),
        {
          sender: 'engineer',
          authorName: engineerAuthor,
          text: humanReply,
          timestamp: new Date().toISOString(),
        },
      ];

      const [updated] = await db
        .update(consultations)
        .set({
          humanReply,
          confirmedItems,
          assignedTo: engineerAuthor,
          messages: nextMessages,
          status: closeThread ? 'closed' : 'human_answered',
          repliedAt: new Date(),
        })
        .where(eq(consultations.id, id))
        .returning();

      console.info(
        `[SMS-OUTBOX] To ${c.phone}: پاسخ مهندس ICS برای مشاوره ${c.code} ثبت شد: /track/${c.code}`
      );

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'approve_and_reply_consultation',
        entityType: 'consultation',
        entityId: id,
        afterData: { code: c.code, status: updated.status, itemsCount: confirmedItems.length },
      });

      res.json({ consultation: updated });
    } catch (err) {
      console.error('POST /api/admin/consultations/:id/reply error:', err);
      res.status(500).json({ error: 'خطا در ارسال پاسخ نهایی مهندس' });
    }
  }
);

// --- Industries CMS ---
app.patch(
  '/api/admin/industries/:slug',
  requireAuth,
  requireRole(['owner', 'engineer']),
  async (req: AuthRequest, res: Response) => {
    try {
      const slug = cleanText(req.params.slug, 80);
      const rows = await db.select().from(industries).where(eq(industries.slug, slug));
      const existing = rows[0];
      if (!existing) {
        res.status(404).json({ error: 'صنعت یافت نشد.' });
        return;
      }

      const b = req.body || {};
      const [updated] = await db
        .update(industries)
        .set({
          shortFa: b.shortFa !== undefined ? cleanText(b.shortFa, 240) : existing.shortFa,
          painPointsFa: b.painPointsFa !== undefined ? cleanText(b.painPointsFa, 2000) : existing.painPointsFa,
          specialNotesFa: b.specialNotesFa !== undefined ? cleanText(b.specialNotesFa, 1200) : existing.specialNotesFa,
          plcAnswerYes: b.plcAnswerYes !== undefined ? Boolean(b.plcAnswerYes) : existing.plcAnswerYes,
          plcReasonFa: b.plcReasonFa !== undefined ? cleanText(b.plcReasonFa, 1000) : existing.plcReasonFa,
          heroImage: b.heroImage !== undefined ? cleanText(b.heroImage, 300) : existing.heroImage,
          cases: Array.isArray(b.cases) ? b.cases : existing.cases,
        })
        .where(eq(industries.slug, slug))
        .returning();

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'update_industry',
        entityType: 'industry',
        entityId: slug,
      });

      res.json({ industry: updated });
    } catch {
      res.status(500).json({ error: 'خطا در ویرایش صفحه صنعت' });
    }
  }
);

// --- Media Library ---
app.get(
  '/api/admin/media',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (_req: AuthRequest, res: Response) => {
    try {
      const [assets, allProds] = await Promise.all([
        db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)),
        db.select({ id: products.id, sku: products.sku, nameFa: products.nameFa, images: products.images, isDeleted: products.isDeleted }).from(products),
      ]);

      const enriched = assets.map((a) => {
        const usedBy = allProds
          .filter((p) => !p.isDeleted && (p.images || []).includes(a.url))
          .map((p) => ({ id: p.id, sku: p.sku, nameFa: p.nameFa }));
        return { ...a, usedBy, isOrphan: usedBy.length === 0 };
      });

      res.json({ media: enriched });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری کتابخانه تصاویر' });
    }
  }
);

app.post(
  '/api/admin/media',
  requireAuth,
  requireRole(['owner', 'sales', 'engineer']),
  async (req: AuthRequest, res: Response) => {
    try {
      const title = cleanText(req.body?.title, 160) || 'تصویر جدید';
      const altFa = cleanText(req.body?.altFa, 200) || title;
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const externalUrl = cleanText(req.body?.url, 300);

      let finalUrl = '';
      if (dataUrl) {
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) {
          res.status(400).json({ error: 'فرمت تصویر نامعتبر است. فقط PNG، JPG یا WebP مجاز است.' });
          return;
        }
        if (match[2].length > 4500000) {
          res.status(400).json({ error: 'حجم فایل تصویر نباید بیشتر از ۳ مگابایت باشد.' });
          return;
        }
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const filename = `media-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
        const targetPath = path.resolve(PUBLIC_UPLOADS_DIR, filename);
        if (!targetPath.startsWith(PUBLIC_UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'مسیر ذخیره‌سازی نامعتبر است.' });
          return;
        }
        fs.writeFileSync(targetPath, Buffer.from(match[2], 'base64'));
        finalUrl = `/uploads/${filename}`;
      } else if (externalUrl && isValidImagePath(externalUrl)) {
        finalUrl = externalUrl;
      } else {
        res.status(400).json({ error: 'فایل تصویر یا نشانی معتبر الزامی است.' });
        return;
      }

      const [created] = await db
        .insert(mediaAssets)
        .values({ url: finalUrl, title, altFa })
        .returning();

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'upload_media',
        entityType: 'media_asset',
        entityId: created.id,
        afterData: { url: finalUrl, altFa },
      });

      res.status(201).json({ media: created });
    } catch (err) {
      console.error('POST /api/admin/media error:', err);
      res.status(500).json({ error: 'خطا در آپلود تصویر' });
    }
  }
);

app.delete(
  '/api/admin/media/:id',
  requireAuth,
  requireRole(['owner']),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rows = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id));
      const asset = rows[0];
      if (!asset) {
        res.status(404).json({ error: 'فایل یافت نشد.' });
        return;
      }

      const allProds = await db.select({ id: products.id, sku: products.sku, images: products.images, isDeleted: products.isDeleted }).from(products);
      const usedBy = allProds.filter((p) => !p.isDeleted && (p.images || []).includes(asset.url));
      if (usedBy.length > 0) {
        res.status(409).json({
          error: `این تصویر در محصول ${usedBy[0].sku} استفاده شده است و ابتدا باید از محصول جدا شود.`,
        });
        return;
      }

      await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
      if (asset.url.startsWith('/uploads/')) {
        const localFile = path.resolve(PUBLIC_UPLOADS_DIR, path.basename(asset.url));
        if (localFile.startsWith(PUBLIC_UPLOADS_DIR + path.sep) && fs.existsSync(localFile)) {
          fs.unlinkSync(localFile);
        }
      }

      await writeAuditLog({
        actorEmail: req.adminUser!.email,
        actorRole: req.adminUser!.role,
        action: 'delete_media',
        entityType: 'media_asset',
        entityId: id,
        beforeData: { url: asset.url },
      });

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف تصویر' });
    }
  }
);

// --- Admin Users & Audit Logs ---
app.get(
  '/api/admin/users',
  requireAuth,
  requireRole(['owner']),
  async (_req: AuthRequest, res: Response) => {
    const list = await db.select().from(users).orderBy(asc(users.id));
    res.json({ users: list });
  }
);

app.patch(
  '/api/admin/users/:id',
  requireAuth,
  requireRole(['owner']),
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const role = cleanText(req.body?.role, 20);
    if (!['owner', 'sales', 'engineer'].includes(role)) {
      res.status(400).json({ error: 'نقش نامعتبر است.' });
      return;
    }
    const [updated] = await db.update(users).set({ role }).where(eq(users.id, id)).returning();
    await writeAuditLog({
      actorEmail: req.adminUser!.email,
      actorRole: req.adminUser!.role,
      action: 'change_user_role',
      entityType: 'user',
      entityId: id,
      afterData: { role },
    });
    res.json({ user: updated });
  }
);

app.get(
  '/api/admin/audit-logs',
  requireAuth,
  requireRole(['owner']),
  async (_req: AuthRequest, res: Response) => {
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    res.json({ logs });
  }
);

// --- SEO Routes ---
app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req: Request, res: Response) => {
  try {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const projected = (await loadProjectedProducts(false)).filter((p) => p.isActive);
    const [allCats, allInds, allBrands, allArts] = await Promise.all([
      db.select({ slug: categories.slug }).from(categories),
      db.select({ slug: industries.slug }).from(industries),
      db.select({ slug: brands.slug }).from(brands),
      db.select({ slug: articles.slug }).from(articles),
    ]);

    const urls = [
      '/',
      '/panels',
      '/panels/request',
      '/shop',
      '/brands',
      '/price-list',
      '/compare',
      '/quote',
      '/consult',
      '/projects',
      '/about',
      '/contact',
      '/faq',
      ...allCats.map((c) => `/shop/${c.slug}`),
      ...allCats.map((c) => `/price-list/${c.slug}`),
      ...allInds.map((i) => `/panels/${i.slug}`),
      ...allBrands.map((b) => `/brands/${b.slug}`),
      ...allArts.map((a) => `/blog/${a.slug}`),
      ...projected.map((p) => `/product/${p.slug}`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch {
    res.status(500).send('');
  }
});

async function startServer() {
  const port = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'), (err) => {
        if (err && !res.headersSent) {
          res
            .status(500)
            .type('text/plain')
            .send('خطای داخلی سرور. لطفاً پس از بازخوانی صفحه دوباره تلاش کنید.');
        }
      });
    });
  }

  const server = app.listen(port, '0.0.0.0', async () => {
    console.log(`ICS Server listening on http://0.0.0.0:${port}`);
    // Warm up the database connection pool + seed so the first real request
    // doesn't pay the cold-start latency. Failure is logged, not fatal.
    try {
      await ensureSeeded();
      dbHealthy = true;
      console.log('Database reachable and seeded.');
    } catch (err) {
      console.error('Startup warm-up failed (server still listening):', (err as Error).message);
    }
  });

  // Graceful shutdown: stop accepting new connections, then exit.
  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
