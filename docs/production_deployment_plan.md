# Plano Técnico de Implantação em Produção, Telemetria e LGPD

**Data:** 28/11/2026  
**Provedor preferencial (MVP):** Cloudflare Pages (preservando portabilidade 100% estática para AWS S3 + CloudFront).  
**Status:** Planejamento técnico concluído — **nenhum recurso remoto provisionado**.

---

## 1. Arquitetura de Produção (Cloudflare Pages + Portabilidade AWS)

### Fluxo Git e CI/CD
- **Repositório:** Git privado inicialmente; branch `main` protegida exigindo aprovação do workflow [ci.yml](file:///c:/Users/Julio/Documents/antigravity/lucid-pasteur/.github/workflows/ci.yml) (`catalog:build` → `typecheck` → `vitest` → `astro build` → `npm audit` → `playwright e2e`).
- **Ambientes:**
  - **Preview automático:** cada Pull Request gera uma URL temporária (`<hash>.<projeto>.pages.dev`) com cabeçalho `X-Robots-Tag: noindex` para evitar indexação acidental.
  - **Produção:** deploy automático somente em merges para `main`, servindo o diretório estático `mvp/dist/`.
- **DNS e HTTPS:** domínio registrado no Registro.br apontando nameservers para Cloudflare (SSL/TLS modo **Full (Strict)**, HTTPS forçado, HSTS com `max-age=31536000`, HTTP/3 ativado).
- **Variáveis de ambiente (build/runtime):**
  - `SITE_URL` (domínio definitivo para `astro.config.mjs`, `canonical` e `sitemap-index.xml`).
  - `ASTRO_TELEMETRY_DISABLED=1`.
  - `REPORT_WEBHOOK_URL` ou credencial de e-mail transacional (somente como Secret na Pages Function de reporte R06).

### Cabeçalhos de Segurança, CSP e Cache (`mvp/public/_headers`)
Ao publicar no Cloudflare Pages, criar `mvp/public/_headers`:
- **Segurança global (`/*`):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
- **Cache estratégico:**
  - `/_astro/*` → `Cache-Control: public, max-age=31536000, immutable` (hashes de conteúdo).
  - `/data/ac/*.json` → `Cache-Control: public, max-age=3600, stale-while-revalidate=86400` (permite atualizar o catálogo sem cache preso).
  - `/*.html` → `Cache-Control: public, max-age=0, must-revalidate`.
- **Compressão:** Brotli e Gzip automáticos na borda da Cloudflare.

### Sitemap, Canonical, Rollback e Monitoramento
- **SEO técnico:** atualizar `site` em `mvp/astro.config.mjs` para o domínio definitivo; validar `sitemap-index.xml` e `robots.txt` no Google Search Console após o go-live.
- **Rollback (< 30 segundos):** 1 clique no painel Cloudflare Pages (*Rollback to this deployment*) + `git revert <commit>` na `main`.
- **Disponibilidade (uptime):** monitor externo gratuito (ex.: UptimeRobot Free — checagem a cada 5 min em `/` e `/ar-condicionado/custo-real`, alerta por e-mail).

---

## 2. Limites Reais do Plano Gratuito e Controle de Custos

**Não existe risco zero absoluto** se recursos pagos forem habilitados por engano. Fatos verificados do plano gratuito Cloudflare (2026):

| Recurso | Limite Gratuito Verificado | Quando Exige Contratação / Risco de Cobrança |
|---|---|---|
| **Banda e requisições estáticas (Pages)** | **Ilimitado** | Sem cobrança de egress para HTML/CSS/JS/JSON estáticos. |
| **Builds mensais** | **500 builds/mês** (1 simultâneo, timeout 20 min) | Excede apenas com >16 deploys/dia (Pages Pro custa US\$ 20/mês). |
| **Arquivos por deploy** | 20.000 arquivos / 25 MiB por arquivo | Nosso MVP tem ~20 arquivos (< 2,5 MB total). |
| **Pages Functions (Workers Free)** | **100.000 req/dia** (reset 00:00 UTC) e **10 ms CPU/req** | No plano Free, ao atingir o limite retorna erro (não cobra automaticamente). Se ativar Workers Paid (US\$ 5/mês), há cobrança por excesso. |
| **Cloudflare Web Analytics** | **Ilimitado** (visitas/pageviews/CWV) | Gratuito; **não possui eventos customizados**. |
| **Cloudflare D1 (se usado para eventos/reportes)** | **5M leituras/dia · 100k escritas/dia · 5 GB** | Gratuito no Workers Free; manter sem cartão vinculado ou com alerta de uso. |
| **Custo inevitável mínimo** | — | **Apenas registro do domínio `.com.br`** (~R\$ 40/ano no Registro.br). |

---

## 3. Telemetria Mínima e Reporte de Inconsistências (Solução para B4)

### Diferença crítica verificada
- **Cloudflare Web Analytics:** mede *apenas* visitas, pageviews, referrers, dispositivos e Core Web Vitals (0 cookies). **Não suporta eventos customizados** (`simulation_started`, `manual_price_entered`, `commercial_click`).
- **Solução mínima recomendada para o funil (sem cookies e sem fingerprinting):**
  1. **Cloudflare Web Analytics** para tráfego e Core Web Vitals.
  2. **Duas Pages Functions mínimas (`/api/event` e `/api/report`)** gravando em **Cloudflare D1** (ou encaminhando reporte R06 para e-mail dedicado):
     - **`POST /api/event`:** aceita exclusivamente a allowlist dos **9 eventos** (`tool_viewed`, `simulation_started`, `simulation_completed`, `product_searched`, `manual_price_entered`, `share_initiated`, `share_visit_received`, `commercial_click`, `error_reported`) com payload estrito (enum/números/IDs de produto), **zero IP armazenado, zero User-Agent completo, zero cookies**. Retenção agregada de 180 dias.
     - **`POST /api/report`:** recebe item + descrição (máx. 500 caracteres) sem login, sanitiza HTML/texto e grava na fila de revisão editorial (retenção máxima de 90 dias após resolução).
  3. **Proteção contra spam, abuso e consumo excessivo:**
     - Validação de `Origin`/`Referer` estrita ao domínio oficial.
     - Limite de payload (`<= 2 KB`), schema validation estrito e campo *honeypot* invisível no formulário de reporte.
     - Rate limiting via Cloudflare WAF Free (5 regras gratuitas: ex., máx. 10 reportes/hora por IP na borda, sem gravar o IP no banco) + **Cloudflare Turnstile** (gratuito, invisível/não-intrusivo) opcional apenas se houver abuso real em `/api/report`.

---

## 4. LGPD Operacional (Solução para B5 — Operação Inicial como Pessoa Física)

A ausência de cookies e de cadastro **reduz drasticamente o risco**, mas **não elimina** as obrigações da LGPD (Lei nº 13.709/2018) — especialmente quando o usuário envia um e-mail ou reporte voluntário, ou quando o provedor processa logs técnicos de rede (IP transitório).

### Como preservar a identidade pública da marca sem descumprir a lei
- **Identidade editorial pública:** o site, redes e conteúdos operam sob a **marca escolhida** (ex.: *Custo Claro*), sem precisar expor foto ou perfil pessoal do fundador na Home.
- **Identificação legal na página `/privacidade` (obrigação legal):**
  - **Enquanto PF:** a LGPD exige transparência sobre o Controlador e um canal de atendimento ao titular (Art. 9º e Art. 41). É legítimo usar um **e-mail institucional da marca** (ex.: `privacidade@seudominio.com.br`, redirecionado gratuitamente via Cloudflare Email Routing) associado ao nome do responsável legal pessoa física na página de Privacidade (sem necessidade de expor endereço residencial ou CPF publicamente).
  - **Quando houver receita recorrente:** migrar a operação para **PJ (MEI ou ME)** permite substituir a identificação pessoal pela **Razão Social + CNPJ** da empresa na página de Privacidade e no rodapé.

### O que você precisa fornecer para fecharmos `/privacidade`
1. Nome do responsável legal (PF) ou Razão Social/CNPJ (se optar por abrir PJ antes).
2. E-mail oficial de atendimento ao titular (ex.: `privacidade@<dominio-escolhido>.com.br`).
3. Confirmação do provedor de hospedagem/analytics (Cloudflare Pages + Web Analytics + D1).
