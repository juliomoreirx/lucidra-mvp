# Product Design Consolidado — MVP 01 (v2)

**Data:** 28/11/2026  
**Histórico preservado:** Versão anterior mantida intacta em `experimento_01/product_design_mvp01.md` (v1).  
**Status:** Consolidação final pré-prototipação e arquitetura. Sem código, sem AWS, sem domínio e sem despesas.

---

## 1. Decisões Consolidadas de Marca, Visual e Escopo

- **Direção visual (Aprovada):** Editorial claro como padrão (`#F8FAFC` base, texto `#0F172A`, tipografia legível + `tabular-nums` em valores/códigos), mobile-first, minimalista, tecnicamente sofisticada e acessível (WCAG AA). Sem cara de dashboard admin, planilha, portal de ofertas ou template genérico de IA. Modo escuro fora do MVP.
- **Território de marca (Aprovado preliminarmente):** **Critério / Lupa** — marca guarda-chuva neutra e expansível (inteligência, investigação, independência, decisões fundamentadas; não limitada a climatização ou energia). Naming definitivo pendente de aprovação futura.
- **Catálogo inicial (Aprovado):** **8 modelos vigentes de 12.000 BTU/h (220V, Só Frio, R-32)** auditados no CSV oficial do PBE Inmetro (`catalogo_inicial.json`). Expansão para 9.000 BTU apenas mediante evidência de demanda.

---

## 2. Atualizações de Experiência Incorporadas (R01 a R06)

### R01 — Explicação da Transição Normativa Inmetro (Integrada ao Comparador)
- **Decisão de formato:** Integrar diretamente nos cards/dossiês dos modelos no MVP 01 (em vez de criar uma 2ª ferramenta separada agora), reduzindo fragmentação. Uma página dedicada de consulta por código fica no backlog de curto prazo caso o recurso gere alto engajamento.
- **O que exibe por modelo:** Código exato do conjunto (Evaporadora + Condensadora), Nº do Registro Inmetro, `IDRS` oficial, Classificação registrada vigente no PBE, régua normativa aplicável (ex.: Tabela A.4 vs. transição da A.3 — validada no texto oficial da Portaria nº 269/2021 antes do código), fonte oficial e data de verificação.
- **Linguagem obrigatória:** Neutra e factual — explica que o período de transição legal permite comercialização de estoques com etiquetas anteriores; **nunca** usa "Falsa Classe A" nem sugere irregularidade.

### R02 — Resultados Compartilháveis (Indispensável no MVP 01)
- **URL com estado determinístico:** Ex.: `?v=1&modo=novo&h=8&d=25&m=9&t=1.00&inst=700` — zero dados pessoais na URL, versionamento explícito (`v=1`) da metodologia/catálogo e fallback seguro caso dados de catálogo mudem (exibe banner *"Simulação reproduzida com dados atualizados em DD/MM/AAAA"*).
- **Dois formatos de saída em 1 clique:** (1) **Copiar link da simulação** (`?ref=share`) e (2) **Copiar resumo limpo para WhatsApp / fóruns** (texto legível com premissas, veredito e link editável).
- **Open Graph:** Prévia OG **estática** limpa no MVP 01 (imagens OG dinâmicas no backlog pós-validação).

### R03 — Clareza Financeira (Sem Misturar Parcelas Temporárias com Gasto Permanente)
Cada alternativa exibe de forma clara e não-promissória:
1. **Desembolso inicial:** Preço de referência à vista (com data) + estimativa de instalação (explicitando eventual diferença de credenciada). *Se o usuário ativar simulação de parcelamento:* exibir claramente número de parcelas, juros (0% ou taxa), total parcelado e separar visualmente **"Durante o parcelamento (Meses 1–12: parcela + energia estimada)"** de **"Após quitar o aparelho (Mês 13+: apenas energia estimada)"**.
2. **Custo mensal e anual estimado de energia** (faixa das 3 hipóteses de sensibilidade `0,85 / 1,00 / 1,25`, destacando que é estimativa baseada no ciclo laboratorial, não garantia).
3. **Custo Total de Propriedade (5 anos):** Aquisição + Instalação + Energia Estimada + Manutenção.
4. **Retorno estimado do investimento adicional** (compra nova) ou **retorno estimado da substituição** (troca de aparelho antigo), sempre em faixa.

### R04 — Redução de Complexidade Cognitiva
- **Tela de resultado exibe prioritariamente até 3 cartões relevantes** ao perfil (ex.: *Menor Custo em 5 Anos*, *Menor Desembolso Inicial*, *Alternativa de Maior Eficiência* — ou apenas 1–2 cartões quando os dados não sustentarem 3 distinções reais).
- No modo substituição, o cartão **"Manter seu equipamento atual"** tem o mesmo peso visual e legitimidade quando a troca não se paga.
- Os demais modelos dos 8 auditados ficam acessíveis em 1 clique via botão **"Ver todos os 8 modelos comparados"**.

### R05 — Continuidade Ética da Intenção Comercial
- **Anatomia do CTA comercial:** Marca + Modelo + **Código exato (Evap. + Cond.)** + Capacidade (`12.000 BTU`) + Voltagem (`220V`) + Loja + *"Preço de referência verificado em DD/MM/AAAA"*.
- **Política técnica de links:** Apenas links oficiais limpos dos programas aprovados (Amazon `amzn.to` / URL oficial limpa; sem encurtadores externos ou redirecionadores ocultos). Não assumir que abrir o app garante atribuição — validar fisicamente em iOS e Android antes do lançamento público.

### R06 — Confiança, Transparência e Correção de Erros
- Bloco permanente de transparência editorial/comercial (disclosure CONAR em primeiro plano; comissão nunca altera ranking).
- Página `/metodologia` pública com fórmulas, fontes primárias e limitações.
- **Mecanismo simples de reportar inconsistência (sem login / sem backend complexo):** link/botão *"Reportar erro ou dado desatualizado"* pré-preenchendo o modelo/URL (via `mailto:` estruturado ou formulário estático gratuito sem cadastro).

---

## 3. Matriz de Requisitos Rastreáveis (Evidências & Hipóteses)

| ID | Requisito | Origem / Evidência | Hipótese Associada | Prioridade |
| :--- | :--- | :--- | :--- | :---: |
| **R01** | Explicação da transição normativa Inmetro (IDRS + régua vigente + fonte/data) | Portaria Inmetro 269/2021 + CSV PBE (28/11/2026) + Deep Research | Reduz confusão sobre etiquetas e aumenta autoridade técnica | **P0 (MVP)** |
| **R02** | URL compartilhável versionada + resumo copiável WhatsApp + OG estática | MeuPC.net / PCPartPicker + jornada de decisão familiar | Usuários compartilham simulações para validar compra com família/fóruns | **P0 (MVP)** |
| **R03** | Clareza financeira separando parcela temporária vs. gasto permanente + 3 cenários | Allcott & Greenstone + pesquisa parcelamento BR + auditoria metodológica | Exibir custo mensal separado + TCO 5 anos melhora compreensão sem falsa precisão | **P0 (MVP)** |
| **R04** | Até 3 recomendações em destaque + expansão sob demanda + "Manter atual" | Chernev et al. (2015) + contra-evidências `r/ArCondicionado` | Menos opções iniciais aumentam taxa de conclusão e confiança | **P0 (MVP)** |
| **R05** | CTA com código exato + links oficiais limpos + data do preço de referência | Auditoria Web-to-App + regras Amazon/ML | Especificar código exato reduz busca manual no app da loja | **P0 (MVP)** |
| **R06** | Disclosure CONAR + metodologia aberta + botão reportar erro sem login | Guia CONAR + LGPD + estudo transparência afiliados | Transparência radical aumenta confiança em marca anônima | **P0 (MVP)** |
| **R07** | SSG (páginas estáticas pré-renderizadas) + `noindex, follow` em URLs de simulação arbitrárias | Google Search Central (*Scaled Content Abuse*) + HouseFresh | Garante velocidade mobile, custo ~R$ 0 e proteção contra penalização de SEO | **P0 (MVP)** |
| **R08** | Telemetria mínima de 7 eventos anônimos (LGPD) | Funil corrigido na Fase 01A + Deep Research | Permite distinguir falha de aquisição, utilidade, confiança e conversão | **P0 (MVP)** |

---

## 4. Plano de Telemetria Mínima (Privacidade & LGPD)

Instrumentação leve sem cookies invasivos e sem coleta de PII (ex.: Umami/Plausible/Cloudflare Analytics na etapa de arquitetura). **Zero testes A/B automatizados** antes de haver volume estatístico.

| Evento | Quando Dispara | Denominador Principal | Limitação Explícita |
| :--- | :--- | :--- | :--- |
| `tool_viewed` | Entrada qualificada na ferramenta (permanência ≥ 15s ou 1ª interação) | Total de sessões únicas | Não mede intenção de compra isoladamente |
| `simulation_started` | Alteração do 1º parâmetro ou troca de modo (`novo` / `substituir`) | `tool_viewed` | Pode incluir apenas curiosidade exploratória |
| `simulation_completed` | Ajuste de parâmetros + visualização do veredito + interação com ≥ 1 modelo/dossiê | `tool_viewed` e `simulation_started` | Proxy de utilidade, não garante intenção comercial |
| `share_initiated` | Clique em "Copiar link" ou "Copiar resumo WhatsApp" | `simulation_completed` | Mede **intenção** de compartilhamento, não envio efetivo |
| `share_visit_received` | Chegada de novo visitante via parâmetro `?ref=share` | `share_initiated` | Mede **aquisição efetivamente gerada** pelo compartilhamento |
| `commercial_click` | Clique em link de loja (com `model_id`, `merchant`, `device_os`) | `simulation_completed` (CTR concluinte) e `tool_viewed` (CTR visitante) | **Não** equivale a venda atribuída nem validada (cruzar com painéis afiliados após 60d) |
| `error_reported` | Acionamento do mecanismo de reportar inconsistência | `tool_viewed` | Sinal qualitativo de rigor/confiança e qualidade do catálogo |

---

## 5. Plano Enxuto de Aquisição (10 → 100 → 1.000 Usuários)

Estruturado nas **3 frentes aprovadas** (sem spam, sem bots, sem produção massiva de artigos):

1. **Primeiros 10 usuários (Validação direta — Semanas 1–2):**
   - Continuidade das respostas manuais úteis da Frente A (`r/ArCondicionado`, `r/brasil`, `r/investimentos`, Fórum Adrenaline) + 3–5 testes observados com conhecidos avaliando compra/troca.
   - Entrega da análise completa no texto + link da simulação editável apenas quando agregar valor direto.
2. **Primeiros 100 usuários (Comunidades + PLG Compartilhável — Semanas 2–6):**
   - 15–20 participações genuínas em threads recentes de decisão real (respondendo nas primeiras horas).
   - Uso ativo do botão **Copiar resumo + link editável** para que os próprios usuários levem a ferramenta a familiares e outros tópicos (`?ref=share`).
   - 1 publicação de utilidade pública explicando de forma neutra a mudança das réguas Inmetro (com tabela limpa dos 8 modelos vigentes).
3. **Primeiros 1.000 visitantes qualificados (SEO Técnico Utilitário + Consistência — Meses 2–5):**
   - **SSG** com páginas estáticas ultrarrápidas e dados estruturados semanticamente fiéis (`SoftwareApplication`, `FAQPage` apenas onde houver FAQ visível):
     - `/` (Home guarda-chuva), `/ar-condicionado/custo-real` (Ferramenta), `/metodologia`, e **4–6 guias/comparações utilitárias de fundo de funil** baseadas em dados reais do CSV PBE (ex.: *"Inverter vs. Convencional 12.000 BTU: conta real em 5 anos"*, *"Como ler o IDRS e a nova etiqueta do Inmetro"*).
   - Trava rigorosa: `<meta name="robots" content="noindex, follow">` em combinações arbitrárias geradas por query string.
   - Audiovisual curto sem rosto (gravação de tela de 30–40s da ferramenta) somente após confirmar no funil quais comparações geram maior engajamento.

---

## 6. Backlog Priorizado (Valor × Esforço × Risco × Dependências)

| Horizonte | Item | Valor | Esforço | Risco | Dependências |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **MVP 01 (Agora)** | Comparador 12k BTU (8 modelos vigentes) + Modo Substituição + R01–R06 + SSG + Telemetria 7 eventos | Muito Alto | Baixo-Médio | Baixo | Conferência final Portaria 269/2021 (limites/prazos) + aprovação de arquitetura |
| **Curto Prazo (Pós-100 usuários)** | Expansão p/ 9.000 BTU (dados já no CSV PBE) + Cartão-Resumo PNG client-side + 4–6 páginas utilitárias SEO | Alto | Baixo | Baixo | Sinais positivos de conclusão/CTR no MVP 01 |
| **Médio Prazo (Pós-validação comercial)** | Relatório por e-mail (LGPD) · Imagens OG dinâmicas · Verificador semanal de links 404 (GitHub Actions) · 2º vertical (**Geladeiras Inmetro** ou **Casa Inteligente** ou **Nobreaks**) | Alto | Médio | Médio | Tração orgânica + aprovação de contas afiliados |
| **Backlog Estratégico (Explicitamente Adiado)** | Autenticação/contas · Banco de usuários · Alertas de preço · App móvel nativo · Comunidade interna · Catálogo extenso (25–40+ SKUs) · Testes A/B automatizados · SEO programático em escala · Amazon Creators API (≥10 vendas/30d) · Infra AWS avançada · APIs próprias · Geração de leads p/ instaladores (estilo EnergySage) | Variável | Alto | Médio-Alto | Volume recorrente e receita validada (>R$ 500–1.000/mês) |

---

## 7. Decisões que Ainda Exigem Aprovação Humana & Critérios de Encerramento

### Decisões Pendentes de Aprovação do Fundador
1. **Conferência normativa rápida (R01):** Aprovar que, na abertura da fase de engenharia, validemos os limites exatos da Tabela A.4 (`C ≥ 5,00` vs. `5,30`) e a data oficial de transição diretamente no texto consolidado da Portaria Inmetro nº 269/2021 no `gov.br`.
2. **Parceiros comerciais no MVP 01:** Confirmar início comercial focado em **Amazon Associados BR (8%)** (e links informativos sem afiliado ou condicionais para demais lojas), deixando **Awin/Central Ar** (restrição PF + 2,8%) e **Mercado Livre** (confirmar cláusula de publicidade comparativa no contrato logado) para validação posterior.
3. **Sinal verde para Engenharia & Prototipação:** Autorizar o início da próxima etapa (definição de stack SSG, ADRs enxutas, estrutura do repositório, testes unitários do motor matemático e protótipo navegável local — ainda sem despesas nem infraestrutura paga).

### Respostas Objetivas aos 6 Critérios de Encerramento
1. **O que mudou no produto?** Incorporamos R01 (explicação neutra da transição Inmetro), R02 (URL versionada + resumo copiável WhatsApp + OG estática), R03 (separação clara entre parcela temporária e energia permanente), R04 (máx. 3 destaques anti-sobrecarga), R05 (CTA com código exato + deep link limpo sem encurtador), R06 (reportar erro sem login) e telemetria mínima de 7 eventos.
2. **Quais riscos foram reduzidos?** Eliminamos dependência de APIs no Dia 1 (Creators API exige 10 vendas/30d), blindamos contra dados obsoletos (mantendo nosso CSV PBE vigente), evitamos overengineering (mantendo 8 modelos e zero backend/e-mail/A-B) e reduzimos o risco de vazamento Web-to-App e penalização por *Scaled Content Abuse*.
3. **Quais hipóteses permanecem abertas?** (a) Engajamento real nas interações manuais da Frente A; (b) compreensão da interface por leigos; (c) taxa de compartilhamento real (`?ref=share`); (d) comportamento físico de Web-to-App em iOS/Android; (e) CTR comercial e conversão efetiva em amostra suficiente.
4. **Qual é o menor MVP capaz de testar nossa proposta?** Site estático (SSG, R$ 0) com 4 rotas (`/`, `/ar-condicionado/custo-real`, `/metodologia`, `/privacidade`), os 8 modelos vigentes de 12.000 BTU, Modo Compra Nova vs. Substituição, até 3 destaques, URL compartilhável + cópia WhatsApp, CTAs com código exato e telemetria de 7 eventos.
5. **Como conquistaremos os primeiros usuários?** Tríade disciplinada: respostas humanas úteis em comunidades (10 primeiros) → resultados compartilháveis PLG + utilidade pública sobre a régua Inmetro (100 primeiros) → páginas utilitárias SSG de alta intenção comercial (1.000 primeiros).
6. **Estamos preparados para iniciar a fase de prototipação e arquitetura?** **Sim.** A pesquisa estratégica está suficientemente madura e auditada; continuar documentando agora traria retorno decrescente. O próximo passo de maior valor é **executar a validação manual da Frente A em paralelo à fase de Arquitetura + Protótipo Navegável do MVP 01**, assim que você autorizar.
