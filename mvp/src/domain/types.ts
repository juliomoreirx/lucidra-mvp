export type SensitivityKey = 'inferior' | 'base' | 'superior';

export type BtuBucket = '9k' | '12k' | '18k' | '24k' | '30k-plus';
export type VoltageType = '127V' | '220V' | '127-220V' | 'other';
export type CycleType = 'Frio' | 'Quente/Frio';
export type TechnologyType = 'Inverter' | 'Fixa';

export type PriceStatus =
  | 'verified_exact'
  | 'user'
  | 'line_estimate'
  | 'stale'
  | 'unavailable';
export type PricePrecision = 'exact_model' | 'commercial_line';
export type OldEquipmentSource = 'official_historical' | 'user_kwh' | 'estimated_default';

export interface SensitivityBand {
  inferior: number; // F = 0.85 (cenário -15%)
  base: number;     // F = 1.00 (proporcional ao ciclo PBE 2.080h)
  superior: number; // F = 1.25 (cenário +25%)
}

export interface WarrantyInfo {
  produto_meses: number;
  compressor_meses: number | null;
  condicoes: string;
  origem: string;
}

export interface ReferencePriceInfo {
  precision: PricePrecision;
  tipo_preco: string;
  faixa_min: number;
  faixa_max: number;
  ponto_simulacao: number;
  data_verificacao: string;
  fonte?: string;
  url_referencia?: string | null;
  condicoes_pagamento?: string;
  disponibilidade?: string;
  nivel_confianca?: 'alta' | 'media' | 'baixa';
}

export interface AcModelRecord {
  id: string;
  marca: string;
  nome_comercial: string;
  modelo_pbe: string;
  codigo_evaporadora: string;
  codigo_condensadora: string;
  tipo_equipamento?: string;
  registro_inmetro: {
    numero: string;
    status_registro: string;
    status_modelo: string;
    url_origem: string;
    data_verificacao: string;
  };
  capacidade_btu: number;
  btu_bucket: BtuBucket;
  ciclo: string;
  tecnologia: string;
  tecnologia_norm: TechnologyType;
  fluido_refrigerante: string;
  tensao_v: string;
  tensao_norm: VoltageType;
  eficiencia_inmetro: {
    idrs_wh_wh: number;
    consumo_anual_kwh: number;
    classe: string;
    potencia_35c_carga_total_w: number;
    base_horas_ano: number;
    origem: string;
  };
  ruido_db: {
    evaporadora_min: number | null;
    evaporadora_max: number | null;
    condensadora: string | null;
    tipo_medicao: string;
    origem: string | null;
  };
  garantia: WarrantyInfo | null;
  preco_referencia_brl: ReferencePriceInfo | null;
  informacoes_ausentes_ou_conflitantes: string;
}

export interface SearchIndexEntry {
  id: string;
  marca: string;
  nome_comercial: string;
  codigo_evaporadora: string;
  codigo_condensadora: string;
  btu_bucket: BtuBucket;
  capacidade_btu: number;
  ciclo: CycleType;
  tensao_norm: VoltageType;
  tecnologia_norm: TechnologyType;
  idrs: number;
  kwh: number;
  has_price: boolean;
}

export interface HistoricalAcRecord {
  id: string;
  marca: string;
  modelo_pbe: string;
  codigo_evaporadora: string;
  codigo_condensadora: string;
  numero_registro: string;
  status_registro: string;
  status_modelo: string;
  capacidade_btu: number;
  btu_bucket: BtuBucket;
  tecnologia: TechnologyType;
  ciclo: CycleType;
  idrs_wh_wh: number;
  consumo_anual_kwh: number;
  classe: string;
}

export interface CatalogManifest {
  pipeline_version: string;
  generated_at: string;
  source_checksum_sha256: string;
  data_verificacao: string;
  total_models: number;
  total_historical: number;
  commercial_priced_models: number;
  search_index_bytes: number;
  historical_bytes: number;
  partitions: Record<BtuBucket, { file: string; count: number; bytes: number }>;
}

export interface AcCatalog {
  metadata: {
    experimento: string;
    categoria: string;
    fonte_oficial_csv: string;
    data_verificacao: string;
    regras_qualidade: string[];
    total_modelos_vigentes: number;
  };
  modelos: AcModelRecord[];
  registros_historicos?: Array<{
    marca: string;
    modelo_pbe: string;
    numero_registro: string;
    status_registro: string;
    status_modelo: string;
    idrs_wh_wh: number;
    consumo_anual_kwh: number;
    classe: string;
    nota: string;
  }>;
}

export interface CatalogFilters {
  btuBucket: BtuBucket;
  voltage: 'all' | '127V' | '220V';
  cycle: 'all' | CycleType;
  technology: 'all' | TechnologyType;
}

export type SimulationMode = 'novo' | 'substituir';

export interface UsageProfile {
  mode: SimulationMode;
  btuBucket: BtuBucket;
  voltageFilter: 'all' | '127V' | '220V';
  cycleFilter: 'all' | CycleType;
  technologyFilter: 'all' | TechnologyType;
  hoursPerDay: number;       // 0..24
  daysPerMonth: number;      // 1..31
  monthsPerYear: number;     // 1..12
  tariffBrlPerKwh: number;   // tarifa marginal variável (sem COSIP/fixas)
  baseInstallCostBrl: number;
  accreditedInstallExtraBrl: number;
  annualMaintenanceBrl: number;
  horizonYears: number;      // padrão 5
  // Modo substituição
  oldModelAnnualKwhRef: number;
  oldModelSource: OldEquipmentSource;
  oldModelLabel?: string;
  oldModelResaleBrl: number; // padrão 0
  // Parcelamento opcional (R03 — sempre separado de energia permanente)
  installmentsCount: number; // 1 = à vista, 6, 10 ou 12 = parcelado
  installmentInterestMonthlyPct: number; // 0 = sem juros
  // Preços informados pelo próprio consumidor (modelId -> BRL)
  userPriceOverrides: Record<string, number>;
  // Modelos especificamente fixados pelo usuário na comparação (Jornada B)
  pinnedModelIds: string[];
}

export interface NormativeEvaluation {
  registeredClass: string;
  idrs: number;
  currentRuleEquivalent: 'A' | 'B' | 'below_B_isolated';
  hasTransitionDifference: boolean;
  ruleReference: string;
  explanation: string;
}

export interface ModelTcoResult {
  model: AcModelRecord;
  normative: NormativeEvaluation;
  annualHours: number;
  priceStatus: PriceStatus;
  effectiveProductPriceBrl: number | null;
  installCostBrl: number;
  requiresAccreditedForExtendedWarranty: boolean;
  initialOutlayBrl: number | null;
  // A. Durante um mês de utilização (horas/dia × dias/mês) — métrica protagonista
  activeMonthHours: number;
  activeMonthKwh: SensitivityBand;
  activeMonthEnergyBrl: SensitivityBand;
  // B. Média mensal anualizada (gasto anual ÷ 12) — métrica complementar
  annualizedMonthlyEnergyBrl: SensitivityBand;
  // C. Gasto anual estimado (considerando meses/ano)
  estimatedAnnualKwh: SensitivityBand;
  estimatedAnnualEnergyBrl: SensitivityBand;
  /** @deprecated usar annualizedMonthlyEnergyBrl ou activeMonthEnergyBrl */
  estimatedMonthlyEnergyBrl: SensitivityBand;
  tcoTotalBrl: SensitivityBand | null;
  coolingOnlyNote: string | null;
  // Parcelamento (R03) — estritamente separado de energia permanente
  monthlyInstallmentBrl: number | null;
  totalInstallmentPriceBrl: number | null;
  duringInstallmentMonthlyTotalBrl: number | null;
  afterInstallmentMonthlyEnergyBrl: number;
  // Retorno e economias estimadas (compra nova vs. baseline ou substituição vs. antigo)
  paybackYearsVsReference: SensitivityBand | null;
  annualSavingsVsReferenceBrl: SensitivityBand | null;
  activeMonthSavingsVsReferenceBrl: SensitivityBand | null;
  cumulativeSavingsVsReferenceBrl: SensitivityBand | null;
}

export interface KeepCurrentResult {
  annualHours: number;
  activeMonthHours: number;
  source: OldEquipmentSource;
  label: string;
  activeMonthKwh: SensitivityBand;
  activeMonthEnergyBrl: SensitivityBand;
  annualizedMonthlyEnergyBrl: SensitivityBand;
  estimatedAnnualKwh: SensitivityBand;
  estimatedAnnualEnergyBrl: SensitivityBand;
  estimatedMonthlyEnergyBrl: SensitivityBand;
  tcoTotalBrl: SensitivityBand;
  confidenceNote: string;
}

export interface HighlightCard {
  tag: string;
  reason: string;
  kind: 'model' | 'keep_current';
  modelResult?: ModelTcoResult;
  keepCurrent?: KeepCurrentResult;
}

export interface RecommendationBundle {
  mode: SimulationMode;
  btuBucket: BtuBucket;
  headlineVerdict: string;
  uncertaintyWarning: string | null;
  priceQualityWarning: string | null;
  closeMarginWarning: string | null;
  hasPricedAlternatives: boolean;
  pricedCount: number;
  exactVerifiedCount: number;
  lineEstimateCount: number;
  totalCompatibleCount: number;
  highlights: HighlightCard[]; // máximo 3-4 (incluindo modelos fixados pelo usuário)
  allResults: ModelTcoResult[];
  pricedResults: ModelTcoResult[];
  unpricedResults: ModelTcoResult[];
  keepCurrent: KeepCurrentResult | null;
}
