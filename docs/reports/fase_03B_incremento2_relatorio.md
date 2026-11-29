# Relatório — Fase 03B (Incremento 2): Inteligência Financeira Mensal, Consistência e Enriquecimento Comercial

**Data:** 28/11/2026  
**Escopo:** Protagonismo do impacto mensal na conta de luz (mês de uso vs. média anualizada), revisão de consistência da base PBE, filtro de sanidade física e curadoria comercial de **42 modelos-âncora** em `9k`, `12k`, `18k` e `24k BTU`.

---

## 1. Revisão de Consistência das Contagens (Rastreabilidade Completa)

| Comparação | Origem da Diferença | Contagem Final Auditada |
|---|---|---|
| **1.560 previstos vs. 1.563 no Incremento 1 → 1.526 no Incremento 2** | Das `1.578` linhas Split Hi-Wall vigentes com IDRS+kWh, o script exploratório inicial deduplicava sem `numero_registro` e `ciclo` (`1.560`). O pipeline oficial usa a chave composta completa (`marca\|reg\|evap\|cond\|tensao\|ciclo\|btu`), removendo `7` duplicidades exatas e isolando `8` linhas (`4` pares) conflitantes → `1.563`. No Incremento 2, ao auditar os modelos de menor consumo, detectamos **37 anomalias físicas na planilha oficial do Inmetro** (ex.: `IDRS = 55` por vírgula ausente ou consumo mensal `~39,6 kWh` digitado na coluna anual de `2.080h`). Todas as 37 foram movidas para quarentena (`anomalous_official_data`), resultando em **1.526 modelos vigentes fisicamente íntegros**. | **1.526** Split Hi-Wall vigentes íntegros (correspondência exata com `manifest.json`, `search-index.json` e copy da Home) |
| **702 históricos previstos vs. 479 exportados** | Dos `702` registros não-vigentes com IDRS+kWh válidos no CSV completo, **201 são de outros tipos** (`85` Piso-teto, `81` Cassete, `35` Janela) e **501** são `Split Hi-Wall`. Removidas `22` duplicidades exatas de linha entre os 501, restam exatamente **479 registros históricos Split Hi-Wall únicos**. | **479** históricos Split Hi-Wall únicos |

---

## 2. Cobertura Comercial Alcançada (42 Modelos-Âncora)

| Capacidade | Total Técnico Vigente | Modelos com Preço Comercial | Cobertura Comercial | Marcas Cobertas na Faixa |
|---|---:|---:|---:|---|
| **9.000 BTU** | 326 | **12** | 3,7% | LG, Daikin, Midea, Samsung, Elgin, TCL, Gree, Consul (Bivolt), Hisense, Philco |
| **12.000 BTU** | 413 | **12** | 2,9% | Daikin, Elgin, LG, Midea, Gree, Samsung, TCL, Philco (Conv.), Hisense (Frio e Q/F) |
| **18.000 BTU** | 283 | **10** | 3,5% | Midea, Gree, Daikin, TCL, Philco, Samsung, LG, Agratto (Frio e Q/F) |
| **22k–24.000 BTU** | 278 | **8** | 2,9% | Elgin, LG, Gree, Midea, Hisense, Philco, Daikin (Frio e Q/F) |
| **30.000+ BTU** | 226 | **0** | 0% | Todos comparáveis por consumo mensal + preço manual |
| **TOTAL** | **1.526** | **42** | **2,8%** | **11 marcas distintas** (Inverter + Convencional, Frio + Quente/Frio, 220V + Bivolt) |

---

## 3. Qualidade e Permissões das Fontes Comerciais

- **Natureza dos preços:** todas as 42 entradas em `mvp/src/data/commercial_overrides.json` registram `tipo_preco`, `faixa_min`, `faixa_max`, `ponto_simulacao` e `data_verificacao = 2026-11-28`, classificando explicitamente quando o valor é faixa observada para a linha comercial vs. código exato.
- **Respeito às políticas da Amazon:** nenhum preço é apresentado como "preço atual da Amazon", nenhuma imagem proprietária da Amazon foi baixada/hospedada, e nenhum scraping automatizado foi realizado.
- **Garantias:** somente mantidas quando verificadas em fonte do fabricante (Elgin, Daikin, Gree, Philco) ou varejista documentado nos 8 modelos originais; nos demais 34 modelos, `garantia` permanece `null` ("Consultar fabricante") para jamais inventar condições.
- **Estimativa de manutenção comercial observada:** curar e conferir 42 modelos manualmente levou ~45–60 min. Uma revisão quinzenal de preços de referência para ~42–60 modelos-âncora estima-se em **~1h a 1h30 por quinzena** até a liberação da PA-API da Amazon (após 3 vendas qualificadas em produção).

---

## 4. Status Atualizado dos 7 Bloqueadores de Lançamento (Fase 03)

| ID | Bloqueador | Status Atual |
|---|---|---|
| **B1** | `og:image` em `.svg` (precisa `.png` 1200×630 para WhatsApp/redes) | **ABERTO** |
| **B2** | Domínio definitivo (`criterio.com.br` ocupado; placeholder `criterio.exemplo.br`) | **ABERTO** |
| **B3** | Git + CI/CD + rollback | **PARCIAL** (`.gitignore` e baseline Git criados; falta CI/CD remoto) |
| **B4** | Persistência real para Telemetria anônima e Reporte de Erros (R06) | **ABERTO** |
| **B5** | Adequação operacional LGPD (controlador + canal do titular em `/privacidade`) | **ABERTO** |
| **B6** | Validação humana moderada com 3–5 pessoas não técnicas | **ABERTO** |
| **B7** | Alerta de frescor de preço (>30 dias) + 3 testes E2E Playwright | **PARCIAL** (alerta >30 dias implementado e testado; faltam os 3 testes E2E) |
