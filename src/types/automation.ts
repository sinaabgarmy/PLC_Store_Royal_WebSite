export type PartCategory =
  | 'plc'
  | 'io'
  | 'hmi'
  | 'vfd'
  | 'switchgear'
  | 'power'
  | 'enclosure'
  | 'sensor_tool';

export type BrandName = 'Siemens' | 'Delta' | 'Schneider' | 'LS' | 'MeanWell' | 'Rittal' | 'Weidmuller' | 'Autonics';

export interface CatalogPart {
  id: string;
  sku: string;
  nameFa: string;
  brand: BrandName;
  category: PartCategory;
  categoryFa: string;
  priceToman: number;
  unit: string;
  imageUrl: string;
  summaryFa: string;
  specs: string[];
  inStock: boolean;
  leadTimeFa: string;
  powerRatingKw?: number;
  ampRating?: number;
  diCount?: number;
  doCount?: number;
  aiCount?: number;
}

export interface BomLineItem {
  id: string;
  sku: string;
  nameFa: string;
  brand: string;
  categoryFa: string;
  quantity: number;
  unit: string;
  unitPriceToman: number;
  totalPriceToman: number;
  engineeringReasonFa: string;
}

export type PanelApplicationType =
  | 'plc_automation'
  | 'motor_vfd'
  | 'power_distribution'
  | 'pump_booster';

export type VoltageSystem = '3phase_380v' | '1phase_220v';

export interface PanelConfiguratorInput {
  projectTitle: string;
  companyName: string;
  contactPhone: string;
  applicationType: PanelApplicationType;
  voltageSystem: VoltageSystem;
  brandPreference: 'Siemens' | 'Delta' | 'Mixed_Economic';
  motorCount: number;
  avgMotorKw: number;
  useVfdForMotors: boolean;
  digitalInputs: number;
  digitalOutputs: number;
  analogInputs: number;
  hmiSize: 'none' | '7inch' | '10inch';
  environment: 'indoor_clean' | 'factory_dust' | 'outdoor_humid';
  includeEmergencySafety: boolean;
  notes: string;
}

export interface EngineeringCalculations {
  totalPowerKw: number;
  estimatedCurrentA: number;
  recommendedMainBreakerA: number;
  recommendedPowerSupplyA: number;
  recommendedEnclosureSizeCm: string;
  ipRating: string;
  mainCableCrossSectionMm2: string;
  controlWireMm2: string;
  thermalNoteFa: string;
  eplanPagesEstimate: number;
}

export interface GeneratedBomReport {
  calculations: EngineeringCalculations;
  items: BomLineItem[];
  subtotalToman: number;
  assemblyAndEplanFeeToman: number;
  grandTotalToman: number;
  engineeringSummaryFa: string;
  eplanBriefListFa: string[];
  warningsFa: string[];
}

export interface TechnicianMotorEntry {
  label: string;
  powerKw: number;
  startMethod: 'dol' | 'star_delta' | 'vfd' | 'soft_starter';
  quantity: number;
}

export interface TechnicianSurveyInput {
  technicianName: string;
  visitDate: string;
  companyName: string;
  factoryContactName: string;
  factoryPhone: string;
  cityAndAddress: string;
  mainsVoltage: VoltageSystem;
  existingMainFuseA: number;
  earthingAvailable: 'yes_tn_s' | 'yes_tt' | 'no_needs_earth';
  ambientTempC: number;
  environmentType: 'indoor_clean' | 'factory_dust' | 'outdoor_humid';
  maxCabinetWidthCm: number;
  maxCabinetHeightCm: number;
  cableEntryDirection: 'bottom' | 'top';
  motors: TechnicianMotorEntry[];
  sensorCountDI: number;
  valveOrRelayCountDO: number;
  analogTransmitterCount: number;
  hmiSize: 'none' | '7inch' | '10inch';
  brandPreference: 'Siemens' | 'Delta' | 'Mixed_Economic';
  fieldNotes: string;
}

export type ProjectWorkflowStage =
  | 'ثبت اولیه'
  | 'در دست طراحی EPLAN'
  | 'BOM تایید شده'
  | 'در حال مونتاژ و تست'
  | 'آماده تحویل';

export interface SavedProjectRecord {
  id: string;
  projectCode: string;
  source: 'customer_configurator' | 'technician_survey' | 'ai_consultant';
  createdAt: string;
  stage: ProjectWorkflowStage;
  companyName: string;
  contactName: string;
  contactPhone: string;
  projectTitle: string;
  report: GeneratedBomReport;
  surveyData?: TechnicianSurveyInput;
  configData?: PanelConfiguratorInput;
  aiEngineeringNotesFa?: string;
}

export interface ConsultantRecommendationItem {
  sku: string;
  quantity: number;
  reasonFa: string;
}

export interface ConsultantResponse {
  replyFa: string;
  recommendedArchitectureFa: string;
  clarifyingQuestionsFa: string[];
  recommendedItems: ConsultantRecommendationItem[];
  suggestedApplicationType?: PanelApplicationType;
}
