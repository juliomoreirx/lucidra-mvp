# Fase 04 — Consolidação do Produto e Prontidão para Lançamento Controlado

**Data:** 28/11/2026  
**Escopo:** Congelado no MVP 01 (Ar-Condicionado Split Hi-Wall, 9.000 a 30.000+ BTU, 1.526 modelos técnicos vigentes + 479 históricos + 42 modelos comerciais).  
**Recomendação objetiva:**
- **Validação humana local (3–5 consumidores):** **GO** imediato.
- **Publicação controlada externa:** **REVISE** *(bloqueadores técnicos locais `B1`, `B3` e `B7` encerrados; restam exclusivamente os 4 bloqueadores dependentes de decisão/execução humana ou serviço externo: `B2`, `B4`, `B5` e `B6`)*.

---

## 1. Auditoria da Qualidade Comercial (42 Modelos-Âncora)

| Classificação de Procedência (`PriceStatus`) | Quantidade | Tratamento no Produto |
|---|---:|---|
| **`verified_exact`** (`exact_model`) | **4** (`daikin-ftkp12s5vl`, `midea-42agvci12m5`, `samsung-ar12dyfaawknaz`, `philco-pac12fi`) | Exibidos como *Ref. código exato*; faixa observada para o código exato da evaporadora/condensadora em 28/11/2026. |
| **`line_estimate`** (`commercial_line`) | **38** (12 em 9k, 8 em 12k, 10 em 18k, 8 em 24k) | Exibidos explicitamente como *Estimativa de linha*; disparam aviso amarelo no bloco de resposta principal impedindo recomendações categóricas sem conferência do preço real na loja. |
| **`user`** | Dinâmico | Preço informado manualmente pelo consumidor em qualquer um dos 1.526 modelos; tem prioridade máxima no cálculo. |
| **`stale`** | Automático (`> 30 dias`) | Dispara aviso de preço desatualizado após 30 dias da `data_verificacao`. |
| **`unavailable`** | **1.484** | Nunca recebe preço artificial nem entra em ranking financeiro; participa integralmente da comparação de consumo mensal (kWh e R\$/mês de uso). |

- **Proteção contra falsa confiança:** além do aviso de procedência (`priceQualityWarning`), o motor emite automaticamente `closeMarginWarning` quando a diferença de TCO entre o 1º e o 2º colocado é menor que `R$ 250` ou `< 5%`.

---

## 2. Arquitetura de Produção Recomendada (Sem Provisionamento)

### Comparativo objetivo de hospedagem estática (para o MVP atual)

| Critério | **Cloudflare Pages (Recomendado para MVP)** | **AWS S3 + CloudFront** | **Vercel (Hobby / Pro)** |
|---|---|---|---|
| **Custo real mensal (tráfego inicial)** | **R\$ 0** (plano gratuito com banda ilimitada para sites estáticos) | ~US\$ 0–5/mês (Free Tier 12 meses; depois cobrança por requisição/GB) | R\$ 0 no Hobby (**proibido uso comercial** nos Termos; Pro custa US\$ 20/mês) |
| **Risco de cobrança inesperada** | **Zero** em estático (sem surpresa de banda/DDoS) | **Médio** (pico de tráfego/bot pode gerar fatura no CloudFront se sem budget/WAF) | Baixo no Pro, mas exige US\$ 20/mês fixos para site comercial |
| **HTTPS e domínio personalizado** | Gratuito e automático (SSL universal + HTTP/3) | Gratuito via ACM, exige configuração manual Route 53/CloudFront | Gratuito e automático |
| **CI/CD e Rollback** | Deploy nativo via Git + **rollback instantâneo em 1 clique** para qualquer build anterior | Exige GitHub Actions + invalidação de cache CloudFront + versionamento S3 | Deploy nativo via Git + rollback em 1 clique |
| **Cache, compressão e segurança** | Brotli/Gzip automáticos, CDN global, proteção DDoS gratuita | Excelente, porém exige configuração manual de headers/cache/OAC | Excelente |
| **Telemetria mínima e reportes (B4)** | **Cloudflare Web Analytics** (gratuito, 0 cookies) + **Cloudflare Pages Functions** (100k req/dia grátis) para receber reportes R06 | Exige Lambda/API Gateway ou serviço terceiro separado | Exige plano Pro (US\$ 20/mês) para uso comercial |

**Recomendação arquitetural:** iniciar o lançamento controlado em **Cloudflare Pages** (custo **R\$ 0**, uso comercial permitido, risco zero de fatura surpresa, rollback em 1 clique, Brotli nativo e Pages Functions gratuitas para reportes R06). Como o projeto é 100% Astro SSG + JSON estático, a migração futura para **AWS S3 + CloudFront + Lambda** (quando houver receita e automação de ofertas) continua trivial e sem vendor lock-in.

### Estratégia simples de rollback (B3)
1. Todo deploy em produção nasce de um commit validado pelo workflow `.github/workflows/ci.yml` (`catalog:build` → `typecheck` → `vitest` → `astro build` → `npm audit` → `playwright e2e`).
2. Em caso de regressão em produção: reverter em 1 clique para o deployment anterior no painel do provedor estático (tempo de recuperação < 30 segundos) e executar `git revert <commit>` localmente para restaurar a branch principal.

---

## 3. Telemetria Mínima e Privacidade (Solução para B4 e B5)

- **Eventos mínimos instrumentados (9 eventos, 0 cookies, 0 PII, 0 fingerprinting):**
  `tool_viewed`, `simulation_started`, `simulation_completed`, `product_searched`, `manual_price_entered`, `share_initiated`, `share_visit_received`, `commercial_click`, `error_reported`.
- **Arquitetura sugerida para produção (B4):**
  - **Analytics:** Cloudflare Web Analytics (ou Umami self-hosted/cloud free) sem cookies para pageviews/funil básico.
  - **Reporte de erro (R06):** endpoint mínimo stateless (ex.: Cloudflare Pages Function gravando em e-mail dedicado ou webhook privado, com rate-limit básico e sem exigir login).
- **Decisões/dados pendentes que exigem participação humana (B5 — LGPD):**
  1. Identificação legal do controlador/responsável pelo site (Nome completo PF ou Razão Social + CNPJ, se aplicável).
  2. E-mail oficial de contato para exercício de direitos do titular (LGPD, Art. 18 e Art. 41).
  3. Definição do provedor real de hospedagem e analytics escolhido (para constar nominalmente na Política de Privacidade).
  4. Revisão jurídica básica antes da ativação comercial.

---

## 4. Revalidação Documental de Programas de Afiliados (Fatos vs. Hipóteses)

| Programa | Elegibilidade PF (CPF) | Comissões (Eletrodomésticos) | Janela / Pagamento | API Comercial Atual (Verificado 2026) | Restrições Críticas |
|---|---|---|---|---|---|
| **Amazon Associados BR** | **Sim** (CPF + conta bancária + site público com conteúdo original). Exige **3 vendas qualificadas em 180 dias** para aprovação definitiva. | **8%** padrão (Fato confirmado). | Cookie **24h**; pagamento ~60 dias após fechamento (mínimo R\$ 20–30). | **PA-API v5 foi DESCONTINUADA.** Substituída pela **Creators API** (OAuth 2.0 + Offers V2), que exige **≥ 10 vendas qualificadas nos últimos 30 dias** em janela deslizante. | Proibido hospedar imagens da Amazon; proibido exibir preços estáticos como "preço da Amazon"; disclosure obrigatório. |
| **Mercado Livre Afiliados BR** | **Sim** (CPF ≥18 anos + conta ML + Mercado Pago; proibido para vendedores ativos). | **7% a 10%** em venda direta (metade em venda indireta). | Cookie **24h**; validação até 60 dias; saque mínimo **R\$ 30** no Mercado Pago. | **Sem API pública oficial** para geração de links de afiliados (geração via Central de Afiliados). | Apenas produtos novos de vendedores com boa reputação; evitar scraping automatizado sujeito a bloqueio/CAPTCHA. |
| **Shopee Afiliados BR** | **Sim** (CPF ≥18 anos + **PIS/NIS/NIT/PASEP** + conta digital **Maree**). | Comissão padrão + extra de lojas (sobre valor líquido). | Janela **7 dias**; mínimo **R\$ 10** via Maree; retenção fiscal via RPA (INSS/IRRF). | **Shopee Open Platform / Affiliate API** disponível para contas aprovadas (não obrigatória para início manual). | Encargos de RPA para PF em comissões extras; proibido spam. |

**Implicação prática confirmada:** como a Amazon **encerrou a PA-API v5** e exige **10 vendas/30 dias** para liberar a **Creators API**, nossa estratégia de lançar com links manuais nos modelos-âncora + preços de referência editorialmente rotulados (e preço informado pelo usuário) é a única rota juridicamente segura e operacionalmente viável para começar do zero!

---

## 5. Roteiro Curto de Validação Humana (B6 — 3 a 5 consumidores não técnicos)

**Duração:** 15 min/pessoa (ao menos 2 no celular, método *think-aloud*, sem conduzir respostas).
1. **Home (15s):** *"O que você entende que este site faz?"* — avaliar compreensão imediata da proposta de valor.
2. **Encontrar aparelho e entender gasto mensal:** *"Escolha a capacidade para um quarto e me diga quanto o primeiro modelo acrescentaria na sua conta de luz num mês de uso."* — verificar se diferencia mês de uso de média anualizada.
3. **Comparar alternativas:** *"Por que o aparelho mais barato na loja não ficou em primeiro lugar?"* — verificar compreensão de TCO vs. preço inicial.
4. **Informar preço manual:** *"Escolha um modelo de 30.000+ BTU ou busque um código que você conheça e digite um preço hipotético de R\$ 4.500."* — observar fluidez da entrada manual.
5. **Manter ou trocar + Compartilhar:** *"Simule um aparelho antigo usado 2h por dia no verão. O site sugere trocar ou manter? Como você mandaria essa conta no WhatsApp?"*

**Registrar sem viés:** tempo por tarefa, travamentos, termos confusos e utilidade percebida. *Limitação:* 3–5 pessoas identificam problemas críticos de usabilidade, mas não representam validação estatística de mercado.

---

## 6. Status Individual dos 7 Bloqueadores de Lançamento

| ID | Bloqueador | Status | Observação |
|---|---|---|---|
| **B1** | Imagem Open Graph PNG `1200×630` + metadados | **RESOLVIDO** | `public/og-default.png` (1200×630) + `og:image:width/height/type/alt` e Twitter Cards atualizados em `Layout.astro`. |
| **B2** | Nome e domínio definitivo (`criterio.com.br` ocupado) | **ABERTO (Decisão humana)** | Aguardando definição do nome/domínio definitivo e conferência no INPI/Registro.br. |
| **B3** | Git, `.gitignore`, CI local e estratégia de rollback | **RESOLVIDO (Local)** | `.gitignore`, baseline Git, `.github/workflows/ci.yml` e rollback documentado. *(Falta apenas push quando autorizado).* |
| **B4** | Telemetria mínima real e recebimento de reportes R06 | **ABERTO (Infra/Deploy)** | 9 eventos prontos no cliente; falta conectar provedor (ex.: Cloudflare Web Analytics + Pages Function) no deploy. |
| **B5** | Adequação operacional LGPD em `/privacidade` | **ABERTO (Decisão humana)** | Faltam dados do controlador, e-mail do titular e nome do provedor final de hospedagem/analytics. |
| **B6** | Validação humana com 3–5 consumidores não técnicos | **ABERTO (Execução humana)** | Roteiro consolidado na Seção 5; pronto para execução local imediata. |
| **B7** | Alerta de frescor (>30d) + Testes E2E Playwright | **RESOLVIDO** | Alerta >30d ativo + 4 suítes E2E Playwright (compra, sem preço + manual, substituição/histórico/share, mobile + acessibilidade). |

---

## 7. Decisões Pendentes que Exigem Sua Participação

1. **Identidade e Domínio (`B2`):** escolher o nome definitivo (ex.: *Critério Real*, *Conta Real*, *Lupa Real*, *Custo Claro* ou outro) e confirmar disponibilidade no Registro.br + INPI.
2. **Hospedagem de Produção (`B4`):** aprovar **Cloudflare Pages** (R\$ 0, recomendado) ou optar por **AWS S3 + CloudFront**.
3. **Dados do Controlador LGPD (`B5`):** informar nome/entidade responsável e e-mail de contato do titular para `/privacidade`.
4. **Execução da Validação Humana (`B6`):** rodar o roteiro com 3–5 pessoas próximas no protótipo local antes de abrir para comunidades.
