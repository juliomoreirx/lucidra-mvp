# Fase 03B — Ampliação Estratégica do Catálogo e Engenharia de Dados

**Data:** 28/11/2026  
**Fonte auditada:** `experimento_01/pbe_inmetro_condicionadores_ar.csv` (7.770 linhas oficiais do PBE Inmetro)  
**Escopo desta etapa:** Diagnóstico quantitativo, arquitetura do pipeline de dados, separação técnico/comercial, evolução de UX e plano incremental — **sem refatoração de código ou provisionamento de infraestrutura antes de aprovação**.

---

## 1. Diagnóstico Quantitativo da Base Oficial PBE Inmetro

A auditoria automatizada sobre as **7.770 linhas** do CSV oficial revelou a seguinte estrutura real:

| Camada da Base | Linhas | Observação Técnica |
|---|---:|---|
| Total bruto no CSV oficial | **7.770** | 29 colunas oficiais (inclui `Rotação`, `Função`, `Tensão`, `Fluido`, `IDRS`, `Consumo Anual`, `Status do Registro` e `Status do Modelo`). |
| Registros vigentes (`Status Registro = Ativo` **E** `Status Modelo = Incluido`) | **3.459** | Apenas 44,5% da base está simultaneamente ativa e incluída. |
| Vigentes **sem** IDRS ou kWh válidos | **1.031** | Campos técnicos vazios (registros incompletos/pré-IDRS) — **devem ser rejeitados** na camada de comparação. |
| **Vigentes tecnicamente válidos (IDRS > 0 e kWh > 0)** | **2.428** | Correspondem a **2.334 combinações técnicas únicas** (`94` duplicidades exatas de linha; `118` códigos com >1 linha por revisão/tensão/registro). |
| **Históricos/excluídos/cancelados com IDRS e kWh válidos** | **702** | Base excelente para o modo **"Trocar meu antigo ou manter?"**, permitindo buscar o modelo antigo real do consumidor. |

### Distribuição dos 2.428 registros vigentes válidos por tipo de equipamento
- **Split Hi-Wall (residencial):** **1.578** linhas (**1.560 únicos**, **61 marcas**) — 65,0% de toda a base válida.
- **Split Cassete:** 336 linhas (13,8%) — majoritariamente comercial.
- **Split Piso-Teto:** 275 linhas (11,3%) — majoritariamente comercial.
- **Janela:** 239 linhas (9,8%) — nicho residencial específico (expansão futura).

---

## 2. Matriz de Cobertura — Split Hi-Wall Residencial (1.578 vigentes válidos)

| Capacidade | Total | Inverter | Fixa | Só Frio | Quente/Frio | 127V / Bivolt | 220V | Gás R-32 | IDRS ≥ 7,00 (A atual) | IDRS 6,00–6,99 (B atual) | IDRS < 6,00 (Isolado) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **9.000 BTU** | **337** | 306 | 31 | 213 | 124 | 13 | 324 | 289 | 139 | 40 | 158 |
| **12.000 BTU** | **423** | 388 | 35 | 274 | 149 | 26 | 397 | 360 | 191 | 55 | 177 |
| **18.000 BTU** | **296** | 274 | 22 | 190 | 106 | 0 | 296 | 248 | 119 | 58 | 119 |
| **22k–24.000 BTU** | **288** | 264 | 24 | 183 | 105 | 0 | 288 | 238 | 115 | 48 | 125 |
| **30.000 BTU** | **180** | 162 | 18 | 127 | 53 | 0 | 180 | 150 | 78 | 22 | 80 |
| **> 33.000 BTU** | **51** | 51 | 0 | 24 | 27 | 0 | 51 | 50 | 17 | 9 | 25 |
| **< 8.000 BTU** | **3** | 3 | 0 | 1 | 2 | 0 | 3 | 3 | 2 | 1 | 0 |
| **TOTAL HI-WALL** | **1.578** | **1.448** | **130** | **1.012** | **566** | **39** | **1.539** | **1.338** | **661** | **233** | **684** |

### Achados estratégicos críticos da matriz
1. **As 4 capacidades residenciais principais (`9k`, `12k`, `18k`, `22k–24k`) somam 1.344 modelos (85,2%)**; incluindo `30.000 BTU`, chega-se a **1.524 modelos (96,6%)**.
2. **Impacto massivo da transição normativa (Portaria nº 550/2026):** na tabela PBE, **1.273** Split Hi-Wall ainda aparecem como `Classe A`, mas apenas **661** (51,9% deles) atingem o piso atual `IDRS ≥ 7,00`. Mostrar essa diferença sobre **toda** a base de Split Hi-Wall transforma o Critério em ferramenta única no Brasil.
3. **127V/Bivolt é um diferencial real em 9k e 12k:** há 39 modelos vigentes 127V/Bivolt concentrados em 9.000 e 12.000 BTU — consumidores em imóveis sem rede 220V hoje ficavam sem resposta.
4. **Registro vigente ≠ disponibilidade comercial:** entre as 61 marcas de Split Hi-Wall, há marcas importadoras/white-label com dezenas de códigos registrados sem estoque ativo no varejo nacional (ex.: VIX, HQ, Prime Air, Techfrio, Vertys, VG, PSG). Isso torna **obrigatória** a separação entre Catálogo Técnico e Catálogo Comercial.

---

## 3. Separação entre Catálogo Técnico, Comercial e Histórico

Em vez de escolher entre "8 modelos com preço" ou "1.500 modelos com preço inventado", adotamos uma arquitetura em **3 camadas independentes**:

1. **Catálogo Técnico (`catalog_technical` — 100% automatizado do PBE Inmetro):**
   - Cobre **todos os ~1.560 Split Hi-Wall vigentes únicos** (todas as capacidades, 127V/220V, Frio e Quente/Frio, Inverter e Fixa, R-32 e R-410A).
   - Contém apenas dados oficiais verificados: marca, códigos evaporadora/condensadora, registro PBE, capacidade BTU, ciclo, tensão, rotação, fluido, IDRS, kWh/ano, enquadramento Portaria nº 550/2026 e data da extração.
   - **Sem preço inventado:** quando um modelo existe apenas na camada técnica, o usuário vê consumo anual/mensal estimado, eficiência real e **pode digitar o preço que encontrou na loja** para calcular o TCO completo na hora!
2. **Camada Comercial (`catalog_commercial` — curadoria enxuta / enriquecimento progressivo):**
   - Tabela separada vinculada por `model_id` contendo: nome comercial amigável, faixa de preço de referência, ponto de simulação, data de verificação, garantia confirmada (e se exige credenciado), status de disponibilidade e (no futuro) ASIN/link comercial.
   - **Regra anti-obsolescência:** preços com `data_verificacao > 30 dias` exibem aviso discreto de verificação; modelos sem preço recente permanecem plenamente comparáveis via preço informado pelo usuário.
3. **Catálogo Histórico (`catalog_historical` — ~702 registros excluídos/cancelados com IDRS+kWh):**
   - Usado exclusivamente como **autocomplete no modo "Trocar meu antigo ou manter?"**, reduzindo a incerteza da estimativa do aparelho antigo quando o usuário encontra o código do equipamento que já tem em casa.

---

## 4. Arquitetura do Pipeline de Dados Local (Reproduzível e Pronto para CI)

Um pipeline local determinístico em TypeScript/Node (`mvp/scripts/build-catalog.ts`), sem banco de dados e sem AWS:

```text
[pbe_inmetro_condicionadores_ar.csv] + [commercial_overrides.json]
        │
        ▼  (1) Ingestão & Validação de Esquema (colunas obrigatórias, tipos numéricos)
        ▼  (2) Normalização (marcas: MIDEA/SPRINGER MIDEA, faixas BTU, tensões, R32/R410a)
        ▼  (3) Deduplicação & Detecção de Revisões (chave composta + log de conflitos)
        ▼  (4) Classificação (vigentes válidos → Técnico | inativos com kWh → Histórico | sem kWh → Quarentena)
        ▼  (5) Merge Não-Destrutivo com Camada Comercial (preservando rastreabilidade e lacunas)
        ▼  (6) Particionamento Estático + Relatório de Qualidade
        │
        ├──► mvp/public/data/ac/index.json          (~45 KB: índice leve para busca instantânea)
        ├──► mvp/public/data/ac/split-9k.json       (~20 KB gzip)
        ├──► mvp/public/data/ac/split-12k.json      (~25 KB gzip)
        ├──► mvp/public/data/ac/split-18k.json      (~18 KB gzip)
        ├──► mvp/public/data/ac/split-24k.json      (~18 KB gzip)
        ├──► mvp/public/data/ac/split-30k-plus.json (~15 KB gzip)
        ├──► mvp/public/data/ac/historical.json     (~25 KB gzip — sob demanda no modo Substituir)
        └──► docs/reports/catalog_quality_report.json (cobertura, duplicidades, lacunas, frescor)
```

- **Desempenho:** mesmo com **1.560 modelos Split Hi-Wall**, o JSON completo bruto ocupa apenas `456 KB`. Particionando por capacidade BTU (`split-9k.json`, `split-12k.json`, etc.), o navegador carrega sob demanda **apenas ~18–25 KB (gzip)** da faixa escolhida — zero necessidade de backend ou banco de dados!

---

## 5. Auditoria Arquitetural — Impacto sobre o Código Existente (`mvp/src/`)

**Boa notícia:** o motor matemático (`tcoEngine.ts`, `normative.ts`, `recommender.ts`) **não tem acoplamento rígido** a 12.000 BTU, 220V, Só Frio, R-32 ou 8 modelos. O mapeamento exato de generalizações necessárias é enxuto:

| Arquivo | Dependência rígida encontrada | Generalização necessária |
|---|---|---|
| `src/domain/types.ts` | `preco_referencia_brl` obrigatório; `garantia` obrigatória | Tornar `commercial?: CommercialOverlay` opcional; adicionar `userPriceOverrides?: Record<string, number>` em `UsageProfile` e `btuBucket` no modelo. |
| `src/domain/tcoEngine.ts` | Assume `model.preco_referencia_brl.ponto_simulacao` sempre presente; `oldModelAnnualKwhRef` default fixo `900` | Resolver preço na ordem: `userOverride ?? commercial?.ponto_simulacao ?? null`. Quando `null`, calcular normalmente energia mensal/anual e marcar `tcoTotalBrl: null` ("Informe o preço da loja"). Ajustar referência padrão do aparelho antigo por faixa BTU (`9k: 700`, `12k: 900`, `18k: 1350`, `24k: 1800`, `30k: 2200`). |
| `src/domain/recommender.ts` | Ordena todos os modelos assumindo `tcoTotalBrl` numérico | Ranquear por TCO apenas modelos com preço (comercial ou informado pelo usuário) **dentro da mesma faixa BTU**; nunca misturar capacidades diferentes como substitutos equivalentes. |
| `src/domain/shareState.ts` | String WhatsApp com `"12.000 BTU"` fixo | Incluir `btu`, `ciclo`, `v`, `tec`, `ids` (modelos fixados) e preços customizados na URL compartilhável. |
| `src/pages/index.astro` & `custo-real.astro` | Import estático de `ac_12k.json` e copy fixa de 8 modelos / 12.000 BTU | Carregar metadados/demonstração do catálogo particionado; manter rota principal `/ar-condicionado/custo-real` com seletor de capacidade (e futuro suporte a URLs amigáveis por faixa se desejado). |
| `src/components/AcComparator.tsx` | Hardcode `'ar_condicionado_12k'`, badge `'12.000 BTU'`, texto do aparelho antigo | Adicionar barra compacta de **Capacidade (BTU) + Busca por marca/código + Filtros (Tensão, Ciclo, Tecnologia)**, input inline "Informar preço visto na loja" e seleção de até 3–4 modelos específicos para comparar lado a lado. |

---

## 6. Proposta de Evolução da Interface (Preservando a Identidade Aprovada)

Sem transformar o comparador em planilha gigante nem em marketplace:

1. **Seletor de Capacidade em BTU no topo da jornada** (`9.000`, `12.000`, `18.000`, `24.000`, `30.000+ BTU`) com dica curta de dimensionamento (ex.: *"Compare sempre modelos da mesma capacidade para o tamanho do seu ambiente"*). **Nunca recomendar 9.000 BTU como substituto equivalente de 18.000 BTU.**
2. **Duas portas de entrada naturais na mesma tela:**
   - **Descobrir a melhor opção:** mostra os até 3 destaques (*Menor custo total*, *Menor preço inicial*, *Maior eficiência*) entre os modelos com preço verificado naquela capacidade + filtros rápidos (`220V / 127V`, `Só Frio / Quente-Frio`, `Inverter / Convencional`).
   - **Analisar um modelo que vi na loja (Busca instantânea):** campo de busca limpo por marca, nome comercial ou código da etiqueta (`ex.: LG S3NQ120`, `Midea`, `Gree 18000`). Ao escolher qualquer um dos ~1.560 modelos técnicos:
     - Exibe imediatamente eficiência Inmetro, conta de luz estimada e enquadramento na Portaria nº 550/2026.
     - Se não houver preço comercial verificado, oferece um campo simples **"Quanto custa na loja que você viu? (R$)"** — ao digitar, o modelo entra automaticamente no gráfico em escala comum e nos cards lado a lado com alternativas equivalentes da mesma capacidade!
3. **Comparação limpa e progressiva:** máximo de 3–4 modelos simultâneos nos cards e no gráfico em escala comum; lista completa paginada/filtrável abaixo (evitando renderizar 400 linhas de DOM de uma vez).

---

## 7. Impacto Comercial, Custo Operacional e Riscos

### Impacto comercial realista
- **Cobertura de duas intenções de compra:** capta tanto quem está pesquisando ("qual 18.000 BTU Inverter comprar?") quanto quem está no momento exato de fechar compra ("esse código que vi em promoção na Amazon gasta muito?").
- **Aquisição orgânica (long-tail) e compartilhamento:** buscas por código exato de evaporadora + "consumo" / "vale a pena" têm alta intenção comercial e baixa concorrência qualificada.
- **Ressalva honesta:** ampliar de 8 para 1.560 modelos técnicos **não comprova demanda sozinho**, mas elimina o principal motivo de rejeição imediata ("não tem o modelo que eu quero comprar").

### Estimativa de esforço e custo de manutenção
- **Implementação do pipeline + generalização do domínio/UI:** ~14 a 20 horas de engenharia (divididas em 3 incrementos pequenos).
- **Manutenção contínua da camada técnica:** ~15 minutos/mês (baixar CSV atualizado do PBE Inmetro e rodar `npm run catalog:build` + testes).
- **Manutenção contínua da camada comercial (preços/garantias):** custo proporcional apenas aos modelos com preço curado (ex.: 40–60 modelos-âncora levam ~1h/quinzena manualmente até liberar a PA-API da Amazon após as 3 primeiras vendas qualificadas).

### Riscos e critérios de qualidade
- **Risco 1 — Nomes técnicos crípticos do PBE:** o CSV do Inmetro traz códigos como `42AGVCI12M5` sem nome comercial amigável. *Mitigação:* exibir `Marca + Código` de forma clara na camada técnica e enriquecer `nome_comercial` progressivamente nos modelos mais buscados.
- **Risco 2 — Confusão entre modelos com preço e sem preço:** *Mitigação:* sinalização visual clara ("Preço de referência verificado em DD/MM/AAAA" vs. "Sem preço cadastrado — informe o valor da loja para calcular TCO").
- **Risco 3 — Comparação indevida entre capacidades:** *Mitigação:* trava arquitetural no recomendador e no gráfico para exigir mesma faixa BTU.

---

## 8. Plano Incremental de Implementação (Preservando os 7 Bloqueadores da Fase 03)

- **Incremento 1 — Pipeline de Dados & Relatório de Qualidade:** criar `scripts/build-catalog.ts`, gerar os JSONs particionados (`split-9k` a `split-30k-plus` + `historical.json`) e adicionar testes automatizados de integridade do pipeline.
- **Incremento 2 — Generalização do Motor + Curadoria Comercial Inicial:** suportar `commercial` opcional, preço informado pelo usuário e referência de aparelho antigo por faixa BTU; curar preços de referência para os **40 a 60 modelos-âncora** mais presentes nas 4 capacidades principais (`9k`, `12k`, `18k`, `24k`).
- **Incremento 3 — Evolução da UI + Fechamento dos Bloqueadores B1–B7 da Fase 03:** integrar seletor BTU, busca instantânea, filtros e campo de preço do usuário no `AcComparator.tsx`, preservando a identidade visual aprovada, e resolver os bloqueadores `B1` (`og-default.png`), `B2` (domínio), `B3` (Git + CI/CD), `B4` (telemetria/reporte), `B5` (LGPD operacional), `B6` (validação humana) e `B7` (alerta de frescor + 3 testes E2E).

---

## 9. Recomendação Objetiva de Cobertura Mínima para Lançamento

- **Camada Técnica (obrigatória no lançamento):** **100% dos Split Hi-Wall vigentes válidos do PBE Inmetro (~1.560 modelos únicos, 61 marcas, todas as capacidades de 9.000 a 30.000+ BTU, 127V/220V, Frio e Quente/Frio)** + **~702 modelos históricos** para o modo de substituição. Custo marginal quase zero (gerado automaticamente pelo pipeline) e resolve o caso de uso "estou vendo este modelo na loja".
- **Camada Comercial com preço de referência verificado (mínimo recomendado para lançamento):** **40 a 60 modelos-âncora** cobrindo as 4 faixas residenciais centrais (**~10–15 modelos em 9.000 BTU, ~15–20 em 12.000 BTU, ~10–15 em 18.000 BTU e ~8–10 em 24.000 BTU**, incluindo opções Inverter e Convencional, Frio e Quente/Frio, e 127V onde existir). Qualquer outro dos ~1.500 modelos técnicos entra imediatamente na comparação assim que o usuário digita o preço visto na loja.
- **Fora do lançamento inicial (expansão futura):** Cassete, Piso-Teto e Janela (mantidos fora do fluxo principal até validar tração nos Split Hi-Wall residenciais).
