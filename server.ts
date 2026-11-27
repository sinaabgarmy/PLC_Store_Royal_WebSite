import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { CATALOG_PARTS } from './src/data/catalog.ts';
import {
  generateBomFromConfigurator,
  processTechnicianSurvey,
} from './src/lib/bomEngine.ts';
import type {
  ConsultantResponse,
  PanelConfiguratorInput,
  ProjectWorkflowStage,
  SavedProjectRecord,
  TechnicianSurveyInput,
} from './src/types/automation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const PROJECTS_FILE = path.resolve(DATA_DIR, 'projects.json');

const ALLOWED_STAGES: ProjectWorkflowStage[] = [
  'ثبت اولیه',
  'در دست طراحی EPLAN',
  'BOM تایید شده',
  'در حال مونتاژ و تست',
  'آماده تحویل',
];

function ensureDataFile(): void {
  if (!PROJECTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path configuration');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROJECTS_FILE)) {
    const sampleConfig: PanelConfiguratorInput = {
      projectTitle: 'تابلوی کنترل خط بسته‌بندی و نوار نقاله',
      companyName: 'صنایع غذایی سپهر',
      contactPhone: '09123456789',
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
      environment: 'factory_dust',
      includeEmergencySafety: true,
      notes: 'نیاز به تنظیم سرعت نوار نقاله از روی نمایشگر و ثبت تعداد بسته‌ها',
    };

    const sampleSurvey: TechnicianSurveyInput = {
      technicianName: 'مهندس رضایی',
      visitDate: '1405/09/03',
      companyName: 'فولاد و نورد البرز',
      factoryContactName: 'آقای کریمی (مدیر فنی)',
      factoryPhone: '09128765432',
      cityAndAddress: 'شهرک صنعتی شمس‌آباد، بلوار نارنجستان',
      mainsVoltage: '3phase_380v',
      existingMainFuseA: 100,
      earthingAvailable: 'yes_tn_s',
      ambientTempC: 41,
      environmentType: 'factory_dust',
      maxCabinetWidthCm: 100,
      maxCabinetHeightCm: 180,
      cableEntryDirection: 'bottom',
      motors: [
        { label: 'پمپ هیدرولیک اصلی', powerKw: 15, startMethod: 'vfd', quantity: 1 },
        { label: 'فن خنک‌کن روغن', powerKw: 3.7, startMethod: 'dol', quantity: 2 },
      ],
      sensorCountDI: 18,
      valveOrRelayCountDO: 10,
      analogTransmitterCount: 3,
      hmiSize: '10inch',
      brandPreference: 'Delta',
      fieldNotes: 'محیط دارای گردوغبار فلزی است؛ نیاز به فیلتر قابل شستشو و ترموستات تابلو.',
    };

    const initialSeed: SavedProjectRecord[] = [
      {
        id: 'proj-seed-101',
        projectCode: 'EP-1405-101',
        source: 'customer_configurator',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        stage: 'در دست طراحی EPLAN',
        companyName: sampleConfig.companyName,
        contactName: 'مدیریت تولید',
        contactPhone: sampleConfig.contactPhone,
        projectTitle: sampleConfig.projectTitle,
        report: generateBomFromConfigurator(sampleConfig),
        configData: sampleConfig,
      },
      {
        id: 'proj-seed-102',
        projectCode: 'EP-1405-102',
        source: 'technician_survey',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        stage: 'BOM تایید شده',
        companyName: sampleSurvey.companyName,
        contactName: sampleSurvey.factoryContactName,
        contactPhone: sampleSurvey.factoryPhone,
        projectTitle: `بازدید فنی کارخانه ${sampleSurvey.companyName}`,
        report: processTechnicianSurvey(sampleSurvey),
        surveyData: sampleSurvey,
        aiEngineeringNotesFa:
          'بر اساس دمای ۴۱ درجه سوله و وجود گردوغبار فلزی، در نقشه EPLAN جانمایی دو فن دمنده با فیلتر متراکم و فاصله حرارتی استاندارد اطراف اینورتر ۱۵ کیلووات لحاظ شود.',
      },
    ];

    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(initialSeed, null, 2), 'utf-8');
  }
}

function readProjects(): SavedProjectRecord[] {
  ensureDataFile();
  const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as SavedProjectRecord[]) : [];
}

function writeProjects(projects: SavedProjectRecord[]): void {
  ensureDataFile();
  fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf-8');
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

app.get('/api/catalog', (_req, res) => {
  res.json({ parts: CATALOG_PARTS });
});

app.get('/api/projects', (_req, res) => {
  try {
    const projects = readProjects();
    res.json({ projects });
  } catch (err) {
    console.error('Failed to read projects:', err);
    res.status(500).json({ error: 'خطا در بازیابی لیست پروژه‌ها' });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const body = req.body as Partial<SavedProjectRecord>;
    const companyName = cleanText(body.companyName, 120);
    const projectTitle = cleanText(body.projectTitle, 160);
    const contactPhone = cleanText(body.contactPhone, 40);
    const contactName = cleanText(body.contactName, 100) || 'مدیر پروژه';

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
        body.source === 'technician_survey' || body.source === 'ai_consultant'
          ? body.source
          : 'customer_configurator',
      createdAt: new Date().toISOString(),
      stage: 'ثبت اولیه',
      companyName,
      contactName,
      contactPhone,
      projectTitle,
      report: body.report,
      surveyData: body.surveyData,
      configData: body.configData,
      aiEngineeringNotesFa: cleanText(body.aiEngineeringNotesFa, 1200) || undefined,
    };

    const updated = [newRecord, ...projects];
    writeProjects(updated);
    res.status(201).json({ project: newRecord });
  } catch (err) {
    console.error('Failed to save project:', err);
    res.status(500).json({ error: 'خطا در ثبت پروژه در سامانه' });
  }
});

app.patch('/api/projects/:id/status', (req, res) => {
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
  } catch (err) {
    console.error('Failed to update project stage:', err);
    res.status(500).json({ error: 'خطا در بروزرسانی وضعیت پروژه' });
  }
});

app.post('/api/consultant', async (req, res) => {
  const userMessage = cleanText(req.body?.message, 1500);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

  if (!userMessage) {
    res.status(400).json({ error: 'لطفاً توضیح نیاز یا دستگاه خود را وارد کنید.' });
    return;
  }

  try {
    const ai = getAiClient();
    const catalogReference = CATALOG_PARTS.map(
      (p) =>
        `SKU: ${p.sku} | نام: ${p.nameFa} | دسته: ${p.categoryFa} | برند: ${p.brand} | قیمت: ${p.priceToman} تومان | مشخصات: ${p.specs.join(', ')}`
    ).join('\n');

    const historyText = history
      .map((h: { role?: string; text?: string }) =>
        `${h.role === 'user' ? 'مشتری' : 'مشاور'}: ${cleanText(h.text, 500)}`
      )
      .join('\n');

    const systemInstruction = `شما مهندس ارشد مشاور اتوماسیون صنعتی و طراحی تابلو برق در شرکت «تابلو صنعت» هستید.
مخاطبان شما مدیران کارخانه‌ها و صاحبان کسب‌وکار هستند که ممکن است اصطلاحات تخصصی مهندسی برق را ندانند؛ بنابراین با لحنی محترمانه، ساده، شفاف و کاملاً کاربردی به زبان فارسی پاسخ دهید.

وظیفه شما:
1. نیاز کارخانه یا دستگاه مشتری را تحلیل کنید و به زبان ساده توضیح دهید چه نوع تابلو و تجهیزاتی برای او مناسب است (و چرا).
2. فقط و فقط از لیست SKU های موجود در کاتالوگ زیر برای پیشنهاد قطعات (recommendedItems) استفاده کنید تا سیستم بتواند پیش‌فاکتور و BOM دقیق و واقعی بسازد.
3. اگر اطلاعاتی مانند توان موتورها (کیلووات یا اسب بخار)، تک‌فاز یا سه‌فاز بودن برق کارگاه، یا تعداد سنسورها نامشخص است، ۱ تا ۳ سوال کوتاه و غیرتخصصی بپرسید.

کاتالوگ قطعات مجاز انبار:
${catalogReference}`;

    const prompt = historyText
      ? `گفتگوی قبلی:\n${historyText}\n\nپیام جدید مشتری:\n${userMessage}`
      : `درخواست مشتری:\n${userMessage}`;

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
              description: 'پاسخ کامل و ساده مهندسی به فارسی برای مدیر کارخانه',
            },
            recommendedArchitectureFa: {
              type: Type.STRING,
              description: 'خلاصه معماری پیشنهادی تابلو در ۲ تا ۳ جمله',
            },
            clarifyingQuestionsFa: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'حداکثر ۳ سوال کوتاه در صورت نیاز به تکمیل اطلاعات',
            },
            suggestedApplicationType: {
              type: Type.STRING,
              description: 'یکی از مقادیر: plc_automation, motor_vfd, power_distribution, pump_booster',
            },
            recommendedItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sku: { type: Type.STRING, description: 'کد دقیق SKU از کاتالوگ' },
                  quantity: { type: Type.INTEGER, description: 'تعداد پیشنهادی' },
                  reasonFa: { type: Type.STRING, description: 'دلیل انتخاب این قطعه به زبان ساده' },
                },
              },
            },
          },
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as ConsultantResponse;

    const validSkus = new Set(CATALOG_PARTS.map((p) => p.sku));
    const filteredItems = (parsed.recommendedItems ?? []).filter(
      (item) => validSkus.has(item.sku) && Number(item.quantity) > 0
    );

    res.json({
      consultation: {
        replyFa: parsed.replyFa || 'پیشنهاد فنی شما آماده شد.',
        recommendedArchitectureFa: parsed.recommendedArchitectureFa || '',
        clarifyingQuestionsFa: Array.isArray(parsed.clarifyingQuestionsFa)
          ? parsed.clarifyingQuestionsFa.slice(0, 3)
          : [],
        recommendedItems: filteredItems,
        suggestedApplicationType: parsed.suggestedApplicationType,
      },
    });
  } catch (err) {
    console.error('Gemini consultant error:', err);
    const message = err instanceof Error ? err.message : 'خطای ارتباط با سرویس مشاور هوشمند';
    res.status(502).json({
      error: `دریافت مشاوره هوشمند با خطا مواجه شد. لطفاً وضعیت کلید API را در Settings > Secrets بررسی کنید. (${message})`,
    });
  }
});

app.post('/api/technician/analyze', async (req, res) => {
  try {
    const survey = req.body?.survey as TechnicianSurveyInput;
    const includeAiReview = Boolean(req.body?.includeAiReview);

    if (!survey || !cleanText(survey.companyName, 120) || !cleanText(survey.technicianName, 100)) {
      res.status(400).json({ error: 'نام شرکت و نام کارشناس بازدیدکننده الزامی است.' });
      return;
    }

    const report = processTechnicianSurvey(survey);
    let aiEngineeringNotesFa: string | undefined;
    let aiWarning: string | undefined;

    if (includeAiReview) {
      try {
        const ai = getAiClient();
        const prompt = `اطلاعات برداشت میدانی تکنسین برای پروژه تابلو برق کارخانه «${survey.companyName}»:
- ولتاژ ورودی: ${survey.mainsVoltage === '3phase_380v' ? 'سه‌فاز 380V' : 'تک‌فاز 220V'}
- فیوز اصلی فعلی کارخانه: ${survey.existingMainFuseA} آمپر
- وضعیت ارت: ${survey.earthingAvailable}
- دمای محیط: ${survey.ambientTempC} درجه سانتی‌گراد | محیط: ${survey.environmentType}
- فضای نصب: حداکثر عرض ${survey.maxCabinetWidthCm}cm و ارتفاع ${survey.maxCabinetHeightCm}cm | ورودی کابل: ${survey.cableEntryDirection}
- موتورها: ${survey.motors.map((m) => `${m.quantity} عدد ${m.label} (${m.powerKw}kW - ${m.startMethod})`).join('، ')}
- تعداد سنسور DI: ${survey.sensorCountDI} | خروجی DO: ${survey.valveOrRelayCountDO} | آنالوگ AI: ${survey.analogTransmitterCount}
- یادداشت میدانی تکنسین: ${cleanText(survey.fieldNotes, 800)}

نتیجه محاسبات سیستم:
- توان کل: ${report.calculations.totalPowerKw} kW | جریان: ${report.calculations.estimatedCurrentA} A | کلید اصلی: ${report.calculations.recommendedMainBreakerA} A
- سایز کابل اصلی: ${report.calculations.mainCableCrossSectionMm2} mm² | ابعاد پیشنهادی تابلو: ${report.calculations.recommendedEnclosureSizeCm} cm

یک جمع‌بندی مهندسی دقیق و کوتاه (حداکثر ۴ خط به فارسی رسمی) برای طراح EPLAN و مدیر کارخانه بنویسید و اگر نکته ایمنی یا اجرای خاصی از یادداشت میدانی استخراج می‌شود، ذکر کنید.`;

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
