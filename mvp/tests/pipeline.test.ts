import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  REQUIRED_CSV_COLUMNS,
  SchemaValidationError,
  buildStableModelId,
  runCatalogPipeline,
  type CommercialOverridesFile,
} from '../src/pipeline/catalogPipeline';

const HEADER = REQUIRED_CSV_COLUMNS.join(',');

function makeRow(overrides: Partial<Record<(typeof REQUIRED_CSV_COLUMNS)[number], string>> = {}): string {
  const defaults: Record<(typeof REQUIRED_CSV_COLUMNS)[number], string> = {
    Marca: 'ELGIN',
    Modelo: 'HJFI12C2WB/HJFE12C2CB',
    'Status do Modelo': 'Incluido',
    Tipo: 'Split Hi-Wall',
    'Modelo Unidade Interna': 'HJFI12C2WB',
    'Modelo Unidade Externa': 'HJFE12C2CB',
    Função: 'Frio',
    'Tensão (V)': '220 (monofásico/bifásico)',
    Rotação: 'Velocidade Variável',
    'Fluido Refrigerante': 'R32',
    'Capacidade de Refrigeração Nominal (Btu/h)': '12000',
    'Potência Consumida a 35 °C e em Carga Total (W)': '1080',
    'IDRS (Wh/Wh)': '7,62',
    'Consumo Anual de Energia (kWh)': '382',
    'Faixa de Classificação': 'A',
    'Status do Registro': 'Ativo',
    'Número do Registro': '006724/2014',
  };
  const merged = { ...defaults, ...overrides };
  return REQUIRED_CSV_COLUMNS.map((c) => `"${merged[c]}"`).join(',');
}

describe('Pipeline determinístico de dados (catalogPipeline)', () => {
  it('rejeita CSV com alteração/ausência de colunas obrigatórias (SchemaValidationError)', () => {
    const badCsv = 'Marca,Modelo,IDRS\nELGIN,TEST,7.5';
    expect(() => runCatalogPipeline({ rawCsv: badCsv })).toThrow(SchemaValidationError);
  });

  it('remove duplicidades exatas e registra contagem no relatório', () => {
    const csv = [HEADER, makeRow(), makeRow()].join('\n');
    const out = runCatalogPipeline({ rawCsv: csv });
    expect(out.report.split_hi_wall_unique_exported).toBe(1);
    expect(out.report.exact_duplicates_removed).toBe(1);
  });

  it('envia registros vigentes incompletos para quarentena sem descartar silenciosamente', () => {
    const csv = [
      HEADER,
      makeRow(),
      makeRow({ 'Modelo Unidade Interna': 'SEMKWH', 'IDRS (Wh/Wh)': '', 'Consumo Anual de Energia (kWh)': '' }),
    ].join('\n');
    const out = runCatalogPipeline({ rawCsv: csv });
    expect(out.report.split_hi_wall_unique_exported).toBe(1);
    expect(out.report.incomplete_vigentes_quarantined).toBe(1);
    expect(out.quarantine.some((q) => q.reason === 'incomplete_technical_data')).toBe(true);
  });

  it('isola revisões conflitantes em quarentena sem calcular média artificial', () => {
    const csv = [
      HEADER,
      makeRow({ 'IDRS (Wh/Wh)': '7,62', 'Consumo Anual de Energia (kWh)': '382' }),
      makeRow({ 'IDRS (Wh/Wh)': '6,50', 'Consumo Anual de Energia (kWh)': '450' }),
    ].join('\n');
    const out = runCatalogPipeline({ rawCsv: csv });
    expect(out.report.split_hi_wall_unique_exported).toBe(0);
    expect(out.report.conflicting_revisions_quarantined).toBe(2);
    expect(out.quarantine.every((q) => q.reason === 'conflicting_revision')).toBe(true);
  });

  it('gera IDs estáveis e distintos para tensões, ciclos ou evaporadoras diferentes', () => {
    const id220 = buildStableModelId({
      marca: 'ELGIN',
      numeroRegistro: '006724/2014',
      evaporadora: 'HJFI12C2WB',
      condensadora: 'HJFE12C2CB',
      tensao: '220V',
      ciclo: 'Frio',
      btu: 12000,
    });
    const id220Repeat = buildStableModelId({
      marca: 'elgin',
      numeroRegistro: '006724/2014',
      evaporadora: 'hjfi12c2wb',
      condensadora: 'hjfe12c2cb',
      tensao: '220V',
      ciclo: 'Frio',
      btu: 12000,
    });
    const id127 = buildStableModelId({
      marca: 'ELGIN',
      numeroRegistro: '006724/2014',
      evaporadora: 'HJFI12C2WB',
      condensadora: 'HJFE12C2CB',
      tensao: '127V',
      ciclo: 'Frio',
      btu: 12000,
    });

    expect(id220).toBe(id220Repeat);
    expect(id220).not.toBe(id127);
  });

  it('preserva enriquecimentos comerciais e reporta overrides sem correspondência', () => {
    const csv = [HEADER, makeRow()].join('\n');
    const overridesFile: CommercialOverridesFile = {
      version: '1.0',
      updated_at: '2026-11-28',
      overrides: [
        {
          legacy_id: 'elgin-hjfi12c2wb',
          match: { numero_registro: '006724/2014', codigo_evaporadora: 'HJFI12C2WB' },
          nome_comercial: 'Elgin Eco Inverter II',
          preco_referencia_brl: {
            precision: 'exact_model',
            tipo_preco: 'Teste',
            faixa_min: 1900,
            faixa_max: 2400,
            ponto_simulacao: 2100,
            data_verificacao: '2026-11-28',
          },
        },
        {
          legacy_id: 'modelo-inexistente',
          match: { numero_registro: '999999/2099', codigo_evaporadora: 'NAOEXISTE' },
        },
      ],
    };

    const out = runCatalogPipeline({ rawCsv: csv, overridesFile });
    expect(out.partitions['12k'][0].id).toBe('elgin-hjfi12c2wb');
    expect(out.partitions['12k'][0].preco_referencia_brl?.ponto_simulacao).toBe(2100);
    expect(out.report.commercial_overrides_matched).toBe(1);
    expect(out.report.commercial_overrides_unmatched).toEqual(['modelo-inexistente']);
  });

  it('calcula diff de atualização de catálogo e separa registros históricos', () => {
    const csv = [
      HEADER,
      makeRow(),
      makeRow({
        'Status do Modelo': 'Excluido',
        'Modelo Unidade Interna': 'OLD-12K',
        'Consumo Anual de Energia (kWh)': '910',
      }),
    ].join('\n');
    const out = runCatalogPipeline({
      rawCsv: csv,
      previousIds: ['id-antigo-removido'],
    });
    expect(out.report.diff_vs_previous).toEqual({ added: 1, removed: 1, unchanged: 0 });
    expect(out.historical).toHaveLength(1);
    expect(out.historical[0].codigo_evaporadora).toBe('OLD-12K');
  });

  it('isola em quarentena anomalias físicas da planilha oficial (ex.: IDRS=55 ou kWh mensal digitado como anual)', () => {
    const csv = [
      HEADER,
      makeRow(),
      makeRow({ 'Modelo Unidade Interna': 'ANOMALO1', 'IDRS (Wh/Wh)': '55', 'Consumo Anual de Energia (kWh)': '39,6' }),
    ].join('\n');
    const out = runCatalogPipeline({ rawCsv: csv });
    expect(out.report.split_hi_wall_unique_exported).toBe(1);
    expect(out.report.anomalous_vigentes_quarantined).toBe(1);
    expect(out.quarantine.some((q) => q.reason === 'anomalous_official_data')).toBe(true);
  });

  it('valida o CSV oficial completo do Inmetro com 100% dos 42 overrides comerciais aplicados', () => {
    const csvPath = path.resolve(process.cwd(), '..', 'experimento_01', 'pbe_inmetro_condicionadores_ar.csv');
    const overridesPath = path.resolve(process.cwd(), 'src', 'data', 'commercial_overrides.json');
    const rawCsv = fs.readFileSync(csvPath, 'utf8');
    const overridesFile = JSON.parse(fs.readFileSync(overridesPath, 'utf8')) as CommercialOverridesFile;

    const out = runCatalogPipeline({ rawCsv, overridesFile });
    expect(out.report.split_hi_wall_unique_exported).toBeGreaterThan(1500);
    expect(out.report.historical_records_exported).toBe(479);
    expect(out.report.commercial_overrides_matched).toBe(42);
    expect(out.report.commercial_overrides_unmatched).toHaveLength(0);
    expect(out.report.anomalous_vigentes_quarantined).toBeGreaterThan(0);
    expect(out.partitions['9k'].length).toBeGreaterThan(300);
    expect(out.partitions['12k'].length).toBeGreaterThan(400);
    expect(out.partitions['18k'].length).toBeGreaterThan(250);
    expect(out.partitions['24k'].length).toBeGreaterThan(250);
  });
});
