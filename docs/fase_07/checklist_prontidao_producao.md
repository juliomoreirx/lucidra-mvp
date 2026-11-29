# Auditoria de Prontidão para Produção, Jurídica e Comercial — Lucidra

**Data:** 28/11/2026  
**Provedor-alvo:** Cloudflare Pages + Pages Functions + Cloudflare D1 (com portabilidade estática preservada)  
**Restrição respeitada:** Nenhum recurso externo foi provisionado e nenhum dado pessoal/empresarial foi inventado.

---

## 1. Matriz de Prontidão Técnica (20 Requisitos)

| # | Requisito | Status | Validado localmente vs. Depende de infraestrutura real |
| :---: | :--- | :---: | :--- |
| 1 | **Build reproduzível (instalação limpa)** | **Validado localmente** | `npm run catalog:build` → `tsc --noEmit` → `vitest` (`33/33`) → `astro build` (`8` páginas em `< 1s`) → `playwright` (`4/4`). Validar `npm ci` no primeiro run do GitHub Actions. |
| 2 | **Configurações centralizadas de ambiente** | **Validado localmente** | Identidade centralizada em `mvp/src/config/brand.ts`; `.env.example` documenta `SITE_URL`, `PUBLIC_SITE_URL`, `PUBLIC_APP_ENV`, `PUBLIC_ENABLE_API`. |
| 3 | **Separação dev / preview / produção** | **Validado localmente** | `Layout.astro` injeta `<meta name="robots" content="noindex, nofollow">` quando `PUBLIC_APP_ENV=preview`; envio de API só ocorre com `PUBLIC_ENABLE_API=true`. Falta configurar as variáveis por ambiente no painel Cloudflare Pages. |
| 4 | **Variáveis de ambiente e segredos** | **Parcial (infra)** | Zero segredos hardcoded no código; `.env` não versionado. Configurar secrets no painel Cloudflare Pages (Preview vs. Production) no provisionamento. |
| 5 | **Configuração do Cloudflare D1** | **Parcial (infra)** | Schema pronto em `mvp/db/schema.sql` (`telemetry_events`, `inconsistency_reports`). Falta criar o banco D1, vincular binding `DB` e aplicar migration em infraestrutura real. |
| 6 | **Persistência real de telemetria e relatórios** | **Parcial (infra)** | Handlers `mvp/functions/api/event.ts` e `report.ts` + validação estrita `src/server/intake.ts` testados com store em memória (`tests/intake.test.ts`). Falta teste de integração contra D1 real em ambiente Preview. |
| 7 | **Rate limiting e proteção contra abuso** | **Parcial (infra)** | Validação de `Origin`, tamanho máximo (`<= 2 KB`), allowlist de eventos, bloqueio de PII e honeypot validados localmente. **Rate limiting por IP na borda** depende de regra WAF no Cloudflare (5 regras gratuitas). |
| 8 | **Política de retenção e exclusão automatizada** | **Pendente (infra)** | Retenção definida (`180` dias eventos, `90` dias reportes em `src/server/intake.ts` e `schema.sql`), mas **ainda não existe Cron Trigger** configurado no Cloudflare para executar o `DELETE` automático periódico. |
| 9 | **Headers de segurança** | **Validado localmente** | `mvp/public/_headers` configurado (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`). Confirmar entrega real com `curl -I` após deploy em Preview. |
| 10 | **Content-Security-Policy (CSP)** | **Validado localmente** | Definida em `mvp/public/_headers` (fontes Google + Cloudflare Web Analytics). Validar no console do navegador em Preview que nenhum script inline ou asset é bloqueado. |
| 11 | **HTTPS** | **Depende de infra** | Ativar SSL/TLS **Full (Strict)** + *Always Use HTTPS* no Cloudflare após apontar o domínio. |
| 12 | **DNS** | **Depende de infra** | Registrar `lucidra.com.br` no Registro.br e apontar nameservers para o Cloudflare (ou CNAME/ALIAS). |
| 13 | **Sitemap** | **Validado localmente** | `@astrojs/sitemap` gera `dist/sitemap-index.xml` e `dist/sitemap-0.xml` com todas as 8 URLs em `https://lucidra.com.br/`. Submeter ao Google Search Console pós-deploy. |
| 14 | **Robots.txt** | **Validado localmente** | `mvp/public/robots.txt` atualizado com `Allow: /`, `Disallow: /*?*` e `Sitemap: https://lucidra.com.br/sitemap-index.xml`. |
| 15 | **URLs canônicas** | **Validado localmente** | `<link rel="canonical">` dinâmico via `BRAND.defaultSiteUrl` + `SITE_URL`; parâmetros de querystring recebem `noindex, follow` no comparador. |
| 16 | **Open Graph** | **Validado localmente** | `og-default.svg` e `og-default.png` (`1200×630`) prontos e vinculados. Testar preview real no WhatsApp/LinkedIn/X após deploy em Preview. |
| 17 | **CI/CD** | **Validado localmente** | `.github/workflows/ci.yml` pronto para rodar `catalog:build`, `typecheck`, `test`, `build`, `audit` e `test:e2e`. Falta conectar o repositório remoto (GitHub) e habilitar branch protection. |
| 18 | **Estratégia de rollback** | **Documentado (infra)** | Rollback instantâneo em 1 clique no painel Cloudflare Pages + `git revert` na branch principal. |
| 19 | **Monitoramento de erros e uptime** | **Depende de infra** | Configurar UptimeRobot Free (checagem a cada 5 min em `/` e `/ar-condicionado/custo-real`) e inspeção de logs de Functions no Cloudflare após deploy. |
| 20 | **Limites e possíveis custos** | **Auditado** | Cloudflare Pages (estático ilimitado, 500 builds/mês), Workers/Functions Free (100k req/dia), D1 Free (5M leituras / 100k escritas/dia). **Único custo obrigatório inicial:** registro `lucidra.com.br` (~R\$ 40/ano no Registro.br). |

---

## 2. Revisão Jurídica e Comercial (Pré-Lançamento Público)

> **Princípio inegociável preservado:** nenhuma comissão de afiliado poderá influenciar o ordenamento, cálculo ou recomendação da Lucidra.

| Tema | Estado atual | Pendência objetiva antes do lançamento público |
| :--- | :--- | :--- |
| **Política de privacidade (`/privacidade`)** | Estrutura pronta, linguagem clara, alinhada a zero cookies e zero cadastro. | Substituir avisos de *"protótipo local"* pelos dados reais de operação em produção e detalhar Cloudflare Pages + D1 + Web Analytics. |
| **Identificação do controlador de dados (LGPD Art. 9º/41)** | **Pendente (depende do usuário)** | Definir se a operação inicial será **PF** (nome do responsável legal) ou **PJ** (Razão Social + CNPJ) e inserir na página `/privacidade`. |
| **Canal de contato oficial** | **Pendente (depende do usuário)** | Criar/redirecionar e-mail institucional (ex.: `contato@lucidra.com.br` e `privacidade@lucidra.com.br` via Cloudflare Email Routing gratuito). |
| **Transparência sobre monetização por afiliados** | Já exibida no rodapé e em `/metodologia`. | Manter divulgação explícita próxima aos links comerciais quando forem ativados (*"Podemos receber comissão sem custo extra para você; isso nunca altera o ranking"*). |
| **Metodologia de classificação e independência editorial** | Publicada em `/metodologia` e auditada no código determinístico. | Garantir que a faixa *"Ambiente local — Protótipo em avaliação"* no topo de `Layout.astro` seja exibida **apenas** quando `PUBLIC_APP_ENV !== 'production'`. |
| **Origem e atualização dos preços** | 42 modelos comerciais com procedência explícita (`7 exact_model`, `35 commercial_line`) e entrada manual do usuário para todos os 1.526 modelos. | Definir cadência quinzenal/mensal de revisão dos preços verificados antes de ativar links comerciais. |
| **Termos dos programas de afiliados (ex.: Amazon Associados)** | **Pendente (pós-lançamento / quando ativar monetização)** | Ler e cumprir cláusulas obrigatórias antes de publicar links: proibição de exibir preços estáticos desatualizados como se fossem preço vivo da Amazon sem aviso/API, texto obrigatório de disclosure de associado e regras de deep linking. |
