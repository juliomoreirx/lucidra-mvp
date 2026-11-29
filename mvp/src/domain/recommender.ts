import type {
  AcModelRecord,
  HighlightCard,
  ModelTcoResult,
  RecommendationBundle,
  UsageProfile,
} from './types';
import {
  BTU_BUCKET_LABELS,
  evaluateCatalogModels,
  filterCompatibleModels,
  sanitizeUsageProfile,
} from './tcoEngine';

/**
 * Seleciona alternativas relevantes estritamente dentro do conjunto compatível
 * (mesma capacidade BTU, tensão, ciclo e tecnologia filtrados).
 * Nunca inclui modelos sem preço em rankings financeiros como se tivessem preço.
 */
export function buildRecommendations(
  models: AcModelRecord[],
  rawProfile: Partial<UsageProfile>,
  referenceDateIso = '2026-11-28'
): RecommendationBundle {
  const cleanProfile = sanitizeUsageProfile(rawProfile);

  // Filtragem de compatibilidade estrita (ADR-010)
  const compatibleModels = filterCompatibleModels(models, {
    btuBucket: cleanProfile.btuBucket,
    voltage: cleanProfile.voltageFilter,
    cycle: cleanProfile.cycleFilter,
    technology: cleanProfile.technologyFilter,
  });

  const { results, keepCurrent, profile } = evaluateCatalogModels(
    compatibleModels,
    cleanProfile,
    referenceDateIso
  );

  const pricedResults = results
    .filter((r) => r.tcoTotalBrl !== null && r.initialOutlayBrl !== null)
    .sort((a, b) => a.tcoTotalBrl!.base - b.tcoTotalBrl!.base);

  // Separação estrita (Fase 05): preços exatos verificados/informados vs estimativas de linha comercial
  const verifiedPricedResults = pricedResults.filter(
    (r) => r.priceStatus === 'verified_exact' || r.priceStatus === 'user'
  );
  const estimatedPricedResults = pricedResults.filter(
    (r) => r.priceStatus === 'line_estimate' || r.priceStatus === 'stale'
  );

  const unpricedResults = results
    .filter((r) => r.tcoTotalBrl === null)
    .sort(
      (a, b) =>
        a.model.eficiencia_inmetro.consumo_anual_kwh -
        b.model.eficiencia_inmetro.consumo_anual_kwh
    );

  const allSorted: ModelTcoResult[] = [...verifiedPricedResults, ...estimatedPricedResults, ...unpricedResults];

  const exactVerifiedCount = verifiedPricedResults.length;
  const lineEstimateCount = estimatedPricedResults.length;

  const highlights: HighlightCard[] = [];
  const addedModelIds = new Set<string>();
  let headlineVerdict = '';
  let uncertaintyWarning: string | null = null;
  let priceQualityWarning: string | null = null;
  let closeMarginWarning: string | null = null;

  // Caso 0: Nenhum modelo compatível com os filtros
  if (results.length === 0) {
    return {
      mode: profile.mode,
      btuBucket: profile.btuBucket,
      headlineVerdict: `Nenhum modelo encontrado em ${BTU_BUCKET_LABELS[profile.btuBucket]} com os filtros atuais. Experimente flexibilizar tensão, ciclo ou tecnologia.`,
      uncertaintyWarning: null,
      priceQualityWarning: null,
      closeMarginWarning: null,
      hasPricedAlternatives: false,
      pricedCount: 0,
      exactVerifiedCount: 0,
      lineEstimateCount: 0,
      totalCompatibleCount: 0,
      highlights: [],
      allResults: [],
      pricedResults: [],
      unpricedResults: [],
      keepCurrent,
    };
  }

  // Primeiro: modelos fixados pelo consumidor (Jornada B) que sejam compatíveis com a capacidade atual
  const pinnedResults = profile.pinnedModelIds
    .map((id) => results.find((r) => r.model.id === id))
    .filter((r): r is ModelTcoResult => Boolean(r));

  // Caso 1: Há modelos com preço exato verificado ou informado pelo usuário (base para recomendação financeira)
  const financialPool = verifiedPricedResults.length > 0 ? verifiedPricedResults : estimatedPricedResults;
  const isPreliminaryOnly = verifiedPricedResults.length === 0 && estimatedPricedResults.length > 0;

  if (financialPool.length > 0) {
    const bestTco = financialPool[0];
    const lowestInitial = [...financialPool].sort(
      (a, b) => a.initialOutlayBrl! - b.initialOutlayBrl!
    )[0];
    const mostEfficient = [...results].sort(
      (a, b) =>
        a.model.eficiencia_inmetro.consumo_anual_kwh -
        b.model.eficiencia_inmetro.consumo_anual_kwh
    )[0];
    const bestEstimatedCheaper =
      verifiedPricedResults.length > 0 &&
      estimatedPricedResults.length > 0 &&
      estimatedPricedResults[0].tcoTotalBrl!.base < bestTco.tcoTotalBrl!.base
        ? estimatedPricedResults[0]
        : null;

    if (profile.mode === 'substituir' && keepCurrent) {
      const keepBetterBase = keepCurrent.tcoTotalBrl.base <= bestTco.tcoTotalBrl!.base;
      const keepBetterInferior = keepCurrent.tcoTotalBrl.inferior <= bestTco.tcoTotalBrl!.inferior;
      const keepBetterSuperior = keepCurrent.tcoTotalBrl.superior <= bestTco.tcoTotalBrl!.superior;

      if (keepBetterInferior !== keepBetterSuperior) {
        uncertaintyWarning =
          'Resultado na zona de incerteza: a vantagem financeira entre manter o aparelho atual ou trocar depende do consumo real no seu ambiente (muda entre os cenários -15% e +25%). Evite decidir apenas por economia de energia.';
      }

      if (keepBetterBase) {
        headlineVerdict =
          bestTco.annualHours < 300
            ? `Com uso estimado de ${bestTco.annualHours} h/ano, trocar um aparelho que ainda funciona não se paga apenas pela conta de luz. Manter o equipamento atual tende a ser a opção mais econômica.`
            : `No horizonte de ${profile.horizonYears} anos, manter o equipamento atual tem custo total estimado menor (R$ ${keepCurrent.tcoTotalBrl.base.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}) do que investir na troca agora.`;

        highlights.push({
          tag: 'Menor Custo Estimado',
          reason: 'Manter seu aparelho atual evita desembolso imediato de aquisição e instalação.',
          kind: 'keep_current',
          keepCurrent,
        });

        highlights.push({
          tag: 'Se precisar trocar (Menor TCO)',
          reason: `Entre os modelos compatíveis com preço, ${bestTco.model.marca} ${bestTco.model.codigo_evaporadora} apresenta o menor custo acumulado em ${profile.horizonYears} anos.`,
          kind: 'model',
          modelResult: bestTco,
        });
        addedModelIds.add(bestTco.model.id);
      } else {
        const pb = bestTco.paybackYearsVsReference;
        const pbText = pb
          ? `prazo estimado de retorno entre ${pb.inferior.toFixed(1).replace('.', ',')} e ${pb.superior.toFixed(1).replace('.', ',')} anos`
          : 'retorno estimado dentro do horizonte analisado';

        headlineVerdict = `No seu perfil de ${bestTco.annualHours} h/ano, a substituição por um Inverter eficiente tende a compensar no horizonte de ${profile.horizonYears} anos (${pbText} com ${bestTco.model.marca} ${bestTco.model.codigo_evaporadora}).`;

        highlights.push({
          tag: 'Melhor TCO na Substituição',
          reason: `Menor custo total em ${profile.horizonYears} anos considerando aparelho, instalação e energia estimada.`,
          kind: 'model',
          modelResult: bestTco,
        });
        addedModelIds.add(bestTco.model.id);

        highlights.push({
          tag: 'Referência: Manter Atual',
          reason: `Custo estimado de manter o equipamento antigo sem troca em ${profile.horizonYears} anos.`,
          kind: 'keep_current',
          keepCurrent,
        });

        if (mostEfficient && !addedModelIds.has(mostEfficient.model.id)) {
          highlights.push({
            tag: 'Maior Eficiência no PBE',
            reason: `Menor consumo laboratorial (${mostEfficient.model.eficiencia_inmetro.consumo_anual_kwh} kWh/ano, IDRS ${mostEfficient.model.eficiencia_inmetro.idrs_wh_wh.toFixed(2).replace('.', ',')}).`,
            kind: 'model',
            modelResult: mostEfficient,
          });
          addedModelIds.add(mostEfficient.model.id);
        }
      }
    } else {
      const lowUsage = bestTco.annualHours < 300;
      if (isPreliminaryOnly) {
        headlineVerdict = `Em ${BTU_BUCKET_LABELS[profile.btuBucket]}, ainda não há preços verificados para código exato — apenas estimativas de faixa comercial (${estimatedPricedResults.length} modelos). Preliminarmente, ${bestTco.model.marca} (${bestTco.model.codigo_evaporadora}) aparece como alternativa potencialmente econômica; informe o preço real visto na loja antes de decidir.`;
      } else if (lowUsage) {
        headlineVerdict = `Com uso baixo (${bestTco.annualHours} h/ano), a diferença anual de energia entre os modelos é pequena. Pagar muito a mais apenas por eficiência máxima dificilmente se paga na conta de luz.`;
      } else if (bestTco.model.id !== lowestInitial.model.id && bestTco.paybackYearsVsReference) {
        const pb = bestTco.paybackYearsVsReference;
        const pbStr =
          pb.base < 1.5
            ? `${Math.round(pb.inferior * 12)} a ${Math.round(pb.superior * 12)} meses`
            : `${pb.inferior.toFixed(1).replace('.', ',')} a ${pb.superior.toFixed(1).replace('.', ',')} anos`;
        headlineVerdict = `Entre os ${verifiedPricedResults.length} modelos com preço verificado/informado em ${BTU_BUCKET_LABELS[profile.btuBucket]}, o ${bestTco.model.marca} (${bestTco.model.codigo_evaporadora}) entrega o menor custo total em ${profile.horizonYears} anos para ${bestTco.annualHours} h/ano — o valor extra frente ao mais barato se paga em cerca de ${pbStr}.`;
      } else {
        headlineVerdict = `Entre os ${verifiedPricedResults.length} modelos com preço verificado/informado em ${BTU_BUCKET_LABELS[profile.btuBucket]}, o ${bestTco.model.marca} (${bestTco.model.codigo_evaporadora}) combina o menor desembolso inicial com o menor custo total estimado em ${profile.horizonYears} anos.`;
      }

      highlights.push({
        tag: isPreliminaryOnly
          ? 'Potencial econômico (estimativa)'
          : `Menor Custo em ${profile.horizonYears} Anos`,
        reason: isPreliminaryOnly
          ? 'Baseado em estimativa de faixa da linha comercial (não é recomendação categórica). Informe o preço real da loja.'
          : 'Menor custo total entre os modelos com preço exato verificado ou informado por você.',
        kind: 'model',
        modelResult: bestTco,
      });
      addedModelIds.add(bestTco.model.id);

      if (bestEstimatedCheaper && !addedModelIds.has(bestEstimatedCheaper.model.id)) {
        highlights.push({
          tag: 'Potencial econômico (estimativa)',
          reason: `Pode custar menos em ${profile.horizonYears} anos, mas usa estimativa de preço da linha comercial (confira o preço exato na loja).`,
          kind: 'model',
          modelResult: bestEstimatedCheaper,
        });
        addedModelIds.add(bestEstimatedCheaper.model.id);
      }

      if (lowestInitial && !addedModelIds.has(lowestInitial.model.id)) {
        highlights.push({
          tag: 'Menor Desembolso Inicial',
          reason: `Menor valor de entrada (R$ ${lowestInitial.initialOutlayBrl!.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} com instalação), útil se o orçamento inicial for restrito.`,
          kind: 'model',
          modelResult: lowestInitial,
        });
        addedModelIds.add(lowestInitial.model.id);
      }

      if (mostEfficient && !addedModelIds.has(mostEfficient.model.id) && highlights.length < 3) {
        highlights.push({
          tag: 'Menor Consumo Energético',
          reason: `Menor consumo oficial no PBE entre todos os modelos compatíveis (${mostEfficient.model.eficiencia_inmetro.consumo_anual_kwh} kWh/ano, IDRS ${mostEfficient.model.eficiencia_inmetro.idrs_wh_wh.toFixed(2).replace('.', ',')}).`,
          kind: 'model',
          modelResult: mostEfficient,
        });
        addedModelIds.add(mostEfficient.model.id);
      }
    }

    // Incluir modelos fixados pelo usuário que ainda não estejam nos destaques
    for (const pinned of pinnedResults) {
      if (!addedModelIds.has(pinned.model.id)) {
        highlights.push({
          tag: 'Selecionado por você',
          reason:
            pinned.priceStatus === 'unavailable'
              ? 'Informe o preço visto na loja para incluir no cálculo de custo total.'
              : 'Adicionado manualmente para comparação direta.',
          kind: 'model',
          modelResult: pinned,
        });
        addedModelIds.add(pinned.model.id);
      }
    }
  } else {
    // Caso 2: Apenas modelos técnicos (sem preço comercial cadastrado ainda) — NUNCA inventa preço!
    const topEfficient = unpricedResults[0];
    headlineVerdict = `Encontramos ${unpricedResults.length} modelos oficiais em ${BTU_BUCKET_LABELS[profile.btuBucket]} sem preço cadastrado. O mais econômico na conta de luz é ${topEfficient.model.marca} (${topEfficient.model.codigo_evaporadora}, ~R$ ${topEfficient.activeMonthEnergyBrl.base.toFixed(2).replace('.', ',')}/mês de uso). Informe o preço encontrado na loja para calcular o custo total em ${profile.horizonYears} anos.`;

    if (profile.mode === 'substituir' && keepCurrent) {
      highlights.push({
        tag: 'Referência: Manter Atual',
        reason: `Custo estimado de manter o equipamento antigo em ${profile.horizonYears} anos. Informe o preço de um modelo novo abaixo para comparar.`,
        kind: 'keep_current',
        keepCurrent,
      });
    }

    for (const pinned of pinnedResults) {
      highlights.push({
        tag: 'Selecionado por você',
        reason: 'Informe o preço visto na loja para calcular o custo total em ' + profile.horizonYears + ' anos.',
        kind: 'model',
        modelResult: pinned,
      });
      addedModelIds.add(pinned.model.id);
    }

    for (const r of unpricedResults) {
      if (highlights.length >= 3) break;
      if (addedModelIds.has(r.model.id)) continue;
      highlights.push({
        tag: highlights.length === 0 ? 'Maior Eficiência no PBE' : 'Alta Eficiência (Sem preço)',
        reason: `Consumo oficial de ${r.model.eficiencia_inmetro.consumo_anual_kwh} kWh/ano (IDRS ${r.model.eficiencia_inmetro.idrs_wh_wh.toFixed(2).replace('.', ',')}). Informe o preço da loja para ver o TCO.`,
        kind: 'model',
        modelResult: r,
      });
      addedModelIds.add(r.model.id);
    }
  }

  // Se houver menos de 3 destaques mas existirem modelos técnicos eficientes, complementa para comparação de consumo (sem preço)
  if (highlights.length < 3 && unpricedResults.length > 0 && profile.mode === 'novo') {
    for (const r of unpricedResults) {
      if (highlights.length >= 3) break;
      if (addedModelIds.has(r.model.id)) continue;
      highlights.push({
        tag: 'Alta Eficiência (Sem preço)',
        reason: `Gasto estimado de ~R$ ${r.activeMonthEnergyBrl.base.toFixed(2).replace('.', ',')}/mês de uso. Informe o preço da loja para ver o custo total.`,
        kind: 'model',
        modelResult: r,
      });
      addedModelIds.add(r.model.id);
    }
  }

  // Avisos de qualidade de preço e margem estreita (evita recomendações excessivamente confiantes)
  if (pricedResults.length > 0) {
    const top1 = pricedResults[0];
    if (top1.priceStatus === 'line_estimate' || top1.priceStatus === 'stale' || lineEstimateCount > 0) {
      priceQualityWarning =
        top1.priceStatus === 'line_estimate' || top1.priceStatus === 'stale'
          ? 'Atenção: o primeiro colocado usa estimativa de preço da linha comercial (não cotação verificada do código exato). Informe o preço real encontrado na loja para uma decisão definitiva.'
          : `Parte dos modelos comparados (${lineEstimateCount} de ${pricedResults.length}) usa estimativa de faixa da linha comercial. Confirme sempre o preço exato na loja.`;
    }

    if (pricedResults.length >= 2) {
      const top2 = pricedResults[1];
      const diffBrl = Math.abs(top2.tcoTotalBrl!.base - top1.tcoTotalBrl!.base);
      const diffPct = diffBrl / Math.max(top1.tcoTotalBrl!.base, 1);
      if (diffBrl < 250 || diffPct < 0.05) {
        closeMarginWarning = `Margem estreita: a diferença entre o 1º e o 2º colocado é de apenas ~R$ ${Math.round(diffBrl)} em ${profile.horizonYears} anos (${(diffPct * 100).toFixed(1).replace('.', ',')}%). Pequenas promoções de loja ou variações de consumo podem inverter a ordem.`;
      }
    }
  }

  return {
    mode: profile.mode,
    btuBucket: profile.btuBucket,
    headlineVerdict,
    uncertaintyWarning,
    priceQualityWarning,
    closeMarginWarning,
    hasPricedAlternatives: pricedResults.length > 0,
    pricedCount: pricedResults.length,
    exactVerifiedCount,
    lineEstimateCount,
    totalCompatibleCount: results.length,
    highlights: highlights.slice(0, 4),
    allResults: allSorted,
    pricedResults,
    unpricedResults,
    keepCurrent,
  };
}
