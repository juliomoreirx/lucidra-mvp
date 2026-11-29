import type { BtuBucket, HistoricalAcRecord, SearchIndexEntry } from './types';

/**
 * Normaliza texto para busca tolerante a formatação de códigos técnicos:
 * remove acentos, hífens, barras, pontos e espaços.
 * Ex.: "TAC-12CTG2-INV" e "tac 12ctg2 inv" produzem "tac12ctg2inv".
 */
export function normalizeCodeToken(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function normalizeTextWords(input: string): string[] {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

export function searchCatalogIndex(
  index: SearchIndexEntry[],
  query: string,
  options?: { btuBucket?: BtuBucket; limit?: number }
): SearchIndexEntry[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const limit = options?.limit ?? 12;
  const compactQuery = normalizeCodeToken(trimmed);
  const words = normalizeTextWords(trimmed);

  const scored: Array<{ entry: SearchIndexEntry; score: number }> = [];

  for (const entry of index) {
    if (options?.btuBucket && entry.btu_bucket !== options.btuBucket) {
      continue;
    }

    const evapCompact = normalizeCodeToken(entry.codigo_evaporadora);
    const condCompact = normalizeCodeToken(entry.codigo_condensadora);
    const fullHaystack = normalizeCodeToken(
      `${entry.marca} ${entry.nome_comercial} ${entry.codigo_evaporadora} ${entry.codigo_condensadora} ${entry.capacidade_btu}`
    );

    let score = 0;

    if (compactQuery.length >= 3 && (evapCompact === compactQuery || condCompact === compactQuery)) {
      score = 100;
    } else if (
      compactQuery.length >= 3 &&
      (evapCompact.includes(compactQuery) || condCompact.includes(compactQuery))
    ) {
      score = 80;
    } else if (compactQuery.length >= 3 && fullHaystack.includes(compactQuery)) {
      score = 65;
    } else if (words.length > 0 && words.every((w) => fullHaystack.includes(w))) {
      score = 50;
    }

    if (score > 0) {
      if (entry.has_price) score += 8;
      scored.push({ entry, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.entry.kwh - b.entry.kwh)
    .slice(0, limit)
    .map((s) => s.entry);
}

export function searchHistoricalModels(
  historical: HistoricalAcRecord[],
  query: string,
  btuBucket?: BtuBucket,
  limit = 10
): HistoricalAcRecord[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const compactQuery = normalizeCodeToken(trimmed);
  const words = normalizeTextWords(trimmed);

  const scored: Array<{ entry: HistoricalAcRecord; score: number }> = [];

  for (const entry of historical) {
    if (btuBucket && entry.btu_bucket !== btuBucket) continue;

    const evapCompact = normalizeCodeToken(entry.codigo_evaporadora);
    const condCompact = normalizeCodeToken(entry.codigo_condensadora);
    const fullHaystack = normalizeCodeToken(
      `${entry.marca} ${entry.modelo_pbe} ${entry.codigo_evaporadora} ${entry.codigo_condensadora} ${entry.numero_registro}`
    );

    let score = 0;
    if (compactQuery.length >= 3 && (evapCompact === compactQuery || condCompact === compactQuery)) {
      score = 100;
    } else if (compactQuery.length >= 3 && fullHaystack.includes(compactQuery)) {
      score = 70;
    } else if (words.length > 0 && words.every((w) => fullHaystack.includes(w))) {
      score = 50;
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.entry.consumo_anual_kwh - a.entry.consumo_anual_kwh)
    .slice(0, limit)
    .map((s) => s.entry);
}
