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
  History,
  Info,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import type {
  AcModelRecord,
  BtuBucket,
  CatalogManifest,
  CycleType,
  HighlightCard,
  HistoricalAcRecord,
  ModelTcoResult,
  SearchIndexEntry,
  TechnologyType,
  UsageProfile,
} from '../domain/types';
import {
  BTU_BUCKET_LABELS,
  DEFAULT_OLD_KWH_BY_BTU,
  DEFAULT_USAGE_PROFILE,
  computeAnnualHours,
  sanitizeUsageProfile,
} from '../domain/tcoEngine';
import { buildRecommendations } from '../domain/recommender';
import { searchCatalogIndex, searchHistoricalModels } from '../domain/search';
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
  manifest: CatalogManifest;
  initialModels: AcModelRecord[];
}

const BTU_OPTIONS: BtuBucket[] = ['9k', '12k', '18k', '24k', '30k-plus'];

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

const PAGE_SIZE = 12;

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

function NeutralAcSilhouette({ isInverter }: { isInverter: boolean }) {
  return (
    <div
      className="w-full h-14 rounded-xl bg-[#F8F9F6] border border-[#EFF3F0] flex items-center justify-between px-4"
      aria-hidden="true"
    >
      <svg width="104" height="32" viewBox="0 0 112 36" fill="none" className="text-[#142B39]">
        <rect x="2" y="4" width="108" height="28" rx="6" fill="#FFFFFF" stroke="#B8C7C0" strokeWidth="1.5" />
        <line x1="12" y1="24" x2="100" y2="24" stroke="#DCE4E0" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="16" y1="28" x2="96" y2="28" stroke="#167568" strokeWidth="1.5" strokeLinecap="round" strokeOpacity={isInverter ? '0.85' : '0.35'} />
        <circle cx="94" cy="13" r="2.2" fill={isInverter ? '#167568' : '#9A4D09'} />
        <rect x="14" y="11" width="22" height="4" rx="2" fill="#E0E8E4" />
      </svg>
      <span className="text-[10px] font-mono uppercase tracking-wider text-[#4B5C66] whitespace-nowrap shrink-0">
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
  if (tagLower.includes('potencial econ')) {
    return {
      roleLabel: 'Potencial econômico (estimativa)',
      pillClass: 'bg-[#FFF8EB] text-[#9A4D09] border border-[#F3D5A5]',
      borderClass: 'border-[#F3D5A5]',
      summaryNote: card.reason,
    };
  }
  if (tagLower.includes('selecionado')) {
    return {
      roleLabel: 'Selecionado por você',
      pillClass: 'bg-[#167568] text-white border border-[#167568]',
      borderClass: 'border-[#167568] shadow-[0_6px_24px_rgba(22,117,104,0.10)]',
      summaryNote: card.reason,
    };
  }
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
    summaryNote: 'Menor gasto mensal de energia no ciclo oficial Inmetro.',
  };
}

export default function AcComparator({ manifest, initialModels }: AcComparatorProps) {
  const [profile, setProfile] = useState<UsageProfile>(() => ({
    ...DEFAULT_USAGE_PROFILE,
  }));

  // Cache em memória das partições carregadas sob demanda
  const [partitionsCache, setPartitionsCache] = useState<Partial<Record<BtuBucket, AcModelRecord[]>>>({
    '12k': initialModels,
  });
  const [loadedFullBuckets, setLoadedFullBuckets] = useState<Record<string, boolean>>({});
  const [loadingPartition, setLoadingPartition] = useState(false);

  // Busca global sob demanda (Jornada B)
  const [searchIndex, setSearchIndex] = useState<SearchIndexEntry[] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  // Catálogo histórico sob demanda (Modo Substituir)
  const [historicalData, setHistoricalData] = useState<HistoricalAcRecord[] | null>(null);
  const [historicalQuery, setHistoricalQuery] = useState('');
  const [loadingHistorical, setLoadingHistorical] = useState(false);

  // Preços em edição local (antes de confirmar/aplicar)
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Estados de UI
  const [versionMismatch, setVersionMismatch] = useState(false);
  const [fromShare, setFromShare] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAllModels, setShowAllModels] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [tableSort, setTableSort] = useState<'tco' | 'initial' | 'idrs'>('tco');
  const [listFilterQuery, setListFilterQuery] = useState('');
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

  const loadPartition = async (bucket: BtuBucket) => {
    if (loadedFullBuckets[bucket]) return;
    const partInfo = manifest.partitions[bucket];
    if (!partInfo) return;
    setLoadingPartition(true);
    try {
      const res = await fetch(partInfo.file);
      if (res.ok) {
        const data = (await res.json()) as AcModelRecord[];
        setPartitionsCache((prev) => ({ ...prev, [bucket]: data }));
        setLoadedFullBuckets((prev) => ({ ...prev, [bucket]: true }));
      }
    } catch {
      // Fallback silencioso mantendo dados já disponíveis
    } finally {
      setLoadingPartition(false);
    }
  };

  const ensureSearchIndexLoaded = async () => {
    if (searchIndex !== null || loadingSearch) return;
    setLoadingSearch(true);
    try {
      const res = await fetch('/data/ac/search-index.json');
      if (res.ok) {
        const data = (await res.json()) as SearchIndexEntry[];
        setSearchIndex(data);
      }
    } finally {
      setLoadingSearch(false);
    }
  };

  const ensureHistoricalLoaded = async () => {
    if (historicalData !== null || loadingHistorical) return;
    setLoadingHistorical(true);
    try {
      const res = await fetch('/data/ac/historical.json');
      if (res.ok) {
        const data = (await res.json()) as HistoricalAcRecord[];
        setHistoricalData(data);
      }
    } finally {
      setLoadingHistorical(false);
    }
  };

  // Inicialização via URL compartilhável + carregamento em background da partição ativa
  useEffect(() => {
    const parsed = parseQueryToProfile(window.location.search);
    setProfile(parsed.profile);
    setVersionMismatch(parsed.versionMismatch);
    setFromShare(parsed.fromShare);
    void loadPartition(parsed.profile.btuBucket);

    trackEvent('tool_viewed', {
      category: 'ar_condicionado_split',
      btu_bucket: parsed.profile.btuBucket,
      has_custom_params: parsed.hasCustomParams,
    });
    if (parsed.fromShare) {
      trackEvent('share_visit_received', {
        mode: parsed.profile.mode,
      });
    }
    syncTelemetry();
  }, []);

  // Carrega partição sob demanda quando muda a faixa BTU
  useEffect(() => {
    void loadPartition(profile.btuBucket);
    setVisibleCount(PAGE_SIZE);
  }, [profile.btuBucket]);

  // Carrega histórico sob demanda apenas quando entra no modo substituir
  useEffect(() => {
    if (profile.mode === 'substituir') {
      void ensureHistoricalLoaded();
    }
  }, [profile.mode]);

  const updateProfile = (patch: Partial<UsageProfile>) => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      trackEvent('simulation_started', { mode: patch.mode ?? profile.mode });
      syncTelemetry();
    }

    setProfile((prev) => {
      const next = { ...prev, ...patch };
      // Se mudou a capacidade BTU e o usuário ainda usa estimativa padrão do antigo, atualiza o kWh padrão
      if (
        patch.btuBucket &&
        patch.btuBucket !== prev.btuBucket &&
        prev.oldModelSource === 'estimated_default'
      ) {
        next.oldModelAnnualKwhRef = DEFAULT_OLD_KWH_BY_BTU[patch.btuBucket];
      }
      return sanitizeUsageProfile(next);
    });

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

  const activeModels = useMemo(
    () => partitionsCache[profile.btuBucket] ?? [],
    [partitionsCache, profile.btuBucket]
  );

  const bundle = useMemo(
    () => buildRecommendations(activeModels, profile, manifest.data_verificacao),
    [activeModels, profile, manifest.data_verificacao]
  );

  const annualHours = useMemo(() => computeAnnualHours(profile), [profile]);

  const searchResults = useMemo(() => {
    if (!searchIndex || searchQuery.trim().length < 2) return [];
    return searchCatalogIndex(searchIndex, searchQuery, { limit: 8 });
  }, [searchIndex, searchQuery]);

  const historicalMatches = useMemo(() => {
    if (!historicalData || historicalQuery.trim().length < 2) return [];
    return searchHistoricalModels(historicalData, historicalQuery, profile.btuBucket, 6);
  }, [historicalData, historicalQuery, profile.btuBucket]);

  const handleSelectSearchedModel = (entry: SearchIndexEntry) => {
    const nextPinned = [entry.id, ...profile.pinnedModelIds.filter((id) => id !== entry.id)].slice(0, 4);
    updateProfile({
      btuBucket: entry.btu_bucket,
      voltageFilter: 'all',
      cycleFilter: 'all',
      technologyFilter: 'all',
      pinnedModelIds: nextPinned,
    });
    trackEvent('product_searched', {
      model_id: entry.id,
      btu_bucket: entry.btu_bucket,
      has_price: entry.has_price,
    });
    syncTelemetry();
    setSearchQuery('');
    pushToast(`${entry.marca} ${entry.codigo_evaporadora} adicionado à comparação (${BTU_BUCKET_LABELS[entry.btu_bucket]}).`);
  };

  const handleTogglePin = (modelId: string) => {
    const exists = profile.pinnedModelIds.includes(modelId);
    const nextPinned = exists
      ? profile.pinnedModelIds.filter((id) => id !== modelId)
      : [modelId, ...profile.pinnedModelIds].slice(0, 4);
    updateProfile({ pinnedModelIds: nextPinned });
  };

  const handleApplyUserPrice = (modelId: string, rawVal?: string) => {
    const valStr = (rawVal ?? priceDrafts[modelId] ?? '').replace(/\./g, '').replace(',', '.');
    const parsed = Number(valStr);
    if (!Number.isFinite(parsed) || parsed < 300 || parsed > 50000) {
      pushToast('Informe um preço válido entre R$ 300 e R$ 50.000.');
      return;
    }
    updateProfile({
      userPriceOverrides: {
        ...profile.userPriceOverrides,
        [modelId]: parsed,
      },
    });
    trackEvent('manual_price_entered', {
      model_id: modelId,
      btu_bucket: profile.btuBucket,
    });
    syncTelemetry();
    pushToast(`Preço de ${formatBrl(parsed)} aplicado ao cálculo.`);
  };

  const handleClearUserPrice = (modelId: string) => {
    const copy = { ...profile.userPriceOverrides };
    delete copy[modelId];
    const drafts = { ...priceDrafts };
    delete drafts[modelId];
    setPriceDrafts(drafts);
    updateProfile({ userPriceOverrides: copy });
  };

  const handleSelectHistorical = (hist: HistoricalAcRecord) => {
    updateProfile({
      oldModelAnnualKwhRef: Math.round(hist.consumo_anual_kwh),
      oldModelSource: 'official_historical',
      oldModelLabel: `${hist.marca} ${hist.codigo_evaporadora} (Reg. ${hist.numero_registro})`,
    });
    setHistoricalQuery('');
    pushToast(`Aparelho antigo definido: ${hist.marca} ${hist.codigo_evaporadora} (${hist.consumo_anual_kwh} kWh/ano).`);
  };

  const primaryWinner = bundle.highlights[0];
  const comparisonMetrics = useMemo(() => {
    if (!primaryWinner) return null;

    if (primaryWinner.kind === 'keep_current' && primaryWinner.keepCurrent) {
      const kc = primaryWinner.keepCurrent;
      const bestModel = bundle.pricedResults[0];
      const savings = bestModel?.tcoTotalBrl
        ? Math.round(bestModel.tcoTotalBrl.base - kc.tcoTotalBrl.base)
        : 0;
      return {
        winnerTitle: 'Manter seu equipamento atual',
        activeMonthBrl: kc.activeMonthEnergyBrl.base,
        activeMonthKwh: kc.activeMonthKwh.base,
        annualizedMonthlyBrl: kc.annualizedMonthlyEnergyBrl.base,
        monthlySavingsBrl: null as number | null,
        initialOutlay: 0 as number | null,
        totalTco: kc.tcoTotalBrl,
        diffLabel:
          savings > 0
            ? `Economia acumulada de ~${formatBrl(savings)} em ${profile.horizonYears} anos frente à troca mais econômica`
            : bestModel
            ? `Custo semelhante à troca no horizonte de ${profile.horizonYears} anos`
            : `Informe o preço de um modelo novo abaixo para comparar o retorno da troca`,
        whatChangesIt:
          'Se você passar a usar mais horas por dia, se a tarifa subir muito ou se o aparelho antigo precisar de reparo caro, a troca pode passar a compensar.',
      };
    }

    if (primaryWinner.modelResult) {
      const r = primaryWinner.modelResult;
      const cheapestInitial = [...bundle.pricedResults].sort(
        (a, b) => a.initialOutlayBrl! - b.initialOutlayBrl!
      )[0];
      const monthSave =
        r.activeMonthSavingsVsReferenceBrl && r.activeMonthSavingsVsReferenceBrl.base > 0.5
          ? r.activeMonthSavingsVsReferenceBrl.base
          : null;

      if (r.tcoTotalBrl === null) {
        return {
          winnerTitle: formatModelName(r.model),
          activeMonthBrl: r.activeMonthEnergyBrl.base,
          activeMonthKwh: r.activeMonthKwh.base,
          annualizedMonthlyBrl: r.annualizedMonthlyEnergyBrl.base,
          monthlySavingsBrl: monthSave,
          initialOutlay: null,
          totalTco: null,
          diffLabel: monthSave
            ? `Pode economizar ~${formatBrl(monthSave, 2)}/mês de uso frente ao modelo de maior consumo compatível. Informe o preço da loja para ver o custo total.`
            : `Informe o preço da loja em um ou mais cards abaixo para calcular o custo total em ${profile.horizonYears} anos.`,
          whatChangesIt:
            'Nenhum modelo desta seleção possui preço comercial cadastrado ainda. Digite o valor encontrado na loja nos cards abaixo para habilitar o comparativo financeiro completo.',
        };
      }

      if (profile.mode === 'substituir' && bundle.keepCurrent) {
        const diff = Math.round(bundle.keepCurrent.tcoTotalBrl.base - r.tcoTotalBrl.base);
        return {
          winnerTitle: formatModelName(r.model),
          activeMonthBrl: r.activeMonthEnergyBrl.base,
          activeMonthKwh: r.activeMonthKwh.base,
          annualizedMonthlyBrl: r.annualizedMonthlyEnergyBrl.base,
          monthlySavingsBrl: monthSave,
          initialOutlay: r.initialOutlayBrl,
          totalTco: r.tcoTotalBrl,
          diffLabel:
            diff > 0
              ? `Economiza ~${formatBrl(diff)} em ${profile.horizonYears} anos frente a manter o aparelho antigo`
              : 'Diferença pequena frente a manter o atual',
          whatChangesIt:
            'O ganho real depende do consumo efetivo do seu aparelho antigo e do custo de instalação na sua cidade.',
        };
      }

      const diffVsCheapest =
        cheapestInitial && cheapestInitial.model.id !== r.model.id && cheapestInitial.tcoTotalBrl
          ? Math.round(cheapestInitial.tcoTotalBrl.base - r.tcoTotalBrl.base)
          : 0;

      return {
        winnerTitle: formatModelName(r.model),
        activeMonthBrl: r.activeMonthEnergyBrl.base,
        activeMonthKwh: r.activeMonthKwh.base,
        annualizedMonthlyBrl: r.annualizedMonthlyEnergyBrl.base,
        monthlySavingsBrl: monthSave,
        initialOutlay: r.initialOutlayBrl,
        totalTco: r.tcoTotalBrl,
        diffLabel:
          diffVsCheapest > 0
            ? `Economiza ~${formatBrl(diffVsCheapest)} em ${profile.horizonYears} anos frente ao modelo mais barato na loja`
            : `Combina o menor preço inicial com o menor custo total em ${profile.horizonYears} anos`,
        whatChangesIt:
          r.requiresAccreditedForExtendedWarranty
            ? 'Exige instalador credenciado para preservar a garantia estendida; variações de preço na loja ou uso muito baixo também podem alterar a ordem.'
            : 'Promoções pontuais de preço na loja ou mudanças grandes no tempo de uso diário podem alterar a melhor escolha.',
      };
    }

    return null;
  }, [bundle, primaryWinner, profile.horizonYears, profile.mode]);

  // Gráfico em escala comum (apenas itens que possuem TCO financeiro conhecido)
  const chartItems = useMemo(() => {
    const maint = profile.annualMaintenanceBrl * profile.horizonYears;
    const items: Array<{
      id: string;
      label: string;
      role: string;
      product: number;
      install: number;
      energy: number;
      maint: number;
      total: number;
      isWinner: boolean;
    }> = [];

    for (const card of bundle.highlights) {
      if (card.kind === 'keep_current' && card.keepCurrent) {
        const energy = card.keepCurrent.estimatedAnnualEnergyBrl.base * profile.horizonYears;
        items.push({
          id: 'keep-current',
          label: 'Manter aparelho atual',
          role: 'Sem troca',
          product: 0,
          install: 0,
          energy,
          maint,
          total: card.keepCurrent.tcoTotalBrl.base,
          isWinner: bundle.highlights[0]?.kind === 'keep_current',
        });
      } else if (card.modelResult && card.modelResult.tcoTotalBrl !== null) {
        const r = card.modelResult;
        const productCost = r.totalInstallmentPriceBrl ?? r.effectiveProductPriceBrl!;
        const energy = r.estimatedAnnualEnergyBrl.base * profile.horizonYears;
        items.push({
          id: r.model.id,
          label: formatModelName(r.model, true),
          role: getCardCategoryMeta(card).roleLabel,
          product: productCost,
          install: r.installCostBrl,
          energy,
          maint,
          total: r.tcoTotalBrl!.base,
          isWinner: bundle.highlights[0]?.modelResult?.model.id === r.model.id,
        });
      }
    }
    return items;
  }, [bundle.highlights, profile.annualMaintenanceBrl, profile.horizonYears]);

  const commonMaxScale = useMemo(
    () => Math.max(...chartItems.map((i) => i.total), 1),
    [chartItems]
  );

  // Lista completa filtrável + ordenável + paginada (evita renderizar 400+ cards simultaneamente)
  const filteredAndSortedList = useMemo(() => {
    let base = [...bundle.allResults];
    if (listFilterQuery.trim().length > 0) {
      const q = listFilterQuery.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      base = base.filter((r) => {
        const hay = `${r.model.marca}${r.model.nome_comercial}${r.model.codigo_evaporadora}${r.model.codigo_condensadora}`
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        return hay.includes(q);
      });
    }

    if (tableSort === 'initial') {
      return base.sort((a, b) => {
        if (a.initialOutlayBrl === null && b.initialOutlayBrl === null) {
          return a.model.eficiencia_inmetro.consumo_anual_kwh - b.model.eficiencia_inmetro.consumo_anual_kwh;
        }
        if (a.initialOutlayBrl === null) return 1;
        if (b.initialOutlayBrl === null) return -1;
        return a.initialOutlayBrl - b.initialOutlayBrl;
      });
    }
    if (tableSort === 'idrs') {
      return base.sort(
        (a, b) => b.model.eficiencia_inmetro.idrs_wh_wh - a.model.eficiencia_inmetro.idrs_wh_wh
      );
    }
    // Padrão: modelos com TCO menor primeiro, depois modelos sem preço por menor consumo
    return base.sort((a, b) => {
      if (a.tcoTotalBrl === null && b.tcoTotalBrl === null) {
        return a.model.eficiencia_inmetro.consumo_anual_kwh - b.model.eficiencia_inmetro.consumo_anual_kwh;
      }
      if (a.tcoTotalBrl === null) return 1;
      if (b.tcoTotalBrl === null) return -1;
      return a.tcoTotalBrl.base - b.tcoTotalBrl.base;
    });
  }, [bundle.allResults, listFilterQuery, tableSort]);

  const paginatedList = useMemo(
    () => filteredAndSortedList.slice(0, visibleCount),
    [filteredAndSortedList, visibleCount]
  );

  const hasCoolingOnlyWarning = useMemo(
    () =>
      profile.cycleFilter === 'Quente/Frio' ||
      bundle.highlights.some((h) => h.modelResult?.coolingOnlyNote !== null),
    [profile.cycleFilter, bundle.highlights]
  );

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
    setPriceDrafts({});
    setSearchQuery('');
    setHistoricalQuery('');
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
    <div className="space-y-9">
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

      {/* JORNADA B: Busca instantânea de um aparelho encontrado na loja */}
      <section
        aria-label="Buscar modelo específico no catálogo oficial"
        className="bg-white border border-[#DCE4E0] rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_rgba(20,43,57,0.03)] space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <label htmlFor="ac-global-search" className="text-xs font-bold text-[#142B39] uppercase tracking-wider">
            Já encontrou um modelo na loja? Pesquise entre {manifest.total_models.toLocaleString('pt-BR')} aparelhos oficiais
          </label>
          <span className="text-[11px] text-[#4B5C66]">
            Aceita marca, nome ou código da etiqueta (mesmo sem hífens)
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#4B5C66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="ac-global-search"
            type="search"
            value={searchQuery}
            onFocus={() => void ensureSearchIndexLoaded()}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              void ensureSearchIndexLoaded();
            }}
            placeholder="Ex.: LG S3NQ120, TAC 12CTG2, Midea 18000, Gree, Daikin..."
            className="w-full rounded-xl border border-[#DCE4E0] bg-[#F8F9F6] focus:bg-white pl-10 pr-10 py-3 text-sm text-[#142B39] placeholder:text-[#6B7C86] focus:border-[#167568]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4B5C66] hover:text-[#142B39] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {loadingSearch && (
          <p className="text-xs text-[#4B5C66]">Carregando índice de busca oficial...</p>
        )}

        {searchQuery.trim().length >= 2 && !loadingSearch && (
          <div className="rounded-xl border border-[#DCE4E0] bg-[#F8F9F6] divide-y divide-[#EFF3F0] overflow-hidden">
            {searchResults.length === 0 ? (
              <p className="p-3.5 text-xs text-[#4B5C66]">
                Nenhum Split Hi-Wall vigente encontrado para “{searchQuery}”. Confira o código na etiqueta ou tente apenas a marca.
              </p>
            ) : (
              searchResults.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectSearchedModel(entry)}
                  className="w-full text-left px-4 py-3 hover:bg-white transition-colors flex flex-wrap items-center justify-between gap-2 min-h-[48px]"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-[#142B39]">
                      {entry.nome_comercial}{' '}
                      <span className="font-mono font-normal text-xs text-[#4B5C66]">
                        ({entry.codigo_evaporadora})
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4B5C66] flex flex-wrap gap-x-2">
                      <span>{BTU_BUCKET_LABELS[entry.btu_bucket]}</span>
                      <span>· {entry.tensao_norm}</span>
                      <span>· {entry.ciclo}</span>
                      <span>· {entry.tecnologia_norm}</span>
                      <span className="font-mono">· IDRS {formatNum(entry.idrs, 2)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        entry.has_price
                          ? 'bg-[#E6F2EF] text-[#0F5C52]'
                          : 'bg-[#EFF3F0] text-[#4B5C66]'
                      }`}
                    >
                      {entry.has_price ? 'Com preço ref.' : 'Informar preço'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C52]">
                      <Plus className="w-3.5 h-3.5" /> Comparar
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </section>

      {/* PASSO 1 e 2: Objetivo, Capacidade, Filtros e Perfil de Uso */}
      <section
        aria-label="Objetivo, capacidade e perfil de uso"
        className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-7 shadow-[0_2px_12px_rgba(20,43,57,0.03)] space-y-6"
      >
        {/* Objetivo do consumidor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#4B5C66] uppercase tracking-wider">
              1. Qual é a sua situação?
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-[#4B5C66] hover:text-[#142B39] px-2.5 py-2 rounded-lg hover:bg-[#EFF3F0] transition-colors min-h-[36px]"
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
              <span className="block text-xs text-[#4B5C66] mt-0.5">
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
              <span className="block text-xs text-[#4B5C66] mt-0.5">
                Descubra se a economia na luz paga o investimento ou se é melhor manter o atual.
              </span>
            </button>
          </div>
        </div>

        {/* Capacidade BTU e restrições técnicas (Compatibilidade estrita ADR-010) */}
        <div className="pt-5 border-t border-[#EFF3F0] space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#4B5C66] uppercase tracking-wider block">
              2. Capacidade e restrições técnicas
            </span>
            <p className="text-xs text-[#4B5C66]">
              Comparamos apenas modelos da mesma faixa de capacidade para manter a escolha compatível com o seu ambiente.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Capacidade em BTU">
            {BTU_OPTIONS.map((bucket) => {
              const active = profile.btuBucket === bucket;
              const count = manifest.partitions[bucket]?.count ?? 0;
              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => updateProfile({ btuBucket: bucket, pinnedModelIds: [] })}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[42px] ${
                    active
                      ? 'bg-[#142B39] text-white border-[#142B39]'
                      : 'bg-[#F8F9F6] text-[#142B39] border-[#DCE4E0] hover:border-[#B8C7C0]'
                  }`}
                >
                  <span>{BTU_BUCKET_LABELS[bucket]}</span>
                  <span className={`ml-1.5 font-mono text-[10px] ${active ? 'text-[#92C9BF]' : 'text-[#4B5C66]'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filtros enxutos: Tensão, Ciclo, Tecnologia */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <label className="block space-y-1">
              <span className="block text-xs font-semibold text-[#142B39]">Tensão elétrica</span>
              <select
                value={profile.voltageFilter}
                onChange={(e) =>
                  updateProfile({ voltageFilter: e.target.value as UsageProfile['voltageFilter'] })
                }
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2.5 text-xs font-medium text-[#142B39] min-h-[42px]"
              >
                <option value="all">Qualquer tensão (127V / 220V)</option>
                <option value="220V">220V (inclui Bivolt)</option>
                <option value="127V">127V (inclui Bivolt)</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-semibold text-[#142B39]">Ciclo</span>
              <select
                value={profile.cycleFilter}
                onChange={(e) =>
                  updateProfile({ cycleFilter: e.target.value as 'all' | CycleType })
                }
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2.5 text-xs font-medium text-[#142B39] min-h-[42px]"
              >
                <option value="all">Só Frio e Quente/Frio</option>
                <option value="Frio">Apenas Só Frio</option>
                <option value="Quente/Frio">Apenas Quente/Frio</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-semibold text-[#142B39]">Tecnologia</span>
              <select
                value={profile.technologyFilter}
                onChange={(e) =>
                  updateProfile({ technologyFilter: e.target.value as 'all' | TechnologyType })
                }
                className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2.5 text-xs font-medium text-[#142B39] min-h-[42px]"
              >
                <option value="all">Inverter e Convencional</option>
                <option value="Inverter">Apenas Inverter</option>
                <option value="Fixa">Apenas Convencional (On/Off)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Perfil de utilização */}
        <div className="pt-5 border-t border-[#EFF3F0] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#4B5C66] uppercase tracking-wider block">
                3. Como você pretende usar?
              </span>
              <p className="text-xs text-[#4B5C66] mt-0.5">
                Escolha um atalho ou ajuste os controles abaixo.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EFF3F0] text-xs self-start">
              <span className="text-[#4B5C66]">Total estimado:</span>
              <strong className="font-mono text-[#142B39] tabular-nums">
                {annualHours.toLocaleString('pt-BR')} h/ano
              </strong>
            </div>
          </div>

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
                  <span className={`text-[10px] ${active ? 'text-[#CBD5D0]' : 'text-[#4B5C66]'}`}>
                    {preset.hint}
                  </span>
                </button>
              );
            })}
          </div>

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
                        : 'bg-[#F8F9F6] text-[#4B5C66] border-[#DCE4E0] hover:border-[#B8C7C0]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#4B5C66] leading-snug">
                Exemplos ilustrativos. Use o valor de cada kWh na sua conta de luz (sem taxa fixa de iluminação pública).
              </p>
            </div>
          </div>

          {/* Bloco do aparelho atual no modo Substituir (com busca no catálogo histórico!) */}
          {profile.mode === 'substituir' && (
            <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#142B39] flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#9A4D09]" />
                      Seu aparelho atual ({BTU_BUCKET_LABELS[profile.btuBucket]})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        profile.oldModelSource === 'official_historical'
                          ? 'bg-[#E6F2EF] text-[#0F5C52]'
                          : profile.oldModelSource === 'user_kwh'
                          ? 'bg-[#EFF3F0] text-[#142B39]'
                          : 'bg-[#FFF8EB] text-[#9A4D09]'
                      }`}
                    >
                      {profile.oldModelSource === 'official_historical'
                        ? 'Registro oficial Inmetro (histórico)'
                        : profile.oldModelSource === 'user_kwh'
                        ? 'Consumo informado por você'
                        : 'Estimativa padrão (sem etiqueta)'}
                    </span>
                  </div>
                  {profile.oldModelLabel && (
                    <p className="text-xs font-semibold text-[#0F5C52]">
                      Selecionado: {profile.oldModelLabel}{' '}
                      <button
                        type="button"
                        onClick={() =>
                          updateProfile({
                            oldModelAnnualKwhRef: DEFAULT_OLD_KWH_BY_BTU[profile.btuBucket],
                            oldModelSource: 'estimated_default',
                            oldModelLabel: undefined,
                          })
                        }
                        className="ml-2 text-[#4B5C66] underline font-normal"
                      >
                        Voltar para estimativa padrão
                      </button>
                    </p>
                  )}
                  <p className="text-xs text-[#4B5C66] leading-relaxed">
                    Se souber o código do seu aparelho antigo, pesquise abaixo na base histórica do Inmetro ({manifest.total_historical} registros) ou digite o kWh/ano manualmente.
                  </p>
                </div>

                <label className="shrink-0 w-full sm:w-44">
                  <span className="block text-xs font-semibold text-[#142B39] mb-1">
                    Consumo (kWh/ano)
                  </span>
                  <input
                    type="number"
                    min={200}
                    max={4500}
                    step={25}
                    value={profile.oldModelAnnualKwhRef}
                    onChange={(e) =>
                      updateProfile({
                        oldModelAnnualKwhRef: Number(e.target.value),
                        oldModelSource: 'user_kwh',
                        oldModelLabel: undefined,
                      })
                    }
                    className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono font-semibold tabular-nums"
                  />
                </label>
              </div>

              {/* Busca no catálogo histórico */}
              <div className="space-y-2 pt-2 border-t border-[#DCE4E0]">
                <div className="relative">
                  <History className="w-4 h-4 text-[#4B5C66] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={historicalQuery}
                    onChange={(e) => setHistoricalQuery(e.target.value)}
                    placeholder={`Buscar modelo antigo em ${BTU_BUCKET_LABELS[profile.btuBucket]} (ex.: Daikin FTKP, Samsung AR12, LG, Gree)...`}
                    className="w-full rounded-xl border border-[#DCE4E0] bg-white pl-9 pr-3 py-2.5 text-xs text-[#142B39]"
                  />
                </div>
                {loadingHistorical && (
                  <p className="text-xs text-[#4B5C66]">Carregando registros históricos do Inmetro...</p>
                )}
                {historicalQuery.trim().length >= 2 && !loadingHistorical && (
                  <div className="rounded-xl border border-[#DCE4E0] bg-white divide-y divide-[#EFF3F0] overflow-hidden">
                    {historicalMatches.length === 0 ? (
                      <p className="p-3 text-xs text-[#4B5C66]">
                        Nenhum registro histórico com IDRS encontrado para “{historicalQuery}” em {BTU_BUCKET_LABELS[profile.btuBucket]}. Você pode manter a entrada manual de kWh/ano acima.
                      </p>
                    ) : (
                      historicalMatches.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => handleSelectHistorical(h)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-[#F8F9F6] flex flex-wrap items-center justify-between gap-2 text-xs min-h-[44px]"
                        >
                          <div>
                            <span className="font-bold text-[#142B39]">
                              {h.marca} {h.codigo_evaporadora}
                            </span>{' '}
                            <span className="font-mono text-[11px] text-[#4B5C66]">
                              (Reg. {h.numero_registro} · {h.status_modelo})
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-[#0F5C52]">
                            {h.consumo_anual_kwh} kWh/ano · Usar referência
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resumo de premissas + ajustes avançados */}
          <div className="pt-3 border-t border-[#EFF3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#4B5C66]">
              <strong className="text-[#142B39]">Premissas ativas:</strong> {profile.horizonYears} anos · instalação {formatBrl(profile.baseInstallCostBrl)} · manutenção {formatBrl(profile.annualMaintenanceBrl)}/ano · {profile.installmentsCount === 1 ? 'à vista' : `${profile.installmentsCount}x`}
            </p>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C52] hover:text-[#142B39] py-2 min-h-[36px] self-start sm:self-auto"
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
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-semibold text-[#142B39]">Manutenção anual (R$)</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  step={25}
                  value={profile.annualMaintenanceBrl}
                  onChange={(e) => updateProfile({ annualMaintenanceBrl: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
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
                <span className="block text-xs font-semibold text-[#142B39]">Forma de pagamento</span>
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

      {/* Aviso metodológico explícito para Quente/Frio */}
      {hasCoolingOnlyWarning && (
        <div className="rounded-xl border border-[#DCE4E0] bg-white px-4 py-3 text-xs text-[#2D404C] flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#167568] shrink-0 mt-0.5" />
          <p>
            <strong>Aviso sobre modelos Quente/Frio:</strong> a tabela oficial do PBE Inmetro mede exclusivamente o consumo em modo <strong>refrigeração</strong>. O uso no modo aquecimento não é contemplado na estimativa de energia abaixo.
          </p>
        </div>
      )}

      {/* Carregamento de partição */}
      {loadingPartition && activeModels.length === 0 && (
        <div className="rounded-2xl border border-[#DCE4E0] bg-white p-8 text-center text-sm text-[#4B5C66]">
          Carregando modelos oficiais de {BTU_BUCKET_LABELS[profile.btuBucket]}...
        </div>
      )}

      {/* Estado vazio (nenhum modelo compatível com os filtros) */}
      {!loadingPartition && bundle.allResults.length === 0 && (
        <div className="rounded-2xl border border-[#DCE4E0] bg-white p-6 text-center space-y-3">
          <p className="text-base font-bold text-[#142B39]">
            Nenhum modelo encontrado com os filtros atuais
          </p>
          <p className="text-xs text-[#4B5C66] max-w-md mx-auto">
            {bundle.headlineVerdict}
          </p>
          <button
            type="button"
            onClick={() =>
              updateProfile({ voltageFilter: 'all', cycleFilter: 'all', technologyFilter: 'all' })
            }
            className="px-4 py-2.5 rounded-xl bg-[#142B39] text-white text-xs font-semibold min-h-[42px]"
          >
            Limpar filtros técnicos
          </button>
        </div>
      )}

      {/* Resposta Principal */}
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
              ) : !bundle.hasPricedAlternatives ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#92C9BF] text-xs font-semibold">
                  Comparação de eficiência · Informe preços da loja para ver o TCO
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#92C9BF]">
                  {BTU_BUCKET_LABELS[profile.btuBucket]} · {annualHours.toLocaleString('pt-BR')} h/ano · {profile.horizonYears} anos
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {/* Protagonista: Impacto na conta de luz durante um mês de uso */}
            <div className="rounded-xl bg-[#167568]/25 border border-[#5EEAD4]/30 p-4 space-y-1">
              <span className="text-[11px] text-[#92C9BF] font-semibold block">
                Na conta de luz (mês de uso)
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-[#5EEAD4] tabular-nums block">
                ~{formatBrl(comparisonMetrics.activeMonthBrl, 2)}/mês
              </span>
              <span className="text-[11px] font-mono text-[#DCE4E0] block tabular-nums">
                {formatNum(comparisonMetrics.activeMonthKwh, 1)} kWh/mês
                {profile.monthsPerYear < 12
                  ? ` · média anual: ${formatBrl(comparisonMetrics.annualizedMonthlyBrl, 2)}/mês`
                  : ' · uso o ano todo'}
              </span>
            </div>

            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">
                Custo total em {profile.horizonYears} anos
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white tabular-nums block">
                {comparisonMetrics.totalTco ? formatBrl(comparisonMetrics.totalTco.base) : 'Aguardando preço'}
              </span>
              <span className="text-[11px] font-mono text-[#CBD5D0] tabular-nums">
                {comparisonMetrics.totalTco
                  ? `Cenários: ${formatBrl(comparisonMetrics.totalTco.inferior)} a ${formatBrl(comparisonMetrics.totalTco.superior)}`
                  : 'Eficiência mensal já calculada'}
              </span>
            </div>

            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">Desembolso inicial</span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white tabular-nums block">
                {comparisonMetrics.initialOutlay === null
                  ? 'Sem preço'
                  : comparisonMetrics.initialOutlay === 0
                  ? 'R$ 0'
                  : formatBrl(comparisonMetrics.initialOutlay)}
              </span>
              <span className="text-[11px] text-[#92C9BF]">
                {comparisonMetrics.initialOutlay === null
                  ? 'Informe o preço visto na loja'
                  : comparisonMetrics.initialOutlay === 0
                  ? 'Sem compra ou instalação'
                  : 'Aparelho + instalação'}
              </span>
            </div>

            <div className="rounded-xl bg-white/8 border border-white/10 p-4 space-y-1">
              <span className="text-[11px] text-[#CBD5D0] block">
                {comparisonMetrics.monthlySavingsBrl
                  ? `Economia: ~${formatBrl(comparisonMetrics.monthlySavingsBrl, 2)}/mês de uso`
                  : 'Impacto financeiro'}
              </span>
              <span className="text-xs font-semibold text-white leading-snug block pt-0.5">
                {comparisonMetrics.diffLabel}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col gap-2 text-xs text-[#CBD5D0]">
            <div className="flex items-start gap-2.5">
              <HelpCircle className="w-4 h-4 text-[#92C9BF] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-white">O que pode alterar esta escolha:</strong>{' '}
                {comparisonMetrics.whatChangesIt}
              </p>
            </div>
            <p className="text-[11px] text-[#92C9BF]">
              Universo considerado: <strong>{bundle.pricedCount}</strong> modelo(s) com preço ({bundle.exactVerifiedCount} verificado/informado · {bundle.lineEstimateCount} estimativa de linha) entre{' '}
              <strong>{bundle.totalCompatibleCount}</strong> modelos compatíveis em {BTU_BUCKET_LABELS[profile.btuBucket]}.
              Modelos sem preço participam apenas da comparação de consumo mensal.
            </p>
            {bundle.priceQualityWarning && (
              <p className="rounded-lg bg-[#FFF8EB]/15 border border-[#F3D5A5]/40 px-3 py-2 text-[11px] text-[#FDE68A] leading-relaxed">
                {bundle.priceQualityWarning}
              </p>
            )}
            {bundle.closeMarginWarning && (
              <p className="rounded-lg bg-white/8 border border-white/15 px-3 py-2 text-[11px] text-[#DCE4E0] leading-relaxed">
                {bundle.closeMarginWarning}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Gráfico em escala comum (apenas itens com custo total conhecido) */}
      {chartItems.length > 1 && (
        <section
          aria-label="Comparação visual de custos em escala comum"
          className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-7 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#142B39]">
              Para onde vai o seu dinheiro em {profile.horizonYears} anos
            </h2>
            <p className="text-xs text-[#4B5C66] mt-0.5">
              Todas as barras usam a mesma escala (R$ 0 até {formatBrl(commonMaxScale)}) apenas para modelos com preço conhecido.
            </p>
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
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF3F0] text-[#4B5C66]">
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
                    {item.product > 0 && <div style={{ width: `${pProd}%` }} className="bg-[#142B39] h-full" />}
                    {item.install > 0 && <div style={{ width: `${pInst}%` }} className="bg-[#53636D] h-full" />}
                    {item.energy > 0 && <div style={{ width: `${pEner}%` }} className="bg-[#167568] h-full" />}
                    {item.maint > 0 && <div style={{ width: `${pMaint}%` }} className="bg-[#C5D1CC] h-full" />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-3 border-t border-[#EFF3F0] text-xs text-[#4B5C66]">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#142B39]" /> Aparelho</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#53636D]" /> Instalação</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#167568]" /> Energia ({profile.horizonYears} anos)</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-[#C5D1CC]" /> Manutenção</span>
          </div>
        </section>
      )}

      {/* Cards de Produtos em 3 Níveis */}
      {bundle.highlights.length > 0 && (
        <section aria-label="Alternativas comparadas" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h2 className="text-xl font-bold tracking-[-0.02em] text-[#142B39]">
              Alternativas em destaque — {BTU_BUCKET_LABELS[profile.btuBucket]}
            </h2>
            <span className="text-xs text-[#4B5C66]">
              {bundle.allResults.length} modelos compatíveis ({bundle.pricedResults.length} com preço · {bundle.unpricedResults.length} somente técnicos)
            </span>
          </div>

          <div
            className={`grid grid-cols-1 gap-5 ${
              bundle.highlights.length === 2
                ? 'lg:grid-cols-2'
                : 'lg:grid-cols-3'
            }`}
          >
            {bundle.highlights.map((card, idx) => {
              const meta = getCardCategoryMeta(card);

              if (card.kind === 'keep_current' && card.keepCurrent) {
                const kc = card.keepCurrent;
                return (
                  <article
                    key={`keep-${idx}`}
                    className={`bg-white rounded-2xl p-5 sm:p-6 border-2 ${meta.borderClass} flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${meta.pillClass}`}>
                          {meta.roleLabel}
                        </span>
                        <span className="text-[11px] font-mono text-[#4B5C66]">Sem troca</span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-[#142B39]">{kc.label}</h3>
                        <p className="text-xs text-[#4B5C66] mt-1 leading-relaxed">{card.reason}</p>
                      </div>

                      <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F5C52]">Na conta de luz (mês de uso)</span>
                          <span className="text-xl font-mono font-bold text-[#0F5C52] tabular-nums">
                            ~{formatBrl(kc.activeMonthEnergyBrl.base, 2)}/mês
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#4B5C66] flex justify-between tabular-nums">
                          <span>{formatNum(kc.activeMonthKwh.base, 1)} kWh/mês de uso</span>
                          {profile.monthsPerYear < 12 && (
                            <span>Média ÷ 12m: {formatBrl(kc.annualizedMonthlyEnergyBrl.base, 2)}/mês</span>
                          )}
                        </div>
                        <div className="flex items-baseline justify-between text-xs pt-2 border-t border-[#EFF3F0]">
                          <span className="text-[#4B5C66]">Custo total ({profile.horizonYears} anos)</span>
                          <span className="font-mono font-bold text-base text-[#142B39] tabular-nums">
                            {formatBrl(kc.tcoTotalBrl.base)}
                          </span>
                        </div>
                      </div>

                      <dl className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-[#4B5C66] text-xs">Compra + instalação</dt>
                          <dd className="font-mono font-semibold text-[#142B39] mt-0.5">R$ 0</dd>
                        </div>
                        <div>
                          <dt className="text-[#4B5C66] text-xs">Referência usada</dt>
                          <dd className="font-mono font-semibold text-[#142B39] mt-0.5">
                            {profile.oldModelAnnualKwhRef} kWh/ano
                          </dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-[#4B5C66] text-xs">Cenários de variação do consumo (-15% a +25%)</dt>
                          <dd className="font-mono text-xs text-[#2D404C] mt-0.5 tabular-nums">
                            {formatBrl(kc.tcoTotalBrl.inferior)} a {formatBrl(kc.tcoTotalBrl.superior)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <p className="text-xs text-[#4B5C66] bg-[#F8F9F6] border border-[#EFF3F0] rounded-xl p-3 leading-relaxed">
                      {kc.confidenceNote}
                    </p>
                  </article>
                );
              }

              if (!card.modelResult) return null;
              const r = card.modelResult;
              const m = r.model;
              const isInverter = m.tecnologia_norm === 'Inverter';
              const isTechOpen = Boolean(expandedTech[m.id]);
              const isPinned = profile.pinnedModelIds.includes(m.id);

              return (
                <article
                  key={m.id}
                  className={`bg-white rounded-2xl p-5 sm:p-6 border ${meta.borderClass} flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${meta.pillClass}`}>
                        {meta.roleLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-[#4B5C66]">
                          {BTU_BUCKET_LABELS[m.btu_bucket]}
                        </span>
                        {isPinned && (
                          <button
                            type="button"
                            onClick={() => handleTogglePin(m.id)}
                            title="Remover seleção"
                            aria-label="Remover modelo da seleção"
                            className="p-1 text-[#4B5C66] hover:text-[#142B39]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <NeutralAcSilhouette isInverter={isInverter} />

                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5C66]">
                        {m.marca} · {m.ciclo} · {m.tensao_norm}
                      </span>
                      <h3 className="text-lg font-bold text-[#142B39] leading-snug">
                        {formatModelName(m)}
                      </h3>
                      <p className="text-xs text-[#4B5C66] mt-1 leading-relaxed">{meta.summaryNote}</p>
                    </div>

                    {/* Bloco financeiro principal: protagonismo do gasto mensal de uso + TCO */}
                    <div className="rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] p-4 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F5C52]">Luz no mês de uso</span>
                        <span className="text-xl font-mono font-bold text-[#0F5C52] tabular-nums">
                          ~{formatBrl(r.activeMonthEnergyBrl.base, 2)}/mês
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono text-[#4B5C66] tabular-nums">
                        <span>{formatNum(r.activeMonthKwh.base, 1)} kWh/mês</span>
                        {profile.monthsPerYear < 12 ? (
                          <span>Média ÷ 12m: {formatBrl(r.annualizedMonthlyEnergyBrl.base, 2)}/mês</span>
                        ) : (
                          <span>Anual: {formatBrl(r.estimatedAnnualEnergyBrl.base, 0)}/ano</span>
                        )}
                      </div>

                      {r.activeMonthSavingsVsReferenceBrl && r.activeMonthSavingsVsReferenceBrl.base > 0.5 && (
                        <div className="rounded-lg bg-[#E6F2EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F5C52] tabular-nums">
                          Economiza ~{formatBrl(r.activeMonthSavingsVsReferenceBrl.base, 2)}/mês de uso frente à referência
                        </div>
                      )}

                      {r.tcoTotalBrl !== null ? (
                        <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#EFF3F0] text-xs">
                          <div>
                            <span className="text-[11px] text-[#4B5C66] block">
                              {r.priceStatus === 'user'
                                ? 'Seu preço informado'
                                : r.priceStatus === 'verified_exact'
                                ? 'Ref. código exato'
                                : r.priceStatus === 'line_estimate'
                                ? 'Estimativa de linha'
                                : 'Ref. desatualizada (>30d)'}
                            </span>
                            <span className="font-mono font-bold text-[#142B39] tabular-nums">
                              {formatBrl(r.effectiveProductPriceBrl!)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-[#4B5C66] block">Total ({profile.horizonYears} anos)</span>
                            <span className="font-mono font-bold text-base text-[#142B39] tabular-nums">
                              {formatBrl(r.tcoTotalBrl.base)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-[#EFF3F0] space-y-1">
                          <span className="text-xs font-semibold text-[#9A4D09] block">Preço não cadastrado</span>
                          <p className="text-[11px] text-[#4B5C66]">
                            Informe o preço visto na loja para calcular o custo total em {profile.horizonYears} anos:
                          </p>
                        </div>
                      )}

                      {/* Entrada rápida de preço encontrado pelo consumidor */}
                      <div className="pt-2 border-t border-[#EFF3F0] flex items-center gap-2">
                        <input
                          type="number"
                          min={300}
                          max={50000}
                          step={50}
                          value={priceDrafts[m.id] ?? (r.priceStatus === 'user' ? String(r.effectiveProductPriceBrl) : '')}
                          onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          placeholder={r.tcoTotalBrl ? 'Usar outro preço (R$)' : 'Preço visto na loja (R$)'}
                          aria-label={`Informar preço em reais para ${formatModelName(m)}`}
                          className="flex-1 min-w-0 rounded-lg border border-[#DCE4E0] bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyUserPrice(m.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#142B39] text-white text-xs font-semibold hover:bg-[#0E1F2A] min-h-[34px] shrink-0"
                        >
                          Aplicar
                        </button>
                        {r.priceStatus === 'user' && (
                          <button
                            type="button"
                            onClick={() => handleClearUserPrice(m.id)}
                            title="Remover preço informado"
                            className="p-1.5 text-[#4B5C66] hover:text-[#142B39]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Parcelamento separado (R03) */}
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

                    {/* Nível Complementar */}
                    <div className="pt-2 border-t border-[#EFF3F0] space-y-2.5">
                      <div>
                        <NormativeBadge result={r} />
                      </div>

                      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div>
                          <dt className="text-xs text-[#4B5C66]">Instalação</dt>
                          <dd className="font-mono font-semibold text-[#142B39] tabular-nums">
                            {formatBrl(r.installCostBrl)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#4B5C66]">Garantia</dt>
                          <dd className="font-semibold text-[#142B39]">
                            {m.garantia
                              ? `${Math.round(m.garantia.produto_meses / 12)} ano(s)`
                              : 'Consultar fabricante'}
                          </dd>
                        </div>
                        {r.tcoTotalBrl && (
                          <div className="col-span-2">
                            <dt className="text-xs text-[#4B5C66]">Cenários de variação do consumo (-15% a +25%)</dt>
                            <dd className="font-mono text-xs text-[#2D404C] tabular-nums mt-0.5">
                              {formatBrl(r.tcoTotalBrl.inferior)} a {formatBrl(r.tcoTotalBrl.superior)} em {profile.horizonYears} anos
                            </dd>
                          </div>
                        )}
                      </dl>

                      {r.requiresAccreditedForExtendedWarranty && (
                        <p className="rounded-lg bg-[#FFF8EB] border border-[#F3D5A5] px-3 py-2 text-xs text-[#9A4D09] leading-snug">
                          <strong>Atenção à garantia:</strong> exige instalador credenciado pela marca para cobertura estendida.
                        </p>
                      )}
                    </div>

                    {/* Nível Técnico Expansível */}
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
                        <div className="mt-2 pt-3 border-t border-[#EFF3F0] space-y-2 text-xs text-[#2D404C]">
                          <p>
                            <strong>Códigos:</strong> Evap. <span className="font-mono">{m.codigo_evaporadora}</span> · Cond.{' '}
                            <span className="font-mono">{m.codigo_condensadora}</span>
                          </p>
                          <p>
                            <strong>Registro Inmetro:</strong> <span className="font-mono">{m.registro_inmetro.numero}</span> ·{' '}
                            {m.capacidade_btu.toLocaleString('pt-BR')} BTU/h · Gás {m.fluido_refrigerante}
                          </p>
                          <p>
                            <strong>Consumo PBE (2.080h):</strong>{' '}
                            <span className="font-mono">{m.eficiencia_inmetro.consumo_anual_kwh} kWh/ano</span> · IDRS{' '}
                            <span className="font-mono">{formatNum(m.eficiencia_inmetro.idrs_wh_wh, 2)}</span>
                          </p>
                          <p>
                            <strong>Regra normativa:</strong> {r.normative.explanation}
                          </p>
                          {m.garantia && (
                            <p>
                              <strong>Garantia:</strong> {m.garantia.condicoes}
                            </p>
                          )}
                          <p className="text-[#4B5C66]">
                            <strong>Fonte e observações:</strong> {m.informacoes_ausentes_ou_conflitantes} ({m.registro_inmetro.data_verificacao}).
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CTA Comercial Simulado (R05) */}
                  <div className="pt-3 border-t border-[#EFF3F0] space-y-2">
                    <button
                      type="button"
                      onClick={() => handleSimulatedCommercialClick(m)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#142B39] text-[#142B39] hover:bg-[#142B39] hover:text-white text-xs font-bold transition-colors min-h-[44px]"
                    >
                      <span>Consultar oferta (Simulação)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <p className="text-[11px] text-[#4B5C66] text-center leading-snug">
                      Protótipo local · Link inativo. Confira código{' '}
                      <span className="font-mono text-[#142B39]">{m.codigo_evaporadora}</span> ({m.tensao_norm}).
                    </p>
                    {simulatedClickId === m.id && (
                      <div className="rounded-lg bg-[#E6F2EF] border border-[#C6E3DC] p-2.5 text-xs text-[#0F5C52]">
                        Clique simulado registrado localmente.
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Lista Completa Paginada (Zero renderização massiva de DOM) */}
      {bundle.allResults.length > 0 && (
        <section className="bg-white border border-[#DCE4E0] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAllModels((v) => !v)}
            aria-expanded={showAllModels}
            className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-[#F8F9F6] transition-colors min-h-[60px]"
          >
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#142B39]">
                Explorar todos os {bundle.allResults.length} modelos compatíveis em {BTU_BUCKET_LABELS[profile.btuBucket]}
              </h2>
              <p className="text-xs text-[#4B5C66] mt-0.5">
                Filtre por nome/código, ordene por eficiência ou custo real e fixe qualquer aparelho na comparação acima.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C52] shrink-0 ml-4">
              <span>{showAllModels ? 'Recolher' : 'Expandir catálogo'}</span>
              {showAllModels ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          {showAllModels && (
            <div className="border-t border-[#EFF3F0] p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#4B5C66] font-medium">Ordenar:</span>
                  {[
                    { key: 'tco', label: `Menor custo (${profile.horizonYears}a)` },
                    { key: 'idrs', label: 'Maior eficiência (IDRS)' },
                    { key: 'initial', label: 'Menor preço inicial' },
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

                <input
                  type="search"
                  value={listFilterQuery}
                  onChange={(e) => {
                    setListFilterQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Filtrar lista por marca ou código..."
                  className="w-full sm:w-64 rounded-xl border border-[#DCE4E0] bg-[#F8F9F6] px-3 py-2 text-xs"
                />
              </div>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {paginatedList.map((r) => {
                  const pinned = profile.pinnedModelIds.includes(r.model.id);
                  return (
                    <div
                      key={r.model.id}
                      className="rounded-xl border border-[#DCE4E0] bg-[#F8F9F6] p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#142B39]">{formatModelName(r.model)}</div>
                          <div className="font-mono text-[11px] text-[#4B5C66]">
                            {r.model.codigo_evaporadora} · {r.model.tensao_norm} · {r.model.ciclo}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTogglePin(r.model.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 min-h-[34px] ${
                            pinned
                              ? 'bg-[#167568] text-white'
                              : 'bg-white border border-[#DCE4E0] text-[#142B39]'
                          }`}
                        >
                          {pinned ? 'Fixado' : '+ Comparar'}
                        </button>
                      </div>

                      <div>
                        <NormativeBadge result={r} />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#DCE4E0] text-[11px]">
                        <div>
                          <span className="text-[#4B5C66] block">Luz (mês uso)</span>
                          <span className="font-mono font-semibold text-[#0F5C52] tabular-nums">
                            ~{formatBrl(r.activeMonthEnergyBrl.base, 2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#4B5C66] block">PBE</span>
                          <span className="font-mono text-[#2D404C] tabular-nums">
                            {formatNum(r.model.eficiencia_inmetro.consumo_anual_kwh, 0)} kWh
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[#4B5C66] block">{profile.horizonYears} anos</span>
                          <span className="font-mono font-bold text-[#142B39] tabular-nums">
                            {r.tcoTotalBrl ? formatBrl(r.tcoTotalBrl.base) : 'Sem preço'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE4E0] text-[#4B5C66] uppercase text-[10px] tracking-wider">
                      <th className="py-3 pr-3 font-semibold">Aparelho</th>
                      <th className="py-3 px-3 font-semibold">Classificação</th>
                      <th className="py-3 px-3 font-semibold text-right">Consumo PBE</th>
                      <th className="py-3 px-3 font-semibold text-right">Luz (mês de uso)</th>
                      <th className="py-3 px-3 font-semibold text-right">Custo ({profile.horizonYears}a)</th>
                      <th className="py-3 pl-3 font-semibold text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF3F0]">
                    {paginatedList.map((r) => {
                      const pinned = profile.pinnedModelIds.includes(r.model.id);
                      return (
                        <tr key={r.model.id} className="hover:bg-[#F8F9F6]">
                          <td className="py-3.5 pr-3">
                            <div className="font-bold text-[#142B39]">{formatModelName(r.model)}</div>
                            <div className="font-mono text-[11px] text-[#4B5C66]">
                              {r.model.codigo_evaporadora} · {r.model.tensao_norm} · {r.model.ciclo}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <NormativeBadge result={r} />
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#2D404C]">
                            {formatNum(r.model.eficiencia_inmetro.consumo_anual_kwh, 1)} kWh/ano
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0F5C52] font-semibold">
                            ~{formatBrl(r.activeMonthEnergyBrl.base, 2)}
                            <span className="block text-[10px] font-normal text-[#4B5C66]">
                              {formatNum(r.activeMonthKwh.base, 1)} kWh/mês
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono font-bold tabular-nums text-[#142B39]">
                            {r.tcoTotalBrl ? formatBrl(r.tcoTotalBrl.base) : <span className="font-normal text-[#4B5C66]">Sem preço</span>}
                          </td>
                          <td className="py-3.5 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(r.model.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[34px] ${
                                pinned
                                  ? 'bg-[#167568] text-white'
                                  : 'bg-[#EFF3F0] text-[#142B39] hover:bg-[#DCE4E0]'
                              }`}
                            >
                              {pinned ? 'Fixado ✓' : '+ Comparar'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginação progressiva */}
              {visibleCount < filteredAndSortedList.length && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-5 py-2.5 rounded-xl bg-[#F8F9F6] border border-[#DCE4E0] hover:border-[#B8C7C0] text-xs font-semibold text-[#142B39] min-h-[42px]"
                  >
                    Mostrar mais ({visibleCount} de {filteredAndSortedList.length} exibidos)
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Rodapé de transparência e reporte de erro (R06) */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-[#DCE4E0] text-xs text-[#4B5C66]">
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
          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4B5C66] hover:text-[#142B39] py-2 min-h-[36px]"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Eventos locais ({telemetryEvents.length})</span>
        </button>
      </section>

      {showReportModal && (
        <section className="bg-white border border-[#DCE4E0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#142B39]">
              Avisar sobre preço, código ou etiqueta desatualizada
            </h3>
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="text-xs text-[#4B5C66] hover:text-[#142B39] px-2 py-1"
            >
              Fechar
            </button>
          </div>

          {reportSubmitted ? (
            <div className="rounded-xl bg-[#E6F2EF] border border-[#C6E3DC] p-4 text-xs text-[#0F5C52]">
              <p className="font-bold">Obrigado! Aviso registrado neste ambiente local (zero dados pessoais).</p>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#142B39] mb-1">Item ou código afetado</span>
                <input
                  type="text"
                  value={reportModelId}
                  onChange={(e) => setReportModelId(e.target.value)}
                  className="w-full sm:w-80 rounded-xl border border-[#DCE4E0] bg-white px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-[#142B39] mb-1">Descreva a divergência</span>
                <textarea
                  rows={3}
                  required
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2.5 text-xs"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#142B39] text-white text-xs font-semibold min-h-[42px]"
              >
                Enviar aviso sem cadastro
              </button>
            </form>
          )}
        </section>
      )}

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
