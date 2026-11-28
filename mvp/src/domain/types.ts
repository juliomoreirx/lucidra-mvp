export type SensitivityKey = 'inferior' | 'base' | 'superior';

export interface SensitivityBand {
  inferior: number; // F = 0.85 (hipótese analítica)
  base: number;     // F = 1.00 (proporcional ao ciclo PBE 2.080h)
  superior: number; // F = 1.25 (hipótese analítica)
}

export interface AcModelRecord {
  id: string;
  marca: string;
  nome_comercial: string;
  modelo_pbe: string;
  codigo_evaporadora: string;
  codigo_condensadora: string;
  registro_inmetro: {
    numero: string;
    status_registro: string;
    status_modelo: string;
    url_origem: string;
    data_verificacao: string;
  };
  capacidade_btu: number;
  ciclo: string;
  tecnologia: string;
  fluido_refrigerante: string;
  tensao_v: string;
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
  garantia: {
    produto_meses: number;
    compressor_meses: number | null;
    condicoes: string;
    origem: string;
  };
  preco_referencia_brl: {
    tipo_preco: string;
    faixa_min: number;
    faixa_max: number;
    ponto_simulacao: number;
    data_verificacao: string;
  };
  informacoes_ausentes_ou_conflitantes: string;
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
  registros_historicos: Array<{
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

export type SimulationMode = 'novo' | 'substituir';

export interface UsageProfile {
  mode: SimulationMode;
  hoursPerDay: number;       // 0..24
  daysPerMonth: number;      // 1..31
  monthsPerYear: number;     // 1..12
  tariffBrlPerKwh: number;   // tarifa marginal variável (sem COSIP/fixas)
  baseInstallCostBrl: number;
  accreditedInstallExtraBrl: number;
  annualMaintenanceBrl: number;
  horizonYears: number;      // padrão 5
  // Modo substituição
  oldModelAnnualKwhRef: number; // referência ilustrativa (ex.: 900 kWh/ano)
  oldModelResaleBrl: number;    // padrão 0
  // Parcelamento opcional (R03 — sempre separado de energia permanente)
  installmentsCount: number; // 1 = à vista, 10 ou 12 = parcelado
  installmentInterestMonthlyPct: number; // 0 = sem juros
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
  installCostBrl: number;
  requiresAccreditedForExtendedWarranty: boolean;
  initialOutlayBrl: number;
  estimatedAnnualKwh: SensitivityBand;
  estimatedAnnualEnergyBrl: SensitivityBand;
  estimatedMonthlyEnergyBrl: SensitivityBand;
  tcoTotalBrl: SensitivityBand;
  // Parcelamento (R03) — estritamente separado de energia permanente
  monthlyInstallmentBrl: number | null;
  totalInstallmentPriceBrl: number | null;
  duringInstallmentMonthlyTotalBrl: number | null;
  afterInstallmentMonthlyEnergyBrl: number;
  // Retorno estimado (compra nova vs. baseline ou substituição vs. antigo)
  paybackYearsVsReference: SensitivityBand | null;
  annualSavingsVsReferenceBrl: SensitivityBand | null;
}

export interface KeepCurrentResult {
  annualHours: number;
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
  headlineVerdict: string;
  uncertaintyWarning: string | null;
  highlights: HighlightCard[]; // máximo 3 (R04), sem forçar 3
  allResults: ModelTcoResult[];
  keepCurrent: KeepCurrentResult | null;
}
