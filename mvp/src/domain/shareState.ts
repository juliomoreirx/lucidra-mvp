import type { RecommendationBundle, UsageProfile } from './types';
import {
  DEFAULT_USAGE_PROFILE,
  METHODOLOGY_VERSION,
  sanitizeUsageProfile,
} from './tcoEngine';

/**
 * Serializa apenas parâmetros numéricos/enum da simulação na URL (zero PII).
 */
export function serializeProfileToQuery(
  profile: UsageProfile,
  includeShareRef = true
): string {
  const safe = sanitizeUsageProfile(profile);
  const params = new URLSearchParams();
  params.set('v', METHODOLOGY_VERSION);
  params.set('modo', safe.mode);
  params.set('h', String(safe.hoursPerDay));
  params.set('d', String(safe.daysPerMonth));
  params.set('m', String(safe.monthsPerYear));
  params.set('t', safe.tariffBrlPerKwh.toFixed(2));
  params.set('inst', String(safe.baseInstallCostBrl));
  params.set('anos', String(safe.horizonYears));
  if (safe.installmentsCount > 1) {
    params.set('parc', String(safe.installmentsCount));
    if (safe.installmentInterestMonthlyPct > 0) {
      params.set('juros', String(safe.installmentInterestMonthlyPct));
    }
  }
  if (safe.mode === 'substituir') {
    params.set('antigo', String(safe.oldModelAnnualKwhRef));
  }
  if (includeShareRef) {
    params.set('ref', 'share');
  }
  return `?${params.toString()}`;
}

export interface ParsedShareState {
  profile: UsageProfile;
  fromShare: boolean;
  versionMismatch: boolean;
  hasCustomParams: boolean;
}

export function parseQueryToProfile(search: string): ParsedShareState {
  const params = new URLSearchParams(search);
  const keys = ['modo', 'h', 'd', 'm', 't', 'inst', 'anos', 'parc', 'juros', 'antigo'];
  const hasCustomParams = keys.some((k) => params.has(k));

  if (!hasCustomParams) {
    return {
      profile: { ...DEFAULT_USAGE_PROFILE },
      fromShare: params.get('ref') === 'share',
      versionMismatch: false,
      hasCustomParams: false,
    };
  }

  const version = params.get('v');
  const versionMismatch = Boolean(version && version !== METHODOLOGY_VERSION);

  const partial: Partial<UsageProfile> = {};
  const modo = params.get('modo');
  if (modo === 'novo' || modo === 'substituir') partial.mode = modo;

  const num = (key: string): number | undefined => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const h = num('h');
  if (h !== undefined) partial.hoursPerDay = h;
  const d = num('d');
  if (d !== undefined) partial.daysPerMonth = d;
  const m = num('m');
  if (m !== undefined) partial.monthsPerYear = m;
  const t = num('t');
  if (t !== undefined) partial.tariffBrlPerKwh = t;
  const inst = num('inst');
  if (inst !== undefined) partial.baseInstallCostBrl = inst;
  const anos = num('anos');
  if (anos !== undefined) partial.horizonYears = anos;
  const parc = num('parc');
  if (parc !== undefined) partial.installmentsCount = parc;
  const juros = num('juros');
  if (juros !== undefined) partial.installmentInterestMonthlyPct = juros;
  const antigo = num('antigo');
  if (antigo !== undefined) partial.oldModelAnnualKwhRef = antigo;

  return {
    profile: sanitizeUsageProfile(partial),
    fromShare: params.get('ref') === 'share',
    versionMismatch,
    hasCustomParams: true,
  };
}

export function buildWhatsappSummary(
  bundle: RecommendationBundle,
  profile: UsageProfile,
  shareUrl: string
): string {
  const lines: string[] = [];
  const modeLabel = profile.mode === 'substituir' ? 'Trocar ou Manter' : 'Compra Nova';
  const totalHours = Math.round(profile.hoursPerDay * profile.daysPerMonth * profile.monthsPerYear);

  lines.push(`*Simulação de Custo Real — Ar-Condicionado 12.000 BTU (${modeLabel})*`);
  lines.push(
    `Perfil: ${profile.hoursPerDay}h/dia · ${profile.daysPerMonth} dias/mês · ${profile.monthsPerYear} meses/ano (${totalHours} h/ano) · Tarifa variável: R$ ${profile.tariffBrlPerKwh.toFixed(2).replace('.', ',')}/kWh`
  );
  lines.push('');
  lines.push(`*Veredito:* ${bundle.headlineVerdict}`);
  lines.push('');

  for (const card of bundle.highlights) {
    if (card.kind === 'keep_current' && card.keepCurrent) {
      lines.push(
        `• *${card.tag}:* ~R$ ${Math.round(card.keepCurrent.tcoTotalBrl.base).toLocaleString('pt-BR')} em ${profile.horizonYears} anos (energia est.: R$ ${Math.round(card.keepCurrent.estimatedMonthlyEnergyBrl.base)}/mês)`
      );
    } else if (card.modelResult) {
      const r = card.modelResult;
      lines.push(
        `• *${card.tag} — ${r.model.marca} ${r.model.codigo_evaporadora}* (IDRS ${r.model.eficiencia_inmetro.idrs_wh_wh.toFixed(2).replace('.', ',')}, ${r.model.eficiencia_inmetro.consumo_anual_kwh} kWh/ano): ~R$ ${Math.round(r.tcoTotalBrl.base).toLocaleString('pt-BR')} em ${profile.horizonYears} anos (luz est.: R$ ${Math.round(r.estimatedMonthlyEnergyBrl.base)}/mês)`
      );
    }
  }

  lines.push('');
  lines.push(
    `_Estimativa baseada no ciclo laboratorial Inmetro (2.080h/ano) com sensibilidade -15% a +25%; não é medição real._`
  );
  lines.push(`Abrir e editar simulação: ${shareUrl}`);

  return lines.join('\n');
}
