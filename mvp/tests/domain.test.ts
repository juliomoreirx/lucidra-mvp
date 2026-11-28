import { describe, expect, it } from 'vitest';
import catalogRaw from '../src/data/ac_12k.json';
import type { AcCatalog } from '../src/domain/types';
import { evaluateNormativeStatus } from '../src/domain/normative';
import {
  DEFAULT_USAGE_PROFILE,
  INMETRO_REFERENCE_HOURS,
  computeInstallmentPayment,
  computePaybackBand,
  computeSensitivityKwh,
  evaluateCatalogModels,
  sanitizeUsageProfile,
} from '../src/domain/tcoEngine';
import { buildRecommendations } from '../src/domain/recommender';
import {
  buildWhatsappSummary,
  parseQueryToProfile,
  serializeProfileToQuery,
} from '../src/domain/shareState';

const catalog = catalogRaw as unknown as AcCatalog;

describe('Catálogo auditado (ac_12k.json) — integridade de dados', () => {
  it('contém exatamente 8 modelos vigentes (Ativo + Incluido)', () => {
    expect(catalog.modelos).toHaveLength(8);
    for (const model of catalog.modelos) {
      expect(model.registro_inmetro.status_registro).toBe('Ativo');
      expect(model.registro_inmetro.status_modelo).toBe('Incluido');
      expect(model.eficiencia_inmetro.base_horas_ano).toBe(INMETRO_REFERENCE_HOURS);
      expect(model.eficiencia_inmetro.idrs_wh_wh).toBeGreaterThan(0);
      expect(model.eficiencia_inmetro.consumo_anual_kwh).toBeGreaterThan(0);
    }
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

    const philco = evaluateNormativeStatus(3.14, 'F');
    expect(philco.currentRuleEquivalent).toBe('below_B_isolated');
    expect(philco.hasTransitionDifference).toBe(false);
  });
});

describe('Motor determinístico de TCO (tcoEngine)', () => {
  it('aplica proporcionalidade a 2.080h/ano e fatores de sensibilidade 0.85 / 1.00 / 1.25', () => {
    const band = computeSensitivityKwh(400, 2080);
    expect(band.inferior).toBe(340);
    expect(band.base).toBe(400);
    expect(band.superior).toBe(500);
  });

  it('trata corretamente o caso limite de 0 horas/dia', () => {
    const { results } = evaluateCatalogModels(catalog.modelos, {
      mode: 'novo',
      hoursPerDay: 0,
    });
    for (const r of results) {
      expect(r.annualHours).toBe(0);
      expect(r.estimatedAnnualKwh.base).toBe(0);
      expect(r.estimatedMonthlyEnergyBrl.base).toBe(0);
      expect(r.paybackYearsVsReference).toBeNull();
    }
  });

  it('calcula parcelamento separado da energia permanente (R03)', () => {
    const p10 = computeInstallmentPayment(2100, 10, 0);
    expect(p10).toEqual({ monthly: 210, total: 2100 });

    const p12Interest = computeInstallmentPayment(2000, 12, 2);
    expect(p12Interest).not.toBeNull();
    expect(p12Interest!.total).toBeGreaterThan(2000);

    const { results } = evaluateCatalogModels(catalog.modelos, {
      mode: 'novo',
      installmentsCount: 10,
      installmentInterestMonthlyPct: 0,
    });
    const sample = results[0];
    expect(sample.monthlyInstallmentBrl).not.toBeNull();
    expect(sample.duringInstallmentMonthlyTotalBrl).toBeCloseTo(
      sample.monthlyInstallmentBrl! + sample.afterInstallmentMonthlyEnergyBrl,
      1
    );
  });

  it('inverte corretamente a banda de payback (maior economia = menor prazo)', () => {
    const pb = computePaybackBand(1000, { inferior: 200, base: 250, superior: 400 });
    expect(pb).toEqual({ inferior: 2.5, base: 4, superior: 5 });
  });
});

describe('Recomendador e Estudos de Caso Reprodutíveis (R04)', () => {
  it('limita destaques a no máximo 3 cards em Compra Nova', () => {
    const bundle = buildRecommendations(catalog.modelos, DEFAULT_USAGE_PROFILE);
    expect(bundle.highlights.length).toBeGreaterThanOrEqual(1);
    expect(bundle.highlights.length).toBeLessThanOrEqual(3);
    expect(bundle.allResults).toHaveLength(8);
  });

  it('recomenda manter o aparelho atual em uso esporádico (120 h/ano)', () => {
    const bundle = buildRecommendations(catalog.modelos, {
      mode: 'substituir',
      hoursPerDay: 2,
      daysPerMonth: 15,
      monthsPerYear: 4,
      tariffBrlPerKwh: 1.0,
    });
    expect(bundle.highlights[0].kind).toBe('keep_current');
    expect(bundle.headlineVerdict.toLowerCase()).toContain('manter');
  });

  it('recomenda substituição em uso intenso (3.600 h/ano) com prazo de retorno em faixa', () => {
    const bundle = buildRecommendations(catalog.modelos, {
      mode: 'substituir',
      hoursPerDay: 10,
      daysPerMonth: 30,
      monthsPerYear: 12,
      tariffBrlPerKwh: 1.1,
      oldModelAnnualKwhRef: 1000,
    });
    expect(bundle.highlights[0].kind).toBe('model');
    expect(bundle.highlights[0].modelResult?.paybackYearsVsReference).not.toBeNull();
  });

  it('emite aviso de zona de incerteza quando a decisão muda entre -15% e +25%', () => {
    // Uso intermediário onde manter vs trocar cruza dentro da faixa de sensibilidade
    const bundle = buildRecommendations(catalog.modelos, {
      mode: 'substituir',
      hoursPerDay: 6,
      daysPerMonth: 25,
      monthsPerYear: 12,
      tariffBrlPerKwh: 1.0,
      oldModelAnnualKwhRef: 920,
      horizonYears: 5,
    });
    expect(bundle.keepCurrent).not.toBeNull();
    // Verifica que a lógica de incerteza é consistente com os limites inferior/superior
    const best = bundle.allResults[0];
    const diff =
      (bundle.keepCurrent!.tcoTotalBrl.inferior <= best.tcoTotalBrl.inferior) !==
      (bundle.keepCurrent!.tcoTotalBrl.superior <= best.tcoTotalBrl.superior);
    expect(Boolean(bundle.uncertaintyWarning)).toBe(diff);
  });
});

describe('URL compartilhável, WhatsApp e segurança contra fuzzing (R02)', () => {
  it('faz round-trip completo de parâmetros sem incluir PII', () => {
    const custom = sanitizeUsageProfile({
      mode: 'substituir',
      hoursPerDay: 9,
      daysPerMonth: 28,
      monthsPerYear: 10,
      tariffBrlPerKwh: 1.15,
      baseInstallCostBrl: 850,
      horizonYears: 7,
      installmentsCount: 10,
      oldModelAnnualKwhRef: 950,
    });

    const qs = serializeProfileToQuery(custom, true);
    expect(qs).toContain('ref=share');
    expect(qs).not.toMatch(/email|cpf|nome|user|token/i);

    const parsed = parseQueryToProfile(qs);
    expect(parsed.fromShare).toBe(true);
    expect(parsed.versionMismatch).toBe(false);
    expect(parsed.profile.mode).toBe('substituir');
    expect(parsed.profile.hoursPerDay).toBe(9);
    expect(parsed.profile.tariffBrlPerKwh).toBe(1.15);
    expect(parsed.profile.installmentsCount).toBe(10);
    expect(parsed.profile.oldModelAnnualKwhRef).toBe(950);
  });

  it('detecta versionMismatch quando o parâmetro v difere da versão atual', () => {
    const parsed = parseQueryToProfile('?v=0.1&modo=novo&h=6');
    expect(parsed.versionMismatch).toBe(true);
    expect(parsed.profile.hoursPerDay).toBe(6);
  });

  it('sanitiza entradas maliciosas, NaN e limites extremos sem lançar exceções', () => {
    const parsed = parseQueryToProfile(
      '?modo=<script>alert(1)</script>&h=99999&d=-10&m=NaN&t=999&inst=-500&parc=99&juros=100'
    );
    expect(parsed.profile.mode).toBe('novo');
    expect(parsed.profile.hoursPerDay).toBe(24);
    expect(parsed.profile.daysPerMonth).toBe(1);
    expect(parsed.profile.monthsPerYear).toBe(DEFAULT_USAGE_PROFILE.monthsPerYear);
    expect(parsed.profile.tariffBrlPerKwh).toBe(3.5);
    expect(parsed.profile.baseInstallCostBrl).toBe(0);
    expect(parsed.profile.installmentsCount).toBe(1);
    expect(parsed.profile.installmentInterestMonthlyPct).toBe(10);
  });

  it('gera resumo copiável para WhatsApp com aviso metodológico e link', () => {
    const bundle = buildRecommendations(catalog.modelos, DEFAULT_USAGE_PROFILE);
    const summary = buildWhatsappSummary(
      bundle,
      DEFAULT_USAGE_PROFILE,
      'https://criterio.exemplo.br/ar-condicionado/custo-real?v=1.0&h=8'
    );
    expect(summary).toContain('2.080h/ano');
    expect(summary).toContain('não é medição real');
    expect(summary).toContain('https://criterio.exemplo.br/ar-condicionado/custo-real');
  });

  it('mantém consistência exata da demonstração da Home (Philco vs. Elgin no perfil padrão)', () => {
    const { results } = evaluateCatalogModels(catalog.modelos, DEFAULT_USAGE_PROFILE);
    const philco = results.find((r) => r.model.id === 'philco-pac12fi')!;
    const elgin = results.find((r) => r.model.id === 'elgin-hjfi12c2wb')!;

    // Instalação padrão 700 vs credenciada 750 no Elgin
    expect(philco.installCostBrl).toBe(700);
    expect(elgin.installCostBrl).toBe(750);
    expect(elgin.requiresAccreditedForExtendedWarranty).toBe(true);

    // Total em 5 anos = aparelho + instalação + energia 5a + manutenção 5a (750)
    expect(Math.round(philco.tcoTotalBrl.base)).toBe(6960);
    expect(Math.round(elgin.tcoTotalBrl.base)).toBe(5253);
    expect(Math.round(philco.tcoTotalBrl.base - elgin.tcoTotalBrl.base)).toBe(1707);
  });
});
