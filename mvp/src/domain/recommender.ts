import type {
  AcModelRecord,
  HighlightCard,
  RecommendationBundle,
  UsageProfile,
} from './types';
import { evaluateCatalogModels } from './tcoEngine';

/**
 * Seleciona até 3 alternativas relevantes (R04), sem forçar 3 quando os dados
 * sustentarem apenas 1 ou 2, e preservando "Manter equipamento atual" como
 * recomendação legítima no modo substituição.
 */
export function buildRecommendations(
  models: AcModelRecord[],
  rawProfile: Partial<UsageProfile>
): RecommendationBundle {
  const { results, keepCurrent, profile } = evaluateCatalogModels(models, rawProfile);

  const sortedByTco = [...results].sort((a, b) => a.tcoTotalBrl.base - b.tcoTotalBrl.base);
  const sortedByInitial = [...results].sort((a, b) => a.initialOutlayBrl - b.initialOutlayBrl);
  const sortedByEfficiency = [...results].sort(
    (a, b) => a.model.eficiencia_inmetro.consumo_anual_kwh - b.model.eficiencia_inmetro.consumo_anual_kwh
  );

  const bestTco = sortedByTco[0];
  const lowestInitial = sortedByInitial[0];
  const mostEfficient = sortedByEfficiency[0];

  const highlights: HighlightCard[] = [];
  const addedModelIds = new Set<string>();
  let headlineVerdict = '';
  let uncertaintyWarning: string | null = null;

  if (profile.mode === 'substituir' && keepCurrent && bestTco) {
    const keepBetterBase = keepCurrent.tcoTotalBrl.base <= bestTco.tcoTotalBrl.base;
    const keepBetterInferior = keepCurrent.tcoTotalBrl.inferior <= bestTco.tcoTotalBrl.inferior;
    const keepBetterSuperior = keepCurrent.tcoTotalBrl.superior <= bestTco.tcoTotalBrl.superior;

    // Zona de incerteza: decisão muda entre hipótese 0.85 e 1.25
    if (keepBetterInferior !== keepBetterSuperior) {
      uncertaintyWarning =
        'Resultado na zona de incerteza: a vantagem financeira entre manter o aparelho atual ou trocar depende do consumo real no seu ambiente (muda entre as hipóteses -15% e +25%). Evite decidir apenas por economia de energia.';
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
        reason: `Entre os modelos vigentes, ${bestTco.model.marca} ${bestTco.model.codigo_evaporadora} apresenta o menor custo acumulado em ${profile.horizonYears} anos.`,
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
  } else if (bestTco) {
    // Modo Compra Nova
    const lowUsage = bestTco.annualHours < 300;

    if (lowUsage) {
      headlineVerdict = `Com uso baixo (${bestTco.annualHours} h/ano), a diferença anual de energia entre os modelos é pequena. Pagar muito a mais apenas por eficiência máxima dificilmente se paga na conta de luz.`;
    } else if (bestTco.model.id !== lowestInitial.model.id && bestTco.paybackYearsVsReference) {
      const pb = bestTco.paybackYearsVsReference;
      const pbStr =
        pb.base < 1.5
          ? `${Math.round(pb.inferior * 12)} a ${Math.round(pb.superior * 12)} meses`
          : `${pb.inferior.toFixed(1).replace('.', ',')} a ${pb.superior.toFixed(1).replace('.', ',')} anos`;
      headlineVerdict = `Para ${bestTco.annualHours} h/ano, o ${bestTco.model.marca} (${bestTco.model.codigo_evaporadora}) entrega o menor custo total em ${profile.horizonYears} anos — o valor extra frente ao modelo mais barato se paga em cerca de ${pbStr}.`;
    } else {
      headlineVerdict = `Para ${bestTco.annualHours} h/ano, o ${bestTco.model.marca} (${bestTco.model.codigo_evaporadora}) combina o menor desembolso inicial com o menor custo total estimado em ${profile.horizonYears} anos.`;
    }

    highlights.push({
      tag: 'Menor Custo em ' + profile.horizonYears + ' Anos',
      reason: `Melhor equilíbrio entre preço de referência, instalação e consumo laboratorial PBE.`,
      kind: 'model',
      modelResult: bestTco,
    });
    addedModelIds.add(bestTco.model.id);

    if (lowestInitial && !addedModelIds.has(lowestInitial.model.id)) {
      highlights.push({
        tag: 'Menor Desembolso Inicial',
        reason: `Menor valor de entrada (R$ ${lowestInitial.initialOutlayBrl.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} com instalação), útil se o orçamento inicial for restrito.`,
        kind: 'model',
        modelResult: lowestInitial,
      });
      addedModelIds.add(lowestInitial.model.id);
    }

    if (mostEfficient && !addedModelIds.has(mostEfficient.model.id)) {
      highlights.push({
        tag: 'Maior Eficiência no PBE',
        reason: `Menor consumo laboratorial (${mostEfficient.model.eficiencia_inmetro.consumo_anual_kwh} kWh/ano, IDRS ${mostEfficient.model.eficiencia_inmetro.idrs_wh_wh.toFixed(2).replace('.', ',')}). Avalie se a diferença inicial compensa no seu uso.`,
        kind: 'model',
        modelResult: mostEfficient,
      });
      addedModelIds.add(mostEfficient.model.id);
    }
  }

  return {
    mode: profile.mode,
    headlineVerdict,
    uncertaintyWarning,
    highlights: highlights.slice(0, 3),
    allResults: sortedByTco,
    keepCurrent,
  };
}
