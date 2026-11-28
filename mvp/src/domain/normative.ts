import type { NormativeEvaluation } from './types';

/**
 * Regras normativas verificadas em 28/11/2026:
 * - Portaria Inmetro nº 550, de 10/09/2026 (DOU 11/09/2026), revogando a Portaria nº 269/2021.
 * - Pisos confirmados em 100% das fontes oficiais para Split Hi-Wall:
 *   Classe A >= 7,00 Wh/Wh | Classe B >= 6,00 Wh/Wh.
 * - Abaixo de 6,00 Wh/Wh (C/D/E/F): isolado por divergência entre fontes secundárias
 *   até conferência direta do Anexo I PDF da Portaria nº 550/2026.
 */
export const NORMATIVE_RULE_REF = 'Portaria Inmetro nº 550/2026 (revogou Portaria nº 269/2021) — PBE';
export const NORMATIVE_RETAIL_TRANSITION_END = '31/12/2027';

export function evaluateNormativeStatus(
  idrs: number,
  registeredClassRaw: string
): NormativeEvaluation {
  const registeredClass = registeredClassRaw.trim().toUpperCase();

  if (idrs >= 7.0) {
    return {
      registeredClass,
      idrs,
      currentRuleEquivalent: 'A',
      hasTransitionDifference: registeredClass !== 'A',
      ruleReference: NORMATIVE_RULE_REF,
      explanation:
        'IDRS igual ou superior a 7,00 Wh/Wh: enquadra-se na Classe A da régua vigente (Portaria Inmetro nº 550/2026).',
    };
  }

  if (idrs >= 6.0) {
    const isTransition = registeredClass === 'A';
    return {
      registeredClass,
      idrs,
      currentRuleEquivalent: 'B',
      hasTransitionDifference: isTransition,
      ruleReference: NORMATIVE_RULE_REF,
      explanation: isTransition
        ? `Registrado no PBE como Classe A na régua anterior (piso 5,50 Wh/Wh), com comercialização legal no varejo durante a transição até ${NORMATIVE_RETAIL_TRANSITION_END}. Na régua vigente (A ≥ 7,00; B ≥ 6,00), este IDRS corresponde à Classe B.`
        : 'IDRS entre 6,00 e 6,99 Wh/Wh: corresponde à Classe B na régua vigente (Portaria Inmetro nº 550/2026).',
    };
  }

  // Isolamento normativo para IDRS < 6,00 (sem exibir letra recalculada não verificada)
  return {
    registeredClass,
    idrs,
    currentRuleEquivalent: 'below_B_isolated',
    hasTransitionDifference: registeredClass === 'A' || registeredClass === 'B',
    ruleReference: NORMATIVE_RULE_REF,
    explanation: `Registrado no PBE como Classe ${registeredClass}. O IDRS de ${idrs.toFixed(2).replace('.', ',')} Wh/Wh está abaixo do piso da Classe B vigente (6,00 Wh/Wh). A letra equivalente exata (C a F) não é recalculada aqui até conferência direta do Anexo I consolidado da Portaria nº 550/2026.`,
  };
}
