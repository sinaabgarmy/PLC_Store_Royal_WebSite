import { count, eq } from 'drizzle-orm';
import {
  SEED_ARTICLES,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_INDUSTRIES,
  SEED_PRODUCTS,
  type SeedProduct,
} from '../data/seedCatalog.ts';
import { db } from './index.ts';
import {
  articles,
  brands,
  categories,
  consultations,
  industries,
  mediaAssets,
  panelRequests,
  priceRecords,
  products,
} from './schema.ts';

let seedDone = false;
let seedInFlight: Promise<void> | null = null;

function buildNinetyDaySeries(
  productId: number,
  prod: SeedProduct
): Array<{
  productId: number;
  priceToman: number;
  marketRefToman: number;
  marketRefSource: string;
  source: string;
  actorEmail: string;
  note: string;
  recordedAt: Date;
}> {
  const now = Date.now();
  const dayMs = 86400000;

  if (prod.basePriceToman <= 0) {
    return [
      {
        productId,
        priceToman: 0,
        marketRefToman: 0,
        marketRefSource: 'سفارشی / نیازمند استعلام نقشه یا ابعاد',
        source: 'seed',
        actorEmail: 'system@ics-panel.ir',
        note: 'محصول سفارشی بر اساس ابعاد و وزن روز',
        recordedAt: new Date(now - 3 * dayMs),
      },
    ];
  }

  // Generate 15 meaningful immutable records over 90 days (every ~6 days + recent 2 days)
  const dayOffsets = [90, 82, 74, 66, 58, 50, 42, 34, 26, 20, 14, 9, 5, 2, 0];
  const rows: Array<{
    productId: number;
    priceToman: number;
    marketRefToman: number;
    marketRefSource: string;
    source: string;
    actorEmail: string;
    note: string;
    recordedAt: Date;
  }> = [];

  for (let i = 0; i < dayOffsets.length; i++) {
    const daysAgo = dayOffsets[i];
    const progress = i / (dayOffsets.length - 1); // 0 -> 1

    let factor = 1;
    if (prod.priceTrajectory === 'down') {
      // Started ~7% to 11% higher 90 days ago, stepped down recently
      const wave = Math.sin(i * 1.1) * 0.012;
      factor = 1 + (1 - progress) * 0.085 + wave;
      if (i === dayOffsets.length - 1) factor = 1;
    } else if (prod.priceTrajectory === 'up') {
      // Started ~6% lower 90 days ago, moved up
      const wave = Math.cos(i * 0.9) * 0.01;
      factor = 0.935 + progress * 0.065 + wave;
      if (i === dayOffsets.length - 1) factor = 1;
    } else {
      // Flat with minor +/- 1.2% variation earlier, exact basePrice at end
      const wave = Math.sin(i * 1.4) * 0.012;
      factor = i === dayOffsets.length - 1 ? 1 : 1 + wave;
    }

    const roundedPrice = Math.round((prod.basePriceToman * factor) / 10000) * 10000;
    const roundedRef =
      prod.marketRefToman > 0
        ? Math.round((prod.marketRefToman * factor) / 10000) * 10000
        : 0;

    // Deliberately make 2 older catalog items slightly stale (>31 days) if createdDaysAgo === 70 or 75?
    // Wait: let's keep 2 items (e.g. KTP900 and ABN203c or similar) > 31 days stale so the admin "stale >30d" report and product stale banner both have real live data!
    const isIntentionallyStale =
      prod.sku === '6AV2123-2JB03-0AX0' || prod.sku === '6ES7231-5PD32-0XB0';
    const effectiveDaysAgo = isIntentionallyStale ? daysAgo + 34 : daysAgo;

    if (isIntentionallyStale && i === dayOffsets.length - 1) {
      // Latest update was 34 days ago
    }

    rows.push({
      productId,
      priceToman: Math.max(10000, roundedPrice),
      marketRefToman: roundedRef,
      marketRefSource: prod.marketRefSource || 'میانگین استعلام بازار تهران',
      source: i === dayOffsets.length - 1 ? 'admin' : 'seed',
      actorEmail: i === dayOffsets.length - 1 ? 'pricing@ics-panel.ir' : 'system@ics-panel.ir',
      note: i === 0 ? 'قیمت پایه ثبت اولیه' : i === dayOffsets.length - 1 ? 'به‌روزرسانی دوره جاری' : 'تغییر دوره بازار',
      recordedAt: new Date(now - effectiveDaysAgo * dayMs),
    });
  }

  return rows;
}

async function runSeedInternal(): Promise<void> {
  try {
    const [{ value: indCount }] = await db.select({ value: count() }).from(industries);
    const [{ value: prodCount }] = await db.select({ value: count() }).from(products);

    if (Number(indCount) >= 17 && Number(prodCount) >= 30) {
      seedDone = true;
      return;
    }

    for (const b of SEED_BRANDS) {
      await db
        .insert(brands)
        .values(b)
        .onConflictDoUpdate({
          target: brands.slug,
          set: {
            nameFa: b.nameFa,
            nameEn: b.nameEn,
            countryFa: b.countryFa,
            summaryFa: b.summaryFa,
          },
        });
    }

    for (const c of SEED_CATEGORIES) {
      await db
        .insert(categories)
        .values(c)
        .onConflictDoUpdate({
          target: categories.slug,
          set: {
            parentSlug: c.parentSlug,
            nameFa: c.nameFa,
            iconName: c.iconName,
            introFa: c.introFa,
            subCategories: c.subCategories,
            facets: c.facets,
          },
        });
    }

    for (const ind of SEED_INDUSTRIES) {
      await db
        .insert(industries)
        .values(ind)
        .onConflictDoUpdate({
          target: industries.slug,
          set: {
            nameFa: ind.nameFa,
            shortFa: ind.shortFa,
            painPointsFa: ind.painPointsFa,
            panelTypes: ind.panelTypes,
            plcAnswerYes: ind.plcAnswerYes,
            plcReasonFa: ind.plcReasonFa,
            checklistCategorySlugs: ind.checklistCategorySlugs,
            specialNotesFa: ind.specialNotesFa,
            heroImage: ind.heroImage,
            cases: ind.cases,
          },
        });
    }

    for (const art of SEED_ARTICLES) {
      await db
        .insert(articles)
        .values(art)
        .onConflictDoUpdate({
          target: articles.slug,
          set: {
            titleFa: art.titleFa,
            excerptFa: art.excerptFa,
            bodyFa: art.bodyFa,
            industrySlug: art.industrySlug,
            seoTitle: art.seoTitle,
            seoDescription: art.seoDescription,
          },
        });
    }

    for (const p of SEED_PRODUCTS) {
      const existing = await db.select().from(products).where(eq(products.sku, p.sku));
      let productId: number;

      if (existing.length > 0) {
        productId = existing[0].id;
      } else {
        const createdAt = new Date(Date.now() - p.createdDaysAgo * 86400000);
        const [inserted] = await db
          .insert(products)
          .values({
            slug: p.slug,
            sku: p.sku,
            nameFa: p.nameFa,
            nameEn: p.nameEn,
            brandSlug: p.brandSlug,
            categorySlug: p.categorySlug,
            subCategorySlug: p.subCategorySlug,
            summaryFa: p.summaryFa,
            descriptionFa: p.descriptionFa,
            specs: p.specs,
            images: p.images,
            datasheetUrl: p.datasheetUrl,
            unit: p.unit,
            moq: p.moq,
            leadTimeDays: p.leadTimeDays,
            stockQty: p.stockQty,
            warehouseName: p.warehouseName,
            isActive: true,
            isDeleted: false,
            viewCount: p.viewCount,
            industries: p.industries,
            createdAt,
            updatedAt: createdAt,
          })
          .returning();
        productId = inserted.id;

        const priceRows = buildNinetyDaySeries(productId, p);
        if (priceRows.length > 0) {
          await db.insert(priceRecords).values(priceRows);
        }

        for (const imgUrl of p.images) {
          const existingMedia = await db
            .select()
            .from(mediaAssets)
            .where(eq(mediaAssets.url, imgUrl));
          if (existingMedia.length === 0) {
            await db.insert(mediaAssets).values({
              url: imgUrl,
              title: p.nameFa,
              altFa: p.nameFa,
            });
          }
        }
      }
    }

    // Seed 1 sample verified consultation & 1 pending panel request for admin workflow testing
    const [{ value: consCount }] = await db.select({ value: count() }).from(consultations);
    if (Number(consCount) === 0) {
      await db.insert(consultations).values([
        {
          code: 'ICS-CON-101',
          customerName: 'آقای حسینی',
          phone: '09124445566',
          industrySlug: 'chemical-paint-resin',
          messages: [
            {
              sender: 'customer',
              authorName: 'آقای حسینی',
              text: 'یک میکسر ۱۵ کیلووات و دو پمپ انتقال حلال داریم. محیط بوی حلال دارد و کنترل ایمن می‌خواهیم.',
              timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
            },
          ],
          aiDraftReply:
            'برای محیط دارای بخار حلال، جداکننده ایمنی سنسورها و رله توقف اضطراری ضروری است. جهت کنترل گشتاور میکسر، درایو ۱۵ کیلووات و برای کنترل خط، کنترلر صنعتی زیمنس پیشنهاد می‌شود.',
          aiDraftArchitecture:
            'تابلو ایستاده IP55 سه‌فاز با درایو ۱۵ کیلووات، بریر ایمنی ضدانفجار و مدار قطع اضطراری.',
          aiDraftQuestions: [
            'آیا میکسر نیاز به تغییر سرعت حین کار دارد یا دور ثابت است؟',
            'تابلو داخل سالن تولید نصب می‌شود یا در اتاق برق مجزا؟',
          ],
          aiDraftItems: [
            { sku: '6ES7214-1AG40-0XB0', quantity: 1, reasonFa: 'کنترلر مرکزی میکسر و پمپ‌ها' },
            { sku: 'ATV320D15N4C', quantity: 1, reasonFa: 'درایو ۱۵ کیلووات کنترل گشتاور میکسر' },
            { sku: 'KFD2-SR2-EX2W', quantity: 2, reasonFa: 'ایزولاتور ایمنی سنسورهای مخزن حلال' },
            { sku: 'XPSABV11330P', quantity: 1, reasonFa: 'رله ایمنی قطع اضطراری' },
          ],
          status: 'ai_done',
        },
        {
          code: 'ICS-CON-102',
          customerName: 'مهندس ناصری',
          phone: '09125551122',
          industrySlug: 'cold-storage',
          messages: [
            {
              sender: 'customer',
              authorName: 'مهندس ناصری',
              text: 'برای سردخانه دو سالنه بالای صفر و زیر صفر نیاز به تابلو نوبت‌بندی و هشدار دما داریم.',
              timestamp: new Date(Date.now() - 86400000).toISOString(),
            },
            {
              sender: 'engineer',
              authorName: 'مهندس صادقی (سرپرست فنی ICS)',
              text: 'پیشنهاد ما استفاده از کنترلر مرکزی با ماژول دقیق دما، تاخیر استارت کمپرسورها پس از قطع برق و رله کنترل فاز مجزاست. لیست قطعات تاییدشده همراه با قیمت پیوست شد.',
              timestamp: new Date(Date.now() - 43200000).toISOString(),
            },
          ],
          aiDraftReply: 'پیشنهاد فنی اولیه سردخانه دو سالنه.',
          aiDraftArchitecture: 'تابلو کنترل سردخانه دو مداره با نوبت‌بندی و دیفراست.',
          aiDraftQuestions: [],
          aiDraftItems: [{ sku: '6ES7214-1AG40-0XB0', quantity: 1, reasonFa: 'کنترل نوبت‌بندی' }],
          status: 'human_answered',
          assignedTo: 'مهندس صادقی',
          humanReply:
            'پیشنهاد ما استفاده از کنترلر مرکزی با ماژول دقیق دما، تاخیر استارت کمپرسورها پس از قطع برق و رله کنترل فاز مجزاست. لیست قطعات تاییدشده همراه با قیمت پیوست شد.',
          confirmedItems: [
            { sku: '6ES7214-1AG40-0XB0', quantity: 1, reasonFa: 'کنترل نوبت‌بندی کمپرسورها' },
            { sku: '6ES7231-5PD32-0XB0', quantity: 1, reasonFa: 'ماژول قرائت دقیق دمای سالن‌ها' },
            { sku: 'TK4S-24CN', quantity: 2, reasonFa: 'نمایشگر و کنترل دمای مستقل روی درب' },
          ],
          repliedAt: new Date(Date.now() - 43200000),
        },
      ]);
    }

    const [{ value: prCount }] = await db.select({ value: count() }).from(panelRequests);
    if (Number(prCount) === 0) {
      await db.insert(panelRequests).values({
        code: 'ICS-PNL-301',
        customerName: 'کارگاه سردخانه سپیدرود',
        phone: '09123334455',
        industrySlug: 'cold-storage',
        answers: {
          goal: 'سردخانه',
          motors: [
            { count: 2, kw: 15 },
            { count: 4, kw: 2.2 },
          ],
          power: 'three_phase_380v',
          environment: 'humid_outdoor',
          note: 'نیاز به آلارم دمای خارج از محدوده و برق اضطراری',
        },
        attachments: [],
        isCallbackOnly: false,
        status: 'new',
      });
    }

    seedDone = true;
  } catch (err) {
    console.error('Database seeding failed:', err);
    throw new Error('خطا در آماده‌سازی داده‌های پایه پایگاه داده', { cause: err });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (seedDone) return;
  if (!seedInFlight) {
    seedInFlight = runSeedInternal().finally(() => {
      seedInFlight = null;
    });
  }
  await seedInFlight;
}
