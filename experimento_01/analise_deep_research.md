# Análise Crítica do Gemini Deep Research & Estratégia Comercial

**Data da integração:** 28/11/2026  
**Fonte externa preservada:** `experimento_01/gemini_deep_research.md` (Gemini Deep Research)  
**Base confrontada:** `experimento_01/pbe_inmetro_condicionadores_ar.csv` (7.770 registros, 28/11/2026), `catalogo_inicial.json`, `metodologia_energetica.md`, `estudos_de_caso.md`, `auditoria_concorrencia.md`, `product_design_mvp01.md` (v1) e verificações independentes em fontes oficiais.

---

## 1. Classificação Crítica das Contribuições do Deep Research

| Recomendação / Achado do Deep Research | Classificação | Análise Objetiva e Confronto com Nossa Base |
| :--- | :--- | :--- |
| **Queda de tráfego orgânico (HouseFresh -90%, RTINGS paywall mar/2026, AI Overviews -58% CTR)** | **Evidência nova relevante** | Verificada independentemente. Confirma que depender só de artigos SEO é risco existencial; reforça foco em **ferramentas utilitárias + PLG compartilhável + comunidades**. |
| **Amazon Creators API exige ≥ 10 vendas qualificadas em 30 dias + proíbe treino de LLMs** | **Evidência nova relevante** | Corrige nossa premissa anterior (que falava em 3 vendas iniciais da conta). Torna obrigatório operar o MVP 01 **100% independente de APIs comerciais**. |
| **Vazamento Web-to-App + CTA com código exato (Evap + Cond + Voltagem)** | **Evidência nova relevante** | Alinha perfeitamente segurança técnica com conversão ética sem dark patterns. Exige teste físico real em iOS/Android (não presumir que abrir o app garante atribuição). |
| **Choice Overload (Chernev et al., 2015) → máx. 3 resultados em destaque** | **Confirmação + refinamento** | Confirma nossa direção contra "cara de planilha"; refinado para **até 3 opções relevantes** (sem forçar 3 se os dados só sustentarem 1–2) + catálogo completo sob demanda. |
| **Energy Efficiency Gap (Allcott & Greenstone) + cultura de parcelamento BR** | **Evidência nova relevante** | Fortalece a clareza financeira, mas **não** devemos misturar parcelas temporárias (10x/12x) com despesa permanente de energia num único número (ajustado em R03). |
| **Transição da régua Inmetro (Tabela A.3 IDRS ≥ 5,50 vs. Tabela A.4 IDRS ≥ 7,00)** | **Informação conflitante (parcial)** | A dor regulatória é real, mas houve divergência de datas e limites (ver Seção 2). Expressão "Falsa Classe A" **rejeitada** por implicar irregularidade em estoque legal. |
| **Awin Brasil / Central Ar (cookie 30 dias) como pilar do Dia 1** | **Informação conflitante / Hipótese a validar** | Cookie de 30 dias é real, porém comissão padrão é **2,8%** (não 8%), há dedução de taxas operacionais e **restrição reportada a cadastro PF** na Central Ar (ver Seção 4). |
| **Mercado Livre proíbe publicidade comparativa e encurtadores** | **Hipótese a validar (alerta contratual)** | Origem em guias secundários; exige leitura do contrato logado antes de exibir links ML em duelos comparativos. |
| **Exemplos de modelos da tabela Inmetro de 08/02/2023 (Daikin FTKP12Q5VL, Gree 6,42)** | **Informação conflitante (obsoleta)** | Nosso CSV oficial PBE de 28/11/2026 mostra `FTKP12Q5VL` como `Excluido` (vigente: `FTKP12S5VL`, IDRS `8,30`, `350 kWh/ano`). **Mantidos 100% os dados vigentes do CSV.** |
| **Catálogo inicial de 25–40 modelos, e-mail de relatório, OG dinâmica e Teste A/B 50/50 no MVP** | **Recomendação inadequada ao estágio atual** | Infla o escopo do MVP 01 sem evidência prévia de tráfego; Teste A/B sem volume estatístico gera ruído. Mantidos fora do MVP 01. |
| **`llms.txt` e táticas de GEO como motor de aquisição inicial** | **Hipótese a validar (baixo peso no MVP)** | Correlações observacionais de consultorias, não garantias. Não priorizar sobre utilidade real e estrutura semântica limpa. |
| **2º vertical: Geladeiras (Inmetro 24/7, sem instalador, sem sazonalidade) + Leads de instaladores / API B2B** | **Oportunidade futura** | Excelente adição ao backlog estratégico pós-validação do MVP 01 (junto a Casa Inteligente e Nobreaks). |

---

## 2. Registro Formal de Divergências (Prioridade às Fontes Oficiais)

| Tema | Gemini Deep Research | Nossa Auditoria / Fontes Oficiais (28/11/2026) | Implicação para o MVP 01 |
| :--- | :--- | :--- | :--- |
| **Limite da Classe C (Tabela A.4 Inmetro)** | Citou `C ≥ 5,30` no Handoff. | Fontes sobre a **Tabela A.4 da Portaria Inmetro nº 269/2021** listam `A ≥ 7,00`, `B ≥ 6,00`, **`C ≥ 5,00`**, `D ≥ 4,50`, `E ≥ 4,00`, `F ≥ 3,50`. | **Obrigatório validar no PDF oficial consolidado da Portaria no `gov.br/inmetro` antes de codar a regra determinística de R01.** |
| **Prazo de escoamento de estoque no varejo** | Citou **31/12/2027**. | Fontes sobre a Portaria 269/2021 citam **30/06/2027** para splits no varejo (dependendo de portarias alteradoras). | Não fixar data normativa na UI sem conferir o texto oficial vigente da portaria; explicar o fenômeno da transição de forma neutra e factual. |
| **Dados dos modelos (Daikin / Samsung / Gree)** | Usou tabela de 08/02/2023 (`Daikin FTKP12Q5VL` IDRS `7,20`). | CSV oficial `pbe.inmetro.gov.br` (28/11/2026): `FTKP12Q5VL` está `Excluido`; vigente é `FTKP12S5VL` (`IDRS 8,30`, `350 kWh/ano`); `Samsung AR12DYFAAWKNAZ` vigente é `Classe B`. | **100% do catálogo segue exclusivamente nosso CSV oficial PBE de 28/11/2026** (`Status do Registro = Ativo` + `Status do Modelo = Incluido`). |
| **Awin / Central Ar (Elegibilidade & Comissão)** | Tratou como pilar imediato (sem comissão pública e assumindo uso fácil). | `awin.com` (28/11/2026): comissão padrão **2,8%**, cookie 30 dias, dedução de taxas, taxa de cadastro R$ 5 e **restrição reportada a PF** no programa Central Ar (além de dificuldade de migrar CPF→CNPJ na Awin). | **Não** assumir Central Ar/Awin como canal garantido no MVP 01 para operação PF; validar elegibilidade apenas no momento da formalização de contas. |
| **Premissas de conversão e EPC** | Cenário intermediário: CTR 20%, Conv. 2,2%, EPC R$ 2,76, comissão 5,8%. | Nossas projeções mantêm sensibilidade explícita de **2% a 8%**, provisão conservadora de IRPF (hipótese 27,5% CLT, não confirmada) e funil separado por visitante vs. concluinte. | Manter nossas premissas mais conservadoras; não contar com EPC de R$ 2,76 antes de medir cliques reais. |

---

## 3. Mecanismos Adaptados das 6 Referências Estratégicas

| Referência | Mecanismo-Chave Observado | Como Adaptamos ao Nosso MVP 01 (Sem Copiar) |
| :--- | :--- | :--- |
| **MeuPC.net** | Autoridade anônima, verificação técnica objetiva, preço à vista (PIX) e URL compartilhável (`/build/...`). | URL de estado compartilhável sem login + destaque claro do preço à vista vs. parcelado + verificação de código exato do conjunto. |
| **PCPartPicker** | Crescimento orgânico em comunidades onde usuários compartilham links para pedir revisão de pares. | Resumo copiável limpo (WhatsApp e texto/Markdown para fóruns) que ajuda o usuário a validar sua compra com família/comunidade. |
| **EnergySage** | Educação técnica agnóstica em eficiência energética como ponte para decisão comercial de alto valor. | Página de metodologia transparente + explicação clara da transição Inmetro (sem alarmismo); leads de instaladores ficam apenas no backlog futuro. |
| **Keepa** | Dados técnicos estruturados e auditados como ativo econômico durável (não apenas texto editorial). | `data/` estruturado em JSON versionado a partir do CSV PBE oficial, reutilizável em futuras categorias. |
| **MelhorPlano** | Ferramentas gratuitas utilitárias reduzindo o CAC de comparações comerciais. | A própria calculadora de Custo Real + Substituição funciona como porta de entrada utilitária gratuita. |
| **HouseFresh & RTINGS** | Colapso de tráfego por dependência única do Google Search e compressão de reviews textuais por IA. | Tríade equilibrada (Comunidades + PLG Compartilhável + SEO de ferramentas interativas, não artigos rasos). |

---

## 4. Comparativo Comercial: Awin/Central Ar vs. Amazon vs. Mercado Livre vs. Shopee

| Critério | Amazon Associados BR | Awin BR (Central Ar) | Mercado Livre Afiliados | Shopee Afiliados BR |
| :--- | :--- | :--- | :--- | :--- |
| **Elegibilidade conta nova (PF)** | ✅ Sim (revisão + vendas iniciais em 180d) | ⚠️ Awin aceita PF (CPF+PIS), mas **Central Ar restringe PF** (confirmar no painel) + taxa R$ 5 | ✅ Sim (CPF + conta ML/MP) | ✅ Sim (PF ou PJ) |
| **Comissão em Ar-Condicionado** | **8,0%** (Eletrodomésticos) | **2,8%** padrão (líquido; atenção a deduções da rede) | ~**4%** direta / **2%** indireta *(fonte secundária; confirmar no painel)* | **3%** base + Extra até 30% *(perdeu competitividade em linha branca após fim do teto R$ 100 p/ sellers em mar/2026)* |
| **Janela de atribuição** | 24h (até **89 dias** se adicionado ao carrinho na sessão) | **30 dias** (*last-click*, inclui tráfego direto no cookie) | 24h (*last-click*) | 7 dias (*last-click*) |
| **Restrições críticas & Deep Linking** | `amzn.to` ou link oficial limpo; sem encurtadores enganosos; Creators API só com **≥ 10 vendas/30d**; proibido usar dados API em treino de IA. | Proibido Brand Bidding / Siteunder; aprovação individual do anunciante; migração CPF→CNPJ complexa. | **Alerta:** guias secundários relatam vedação a **publicidade comparativa** e **encurtadores** (confirmar no contrato logado!). | API GraphQL exige chamado manual (3–5 dias úteis); atenção a retenção INSS/IRRF em PF. |
| **Papel no MVP 01** | **Parceiro Primário #1** (maior comissão em HVAC + carrinho 89d) | **Avaliar pós-validação / PJ** (excelente cookie 30d, mas comissão baixa e restrição PF) | **Condicional** (só ativar após leitura do contrato logado sobre comparativos) | **Secundário em HVAC** (forte para futuros verticais como Casa Inteligente) |

---

## 5. Matriz de Decisões (Incorporar / Validar / Adiar / Rejeitar)

| Item | Decisão | Justificativa Objetiva |
| :--- | :---: | :--- |
| **R01 — Explicação da transição das réguas Inmetro (A.3 vs. A.4)** | **INCORPORAR (após checagem da Portaria)** | Alta utilidade real e diferenciação; integrado ao comparador/ficha sem termo "Falsa Classe A". |
| **R02 — URL compartilhável + resumo copiável WhatsApp + OG estática** | **INCORPORAR no MVP 01** | Baixo esforço, zero backend, motor central de PLG e retorno sem conta. |
| **R03 — Clareza financeira (separando parcela temporária de energia permanente)** | **INCORPORAR no MVP 01** | Combate o *Energy Efficiency Gap* mantendo rigor financeiro e honestidade. |
| **R04 — Máximo de 3 alternativas em destaque + lista completa sob demanda** | **INCORPORAR no MVP 01** | Reduz sobrecarga cognitiva sem esconder dados; preserva "Manter atual" como resultado legítimo. |
| **R05 — CTA com código exato + deep links oficiais limpos (sem encurtadores)** | **INCORPORAR no MVP 01** | Reduz vazamento Web-to-App de forma ética; exige validação física em iOS/Android. |
| **R06 — Bloco de transparência + botão simples de reportar erro (sem login)** | **INCORPORAR no MVP 01** | Essencial para construir confiança como marca anônima. |
| **Telemetria mínima de 7 eventos (LGPD / sem cookies invasivos)** | **INCORPORAR no MVP 01** | Permite medir funil real e diferenciar intenção de conversão. |
| **Elegibilidade PF na Central Ar/Awin e cláusula comparativa do ML** | **VALIDAR** | Exige leitura direta nos painéis logados antes de ativar esses parceiros. |
| **Expansão para 9.000 BTU** | **VALIDAR (sob demanda)** | Só expandir se a validação manual/MVP mostrar demanda forte com baixo esforço incremental. |
| **Envio de relatório por e-mail, OG dinâmica, alertas, 25–40 modelos, Teste A/B, leads de instaladores, Geladeiras (2º vertical)** | **ADIAR (Backlog)** | Complexidade prematura antes de validar tração e cliques reais no MVP 01. |
| **Termo "Falsa Classe A", dados obsoletos de 2023, SEO programático em massa** | **REJEITAR** | Risco jurídico/editorial, inconsistência com o CSV oficial e risco de *Scaled Content Abuse*. |
