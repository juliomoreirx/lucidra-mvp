# ADRs — Fase 03B (Pipeline de Dados e Generalização do Produto)

**Data:** 28/11/2026  
**Contexto:** Ampliação do catálogo de 8 modelos (12.000 BTU) para ~1.560 modelos técnicos vigentes (Split Hi-Wall de todas as capacidades) + ~702 registros históricos, mantendo custo R$ 0, zero backend e arquitetura estática.

---

## ADR-008 — Catálogo em 3 camadas particionado em JSON estático (sem banco de dados)

- **Status:** Aprovado (Fase 03B)
- **Decisão:** Separar os dados em três camadas independentes geradas por um pipeline determinístico local (`mvp/scripts/build-catalog.ts`):
  1. **Catálogo Técnico (`public/data/ac/split-*.json`):** 100% derivado do CSV oficial do PBE Inmetro (`Ativo + Incluido` com `IDRS > 0` e `kWh > 0`), particionado por faixa de capacidade BTU (`9k`, `12k`, `18k`, `24k`, `30k-plus`) + `search-index.json` compacto.
  2. **Camada Comercial (`src/data/commercial_overrides.json`):** curada separadamente e vinculada por `model_id` ou `pbe_key`, contendo nome comercial amigável, preço de referência com data, garantia confirmada e (futuramente) links comerciais.
  3. **Catálogo Histórico (`public/data/ac/historical.json`):** registros `Excluido`/`Inativo`/`Cancelado` com `IDRS > 0` e `kWh > 0`, carregado sob demanda exclusivamente no modo de substituição.
- **Justificativa:** Todos os ~1.560 Split Hi-Wall somam ~456 KB brutos; particionados por capacidade, cada partição custa ~18–25 KB gzip sob demanda. Evita banco de dados, backend, latência de API e custos operacionais.
- **Consequências:** A atualização mensal da base resume-se a substituir o CSV oficial e executar `npm run catalog:build`, sem risco de sobrescrever a camada comercial.

---

## ADR-009 — Identificador estável determinístico e preservação de enriquecimentos

- **Status:** Aprovado (Fase 03B)
- **Decisão:** Todo equipamento recebe um `id` determinístico e estável construído a partir da chave técnica composta normalizada (`marca + numero_registro + codigo_evaporadora + codigo_condensadora + tensao + ciclo + btu_nominal`), com aliases legados mapeados explicitamente (ex.: os 8 IDs originais da Fase 01B) para preservar retrocompatibilidade de URLs compartilháveis e enriquecimentos comerciais.
- **Justificativa:** Códigos comerciais semelhantes podem representar revisões, tensões (127V vs. 220V) ou combinações distintas de evaporadora/condensadora. Jamais agrupar revisões ou tensões diferentes sob o mesmo ID.
- **Consequências:** Atualizações do CSV detectam com precisão modelos adicionados, removidos, alterados ou duplicados no relatório de diff (`catalog_quality_report.json`), preservando intactos os registros em `commercial_overrides.json`.

---

## ADR-010 — Compatibilidade estrita de comparações e preços opcionais

- **Status:** Aprovado (Fase 03B)
- **Decisão:**
  1. **Compatibilidade:** Comparações financeiras e recomendações só operam entre modelos da **mesma faixa de capacidade BTU**, **tensão compatível** (Bivolt `127-220V` é compatível com `127V` e `220V`), **ciclo compatível** e **mesmo tipo de equipamento**.
  2. **Preços opcionais:** Distinguir explicitamente 4 estados de preço (`verified`, `stale` > 30 dias, `user` informado pelo consumidor, `unavailable`). Modelos com `priceStatus === 'unavailable'` nunca recebem preço artificial nem participam de rankings financeiros (TCO), mas continuam comparáveis por eficiência energética (kWh/ano, IDRS, conta de luz mensal estimada) e entram no TCO assim que o consumidor digita o preço encontrado na loja.
  3. **Quente/Frio:** Exibir aviso explícito de que o consumo PBE contempla exclusivamente o ciclo de refrigeração.
- **Justificativa:** Impede recomendações absurdas (como sugerir 9.000 BTU para substituir 18.000 BTU) e elimina qualquer risco de falsa precisão financeira.
