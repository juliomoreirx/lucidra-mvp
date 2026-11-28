# Relatório Final — Fase 01A (Validação Empírica Inicial)

**Data:** 28/11/2026  
**Objetivo:** Reduzir incertezas comerciais, técnicas e competitivas antes de qualquer implementação de código ou provisionamento de infraestrutura.

---

## 1. Ajustes Obrigatórios Aplicados às Premissas

### 1.1. Revisão da Interpretação da Matriz Anterior (Fim do "50/50")
A pontuação anterior de `50/50` para `T5 + T2` refletiu apenas uma avaliação qualitativa otimista — **não uma comprovação de mercado**. Reclassificando com rigor:

- **Fatos Verificados na Fase 01A:**
  - Existem comunidades ativas com dúvidas diárias de compra/troca de ar-condicionado (`evidencias_mercado.md` — 16 discussões reais mapeadas).
  - Nenhuma ferramenta brasileira auditada diretamente (`auditoria_concorrencia.md`) compara modelos reais usando IDRS + TCO + instalação + payback + veredito honesto.
  - O portal oficial `pbe.inmetro.gov.br` possui **7.770 registros com exportação CSV**, mas é hostil ao leigo e contém erros pontuais de digitação.
  - Varejistas frequentemente publicam dados errados (ex.: capacidade térmica `3.517 W` listada como consumo `kWh/ano`; conflito de consumo no Elgin Eco II; mistura de LpA vs. LwA em dB).
- **Avaliações Qualitativas:** Facilidade de implementação (14 dias) e potencial de diferenciação.
- **Variáveis Desconhecidas (somente validáveis com usuários reais):**
  - Se consumidores clicam em links transparentes de afiliado após receberem o veredito (especialmente quando o veredito recomenda um Inverter de entrada vs. marca premium);
  - Taxa real de conclusão da simulação e taxa real de conversão na Amazon/Shopee/ML;
  - Se o tráfego orgânico de comunidades é sustentável sem spam.

### 1.2. Economia Unitária Revisada — Análise de Sensibilidade (2%, 3%, 5% e 8%)

Base: 1 venda de Ar-Condicionado 12.000 BTU Inverter com ticket médio de referência de **R$ 2.300** | Cancelamentos/devoluções estimados: **12%** | Provisão de IRPF marginal (hipótese conservadora CLT — **não confirmada como alíquota efetiva**): **27,5%** | Custo operacional pós-créditos AWS: **R$ 5,00/mês**.

| Taxa de Comissão Efetiva | Comissão Bruta (1 venda) | Pós-Cancelamentos (-12%) = Caixa (~60d) | Pós-IR Hipotético (-27,5%) | Vendas/mês p/ R$ 100 Líquidos (após R$ 5 custo) | Resultado Líquido com 3 Vendas/mês |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **2%** *(pessimista — ex.: ML eletrônicos)* | R$ 46,00 | R$ 40,48 | R$ 29,35 | **~4 vendas/mês** | R$ 83,05 |
| **3%** *(Shopee base s/ extra)* | R$ 69,00 | R$ 60,72 | R$ 44,02 | **~3 vendas/mês** | R$ 127,06 |
| **5%** *(mix intermediário)* | R$ 115,00 | R$ 101,20 | R$ 73,37 | **~2 vendas/mês** | R$ 215,11 |
| **8%** *(Amazon Eletrodomésticos)* | R$ 184,00 | R$ 161,92 | R$ 117,39 | **1 venda/mês** | R$ 347,17 |

- **Separação financeira clara:**
  - *Lucro operacional do projeto:* Positivo já na **1ª venda/mês** em qualquer cenário (mesmo a 2%, R$ 29,35 > R$ 5,00 de custo operacional).
  - *Fluxo de caixa:* Defasagem de ~60 dias para recebimento (Amazon/ML).
  - *Remuneração do tempo:* Com ~6–8h/mês de manutenção pós-lançamento, a remuneração por hora só começa a ficar atrativa acima de **5–10 vendas/mês** (cenário de 3–6 meses). Nos primeiros 60 dias, trata-se de **validação comercial**, não de substituição de renda.

### 1.3. Correção do Funil Comercial (Denominadores Padronizados)

Corrigindo a inconsistência identificada no plano anterior:

- **Visitante Qualificado ($V_q$):** Sessão única oriunda de canal pertinente com permanência ≥ 15s ou interação real na página (excluindo bots/bounces instantâneos).
- **Concluinte de Simulação ($C_s$):** Usuário que ajustou seus parâmetros de uso/tarifa **E** visualizou a tabela/gráfico comparativo **E** interagiu com pelo menos 1 dossiê ou modo de comparação (não basta mexer em 2 sliders).
- **Métricas separadas e padronizadas:**
  - `Taxa de Conclusão` = $C_s / V_q$
  - `CTR Comercial por Concluinte` = $\text{Cliques Loja} / C_s$
  - `CTR Comercial por Visitante` = $\text{Cliques Loja} / V_q$ (= Taxa de Conclusão × CTR por Concluinte)
  - `Taxa de Compartilhamento` = $\text{Cliques "Copiar Link"} / C_s$
  - `Feedback Qualitativo` = Contagem separada de respostas/sugestões reais.
- **Exemplo coerente para 14 dias:** Com $V_q = 300$, Taxa de Conclusão = `40%` ($C_s = 120$) e CTR por Concluinte = `20%` (CTR por Visitante = `8%`), teremos **24 cliques comerciais**. Com conversão hipotética de 2%–4%, o esperado é **0,5 a 1,0 venda**. Logo: **0 vendas em 24 cliques NÃO prova inviabilidade**, e **1 venda isolada NÃO prova escalabilidade** — ambas exigem continuidade para ampliar amostra.

---

## 2. Resposta Objetiva às 7 Perguntas de Encerramento da Fase 01A

| # | Pergunta | Resposta Fundamentada nas Evidências Coletadas |
| :-: | :--- | :--- |
| **1** | **Existe uma dor concreta que nossa ferramenta pode resolver?** | **Sim — com um ajuste importante.** A dor não é apenas "quanto gasta de luz", mas **combinar Custo Total Real em 5 anos (com instalação) + Prazo Estimado de Retorno + Trade-off de Ruído/Garantia** para decidir entre Convencional vs. Inverter de entrada vs. Inverter premium (`evidencias_mercado.md`, `estudos_de_caso.md`). |
| **2** | **Encontramos consumidores reais tomando essa decisão?** | **Sim.** Localizamos 16 discussões reais ativas (`r/ArCondicionado`, `r/brasil`, `r/investimentos`, `r/VidaAdulta`, Adrenaline) com alta intenção de compra imediata neste verão. |
| **3** | **Conseguimos produzir comparações tecnicamente confiáveis?** | **Sim, usando cenários determinísticos.** A metodologia (`metodologia_energetica.md`) evita falsa precisão usando 3 cenários ($F = 0{,}85 / 1{,}00 / 1{,}25$) sobre a norma Inmetro (2.080h/ano), e o catálogo (`catalogo_inicial.json`) já flagrou e isolou dados conflitantes (ex.: Elgin Eco II) em vez de inventar números. |
| **4** | **Existe diferenciação relevante em relação aos concorrentes?** | **Sim, confirmada empiricamente.** A auditoria direta (`auditoria_concorrencia.md`) comprovou que WebArCondicionado usa norma obsoleta, WebContinental tem bugs e recomenda modelos subdimensionados, SimulaConta usa desconto fixo de 40% sem modelos reais/TCO, e o PBE Inmetro é inutilizável para leigos. |
| **5** | **Temos acesso sustentável aos dados necessários?** | **Sim.** O sistema oficial `pbe.inmetro.gov.br` oferece **Download CSV público** dos 7.770 registros homologados (com nossa camada de auditoria contra erros de digitação), sem depender de scraping ilegal nem de armazenar preços da Amazon Creators API. |
| **6** | **Existe oportunidade comercial plausível mesmo com comissões menores?** | **Sim.** Mesmo a **2%–3%**, 3 a 4 vendas mensais já atingem a faixa de R$ 83–127 líquidos/mês com custo operacional de ~R$ 5/mês pós-créditos. A 8% (Amazon), 1 venda já supera R$ 100 líquidos. |
| **7** | **Qual é o menor produto funcional capaz de testar essa hipótese?** | **Primeiro:** Teste manual de 3 dias (`plano_validacao_manual.md`) respondendo 3–5 discussões reais sem escrever código. **Depois (se validado):** Página estática única (HTML/Tailwind/JS, custo R$ 0) com os **7–8 modelos 12.000 BTU** validados diretamente no CSV do Inmetro, Modo Comprar vs. Trocar, 3 cenários de sensibilidade, mini-dossiê de ruído/garantia/alertas e URL compartilhável. |

---

## 3. Veredito Final da Fase 01A

### 🟢 Recomendação: **`GO` (Condicionado à Execução do Teste Manual Pré-Código)**

As evidências empíricas coletadas **justificam avançar** para a validação direta com consumidores:
- A dor existe e tem intenção comercial real;
- Os concorrentes auditados deixam uma lacuna clara, verificada na prática;
- A fonte oficial de dados (Inmetro PBE CSV) é pública, gratuita e auditável;
- Os 3 estudos de caso geraram insights genuinamente úteis e contraintuitivos (ex.: *Inverter de entrada se paga em ~9 meses vs. Convencional, mas Daikin/LG caros quase nunca se pagam apenas na conta de luz*).

### Próximos Passos Sugeridos (Aguardando Sua Autorização Explícita)
1. **Revisar e aprovar os rascunhos em `experimento_01/plano_validacao_manual.md`** para você (ou juntos) testar as primeiras 3–5 respostas úteis em discussões reais nos próximos 2–3 dias.
2. **Baixar o CSV oficial de `pbe.inmetro.gov.br`** para sanar o conflito de dados do Elgin Eco II e confirmar o código/IDRS exato de lote de cada um dos 8 modelos de 12.000 BTU antes de qualquer interface.
3. **Somente após o retorno qualitativo desse teste manual**, decidir se autorizamos a construção do protótipo estático enxuto (Dias 4–14).
