import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PIPELINE_VERSION,
  runCatalogPipeline,
  type CommercialOverridesFile,
} from '../src/pipeline/catalogPipeline.ts';
import type { BtuBucket } from '../src/domain/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mvpDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(mvpDir, '..');

const csvPath = path.join(rootDir, 'experimento_01', 'pbe_inmetro_condicionadores_ar.csv');
const overridesPath = path.join(mvpDir, 'src', 'data', 'commercial_overrides.json');
const outDir = path.join(mvpDir, 'public', 'data', 'ac');
const reportDir = path.join(rootDir, 'docs', 'reports');
const manifestPath = path.join(outDir, 'manifest.json');

const rawCsv = fs.readFileSync(csvPath, 'utf8');
const overridesFile = JSON.parse(fs.readFileSync(overridesPath, 'utf8')) as CommercialOverridesFile;

let previousIds: string[] | undefined;
if (fs.existsSync(path.join(outDir, 'search-index.json'))) {
  try {
    const prev = JSON.parse(fs.readFileSync(path.join(outDir, 'search-index.json'), 'utf8')) as Array<{ id: string }>;
    previousIds = prev.map((x) => x.id);
  } catch {
    previousIds = undefined;
  }
}

const output = runCatalogPipeline({
  rawCsv,
  overridesFile,
  dataVerificacao: '2026-11-28',
  previousIds,
});

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(reportDir, { recursive: true });

const buckets: BtuBucket[] = ['9k', '12k', '18k', '24k', '30k-plus'];
const partitionMeta: Record<string, { file: string; count: number; bytes: number }> = {};

for (const bucket of buckets) {
  const filename = `split-${bucket}.json`;
  const content = JSON.stringify(output.partitions[bucket]);
  fs.writeFileSync(path.join(outDir, filename), content, 'utf8');
  partitionMeta[bucket] = {
    file: `/data/ac/${filename}`,
    count: output.partitions[bucket].length,
    bytes: Buffer.byteLength(content, 'utf8'),
  };
}

const searchIndexJson = JSON.stringify(output.searchIndex);
fs.writeFileSync(path.join(outDir, 'search-index.json'), searchIndexJson, 'utf8');

const historicalJson = JSON.stringify(output.historical);
fs.writeFileSync(path.join(outDir, 'historical.json'), historicalJson, 'utf8');

const manifest = {
  pipeline_version: PIPELINE_VERSION,
  generated_at: output.report.generated_at,
  source_checksum_sha256: output.report.source_checksum_sha256,
  data_verificacao: '2026-11-28',
  total_models: output.report.split_hi_wall_unique_exported,
  total_historical: output.report.historical_records_exported,
  commercial_priced_models: output.report.commercial_overrides_matched,
  search_index_bytes: Buffer.byteLength(searchIndexJson, 'utf8'),
  historical_bytes: Buffer.byteLength(historicalJson, 'utf8'),
  partitions: partitionMeta,
};

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
fs.writeFileSync(
  path.join(reportDir, 'catalog_quality_report.json'),
  JSON.stringify({ ...output.report, quarantine_sample: output.quarantine.slice(0, 50) }, null, 2),
  'utf8'
);

console.log('=== PIPELINE CONCLUÍDO ===');
console.log(`Vigentes Split Hi-Wall exportados: ${output.report.split_hi_wall_unique_exported}`);
console.log(`Históricos exportados: ${output.report.historical_records_exported}`);
console.log(`Duplicidades exatas removidas: ${output.report.exact_duplicates_removed}`);
console.log(`Revisões conflitantes em quarentena: ${output.report.conflicting_revisions_quarantined}`);
console.log(`Vigentes incompletos em quarentena: ${output.report.incomplete_vigentes_quarantined}`);
console.log(`Overrides comerciais aplicados: ${output.report.commercial_overrides_matched} (unmatched: ${output.report.commercial_overrides_unmatched.length})`);
console.log(`Checksum SHA-256 fonte: ${output.report.source_checksum_sha256.slice(0, 16)}...`);
console.log('Partições:', partitionMeta);
