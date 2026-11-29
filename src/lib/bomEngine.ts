import { FACTORY_INDUSTRY_META, INITIAL_CATALOG_PARTS } from '../data/catalog.ts';
import type {
  BomLineItem,
  CatalogPart,
  EngineeringCalculations,
  FactoryIndustryType,
  GeneratedBomReport,
  PanelConfiguratorInput,
  TechnicianSurveyInput,
} from '../types/automation.ts';

function findPart(sku: string, catalog: CatalogPart[] = INITIAL_CATALOG_PARTS): CatalogPart {
  const found = catalog.find((p) => p.sku === sku) ?? INITIAL_CATALOG_PARTS.find((p) => p.sku === sku);
  return found ?? INITIAL_CATALOG_PARTS[0];
}

function addBomLine(
  items: BomLineItem[],
  part: CatalogPart,
  quantity: number,
  engineeringReasonFa: string
) {
  if (quantity <= 0) return;
  const existing = items.find((i) => i.sku === part.sku);
  if (existing) {
    existing.quantity += quantity;
    return;
  }
  items.push({
    id: `${part.id}-${items.length + 1}`,
    sku: part.sku,
    nameFa: part.nameFa,
    brand: part.brand,
    categoryFa: part.categoryFa,
    quantity,
    unit: part.unit,
    engineeringReasonFa,
  });
}

function selectStandardBreaker(amps: number): number {
  const standards = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
  return standards.find((s) => s >= amps) ?? 250;
}

function selectMainCableMm2(amps: number): string {
  if (amps <= 20) return '4×4';
  if (amps <= 32) return '4×6';
  if (amps <= 45) return '4×10';
  if (amps <= 63) return '4×16';
  if (amps <= 90) return '4×25';
  if (amps <= 125) return '4×35';
  return '4×50';
}

function applyIndustryTailoring(
  industry: FactoryIndustryType,
  productDesc: string,
  items: BomLineItem[],
  warningsFa: string[],
  industryRequirementsFa: string[],
  catalog: CatalogPart[]
) {
  const meta = FACTORY_INDUSTRY_META[industry] ?? FACTORY_INDUSTRY_META.general_custom;
  industryRequirementsFa.push(`استاندارد صنعت انتخاب‌شده (${meta.labelFa}): ${meta.keyToolsSummaryFa}`);
  if (productDesc.trim()) {
    industryRequirementsFa.push(`محصول / خط تولید کارخانه: ${productDesc.trim()}`);
  }

  if (industry === 'chemical_petro') {
    addBomLine(
      items,
      findPart('PF-KFD2-SR2-EX2W', catalog),
      2,
      'ایزولاسیون ضدانفجار ATEX برای سنسورهای ناحیه دارای بخارات یا مواد شیمیایی'
    );
    addBomLine(
      items,
      findPart('EH-PMC11-AA1U1', catalog),
      1,
      'اندازه‌گیری فشار مخازن و خطوط انتقال با بدنه استیل مقاوم در برابر خوردگی'
    );
    warningsFa.push(
      'الزامات صنایع شیمیایی: در نقشه EPLAN تفکیک کانال سیم‌کشی مدار ذاتاً بی‌خطر (Ex i) از سیم‌های قدرت ۲۲۰/۳۸۰ ولت و استفاده از گلند ضدانفجار لحاظ می‌شود.'
    );
  } else if (industry === 'food_pharma') {
    addBomLine(
      items,
      findPart('AUT-TK4S-24CN', catalog),
      1,
      'کنترل دقیق دمای فرآیند پخت، پاستوریزاسیون یا بسته‌بندی مواد غذایی'
    );
    warningsFa.push(
      'الزامات صنایع غذایی و دارویی: محفظه استیل ضدزنگ IP66 و نوار آب‌بند بهداشتی برای امکان شستشوی مداوم خط پیشنهاد شده است.'
    );
  } else if (industry === 'heavy_steel_cement') {
    addBomLine(
      items,
      findPart('RIT-SK-3238-100', catalog),
      2,
      'تهویه مضاعف با فیلتر گردوغبار متراکم مخصوص کارگاه‌های فولاد، سنگ و سیمان'
    );
    warningsFa.push(
      'الزامات صنایع سنگین: به دلیل گردوغبار و حرارت محیط، تابلو باید دارای فشار مثبت تهویه با فیلتر قابل شستشو باشد.'
    );
  } else if (industry === 'water_pump_hvac') {
    addBomLine(
      items,
      findPart('EH-PMC11-AA1U1', catalog),
      1,
      'سنسور فشار خط لوله جهت کنترل فشار ثابت (PID) و حفاظت بی‌آبی پمپ‌ها'
    );
  } else if (industry === 'packaging_line') {
    industryRequirementsFa.push(
      'پشتیبانی از شمارنده پرسرعت انکودر، چشم نوری و ذخیره دستور پخت (Recipe) روی HMI'
    );
  }
}

export function generateBomFromConfigurator(
  input: PanelConfiguratorInput,
  catalog: CatalogPart[] = INITIAL_CATALOG_PARTS
): GeneratedBomReport {
  const items: BomLineItem[] = [];
  const warningsFa: string[] = [];
  const industryRequirementsFa: string[] = [];

  const motorCount = Math.max(0, Math.min(24, Math.round(input.motorCount)));
  const avgKw = Math.max(0, Math.min(55, Number(input.avgMotorKw) || 0));
  const totalPowerKw = Number(
    (motorCount * avgKw + (input.applicationType === 'plc_automation' ? 1.5 : 0.8)).toFixed(1)
  );

  const rawCurrentA =
    input.voltageSystem === '3phase_380v'
      ? (totalPowerKw * 1000) / (Math.sqrt(3) * 380 * 0.85)
      : (totalPowerKw * 1000) / (220 * 0.85);

  const estimatedCurrentA = Math.max(6, Math.ceil(rawCurrentA));
  const recommendedMainBreakerA = selectStandardBreaker(Math.ceil(estimatedCurrentA * 1.25));

  if (input.voltageSystem === '1phase_220v' && totalPowerKw > 7.5) {
    warningsFa.push(
      'مجموع توان مصرفی از ۷.۵ کیلووات بیشتر است؛ برای پایداری شبکه و افت ولتاژ کمتر، استفاده از برق سه‌فاز ۳۸۰ ولت توصیه می‌شود.'
    );
  }

  // 1. Main protection
  if (recommendedMainBreakerA >= 40) {
    addBomLine(
      items,
      findPart('SCH-EZC100N3100', catalog),
      1,
      `کلید اتوماتیک ورودی با ظرفیت طراحی ${recommendedMainBreakerA} آمپر جهت حفاظت کل تابلو`
    );
  } else {
    addBomLine(
      items,
      findPart('SIE-5SL6316-7', catalog),
      1,
      `کلید مینیاتوری حفاظت ورودی متناسب با جریان محاسباتی ${estimatedCurrentA} آمپر`
    );
  }

  // 2. Motors: VFDs / Soft Starters / Contactors
  if (motorCount > 0) {
    if (input.useVfdForMotors) {
      let vfdSku = 'DLT-VFD037EL43A';
      if (avgKw > 11) vfdSku = 'SCH-ATV320D15N4C';
      else if (avgKw > 4) vfdSku = 'LS-LSLV0075G100-4EOFN';
      addBomLine(
        items,
        findPart(vfdSku, catalog),
        motorCount,
        `کنترل دور نرم و حفاظت جریان برای ${motorCount} عدد موتور (${avgKw} کیلووات)`
      );
      addBomLine(
        items,
        findPart('SIE-5SL6316-7', catalog),
        motorCount,
        'کلید حفاظتی اختصاصی بالادست هر اینورتر'
      );
    } else if (input.factoryIndustry === 'heavy_steel_cement' && avgKw >= 15) {
      addBomLine(
        items,
        findPart('SCH-ATS22D47Q', catalog),
        motorCount,
        `راه‌اندازی نرم (Soft Starter) برای موتورهای سنگین‌کار (${avgKw} کیلووات)`
      );
    } else {
      addBomLine(
        items,
        findPart('SCH-LC1D32M7', catalog),
        motorCount,
        `راه‌اندازی مستقیم / کنتاکتوری برای ${motorCount} عدد موتور`
      );
      addBomLine(
        items,
        findPart('SIE-5SL6316-7', catalog),
        motorCount,
        'فیوز مینیاتوری حفاظتی خط هر موتور'
      );
    }
  }

  // 3. PLC & I/O Modules
  const needsPlc =
    input.applicationType !== 'power_distribution' ||
    input.digitalInputs > 0 ||
    input.digitalOutputs > 0 ||
    input.analogInputs > 0;

  let plcUsed = false;
  if (needsPlc) {
    plcUsed = true;
    const reqDI = Math.ceil(input.digitalInputs * 1.2);
    const reqDO = Math.ceil(input.digitalOutputs * 1.2);
    const reqAI = input.analogInputs;

    const useSiemens =
      input.brandPreference === 'Siemens' || input.factoryIndustry === 'chemical_petro';
    const mainPlc = findPart(useSiemens ? 'SIE-6ES7214-1AG40' : 'DLT-DVP28SV11T2', catalog);
    addBomLine(
      items,
      mainPlc,
      1,
      'کنترلر مرکزی برنامه دستگاه (با ۲۰٪ ظرفیت رزرو مهندسی)'
    );

    const extraDI = Math.max(0, reqDI - (mainPlc.diCount ?? 14));
    const extraDO = Math.max(0, reqDO - (mainPlc.doCount ?? 10));
    const extraIoModules = Math.max(
      Math.ceil(extraDI / (useSiemens ? 16 : 8)),
      Math.ceil(extraDO / (useSiemens ? 16 : 8))
    );

    if (extraIoModules > 0) {
      addBomLine(
        items,
        findPart(useSiemens ? 'SIE-6ES7223-1BL32' : 'DLT-DVP16SP11T', catalog),
        extraIoModules,
        `توسعه ورودی/خروجی برای پوشش ${input.digitalInputs} ورودی و ${input.digitalOutputs} خروجی + رزرو`
      );
    }

    const extraAI = Math.max(0, reqAI - (mainPlc.aiCount ?? 0));
    if (extraAI > 0) {
      addBomLine(
        items,
        findPart(useSiemens ? 'SIE-6ES7231-4HD32' : 'DLT-DVP04AD-S', catalog),
        Math.ceil(extraAI / 4),
        `قرائت دقیق ${reqAI} سنسور آنالوگ دما، فشار یا سطح`
      );
    }
  }

  // 4. HMI Touchscreen
  if (input.hmiSize === '7inch') {
    addBomLine(
      items,
      findPart('DLT-DOP-107BV', catalog),
      1,
      'نمایشگر ۷ اینچ اپراتور برای تنظیم پارامترها و نمایش آلارم‌ها'
    );
  } else if (input.hmiSize === '10inch') {
    addBomLine(
      items,
      findPart('SIE-6AV2123-2JB03', catalog),
      1,
      'پنل لمسی ۱۰ اینچ عریض برای پایش کامل خط تولید'
    );
  }

  // 5. Power Supply & Safety
  const psuCount = input.digitalInputs + input.digitalOutputs > 32 ? 2 : 1;
  addBomLine(
    items,
    findPart('MW-NDR-240-24', catalog),
    psuCount,
    'تغذیه ۲۴ ولت DC رگوله شده برای PLC، سنسورها و شیرهای برقی'
  );

  if (input.includeEmergencySafety || input.factoryIndustry === 'chemical_petro') {
    addBomLine(
      items,
      findPart('SCH-XPSABV11330P', catalog),
      1,
      'مدار ایمنی Emergency Stop مطابق استاندارد ایمنی صنعتی'
    );
  }

  // 6. Industry-Specific Tools & Accessories
  applyIndustryTailoring(
    input.factoryIndustry,
    input.factoryProductDesc,
    items,
    warningsFa,
    industryRequirementsFa,
    catalog
  );

  // 7. Enclosure & Wiring Kit
  const needsStainless =
    input.factoryIndustry === 'food_pharma' || input.environment === 'washdown_hygienic';
  const needsLargeEnclosure =
    motorCount >= 4 || (input.useVfdForMotors && motorCount >= 2) || items.length >= 8;

  const enclosureSku = needsStainless
    ? 'RIT-HD-1310-600'
    : needsLargeEnclosure
      ? 'RIT-VX-8805-000'
      : 'RIT-AE-1076-500';

  addBomLine(
    items,
    findPart(enclosureSku, catalog),
    1,
    needsStainless
      ? 'بدنه استیل ضدزنگ بهداشتی IP66 مخصوص محیط‌های قابل شستشو یا خورنده'
      : needsLargeEnclosure
        ? 'تابلو ایستاده جادار با فضای گردش هوا برای درایوها و تجهیزات قدرت'
        : 'بدنه دیواری استاندارد با سینی مونتاژ و حفاظت ضد غبار'
  );

  if (input.useVfdForMotors || input.environment !== 'indoor_clean') {
    addBomLine(
      items,
      findPart('RIT-SK-3238-100', catalog),
      1,
      'فن و فیلتر تابلویی + ترموستات برای دفع حرارت درایوها و جلوگیری از ورود غبار'
    );
  }

  addBomLine(
    items,
    findPart('WDM-WDU-KIT-40', catalog),
    needsLargeEnclosure ? 2 : 1,
    'ترمینال‌های ریلی، داکت شیاردار، وایرشو و لیبل‌گذاری مطابق استاندارد EPLAN'
  );

  if (input.environment === 'outdoor_humid') {
    warningsFa.push(
      'با توجه به محیط مرطوب یا فضای باز، در طراحی نهایی EPLAN نصب سایه‌بان باران‌گیر و هیتر ضد میعان (Anti-Condensation) لحاظ می‌شود.'
    );
  }

  const eplanPagesEstimate =
    8 + motorCount * 2 + (plcUsed ? 6 : 0) + (input.hmiSize !== 'none' ? 2 : 0);

  const industryMeta =
    FACTORY_INDUSTRY_META[input.factoryIndustry] ?? FACTORY_INDUSTRY_META.general_custom;

  const calculations: EngineeringCalculations = {
    totalPowerKw,
    estimatedCurrentA,
    recommendedMainBreakerA,
    recommendedPowerSupplyA: psuCount * 10,
    recommendedEnclosureSizeCm: needsLargeEnclosure ? '120 × 80 × 40' : '80 × 60 × 25',
    ipRating: needsStainless ? 'IP66' : industryMeta.recommendedIp,
    mainCableCrossSectionMm2: selectMainCableMm2(recommendedMainBreakerA),
    controlWireMm2: '1.0 افشان شماره‌گذاری‌شده',
    thermalNoteFa: input.useVfdForMotors
      ? 'تهویه اجباری با فن فیلتردار و فاصله عمودی ۱۵ سانتی‌متر بین درایوها الزامی است.'
      : 'تهویه استاندارد طبیعی و فیلتر گردوغبار کفایت می‌کند.',
    eplanPagesEstimate,
  };

  const eplanBriefListFa = [
    `صنعت کارخانه: ${industryMeta.labelFa}${input.factoryProductDesc ? ` (${input.factoryProductDesc})` : ''}`,
    `برآورد نقشه‌های شماتیک EPLAN P8: حدود ${eplanPagesEstimate} صفحه (قدرت، فرمان، I/O و جانمایی)`,
    `طراحی مدار ورودی با کلید اصلی ${recommendedMainBreakerA} آمپر و کابل ${calculations.mainCableCrossSectionMm2} میلی‌متر مربع`,
    plcUsed
      ? `ترسیم دیاگرام آدرس‌دهی ورودی/خروجی PLC (${input.digitalInputs} DI / ${input.digitalOutputs} DO / ${input.analogInputs} AI + ۲۰٪ رزرو)`
      : 'طراحی مدار رله‌ای و قدرت بدون PLC',
    `چیدمان سینی تابلو در ابعاد ${calculations.recommendedEnclosureSizeCm} سانتی‌متر با درجه حفاظت ${calculations.ipRating}`,
  ];

  const engineeringSummaryFa = `بر اساس مشخصات خط تولید «${input.projectTitle || 'تابلوی سفارشی'}» در حوزه ${industryMeta.labelFa}، توان کل حدود ${totalPowerKw} کیلووات و جریان نامی ${estimatedCurrentA} آمپر برآورد شد. لیست قطعات تخصصی (BOM) بدون قیمت و آماده بررسی مهندسی و طراحی EPLAN صادر گردید.`;

  return {
    calculations,
    items,
    engineeringSummaryFa,
    industryRequirementsFa,
    eplanBriefListFa,
    warningsFa,
  };
}

export function processTechnicianSurvey(
  survey: TechnicianSurveyInput,
  catalog: CatalogPart[] = INITIAL_CATALOG_PARTS
): GeneratedBomReport {
  const items: BomLineItem[] = [];
  const warningsFa: string[] = [];
  const industryRequirementsFa: string[] = [];

  let totalMotorKw = 0;
  let totalMotorCount = 0;
  let vfdMotorsCount = 0;
  let contactorMotorsCount = 0;

  for (const m of survey.motors) {
    const qty = Math.max(0, Math.round(m.quantity || 0));
    const kw = Math.max(0, Number(m.powerKw) || 0);
    totalMotorCount += qty;
    totalMotorKw += qty * kw;

    if (qty > 0) {
      if (m.startMethod === 'vfd') {
        vfdMotorsCount += qty;
        let vfdSku = 'DLT-VFD037EL43A';
        if (kw > 11) vfdSku = 'SCH-ATV320D15N4C';
        else if (kw > 4) vfdSku = 'LS-LSLV0075G100-4EOFN';
        addBomLine(
          items,
          findPart(vfdSku, catalog),
          qty,
          `اینورتر پیشنهادی برای «${m.label || 'موتور خط'}» (${kw} کیلووات)`
        );
      } else if (m.startMethod === 'soft_starter') {
        addBomLine(
          items,
          findPart('SCH-ATS22D47Q', catalog),
          qty,
          `سافت استارتر پیشنهادی برای «${m.label || 'موتور خط'}» (${kw} کیلووات)`
        );
      } else {
        contactorMotorsCount += qty;
        const contactorsPerMotor = m.startMethod === 'star_delta' ? 3 : 1;
        addBomLine(
          items,
          findPart('SCH-LC1D32M7', catalog),
          qty * contactorsPerMotor,
          `کنتاکتور راه‌انداز ${m.startMethod === 'star_delta' ? 'ستاره-مثلث' : 'مستقیم'} برای «${m.label || 'موتور'}»`
        );
      }
      addBomLine(
        items,
        findPart('SIE-5SL6316-7', catalog),
        qty,
        `کلید حفاظت مینیاتوری اختصاصی برای «${m.label || 'موتور'}»`
      );
    }
  }

  const totalPowerKw = Number((totalMotorKw + 1.2).toFixed(1));
  const rawCurrentA =
    survey.mainsVoltage === '3phase_380v'
      ? (totalPowerKw * 1000) / (Math.sqrt(3) * 380 * 0.85)
      : (totalPowerKw * 1000) / (220 * 0.85);
  const estimatedCurrentA = Math.max(10, Math.ceil(rawCurrentA));
  const recommendedMainBreakerA = selectStandardBreaker(Math.ceil(estimatedCurrentA * 1.25));

  if (survey.existingMainFuseA > 0 && survey.existingMainFuseA < estimatedCurrentA) {
    warningsFa.push(
      `هشدار فنی کارگاه: فیوز یا کلید موجود کارخانه (${survey.existingMainFuseA} آمپر) کمتر از جریان محاسباتی بار جدید (${estimatedCurrentA} آمپر) است. افزایش آمپراژ انشعاب یا تفکیک تغذیه قبل از نصب ضروری است.`
    );
  }
  if (survey.earthingAvailable === 'no_needs_earth') {
    warningsFa.push(
      'عدم وجود چاه ارت استاندارد در محل گزارش شده است؛ پیش از راه‌اندازی اینورترها و PLC باید ارتینگ کارگاه احداث شود.'
    );
  }
  if (survey.ambientTempC >= 40) {
    warningsFa.push(
      `دمای محیط کارگاه (${survey.ambientTempC} درجه سانتی‌گراد) بالاست؛ ضریب کاهش توان درایوها و نصب فن دمنده پرقدرت در نقشه EPLAN اعمال شد.`
    );
  }
  if (survey.maxCabinetWidthCm > 0 && survey.maxCabinetWidthCm < 75 && vfdMotorsCount >= 2) {
    warningsFa.push(
      `فضای عرضی در دسترس محل نصب (${survey.maxCabinetWidthCm} سانتی‌متر) محدود است؛ در جانمایی EPLAN باید چیدمان دوطبقه یا افزایش ارتفاع تابلو در نظر گرفته شود.`
    );
  }

  addBomLine(
    items,
    findPart(recommendedMainBreakerA >= 40 ? 'SCH-EZC100N3100' : 'SIE-5SL6316-7', catalog),
    1,
    `کلید اصلی تابلو بر اساس جریان بار ${estimatedCurrentA} آمپر (${recommendedMainBreakerA}A)`
  );

  const useSiemens =
    survey.brandPreference === 'Siemens' || survey.factoryIndustry === 'chemical_petro';
  const mainPlc = findPart(useSiemens ? 'SIE-6ES7214-1AG40' : 'DLT-DVP28SV11T2', catalog);
  addBomLine(items, mainPlc, 1, 'کنترلر مرکزی بر اساس لیست سنسورها و عملگرهای برداشت‌شده در محل');

  const reqDI = Math.ceil(survey.sensorCountDI * 1.2);
  const reqDO = Math.ceil(survey.valveOrRelayCountDO * 1.2);
  const extraDI = Math.max(0, reqDI - (mainPlc.diCount ?? 14));
  const extraDO = Math.max(0, reqDO - (mainPlc.doCount ?? 10));
  const extraIo = Math.max(
    Math.ceil(extraDI / (useSiemens ? 16 : 8)),
    Math.ceil(extraDO / (useSiemens ? 16 : 8))
  );
  if (extraIo > 0) {
    addBomLine(
      items,
      findPart(useSiemens ? 'SIE-6ES7223-1BL32' : 'DLT-DVP16SP11T', catalog),
      extraIo,
      `کارت توسعه برای ${survey.sensorCountDI} سنسور و ${survey.valveOrRelayCountDO} فرمان خروجی (+۲۰٪ رزرو)`
    );
  }

  const extraAI = Math.max(0, survey.analogTransmitterCount - (mainPlc.aiCount ?? 0));
  if (extraAI > 0) {
    addBomLine(
      items,
      findPart(useSiemens ? 'SIE-6ES7231-4HD32' : 'DLT-DVP04AD-S', catalog),
      Math.ceil(extraAI / 4),
      `کارت آنالوگ برای ${survey.analogTransmitterCount} ترانسمیتر ثبت‌شده در بازدید`
    );
  }

  if (survey.hmiSize === '7inch') {
    addBomLine(items, findPart('DLT-DOP-107BV', catalog), 1, 'پنل لمسی ۷ اینچ جهت کنترل خط در محل کارخانه');
  } else if (survey.hmiSize === '10inch') {
    addBomLine(items, findPart('SIE-6AV2123-2JB03', catalog), 1, 'پنل لمسی ۱۰ اینچ صنعتی برای نمایش جزئیات کامل خط');
  }

  addBomLine(items, findPart('MW-NDR-240-24', catalog), 1, 'منبع تغذیه ۲۴ ولت DC تغذیه سنسورها و PLC');
  addBomLine(items, findPart('SCH-XPSABV11330P', catalog), 1, 'تجهیزات مدار توقف اضطراری کارگاه');

  applyIndustryTailoring(
    survey.factoryIndustry ?? 'general_custom',
    survey.factoryProductDesc ?? '',
    items,
    warningsFa,
    industryRequirementsFa,
    catalog
  );

  const needsStainless =
    survey.factoryIndustry === 'food_pharma' || survey.environmentType === 'washdown_hygienic';
  const needsLargeEnclosure = totalMotorCount >= 3 || vfdMotorsCount >= 2 || survey.ambientTempC >= 38;
  const encSku = needsStainless
    ? 'RIT-HD-1310-600'
    : needsLargeEnclosure
      ? 'RIT-VX-8805-000'
      : 'RIT-AE-1076-500';

  addBomLine(
    items,
    findPart(encSku, catalog),
    1,
    `محفظه تابلو متناسب با صنعت و ورودی کابل از ${survey.cableEntryDirection === 'bottom' ? 'پایین' : 'بالا'}`
  );

  addBomLine(
    items,
    findPart('RIT-SK-3238-100', catalog),
    survey.ambientTempC >= 40 ? 2 : 1,
    `سیستم خنک‌کاری متناسب با دمای محیط ${survey.ambientTempC} درجه سانتی‌گراد`
  );

  addBomLine(
    items,
    findPart('WDM-WDU-KIT-40', catalog),
    needsLargeEnclosure ? 2 : 1,
    'ترمینال‌بندی قدرت و فرمان، گلند کابل و شماره‌گذاری مطابق نقشه EPLAN'
  );

  const eplanPagesEstimate = 10 + totalMotorCount * 2 + (survey.analogTransmitterCount > 0 ? 3 : 0);
  const industryMeta =
    FACTORY_INDUSTRY_META[survey.factoryIndustry ?? 'general_custom'] ??
    FACTORY_INDUSTRY_META.general_custom;

  const calculations: EngineeringCalculations = {
    totalPowerKw,
    estimatedCurrentA,
    recommendedMainBreakerA,
    recommendedPowerSupplyA: 10,
    recommendedEnclosureSizeCm: needsLargeEnclosure ? '120 × 80 × 40' : '80 × 60 × 25',
    ipRating: needsStainless ? 'IP66' : industryMeta.recommendedIp,
    mainCableCrossSectionMm2: selectMainCableMm2(recommendedMainBreakerA),
    controlWireMm2: '1.0 افشان با وایرشو',
    thermalNoteFa:
      survey.ambientTempC >= 40
        ? `دمای محیط ${survey.ambientTempC} درجه است؛ ۲ ست فن و فیلتر با ترموستات در نقشه جانمایی شد.`
        : 'یک ست فن و فیلتر تابلویی برای جریان هوای پیوسته کافی است.',
    eplanPagesEstimate,
  };

  const eplanBriefListFa = [
    `کارخانه: ${survey.companyName} (${industryMeta.labelFa}) | کارشناس بازدیدکننده: ${survey.technicianName}`,
    `ورودی کابل از ${survey.cableEntryDirection === 'bottom' ? 'کف تابلو (Bottom Entry)' : 'سقف تابلو (Top Entry)'} — گلندبندی بر اساس کابل ${calculations.mainCableCrossSectionMm2}mm²`,
    `تجهیزات قدرت: ${vfdMotorsCount} دستگاه اینورتر و ${contactorMotorsCount} موتور کنتاکتوری (مجموع ${totalMotorKw.toFixed(1)} کیلووات)`,
    `نقاط کنترل PLC: ${survey.sensorCountDI} ورودی دیجیتال، ${survey.valveOrRelayCountDO} خروجی دیجیتال، ${survey.analogTransmitterCount} کانال آنالوگ`,
  ];

  const engineeringSummaryFa = `اطلاعات بازدید فنی شرکت «${survey.companyName}» (${industryMeta.labelFa}) پردازش شد. مجموع توان بار ${totalPowerKw} کیلووات، جریان خط ${estimatedCurrentA} آمپر و کلید اصلی ${recommendedMainBreakerA} آمپر محاسبه گردید. لیست کامل قطعات (BOM) آماده تایید و ترسیم در EPLAN است.`;

  return {
    calculations,
    items,
    engineeringSummaryFa,
    industryRequirementsFa,
    eplanBriefListFa,
    warningsFa,
  };
}

export function buildBomFromCatalogSkus(
  selections: Array<{ sku: string; quantity: number; reasonFa: string }>,
  title = 'لیست تجهیزات تاییدشده',
  catalog: CatalogPart[] = INITIAL_CATALOG_PARTS,
  factoryIndustry: FactoryIndustryType = 'general_custom'
): GeneratedBomReport {
  const items: BomLineItem[] = [];
  for (const sel of selections) {
    const found = catalog.find((p) => p.sku === sel.sku) ?? INITIAL_CATALOG_PARTS.find((p) => p.sku === sel.sku);
    if (found && sel.quantity > 0) {
      addBomLine(items, found, Math.round(sel.quantity), sel.reasonFa);
    }
  }

  const estimatedKw = items.reduce((sum, i) => {
    const p = catalog.find((c) => c.sku === i.sku);
    return sum + (p?.powerRatingKw ?? 0.5) * i.quantity;
  }, 0);

  const estimatedCurrentA = Math.max(
    10,
    Math.ceil((estimatedKw * 1000) / (Math.sqrt(3) * 380 * 0.85))
  );
  const recommendedMainBreakerA = selectStandardBreaker(Math.ceil(estimatedCurrentA * 1.25));
  const industryMeta =
    FACTORY_INDUSTRY_META[factoryIndustry] ?? FACTORY_INDUSTRY_META.general_custom;

  return {
    calculations: {
      totalPowerKw: Number(estimatedKw.toFixed(1)),
      estimatedCurrentA,
      recommendedMainBreakerA,
      recommendedPowerSupplyA: 10,
      recommendedEnclosureSizeCm: items.length >= 6 ? '120 × 80 × 40' : '80 × 60 × 25',
      ipRating: industryMeta.recommendedIp,
      mainCableCrossSectionMm2: selectMainCableMm2(recommendedMainBreakerA),
      controlWireMm2: '1.0 افشان',
      thermalNoteFa: 'تهویه و حفاظت تابلویی مطابق استاندارد صنعت انتخابی لحاظ شده است.',
      eplanPagesEstimate: 12,
    },
    items,
    engineeringSummaryFa: `لیست قطعات مهندسی برای «${title}» (${industryMeta.labelFa}) آماده دریافت خروجی اکسل و ارجاع به واحد EPLAN است.`,
    industryRequirementsFa: [
      `تناسب با صنعت: ${industryMeta.labelFa} (${industryMeta.keyToolsSummaryFa})`,
    ],
    eplanBriefListFa: [
      'دریافت مشخصات خط تولید و تایید لیست تجهیزات بدون قیمت',
      'آماده ترسیم نقشه‌های قدرت و فرمان در نرم‌افزار EPLAN P8',
    ],
    warningsFa: [],
  };
}
