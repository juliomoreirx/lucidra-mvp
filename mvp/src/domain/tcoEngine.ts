import type {
  AcModelRecord,
  BtuBucket,
  CatalogFilters,
  KeepCurrentResult,
  ModelTcoResult,
  PriceStatus,
  SensitivityBand,
  UsageProfile,
  VoltageType,
} from './types';
import { evaluateNormativeStatus } from './normative';

export const METHODOLOGY_VERSION = '2.0';
export const INMETRO_REFERENCE_HOURS = 2080;
export const PRICE_STALE_DAYS = 30;

export const BTU_BUCKET_LABELS: Record<BtuBucket, string> = {
  '9k': '9.000 BTU',
  '12k': '12.000 BTU',
  '18k': '18.000 BTU',
  '24k': '22k–24.000 BTU',
  '30k-plus': '30.000+ BTU',
};

export const DEFAULT_OLD_KWH_BY_BTU: Record<BtuBucket, number> = {
  '9k': 700,
  '12k': 900,
  '18k': 1350,
  '24k': 1800,
  '30k-plus': 2200,
};

/**
 * Cenários de variação do consumo (hipóteses analíticas, não são medições climáticas):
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
  btuBucket: '12k',
  voltageFilter: 'all',
  cycleFilter: 'all',
  technologyFilter: 'all',
  hoursPerDay: 8,
  daysPerMonth: 25,
  monthsPerYear: 9,
  tariffBrlPerKwh: 1.0,
  baseInstallCostBrl: 700,
  accreditedInstallExtraBrl: 50,
  annualMaintenanceBrl: 150,
  horizonYears: 5,
  oldModelAnnualKwhRef: 900,
  oldModelSource: 'estimated_default',
  oldModelLabel: undefined,
  oldModelResaleBrl: 0,
  installmentsCount: 1,
  installmentInterestMonthlyPct: 0,
  userPriceOverrides: {},
  pinnedModelIds: [],
};

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function isValidBtuBucket(val: string | undefined): val is BtuBucket {
  return val === '9k' || val === '12k' || val === '18k' || val === '24k' || val === '30k-plus';
}

export function inferBtuBucketFromNumber(btu: number): BtuBucket {
  if (btu <= 10500) return '9k';
  if (btu <= 14500) return '12k';
  if (btu <= 20500) return '18k';
  if (btu <= 26500) return '24k';
  return '30k-plus';
}

export function sanitizeUsageProfile(input: Partial<UsageProfile>): UsageProfile {
  const merged = { ...DEFAULT_USAGE_PROFILE, ...input };
  const installmentsAllowed = [1, 6, 10, 12].includes(merged.installmentsCount)
    ? merged.installmentsCount
    : 1;

  const btuBucket: BtuBucket = isValidBtuBucket(merged.btuBucket) ? merged.btuBucket : '12k';

  const cleanOverrides: Record<string, number> = {};
  if (merged.userPriceOverrides && typeof merged.userPriceOverrides === 'object') {
    for (const [k, v] of Object.entries(merged.userPriceOverrides)) {
      const num = Number(v);
      if (Number.isFinite(num) && num >= 300 && num <= 50000) {
        cleanOverrides[k] = round2(num);
      }
    }
  }

  const cleanPinned = Array.isArray(merged.pinnedModelIds)
    ? [...new Set(merged.pinnedModelIds.filter((id) => typeof id === 'string' && id.trim().length > 0))].slice(0, 4)
    : [];

  return {
    mode: merged.mode === 'substituir' ? 'substituir' : 'novo',
    btuBucket,
    voltageFilter:
      merged.voltageFilter === '127V' || merged.voltageFilter === '220V'
        ? merged.voltageFilter
        : 'all',
    cycleFilter:
      merged.cycleFilter === 'Frio' || merged.cycleFilter === 'Quente/Frio'
        ? merged.cycleFilter
        : 'all',
    technologyFilter:
      merged.technologyFilter === 'Inverter' || merged.technologyFilter === 'Fixa'
        ? merged.technologyFilter
        : 'all',
    hoursPerDay: round2(clamp(Number(merged.hoursPerDay), 0, 24)),
    daysPerMonth: Math.round(clamp(Number(merged.daysPerMonth), 1, 31)),
    monthsPerYear: Math.round(clamp(Number(merged.monthsPerYear), 1, 12)),
    tariffBrlPerKwh: round2(clamp(Number(merged.tariffBrlPerKwh), 0.2, 3.5)),
    baseInstallCostBrl: Math.round(clamp(Number(merged.baseInstallCostBrl), 0, 5000)),
    accreditedInstallExtraBrl: Math.round(clamp(Number(merged.accreditedInstallExtraBrl), 0, 1000)),
    annualMaintenanceBrl: Math.round(clamp(Number(merged.annualMaintenanceBrl), 0, 1000)),
    horizonYears: Math.round(clamp(Number(merged.horizonYears), 1, 10)),
    oldModelAnnualKwhRef: Math.round(clamp(Number(merged.oldModelAnnualKwhRef), 200, 4500)),
    oldModelSource:
      merged.oldModelSource === 'official_historical' || merged.oldModelSource === 'user_kwh'
        ? merged.oldModelSource
        : 'estimated_default',
    oldModelLabel: merged.oldModelLabel ? String(merged.oldModelLabel).slice(0, 100) : undefined,
    oldModelResaleBrl: Math.round(clamp(Number(merged.oldModelResaleBrl), 0, 4000)),
    installmentsCount: installmentsAllowed,
    installmentInterestMonthlyPct: round2(clamp(Number(merged.installmentInterestMonthlyPct), 0, 10)),
    userPriceOverrides: cleanOverrides,
    pinnedModelIds: cleanPinned,
  };
}

export function isVoltageCompatible(
  modelVoltage: VoltageType | string,
  requiredVoltage: 'all' | '127V' | '220V'
): boolean {
  if (requiredVoltage === 'all') return true;
  const v = String(modelVoltage).toLowerCase();
  if (v.includes('127-220') || v.includes('bivolt')) return true;
  if (requiredVoltage === '127V') return v.startsWith('127');
  if (requiredVoltage === '220V') return v.startsWith('220');
  return false;
}

export function areModelsComparable(a: AcModelRecord, b: AcModelRecord): boolean {
  const bucketA = a.btu_bucket ?? inferBtuBucketFromNumber(a.capacidade_btu);
  const bucketB = b.btu_bucket ?? inferBtuBucketFromNumber(b.capacidade_btu);
  if (bucketA !== bucketB) return false;
  if ((a.tipo_equipamento ?? 'Split Hi-Wall') !== (b.tipo_equipamento ?? 'Split Hi-Wall')) {
    return false;
  }
  return a.eficiencia_inmetro.base_horas_ano === b.eficiencia_inmetro.base_horas_ano;
}

export function filterCompatibleModels(
  models: AcModelRecord[],
  filters: CatalogFilters
): AcModelRecord[] {
  return models.filter((m) => {
    const mBucket = m.btu_bucket ?? inferBtuBucketFromNumber(m.capacidade_btu);
    if (mBucket !== filters.btuBucket) return false;

    const mVolt = m.tensao_norm ?? (m.tensao_v.startsWith('127') ? '127V' : '220V');
    if (!isVoltageCompatible(mVolt, filters.voltage)) return false;

    const mCycle = /quente/i.test(m.ciclo) ? 'Quente/Frio' : 'Frio';
    if (filters.cycle !== 'all' && mCycle !== filters.cycle) return false;

    const mTech = m.tecnologia_norm ?? (/vari|inverter/i.test(m.tecnologia) ? 'Inverter' : 'Fixa');
    if (filters.technology !== 'all' && mTech !== filters.technology) return false;

    return true;
  });
}

export function isPriceStale(
  verificationDateIso: string,
  referenceDateIso = '2026-11-28'
): boolean {
  const verified = Date.parse(verificationDateIso);
  const ref = Date.parse(referenceDateIso);
  if (!Number.isFinite(verified) || !Number.isFinite(ref)) return false;
  const diffDays = (ref - verified) / (1000 * 60 * 60 * 24);
  return diffDays > PRICE_STALE_DAYS;
}

export function computeActiveMonthHours(profile: UsageProfile): number {
  return round2(profile.hoursPerDay * profile.daysPerMonth);
}

export function computeAnnualHours(profile: UsageProfile): number {
  return round2(profile.hoursPerDay * profile.daysPerMonth * profile.monthsPerYear);
}

export function computeSensitivityKwh(
  inmetroAnnualKwh: number,
  hoursInPeriod: number
): SensitivityBand {
  const ratio = hoursInPeriod / INMETRO_REFERENCE_HOURS;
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
  if (!model.garantia?.condicoes) return false;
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
  const activeMonthHours = computeActiveMonthHours(profile);
  const annualHours = computeAnnualHours(profile);
  const activeMonthKwh = computeSensitivityKwh(profile.oldModelAnnualKwhRef, activeMonthHours);
  const activeMonthEnergy = multiplyBand(activeMonthKwh, profile.tariffBrlPerKwh);

  const kwh = computeSensitivityKwh(profile.oldModelAnnualKwhRef, annualHours);
  const annualEnergy = multiplyBand(kwh, profile.tariffBrlPerKwh);
  const annualizedMonthlyEnergy = multiplyBand(annualEnergy, 1 / 12);

  const maintenanceTotal = profile.annualMaintenanceBrl * profile.horizonYears;
  const tcoTotal: SensitivityBand = {
    inferior: round2(annualEnergy.inferior * profile.horizonYears + maintenanceTotal),
    base: round2(annualEnergy.base * profile.horizonYears + maintenanceTotal),
    superior: round2(annualEnergy.superior * profile.horizonYears + maintenanceTotal),
  };

  let confidenceNote: string;
  let label: string;
  if (profile.oldModelSource === 'official_historical') {
    label = profile.oldModelLabel || 'Equipamento antigo (registro oficial Inmetro)';
    confidenceNote =
      'Referência obtida do registro histórico oficial do PBE Inmetro (ciclo de 2.080h/ano). Ainda é uma estimativa laboratorial e não substitui medição real na tomada.';
  } else if (profile.oldModelSource === 'user_kwh') {
    label = profile.oldModelLabel || 'Equipamento atual (consumo informado por você)';
    confidenceNote =
      'Cálculo baseado no consumo anual (kWh/ano) informado manualmente por você.';
  } else {
    label = `Equipamento atual (estimativa padrão ${BTU_BUCKET_LABELS[profile.btuBucket]})`;
    confidenceNote = `Estimativa de baixa confiança para aparelho antigo sem etiqueta IDRS: utiliza referência editável (${profile.oldModelAnnualKwhRef} kWh/ano no ciclo de 2.080h).`;
  }

  return {
    annualHours,
    activeMonthHours,
    source: profile.oldModelSource,
    label,
    activeMonthKwh,
    activeMonthEnergyBrl: activeMonthEnergy,
    annualizedMonthlyEnergyBrl: annualizedMonthlyEnergy,
    estimatedAnnualKwh: kwh,
    estimatedAnnualEnergyBrl: annualEnergy,
    estimatedMonthlyEnergyBrl: annualizedMonthlyEnergy,
    tcoTotalBrl: tcoTotal,
    confidenceNote,
  };
}

export function evaluateCatalogModels(
  models: AcModelRecord[],
  rawProfile: Partial<UsageProfile>,
  referenceDateIso = '2026-11-28'
): { results: ModelTcoResult[]; keepCurrent: KeepCurrentResult | null; profile: UsageProfile } {
  const profile = sanitizeUsageProfile(rawProfile);
  const activeMonthHours = computeActiveMonthHours(profile);
  const annualHours = computeAnnualHours(profile);
  const keepCurrent = profile.mode === 'substituir' ? evaluateKeepCurrent(profile) : null;

  const baseResults: ModelTcoResult[] = models.map((model) => {
    const normative = evaluateNormativeStatus(
      model.eficiencia_inmetro.idrs_wh_wh,
      model.eficiencia_inmetro.classe
    );
    const accredited = requiresAccreditedInstaller(model);
    const installCostBrl =
      profile.baseInstallCostBrl + (accredited ? profile.accreditedInstallExtraBrl : 0);

    // Resolução explícita de preço (sem inventar preço para modelos técnicos!)
    const userOverride = profile.userPriceOverrides[model.id];
    let priceStatus: PriceStatus = 'unavailable';
    let baseProductPrice: number | null = null;

    if (Number.isFinite(userOverride) && userOverride > 0) {
      priceStatus = 'user';
      baseProductPrice = userOverride;
    } else if (model.preco_referencia_brl && model.preco_referencia_brl.ponto_simulacao > 0) {
      if (isPriceStale(model.preco_referencia_brl.data_verificacao, referenceDateIso)) {
        priceStatus = 'stale';
      } else if (model.preco_referencia_brl.precision === 'exact_model') {
        priceStatus = 'verified_exact';
      } else {
        priceStatus = 'line_estimate';
      }
      baseProductPrice = model.preco_referencia_brl.ponto_simulacao;
    }

    const activeMonthKwh = computeSensitivityKwh(
      model.eficiencia_inmetro.consumo_anual_kwh,
      activeMonthHours
    );
    const activeMonthEnergy = multiplyBand(activeMonthKwh, profile.tariffBrlPerKwh);

    const kwh = computeSensitivityKwh(model.eficiencia_inmetro.consumo_anual_kwh, annualHours);
    const annualEnergy = multiplyBand(kwh, profile.tariffBrlPerKwh);
    const annualizedMonthlyEnergy = multiplyBand(annualEnergy, 1 / 12);

    const coolingOnlyNote = /quente/i.test(model.ciclo)
      ? 'Modelo Quente/Frio: a estimativa de energia contempla exclusivamente o modo refrigeração (ciclo oficial PBE Inmetro).'
      : null;

    if (baseProductPrice === null) {
      return {
        model,
        normative,
        annualHours,
        activeMonthHours,
        priceStatus,
        effectiveProductPriceBrl: null,
        installCostBrl,
        requiresAccreditedForExtendedWarranty: accredited,
        initialOutlayBrl: null,
        activeMonthKwh,
        activeMonthEnergyBrl: activeMonthEnergy,
        annualizedMonthlyEnergyBrl: annualizedMonthlyEnergy,
        estimatedAnnualKwh: kwh,
        estimatedAnnualEnergyBrl: annualEnergy,
        estimatedMonthlyEnergyBrl: annualizedMonthlyEnergy,
        tcoTotalBrl: null,
        coolingOnlyNote,
        monthlyInstallmentBrl: null,
        totalInstallmentPriceBrl: null,
        duringInstallmentMonthlyTotalBrl: null,
        afterInstallmentMonthlyEnergyBrl: activeMonthEnergy.base,
        paybackYearsVsReference: null,
        annualSavingsVsReferenceBrl: null,
        activeMonthSavingsVsReferenceBrl: null,
        cumulativeSavingsVsReferenceBrl: null,
      };
    }

    const installment = computeInstallmentPayment(
      baseProductPrice,
      profile.installmentsCount,
      profile.installmentInterestMonthlyPct
    );
    const effectiveProductCost = installment ? installment.total : baseProductPrice;
    const initialOutlayBrl = round2(effectiveProductCost + installCostBrl);

    const maintenanceTotal = profile.annualMaintenanceBrl * profile.horizonYears;
    const tcoTotalBrl: SensitivityBand = {
      inferior: round2(initialOutlayBrl + annualEnergy.inferior * profile.horizonYears + maintenanceTotal),
      base: round2(initialOutlayBrl + annualEnergy.base * profile.horizonYears + maintenanceTotal),
      superior: round2(initialOutlayBrl + annualEnergy.superior * profile.horizonYears + maintenanceTotal),
    };

    const duringInstallmentMonthlyTotalBrl = installment
      ? round2(installment.monthly + activeMonthEnergy.base)
      : null;

    return {
      model,
      normative,
      annualHours,
      activeMonthHours,
      priceStatus,
      effectiveProductPriceBrl: baseProductPrice,
      installCostBrl,
      requiresAccreditedForExtendedWarranty: accredited,
      initialOutlayBrl,
      activeMonthKwh,
      activeMonthEnergyBrl: activeMonthEnergy,
      annualizedMonthlyEnergyBrl: annualizedMonthlyEnergy,
      estimatedAnnualKwh: kwh,
      estimatedAnnualEnergyBrl: annualEnergy,
      estimatedMonthlyEnergyBrl: annualizedMonthlyEnergy,
      tcoTotalBrl,
      coolingOnlyNote,
      monthlyInstallmentBrl: installment ? installment.monthly : null,
      totalInstallmentPriceBrl: installment ? installment.total : null,
      duringInstallmentMonthlyTotalBrl,
      afterInstallmentMonthlyEnergyBrl: activeMonthEnergy.base,
      paybackYearsVsReference: null,
      annualSavingsVsReferenceBrl: null,
      activeMonthSavingsVsReferenceBrl: null,
      cumulativeSavingsVsReferenceBrl: null,
    };
  });

  // Retorno e economias estimadas (mês de uso + anual + acumulado no horizonte)
  const priced = baseResults.filter((r) => r.initialOutlayBrl !== null && r.tcoTotalBrl !== null);

  if (profile.mode === 'substituir' && keepCurrent) {
    for (const r of baseResults) {
      const annualSavings: SensitivityBand = {
        inferior: round2(keepCurrent.estimatedAnnualEnergyBrl.inferior - r.estimatedAnnualEnergyBrl.inferior),
        base: round2(keepCurrent.estimatedAnnualEnergyBrl.base - r.estimatedAnnualEnergyBrl.base),
        superior: round2(keepCurrent.estimatedAnnualEnergyBrl.superior - r.estimatedAnnualEnergyBrl.superior),
      };
      const monthSavings: SensitivityBand = {
        inferior: round2(keepCurrent.activeMonthEnergyBrl.inferior - r.activeMonthEnergyBrl.inferior),
        base: round2(keepCurrent.activeMonthEnergyBrl.base - r.activeMonthEnergyBrl.base),
        superior: round2(keepCurrent.activeMonthEnergyBrl.superior - r.activeMonthEnergyBrl.superior),
      };
      r.annualSavingsVsReferenceBrl = annualSavings;
      r.activeMonthSavingsVsReferenceBrl = monthSavings;

      if (r.initialOutlayBrl !== null && r.tcoTotalBrl !== null) {
        const netCapex = round2(r.initialOutlayBrl - profile.oldModelResaleBrl);
        r.paybackYearsVsReference = computePaybackBand(netCapex, annualSavings);
        r.cumulativeSavingsVsReferenceBrl = {
          inferior: round2(keepCurrent.tcoTotalBrl.inferior - r.tcoTotalBrl.inferior),
          base: round2(keepCurrent.tcoTotalBrl.base - r.tcoTotalBrl.base),
          superior: round2(keepCurrent.tcoTotalBrl.superior - r.tcoTotalBrl.superior),
        };
      }
    }
  } else if (priced.length > 0) {
    const cheapest = [...priced].sort((a, b) => a.initialOutlayBrl! - b.initialOutlayBrl!)[0];
    for (const r of baseResults) {
      if (r.model.id === cheapest.model.id) continue;
      const annualSavings: SensitivityBand = {
        inferior: round2(cheapest.estimatedAnnualEnergyBrl.inferior - r.estimatedAnnualEnergyBrl.inferior),
        base: round2(cheapest.estimatedAnnualEnergyBrl.base - r.estimatedAnnualEnergyBrl.base),
        superior: round2(cheapest.estimatedAnnualEnergyBrl.superior - r.estimatedAnnualEnergyBrl.superior),
      };
      const monthSavings: SensitivityBand = {
        inferior: round2(cheapest.activeMonthEnergyBrl.inferior - r.activeMonthEnergyBrl.inferior),
        base: round2(cheapest.activeMonthEnergyBrl.base - r.activeMonthEnergyBrl.base),
        superior: round2(cheapest.activeMonthEnergyBrl.superior - r.activeMonthEnergyBrl.superior),
      };
      r.annualSavingsVsReferenceBrl = annualSavings;
      r.activeMonthSavingsVsReferenceBrl = monthSavings;

      if (r.initialOutlayBrl !== null && r.tcoTotalBrl !== null && cheapest.tcoTotalBrl !== null) {
        const deltaCapex = round2(r.initialOutlayBrl - cheapest.initialOutlayBrl!);
        r.paybackYearsVsReference = computePaybackBand(deltaCapex, annualSavings);
        r.cumulativeSavingsVsReferenceBrl = {
          inferior: round2(cheapest.tcoTotalBrl.inferior - r.tcoTotalBrl.inferior),
          base: round2(cheapest.tcoTotalBrl.base - r.tcoTotalBrl.base),
          superior: round2(cheapest.tcoTotalBrl.superior - r.tcoTotalBrl.superior),
        };
      }
    }
  } else if (baseResults.length > 1) {
    // Sem modelos com preço: calcula economia potencial de energia frente ao modelo de maior consumo do conjunto compatível
    const highestConsumption = [...baseResults].sort(
      (a, b) => b.model.eficiencia_inmetro.consumo_anual_kwh - a.model.eficiencia_inmetro.consumo_anual_kwh
    )[0];
    for (const r of baseResults) {
      if (r.model.id === highestConsumption.model.id) continue;
      r.annualSavingsVsReferenceBrl = {
        inferior: round2(highestConsumption.estimatedAnnualEnergyBrl.inferior - r.estimatedAnnualEnergyBrl.inferior),
        base: round2(highestConsumption.estimatedAnnualEnergyBrl.base - r.estimatedAnnualEnergyBrl.base),
        superior: round2(highestConsumption.estimatedAnnualEnergyBrl.superior - r.estimatedAnnualEnergyBrl.superior),
      };
      r.activeMonthSavingsVsReferenceBrl = {
        inferior: round2(highestConsumption.activeMonthEnergyBrl.inferior - r.activeMonthEnergyBrl.inferior),
        base: round2(highestConsumption.activeMonthEnergyBrl.base - r.activeMonthEnergyBrl.base),
        superior: round2(highestConsumption.activeMonthEnergyBrl.superior - r.activeMonthEnergyBrl.superior),
      };
    }
  }

  return { results: baseResults, keepCurrent, profile };
}
