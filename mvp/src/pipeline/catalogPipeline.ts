import crypto from 'node:crypto';
import type {
  AcModelRecord,
  BtuBucket,
  CycleType,
  HistoricalAcRecord,
  SearchIndexEntry,
  TechnologyType,
  VoltageType,
} from '../domain/types';

export const PIPELINE_VERSION = '2.0.0';

export const REQUIRED_CSV_COLUMNS = [
  'Marca',
  'Modelo',
  'Status do Modelo',
  'Tipo',
  'Modelo Unidade Interna',
  'Modelo Unidade Externa',
  'Função',
  'Tensão (V)',
  'Rotação',
  'Fluido Refrigerante',
  'Capacidade de Refrigeração Nominal (Btu/h)',
  'Potência Consumida a 35 °C e em Carga Total (W)',
  'IDRS (Wh/Wh)',
  'Consumo Anual de Energia (kWh)',
  'Faixa de Classificação',
  'Status do Registro',
  'Número do Registro',
] as const;

export interface CommercialOverrideEntry {
  legacy_id?: string;
  match: {
    numero_registro: string;
    codigo_evaporadora: string;
    codigo_condensadora?: string;
  };
  nome_comercial?: string;
  garantia?: AcModelRecord['garantia'];
  preco_referencia_brl?: AcModelRecord['preco_referencia_brl'];
  observacoes?: string;
}

export interface CommercialOverridesFile {
  version: string;
  updated_at: string;
  notes?: string;
  overrides: CommercialOverrideEntry[];
}

export interface QuarantineRecord {
  rowIndex: number;
  reason:
    | 'incomplete_technical_data'
    | 'anomalous_official_data'
    | 'conflicting_revision'
    | 'unsupported_type';
  marca: string;
  modelo: string;
  numero_registro: string;
  details: string;
}

export interface CatalogQualityReport {
  pipeline_version: string;
  generated_at: string;
  source_checksum_sha256: string;
  total_csv_rows: number;
  total_vigente_rows: number;
  split_hi_wall_vigente_valid: number;
  split_hi_wall_unique_exported: number;
  exact_duplicates_removed: number;
  conflicting_revisions_quarantined: number;
  incomplete_vigentes_quarantined: number;
  anomalous_vigentes_quarantined: number;
  historical_records_exported: number;
  commercial_overrides_matched: number;
  commercial_overrides_unmatched: string[];
  by_btu_bucket: Record<string, number>;
  by_cycle: Record<string, number>;
  by_voltage: Record<string, number>;
  by_technology: Record<string, number>;
  diff_vs_previous?: {
    added: number;
    removed: number;
    unchanged: number;
  };
}

export interface PipelineOutput {
  partitions: Record<BtuBucket, AcModelRecord[]>;
  searchIndex: SearchIndexEntry[];
  historical: HistoricalAcRecord[];
  quarantine: QuarantineRecord[];
  report: CatalogQualityReport;
}

export class SchemaValidationError extends Error {
  missingColumns: string[];
  constructor(missingColumns: string[]) {
    super(`Esquema CSV inválido — colunas obrigatórias ausentes: ${missingColumns.join(', ')}`);
    this.name = 'SchemaValidationError';
    this.missingColumns = missingColumns;
  }
}

export function computeSha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseAndValidateCsv(rawCsv: string): Array<Record<string, string>> {
  const lines = rawCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new SchemaValidationError(['CSV vazio ou sem linhas de dados']);
  }

  const header = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const missing = REQUIRED_CSV_COLUMNS.filter((col) => !header.includes(col));
  if (missing.length > 0) {
    throw new SchemaValidationError(missing);
  }

  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const obj: Record<string, string> = {};
    for (let i = 0; i < header.length; i++) {
      obj[header[i]] = cols[i] ?? '';
    }
    return obj;
  });
}

function parsePtNumber(raw: string): number {
  if (!raw) return NaN;
  const cleaned = raw.trim().replace(/\s+/g, '');
  // Se tiver ponto e vírgula, ponto é milhar (ex.: 12.000,5)
  if (cleaned.includes('.') && cleaned.includes(',')) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'));
  }
  // Se for milhar puro como "12.000" (3 dígitos após ponto)
  if (/^\d{1,3}\.\d{3}$/.test(cleaned)) {
    return Number(cleaned.replace('.', ''));
  }
  return Number(cleaned);
}

const BRAND_DISPLAY_MAP: Record<string, string> = {
  LG: 'LG',
  TCL: 'TCL',
  HQ: 'HQ',
  EOS: 'EOS',
  VIX: 'VIX',
  VG: 'VG',
  PSG: 'PSG',
  DAIKIN: 'Daikin',
  SAMSUNG: 'Samsung',
  PHILCO: 'Philco',
  GREE: 'Gree',
  ELGIN: 'Elgin',
  MIDEA: 'Midea',
  'SPRINGER MIDEA': 'Springer Midea',
  CARRIER: 'Carrier',
  HISENSE: 'Hisense',
  AGRATTO: 'Agratto',
  ELECTROLUX: 'Electrolux',
  BRITÂNIA: 'Britânia',
  BRITANIA: 'Britânia',
  CONSUL: 'Consul',
  FUJITSU: 'Fujitsu',
  COMFEE: 'Comfee',
  HAIER: 'Haier',
  HITACHI: 'Hitachi',
};

export function normalizeBrand(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (BRAND_DISPLAY_MAP[upper]) return BRAND_DISPLAY_MAP[upper];
  return upper
    .toLowerCase()
    .replace(/(^|\s|-)\S/g, (c) => c.toUpperCase());
}

export function normalizeBtuBucket(btu: number): BtuBucket {
  if (btu <= 10500) return '9k';
  if (btu <= 14500) return '12k';
  if (btu <= 20500) return '18k';
  if (btu <= 26500) return '24k';
  return '30k-plus';
}

export function normalizeVoltage(raw: string): VoltageType {
  const s = raw.toLowerCase();
  if (s.includes('127-220') || s.includes('bivolt')) return '127-220V';
  if (s.startsWith('127')) return '127V';
  if (s.startsWith('220')) return '220V';
  return 'other';
}

export function normalizeCycle(raw: string): CycleType {
  return /quente/i.test(raw) ? 'Quente/Frio' : 'Frio';
}

export function normalizeTechnology(raw: string): TechnologyType {
  return /vari/i.test(raw) ? 'Inverter' : 'Fixa';
}

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function buildStableModelId(parts: {
  marca: string;
  numeroRegistro: string;
  evaporadora: string;
  condensadora: string;
  tensao: string;
  ciclo: string;
  btu: number;
}): string {
  const canonical = [
    parts.marca.trim().toUpperCase(),
    parts.numeroRegistro.trim().toUpperCase(),
    parts.evaporadora.trim().toUpperCase(),
    parts.condensadora.trim().toUpperCase(),
    parts.tensao.trim().toUpperCase(),
    parts.ciclo.trim().toUpperCase(),
    String(Math.round(parts.btu)),
  ].join('|');

  const hash = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex').slice(0, 8);
  const prefix = slugify(`${parts.marca}-${parts.evaporadora || 'ac'}`);
  return `${prefix}-${hash}`;
}

export function runCatalogPipeline(params: {
  rawCsv: string;
  overridesFile?: CommercialOverridesFile;
  dataVerificacao?: string;
  previousIds?: string[];
  fonteOrigem?: string;
}): PipelineOutput {
  const {
    rawCsv,
    overridesFile,
    dataVerificacao = '2026-11-28',
    previousIds,
    fonteOrigem = 'https://pbe.inmetro.gov.br/#/programas',
  } = params;

  const checksum = computeSha256(rawCsv);
  const rows = parseAndValidateCsv(rawCsv);

  const overrides = overridesFile?.overrides ?? [];
  const matchedOverrideIndices = new Set<number>();

  const findOverride = (
    reg: string,
    evap: string,
    cond: string,
    modelo: string
  ): CommercialOverrideEntry | undefined => {
    const regU = reg.trim().toUpperCase();
    const evapU = evap.trim().toUpperCase();
    const condU = cond.trim().toUpperCase();
    const modU = modelo.trim().toUpperCase();

    const idx = overrides.findIndex((o) => {
      const oReg = o.match.numero_registro.trim().toUpperCase();
      const oEvap = o.match.codigo_evaporadora.trim().toUpperCase();
      if (oReg !== regU) return false;
      const evapMatches = evapU === oEvap || modU === oEvap || modU.includes(oEvap);
      if (!evapMatches) return false;
      if (o.match.codigo_condensadora) {
        return condU === o.match.codigo_condensadora.trim().toUpperCase();
      }
      return true;
    });

    if (idx >= 0) {
      matchedOverrideIndices.add(idx);
      return overrides[idx];
    }
    return undefined;
  };

  const quarantine: QuarantineRecord[] = [];
  const historical: HistoricalAcRecord[] = [];
  const historicalSeen = new Set<string>();

  // Mapa de identidade técnica sem IDRS/kWh para detectar revisões conflitantes
  const identityMap = new Map<
    string,
    { record: AcModelRecord; idrs: number; kwh: number; rowIndex: number }
  >();
  const conflictedIdentities = new Set<string>();

  let totalVigenteRows = 0;
  let splitHiWallVigenteValid = 0;
  let exactDuplicatesRemoved = 0;

  rows.forEach((row, idx) => {
    const rowNumber = idx + 2; // linha real no CSV (header = 1)
    const statusReg = row['Status do Registro'].trim();
    const statusMod = row['Status do Modelo'].trim();
    const isVigente = statusReg === 'Ativo' && statusMod === 'Incluido';

    const marcaRaw = row['Marca'].trim();
    const modeloRaw = row['Modelo'].trim();
    const tipoRaw = row['Tipo'].trim();
    const evapRaw = row['Modelo Unidade Interna'].trim() || modeloRaw;
    const condRaw = row['Modelo Unidade Externa'].trim() || modeloRaw;
    const regNum = row['Número do Registro'].trim();
    const btu = Math.round(parsePtNumber(row['Capacidade de Refrigeração Nominal (Btu/h)']));
    const idrs = parsePtNumber(row['IDRS (Wh/Wh)']);
    const kwh = parsePtNumber(row['Consumo Anual de Energia (kWh)']);
    const pot35 = parsePtNumber(row['Potência Consumida a 35 °C e em Carga Total (W)']);
    const classe = row['Faixa de Classificação'].trim().toUpperCase();
    const tensaoRaw = row['Tensão (V)'].trim();
    const cicloRaw = row['Função'].trim();
    const rotacaoRaw = row['Rotação'].trim();
    const fluidoRaw = row['Fluido Refrigerante'].trim();

    const hasValidEnergy =
      Number.isFinite(idrs) && idrs > 0 && Number.isFinite(kwh) && kwh > 0 && Number.isFinite(btu) && btu > 0;

    if (!isVigente) {
      // Catálogo histórico para substituição (somente se tiver IDRS+kWh+BTU válidos)
      if (hasValidEnergy && (!tipoRaw || /hi[\s-]?wall/i.test(tipoRaw))) {
        const histKey = `${marcaRaw.toUpperCase()}|${regNum}|${evapRaw.toUpperCase()}|${btu}|${kwh}`;
        if (!historicalSeen.has(histKey)) {
          historicalSeen.add(histKey);
          const marca = normalizeBrand(marcaRaw);
          historical.push({
            id: `hist-${buildStableModelId({
              marca: marcaRaw,
              numeroRegistro: regNum,
              evaporadora: evapRaw,
              condensadora: condRaw,
              tensao: tensaoRaw || '220',
              ciclo: cicloRaw || 'Frio',
              btu,
            })}`,
            marca,
            modelo_pbe: modeloRaw || `${evapRaw} / ${condRaw}`,
            codigo_evaporadora: evapRaw,
            codigo_condensadora: condRaw,
            numero_registro: regNum,
            status_registro: statusReg,
            status_modelo: statusMod,
            capacidade_btu: btu,
            btu_bucket: normalizeBtuBucket(btu),
            tecnologia: normalizeTechnology(rotacaoRaw),
            ciclo: normalizeCycle(cicloRaw),
            idrs_wh_wh: idrs,
            consumo_anual_kwh: kwh,
            classe: classe || 'N/I',
          });
        }
      }
      return;
    }

    totalVigenteRows++;

    if (!hasValidEnergy) {
      quarantine.push({
        rowIndex: rowNumber,
        reason: 'incomplete_technical_data',
        marca: marcaRaw,
        modelo: modeloRaw,
        numero_registro: regNum,
        details: `Registro vigente sem IDRS (${row['IDRS (Wh/Wh)']}), kWh (${row['Consumo Anual de Energia (kWh)']}) ou BTU (${row['Capacidade de Refrigeração Nominal (Btu/h)']}) válidos.`,
      });
      return;
    }

    // Foco do catálogo principal: Split Hi-Wall residencial
    if (tipoRaw !== 'Split Hi-Wall') {
      return;
    }

    // Sanidade física contra anomalias na planilha oficial do Inmetro
    // (ex.: IDRS=55 por vírgula ausente ou consumo mensal ~40 kWh digitado na coluna anual de 2.080h)
    const minPlausibleAnnualKwh = btu <= 10500 ? 180 : btu <= 14500 ? 220 : btu <= 20500 ? 320 : 400;
    if (idrs < 2.0 || idrs > 12.0 || kwh < minPlausibleAnnualKwh) {
      quarantine.push({
        rowIndex: rowNumber,
        reason: 'anomalous_official_data',
        marca: marcaRaw,
        modelo: modeloRaw,
        numero_registro: regNum,
        details: `Valor fora da faixa física plausível no ciclo PBE 2.080h: IDRS=${idrs} Wh/Wh, consumo=${kwh} kWh/ano para ${btu} BTU/h.`,
      });
      return;
    }

    splitHiWallVigenteValid++;

    const marca = normalizeBrand(marcaRaw);
    const voltageNorm = normalizeVoltage(tensaoRaw);
    const cycleNorm = normalizeCycle(cicloRaw);
    const techNorm = normalizeTechnology(rotacaoRaw);
    const btuBucket = normalizeBtuBucket(btu);

    const identityKey = [
      marcaRaw.toUpperCase(),
      regNum.toUpperCase(),
      evapRaw.toUpperCase(),
      condRaw.toUpperCase(),
      voltageNorm,
      cycleNorm,
      String(btu),
    ].join('|');

    if (conflictedIdentities.has(identityKey)) {
      quarantine.push({
        rowIndex: rowNumber,
        reason: 'conflicting_revision',
        marca: marcaRaw,
        modelo: modeloRaw,
        numero_registro: regNum,
        details: `Linha adicional para identidade técnica já marcada como conflitante (${identityKey}).`,
      });
      return;
    }

    const existing = identityMap.get(identityKey);
    if (existing) {
      const sameEnergy = Math.abs(existing.idrs - idrs) < 0.001 && Math.abs(existing.kwh - kwh) < 0.01;
      if (sameEnergy) {
        exactDuplicatesRemoved++;
        return;
      }
      // Conflito real de revisão: remove da lista exportada e coloca ambos em quarentena!
      identityMap.delete(identityKey);
      conflictedIdentities.add(identityKey);
      quarantine.push({
        rowIndex: existing.rowIndex,
        reason: 'conflicting_revision',
        marca: marcaRaw,
        modelo: modeloRaw,
        numero_registro: regNum,
        details: `Conflito energético para mesma chave técnica: linha ${existing.rowIndex} (IDRS ${existing.idrs}, ${existing.kwh} kWh) vs linha ${rowNumber} (IDRS ${idrs}, ${kwh} kWh).`,
      });
      quarantine.push({
        rowIndex: rowNumber,
        reason: 'conflicting_revision',
        marca: marcaRaw,
        modelo: modeloRaw,
        numero_registro: regNum,
        details: `Conflito energético para mesma chave técnica (par da linha ${existing.rowIndex}).`,
      });
      return;
    }

    const override = findOverride(regNum, evapRaw, condRaw, modeloRaw);
    const stableId =
      override?.legacy_id ??
      buildStableModelId({
        marca: marcaRaw,
        numeroRegistro: regNum,
        evaporadora: evapRaw,
        condensadora: condRaw,
        tensao: voltageNorm,
        ciclo: cycleNorm,
        btu,
      });

    const record: AcModelRecord = {
      id: stableId,
      marca,
      nome_comercial: override?.nome_comercial ?? `${marca} ${evapRaw}`,
      modelo_pbe: modeloRaw || `${evapRaw} / ${condRaw}`,
      codigo_evaporadora: evapRaw,
      codigo_condensadora: condRaw,
      tipo_equipamento: tipoRaw,
      registro_inmetro: {
        numero: regNum,
        status_registro: statusReg,
        status_modelo: statusMod,
        url_origem: fonteOrigem,
        data_verificacao: dataVerificacao,
      },
      capacidade_btu: btu,
      btu_bucket: btuBucket,
      ciclo: cycleNorm,
      tecnologia: rotacaoRaw || (techNorm === 'Inverter' ? 'Velocidade Variável' : 'Velocidade Fixa'),
      tecnologia_norm: techNorm,
      fluido_refrigerante: fluidoRaw || 'N/I',
      tensao_v: tensaoRaw || 'N/I',
      tensao_norm: voltageNorm,
      eficiencia_inmetro: {
        idrs_wh_wh: idrs,
        consumo_anual_kwh: kwh,
        classe: classe || 'N/I',
        potencia_35c_carga_total_w: Number.isFinite(pot35) ? pot35 : 0,
        base_horas_ano: 2080,
        origem: `CSV oficial PBE Inmetro (${dataVerificacao})`,
      },
      ruido_db: {
        evaporadora_min: null,
        evaporadora_max: null,
        condensadora: null,
        tipo_medicao: 'Não informado na tabela oficial do PBE Inmetro',
        origem: null,
      },
      garantia: override?.garantia ?? null,
      preco_referencia_brl: override?.preco_referencia_brl ?? null,
      informacoes_ausentes_ou_conflitantes:
        override?.observacoes ??
        'Registro técnico oficial PBE Inmetro sem preço comercial cadastrado; informe o preço visto na loja para calcular o custo total.',
    };

    identityMap.set(identityKey, { record, idrs, kwh, rowIndex: rowNumber });
  });

  const allModels = [...identityMap.values()]
    .map((x) => x.record)
    .sort((a, b) => {
      // Modelos com preço comercial primeiro, depois menor consumo PBE
      const aHas = a.preco_referencia_brl ? 0 : 1;
      const bHas = b.preco_referencia_brl ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      return a.eficiencia_inmetro.consumo_anual_kwh - b.eficiencia_inmetro.consumo_anual_kwh;
    });

  const partitions: Record<BtuBucket, AcModelRecord[]> = {
    '9k': [],
    '12k': [],
    '18k': [],
    '24k': [],
    '30k-plus': [],
  };

  const byBtu: Record<string, number> = {};
  const byCycle: Record<string, number> = {};
  const byVoltage: Record<string, number> = {};
  const byTech: Record<string, number> = {};

  for (const m of allModels) {
    partitions[m.btu_bucket].push(m);
    byBtu[m.btu_bucket] = (byBtu[m.btu_bucket] || 0) + 1;
    byCycle[m.ciclo] = (byCycle[m.ciclo] || 0) + 1;
    byVoltage[m.tensao_norm] = (byVoltage[m.tensao_norm] || 0) + 1;
    byTech[m.tecnologia_norm] = (byTech[m.tecnologia_norm] || 0) + 1;
  }

  const searchIndex: SearchIndexEntry[] = allModels.map((m) => ({
    id: m.id,
    marca: m.marca,
    nome_comercial: m.nome_comercial,
    codigo_evaporadora: m.codigo_evaporadora,
    codigo_condensadora: m.codigo_condensadora,
    btu_bucket: m.btu_bucket,
    capacidade_btu: m.capacidade_btu,
    ciclo: (m.ciclo === 'Quente/Frio' ? 'Quente/Frio' : 'Frio') as CycleType,
    tensao_norm: m.tensao_norm,
    tecnologia_norm: m.tecnologia_norm,
    idrs: m.eficiencia_inmetro.idrs_wh_wh,
    kwh: m.eficiencia_inmetro.consumo_anual_kwh,
    has_price: Boolean(m.preco_referencia_brl),
  }));

  const unmatchedOverrides = overrides
    .map((o, idx) => (matchedOverrideIndices.has(idx) ? null : o.legacy_id ?? o.match.codigo_evaporadora))
    .filter((v): v is string => v !== null);

  let diff: CatalogQualityReport['diff_vs_previous'];
  if (previousIds) {
    const prevSet = new Set(previousIds);
    const currSet = new Set(allModels.map((m) => m.id));
    let added = 0;
    let unchanged = 0;
    for (const id of currSet) {
      if (prevSet.has(id)) unchanged++;
      else added++;
    }
    let removed = 0;
    for (const id of prevSet) {
      if (!currSet.has(id)) removed++;
    }
    diff = { added, removed, unchanged };
  }

  const report: CatalogQualityReport = {
    pipeline_version: PIPELINE_VERSION,
    generated_at: new Date().toISOString(),
    source_checksum_sha256: checksum,
    total_csv_rows: rows.length,
    total_vigente_rows: totalVigenteRows,
    split_hi_wall_vigente_valid: splitHiWallVigenteValid,
    split_hi_wall_unique_exported: allModels.length,
    exact_duplicates_removed: exactDuplicatesRemoved,
    conflicting_revisions_quarantined: quarantine.filter((q) => q.reason === 'conflicting_revision').length,
    incomplete_vigentes_quarantined: quarantine.filter((q) => q.reason === 'incomplete_technical_data').length,
    anomalous_vigentes_quarantined: quarantine.filter((q) => q.reason === 'anomalous_official_data').length,
    historical_records_exported: historical.length,
    commercial_overrides_matched: matchedOverrideIndices.size,
    commercial_overrides_unmatched: unmatchedOverrides,
    by_btu_bucket: byBtu,
    by_cycle: byCycle,
    by_voltage: byVoltage,
    by_technology: byTech,
    ...(diff ? { diff_vs_previous: diff } : {}),
  };

  return {
    partitions,
    searchIndex,
    historical,
    quarantine,
    report,
  };
}
