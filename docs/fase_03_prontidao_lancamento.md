# Fase 03 — Auditoria de Prontidão, Validação Humana, Preparação Comercial e Lançamento Controlado

**Data:** 28/11/2026  
**Escopo:** MVP 01 — Comparador de Custo Real de Ar-Condicionado 12.000 BTU (220V, Só Frio, R-32)  
**Veredito atual:** **REVISE** *(Pronto para validação humana local imediata; lançamento público bloqueado até resolução dos 7 bloqueadores reais abaixo).*

---

## 1. Checklist de Prontidão para Produção

| Dimensão | Status | Evidência / Diagnóstico Real |
|---|---|---|
| Integridade dos cálculos | **PASS** | Motor puro determinístico (`tcoEngine.ts`) auditado; Home e Comparador usam a mesma engine. |
| Testes unitários e de regressão | **PASS** | 17/17 testes Vitest passando (inclui regressão exata da demonstração da Home e casos extremos). |
| Testes E2E automatizados | **FAIL (Bloqueador)** | Ainda não há suíte Playwright versionada cobrindo os fluxos principais em CI. |
| Validação de parâmetros e casos extremos | **PASS** | Sanitização estrita contra `NaN`, negativos, extremos, XSS e `hoursPerDay = 0`. |
| Reprodutibilidade de URLs compartilhadas | **PASS** | Round-trip testado, versionamento `v=1.0`, aviso em `versionMismatch`, zero PII. |
| Segurança de links externos | **PARCIAL** | Links comerciais simulados (inativos). Ao ativar links reais, aplicar `rel="noopener noreferrer sponsored"` e validação de domínio permitido. |
| Dependências e vulnerabilidades | **PASS** | `npm audit --omit=dev`: **0 vulnerabilidades** em produção. |
| Desempenho e Core Web Vitals | **PARCIAL** | Build estático leve (3 páginas com 0 KB JS; 1 ilha React). Falta medição real de Lighthouse/CWV pós-deploy com HTTPS e compressão Brotli/Gzip. |
| Acessibilidade (WCAG 2.2 AA) | **PARCIAL** | Skip link, foco visível, `prefers-reduced-motion`, 0 overflow em `360px`–`1920px`, sliders com área de `36px`. Falta teste com leitor de tela real (NVDA/VoiceOver). |
| SEO técnico (sitemap, canonical, robots) | **FAIL (Bloqueador)** | `astro.config.mjs` e `sitemap-0.xml` ainda usam domínio placeholder `https://criterio.exemplo.br`. |
| Compartilhamento social e Open Graph | **FAIL (Bloqueador)** | `og:image` atual está em `.svg` (`og-default.svg`). WhatsApp, Telegram, Facebook e X exigem **`.png` ou `.jpg` (1200×630)**. |
| Privacidade e telemetria | **FAIL (Bloqueador)** | 7 eventos anônimos estão apenas em memória local; falta destino real privacy-first (sem cookies) e dados do controlador/canal do titular (LGPD). |
| Processo de atualização do catálogo | **PARCIAL** | Catálogo JSON auditado com `data_verificacao`, mas atualização ainda é manual e sem alerta visual automático de "preço com >30 dias". |
| Rastreabilidade de fontes e dados ausentes | **PASS** | Registro PBE, URL oficial, status `Ativo + Incluido`, isolamento de `IDRS < 6,00` e campo explícito de lacunas. |
| Reporte e correção de erros (R06) | **FAIL (Bloqueador)** | Formulário sem login funciona na UI, mas apenas registra em memória local; precisa de envio real (ex.: endpoint leve ou e-mail dedicado). |
| Git, CI/CD e rollback | **FAIL (Bloqueador)** | Repositório local sem commit inicial, sem `.gitignore` na raiz e sem pipeline CI (`typecheck + test + build`) nem estratégia de rollback de deploy. |

---

## 2. Bloqueadores Reais de Lançamento (Must-Fix antes de publicar)

1. **B1 — `og:image` incompatível com WhatsApp/redes sociais:** gerar `public/og-default.png` (1200×630) e atualizar `Layout.astro`.
2. **B2 — Domínio definitivo e conflito de marca (`criterio.com.br` já ocupado):** definir nome/domínio definitivo e atualizar `site` em `astro.config.mjs`, `canonical` e `sitemap`.
3. **B3 — Versionamento Git + CI/CD mínimo:** criar `.gitignore`, primeiro commit limpo, workflow GitHub Actions rodando `tsc`, `vitest`, `astro build` e deploy estático com rollback instantâneo (ex.: Cloudflare Pages ou Vercel).
4. **B4 — Persistência mínima para Reporte de Erros (R06) e Telemetria anônima:** conectar um destino real sem cookies (ex.: Umami/Cloudflare Web Analytics/endpoint próprio) e canal de recebimento para reportes de divergência.
5. **B5 — Adequação operacional de Privacidade (LGPD):** publicar identificação do responsável/controlador e e-mail de contato do titular em `/privacidade`, além de refletir a ferramenta real de analytics escolhida.
6. **B6 — Validação humana com 3 a 5 pessoas não técnicas:** executar o roteiro da Seção 3 antes de expor o produto a comunidades externas.
7. **B7 — Alerta de frescor de preço + Suíte E2E mínima:** exibir aviso discreto quando `data_verificacao` do preço tiver mais de 30 dias e adicionar 3 testes Playwright E2E no CI (Compra Nova, Substituição/Manter, Share URL).

---

## 3. Roteiro Enxuto de Validação Humana (3 a 5 pessoas não técnicas)

**Formato:** sessão individual de 15–20 min (presencial ou vídeo com compartilhamento de tela, priorizando celular para ao menos 2 participantes).  
**Regra de ouro:** não explicar a ferramenta antes, não elogiar nem conduzir respostas. Pedir que o participante pense em voz alta (*think-aloud*).

| Tarefa | Instrução neutra ao participante | O que observar (sem ajudar) | Critério de sucesso |
|---|---|---|---|
| **T1 — Primeira impressão (Home)** | "Olhe esta tela inicial por 15 segundos. Sem clicar ainda, o que você entende que este site faz?" | Se entende o conceito de custo real em 5 anos e nota o gráfico Philco vs. Elgin. | Explica a proposta em palavras próprias em < 20s. |
| **T2 — Simulação autônoma** | "Imagine que você quer comprar um ar-condicionado para usar no quarto cerca de 8 horas por noite. Use o site para ver qual faz mais sentido." | Se encontra o CTA, ajusta horas/tarifa sem travar e não se confunde com kWh. | Conclui a simulação em < 90s sem ajuda. |
| **T3 — Interpretação de TCO vs. preço inicial** | "Olhando os resultados, qual você escolheria e por quê? Qual é a diferença entre o primeiro e o segundo card?" | Se diferencia claramente *Menor custo total* de *Menor desembolso inicial*. | Identifica que o mais barato na loja custa mais em 5 anos. |
| **T4 — Decisão de manter o aparelho** | "Agora imagine que você já tem um ar antigo que quase não liga (umas 2h por dia só no verão). Vale a pena trocar?" | Se encontra a aba *Já tenho um — vale trocar?*, ajusta o uso e lê a recomendação de manter. | Compreende que o site recomenda **não trocar** e confia na resposta. |
| **T5 — Compartilhamento e decisão** | "Se você quisesse mandar essa conta para alguém da sua casa, como faria? Falta alguma informação para você comprar com segurança?" | Se encontra *Copiar link* / *WhatsApp* e quais dúvidas restam (instalação, ruído, garantia, onde comprar). | Encontra o compartilhamento em < 15s e verbaliza dúvidas reais. |

**Registro obrigatório por participante:** tempo por tarefa, travamentos/hesitações, termos que não entendeu, pontos de abandono e verbatim das dúvidas finais. **Nunca preencher com dados simulados.**

---

## 4. Plano de Preparação Comercial (Pessoa Física — Amazon Associados Brasil)

### Fatos confirmados (fontes oficiais Amazon Associados BR / Receita Federal)
- **Elegibilidade PF:** aceita cadastro com **CPF** e conta bancária pessoal no Brasil.
- **Exigência de site público:** exige URL pública, acessível sem login/paywall, com conteúdo original e atualizado (recomendável ter conteúdo útil publicado antes de solicitar).
- **Aprovação condicional:** após cadastro, é obrigatório gerar **3 vendas qualificadas em até 180 dias** (compras próprias não contam; o pedido precisa ser enviado e não devolvido). Caso contrário, a inscrição é encerrada.
- **Comissão da categoria:** Eletrodomésticos (inclui Ar-Condicionado) possui taxa padrão de **8%** sobre receita qualificada (sujeita a atualização pela tabela vigente da Amazon).
- **Janela de atribuição:** cookie padrão de **24 horas** (qualquer item qualificado adicionado ao carrinho nessa janela gera comissão).
- **Regras rígidas de imagens e preços:** é proibido copiar/hospedar imagens diretamente do site da Amazon; preços estáticos podem violar a política se apresentados como "preço atual da Amazon" — portanto, manteremos nossa separação editorial explícita (**"preço de referência para simulação"**) até ter acesso à **PA-API** (liberada apenas após cumprir o histórico mínimo de vendas qualificadas).
- **Disclosure obrigatório:** informar de forma clara e visível que o site participa do Programa de Associados da Amazon e pode receber comissão por compras qualificadas.
- **Pagamento e tributação PF:** pagamento via transferência bancária ~60 dias após o fim do mês (piso mínimo de R\$ 20 a R\$ 30 conforme regra vigente no painel); rendimentos PF estão sujeitos à tabela progressiva do IRPF (IRRF / Carnê-Leão e Declaração Anual).

### Hipóteses operacionais (a validar após lançamento)
- Conversão inicial esperada de 1% a 3% sobre cliques comerciais qualificados em ar-condicionado (ticket médio R\$ 2.000–3.000 → comissão bruta estimada ~R\$ 160–240 por venda).
- Migração para PJ (MEI/ME) só faz sentido após validação recorrente de comissões que justifique custos contábeis/fiscais.

---

## 5. Avaliação Preliminar de Identidade e Domínio (`Critério`)

| Critério | Avaliação de **Critério** |
|---|---|
| Memorização e posicionamento | **Forte** — comunica rigor, independência e decisão informada; expande bem para qualquer categoria (geladeiras, hardware, casa inteligente). |
| Facilidade de busca e diferenciação | **Fraca / Risco alto** — substantivo genérico em português com forte competição orgânica por busca de marca. |
| Disponibilidade de domínio e conflitos | **CONFLITO IDENTIFICADO:** `criterio.com.br` pertence à **Critério — Resultado em Opinião Pública** (empresa consolidada com atuação em POA, SP, Floripa e BSB). Risco alto de confusão e colisão no INPI (especialmente Classes 35 e 42). |
| Canais digitais (`@criterio`) | Altamente disputado/ocupado nas principais redes. |

### Alternativas recomendadas (território *Critério / Lupa / Custo Real*)
Como identificamos conflito real no domínio `.com.br` principal, recomendamos avaliar antes de qualquer registro (conferindo disponibilidade no Registro.br e no portal `busca.inpi.gov.br/pePI` nas classes 35 e 42):
1. **Critério Real** (`criterioreal.com.br`) — preserva a identidade atual, elimina a genericidade pura e conecta diretamente ao benefício ("custo real").
2. **Conta Real** (`contareal.com.br` / `contareal.app`) — ultra memorável para o consumidor leigo; fácil de explicar no boca a boca.
3. **Lupa Real** (`lupareal.com.br`) — ancora diretamente no símbolo visual da lupa já criado no protótipo.
4. **Custo Claro** (`custoclaro.com.br`) — direto, expansível para energia, eletrodomésticos e tecnologia, fácil de buscar no Google.

---

## 6. Plano de Lançamento Controlado (0 → 10 → 100 usuários qualificados)

Sem spam, sem anúncios pagos, sem depender exclusivamente de SEO.

### Fase A — Primeiros 10 usuários (Semana 1–2)
- **3 a 5 participantes da validação humana** (rede próxima que realmente esteja pesquisando ou usando ar-condicionado).
- **5 a 7 usuários reais em momento de compra:** responder de forma genuinamente útil a dúvidas reais em comunidades como `r/ArCondicionado`, `r/comprasbrasil` e grupos técnicos locais (entregando a conta pronta no comentário e oferecendo o link da simulação apenas quando permitido pelas regras de autopromoção da comunidade).

### Fase B — 100 usuários qualificados (Semanas 3–6)
- **Conteúdos práticos de distribuição (3 peças de alto valor):**
  1. *"Ar-condicionado barato sai caro? A conta real em 5 anos de 8 modelos de 12.000 BTU (dados Inmetro 2026)"* — artigo/post com o gráfico comparativo em escala comum.
  2. *"Mudou a etiqueta do Inmetro: por que alguns 'Classe A' agora são Classe B (Portaria nº 550/2026)"* — guia utilitário com grande potencial de busca e compartilhamento.
  3. *"Quando NÃO vale a pena trocar seu ar-condicionado antigo por um Inverter"* — conteúdo contraintuitivo que gera confiança imediata e compartilhamento espontâneo.
- **Compartilhamento nativo:** incentivar o uso natural do botão *Enviar no WhatsApp* (decisões de ar-condicionado costumam envolver cônjuge/família).

### Medição e validação da 1ª comissão
- **Funil mínimo anônimo (7 eventos):** `tool_viewed` → `simulation_started` → `simulation_completed` → `share_initiated` / `share_visit_received` → `commercial_click`.
- **Critério de validação comercial:** após publicar em domínio próprio e aprovar cadastro inicial na Amazon Associados BR, ativar links reais nos 8 modelos (conferindo ASIN/código exato Evap+Cond+220V) e buscar as **3 primeiras vendas qualificadas dentro de 180 dias** de forma 100% orgânica.

---

## 7. Recomendação Objetiva

- **Para Validação Humana Local:** **GO** — o protótipo atual está pronto para testar imediatamente com 3 a 5 pessoas não técnicas.
- **Para Lançamento Público Controlado:** **REVISE** — resolver primeiro os bloqueadores **B1 (`og-default.png`), B2 (nome/domínio definitivo), B3 (Git + CI/CD), B4 (telemetria e reporte reais), B5 (dados do controlador LGPD), B6 (validação humana) e B7 (alerta de frescor de preço + 3 testes E2E)**.
