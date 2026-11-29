import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AcModelRecord, HistoricalAcRecord, SearchIndexEntry } from '../src/domain/types';
import { evaluateNormativeStatus } from '../src/domain/normative';
import {
  DEFAULT_USAGE_PROFILE,
  INMETRO_REFERENCE_HOURS,
  areModelsComparable,
  computeInstallmentPayment,
  computePaybackBand,
  computeSensitivityKwh,
  evaluateCatalogModels,
  filterCompatibleModels,
  sanitizeUsageProfile,
} from '../src/domain/tcoEngine';
import { buildRecommendations } from '../src/domain/recommender';
import { searchCatalogIndex, searchHistoricalModels } from '../src/domain/search';
import {
  buildWhatsappSummary,
  parseQueryToProfile,
  serializeProfileToQuery,
} from '../src/domain/shareState';

const dataDir = path.resolve(process.cwd(), 'public', 'data', 'ac');
const models12k = JSON.parse(fs.readFileSync(path.join(dataDir, 'split-12k.json'), 'utf8')) as AcModelRecord[];
const models9k = JSON.parse(fs.readFileSync(path.join(dataDir, 'split-9k.json'), 'utf8')) as AcModelRecord[];
const models18k = JSON.parse(fs.readFileSync(path.join(dataDir, 'split-18k.json'), 'utf8')) as AcModelRecord[];
const searchIndex = JSON.parse(fs.readFileSync(path.join(dataDir, 'search-index.json'), 'utf8')) as SearchIndexEntry[];
const historical = JSON.parse(fs.readFileSync(path.join(dataDir, 'historical.json'), 'utf8')) as HistoricalAcRecord[];

const original8Ids = new Set([
  'daikin-ftkp12s5vl',
  'elgin-hjfi12c2wb',
  'lg-s3nq120akh0',
  'midea-42agvci12m5',
  'gree-gwc12atc-d6dna1bb',
  'samsung-ar12dyfaawknaz',
  'tcl-tac-12ctg2-inv',
  'philco-pac12fi',
]);
const original8Models = models12k.filter((m) => original8Ids.has(m.id));

describe('Regressão dos 8 modelos originais auditados (12.000 BTU)', () => {
  it('preserva integralmente os 8 modelos originais vigentes com preço comercial', () => {
    expect(original8Models).toHaveLength(8);
    for (const model of original8Models) {
      expect(model.registro_inmetro.status_registro).toBe('Ativo');
      expect(model.registro_inmetro.status_modelo).toBe('Incluido');
      expect(model.eficiencia_inmetro.base_horas_ano).toBe(INMETRO_REFERENCE_HOURS);
      expect(model.eficiencia_inmetro.idrs_wh_wh).toBeGreaterThan(0);
      expect(model.eficiencia_inmetro.consumo_anual_kwh).toBeGreaterThan(0);
    }
  });

  it('mantém consistência exata da demonstração da Home (Philco vs. Elgin no perfil padrão)', () => {
    const { results } = evaluateCatalogModels(original8Models, DEFAULT_USAGE_PROFILE);
    const philco = results.find((r) => r.model.id === 'philco-pac12fi')!;
    const elgin = results.find((r) => r.model.id === 'elgin-hjfi12c2wb')!;

    expect(philco.installCostBrl).toBe(700);
    expect(elgin.installCostBrl).toBe(750);
    expect(elgin.requiresAccreditedForExtendedWarranty).toBe(true);
    expect(Math.round(philco.tcoTotalBrl!.base)).toBe(6960);
    expect(Math.round(elgin.tcoTotalBrl!.base)).toBe(5253);
    expect(Math.round(philco.tcoTotalBrl!.base - elgin.tcoTotalBrl!.base)).toBe(1707);
  });
});

describe('Regras normativas — Portaria Inmetro nº 550/2026 (R01)', () => {
  it('classifica IDRS >= 7.00 como Classe A vigente sem divergência de transição', () => {
    const res = evaluateNormativeStatus(7.62, 'A');
    expect(res.currentRuleEquivalent).toBe('A');
    expect(res.hasTransitionDifference).toBe(false);
    expect(res.explanation).toContain('550/2026');
  });

  it('sinaliza transição legal para modelo 6.00 <= IDRS < 7.00 registrado como Classe A, sem usar "falsa Classe A"', () => {
    const res = evaluateNormativeStatus(6.0, 'A');
    expect(res.currentRuleEquivalent).toBe('B');
    expect(res.hasTransitionDifference).toBe(true);
    expect(res.explanation).toContain('31/12/2027');
    expect(res.explanation.toLowerCase()).not.toContain('falsa classe a');
  });

  it('isola modelos com IDRS < 6.00 sem recalcular letras C/D/E/F não verificadas', () => {
    const tcl = evaluateNormativeStatus(5.5, 'A');
    expect(tcl.currentRuleEquivalent).toBe('below_B_isolated');
    expect(tcl.hasTransitionDifference).toBe(true);
    expect(tcl.explanation).toContain('Anexo I');
  });
});

describe('Motor determinístico generalizado e preços opcionais (ADR-010)', () => {
  it('aplica proporcionalidade a 2.080h/ano e cenários 0.85 / 1.00 / 1.25', () => {
    const band = computeSensitivityKwh(400, 2080);
    expect(band).toEqual({ inferior: 340, base: 400, superior: 500 });
  });

  it('trata corretamente equipamentos sem preço sem inventar custo de aquisição e calcula economia potencial de energia', () => {
    const unpricedSample = models9k.filter((m) => m.preco_referencia_brl === null).slice(0, 5);
    const bundle = buildRecommendations(unpricedSample, { btuBucket: '9k' });
    expect(bundle.hasPricedAlternatives).toBe(false);
    expect(bundle.pricedCount).toBe(0);
    expect(bundle.totalCompatibleCount).toBe(5);
    expect(bundle.pricedResults).toHaveLength(0);
    expect(bundle.unpricedResults).toHaveLength(5);
    for (const r of bundle.unpricedResults) {
      expect(r.priceStatus).toBe('unavailable');
      expect(r.tcoTotalBrl).toBeNull();
      expect(r.initialOutlayBrl).toBeNull();
      expect(r.activeMonthEnergyBrl.base).toBeGreaterThan(0);
    }
    // O modelo mais eficiente sem preço deve ter economia mensal positiva frente ao de maior consumo
    expect(bundle.unpricedResults[0].activeMonthSavingsVsReferenceBrl?.base ?? 0).toBeGreaterThanOrEqual(0);
  });

  it('calcula TCO imediatamente quando o consumidor informa o preço de um modelo sem preço cadastrado', () => {
    const unpricedSample = models9k.filter((m) => m.preco_referencia_brl === null).slice(0, 5);
    const target = unpricedSample[0];
    const bundle = buildRecommendations(unpricedSample, {
      btuBucket: '9k',
      userPriceOverrides: { [target.id]: 1950 },
    });
    expect(bundle.hasPricedAlternatives).toBe(true);
    expect(bundle.pricedCount).toBe(1);
    expect(bundle.pricedResults).toHaveLength(1);
    expect(bundle.pricedResults[0].priceStatus).toBe('user');
    expect(bundle.pricedResults[0].effectiveProductPriceBrl).toBe(1950);
    expect(bundle.pricedResults[0].tcoTotalBrl!.base).toBeGreaterThan(1950);
  });

  it('diferencia exatamente mês de utilização, média anualizada e gasto anual (exemplo 382 kWh/ano)', () => {
    const elgin = original8Models.find((m) => m.id === 'elgin-hjfi12c2wb')!;
    const { results } = evaluateCatalogModels([elgin], {
      hoursPerDay: 8,
      daysPerMonth: 25,
      monthsPerYear: 9,
      tariffBrlPerKwh: 1.0,
    });
    const r = results[0];
    // Exemplo oficial da Seção 3:
    expect(r.activeMonthKwh.base).toBeCloseTo(36.73, 2);
    expect(r.activeMonthEnergyBrl.base).toBeCloseTo(36.73, 2);
    expect(r.estimatedAnnualEnergyBrl.base).toBeCloseTo(330.58, 2);
    expect(r.annualizedMonthlyEnergyBrl.base).toBeCloseTo(27.55, 2);

    // 12 meses de uso: mês de uso === média anualizada
    const fullYear = evaluateCatalogModels([elgin], {
      hoursPerDay: 8,
      daysPerMonth: 25,
      monthsPerYear: 12,
      tariffBrlPerKwh: 1.0,
    }).results[0];
    expect(fullYear.activeMonthEnergyBrl.base).toBeCloseTo(fullYear.annualizedMonthlyEnergyBrl.base, 1);

    // Uso sazonal (4 meses): mês de uso inalterado, média anualizada = 1/3 do mês de uso
    const seasonal = evaluateCatalogModels([elgin], {
      hoursPerDay: 8,
      daysPerMonth: 25,
      monthsPerYear: 4,
      tariffBrlPerKwh: 1.0,
    }).results[0];
    expect(seasonal.activeMonthEnergyBrl.base).toBeCloseTo(36.73, 2);
    expect(seasonal.annualizedMonthlyEnergyBrl.base).toBeCloseTo(36.73 / 3, 1);

    // Alteração de tarifa (2x) e horizonte (10 anos)
    const doubleTariff10y = evaluateCatalogModels([elgin], {
      hoursPerDay: 8,
      daysPerMonth: 25,
      monthsPerYear: 9,
      tariffBrlPerKwh: 2.0,
      horizonYears: 10,
    }).results[0];
    expect(doubleTariff10y.activeMonthEnergyBrl.base).toBeCloseTo(36.73 * 2, 1);
    expect(doubleTariff10y.tcoTotalBrl!.base).toBeGreaterThan(r.tcoTotalBrl!.base);
  });

  it('diferencia exatamente procedência de preço (verified_exact vs line_estimate) e impede recomendação categórica por estimativa', () => {
    const bundle12k = buildRecommendations(models12k, { btuBucket: '12k' });
    expect(bundle12k.exactVerifiedCount).toBe(7);
    expect(bundle12k.lineEstimateCount).toBe(5);
    expect(bundle12k.priceQualityWarning).toContain('estimativa');

    // O vencedor categórico em 12k deve ser um modelo verified_exact (ex.: Elgin), NUNCA o Hisense (line_estimate)!
    expect(bundle12k.highlights[0].modelResult?.priceStatus).toBe('verified_exact');
    expect(bundle12k.highlights[0].modelResult?.model.id).toBe('elgin-hjfi12c2wb');
    // O Hisense aparece apenas como "Potencial econômico (estimativa)"
    const hisenseCard = bundle12k.highlights.find((h) => h.modelResult?.model.marca === 'Hisense');
    expect(hisenseCard?.tag).toContain('Potencial econômico');
  });

  it('expõe explicitamente o universo de cobertura parcial no ranking financeiro', () => {
    const bundle12k = buildRecommendations(models12k, { btuBucket: '12k' });
    expect(bundle12k.pricedCount).toBe(12);
    expect(bundle12k.totalCompatibleCount).toBe(models12k.length);
    expect(bundle12k.pricedCount).toBeLessThan(bundle12k.totalCompatibleCount);

    const summary = buildWhatsappSummary(bundle12k, DEFAULT_USAGE_PROFILE, 'https://criterio.exemplo.br/x');
    expect(summary).toContain('/mês de uso');
    expect(summary).toContain('média anualizada');
  });

  it('identifica preço de referência desatualizado (> 30 dias)', () => {
    const { results } = evaluateCatalogModels(original8Models, DEFAULT_USAGE_PROFILE, '2027-02-15');
    expect(results[0].priceStatus).toBe('stale');
  });

  it('trata caso limite de 0 horas/dia e parcelamento separado de energia (R03)', () => {
    const { results } = evaluateCatalogModels(original8Models, { hoursPerDay: 0 });
    expect(results[0].estimatedMonthlyEnergyBrl.base).toBe(0);
    expect(results[0].paybackYearsVsReference).toBeNull();

    const p10 = computeInstallmentPayment(2100, 10, 0);
    expect(p10).toEqual({ monthly: 210, total: 2100 });
    expect(computePaybackBand(1000, { inferior: 200, base: 250, superior: 400 })).toEqual({
      inferior: 2.5,
      base: 4,
      superior: 5,
    });
  });

  it('emite nota de modo exclusivamente refrigeração para modelos Quente/Frio', () => {
    const qf = models12k.find((m) => m.ciclo === 'Quente/Frio')!;
    const { results } = evaluateCatalogModels([qf], { btuBucket: '12k' });
    expect(results[0].coolingOnlyNote).toContain('exclusivamente o modo refrigeração');
  });
});

describe('Compatibilidade estrita, filtros e ausência de resultados', () => {
  it('bloqueia comparação equivalente entre capacidades diferentes (9k vs 18k)', () => {
    expect(areModelsComparable(models9k[0], models18k[0])).toBe(false);
    expect(areModelsComparable(models9k[0], models9k[1])).toBe(true);
  });

  it('aplica filtros de capacidade, tensão (incluindo Bivolt), ciclo e tecnologia', () => {
    const only127 = filterCompatibleModels(models12k, {
      btuBucket: '12k',
      voltage: '127V',
      cycle: 'all',
      technology: 'all',
    });
    expect(only127.length).toBeGreaterThan(0);
    for (const m of only127) {
      expect(['127V', '127-220V']).toContain(m.tensao_norm);
    }

    const onlyQf = filterCompatibleModels(models12k, {
      btuBucket: '12k',
      voltage: 'all',
      cycle: 'Quente/Frio',
      technology: 'Inverter',
    });
    expect(onlyQf.length).toBeGreaterThan(0);
    for (const m of onlyQf) {
      expect(m.ciclo).toBe('Quente/Frio');
      expect(m.tecnologia_norm).toBe('Inverter');
    }
  });

  it('trata ausência de resultados sem lançar exceções', () => {
    // 18.000 BTU não possui modelos 127V na base oficial
    const bundle = buildRecommendations(models18k, {
      btuBucket: '18k',
      voltageFilter: '127V',
    });
    expect(bundle.allResults).toHaveLength(0);
    expect(bundle.highlights).toHaveLength(0);
    expect(bundle.headlineVerdict).toContain('Nenhum modelo encontrado');
  });
});

describe('Recomendador, estudos de caso e busca (técnica + histórica)', () => {
  it('recomenda manter aparelho atual em uso esporádico e trocar em uso intenso', () => {
    const keep = buildRecommendations(original8Models, {
      mode: 'substituir',
      btuBucket: '12k',
      hoursPerDay: 2,
      daysPerMonth: 15,
      monthsPerYear: 4,
      tariffBrlPerKwh: 1.0,
    });
    expect(keep.highlights[0].kind).toBe('keep_current');

    const replace = buildRecommendations(original8Models, {
      mode: 'substituir',
      btuBucket: '12k',
      hoursPerDay: 10,
      daysPerMonth: 30,
      monthsPerYear: 12,
      tariffBrlPerKwh: 1.1,
      oldModelAnnualKwhRef: 1000,
    });
    expect(replace.highlights[0].kind).toBe('model');
    expect(replace.highlights[0].modelResult?.paybackYearsVsReference).not.toBeNull();
  });

  it('realiza busca tolerante a hífens/espaços no índice completo e no histórico', () => {
    const matches = searchCatalogIndex(searchIndex, 'tac 12ctg2');
    expect(matches.some((m) => m.id === 'tcl-tac-12ctg2-inv')).toBe(true);

    const histMatches = searchHistoricalModels(historical, 'FTKP12Q5VL', '12k');
    expect(histMatches.length).toBeGreaterThan(0);
    expect(histMatches[0].codigo_evaporadora).toContain('FTKP12Q5VL');
  });
});

describe('URL compartilhável, retrocompatibilidade v1.0 e segurança contra fuzzing', () => {
  it('preserva compatibilidade com URLs de versão anterior (v=1.0) sinalizando versionMismatch', () => {
    const parsed = parseQueryToProfile('?v=1.0&modo=substituir&h=6&t=1.10&antigo=950');
    expect(parsed.versionMismatch).toBe(true);
    expect(parsed.profile.mode).toBe('substituir');
    expect(parsed.profile.btuBucket).toBe('12k');
    expect(parsed.profile.hoursPerDay).toBe(6);
    expect(parsed.profile.oldModelAnnualKwhRef).toBe(950);
  });

  it('faz round-trip completo com filtros BTU/tensão/ciclo/pins e sanitiza fuzzing XSS', () => {
    const custom = sanitizeUsageProfile({
      mode: 'novo',
      btuBucket: '18k',
      voltageFilter: '220V',
      cycleFilter: 'Quente/Frio',
      technologyFilter: 'Inverter',
      hoursPerDay: 9,
      pinnedModelIds: ['modelo-teste-1'],
    });
    const qs = serializeProfileToQuery(custom, true);
    const parsed = parseQueryToProfile(qs);
    expect(parsed.versionMismatch).toBe(false);
    expect(parsed.profile.btuBucket).toBe('18k');
    expect(parsed.profile.cycleFilter).toBe('Quente/Frio');
    expect(parsed.profile.pinnedModelIds).toEqual(['modelo-teste-1']);

    const fuzzed = parseQueryToProfile('?btu=<script>&h=99999&d=-10&t=999&pins=ok-1,bad<script>');
    expect(fuzzed.profile.btuBucket).toBe('12k');
    expect(fuzzed.profile.hoursPerDay).toBe(24);
    expect(fuzzed.profile.pinnedModelIds).toEqual(['ok-1']);

    const bundle = buildRecommendations(original8Models, DEFAULT_USAGE_PROFILE);
    const summary = buildWhatsappSummary(bundle, DEFAULT_USAGE_PROFILE, 'https://criterio.exemplo.br/x');
    expect(summary).toContain('2.080h/ano');
    expect(summary).toContain('não é medição real');
  });
});
