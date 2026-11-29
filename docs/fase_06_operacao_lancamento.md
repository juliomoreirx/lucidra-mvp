# Fase 06 — Pacote Operacional Final para Lançamento e Transição Comercial

**Data:** 28/11/2026  
**Escopo:** MVP funcionalmente congelado. Nenhum recurso remoto provisionado, nenhum domínio registrado e nenhuma conta comercial aberta.

---

## 1. Seleção Final Enxuta de Naming (Plataforma Ampla de Decisão de Compra)

*Ressalva obrigatória:* verificação preliminar em mecanismos de busca **não substitui** consulta oficial no Registro.br e no INPI (`busca.inpi.gov.br/pePI`, Classes 35 e 42).

| # | Nome | Formato | Significado & Posicionamento | Slogan | Aplicação Tipográfica Atual | Expansão | Risco Preliminar (Domínio / Conflito) |
|---|---|---|---|---|---|---|---|
| 1 | **Sopesar** | 1 palavra (7 letras) | Verbo português: *ponderar, avaliar cuidadosamente fatos e consequências antes de decidir*. | *"Avalie antes de comprar."* | `sopesar` em `Plus Jakarta Sans` Bold `-0.03em` + ícone lupa/balança `#142B39`/`#167568` | **Máxima** (qualquer categoria, hardware, eletros, cupons, alertas) | **Muito baixo:** zero grande empresa homônima detectada na busca BR. |
| 2 | **Compra Lúcida** | 2 palavras | Decisão consciente baseada em dados reais, livre de hype ou impulso. | *"Menos impulso, mais dados."* | `compra lúcida` (peso 700 + 500) + lupa | **Máxima** (todo varejo e tecnologia) | **Baixo:** excelente distintividade para busca e redes. |
| 3 | **Aferir** | 1 palavra (6 letras) | Medir com rigor técnico contra padrões oficiais (estilo RTINGS/Linear). | *"Meça antes de comprar."* | `aferir` em lowercase geométrico + lupa | **Máxima** (fortíssimo em hardware/tech) | **Médio:** existem apps/serviços de vistoria de engenharia (`aferiapp.com.br`). |
| 4 | **Lupa Real** | 2 palavras (8 letras) | Investigação transparente além do marketing da etiqueta. | *"Olhe além do preço da etiqueta."* | `lupa real` ancorado direto no ícone atual | **Alta** | **Baixo–Médio:** diferenciar de *Agência Lupa* (jornalismo) no INPI. |
| 5 | **Custo Claro** | 2 palavras | Transparência financeira total no bolso mensal e no longo prazo. | *"O preço na loja é só o começo."* | `custo claro` + lupa | **Alta** (mais forte em TCO/economia) | **Baixo:** associação limpa e imediata. |
| 6 | **Critério Real** | 2 palavras | Continuidade direta da marca provisória com diferenciador. | *"Dados oficiais para comprar melhor."* | `critério real` + lupa | **Máxima** | **Médio:** conferir colisão de radical com *Critério* (RP) no INPI. |

---

## 2. Roteiros Curtos de Vídeo Sem Rosto (35–45s) para os 3 Guias Criados

*Formato:* gravação limpa da tela do comparador + legendas grandes + narração objetiva (sem aparecer).

1. **Guia 1 (`/guias/ar-condicionado-barato-sai-caro`):** *"Esse ar-condicionado custa R\$ 350 a menos na loja, mas na conta de luz são R\$ 83,56 por mês de uso contra R\$ 36,73 de um Inverter eficiente — mais de R\$ 1.700 de diferença em 5 anos. Faça a conta com as suas horas no link."*
2. **Guia 2 (`/guias/mudanca-etiqueta-inmetro-portaria-550`):** *"Você sabia que mais da metade dos ar-condicionados vendidos como 'Classe A' no Brasil não atingem a nova régua do Inmetro? Com a Portaria 550, Classe A agora exige IDRS 7,00 — mas estoques antigos podem ser vendidos legalmente até o fim de 2027. Veja como conferir pelo código da etiqueta."*
3. **Guia 3 (`/guias/quando-nao-trocar-ar-condicionado-antigo`):** *"Nem sempre vale trocar seu ar-condicionado antigo por um Inverter. Se você só liga 2 horas por dia no verão, manter o aparelho atual custa menos em 5 anos do que comprar e instalar um novo. Teste com o código do seu aparelho no link."*

---

## 3. Ficha Operacional de Validação Humana (Imprimir / Copiar para 3–5 Testes)

**Regra:** entregar o celular/notebook aberto em `http://localhost:4321/` sem explicar nada antes. Pedir para o participante pensar em voz alta.

| Tarefa | Pergunta neutra | Concluiu sem ajuda? (S/N) | Tempo (seg) | Dificuldades / Dúvidas / Interpretações incorretas |
|---|---|---|---|---|
| **1. Home** | "Olhe por 15s. O que este site faz?" | | | |
| **2. Buscar / Filtrar** | "Encontre um aparelho de 12.000 ou 18.000 BTU para o seu quarto." | | | |
| **3. Conta de luz mensal** | "Quanto este aparelho acrescentaria na sua conta de luz num mês de uso?" | | | |
| **4. Custo total vs. preço** | "Por que o mais barato na loja não ficou em primeiro?" | | | |
| **5. Trocar ou manter** | "Simule um aparelho antigo usado 2h/dia no verão. Vale trocar?" | | | |
| **6. Compartilhar** | "Como você mandaria essa simulação para alguém da sua casa?" | | | |

**Fechamento:** *"O que faltou para você tomar uma decisão real de compra usando esta tela?"*

---

## 4. Checklist Operacional de Inscrição em Afiliados (Executar só após o Go-Live)

1. **Pré-requisito (Site Público):** domínio próprio ativo com HTTPS, `/metodologia`, `/privacidade` completa e os 3 guias em `/guias` publicados. *(O site já é 100% útil antes de qualquer programa de afiliado).*
2. **Aprovação Inicial — Amazon Associados Brasil (PF/CPF):**
   - [ ] Cadastrar em `amazon.com.br/associados` com CPF, conta bancária e URL pública do site.
   - [ ] Ativar links manuais (SiteStripe) **apenas** nos modelos com código exato conferido (Evap + Cond + Tensão), com `rel="noopener noreferrer sponsored"` e disclosure visível.
   - [ ] Gerar **3 vendas qualificadas em até 180 dias** (compras próprias não contam).
3. **Elegibilidade para Creators API (Etapa posterior — NÃO confundir com aprovação inicial):**
   - [ ] Atingir e manter **≥ 10 vendas qualificadas nos últimos 30 dias** (janela deslizante).
   - [ ] Somente então gerar credenciais OAuth 2.0 (Creators API) para preços/imagens dinâmicas oficiais.
4. **Programa Complementar — Mercado Livre Afiliados BR (opcional após Amazon):**
   - [ ] Inscrever com CPF + Mercado Pago (conta não-vendedora) para modelos sem estoque na Amazon.

---

## 5. Campos Legais Pendentes para `/privacidade` (LGPD — Pessoa Física)

Para substituir o aviso provisório em `mvp/src/pages/privacidade.astro` antes da publicação, informe:
1. **Controlador / Responsável legal:** seu nome completo (PF) — *ou Razão Social + CNPJ, caso opte por abrir PJ antes*. *(A marca pública continua operando sem expor sua foto, redes pessoais, CPF ou endereço residencial).*
2. **E-mail oficial de atendimento ao titular (Art. 41 LGPD):** ex. `privacidade@<dominio-escolhido>.com.br` (pode ser encaminhado gratuitamente via Cloudflare Email Routing).
3. **Confirmação de operadores de infraestrutura:** Cloudflare Pages (hospedagem/CDN), Cloudflare Web Analytics (visitas sem cookies) e Cloudflare D1 (telemetria agregada de 9 eventos com retenção de 180 dias e reportes R06 com retenção de 90 dias).

---

## 6. Procedimento de Deploy e Rollback (Cloudflare Pages)

- **Deploy inicial (após aprovação):** conectar repositório Git privado ao Cloudflare Pages → Root directory `mvp` → Build command `npm run catalog:build && npm run build` → Output directory `dist` → Configurar `SITE_URL`, `PUBLIC_SITE_URL`, `PUBLIC_APP_ENV=production`, `PUBLIC_ENABLE_API=true` e `ALLOWED_ORIGINS=https://<dominio>` + vincular banco D1 (`DB`) executando `mvp/db/schema.sql`.
- **Preview:** configurar `PUBLIC_APP_ENV=preview` e `PUBLIC_ENABLE_API=false` no ambiente *Preview* (injeta `noindex, nofollow` automaticamente).
- **Rollback (< 30s):** Cloudflare Dashboard → Pages → Deployments → *Rollback to this deployment* + `git revert <commit>` na `main`.
