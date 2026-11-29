# Plano de Monetização e Cronograma de Lançamento Controlado (30 Dias)

**Data:** 28/11/2026  
**Perfil operacional:** Fundador solo com outras responsabilidades profissionais (dedicação realista de **5 a 8 horas/semana**).  
**Referência documental:** complementa [fase_04_consolidacao_lancamento.md](file:///c:/Users/Julio/Documents/antigravity/lucid-pasteur/docs/fase_04_consolidacao_lancamento.md) sem duplicar a tabela comparativa de programas.

---

## 1. Jornada Comercial: Da Publicação Inicial até a Elegibilidade para APIs Oficiais

### Etapa 1 — Pré-requisito de Aprovação (Antes de se inscrever em afiliados)
- **Site público ativo em domínio próprio** com HTTPS, `/metodologia`, `/privacidade` (com controlador e canal do titular) e **ao menos 3 conteúdos editoriais originais publicados** (a Amazon recomenda histórico de conteúdo próprio e recente antes da solicitação).
- **Zero links fictícios ou quebrados** no site publicado (até a aprovação, manter botão discreto *"Conferir código na etiqueta"* sem link de afiliado).

### Etapa 2 — Operação Inicial Manual (PF / CPF — Meses 1 a 6)
- **Prioridade 1 — Amazon Associados Brasil:**
  - Inscrição com CPF + conta bancária pessoal + URL pública do site.
  - **Meta obrigatória:** gerar **3 vendas qualificadas em até 180 dias** (compras próprias não contam; pedido precisa ser enviado e não devolvido).
  - **Geração de links:** manual via **SiteStripe / Central de Associados** apenas para modelos com correspondência exata verificada (Evap + Cond + Tensão), usando `rel="noopener noreferrer sponsored"` e disclosure explícito (*"Como Associado da Amazon, ganhamos com compras qualificadas — sem custo adicional para você e sem alterar a ordem dos resultados."*).
  - **Restrições estritas:** não hospedar imagens da Amazon; não exibir preços estáticos como "preço atual da Amazon" (manter rótulo *"Preço de referência para simulação — confira o valor atualizado na loja"*).
  - **Comissão e caixa:** 8% padrão em Eletrodomésticos (cookie 24h), descontados cancelamentos/devoluções, pagamento ~60 dias após o fechamento mensal (piso mínimo R\$ 20–30).
- **Prioridade 2 (Complementar após validar Amazon) — Mercado Livre Afiliados BR:**
  - Útil para marcas/códigos sem estoque na Amazon (7%–10% venda direta, cookie 24h, saque mínimo R\$ 30 no Mercado Pago, geração manual de links na Central).
- **Shopee Afiliados BR (Opcional futuro):** avaliar apenas se houver demanda relevante de climatização/acessórios na Shopee, considerando a exigência de PIS/NIT, conta Maree e retenção via RPA para PF.

### Etapa 3 — Elegibilidade para Creators API (NÃO confundir com aprovação inicial!)
- A aprovação inicial (3 vendas em 180 dias) **não libera** a **Creators API** (sucessora oficial da PA-API v5, descontinuada).
- **Requisito oficial da Creators API:** manter **≥ 10 vendas qualificadas nos últimos 30 dias** em janela deslizante (*rolling window*).
- Só após atingir esse volume recorrente vale investir em integração OAuth 2.0 / Offers V2 para preços e imagens dinâmicas oficiais.

### Custos Operacionais e Tributação (PF)
- **Custos fixos iniciais:** ~R\$ 40/ano (domínio `.com.br`) + R\$ 0 hospedagem (Cloudflare Pages Free).
- **Tributação PF:** comissões pagas por PJ (Amazon/ML) sujeitas à tabela progressiva do IRPF (IRRF na fonte quando aplicável + apuração mensal via Carnê-Leão se ultrapassar a faixa de isenção + Declaração Anual). Avaliar abertura de PJ (MEI/ME com contador) apenas quando a receita mensal recorrente justificar.

---

## 2. Cronograma Realista de 30 Dias (5–8h/semana)

| Semana | Frente | Atividades Concretas | Responsável | Esforço Est. | Critério de Conclusão |
|---|---|---|---|---:|---|
| **Semana 1** *(Dias 1–7)* | **Identidade & Validação Humana** | 1. Escolher nome definitivo (`brand_strategy.md`) e consultar Registro.br + INPI (Classes 35/42).<br>2. Rodar roteiro de validação humana (`B6`) com 3–5 pessoas no protótipo local (`npm run dev`).<br>3. Definir dados do controlador e e-mail do titular (`B5`). | Fundador | 5–6h | Nome validado, 3–5 entrevistas registradas e ajustes críticos de UX listados. |
| **Semana 2** *(Dias 8–14)* | **Preparação Operacional & Deploy** | 1. Registrar domínio definitivo (~R\$ 40/ano).<br>2. Aplicar nome/domínio no código (`astro.config.mjs`, `Layout.astro`, `og-default.png`, `/privacidade`).<br>3. Configurar Cloudflare Pages + `_headers` + Cloudflare Web Analytics + Pages Function mínima de telemetria/reporte (`B4`).<br>4. Publicar versão controlada em produção + Google Search Console + UptimeRobot. | Fundador + Agente (após aprovação) | 6–7h | Site no ar com HTTPS, CI verde, 4/4 E2E passando, telemetria e reporte R06 ativos. |
| **Semana 3** *(Dias 15–21)* | **Conteúdo & Aquisição Inicial (0 → 50)** | 1. Publicar as 2 primeiras peças editoriais (custo real 12k + mudança Portaria 550/2026).<br>2. Responder 5–8 dúvidas reais em comunidades respeitando regras.<br>3. Gravar e publicar 2 primeiros vídeos curtos sem rosto (tela da ferramenta). | Fundador | 6–8h | Primeiros 30–50 usuários reais medidos no funil + feedback real coletado. |
| **Semana 4** *(Dias 22–30)* | **Preparação Comercial & Monitoramento** | 1. Solicitar inscrição na **Amazon Associados Brasil** (site já público + conteúdo original).<br>2. Conferir ASINs exatos (Evap+Cond+220V) dos 7+ modelos `exact_model` verificados.<br>3. Ativar links oficiais com disclosure transparente e iniciar contagem da meta de **3 vendas em 180 dias**.<br>4. Revisar métricas do funil (`tool_viewed → simulation_completed → share → commercial_click`) e decidir próximos passos. | Fundador | 5–6h | Cadastro Amazon enviado, primeiros links auditados prontos e revisão de 30 dias documentada. |
