import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { FACTORY_INDUSTRY_META, INITIAL_CATALOG_PARTS } from './src/data/catalog.ts';
import {
  buildBomFromCatalogSkus,
  generateBomFromConfigurator,
  processTechnicianSurvey,
} from './src/lib/bomEngine.ts';
import type {
  CatalogPart,
  ConsultantRecommendationItem,
  ConsultationRequestRecord,
  FactoryIndustryType,
  PanelConfiguratorInput,
  ProjectWorkflowStage,
  SavedProjectRecord,
  TechnicianSurveyInput,
} from './src/types/automation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const PROJECTS_FILE = path.resolve(DATA_DIR, 'projects.json');
const CATALOG_FILE = path.resolve(DATA_DIR, 'catalog.json');
const CONSULTATIONS_FILE = path.resolve(DATA_DIR, 'consultations.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ALLOWED_STAGES: ProjectWorkflowStage[] = [
  'ثبت اولیه',
  'در دست طراحی EPLAN',
  'BOM تایید شده',
  'در حال مونتاژ و تست',
  'آماده تحویل',
];

function assertSafePath(target: string): void {
  if (!target.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path configuration');
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readCatalog(): CatalogPart[] {
  assertSafePath(CATALOG_FILE);
  ensureDataDir();
  if (!fs.existsSync(CATALOG_FILE)) {
    fs.writeFileSync(CATALOG_FILE, JSON.stringify(INITIAL_CATALOG_PARTS, null, 2), 'utf-8');
    return INITIAL_CATALOG_PARTS;
  }
  const raw = fs.readFileSync(CATALOG_FILE, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as CatalogPart[]) : INITIAL_CATALOG_PARTS;
}

function writeCatalog(parts: CatalogPart[]): void {
  assertSafePath(CATALOG_FILE);
  ensureDataDir();
  fs.writeFileSync(CATALOG_FILE, JSON.stringify(parts, null, 2), 'utf-8');
}

function ensureProjectsFile(): void {
  assertSafePath(PROJECTS_FILE);
  ensureDataDir();
  if (!fs.existsSync(PROJECTS_FILE)) {
    const catalog = readCatalog();
    const sampleConfig: PanelConfiguratorInput = {
      projectTitle: 'تابلوی کنترل خط بسته‌بندی و نوار نقاله',
      companyName: 'صنایع غذایی سپهر',
      contactPhone: '09123456789',
      factoryIndustry: 'food_pharma',
      factoryProductDesc: 'خط بسته‌بندی و پاستوریزاسیون لبنیات',
      applicationType: 'plc_automation',
      voltageSystem: '3phase_380v',
      brandPreference: 'Siemens',
      motorCount: 3,
      avgMotorKw: 3.7,
      useVfdForMotors: true,
      digitalInputs: 16,
      digitalOutputs: 12,
      analogInputs: 2,
      hmiSize: '7inch',
      environment: 'washdown_hygienic',
      includeEmergencySafety: true,
      notes: 'بدنه استیل ضدزنگ قابل شستشو و کنترل دمای پاستوریزاتور',
    };

    const sampleSurvey: TechnicianSurveyInput = {
      technicianName: 'مهندس رضایی',
      visitDate: '1405/09/03',
      companyName: 'شیمیایی و رزین البرز',
      factoryIndustry: 'chemical_petro',
      factoryProductDesc: 'تولید رزین و حلال‌های صنعتی',
      factoryContactName: 'آقای کریمی (مدیر فنی)',
      factoryPhone: '09128765432',
      cityAndAddress: 'شهرک صنعتی شمس‌آباد، بلوار نارنجستان',
      mainsVoltage: '3phase_380v',
      existingMainFuseA: 100,
      earthingAvailable: 'yes_tn_s',
      ambientTempC: 36,
      environmentType: 'hazardous_atex',
      maxCabinetWidthCm: 100,
      maxCabinetHeightCm: 180,
      cableEntryDirection: 'bottom',
      motors: [
        { label: 'میکسر راکتور اصلی', powerKw: 15, startMethod: 'vfd', quantity: 1 },
        { label: 'پمپ انتقال حلال', powerKw: 3.7, startMethod: 'dol', quantity: 2 },
      ],
      sensorCountDI: 18,
      valveOrRelayCountDO: 10,
      analogTransmitterCount: 3,
      hmiSize: '10inch',
      brandPreference: 'Siemens',
      fieldNotes: 'محیط دارای بخار حلال است؛ رعایت استاندارد ضدانفجار ATEX برای سنسورها الزامی است.',
    };

    const initialSeed: SavedProjectRecord[] = [
      {
        id: 'proj-seed-101',
        projectCode: 'EP-1405-101',
        source: 'customer_configurator',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        stage: 'در دست طراحی EPLAN',
        companyName: sampleConfig.companyName,
        factoryIndustry: sampleConfig.factoryIndustry,
        factoryProductDesc: sampleConfig.factoryProductDesc,
        contactName: 'مدیریت تولید',
        contactPhone: sampleConfig.contactPhone,
        projectTitle: sampleConfig.projectTitle,
        report: generateBomFromConfigurator(sampleConfig, catalog),
        configData: sampleConfig,
      },
      {
        id: 'proj-seed-102',
        projectCode: 'EP-1405-102',
        source: 'technician_survey',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        stage: 'BOM تایید شده',
        companyName: sampleSurvey.companyName,
        factoryIndustry: sampleSurvey.factoryIndustry,
        factoryProductDesc: sampleSurvey.factoryProductDesc,
        contactName: sampleSurvey.factoryContactName,
        contactPhone: sampleSurvey.factoryPhone,
        projectTitle: `بازدید فنی کارخانه ${sampleSurvey.companyName}`,
        report: processTechnicianSurvey(sampleSurvey, catalog),
        surveyData: sampleSurvey,
        aiEngineeringNotesFa:
          'در نقشه EPLAN تفکیک کانال سیم‌های مدار ذاتاً بی‌خطر (Ex i) و تغذیه ۳۸۰ ولت همراه با بریر ATEX لحاظ شود.',
      },
    ];

    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(initialSeed, null, 2), 'utf-8');
  }
}

function readProjects(): SavedProjectRecord[] {
  ensureProjectsFile();
  const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as SavedProjectRecord[]) : [];
}

function writeProjects(projects: SavedProjectRecord[]): void {
  ensureProjectsFile();
  fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf-8');
}

function ensureConsultationsFile(): void {
  assertSafePath(CONSULTATIONS_FILE);
  ensureDataDir();
  if (!fs.existsSync(CONSULTATIONS_FILE)) {
    const catalog = readCatalog();
    const seedApprovedItems: ConsultantRecommendationItem[] = [
      { sku: 'SIE-6ES7214-1AG40', quantity: 1, reasonFa: 'کنترلر مرکزی خط فرآیند شیمیایی' },
      { sku: 'PF-KFD2-SR2-EX2W', quantity: 2, reasonFa: 'ایزولاتور ضدانفجار ATEX سنسورها' },
      { sku: 'SCH-XPSABV11330P', quantity: 1, reasonFa: 'رله ایمنی و قطع اضطراری ESD' },
    ];
    const seedConsultations: ConsultationRequestRecord[] = [
      {
        id: 'cons-seed-201',
        trackingCode: 'ICS-201',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        status: 'pending_owner_review',
        customerName: 'آقای حسینی',
        companyName: 'صنایع رنگ و رزین کیمیا',
        contactPhone: '09124445566',
        factoryIndustry: 'chemical_petro',
        factoryProductDesc: 'واحد اختلاط حلال و رزین',
        customerMessage:
          'یک میکسر ۱۵ کیلووات و دو پمپ انتقال حلال داریم. محیط بوی حلال دارد و می‌خواهیم کنترل دما و قطع اضطراری ایمن داشته باشد.',
        aiDraftReplyFa:
          'برای محیط‌های دارای بخارات حلال در صنایع شیمیایی، استفاده از ایزولاتور ضدانفجار (ATEX Barrier) برای سنسورها و رله ایمنی توقف اضطراری ضروری است. کنترل دور میکسر با اینورتر ۱۵ کیلووات اشنایدر و کنترل مرکزی با زیمنس S7-1200 پیشنهاد می‌شود.',
        aiDraftArchitectureFa:
          'تابلو فرمان و قدرت سه‌فاز ۳۸۰ ولت مجهز به کنترلر زیمنس، اینورتر ۱۵ کیلووات، بریر ضدانفجار ATEX و مدار ایمنی SIL3.',
        aiDraftItems: [
          { sku: 'SIE-6ES7214-1AG40', quantity: 1, reasonFa: 'کنترلر مرکزی خط میکسر و پمپ‌ها' },
          { sku: 'SCH-ATV320D15N4C', quantity: 1, reasonFa: 'اینورتر ۱۵ کیلووات برای میکسر اصلی' },
          { sku: 'PF-KFD2-SR2-EX2W', quantity: 2, reasonFa: 'ایزولاتور ضدانفجار ATEX برای سنسورهای مخزن' },
          { sku: 'SCH-XPSABV11330P', quantity: 1, reasonFa: 'رله ایمنی قطع اضطراری' },
          { sku: 'RIT-VX-8805-000', quantity: 1, reasonFa: 'محفظه ایستاده ضدغبار و بخار IP65' },
        ],
      },
      {
        id: 'cons-seed-200',
        trackingCode: 'ICS-200',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        status: 'approved',
        customerName: 'خانم رضوان',
        companyName: 'لبنیات پاکدشت',
        contactPhone: '09127778899',
        factoryIndustry: 'food_pharma',
        factoryProductDesc: 'خط بسته‌بندی ماست و پاستوریزاسیون',
        customerMessage: 'نیاز به تابلوی قابل شستشو با کنترل دمای دقیق مخزن داریم.',
        aiDraftReplyFa: 'پیشنهاد بدنه استیل ضدزنگ IP66 و کنترلر دمای PID.',
        aiDraftArchitectureFa: 'تابلوی استیل بهداشتی با PLC زیمنس و کنترلر دمای دقیق.',
        aiDraftItems: seedApprovedItems,
        verifiedReplyFa:
          'کارفرمای گرامی، پس از بررسی مهندسان ICS، برای خط لبنیات شما تابلوی تمام استیل ضدزنگ (IP66) قابل شستشو با کنترلر زیمنس، کنترل دمای دقیق PID و حفاظت ایمنی اپراتور تایید گردید.',
        verifiedArchitectureFa:
          'تابلوی استیل ۳۰۴ بهداشتی با کنترلر S7-1200 و ماژول دمای دقیق جهت پاستوریزاسیون.',
        verifiedBomReport: buildBomFromCatalogSkus(
          [
            { sku: 'SIE-6ES7214-1AG40', quantity: 1, reasonFa: 'کنترلر مرکزی خط لبنیات' },
            { sku: 'AUT-TK4S-24CN', quantity: 2, reasonFa: 'کنترل دقیق دمای پاستوریزاسیون' },
            { sku: 'RIT-HD-1310-600', quantity: 1, reasonFa: 'بدنه استیل ضدزنگ قابل شستشو IP66' },
            { sku: 'DLT-DOP-107BV', quantity: 1, reasonFa: 'نمایشگر لمسی اپراتور' },
          ],
          'تابلوی بهداشتی لبنیات پاکدشت',
          catalog,
          'food_pharma'
        ),
        ownerReviewedAt: new Date(Date.now() - 43200000).toISOString(),
      },
    ];
    fs.writeFileSync(CONSULTATIONS_FILE, JSON.stringify(seedConsultations, null, 2), 'utf-8');
  }
}

function readConsultations(): ConsultationRequestRecord[] {
  ensureConsultationsFile();
  const raw = fs.readFileSync(CONSULTATIONS_FILE, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as ConsultationRequestRecord[]) : [];
}

function writeConsultations(list: ConsultationRequestRecord[]): void {
  ensureConsultationsFile();
  fs.writeFileSync(CONSULTATIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

interface AdminCredentialStore {
  salt: string;
  hash: string;
  createdAt: string;
}

function readAdminStore(): AdminCredentialStore | null {
  assertSafePath(ADMIN_FILE);
  ensureDataDir();
  if (!fs.existsSync(ADMIN_FILE)) return null;
  const raw = fs.readFileSync(ADMIN_FILE, 'utf-8');
  return JSON.parse(raw) as AdminCredentialStore;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordAgainstStore(password: string): boolean {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const store = readAdminStore();
  if (!store) return false;
  const derived = Buffer.from(hashPassword(password, store.salt), 'hex');
  const expected = Buffer.from(store.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'owner', exp: Date.now() + 12 * 3600 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !verifySessionToken(token)) {
    res.status(401).json({ error: 'دسترسی غیرمجاز: لطفاً ابتدا وارد پنل مدیریت شوید.' });
    return;
  }
  next();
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

function cleanText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// --- Admin Auth Routes ---
app.get('/api/admin/status', (_req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const store = readAdminStore();
  res.json({
    needsSetup: !envPasscode && !store,
    hasEnvPasscode: Boolean(envPasscode),
  });
});

app.post('/api/admin/setup', (req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    res.status(400).json({ error: 'رمز مدیر از طریق تنظیمات سرور پیکربندی شده است.' });
    return;
  }
  if (readAdminStore()) {
    res.status(409).json({ error: 'رمز مدیریت قبلاً ثبت شده است. لطفاً وارد شوید.' });
    return;
  }
  const password = cleanText(req.body?.password, 100);
  if (password.length < 6) {
    res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  assertSafePath(ADMIN_FILE);
  fs.writeFileSync(
    ADMIN_FILE,
    JSON.stringify({ salt, hash, createdAt: new Date().toISOString() }, null, 2),
    'utf-8'
  );
  const token = createSessionToken();
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const password = cleanText(req.body?.password, 100);
  if (!password || !verifyPasswordAgainstStore(password)) {
    res.status(401).json({ error: 'رمز عبور مدیریت نادرست است.' });
    return;
  }
  const token = createSessionToken();
  res.json({ token });
});

// --- Catalog Routes (No Prices) ---
app.get('/api/catalog', (_req, res) => {
  try {
    res.json({ parts: readCatalog() });
  } catch {
    res.status(500).json({ error: 'خطا در بازیابی لیست محصولات' });
  }
});

app.post('/api/catalog', requireOwnerAuth, (req, res) => {
  try {
    const body = req.body as Partial<CatalogPart>;
    const nameFa = cleanText(body.nameFa, 160);
    const sku = cleanText(body.sku, 60).toUpperCase();
    const brand = cleanText(body.brand, 60) || 'ICS';
    const category = body.category;
    const summaryFa = cleanText(body.summaryFa, 400);
    const unit = cleanText(body.unit, 30) || 'دستگاه';
    const leadTimeFa = cleanText(body.leadTimeFa, 60) || 'موجود در انبار';

    const validCategories = ['plc', 'io', 'hmi', 'vfd', 'switchgear', 'power', 'enclosure', 'sensor_tool'];
    if (!nameFa || !sku || !category || !validCategories.includes(category)) {
      res.status(400).json({ error: 'نام محصول، کد فنی (SKU) و دسته‌بندی الزامی است.' });
      return;
    }

    const parts = readCatalog();
    if (parts.some((p) => p.sku === sku)) {
      res.status(409).json({ error: `کد فنی ${sku} قبلاً در کاتالوگ ثبت شده است.` });
      return;
    }

    const categoryLabels: Record<string, string> = {
      plc: 'کنترلر PLC',
      io: 'ماژول توسعه I/O',
      hmi: 'نمایشگر HMI',
      vfd: 'اینورتر و درایو',
      switchgear: 'کلید، ایمنی و ضدانفجار',
      power: 'منبع تغذیه صنعتی',
      enclosure: 'محفظه و بدنه تابلو',
      sensor_tool: 'سنسور، ترمینال و ابزار دقیق',
    };

    const imageByCat: Record<string, string> = {
      plc: '/src/assets/images/cat_plc_controller_1795713579020.jpg',
      io: '/src/assets/images/cat_plc_controller_1795713579020.jpg',
      hmi: '/src/assets/images/cat_hmi_panel_1795713579566.jpg',
      vfd: '/src/assets/images/cat_vfd_drive_1795713579162.jpg',
      switchgear: '/src/assets/images/cat_switchgear_1795713580052.jpg',
      power: '/src/assets/images/cat_switchgear_1795713580052.jpg',
      enclosure: '/src/assets/images/hero_plc_panel_1795713577332.jpg',
      sensor_tool: '/src/assets/images/process_eplan_workshop_1795713579878.jpg',
    };

    const newPart: CatalogPart = {
      id: `custom-${Date.now()}`,
      sku,
      nameFa,
      brand,
      category,
      categoryFa: categoryLabels[category],
      unit,
      imageUrl: imageByCat[category] || '/src/assets/images/cat_plc_controller_1795713579020.jpg',
      summaryFa: summaryFa || 'تجهیز صنعتی تاییدشده برای تابلوهای اتوماسیون ICS.',
      specs: Array.isArray(body.specs)
        ? body.specs.map((s) => cleanText(s, 80)).filter(Boolean).slice(0, 5)
        : [],
      industries: Array.isArray(body.industries) && body.industries.length > 0
        ? body.industries
        : ['general_custom'],
      inStock: body.inStock !== false,
      leadTimeFa,
      isCustomAdded: true,
    };

    const updated = [newPart, ...parts];
    writeCatalog(updated);
    res.status(201).json({ part: newPart });
  } catch (err) {
    console.error('Failed to add catalog part:', err);
    res.status(500).json({ error: 'خطا در افزودن محصول جدید' });
  }
});

app.delete('/api/catalog/:id', requireOwnerAuth, (req, res) => {
  try {
    const id = cleanText(req.params.id, 80);
    const parts = readCatalog();
    const filtered = parts.filter((p) => p.id !== id);
    if (filtered.length === parts.length) {
      res.status(404).json({ error: 'محصول یافت نشد.' });
      return;
    }
    writeCatalog(filtered);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'خطا در حذف محصول' });
  }
});

// --- Human-in-the-Loop AI Consultation Routes ---
// Customer submits -> Gemini drafts privately -> Owner verifies -> Customer sees verified result!
app.post('/api/consultations/request', async (req, res) => {
  const customerName = cleanText(req.body?.customerName, 100);
  const companyName = cleanText(req.body?.companyName, 120);
  const contactPhone = cleanText(req.body?.contactPhone, 40);
  const factoryIndustry = (cleanText(req.body?.factoryIndustry, 40) ||
    'general_custom') as FactoryIndustryType;
  const factoryProductDesc = cleanText(req.body?.factoryProductDesc, 160);
  const customerMessage = cleanText(req.body?.customerMessage, 1500);

  if (!companyName || !contactPhone || !customerMessage) {
    res.status(400).json({ error: 'لطفاً نام شرکت، شماره تماس و شرح نیاز خط تولید را وارد کنید.' });
    return;
  }

  try {
    const ai = getAiClient();
    const catalog = readCatalog();
    const industryMeta =
      FACTORY_INDUSTRY_META[factoryIndustry] ?? FACTORY_INDUSTRY_META.general_custom;

    const catalogReference = catalog
      .map(
        (p) =>
          `SKU: ${p.sku} | نام: ${p.nameFa} | دسته: ${p.categoryFa} | برند: ${p.brand} | صنایع مناسب: ${p.industries.join(', ')} | مشخصات: ${p.specs.join(', ')}`
      )
      .join('\n');

    const systemInstruction = `شما مهندس طراح اتوماسیون صنعتی در شرکت ICS (سیستم‌های کنترل هوشمند) هستید.
توجه مهم: پاسخ شما به عنوان «پیش‌نویس فنی داخلی» برای مدیر و مهندس ارشد شرکت ICS ارسال می‌شود تا پس از بررسی و تایید نهایی، برای کارفرما فرستاده شود.
هرگز قیمت ذکر نکنید. فقط از کدهای SKU مجاز زیر در کاتالوگ استفاده کنید.
نکات ویژه صنعت کارخانه را حتماً در انتخاب بدنه، تجهیزات ایمنی (مثل ضدانفجار ATEX برای شیمیایی یا بدنه استیل IP66 برای غذایی) و سنسورها لحاظ کنید.

کاتالوگ قطعات مجاز:
${catalogReference}`;

    const prompt = `اطلاعات کارفرما:
- نام و شرکت: ${customerName || 'کارفرما'} / ${companyName}
- نوع کارخانه: ${industryMeta.labelFa}
- محصول تولیدی کارخانه: ${factoryProductDesc || 'تعیین نشده'}
- شرح نیاز مشتری: ${customerMessage}

لطفاً پیش‌نویس پاسخ مهندسی به فارسی روان (بدون ذکر قیمت)، خلاصه معماری تابلو، و لیست دقیق SKU قطعات مورد نیاز متناسب با این صنعت را تولید کنید.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyFa: {
              type: Type.STRING,
              description: 'پیش‌نویس پاسخ مهندسی به زبان فارسی روان بدون قیمت',
            },
            recommendedArchitectureFa: {
              type: Type.STRING,
              description: 'خلاصه معماری فنی پیشنهادی متناسب با صنعت کارخانه',
            },
            recommendedItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sku: { type: Type.STRING, description: 'کد دقیق SKU از کاتالوگ' },
                  quantity: { type: Type.INTEGER, description: 'تعداد' },
                  reasonFa: { type: Type.STRING, description: 'دلیل مهندسی انتخاب قطعه' },
                },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      replyFa?: string;
      recommendedArchitectureFa?: string;
      recommendedItems?: ConsultantRecommendationItem[];
    };

    const validSkus = new Set(catalog.map((p) => p.sku));
    const filteredItems = (parsed.recommendedItems ?? []).filter(
      (item) => validSkus.has(item.sku) && Number(item.quantity) > 0
    );

    const existing = readConsultations();
    const trackingCode = `ICS-${200 + existing.length + 1}`;

    const newRecord: ConsultationRequestRecord = {
      id: `cons-${Date.now()}`,
      trackingCode,
      createdAt: new Date().toISOString(),
      status: 'pending_owner_review',
      customerName: customerName || 'مدیر محترم',
      companyName,
      contactPhone,
      factoryIndustry,
      factoryProductDesc,
      customerMessage,
      aiDraftReplyFa: parsed.replyFa || 'پیش‌نویس فنی آماده بررسی است.',
      aiDraftArchitectureFa: parsed.recommendedArchitectureFa || '',
      aiDraftItems: filteredItems,
    };

    writeConsultations([newRecord, ...existing]);

    // IMPORTANT: Never expose aiDraftReplyFa or unverified AI content to customer!
    res.status(201).json({
      trackingCode: newRecord.trackingCode,
      status: newRecord.status,
      message:
        'درخواست شما با موفقیت ثبت شد. هوش مصنوعی پیش‌نویس مهندسی را برای بررسی و تایید مدیر فنی مجموعه ارسال کرد؛ پس از تایید نهایی، پاسخ و لیست قطعات با کد پیگیری قابل مشاهده است.',
    });
  } catch (err) {
    console.error('Consultation draft error:', err);
    const msg = err instanceof Error ? err.message : 'خطای ارتباط با سرویس هوش مصنوعی';
    res.status(502).json({
      error: `ثبت درخواست مشاوره با خطا مواجه شد. لطفاً وضعیت کلید API جمنای را بررسی کنید. (${msg})`,
    });
  }
});

app.get('/api/consultations/track/:code', (req, res) => {
  const code = cleanText(req.params.code, 40).toUpperCase();
  const list = readConsultations();
  const found = list.find((c) => c.trackingCode.toUpperCase() === code);
  if (!found) {
    res.status(404).json({ error: 'درخواستی با این کد پیگیری یافت نشد.' });
    return;
  }

  if (found.status !== 'approved') {
    res.json({
      trackingCode: found.trackingCode,
      status: 'pending_owner_review',
      companyName: found.companyName,
      factoryIndustry: found.factoryIndustry,
      factoryProductDesc: found.factoryProductDesc,
      createdAt: found.createdAt,
    });
    return;
  }

  res.json({
    trackingCode: found.trackingCode,
    status: 'approved',
    companyName: found.companyName,
    factoryIndustry: found.factoryIndustry,
    factoryProductDesc: found.factoryProductDesc,
    createdAt: found.createdAt,
    ownerReviewedAt: found.ownerReviewedAt,
    verifiedReplyFa: found.verifiedReplyFa,
    verifiedArchitectureFa: found.verifiedArchitectureFa,
    verifiedBomReport: found.verifiedBomReport,
  });
});

app.get('/api/admin/consultations', requireOwnerAuth, (_req, res) => {
  try {
    res.json({ consultations: readConsultations() });
  } catch {
    res.status(500).json({ error: 'خطا در بازیابی صف تایید مشاوره‌ها' });
  }
});

app.post('/api/admin/consultations/:id/approve', requireOwnerAuth, (req, res) => {
  try {
    const id = cleanText(req.params.id, 80);
    const verifiedReplyFa = cleanText(req.body?.verifiedReplyFa, 3000);
    const verifiedArchitectureFa = cleanText(req.body?.verifiedArchitectureFa, 1000);
    const items = Array.isArray(req.body?.items)
      ? (req.body.items as ConsultantRecommendationItem[])
      : [];

    const list = readConsultations();
    const idx = list.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'درخواست مشاوره یافت نشد.' });
      return;
    }

    const target = list[idx];
    const catalog = readCatalog();
    const verifiedBomReport = buildBomFromCatalogSkus(
      items,
      `پیشنهاد تاییدشده ${target.companyName}`,
      catalog,
      target.factoryIndustry
    );

    const updated: ConsultationRequestRecord = {
      ...target,
      status: 'approved',
      verifiedReplyFa: verifiedReplyFa || target.aiDraftReplyFa,
      verifiedArchitectureFa: verifiedArchitectureFa || target.aiDraftArchitectureFa,
      verifiedBomReport,
      ownerReviewedAt: new Date().toISOString(),
    };

    list[idx] = updated;
    writeConsultations(list);

    // Also add approved consultation to EPLAN projects queue
    const projects = readProjects();
    const projCode = `EP-1405-${101 + projects.length}`;
    const newProj: SavedProjectRecord = {
      id: `proj-cons-${Date.now()}`,
      projectCode: projCode,
      source: 'verified_consultation',
      createdAt: new Date().toISOString(),
      stage: 'BOM تایید شده',
      companyName: target.companyName,
      factoryIndustry: target.factoryIndustry,
      factoryProductDesc: target.factoryProductDesc,
      contactName: target.customerName,
      contactPhone: target.contactPhone,
      projectTitle: `مشاوره تاییدشده (${target.trackingCode}) — ${target.companyName}`,
      report: verifiedBomReport,
      aiEngineeringNotesFa: updated.verifiedReplyFa,
    };
    writeProjects([newProj, ...projects]);

    res.json({ consultation: updated, project: newProj });
  } catch (err) {
    console.error('Approve consultation error:', err);
    res.status(500).json({ error: 'خطا در تایید نهایی مشاوره' });
  }
});

// --- Projects & EPLAN Queue Routes ---
app.get('/api/projects', requireOwnerAuth, (_req, res) => {
  try {
    res.json({ projects: readProjects() });
  } catch {
    res.status(500).json({ error: 'خطا در بازیابی لیست پروژه‌ها' });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const body = req.body as Partial<SavedProjectRecord>;
    const companyName = cleanText(body.companyName, 120);
    const projectTitle = cleanText(body.projectTitle, 160);
    const contactPhone = cleanText(body.contactPhone, 40);
    const contactName = cleanText(body.contactName, 100) || 'کارفرما';

    if (!companyName || !projectTitle || !body.report || !Array.isArray(body.report.items)) {
      res.status(400).json({ error: 'اطلاعات پروژه، نام شرکت یا لیست قطعات (BOM) ناقص است.' });
      return;
    }

    const projects = readProjects();
    const nextNumber = 101 + projects.length;
    const newRecord: SavedProjectRecord = {
      id: `proj-${Date.now()}`,
      projectCode: `EP-1405-${nextNumber}`,
      source:
        body.source === 'technician_survey' ||
        body.source === 'verified_consultation' ||
        body.source === 'parts_inquiry'
          ? body.source
          : 'customer_configurator',
      createdAt: new Date().toISOString(),
      stage: 'ثبت اولیه',
      companyName,
      factoryIndustry: body.factoryIndustry,
      factoryProductDesc: cleanText(body.factoryProductDesc, 160) || undefined,
      contactName,
      contactPhone,
      projectTitle,
      report: body.report,
      surveyData: body.surveyData,
      configData: body.configData,
      aiEngineeringNotesFa: cleanText(body.aiEngineeringNotesFa, 1200) || undefined,
    };

    writeProjects([newRecord, ...projects]);
    res.status(201).json({ project: newRecord });
  } catch (err) {
    console.error('Failed to save project:', err);
    res.status(500).json({ error: 'خطا در ثبت پروژه در سامانه' });
  }
});

app.patch('/api/projects/:id/status', requireOwnerAuth, (req, res) => {
  try {
    const id = cleanText(req.params.id, 80);
    const stage = req.body?.stage as ProjectWorkflowStage;
    if (!ALLOWED_STAGES.includes(stage)) {
      res.status(400).json({ error: 'وضعیت انتخاب‌شده معتبر نیست.' });
      return;
    }
    const projects = readProjects();
    const idx = projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'پروژه مورد نظر یافت نشد.' });
      return;
    }
    projects[idx] = { ...projects[idx], stage };
    writeProjects(projects);
    res.json({ project: projects[idx] });
  } catch {
    res.status(500).json({ error: 'خطا در بروزرسانی وضعیت پروژه' });
  }
});

// --- Field Technician Survey Analysis ---
app.post('/api/technician/analyze', async (req, res) => {
  try {
    const survey = req.body?.survey as TechnicianSurveyInput;
    const includeAiReview = Boolean(req.body?.includeAiReview);

    if (!survey || !cleanText(survey.companyName, 120) || !cleanText(survey.technicianName, 100)) {
      res.status(400).json({ error: 'نام شرکت و نام کارشناس بازدیدکننده الزامی است.' });
      return;
    }

    const catalog = readCatalog();
    const report = processTechnicianSurvey(survey, catalog);
    let aiEngineeringNotesFa: string | undefined;
    let aiWarning: string | undefined;

    if (includeAiReview) {
      try {
        const ai = getAiClient();
        const industryLabel =
          FACTORY_INDUSTRY_META[survey.factoryIndustry ?? 'general_custom']?.labelFa ?? 'عمومی';
        const prompt = `اطلاعات برداشت میدانی تکنسین برای پروژه تابلو برق کارخانه «${survey.companyName}» (صنعت: ${industryLabel}، محصول: ${survey.factoryProductDesc || 'نامشخص'}):
- ولتاژ ورودی: ${survey.mainsVoltage === '3phase_380v' ? 'سه‌فاز 380V' : 'تک‌فاز 220V'}
- فیوز اصلی فعلی کارخانه: ${survey.existingMainFuseA} آمپر | وضعیت ارت: ${survey.earthingAvailable}
- دمای محیط: ${survey.ambientTempC} درجه سانتی‌گراد | محیط: ${survey.environmentType}
- موتورها: ${survey.motors.map((m) => `${m.quantity} عدد ${m.label} (${m.powerKw}kW - ${m.startMethod})`).join('، ')}
- تعداد سنسور DI: ${survey.sensorCountDI} | خروجی DO: ${survey.valveOrRelayCountDO} | آنالوگ AI: ${survey.analogTransmitterCount}
- یادداشت میدانی تکنسین: ${cleanText(survey.fieldNotes, 800)}

نتیجه محاسبات سیستم:
- توان کل: ${report.calculations.totalPowerKw} kW | جریان: ${report.calculations.estimatedCurrentA} A | کلید اصلی: ${report.calculations.recommendedMainBreakerA} A

یک جمع‌بندی مهندسی دقیق و کوتاه (حداکثر ۴ خط به فارسی رسمی، بدون ذکر قیمت) برای طراح EPLAN بنویسید.`;

        const aiResp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
        });
        aiEngineeringNotesFa = (aiResp.text ?? '').trim();
      } catch (aiErr) {
        const msg = aiErr instanceof Error ? aiErr.message : 'خطای سرویس هوش مصنوعی';
        aiWarning = `محاسبات دقیق مهندسی و BOM انجام شد، اما تحلیل تکمیلی هوش مصنوعی در دسترس نبود: ${msg}`;
      }
    }

    res.json({ report, aiEngineeringNotesFa, aiWarning });
  } catch (err) {
    console.error('Technician analyze error:', err);
    res.status(500).json({ error: 'خطا در پردازش داده‌های بازدید فنی' });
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
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
