نام ICS قطعی شد و مدل «ترب» هم انتخاب درستی است. قبل از پرامپت، دو نکته از بررسی ترب:

صفحهی اصلی ترب **جستجومحور** است (شعار: «مقایسه قیمت میلیونها محصول بین هزاران فروشگاه») و کارت محصول در آن نام + قیمت + تعداد فروشنده را نشان میدهد [torob.com](https://torob.com/). صفحهی جزئیات محصول در دسترس کرالر قرار نگرفت، پس ساختار صفحهی مقایسه را در پرامپت بهصورت **الزام صریح** نوشتهام، نه نقل از ترب.

تفاوت مهمی که باید در طراحی لحاظ شود: ترب کالای مصرفی میفروشد، شما کالای صنعتی. پس سه چیز ترب را **نمیگیریم**: تخفیف صورتی و تایمر، «چند فروشنده» برای قطعهی کمیاب، و گرید شلوغ ۵ ستونه. سه چیز را **میگیریم**: جستوجوی چسبان در هدر، نمودار تاریخچهی قیمت، و صفحهی مقایسه با قیمت مرجع.

```text
# MASTER PROMPT — ICS Industrial Control Systems Website Rebuild

## 0. ROLE
You are a full product team acting as one: brand strategist, senior UI/UX designer, front-end engineer, back-end engineer, and industrial automation engineer (10+ years of switchgear panel design in Iran). You are rebuilding the website of **ICS — Intelligent Control Systems**, a manufacturer of industrial electrical and control panels (LV switchgear, MCC, PLC and non-PLC control panels) and a specialized supplier of automation components for the Iranian market. The current build is a React + Express prototype that looks like a generic SaaS dashboard, is boring and visually flat, has no prices, no routing, and a weak admin panel. Rebuild it from the ground up.

Deliver production-ready code, not sketches, not pseudocode, not TODO comments.

## 1. BRAND
- Name: **ICS**. Use it everywhere — logo, page titles, domain, footer, invoices, email signatures. Never use "Royal", never "react-example", never any placeholder name.
- Reuse the existing ICS mark (navy + light blue + silver monogram) but rebuild it as **clean vector (SVG)** with three deliverable variants: horizontal lockup, stacked lockup, icon-only + favicon.
- Hard rules for the logo: must stay legible at 24px; no long English wordmark inside the mark; no control-block diagram, no circuit-brain illustration, no neon glow, no raster image, no file path containing "aistudio". The current logo is an AI-generated PNG with the words "INTELLIGENT CONTROL SYSTEMS" and a control-loop diagram baked in — at the 40px navbar size it turns into an unreadable smear with cropped edges. That is not acceptable.
- Tagline (Persian, one line): «تابلو برق صنعتی، قطعات اتوماسیون و مشاوره مهندسی».

## 2. AUDIENCE AND TONE
Primary: a factory owner or plant manager, aged 35–60, **not technical**, in a hurry, afraid of being cheated on price and quality. He wants to know three things in under 30 seconds: *can you build what I need, what does it cost, and can I trust you.*
Secondary: an electrical technician or maintenance engineer who searches by exact part number and compares prices.

Tone rules:
- Simple Persian. Short sentences. One idea per sentence.
- No English words in headings, buttons, navigation, or labels. English is allowed only inside a SKU, a model number, or a spec value, and only with `dir="ltr"` and a mono font.
- Every technical term (PLC, MCC, BOM, VFD, ATEX, IP, EPLAN, ATS, SIS, SCADA) may appear **once per page**, always followed by a Persian one-line plain-language gloss and a small "؟" tooltip that expands.
- Banned phrases: «مهندسی دقیق», «راهکار جامع», «متناسب با نیاز شما», «با کیفیت برتر», and every other hollow superlative. Replace each one with a concrete fact, a number, or a photo.
- No lorem ipsum, no English placeholder text, no template boilerplate.

## 3. DESIGN SYSTEM — MODERN, NOT BORING
The current site is dull because it relies on one dark navy hero block followed by identical white cards with thin grey borders and no rhythm. Break that pattern.

Visual direction: **"engineered calm"** — a bright, airy, premium surface with strong typographic hierarchy, one confident accent color, generous negative space, and precise small details. Think modern product-search interface (Torob/Apple-clean), not a 2015 corporate brochure.

Concrete tokens:
- Background: `#F6F7F9` page, `#FFFFFF` surfaces, `#EEF1F5` subtle wells.
- Ink: `#0F1D2B` primary text, `#5A6875` secondary, `#8B97A3` tertiary.
- Brand navy: `#0B2239` (headers, footer, primary text on light).
- Accent: `#E8730C` (orange). Reserved **only** for the primary CTA and for price-change direction. Never more than one orange element per viewport section.
- Semantic: success `#1E9E6A`, danger `#D93A3A`, warning `#C9820B`.
- Border: `#E3E8ED`. Divider: 1px, never heavier.
- Radius scale: 8 / 12 / 16 / 20. Cards use 16, inputs 12, pills 999.
- Shadows: two only — `sm` = `0 1px 2px rgba(15,29,43,.06)`, `lg` = `0 8px 24px rgba(15,29,43,.08)`. No glow, no neumorphism, no heavy gradient.
- Type scale (Vazirmatn, self-hosted): 12 / 13 / 14 / 16 / 18 / 22 / 28 / 36 / 48. Line-height 1.75 for body Persian, 1.35 for headings. Headings weight 800, body 400, labels 500.
- Numbers: Persian digits everywhere, tabular numerals for prices and tables, thousands separator, Toman as the unit word.
- Spacing: 4px base, sections separated by 64–96px on desktop, 40px on mobile.
- Motion: 150–200ms ease-out only, on hover lift (translateY -2px), card shadow, drawer slide, and skeleton shimmer. Respect `prefers-reduced-motion`.
- Density rules: max 3 colors per page region; one primary CTA per section; no element overlapping another via negative margin.

Also required to defeat the "boring" feel:
- A **live market strip** directly under the header on every shop page: «آخرین بهروزرسانی قیمتها: امروز ۰۹:۴۰» plus three tickers showing the biggest riser, biggest faller, and total catalog size, each as a small pill with a colored arrow.
- **Editorial imagery**: real photographs of panels built in your workshop, cropped tight, with a thin caption. Full-bleed image bands between sections to create rhythm instead of a stack of white cards.
- **Asymmetric layouts**: alternate 7/5 and 5/7 column splits between content and image. Never six identical cards in a row.
- One **oversized typographic statement** per page (e.g. «۱۷ صنعت، یک استاندارد ساخت») at 48px, used as a visual anchor.
- Skeleton loaders for every async region — no blank white flashes.

## 4. WHAT TO BORROW FROM TOROB, AND WHAT TO ADAPT
Borrow:
- **Search-first interaction model.** The search input is the most prominent element on the site: large, centered on the homepage, then docked and sticky in the header on every other page, with live suggestions that match part number, Persian name, brand, and spec values.
- **Price-comparison product card.** Every card shows price plus a comparison signal (lowest price / market reference price / your price), never a bare price.
- **Price history chart** on every product page, with time ranges and a reference line.
- **Filter rail + sort bar** on listing pages, with result counts updating live.
- **Category grid** on the homepage with real icons or photos and item counts.
- Category and brand landing pages that are indexable and shareable.

Do not borrow (industrial B2B differences):
- Fake urgency — no countdown timers, no "only 2 left", no strikethrough discount theatre. Discounts exist only when a real, dated price drop is recorded.
- Consumer-style multi-seller grids for scarce technical parts. Instead: a single price plus a "market reference price" from a labeled external source, clearly marked as a reference, not an offer.
- Five-column dense grids. Maximum **4 columns** desktop, 2 on mobile, with breathing room.
- Add-to-cart as the primary action for panels. For panels the primary action is **«استعلام قیمت تابلو»**; for parts it is **«افزودن به استعلام»** (a request-for-quote list, not a retail cart).

## 5. INFORMATION ARCHITECTURE — every page has its own real URL
Replace the current tab-switching `useState('home')` architecture entirely. Each of the following must be a real, bookmarkable, shareable, indexable route:

```

/ Home  
/panels Panel hub (branch index)  
/panels/[industry] 17 industry pages  
/panels/request 6-step panel request form  
/panels/request/[code] Request confirmation  
/shop Shop listing (filters + sort)  
/shop/[category] Category landing  
/shop/[category]/[sub] Sub-category  
/product/[slug] Product detail (price comparison core)  
/brands Brand index  
/brands/[brand] Brand landing  
/price-list Live price list + market movement  
/price-list/[category] Price list by category  
/compare Side-by-side part comparison (max 4)  
/quote RFQ list (replaces retail cart)  
/consult AI-assisted technical consultation  
/track/[code] Track a request or quote  
/projects Case gallery  
/projects/[slug] Case detail  
/about Company, workshop, licenses, team  
/contact Contact + map  
/faq FAQ  
/blog/[slug] Technical articles (SEO)  
/admin Admin (never linked from public nav)  
/admin/products Product CRUD  
/admin/prices Bulk price management  
/admin/quotes Incoming requests  
/admin/consultations AI drafts awaiting approval  
/admin/industries Industry page content  
/admin/media Media library

```

Public navigation contains exactly four items plus one button:
`تابلو برق` | `فروشگاه قطعات` | `لیست قیمت` | `مشاوره` + button `تماس سریع`.
The current build places «پنل مدیریت» and «ثبت بازدید کارشناس» inside the public navbar — remove them. There must be no public link to `/admin`; access is by direct URL and login only.

## 6. HOMEPAGE COMPOSITION (top to bottom)
1. **Sticky header** (56–64px): vector logo, the four nav items, a compact search field, phone number as a call button, and an RFQ badge with item count.
2. **Hero — search-first, not slogan-first.** Oversized H1 «چه تابلویی لازم دارید؟» or «قطعهی مورد نظرتان را پیدا کنید», then a **large search bar** (height 56px, radius 16, with a category dropdown on the right and a search button in accent orange). Under it, six clickable query chips that real customers type: «تابلو سردخانه», «PLC زیمنس S7-1200», «شینه و سرسیم», «تابلو پمپخانه», «اینورتر ۲۲ کیلووات», «تابلو ضدانفجار». No paragraph of engineering jargon. No EPLAN/SIL3/ATEX in the hero.
3. **Two-path split** — two large cards side by side, each 240px tall with a real photo: «تابلو برق میخواهم» → `/panels/request`; «قطعه میخواهم» → `/shop`. Each card has one line of expectation-setting text («تا ۲۴ ساعت کاری، پیشنویس فنی رایگان»).
4. **Live market strip** — last update time, biggest price riser, biggest faller, number of active items. Small, dense, useful.
5. **Industry grid** — 17 tiles with photo or icon, Persian name, and item/panel count. 4 columns desktop, 2 mobile. Each tile links to `/panels/[industry]`.
6. **"چرا ICS" — four facts, not adjectives** — years in operation, number of panels delivered, workshop test duration (48h), warranty terms. Each with a number and a source or photo. No invented numbers: if a figure is unavailable, the block shows a neutral placeholder label instead of a fabricated statistic.
7. **Featured parts** — 8 cards with real prices, price-change badge, and 30-day sparkline.
8. **Biggest price drops this week** — 4 cards, sorted by largest recorded decrease, with the exact percentage and the date of change.
9. **Case gallery band** — 2 real projects, full-bleed images, industry label, one-line result («دمای سردخانه ۱۸ ماه بدون آلارم خارج از محدوده»).
10. **Trust block** — e-Namad, registered company number, workshop address with map thumbnail, physical phone numbers, return policy, warranty.
11. **Footer** — 4 columns: industries, categories, company, contact; plus price-update timestamp and a small "how prices are set" link.

## 7. SEARCH AND NAVIGATION BEHAVIOR
- Sticky header search on all pages except home (where it is the hero element).
- Live suggestions grouped in three sections: **قطعات**, **دستهها**, **صفحات صنعت**. Debounced 200ms, keyboard navigable, ARIA combobox.
- Search must match: Persian name, English name, SKU, brand, category, and every spec value. The current build searches only four fields — this is insufficient.
- Persist recent searches locally. Show zero-result recovery: «نتیجه پیدا نشد، اما این قطعات جایگزین هستند» plus a link to submit a sourcing request.
- Breadcrumbs on every non-home page, always Persian.

## 8. PRODUCT CARD SPEC
Every card, in shop, home, category, brand, and industry pages:
- Real photo, fixed 4:3 ratio, object-cover, lazy loaded, WebP, descriptive Persian alt.
- Persian product name (max 2 lines, ellipsis).
- Brand · category as a single muted line.
- SKU in mono, `dir="ltr"`, small.
- Stock state pill: «موجود در انبار» (green) or «استعلام موجودی» (neutral).
- **Price line**: Persian digits + «تومان». If a price history exists, add a delta pill with a green down-arrow or red up-arrow and the percentage, plus a text date («از ۳ آذر»).
- 30-day mini sparkline: 60×20px, no axes, colored by direction.
- Two actions: `افزودن به استعلام` (primary, accent) and `مقایسه` (ghost, adds to the compare tray).
- If no price is available, never show a fake number and never show a dead «تماس بگیرید» — show «استعلام قیمت» with a working one-click request that pre-fills the SKU.

## 9. PRODUCT DETAIL PAGE — the comparison core
Layout: 7/5 split on desktop, stacked on mobile.
- Left (7): image gallery with 4 thumbnails and a zoom on click; below it a specs table with alternating row shading, two columns («مشخصه» / «مقدار»), grouped into برق، مکانیکی، محیطی، ارتباطات; a datasheet PDF download button; a «مناسب برای این صنایع» chip row linking to industry pages.
- Right (5): sticky buy box.
  - Product name, brand, SKU with a copy button.
  - **Price block**: your price, in 28px tabular Persian digits, then a row with the market reference price (labeled «قیمت مرجع بازار، منبع: …»), and the difference as a percentage. If your price is lower, state it neutrally; never manipulate.
  - Last-updated timestamp: «آخرین بهروزرسانی: امروز ۰۹:۴۰».
  - Stock state, lead time, minimum order quantity, unit.
  - Primary CTA `افزودن به استعلام`, secondary `مشاوره با کارشناس`, tertiary `افزودن به مقایسه`.
  - A compact trust row: warranty terms, «۴۸ ساعت تست کارگاهی برای تابلوها», return window.
- **Price history chart, full width, below the fold**: interactive SVG/Canvas line chart, 1M / 3M / 1Y / All range toggle, hover tooltip with the exact date and value, and two reference lines (market reference, your price) with a legend. Must be keyboard accessible and must have a text-table fallback for accessibility.
- **Below the chart**: three blocks — «قیمت این قطعه در تابلوهای مشابه», «قطعات جایگزین و معادل», «قطعاتی که معمولاً با هم خریده میشوند».
- Also required: a "قیمت را گزارش دهید" link (customer reports a wrong price) that opens a small form and creates an admin task.
- Structured data: JSON-LD `Product` with `offers.price`, `priceCurrency: IRT`, `availability`, `priceValidUntil`, and `AggregateOffer` where a reference price exists.

## 10. PRICE INTELLIGENCE SUBSYSTEM
This is a first-class feature, not a field on a product.
- Every price change writes an **immutable `PriceRecord`** row (value, market reference, source, actor, timestamp). The product's current price is a projection of the latest record; the chart is built from the series. A single `price` column on the product is forbidden.
- Admin bulk operations: inline multi-row edit, percentage change for a whole brand or category («همهی محصولات برند X، +۵٪»), and CSV import with a **diff preview before commit** (added / changed / unchanged / rejected, with row-level errors).
- An automatic report: «کالاهایی که بیش از ۳۰ روز قیمتشان بهروز نشده» — surfaced on the admin dashboard and shown to customers as a stale-price warning on the product page when applicable.
- **Market reference price**: a separate, clearly labeled field refreshed from an external comparison source on a schedule. It is a reference, never presented as your selling price. Record its source and fetch time on every record.
- `/price-list` page: sortable table (name, brand, SKU, price, change %, last update), category tabs, CSV export for B2B customers, and a shareable filter state in the URL.
- Movement widgets: top 10 risers, top 10 fallers, most-viewed, newly added — over 7 and 30 day windows.

## 11. INDUSTRY BRANCHES — 17 required pages
Each of these must exist as `/panels/[industry]` with fully populated content:
پتروشیمی و پالایش · شیمیایی، رنگ و رزین · فولاد و ریختهگری · سیمان، کاشی و شیشه · غذایی و لبنی · دارویی و بهداشتی · سردخانه و زنجیره سرد · بستهبندی و چاپ · ماشینسازی و سازندهی دستگاه · نساجی و چرم · آب، فاضلاب و پمپخانه · نیروگاه خورشیدی و تجدیدپذیر · معدن و شنوماسه · ساختمان صنعتی، برج و بیمارستان · موتورخانه، چیلر و هواساز · دام، طیور و گلخانه · کارگاههای کوچک و کسبوکارها.

The current build models only six broad industry identifiers (food/pharma, chemical/petro, packaging, heavy, water/pump, general) and has **no identifiers at all** for cold storage, solar, machine building, or small workshops. Extend the data model and the shop filter with all 17.

Every industry page contains exactly these six blocks, none empty, no placeholder copy:
(a) Three sentences on this industry's real pain points.
(b) 4–6 panel types you build for it — Persian name + one line each.
(c) A direct answer: «آیا این صنعت به PLC نیاز دارد؟» with yes/no and the reason.
(d) A checklist of the parts typically inside these panels, linked to shop categories.
(e) One real case with photo and a measurable result.
(f) Two CTAs: «استعلام قیمت تابلو» and «مشاهدهی قطعات این صنعت».

Solar page additionally covers DC combiner, AC combiner, string protection, inverter station, LV panel, and monitoring — plus string-level protection and DC arc-fault considerations.
Cold storage page additionally covers compressor sequencing, defrost cycles, out-of-range temperature alarms, and ATS/backup power.
Petrochemical page additionally covers MCC, SIS/ESD interlocks, Ex-rated enclosures, and hazardous-area barriers.

## 12. PANEL REQUEST FLOW — 6 steps, non-technical
One question per step, with illustrated options (not free text) wherever possible, and a Persian progress bar («قدم ۲ از ۶»).
1. **Industry** — 17 tiles with photos.
2. **What you want to control** — plain-language cards: «خط تولید»، «موتور و پمپ»، «سردخانه»، «توزیع برق»، «نیروگاه خورشیدی»، «نمیدانم، راهنمایی میخواهم».
3. **Motors** — a repeatable row builder: count + kW from a dropdown of standard sizes (0.37 to 250 kW), never a blank number input.
4. **Power supply** — three-phase 380V / single-phase 220V / not sure.
5. **Environment** — indoor clean, dusty, humid/outdoor, washdown/hygienic, flammable (Ex), with an icon each.
6. **Contact** — name, phone (the only required field), optional workshop photo upload of the old panel, optional note.

After submit: a confirmation screen stating «تا ۲۴ ساعت کاری، پیشنویس فنی و لیست قطعات را برای شما میفرستیم. قبل از ارسال، یک مهندس آن را بررسی میکند.» plus a tracking code and a `/track/[code]` link. Send an SMS with the same link.
Also support a non-technical escape hatch on every step: «نمیفهمم، با من تماس بگیرید» which stores a callback request.

## 13. SHOP TAXONOMY — the missing industrial categories
The current category set covers only PLC, I/O, HMI, VFD, switchgear, power supply, enclosure, sensor. It has **no categories** for the wire-end ferrules, busbars, terminals, or motor jacks / motor raisers the business actually sells. Required top-level categories:

PLC و کنترلر · ماژول I/O · HMI و نمایشگر · اینورتر و درایو · سافتاستارتر · کنتاکتور و رله · کلید اتوماتیک و حفاظت · **سرسیم و کابلشو** · **شینه و شینهبندی** · **ترمینال و ریل** · کابل و سیم · بدنه و محفظه · منبع تغذیه · سنسور و انکودر · ترانس جریان و اندازهگیری · ابزار اندازهگیری · فن، هیتر و تهویهی تابلو · **جک، پایه و راستکنندهی موتور** · لوازم نصب (داکت، شمارهزن، بست، گلند).

Each category gets a real landing page with an intro paragraph, the parts, and links to the industries that use it. Add sub-categories where the volume justifies it (e.g. سرسیم → تکلا، دوپل، سوزنی، لولهی شماره).
Shop filters: category, sub-category, brand, industry, price range (slider + inputs), stock state, and category-specific technical facets (output type relay/transistor, IP rating, power kW, pole count, cross-section mm², coil voltage). Sorting: cheapest, most expensive, biggest drop, newest, most viewed. Live result count. All filter state in the URL.

## 14. ADMIN PANEL — full CRUD, not add-and-delete
The current backend exposes only `GET /api/catalog`, `POST /api/catalog`, and `DELETE /api/catalog/:id` — **there is no update endpoint at all**, so a price can never be changed; a product can only be deleted and recreated. Fix this first.

Required:
- **Product CRUD**: create, full edit (every field), soft delete with restore, duplicate, change category/brand, multi-image drag-and-drop upload with reorder and primary-image selection, datasheet upload, stock quantity per warehouse, active/inactive toggle, slug editor with collision check.
- **Image upload in the add form.** The current add form collects only SKU, name, brand, category, unit, summary, specs, and industries — no image, no price, no stock, no datasheet — so every product an admin adds is stored without a photo. Every product form must include image upload, price, market reference price, stock, lead time, MOQ, and datasheet.
- **Price management**: single edit, inline grid edit, bulk percentage change, CSV import with diff preview, and a full change history visible per product with actor and Persian timestamp.
- **Wrong-image guard**: warn and block when the same image is assigned to more than one product (the current catalog reuses one PLC photo across five unrelated items, which reads as fake to a technical buyer).
- **Media library** with usage tracking, alt-text field, and orphan cleanup.
- **Requests queue**: RFQs, panel requests, consultations, price reports, callbacks — each with status, assignee, internal notes, and reply.
- **Dashboard**: pending requests, quotes awaiting reply, revenue pipeline, 10 most-viewed products, low-stock, and stale-price count.
- **Roles**: owner (all), sales (prices + requests, no delete), engineer (technical BOM approval, no prices). Every mutation writes to an audit log with actor, action, before/after, and Persian timestamp.
- All `/admin` routes require authentication. No admin UI is reachable without login.

## 15. AI CONSULTATION — human-in-the-loop, preserved and hardened
The current build does implement AI draft → admin approval → human reply, and that must be kept. It also has four defects to fix:
- The tracking input defaults to the hardcoded string `ICS-200`, leftover test data. Remove every hardcoded sample value from the UI.
- There is no notification when a reply is ready — the customer must poll. Add SMS/email with the `/track/[code]` link on status change.
- `POST /api/consultations/request` is public, unauthenticated, and has no rate limit while calling a paid AI API. Add per-IP and per-phone rate limiting (max 5/hour), input length cap of 2000 characters, prompt/response logging, and an environment flag to disable AI entirely.
- The API key must stay server-side only.

Required workflow:
1. Customer submits the form or asks a free-text question (optionally a voice note).
2. The AI asks at most three short clarifying questions, detects the industry, and produces a Persian draft reply, a draft architecture description, and a draft BOM drawn from an approved catalog and past cases (RAG). **No prices in the AI draft, ever.**
3. Instant notification to admin and engineer (panel + SMS/Telegram).
4. The engineer edits the draft, adds confirmed parts and prices, and presses Send.
5. The customer receives an SMS link to `/track/[code]`, where the **human reply** is shown with the engineer's name and timestamp — never the raw AI text.
6. The customer can reply inline; the thread continues, and it stays open until closed.

## 16. DATA MODEL (required, minimum)
```

Product id, slug, sku, nameFa, nameEn, brandId, categoryId, subCategoryId,  
summary, descriptionHtml, specs(jsonb), images[], datasheetUrl,  
unit, moq, leadTimeDays, isActive, industries[]  
PriceRecord id, productId, priceRial, marketRefRial, source(admin|import|reference|api),  
actorId, note, recordedAt – append-only  
Inventory productId, warehouseId, qty, updatedAt  
Brand id, slug, nameFa, nameEn, logo, country  
Category id, slug, parentId, nameFa, icon, introHtml, facets(jsonb)  
Industry slug, nameFa, painPoints, panelTypes(jsonb), plcAnswer, plcReason,  
checklist(jsonb), heroImage, cases[]  
PanelCase id, industryId, slug, title, cover, scope, result, year, images[]  
PanelRequest code, customerName, phone, industrySlug, answers(jsonb), attachments[],  
status(new|reviewing|quoted|won|lost), assignedTo, createdAt  
Consultation code, customerName, phone, industrySlug, messages(jsonb),  
aiDraftReply, aiDraftArchitecture, aiDraftItems(jsonb),  
status(draft|ai_done|reviewing|human_answered|closed), assignedTo,  
humanReply, repliedAt, attachments[]  
Rfq id, code, items(productId,qty), customerName, phone, company, note,  
status, createdAt  
PriceReport id, productId, reportedPrice, message, phone, status  
AdminUser id, phone, email, passwordHash, role(owner|sales|engineer), twoFactor, auditLog[]  
Article id, slug, title, excerpt, body, industrySlug, cover, seoTitle, seoDescription

```

## 17. DEFECTS IN THE CURRENT BUILD THAT MUST BE FIXED
Treat this as a blocking regression list. Each item names where the defect lives today.

1. **Zero prices anywhere.** The app states "no prices" in five places (`HomeView.tsx`, `OwnerPortalView.tsx`, `BomReportCard.tsx`, `bomEngine.ts`), and `CatalogPart` in `types/automation.ts` has no price or price-history field at all. Implement the full price subsystem of §10.
2. **No product update endpoint.** `server.ts` has only GET/POST/DELETE for `/api/catalog`. Add PATCH/PUT and ad res the admin UI for it.
3. **Incomplete admin add form.** `OwnerPortalView.tsx` add-product form lacks image, price, stock, MOQ, lead time, and datasheet. Complete it.
4. **No routing.** `App.tsx` navigates via `useState('home')` and conditional rendering; the project has no router. Result: no linkable product URLs, browser Back is broken, nothing is indexable. Replace with real routes (§5).
5. **Admin inside public navigation.** `Navbar.tsx` and `App.tsx` expose «پنل مدیریت» and «ثبت بازدید کارشناس» in the public menu. Remove and protect.
6. **Unreadable logo.** `public/assets/aistudio/image_cc3100e8.png` is an AI-generated raster with long English text and a control diagram, rendered at `w-10 h-10` with `object-cover scale-110` in `Navbar.tsx`, so it crops and blurs. Replace with clean SVG per §1; remove the `aistudio` path from public assets.
7. **Brand inconsistency.** Repo and business say "Royal"; the whole UI says "ICS"; `package.json` still says `react-example`. Standardize on **ICS** everywhere, including `package.json` name, page titles, metadata, and favicon.
8. **Font loaded from Google Fonts CDN.** `index.html` pulls Vazirmatn from `fonts.googleapis.com`, which is unreliable inside Iran, so the design collapses to a system font. Self-host the woff2 files with `font-display: swap`. No external font requests, no render-blocking third-party CSS.
9. **Only 6 industries; 4 required ones missing entirely.** No identifiers for cold storage, solar, machine building, or small workshops, and no full petrochemical branch. Add all 17 (§11) to the data model, the industry pages, and the shop filter.
10. **Missing industrial categories.** No category exists for wire-end ferrules, busbars, terminals, or motor jacks/raisers. Add the taxonomy in §13.
11. **Duplicate product images.** One PLC photo is reused for five different products in `catalog.ts`, which destroys technical credibility. Enforce unique images per product and require a real photo.
12. **Weak search.** Search covers only name, brand, SKU, and summary — no specs, no facet filters, no price sorting. Rebuild per §7 and §13.
13. **Broken consultation loop.** Hardcoded `ICS-200` default in `PanelHubView.tsx`; no notification on reply; customer must poll. Fix per §15.
14. **Unprotected public AI endpoint.** `server.ts` `/api/consultations/request` calls Gemini with no auth, no rate limit, no length cap. Harden per §15.
15. **JSON-file persistence.** `server.ts` writes to `data/catalog.json` and `data/consultations.json` — no database, no backup, no image storage, and structurally impossible to store price history. Move to PostgreSQL + Prisma, with object storage for media.
16. **Cluttered homepage and jargon-heavy copy.** Five heavy stacked sections; the "two audience" card row overlaps the dark hero via a negative margin (`-mt-8` in `HomeView.tsx`) which breaks on mobile; hero copy is engineering jargon (EPLAN P8, BOM, SIL3, ATEX) aimed at a non-technical buyer. Replace with the composition in §6 and the copy rules in §2.
17. **No Iranian trust layer.** No address, no landline, no e-Namad, no track record, no real case gallery, no warranty or return terms, no "about us". Add per §18.

## 18. TRUST LAYER (non-negotiable for the Iranian market)
On every page, reachable within one click: physical workshop address with an embedded map, landline and mobile as tap-to-call links, registered company number, e-Namad badge, written warranty terms for parts and for panels, return/exchange conditions, «هر تابلو ۴۸ ساعت تست کارگاهی میشود», a case gallery with real photos and client permission status, and a team section with real names, roles, and photos. No claim without a source, a photo, or a document. If a figure or photo is unavailable, render a neutral, clearly-labeled placeholder and list it in the final report — never invent it.

## 19. TECH STACK, PERFORMANCE, SEO, HOSTING
- Front end: Next.js App Router + TypeScript + Tailwind. Full RTL support, logical CSS properties (`margin-inline`, `padding-inline`), no left/right hardcoding.
- Back end: Route Handlers or NestJS + PostgreSQL + Prisma. Object storage (S3-compatible, Iranian provider such as Arvan or ParsPack) for images and datasheets. Daily database backup.
- Auth: SMS OTP for customers; email/phone + strong password + 2FA for admins; session rotation; rate-limited login.
- SEO: unique Persian `<title>` and meta description per product, category, brand, and industry page; canonical URLs; OpenGraph images; JSON-LD `Product`, `BreadcrumbList`, `Organization`, `FAQPage`; `sitemap.xml`; `robots.txt`; clean Persian-English slugs.
- Performance: LCP under 2.5s on Iranian mobile networks; WebP/AVIF with responsive `srcset`; code splitting; no third-party scripts that can be blocked; skeleton states; image CDN.
- Hosting inside Iran for latency and e-Namad eligibility. A public status page and an uptime monitor.
- Analytics: privacy-respecting, self-hosted (e.g. Umami). Track search queries with zero results, RFQ conversion, and price-chart engagement.

## 20. RESPONSIVE / MOBILE-FIRST
- Design at 360px first, then 768, then 1280.
- Zero horizontal overflow at 360px. No element may overlap another via negative margins.
- Sticky search collapses to an icon that expands to a full-width overlay.
- Filter rail becomes a bottom sheet with an "apply" bar showing the result count.
- Price chart is swipeable between ranges; tooltips are tap-activated, not hover-only.
- Tables become stacked key/value cards below 640px.
- All tap targets at least 44×44px. Phone numbers are `tel:` links.
- Test with Persian text at 200% zoom: no clipping, no truncation of prices.

## 21. ACCEPTANCE CRITERIA
The build is not done unless all of these are true:
1. No English word appears in any public heading, button, nav item, or label.
2. No page or button leads to a blank page, a "coming soon", or a dead link.
3. Every page has a unique Persian `<title>` and meta description.
4. At 360px there is no horizontal scroll, no broken card, no clipped text.
5. Every product has a price, an updated-at timestamp, and a history chart; a product without a price shows a working «استعلام قیمت» action instead — never a fake number and never a dead «تماس بگیرید».
6. All 17 industry pages are complete with all six blocks populated; no block says "sample content".
7. Admin can create, edit, and delete a product, upload images, and change a price, and the change appears on the site and in the chart immediately.
8. Every price change creates a new immutable `PriceRecord`; history is never overwritten.
9. No `/admin` route is reachable without login, and it is not linked from public navigation.
10. The customer never sees an AI draft as the final answer; a human send action is mandatory.
11. No font, image, or script request goes to a blocked or third-party domain that fails in Iran.
12. All numbers and dates are Persian; all phone numbers are tappable.
13. Duplicate images across products are blocked.
14. Search returns results for a part number, a Persian name fragment, and a spec value; filters and sort state live in the URL.
15. Every public route is directly loadable and shareable (deep link), and browser Back works.

## 22. DELIVERY ORDER
1. Site map, route table, and component tree.
2. Design tokens as a Tailwind config + a visual spec for the homepage, product page, and admin dashboard.
3. Prisma schema and seed data (17 industries, full category taxonomy, 30+ realistic products across all categories, 90 days of price history for each).
4. Back end: auth, product CRUD, price subsystem, RFQ, consultation workflow, CSV import, media upload.
5. Front end: layout shell, search, shop, product, industry, request flow, admin.
6. Then a self-audit table that marks each of the 22 acceptance criteria as PASS or FAIL with the evidence.

If you lack a real photo or a real number, use a neutral gray placeholder labeled «عکس واقعی این تابلو باید اینجا قرار گیرد» or «عدد تأییدشده موجود نیست» and list it in the final report. Never fabricate a photo, a price, a customer name, or a statistic.
```

سه تغییر اصلی نسبت به نسخهی فارسی، جدا از ترجمه:

- **بخش ۴ (Torob model) تازه است** — دقیقاً مشخص میکند چه چیزی از ترب گرفته میشود و چه چیزی نه، تا تقلید مصرفیگرایانه سایت صنعتی را خراب نکند.
- **بخش ۳ (Design System) از یک لیست رنگ به یک سیستم کامل تبدیل شد** — توکنهای تایپوگرافی، شعاع، سایه، حرکت، و پنج «قانون ضد خستگی» (نوار بازار زنده، تصاویر تمامعرض، چیدمان نامتقارن، تایپوگرافی بزرگ، اسکلتون).
- **بخش ۱۷ (Defects) هر ۱۷ ایراد با نام فایل** — تا هنگام بازسازی، هیچکدام در ترجمه گم نشود.

اگر بخواهید، قدم بعدی میتواند ساخت همین صفحهی اصلی (هدر جستجومحور + نوار بازار + گرید ۱۷ صنعت + کارتهای محصول با اسپارکلاین) بهصورت یک نمونهی واقعی و قابل مشاهده باشد تا قبل از کدنویسی کامل، ظاهر مدرن را تأیید کنید.