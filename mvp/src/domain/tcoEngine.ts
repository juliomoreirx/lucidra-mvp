import type {
  AcModelRecord,
  KeepCurrentResult,
  ModelTcoResult,
  SensitivityBand,
  UsageProfile,
} from './types';
import { evaluateNormativeStatus } from './normative';

export const METHODOLOGY_VERSION = '1.0';
export const INMETRO_REFERENCE_HOURS = 2080;

/**
 * Hipóteses de sensibilidade analítica (não são previsões climáticas validadas):
 * - inferior: 0.85 (-15%)
 * - base: 1.00 (proporcional ao ciclo laboratorial de 2.080h/ano)
 * - superior: 1.25 (+25%)
 */
export const SENSITIVITY_FACTORS: SensitivityBand = {
  inferior: 0.85,
  base: 1.0,
  superior: 1.25,
};

export const DEFAULT_USAGE_PROFILE: UsageProfile = {
  mode: 'novo',
  hoursPerDay: 8,
  daysPerMonth: 25,
  monthsPerYear: 9,
  tariffBrlPerKwh: 1.0,
  baseInstallCostBrl: 700,
  accreditedInstallExtraBrl: 50,
  annualMaintenanceBrl: 150,
  horizonYears: 5,
  oldModelAnnualKwhRef: 900,
  oldModelResaleBrl: 0,
  installmentsCount: 1,
  installmentInterestMonthlyPct: 0,
};

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeUsageProfile(input: Partial<UsageProfile>): UsageProfile {
  const merged = { ...DEFAULT_USAGE_PROFILE, ...input };
  const installmentsAllowed = [1, 6, 10, 12].includes(merged.installmentsCount)
    ? merged.installmentsCount
    : 1;

  return {
    mode: merged.mode === 'substituir' ? 'substituir' : 'novo',
    hoursPerDay: round2(clamp(Number(merged.hoursPerDay), 0, 24)),
    daysPerMonth: Math.round(clamp(Number(merged.daysPerMonth), 1, 31)),
    monthsPerYear: Math.round(clamp(Number(merged.monthsPerYear), 1, 12)),
    tariffBrlPerKwh: round2(clamp(Number(merged.tariffBrlPerKwh), 0.2, 3.5)),
    baseInstallCostBrl: Math.round(clamp(Number(merged.baseInstallCostBrl), 0, 5000)),
    accreditedInstallExtraBrl: Math.round(clamp(Number(merged.accreditedInstallExtraBrl), 0, 1000)),
    annualMaintenanceBrl: Math.round(clamp(Number(merged.annualMaintenanceBrl), 0, 1000)),
    horizonYears: Math.round(clamp(Number(merged.horizonYears), 1, 10)),
    oldModelAnnualKwhRef: Math.round(clamp(Number(merged.oldModelAnnualKwhRef), 400, 1800)),
    oldModelResaleBrl: Math.round(clamp(Number(merged.oldModelResaleBrl), 0, 2000)),
    installmentsCount: installmentsAllowed,
    installmentInterestMonthlyPct: round2(clamp(Number(merged.installmentInterestMonthlyPct), 0, 10)),
  };
}

export function computeAnnualHours(profile: UsageProfile): number {
  return round2(profile.hoursPerDay * profile.daysPerMonth * profile.monthsPerYear);
}

export function computeSensitivityKwh(
  inmetroAnnualKwh: number,
  annualHours: number
): SensitivityBand {
  const ratio = annualHours / INMETRO_REFERENCE_HOURS;
  return {
    inferior: round2(inmetroAnnualKwh * ratio * SENSITIVITY_FACTORS.inferior),
    base: round2(inmetroAnnualKwh * ratio * SENSITIVITY_FACTORS.base),
    superior: round2(inmetroAnnualKwh * ratio * SENSITIVITY_FACTORS.superior),
  };
}

export function multiplyBand(band: SensitivityBand, factor: number): SensitivityBand {
  return {
    inferior: round2(band.inferior * factor),
    base: round2(band.base * factor),
    superior: round2(band.superior * factor),
  };
}

export function requiresAccreditedInstaller(model: AcModelRecord): boolean {
  const text = model.garantia.condicoes.toLowerCase();
  return text.includes('credenciad') || text.includes('autorizad');
}

export function computeInstallmentPayment(
  principal: number,
  months: number,
  monthlyInterestPct: number
): { monthly: number; total: number } | null {
  if (months <= 1) return null;
  if (monthlyInterestPct <= 0) {
    const monthly = round2(principal / months);
    return { monthly, total: round2(principal) };
  }
  const i = monthlyInterestPct / 100;
  const pmt = (principal * (i * Math.pow(1 + i, months))) / (Math.pow(1 + i, months) - 1);
  const monthly = round2(pmt);
  return { monthly, total: round2(monthly * months) };
}

export function computePaybackBand(
  additionalOutlay: number,
  annualSavings: SensitivityBand
): SensitivityBand | null {
  if (additionalOutlay <= 0) return null;
  // Atenção: maior economia (superior) gera menor prazo de retorno!
  const pMin = annualSavings.superior > 0 ? round2(additionalOutlay / annualSavings.superior) : Infinity;
  const pBase = annualSavings.base > 0 ? round2(additionalOutlay / annualSavings.base) : Infinity;
  const pMax = annualSavings.inferior > 0 ? round2(additionalOutlay / annualSavings.inferior) : Infinity;

  if (!Number.isFinite(pBase) || pBase > 100) {
    return null;
  }

  return {
    inferior: pMin,
    base: pBase,
    superior: pMax,
  };
}

export function evaluateKeepCurrent(profile: UsageProfile): KeepCurrentResult {
  const annualHours = computeAnnualHours(profile);
  const kwh = computeSensitivityKwh(profile.oldModelAnnualKwhRef, annualHours);
  const annualEnergy = multiplyBand(kwh, profile.tariffBrlPerKwh);
  const monthlyEnergy = multiplyBand(annualEnergy, 1 / 12);

  const maintenanceTotal = profile.annualMaintenanceBrl * profile.horizonYears;
  const tcoTotal: SensitivityBand = {
    inferior: round2(annualEnergy.inferior * profile.horizonYears + maintenanceTotal),
    base: round2(annualEnergy.base * profile.horizonYears + maintenanceTotal),
    superior: round2(annualEnergy.superior * profile.horizonYears + maintenanceTotal),
  };

  return {
    annualHours,
    estimatedAnnualKwh: kwh,
    estimatedAnnualEnergyBrl: annualEnergy,
    estimatedMonthlyEnergyBrl: monthlyEnergy,
    tcoTotalBrl: tcoTotal,
    confidenceNote:
      'Estimativa de baixa confiança para aparelho antigo sem etiqueta IDRS: utiliza consumo laboratorial de referência editável (padrão 900 kWh/ano no ciclo de 2.080h).',
  };
}

export function evaluateCatalogModels(
  models: AcModelRecord[],
  rawProfile: Partial<UsageProfile>
): { results: ModelTcoResult[]; keepCurrent: KeepCurrentResult | null; profile: UsageProfile } {
  const profile = sanitizeUsageProfile(rawProfile);
  const annualHours = computeAnnualHours(profile);
  const keepCurrent = profile.mode === 'substituir' ? evaluateKeepCurrent(profile) : null;

  // Em compra nova, baseline de comparação de retorno adicional = modelo de menor desembolso inicial
  const baseResults: ModelTcoResult[] = models.map((model) => {
    const normative = evaluateNormativeStatus(
      model.eficiencia_inmetro.idrs_wh_wh,
      model.eficiencia_inmetro.classe
    );
    const accredited = requiresAccreditedInstaller(model);
    const installCostBrl =
      profile.baseInstallCostBrl + (accredited ? profile.accreditedInstallExtraBrl : 0);

    const installment = computeInstallmentPayment(
      model.preco_referencia_brl.ponto_simulacao,
      profile.installmentsCount,
      profile.installmentInterestMonthlyPct
    );
    const effectiveProductCost = installment
      ? installment.total
      : model.preco_referencia_brl.ponto_simulacao;

    const initialOutlayBrl = round2(effectiveProductCost + installCostBrl);

    const kwh = computeSensitivityKwh(model.eficiencia_inmetro.consumo_anual_kwh, annualHours);
    const annualEnergy = multiplyBand(kwh, profile.tariffBrlPerKwh);
    const monthlyEnergy = multiplyBand(annualEnergy, 1 / 12);

    const maintenanceTotal = profile.annualMaintenanceBrl * profile.horizonYears;
    const tcoTotalBrl: SensitivityBand = {
      inferior: round2(initialOutlayBrl + annualEnergy.inferior * profile.horizonYears + maintenanceTotal),
      base: round2(initialOutlayBrl + annualEnergy.base * profile.horizonYears + maintenanceTotal),
      superior: round2(initialOutlayBrl + annualEnergy.superior * profile.horizonYears + maintenanceTotal),
    };

    const duringInstallmentMonthlyTotalBrl = installment
      ? round2(installment.monthly + monthlyEnergy.base)
      : null;

    return {
      model,
      normative,
      annualHours,
      installCostBrl,
      requiresAccreditedForExtendedWarranty: accredited,
      initialOutlayBrl,
      estimatedAnnualKwh: kwh,
      estimatedAnnualEnergyBrl: annualEnergy,
      estimatedMonthlyEnergyBrl: monthlyEnergy,
      tcoTotalBrl,
      monthlyInstallmentBrl: installment ? installment.monthly : null,
      totalInstallmentPriceBrl: installment ? installment.total : null,
      duringInstallmentMonthlyTotalBrl,
      afterInstallmentMonthlyEnergyBrl: monthlyEnergy.base,
      paybackYearsVsReference: null,
      annualSavingsVsReferenceBrl: null,
    };
  });

  // Calcular retorno estimado contra referência apropriada (Compra Nova vs. Substituição)
  if (profile.mode === 'substituir' && keepCurrent) {
    for (const r of baseResults) {
      const netCapex = round2(r.initialOutlayBrl - profile.oldModelResaleBrl);
      const savings: SensitivityBand = {
        inferior: round2(keepCurrent.estimatedAnnualEnergyBrl.inferior - r.estimatedAnnualEnergyBrl.inferior),
        base: round2(keepCurrent.estimatedAnnualEnergyBrl.base - r.estimatedAnnualEnergyBrl.base),
        superior: round2(keepCurrent.estimatedAnnualEnergyBrl.superior - r.estimatedAnnualEnergyBrl.superior),
      };
      r.annualSavingsVsReferenceBrl = savings;
      r.paybackYearsVsReference = computePaybackBand(netCapex, savings);
    }
  } else if (baseResults.length > 0) {
    // Baseline em compra nova: aparelho de menor desembolso inicial
    const cheapest = [...baseResults].sort((a, b) => a.initialOutlayBrl - b.initialOutlayBrl)[0];
    for (const r of baseResults) {
      if (r.model.id === cheapest.model.id) continue;
      const deltaCapex = round2(r.initialOutlayBrl - cheapest.initialOutlayBrl);
      const savings: SensitivityBand = {
        inferior: round2(cheapest.estimatedAnnualEnergyBrl.inferior - r.estimatedAnnualEnergyBrl.inferior),
        base: round2(cheapest.estimatedAnnualEnergyBrl.base - r.estimatedAnnualEnergyBrl.base),
        superior: round2(cheapest.estimatedAnnualEnergyBrl.superior - r.estimatedAnnualEnergyBrl.superior),
      };
      r.annualSavingsVsReferenceBrl = savings;
      r.paybackYearsVsReference = computePaybackBand(deltaCapex, savings);
    }
  }

  return { results: baseResults, keepCurrent, profile };
}
