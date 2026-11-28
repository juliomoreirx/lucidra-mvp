import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Flag,
  HelpCircle,
  Info,
  MessageSquare,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Terminal,
  Zap,
} from 'lucide-react';
import type {
  AcCatalog,
  AcModelRecord,
  HighlightCard,
  ModelTcoResult,
  UsageProfile,
} from '../domain/types';
import {
  DEFAULT_USAGE_PROFILE,
  computeAnnualHours,
  sanitizeUsageProfile,
} from '../domain/tcoEngine';
import { buildRecommendations } from '../domain/recommender';
import {
  buildWhatsappSummary,
  parseQueryToProfile,
  serializeProfileToQuery,
} from '../domain/shareState';
import {
  getTelemetryLog,
  trackEvent,
  type TelemetryEvent,
} from '../domain/telemetry';

interface AcComparatorProps {
  catalog: AcCatalog;
}

const USAGE_PRESETS = [
  { label: 'Uso leve', hint: '3h/dia · 15d/mês · 6m', hoursPerDay: 3, daysPerMonth: 15, monthsPerYear: 6 },
  { label: 'Quarto à noite', hint: '8h/dia · 25d/mês · 9m', hoursPerDay: 8, daysPerMonth: 25, monthsPerYear: 9 },
  { label: 'Uso intenso', hint: '12h/dia · 28d/mês · 11m', hoursPerDay: 12, daysPerMonth: 28, monthsPerYear: 11 },
];

const TARIFF_PRESETS = [
  { label: 'Ex. R$ 0,85', value: 0.85 },
  { label: 'Ex. R$ 1,00', value: 1.0 },
  { label: 'Ex. R$ 1,20', value: 1.2 },
];

function formatBrl(value: number, decimals = 0): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatNum(value: number, decimals = 1): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatModelName(model: AcModelRecord, compact = false): string {
  const baseName = compact
    ? model.nome_comercial.replace('Split Hi Wall ', '')
    : model.nome_comercial;
  const startsWithBrand = baseName.toLowerCase().startsWith(model.marca.toLowerCase());
  return startsWithBrand ? baseName : `${model.marca} ${baseName}`;
}

/**
 * Ilustração vetorial neutra e esquemática de unidade Split Hi-Wall.
 * Não utiliza foto de outro modelo nem imagem gerada por IA (requisito editorial).
 */
function NeutralAcSilhouette({ isInverter }: { isInverter: boolean }) {
  return (
    <div
      className="w-full h-16 rounded-xl bg-[#F8F9F6] border border-[#EFF3F0] flex items-center justify-between px-4"
      aria-hidden="true"
    >
      <svg width="112" height="36" viewBox="0 0 112 36" fill="none" className="text-[#142B39]">
        <rect x="2" y="4" width="108" height="28" rx="6" fill="#FFFFFF" stroke="#B8C7C0" strokeWidth="1.5" />
        <line x1="12" y1="24" x2="100" y2="24" stroke="#DCE4E0" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="16" y1="28" x2="96" y2="28" stroke="#167568" strokeWidth="1.5" strokeLinecap="round" strokeOpacity={isInverter ? '0.85' : '0.35'} />
        <circle cx="94" cy="13" r="2.2" fill={isInverter ? '#167568' : '#9A4D09'} />
        <rect x="14" y="11" width="22" height="4" rx="2" fill="#E0E8E4" />
      </svg>
      <span className="text-[10px] font-mono uppercase tracking-wider text-[#53636D] whitespace-nowrap shrink-0">
        {isInverter ? 'Inverter' : 'Convencional'}
      </span>
    </div>
  );
}

function NormativeBadge({ result }: { result: ModelTcoResult }) {
  const { normative } = result;
  if (normative.currentRuleEquivalent === 'A') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E6F2EF] text-[#0F5C52] border border-[#C6E3DC]">
        Classe A atual · IDRS {formatNum(normative.idrs, 2)}
      </span>
    );
  }
  if (normative.currentRuleEquivalent === 'B' && normative.hasTransitionDifference) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFF8EB] text-[#9A4D09] border border-[#F3D5A5]">
        Transição Inmetro: A → B atual · IDRS {formatNum(normative.idrs, 2)}
      </span>
    );
  }
  if (normative.currentRuleEquivalent === 'B') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EFF3F0] text-[#2D404C] border border-[#DCE4E0]">
        Classe B atual · IDRS {formatNum(normative.idrs, 2)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFF8EB] text-[#9A4D09] border border-[#F3D5A5]">
      IDRS {formatNum(normative.idrs, 2)} · Abaixo da Classe B
    </span>
  );
}

function getCardCategoryMeta(card: HighlightCard) {
  if (card.kind === 'keep_current') {
    return {
      roleLabel: 'Manter aparelho atual',
      pillClass: 'bg-[#E6F2EF] text-[#0F5C52] border border-[#C6E3DC]',
      borderClass: 'border-[#167568]/50',
      summaryNote: 'Evita gasto imediato de compra e instalação.',
    };
  }
  const tagLower = card.tag.toLowerCase();
  if (tagLower.includes('se precisar trocar')) {
    return {
      roleLabel: 'Se precisar trocar (Menor custo)',
      pillClass: 'bg-[#142B39] text-white border border-[#142B39]',
      borderClass: 'border-[#DCE4E0]',
      summaryNote: 'Alternativa nova de menor custo total caso você precise substituir o aparelho.',
    };
  }
  if (tagLower.includes('menor custo') || tagLower.includes('melhor tco') || tagLower.includes('menor tco')) {
    return {
      roleLabel: 'Menor custo total',
      pillClass: 'bg-[#142B39] text-white border border-[#142B39]',
      borderClass: 'border-[#142B39] shadow-[0_6px_24px_rgba(20,43,57,0.08)]',
      summaryNote: 'Menor soma de aparelho + instalação + energia no período.',
    };
  }
  if (tagLower.includes('desembolso inicial')) {
    return {
      roleLabel: 'Menor desembolso inicial',
      pillClass: 'bg-[#EFF3F0] text-[#142B39] border border-[#DCE4E0]',
      borderClass: 'border-[#DCE4E0]',
      summaryNote: 'Paga menos hoje, mas pode gastar mais na conta de luz.',
    };
  }
  return {
    roleLabel: 'Maior eficiência energética',
    pillClass: 'bg-[#E6F2EF] text-[#0F5C52] border border-[#C6E3DC]',
    borderClass: 'border-[#DCE4E0]',
    summaryNote: 'Menor gasto mensal de energia; exige investimento inicial maior.',
  };
}

export default function AcComparator({ catalog }: AcComparatorProps) {
  const [profile, setProfile] = useState<UsageProfile>(() => ({
    ...DEFAULT_USAGE_PROFILE,
  }));
  const [versionMismatch, setVersionMismatch] = useState(false);
  const [fromShare, setFromShare] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAllModels, setShowAllModels] = useState(false);
  const [tableSort, setTableSort] = useState<'tco' | 'initial' | 'idrs'>('tco');
  const [expandedTech, setExpandedTech] = useState<Record<string, boolean>>({});
  const [simulatedClickId, setSimulatedClickId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportModelId, setReportModelId] = useState<string>('geral');
  const [reportText, setReportText] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [telemetryEvents, setTelemetryEvents] = useState<TelemetryEvent[]>([]);

  const hasStartedRef = useRef(false);
  const completionTimerRef = useRef<number | null>(null);

  const pushToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const syncTelemetry = () => {
    setTelemetryEvents([...getTelemetryLog()]);
  };

  useEffect(() => {
    const parsed = parseQueryToProfile(window.location.search);
    setProfile(parsed.profile);
    setVersionMismatch(parsed.versionMismatch);
    setFromShare(parsed.fromShare);

    trackEvent('tool_viewed', {
      category: 'ar_condicionado_12k',
      has_custom_params: parsed.hasCustomParams,
    });
    if (parsed.fromShare) {
      trackEvent('share_visit_received', {
        mode: parsed.profile.mode,
      });
    }
    syncTelemetry();
  }, []);

  const updateProfile = (patch: Partial<UsageProfile>) => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      trackEvent('simulation_started', { mode: patch.mode ?? profile.mode });
      syncTelemetry();
    }

    setProfile((prev) => sanitizeUsageProfile({ ...prev, ...patch }));

    if (completionTimerRef.current) {
      window.clearTimeout(completionTimerRef.current);
    }
    completionTimerRef.current = window.setTimeout(() => {
      trackEvent('simulation_completed', {
        mode: patch.mode ?? profile.mode,
      });
      syncTelemetry();
    }, 900);
  };

  const bundle = useMemo(
    () => buildRecommendations(catalog.modelos, profile),
    [catalog.modelos, profile]
  );

  const annualHours = useMemo(() => computeAnnualHours(profile), [profile]);

  // Métricas-chave para a Resposta Principal (compreensível sem ler os cards)
  const primaryWinner = bundle.highlights[0];
  const comparisonMetrics = useMemo(() => {
    const cheapestInitial = [...bundle.allResults].sort(
      (a, b) => a.initialOutlayBrl - b.initialOutlayBrl
    )[0];

    if (primaryWinner?.kind === 'keep_current' && primaryWinner.keepCurrent) {
      const bestModel = bundle.allResults[0];
      const savings = bestModel
        ? Math.round(bestModel.tcoTotalBrl.base - primaryWinner.keepCurrent.tcoTotalBrl.base)
        : 0;
      return {
        winnerTitle: 'Manter seu equipamento atual',
        winnerSubtitle: 'Trocar agora não compensa financeiramente para este perfil de uso.',
        initialOutlay: 0,
        totalTco: primaryWinner.keepCurrent.tcoTotalBrl,
        diffLabel:
          savings > 0
            ? `Economia estimada de ${formatBrl(savings)} em ${profile.horizonYears} anos frente à troca mais econômica`
            : `Custo semelhante à troca no horizonte de ${profile.horizonYears} anos`,
        monthlyEnergy: primaryWinner.keepCurrent.estimatedMonthlyEnergyBrl.base,
        whatChangesIt:
          'Se você passar a usar mais horas por dia, se a tarifa subir muito ou se o aparelho antigo precisar de reparo caro, a troca pode passar a compensar.',
      };
    }

    if (primaryWinner?.modelResult) {
      const r = primaryWinner.modelResult;
      if (profile.mode === 'substituir' && bundle.keepCurrent) {
        const diff = Math.round(bundle.keepCurrent.tcoTotalBrl.base - r.tcoTotalBrl.base);
        return {
          winnerTitle: formatModelName(r.model),
          winnerSubtitle: 'Menor custo total na substituição',
          initialOutlay: r.initialOutlayBrl,
          totalTco: r.tcoTotalBrl,
          diffLabel:
            diff > 0
              ? `Economia estimada de ${formatBrl(diff)} em ${profile.horizonYears} anos frente a manter o aparelho antigo`
              : `Diferença pequena frente a manter o atual`,
          monthlyEnergy: r.estimatedMonthlyEnergyBrl.base,
          whatChangesIt:
            'O ganho real depende do consumo efetivo do seu aparelho antigo (hoje estimado em ' +
            profile.oldModelAnnualKwhRef +
            ' kWh/ano) e do valor da instalação na sua cidade.',
        };
      }

      const diffVsCheapest =
        cheapestInitial && cheapestInitial.model.id !== r.model.id
          ? Math.round(cheapestInitial.tcoTotalBrl.base - r.tcoTotalBrl.base)
          : 0;

      return {
        winnerTitle: formatModelName(r.model),
        winnerSubtitle: 'Menor custo total estimado',
        initialOutlay: r.initialOutlayBrl,
        totalTco: r.tcoTotalBrl,
        diffLabel:
          diffVsCheapest > 0
            ? `Economiza cerca de ${formatBrl(diffVsCheapest)} em ${profile.horizonYears} anos frente ao modelo mais barato na loja`
            : `Combina o menor preço inicial com o menor custo total em ${profile.horizonYears} anos`,
        monthlyEnergy: r.estimatedMonthlyEnergyBrl.base,
        whatChangesIt:
          r.requiresAccreditedForExtendedWarranty
            ? 'Exige instalador credenciado para preservar a garantia estendida; variações de preço na loja ou uso muito baixo também podem alterar a ordem.'
            : 'Promoções pontuais de preço na loja ou mudanças grandes no tempo de uso diário podem alterar a melhor escolha.',
      };
    }

    return null;
  }, [bundle, primaryWinner, profile.horizonYears, profile.mode, profile.oldModelAnnualKwhRef]);

  // Escala comum para o gráfico comparativo horizontal
  const chartItems = useMemo(() => {
    const maint = profile.annualMaintenanceBrl * profile.horizonYears;
    return bundle.highlights.map((card) => {
      if (card.kind === 'keep_current' && card.keepCurrent) {
        const energy = card.keepCurrent.estimatedAnnualEnergyBrl.base * profile.horizonYears;
        return {
          id: 'keep-current',
          label: 'Manter aparelho atual',
          role: 'Sem troca',
          product: 0,
          install: 0,
          energy,
          maint,
          total: card.keepCurrent.tcoTotalBrl.base,
          isWinner: bundle.highlights[0]?.kind === 'keep_current',
        };
      }
      const r = card.modelResult!;
      const productCost = r.totalInstallmentPriceBrl ?? r.model.preco_referencia_brl.ponto_simulacao;
      const energy = r.estimatedAnnualEnergyBrl.base * profile.horizonYears;
      return {
        id: r.model.id,
        label: formatModelName(r.model, true),
        role: getCardCategoryMeta(card).roleLabel,
        product: productCost,
        install: r.installCostBrl,
        energy,
        maint,
        total: r.tcoTotalBrl.base,
        isWinner: bundle.highlights[0]?.modelResult?.model.id === r.model.id,
      };
    });
  }, [bundle.highlights, profile.annualMaintenanceBrl, profile.horizonYears]);

  const commonMaxScale = useMemo(
    () => Math.max(...chartItems.map((i) => i.total), 1),
    [chartItems]
  );

  const sortedAllModels = useMemo(() => {
    const copy = [...bundle.allResults];
    if (tableSort === 'initial') {
      return copy.sort((a, b) => a.initialOutlayBrl - b.initialOutlayBrl);
    }
    if (tableSort === 'idrs') {
      return copy.sort(
        (a, b) => b.model.eficiencia_inmetro.idrs_wh_wh - a.model.eficiencia_inmetro.idrs_wh_wh
      );
    }
    return copy.sort((a, b) => a.tcoTotalBrl.base - b.tcoTotalBrl.base);
  }, [bundle.allResults, tableSort]);

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const query = serializeProfileToQuery(profile, true);
    return `${window.location.origin}${window.location.pathname}${query}`;
  };

  const handleCopyShareLink = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Link da sua simulação copiado (sem dados pessoais).');
    } catch {
      pushToast('Não foi possível copiar automaticamente. Copie o endereço do navegador.');
    }
    window.history.replaceState(null, '', serializeProfileToQuery(profile, false));
    trackEvent('share_initiated', { channel: 'link', mode: profile.mode });
    syncTelemetry();
  };

  const handleCopyWhatsapp = async () => {
    const url = getShareUrl();
    const text = buildWhatsappSummary(bundle, profile, url);
    try {
      await navigator.clipboard.writeText(text);
      pushToast('Resumo formatado copiado — pronto para colar no WhatsApp.');
    } catch {
      pushToast('Não foi possível copiar automaticamente.');
    }
    trackEvent('share_initiated', { channel: 'whatsapp', mode: profile.mode });
    syncTelemetry();
  };

  const handleSimulatedCommercialClick = (model: AcModelRecord) => {
    setSimulatedClickId(model.id);
    trackEvent('commercial_click', {
      model_id: model.id,
      brand: model.marca,
      simulated: true,
    });
    syncTelemetry();
  };

  const handleReset = () => {
    setProfile({ ...DEFAULT_USAGE_PROFILE });
    setVersionMismatch(false);
    setFromShare(false);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    pushToast('Simulação restaurada para os valores padrão.');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim()) return;
    trackEvent('error_reported', {
      target: reportModelId,
      length: reportText.trim().length,
    });
    syncTelemetry();
    setReportSubmitted(true);
  };

  const toggleTech = (id: string) => {
    setExpandedTech((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isPresetActive = (p: (typeof USAGE_PRESETS)[number]) =>
    profile.hoursPerDay === p.hoursPerDay &&
    profile.daysPerMonth === p.daysPerMonth &&
    profile.monthsPerYear === p.monthsPerYear;

  return (
    <div className="space-y-10">
      {/* Toast acessível */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 bg-[#142B39] text-white text-xs sm:text-sm px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 border border-white/15"
        >
          <Check className="w-4 h-4 text-[#5EEAD4] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Avisos de estado de link compartilhado */}
      {versionMismatch && (
        <div className="rounded-xl border border-[#F3D5A5] bg-[#FFF8EB] px-4 py-3 text-xs text-[#9A4D09] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Este link foi criado em uma versão anterior da calculadora. Recalculamos automaticamente os valores com a metodologia atual.
          </p>
        </div>
      )}

      {fromShare && !versionMismatch && (
        <div className="rounded-xl border border-[#DCE4E0] bg-white px-4 py-3 text-xs text-[#2D404C] flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Share2 className="w-3.5 h-3.5 text-[#167568]" />
            Você abriu uma simulação compartilhada. Ajuste qualquer campo abaixo para adaptar à sua casa.
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="text-[#0F5C52] font-semibold hover:underline"
          >
            Voltar ao padrão
          </button>
        </div>
      )}

      {/* PASSO 1 e 2: Objetivo e Perfil de Uso */}
      <section
        aria-label="Objetivo e perfil de uso"
        className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-7 shadow-[0_2px_12px_rgba(20,43,57,0.03)] space-y-6"
      >
        {/* Objetivo do consumidor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#53636D] uppercase tracking-wider">
              1. Qual é a sua situação?
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-[#53636D] hover:text-[#142B39] px-2.5 py-2 rounded-lg hover:bg-[#EFF3F0] transition-colors min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar padrão</span>
            </button>
          </div>

          <div role="tablist" aria-label="Tipo de decisão" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              role="tab"
              aria-selected={profile.mode === 'novo'}
              onClick={() => updateProfile({ mode: 'novo' })}
              className={`text-left p-4 rounded-xl border transition-all min-h-[68px] ${
                profile.mode === 'novo'
                  ? 'border-[#142B39] bg-[#F8F9F6] ring-1 ring-[#142B39]'
                  : 'border-[#DCE4E0] bg-white hover:border-[#B8C7C0]'
              }`}
            >
              <span className="block text-sm font-bold text-[#142B39]">Quero comprar um aparelho novo</span>
              <span className="block text-xs text-[#53636D] mt-0.5">
                Compare qual modelo sai mais em conta somando compra e conta de luz.
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={profile.mode === 'substituir'}
              onClick={() => updateProfile({ mode: 'substituir' })}
              className={`text-left p-4 rounded-xl border transition-all min-h-[68px] ${
                profile.mode === 'substituir'
                  ? 'border-[#142B39] bg-[#F8F9F6] ring-1 ring-[#142B39]'
                  : 'border-[#DCE4E0] bg-white hover:border-[#B8C7C0]'
              }`}
            >
              <span className="block text-sm font-bold text-[#142B39]">Já tenho um — vale trocar?</span>
              <span className="block text-xs text-[#53636D] mt-0.5">
                Descubra se a economia na luz paga o investimento ou se é melhor manter o atual.
              </span>
            </button>
          </div>
        </div>

        {/* Perfil de utilização simplificado */}
        <div className="pt-5 border-t border-[#EFF3F0] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#53636D] uppercase tracking-wider block">
                2. Como você pretende usar?
              </span>
              <p className="text-xs text-[#53636D] mt-0.5">
                Escolha um atalho ou ajuste os controles abaixo.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EFF3F0] text-xs self-start">
              <span className="text-[#53636D]">Total estimado:</span>
              <strong className="font-mono text-[#142B39] tabular-nums">
                {annualHours.toLocaleString('pt-BR')} h/ano
              </strong>
            </div>
          </div>

          {/* Atalhos rápidos de perfil */}
          <div className="flex flex-wrap gap-2">
            {USAGE_PRESETS.map((preset) => {
              const active = isPresetActive(preset);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    updateProfile({
                      hoursPerDay: preset.hoursPerDay,
                      daysPerMonth: preset.daysPerMonth,
                      monthsPerYear: preset.monthsPerYear,
                    })
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs border transition-colors min-h-[42px] text-left ${
                    active
                      ? 'bg-[#142B39] text-white border-[#142B39]'
                      : 'bg-[#F8F9F6] text-[#142B39] border-[#DCE4E0] hover:border-[#B8C7C0]'
                  }`}
                >
                  <span className="font-semibold block">{preset.label}</span>
                  <span className={`text-[10px] ${active ? 'text-[#CBD5D0]' : 'text-[#53636D]'}`}>
                    {preset.hint}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Controles diretos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-semibold text-[#142B39]">
                <span>Horas por dia</span>
                <span className="font-mono text-sm text-[#0F5C52] tabular-nums">{profile.hoursPerDay} h</span>
              </span>
              <input
                type="number"
                min={0}
                max={24}
                step={1}
                value={profile.hoursPerDay}
                onChange={(e) => updateProfile({ hoursPerDay: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-base font-mono font-semibold tabular-nums text-[#142B39] focus:border-[#167568]"
              />
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={profile.hoursPerDay}
                onChange={(e) => updateProfile({ hoursPerDay: Number(e.target.value) })}
                aria-label="Ajustar horas por dia"
                className="criterio-range"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-semibold text-[#142B39]">
                <span>Dias por mês</span>
                <span className="font-mono text-sm text-[#0F5C52] tabular-nums">{profile.daysPerMonth} d</span>
              </span>
              <input
                type="number"
                min={1}
                max={31}
                step={1}
                value={profile.daysPerMonth}
                onChange={(e) => updateProfile({ daysPerMonth: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-base font-mono font-semibold tabular-nums text-[#142B39] focus:border-[#167568]"
              />
              <input
                type="range"
                min={1}
                max={31}
                step={1}
                value={profile.daysPerMonth}
                onChange={(e) => updateProfile({ daysPerMonth: Number(e.target.value) })}
                aria-label="Ajustar dias por mês"
                className="criterio-range"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-semibold text-[#142B39]">
                <span>Meses de uso/ano</span>
                <span className="font-mono text-sm text-[#0F5C52] tabular-nums">{profile.monthsPerYear} m</span>
              </span>
              <input
                type="number"
                min={1}
                max={12}
                step={1}
                value={profile.monthsPerYear}
                onChange={(e) => updateProfile({ monthsPerYear: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-base font-mono font-semibold tabular-nums text-[#142B39] focus:border-[#167568]"
              />
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={profile.monthsPerYear}
                onChange={(e) => updateProfile({ monthsPerYear: Number(e.target.value) })}
                aria-label="Ajustar meses por ano"
                className="criterio-range"
              />
            </label>

            <div className="space-y-1.5">
              <label className="block space-y-1.5">
                <span className="flex items-center justify-between text-xs font-semibold text-[#142B39]">
                  <span>Preço do kWh (luz)</span>
                  <span className="font-mono text-sm text-[#0F5C52] tabular-nums">
                    R$ {formatNum(profile.tariffBrlPerKwh, 2)}
                  </span>
                </span>
                <input
                  type="number"
                  min={0.2}
                  max={3.5}
                  step={0.05}
                  value={profile.tariffBrlPerKwh}
                  onChange={(e) => updateProfile({ tariffBrlPerKwh: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-base font-mono font-semibold tabular-nums text-[#142B39] focus:border-[#167568]"
                />
              </label>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {TARIFF_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => updateProfile({ tariffBrlPerKwh: p.value })}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors min-h-[32px] ${
                      Math.abs(profile.tariffBrlPerKwh - p.value) < 0.01
                        ? 'bg-[#167568] text-white border-[#167568]'
                        : 'bg-[#F8F9F6] text-[#53636D] border-[#DCE4E0] hover:border-[#B8C7C0]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#4B5C66] leading-snug">
                Exemplos ilustrativos. Use o valor de cada kWh na sua conta de luz (sem incluir taxa fixa de iluminação pública).
              </p>
            </div>
          </div>

          {/* Referência do aparelho antigo (modo substituir) */}
          {profile.mode === 'substituir' && (
            <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <span className="text-xs font-bold text-[#142B39] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#9A4D09]" />
                  Consumo estimado do seu aparelho atual
                </span>
                <p className="text-xs text-[#53636D] leading-relaxed">
                  Aparelhos antigos (convencionais de 12.000 BTU) costumam consumir entre 850 e 1.050 kWh/ano no padrão do Inmetro. Como não medimos o seu aparelho diretamente, você pode ajustar esse valor.
                </p>
              </div>
              <label className="shrink-0 w-full sm:w-44">
                <span className="block text-[11px] font-semibold text-[#142B39] mb-1">
                  Referência (kWh/ano)
                </span>
                <input
                  type="number"
                  min={400}
                  max={1800}
                  step={25}
                  value={profile.oldModelAnnualKwhRef}
                  onChange={(e) => updateProfile({ oldModelAnnualKwhRef: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono font-semibold tabular-nums"
                />
              </label>
            </div>
          )}

          {/* Resumo sempre visível das premissas + botão de configurações avançadas */}
          <div className="pt-3 border-t border-[#EFF3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#53636D]">
              <strong className="text-[#142B39]">Premissas ativas:</strong> {profile.horizonYears} anos · instalação {formatBrl(profile.baseInstallCostBrl)} · manutenção {formatBrl(profile.annualMaintenanceBrl)}/ano · {profile.installmentsCount === 1 ? 'à vista' : `${profile.installmentsCount}x`}
            </p>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C52] hover:text-[#142B39] py-1.5 self-start sm:self-auto"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showAdvanced ? 'Ocultar ajustes avançados' : 'Ajustar instalação, anos e parcelamento'}</span>
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showAdvanced && (
            <div className="pt-4 border-t border-[#EFF3F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Instalação padrão (R$)</span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={50}
                  value={profile.baseInstallCostBrl}
                  onChange={(e) => updateProfile({ baseInstallCostBrl: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
                <span className="block text-[11px] text-[#53636D]">Custo médio de mão de obra e tubulação.</span>
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Extra instalador credenciado (R$)</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  step={25}
                  value={profile.accreditedInstallExtraBrl}
                  onChange={(e) => updateProfile({ accreditedInstallExtraBrl: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
                <span className="block text-[11px] text-[#53636D]">Somado só nas marcas que exigem rede autorizada na garantia.</span>
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Manutenção / limpeza anual (R$)</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  step={25}
                  value={profile.annualMaintenanceBrl}
                  onChange={(e) => updateProfile({ annualMaintenanceBrl: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
                <span className="block text-[11px] text-[#53636D]">Limpeza preventiva anual recomendada.</span>
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Período de comparação</span>
                <select
                  value={profile.horizonYears}
                  onChange={(e) => updateProfile({ horizonYears: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono"
                >
                  {[3, 5, 7, 10].map((y) => (
                    <option key={y} value={y}>
                      {y} anos {y === 5 ? '(padrão)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Forma de pagamento do aparelho</span>
                <select
                  value={profile.installmentsCount}
                  onChange={(e) => updateProfile({ installmentsCount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono"
                >
                  <option value={1}>À vista (1x)</option>
                  <option value={6}>Parcelado em 6x</option>
                  <option value={10}>Parcelado em 10x</option>
                  <option value={12}>Parcelado em 12x</option>
                </select>
                <span className="block text-[11px] text-[#53636D]">A parcela temporária é exibida separada da conta de luz.</span>
              </label>

              {profile.installmentsCount > 1 && (
                <label className="block space-y-1">
                  <span className="block text-xs font-semibold text-[#142B39]">Juros mensais (% — 0 = sem juros)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={profile.installmentInterestMonthlyPct}
                    onChange={(e) =>
                      updateProfile({ installmentInterestMonthlyPct: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Caso limite: 0 horas de uso */}
      {annualHours === 0 && (
        <div className="rounded-2xl border border-[#DCE4E0] bg-white p-5 text-sm text-[#2D404C] flex items-start gap-3">
          <Info className="w-5 h-5 text-[#167568] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#142B39]">Uso anual zerado (0 h/ano)</p>
            <p className="text-xs text-[#53636D] mt-1">
              Com 0 horas por dia, a conta de luz estimada é R$ 0. Os números abaixo consideram apenas compra, instalação e manutenção.
            </p>
          </div>
        </div>
      )}

      {/* PASSO 3: Resposta Principal (Compreensível em segundos, sem ler todos os cards) */}
      {comparisonMetrics && (
        <section
          aria-label="Resposta principal para o seu perfil"
          className="rounded-2xl bg-[#142B39] text-white p-6 sm:p-8 shadow-[0_10px_32px_rgba(20,43,57,0.12)] space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              {bundle.uncertaintyWarning ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF8EB] text-[#9A4D09] text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Resultado inconclusivo · Zona de incerteza
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#92C9BF]">
                  Resposta para {annualHours.toLocaleString('pt-BR')} h/ano · {profile.horizonYears} anos
                </span>
              )}

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-white leading-tight">
                {bundle.uncertaintyWarning
                  ? 'Não há um vencedor conclusivo para este perfil'
                  : comparisonMetrics.winnerTitle}
              </h2>

              <p className="text-sm sm:text-base text-[#DCE4E0] leading-relaxed">
                {bundle.uncertaintyWarning ?? bundle.headlineVerdict}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/15 transition-colors min-h-[42px]"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar link</span>
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsapp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#167568] hover:bg-[#126257] text-white text-xs font-semibold transition-colors min-h-[42px]"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Enviar no WhatsApp</span>
              </button>
            </div>
          </div>

          {/* 3 indicadores financeiros claros em grade */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">Desembolso inicial</span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white tabular-nums block">
                {comparisonMetrics.initialOutlay === 0
                  ? 'R$ 0'
                  : formatBrl(comparisonMetrics.initialOutlay)}
              </span>
              <span className="text-[11px] text-[#92C9BF]">
                {comparisonMetrics.initialOutlay === 0 ? 'Sem compra ou instalação' : 'Aparelho + instalação'}
              </span>
            </div>

            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">
                Custo total em {profile.horizonYears} anos
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-[#5EEAD4] tabular-nums block">
                {formatBrl(comparisonMetrics.totalTco.base)}
              </span>
              <span className="text-[11px] font-mono text-[#CBD5D0] tabular-nums">
                Faixa: {formatBrl(comparisonMetrics.totalTco.inferior)} a {formatBrl(comparisonMetrics.totalTco.superior)}
              </span>
            </div>

            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">Impacto financeiro</span>
              <span className="text-xs sm:text-sm font-semibold text-white leading-snug block pt-0.5">
                {comparisonMetrics.diffLabel}
              </span>
            </div>
          </div>

          {/* O que pode mudar essa recomendação */}
          <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-[#CBD5D0]">
            <HelpCircle className="w-4 h-4 text-[#92C9BF] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-white">O que pode alterar esta escolha:</strong>{' '}
              {comparisonMetrics.whatChangesIt} A conta de luz é uma estimativa baseada no ciclo de laboratório do Inmetro (2.080 h/ano) com cenários de variação do consumo de -15% a +25%.
            </p>
          </div>
        </section>
      )}

      {/* PASSO 4: Visualização Comparativa em Escala Comum */}
      {chartItems.length > 1 && (
        <section
          aria-label="Comparação visual de custos em escala comum"
          className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#142B39]">
                Para onde vai o seu dinheiro em {profile.horizonYears} anos
              </h2>
              <p className="text-xs text-[#53636D] mt-0.5">
                Todas as barras usam a mesma escala (de R$ 0 até {formatBrl(commonMaxScale)}) para comparação justa.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {chartItems.map((item) => {
              const pProd = (item.product / commonMaxScale) * 100;
              const pInst = (item.install / commonMaxScale) * 100;
              const pEner = (item.energy / commonMaxScale) * 100;
              const pMaint = (item.maint / commonMaxScale) * 100;

              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#142B39]">{item.label}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF3F0] text-[#53636D]">
                        {item.role}
                      </span>
                    </div>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        item.isWinner ? 'text-[#0F5C52]' : 'text-[#142B39]'
                      }`}
                    >
                      {formatBrl(item.total)}
                    </span>
                  </div>

                  <div
                    className="h-4 w-full rounded-full bg-[#EFF3F0] overflow-hidden flex"
                    role="img"
                    aria-label={`${item.label}: total ${formatBrl(item.total)} — aparelho ${formatBrl(item.product)}, instalação ${formatBrl(item.install)}, energia ${formatBrl(item.energy)}, manutenção ${formatBrl(item.maint)}`}
                  >
                    {item.product > 0 && (
                      <div
                        style={{ width: `${pProd}%` }}
                        className="bg-[#142B39] h-full transition-all duration-300"
                        title={`Aparelho: ${formatBrl(item.product)}`}
                      />
                    )}
                    {item.install > 0 && (
                      <div
                        style={{ width: `${pInst}%` }}
                        className="bg-[#53636D] h-full transition-all duration-300"
                        title={`Instalação: ${formatBrl(item.install)}`}
                      />
                    )}
                    {item.energy > 0 && (
                      <div
                        style={{ width: `${pEner}%` }}
                        className="bg-[#167568] h-full transition-all duration-300"
                        title={`Energia estimada: ${formatBrl(item.energy)}`}
                      />
                    )}
                    {item.maint > 0 && (
                      <div
                        style={{ width: `${pMaint}%` }}
                        className="bg-[#C5D1CC] h-full transition-all duration-300"
                        title={`Manutenção: ${formatBrl(item.maint)}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3 border-t border-[#EFF3F0] text-xs text-[#53636D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#142B39]" /> Aparelho
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#53636D]" /> Instalação
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#167568]" /> Energia ({profile.horizonYears} anos)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#C5D1CC]" /> Manutenção
            </span>
          </div>
        </section>
      )}

      {/* PASSO 5: Cards de Produtos em 3 Níveis (Principal -> Complementar -> Técnico expansível) */}
      <section aria-label="Alternativas comparadas" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#142B39]">
            Alternativas em destaque — cada uma com um papel diferente
          </h2>
          <p className="text-xs sm:text-sm text-[#53636D]">
            Separamos claramente <strong>menor custo total</strong>, <strong>menor preço inicial</strong> e <strong>maior eficiência</strong> para você não confundir objetivos diferentes.
          </p>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 ${
            bundle.highlights.length === 2
              ? 'lg:grid-cols-2'
              : bundle.highlights.length >= 3
              ? 'lg:grid-cols-3'
              : ''
          }`}
        >
          {bundle.highlights.map((card, idx) => {
            const meta = getCardCategoryMeta(card);

            if (card.kind === 'keep_current' && card.keepCurrent) {
              const kc = card.keepCurrent;
              return (
                <article
                  key={`keep-${idx}`}
                  className={`bg-white rounded-2xl p-5 sm:p-6 border-2 ${meta.borderClass} flex flex-col justify-between space-y-5`}
                >
                  {/* Nível Principal */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${meta.pillClass}`}>
                        {meta.roleLabel}
                      </span>
                      <span className="text-[11px] font-mono text-[#53636D]">Sem troca</span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-[#142B39]">Manter seu aparelho atual</h3>
                      <p className="text-xs text-[#53636D] mt-1 leading-relaxed">{card.reason}</p>
                    </div>

                    <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-[#53636D]">Custo total ({profile.horizonYears} anos)</span>
                        <span className="text-2xl font-mono font-bold text-[#0F5C52] tabular-nums">
                          {formatBrl(kc.tcoTotalBrl.base)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between text-xs pt-2 border-t border-[#EFF3F0]">
                        <span className="text-[#53636D]">Conta de luz estimada</span>
                        <span className="font-mono font-semibold text-[#142B39] tabular-nums">
                          ~{formatBrl(kc.estimatedMonthlyEnergyBrl.base)}/mês
                        </span>
                      </div>
                    </div>

                    {/* Nível Complementar */}
                    <dl className="grid grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <dt className="text-[#53636D] text-[11px]">Compra + instalação</dt>
                        <dd className="font-mono font-semibold text-[#142B39] mt-0.5">R$ 0</dd>
                      </div>
                      <div>
                        <dt className="text-[#53636D] text-[11px]">Referência usada</dt>
                        <dd className="font-mono font-semibold text-[#142B39] mt-0.5">
                          {profile.oldModelAnnualKwhRef} kWh/ano
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-xs text-[#4B5C66]">Cenários de variação do consumo (-15% a +25%)</dt>
                        <dd className="font-mono text-xs text-[#2D404C] mt-0.5 tabular-nums">
                          {formatBrl(kc.tcoTotalBrl.inferior)} a {formatBrl(kc.tcoTotalBrl.superior)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="text-[11px] text-[#53636D] bg-[#F8F9F6] border border-[#EFF3F0] rounded-xl p-3 leading-relaxed">
                    {kc.confidenceNote}
                  </p>
                </article>
              );
            }

            if (!card.modelResult) return null;
            const r = card.modelResult;
            const m = r.model;
            const isInverter = m.tecnologia.toLowerCase().includes('inverter');
            const isTechOpen = Boolean(expandedTech[m.id]);

            return (
              <article
                key={m.id}
                className={`bg-white rounded-2xl p-5 sm:p-6 border ${meta.borderClass} flex flex-col justify-between gap-4`}
              >
                <div className="space-y-3.5">
                  {/* NÍVEL PRINCIPAL */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${meta.pillClass}`}>
                      {meta.roleLabel}
                    </span>
                    <span className="text-[11px] font-mono text-[#53636D]">12.000 BTU</span>
                  </div>

                  <NeutralAcSilhouette isInverter={isInverter} />

                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#53636D]">
                      {m.marca}
                    </span>
                    <h3 className="text-lg font-bold text-[#142B39] leading-snug">
                      {m.nome_comercial}
                    </h3>
                    <p className="text-xs text-[#53636D] mt-1 leading-relaxed">{meta.summaryNote}</p>
                  </div>

                  {/* Bloco financeiro principal */}
                  <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[#53636D]">Custo total ({profile.horizonYears} anos)</span>
                      <span className="text-2xl font-mono font-bold text-[#142B39] tabular-nums">
                        {formatBrl(r.tcoTotalBrl.base)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#EFF3F0] text-xs">
                      <div>
                        <span className="text-[11px] text-[#53636D] block">Preço de referência</span>
                        <span className="font-mono font-bold text-[#142B39] tabular-nums">
                          {formatBrl(m.preco_referencia_brl.ponto_simulacao)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-[#53636D] block">Luz estimada/mês</span>
                        <span className="font-mono font-bold text-[#0F5C52] tabular-nums">
                          ~{formatBrl(r.estimatedMonthlyEnergyBrl.base)}/mês
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Parcelamento separado de energia permanente (R03) */}
                  {r.monthlyInstallmentBrl !== null && r.duringInstallmentMonthlyTotalBrl !== null && (
                    <div className="rounded-xl bg-[#E6F2EF]/60 border border-[#C6E3DC] p-3 text-xs space-y-1">
                      <span className="font-semibold text-[#0F5C52] block text-[11px]">
                        Fluxo mensal em {profile.installmentsCount}x (parcela separada da luz)
                      </span>
                      <div className="flex justify-between font-mono text-[11px] text-[#142B39] tabular-nums">
                        <span>Meses 1–{profile.installmentsCount} (parcela + luz):</span>
                        <strong>{formatBrl(r.duringInstallmentMonthlyTotalBrl)}/mês</strong>
                      </div>
                      <div className="flex justify-between font-mono text-[11px] text-[#0F5C52] tabular-nums">
                        <span>Depois de quitar (só luz):</span>
                        <strong>{formatBrl(r.afterInstallmentMonthlyEnergyBrl)}/mês</strong>
                      </div>
                    </div>
                  )}

                  {/* NÍVEL COMPLEMENTAR */}
                  <div className="pt-2 border-t border-[#EFF3F0] space-y-2.5">
                    <div>
                      <NormativeBadge result={r} />
                    </div>

                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <div>
                        <dt className="text-[11px] text-[#53636D]">Instalação considerada</dt>
                        <dd className="font-mono font-semibold text-[#142B39] tabular-nums">
                          {formatBrl(r.installCostBrl)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[#53636D]">Garantia declarada</dt>
                        <dd className="font-semibold text-[#142B39]">
                          {Math.round(m.garantia.produto_meses / 12)} ano(s)
                          {m.garantia.compressor_meses
                            ? ` · ${Math.round(m.garantia.compressor_meses / 12)}a comp.`
                            : ''}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-xs text-[#4B5C66]">Cenários de variação do consumo (-15% a +25%)</dt>
                        <dd className="font-mono text-xs text-[#2D404C] tabular-nums mt-0.5">
                          {formatBrl(r.tcoTotalBrl.inferior)} a {formatBrl(r.tcoTotalBrl.superior)} em {profile.horizonYears} anos
                        </dd>
                      </div>
                    </dl>

                    {r.requiresAccreditedForExtendedWarranty && (
                      <p className="rounded-lg bg-[#FFF8EB] border border-[#F3D5A5] px-3 py-2 text-[11px] text-[#9A4D09] leading-snug">
                        <strong>Atenção à garantia:</strong> exige instalador credenciado pela marca para manter a cobertura estendida.
                      </p>
                    )}
                  </div>

                  {/* NÍVEL TÉCNICO EXPANSÍVEL */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => toggleTech(m.id)}
                      aria-expanded={isTechOpen}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C52] hover:text-[#142B39] py-2 min-h-[36px]"
                    >
                      <span>{isTechOpen ? 'Ocultar dados técnicos' : 'Ver ficha técnica e registro Inmetro'}</span>
                      {isTechOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isTechOpen && (
                      <div className="mt-2.5 pt-3 border-t border-[#EFF3F0] space-y-2 text-[11px] text-[#2D404C]">
                        <p>
                          <strong>Códigos exatos:</strong> Evap. <span className="font-mono">{m.codigo_evaporadora}</span> · Cond.{' '}
                          <span className="font-mono">{m.codigo_condensadora}</span>
                        </p>
                        <p>
                          <strong>Registro Inmetro:</strong> <span className="font-mono">{m.registro_inmetro.numero}</span> ·{' '}
                          {m.tensao_v} · Gás {m.fluido_refrigerante}
                        </p>
                        <p>
                          <strong>Consumo PBE (2.080h):</strong>{' '}
                          <span className="font-mono">{m.eficiencia_inmetro.consumo_anual_kwh} kWh/ano</span> · IDRS{' '}
                          <span className="font-mono">{formatNum(m.eficiencia_inmetro.idrs_wh_wh, 2)}</span>
                        </p>
                        <p>
                          <strong>Regra normativa:</strong> {r.normative.explanation}
                        </p>
                        <p>
                          <strong>Condições de garantia:</strong> {m.garantia.condicoes}
                        </p>
                        <p className="text-[#53636D]">
                          <strong>Observações e fonte:</strong> {m.informacoes_ausentes_ou_conflitantes} (Verificado em{' '}
                          {m.registro_inmetro.data_verificacao}).
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Continuidade comercial transparente (R05) */}
                <div className="pt-4 border-t border-[#EFF3F0] space-y-2">
                  <button
                    type="button"
                    onClick={() => handleSimulatedCommercialClick(m)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#142B39] text-[#142B39] hover:bg-[#142B39] hover:text-white text-xs font-bold transition-colors min-h-[44px]"
                  >
                    <span>Consultar oferta (Simulação)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <p className="text-[10px] text-[#53636D] text-center leading-snug">
                    Protótipo local · Link de loja inativo. Ao pesquisar, confira o código{' '}
                    <span className="font-mono text-[#142B39]">{m.codigo_evaporadora}</span> ({m.tensao_v.split(' ')[0]}V).
                  </p>
                  {simulatedClickId === m.id && (
                    <div className="rounded-lg bg-[#E6F2EF] border border-[#C6E3DC] p-2.5 text-[11px] text-[#0F5C52]">
                      Clique simulado registrado. Na versão publicada, este botão levará à loja com aviso claro de afiliado.
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* PASSO 6: Tabela Completa dos 8 Modelos (Tabela no desktop, Cards empilhados no mobile = zero overflow) */}
      <section className="bg-white border border-[#DCE4E0] rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAllModels((v) => !v)}
          aria-expanded={showAllModels}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-[#F8F9F6] transition-colors min-h-[60px]"
        >
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#142B39]">
              Ver todos os {catalog.modelos.length} modelos comparados
            </h2>
            <p className="text-xs text-[#53636D] mt-0.5">
              Ordene por custo total em {profile.horizonYears} anos, menor preço na compra ou eficiência energética.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C52] shrink-0 ml-4">
            <span>{showAllModels ? 'Recolher' : 'Expandir lista'}</span>
            {showAllModels ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showAllModels && (
          <div className="border-t border-[#EFF3F0] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#53636D] font-medium">Ordenar por:</span>
              {[
                { key: 'tco', label: `Menor custo em ${profile.horizonYears} anos` },
                { key: 'initial', label: 'Menor preço inicial' },
                { key: 'idrs', label: 'Maior eficiência (IDRS)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTableSort(opt.key as 'tco' | 'initial' | 'idrs')}
                  className={`px-3 py-1.5 rounded-lg border font-medium transition-colors min-h-[36px] ${
                    tableSort === opt.key
                      ? 'bg-[#142B39] text-white border-[#142B39]'
                      : 'bg-[#F8F9F6] text-[#2D404C] border-[#DCE4E0] hover:border-[#B8C7C0]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Versão Mobile (< 768px): Cards compactos sem scroll horizontal */}
            <div className="md:hidden space-y-3">
              {sortedAllModels.map((r) => (
                <div
                  key={r.model.id}
                  className="rounded-xl border border-[#DCE4E0] bg-[#F8F9F6] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#142B39]">
                        {formatModelName(r.model)}
                      </div>
                      <div className="font-mono text-[10px] text-[#53636D] mt-0.5">
                        {r.model.codigo_evaporadora}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-[10px] text-[#53636D]">{profile.horizonYears} anos</span>
                      <span className="font-mono font-bold text-sm text-[#142B39] tabular-nums">
                        {formatBrl(r.tcoTotalBrl.base)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <NormativeBadge result={r} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#DCE4E0] text-[11px]">
                    <div>
                      <span className="text-[#53636D] block">Inicial</span>
                      <span className="font-mono font-semibold text-[#142B39] tabular-nums">
                        {formatBrl(r.initialOutlayBrl)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#53636D] block">Luz/mês</span>
                      <span className="font-mono font-semibold text-[#0F5C52] tabular-nums">
                        {formatBrl(r.estimatedMonthlyEnergyBrl.base)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#53636D] block">Inmetro</span>
                      <span className="font-mono text-[#2D404C] tabular-nums">
                        {formatNum(r.model.eficiencia_inmetro.consumo_anual_kwh, 0)} kWh
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Versão Desktop (>= 768px): Tabela tabular alinhada */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DCE4E0] text-[#53636D] uppercase text-[10px] tracking-wider">
                    <th className="py-3 pr-3 font-semibold">Aparelho</th>
                    <th className="py-3 px-3 font-semibold">Classificação</th>
                    <th className="py-3 px-3 font-semibold text-right">Consumo PBE</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial + Inst.</th>
                    <th className="py-3 px-3 font-semibold text-right">Luz est./mês</th>
                    <th className="py-3 pl-3 font-semibold text-right">
                      Custo total ({profile.horizonYears} anos)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F0]">
                  {sortedAllModels.map((r) => (
                    <tr key={r.model.id} className="hover:bg-[#F8F9F6]">
                      <td className="py-3.5 pr-3">
                        <div className="font-bold text-[#142B39]">
                          {formatModelName(r.model)}
                        </div>
                        <div className="font-mono text-[10px] text-[#53636D]">
                          {r.model.codigo_evaporadora} · Reg. {r.model.registro_inmetro.numero}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <NormativeBadge result={r} />
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#2D404C]">
                        {formatNum(r.model.eficiencia_inmetro.consumo_anual_kwh, 1)} kWh/ano
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#2D404C]">
                        {formatBrl(r.initialOutlayBrl)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0F5C52] font-semibold">
                        {formatBrl(r.estimatedMonthlyEnergyBrl.base)}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono font-bold tabular-nums text-[#142B39]">
                        {formatBrl(r.tcoTotalBrl.base)}
                        <span className="block text-[10px] font-normal text-[#53636D]">
                          {formatBrl(r.tcoTotalBrl.inferior)}–{formatBrl(r.tcoTotalBrl.superior)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Rodapé de transparência e reporte de erro sem login (R06) */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-[#DCE4E0] text-xs text-[#53636D]">
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => {
              setShowReportModal((v) => !v);
              setReportSubmitted(false);
            }}
            className="inline-flex items-center gap-1.5 text-[#142B39] font-semibold hover:text-[#0F5C52] py-2 min-h-[36px]"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Encontrou algum erro nos dados? Avise sem cadastro</span>
          </button>

          <a
            href="/metodologia"
            className="inline-flex items-center gap-1 text-[#0F5C52] font-semibold hover:underline py-2 min-h-[36px]"
          >
            <span>Entender como calculamos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setShowTelemetry((v) => !v)}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#53636D] hover:text-[#142B39] py-2 min-h-[36px]"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Eventos locais ({telemetryEvents.length})</span>
        </button>
      </section>

      {/* Formulário inline de reporte de erro (R06) */}
      {showReportModal && (
        <section className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#142B39]">
              Avisar sobre preço, código ou etiqueta desatualizada
            </h3>
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="text-xs text-[#53636D] hover:text-[#142B39] px-2 py-1"
            >
              Fechar
            </button>
          </div>

          {reportSubmitted ? (
            <div className="rounded-xl bg-[#E6F2EF] border border-[#C6E3DC] p-4 text-xs text-[#0F5C52] space-y-1">
              <p className="font-bold">Obrigado! Aviso registrado neste ambiente local.</p>
              <p>Nenhum dado pessoal foi coletado.</p>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#142B39] mb-1">
                  Qual item está diferente?
                </span>
                <select
                  value={reportModelId}
                  onChange={(e) => setReportModelId(e.target.value)}
                  className="w-full sm:w-80 rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-xs"
                >
                  <option value="geral">Cálculo ou metodologia geral</option>
                  {catalog.modelos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.marca} {m.nome_comercial} ({m.codigo_evaporadora})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#142B39] mb-1">
                  O que você encontrou?
                </span>
                <textarea
                  rows={3}
                  required
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  placeholder="Ex.: Preço mudou bastante na loja, código da condensadora diferente ou atualização no Inmetro..."
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-xs focus:border-[#167568]"
                />
              </label>

              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#142B39] text-white text-xs font-semibold hover:bg-[#0E1F2A] transition-colors min-h-[42px]"
              >
                Enviar aviso sem cadastro
              </button>
            </form>
          )}
        </section>
      )}

      {/* Inspetor de telemetria local (apenas para auditoria técnica do protótipo) */}
      {showTelemetry && (
        <section className="bg-[#142B39] text-[#E0E8E4] rounded-2xl p-4 font-mono text-[11px] space-y-2">
          <div className="flex items-center justify-between text-[#92C9BF]">
            <span>Log em memória (ambiente local · sem cookies · sem envio externo)</span>
            <span>{telemetryEvents.length} eventos</span>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {telemetryEvents.map((ev, i) => (
              <div key={`${ev.timestamp}-${i}`} className="text-[#DCE4E0]">
                <span className="text-[#92C9BF]">{ev.timestamp.slice(11, 19)}</span>{' '}
                <span className="text-[#5EEAD4]">{ev.name}</span>{' '}
                <span className="text-[#CBD5D0]">{JSON.stringify(ev.payload)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
