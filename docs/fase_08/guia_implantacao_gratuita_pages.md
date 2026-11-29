# Fase 08 — Guia de Implantação Provisória Gratuita (R$ 0,00)

**Orçamento obrigatório até 02/12/2026:** **R$ 0,00**  
**Arquitetura:** GitHub Privado (Free) + Cloudflare Pages (Free) + `lucidra.pages.dev` (HTTPS gratuito automático)  
**Telemetria externa:** **Desativada** (`PUBLIC_ENABLE_API=false`, sem Cloudflare Web Analytics) até adequação final de `/privacidade`.

---

## 1. Por que esta arquitetura custa exatamente R$ 0,00 (sem cartão de crédito)

| Componente | Plano | Custo | Cartão exigido? |
| :--- | :--- | :---: | :---: |
| Repositório privado + GitHub Actions | GitHub Free | **R$ 0,00** | Não |
| Hospedagem estática + SSL/HTTPS + `*.pages.dev` | Cloudflare Pages Free | **R$ 0,00** | Não |
| Proteção do ambiente de validação (`_middleware.ts` Basic Auth) | Cloudflare Pages Functions Free (100k req/dia) | **R$ 0,00** | **Não** *(alternativa gratuita ao Cloudflare Zero Trust, que pode solicitar cartão)* |
| Bloqueio de indexação (`robots.txt` + `<meta robots>` + `X-Robots-Tag`) | Nativo no build e middleware | **R$ 0,00** | Não |

> [!CAUTION]
> **Regra de parada:** Se em qualquer tela do GitHub ou Cloudflare for solicitado cartão de crédito ou upgrade de plano, **interrompa imediatamente** — nenhum dos passos abaixo exige pagamento ou cartão.

---

## 2. Passo a passo guiado (executar somente com sua confirmação em cada etapa)

### Etapa 1 — Repositório privado no GitHub (você autentica e cria)
1. Acesse `https://github.com/new` logado na sua conta GitHub (Free).
2. Crie um repositório **Privado** (sugestão: `lucidra-mvp` ou `lucidra`), **sem** inicializar README/.gitignore (nosso repositório Git local já possui histórico e checkpoints).
3. Me informe a URL do repositório criado (ex.: `https://github.com/<seu-usuario>/lucidra-mvp.git`) e autorize o `git remote add origin` + `git push`.

### Etapa 2 — Conectar ao Cloudflare Pages Free
1. Acesse `https://dash.cloudflare.com/` (conta Free, sem adicionar cartão).
2. No menu lateral: **Workers & Pages** → **Create** → aba **Pages** → **Connect to Git**.
3. Selecione o repositório privado criado na Etapa 1.
4. Configure o projeto:
   - **Project name:** `lucidra` *(gera `https://lucidra.pages.dev`; se já estiver ocupado globalmente, use `lucidra-br` ou `lucidra-app`)*
   - **Production branch:** `master` (ou `main`, conforme seu repo)
   - **Framework preset:** `Astro` (ou `None`)
   - **Root directory:** `mvp`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`

### Etapa 3 — Variáveis de ambiente no painel Cloudflare Pages (Ambiente Provisório)
Em **Settings → Environment variables** (tanto em *Production* quanto em *Preview* enquanto o domínio definitivo não é ativado):

| Variável | Valor no ambiente provisório | Tipo |
| :--- | :--- | :--- |
| `SITE_URL` | `https://lucidra.pages.dev` *(ou o subdomínio atribuído)* | Plaintext |
| `PUBLIC_SITE_URL` | `https://lucidra.pages.dev` | Plaintext |
| `PUBLIC_APP_ENV` | `preview` | Plaintext |
| `PUBLIC_ALLOW_INDEXING` | `false` | Plaintext |
| `PUBLIC_ENABLE_API` | `false` | Plaintext |
| `ALLOW_INDEXING` | `false` | Plaintext |
| `ASTRO_TELEMETRY_DISABLED` | `1` | Plaintext |
| `PREVIEW_AUTH_USER` | `lucidra` | Plaintext |
| `PREVIEW_AUTH_PASS` | *(senha escolhida por você para os 3–5 testadores)* | **Encrypt (Secret)** |

### Etapa 4 — Verificação pós-deploy (antes de enviar aos 3–5 participantes)
- Abrir `https://lucidra.pages.dev` em aba anônima → confirmar que pede usuário/senha (`401` sem credenciais).
- Fazer login com a senha de validação → confirmar HTTPS verde, logotipo `lucidra.`, banner discreto *"Ambiente de validação"*, zero erros no console.
- Conferir `/robots.txt` → deve retornar `User-agent: *\nDisallow: /`.
- Conferir cabeçalho HTTP `X-Robots-Tag: noindex, nofollow, noarchive`.
- Testar o compartilhamento de simulação → o link gerado deve usar `https://lucidra.pages.dev/ar-condicionado/custo-real?...`.

---

## 3. Migração futura para `lucidra.com.br` (a partir de 02/12/2026 — zero alteração estrutural)

Quando você registrar `lucidra.com.br` no Registro.br e concluir a validação humana + adequação de `/privacidade`:
1. **DNS & HTTPS:** adicionar `lucidra.com.br` como *Custom Domain* no Cloudflare Pages (SSL Full Strict automático).
2. **Atualizar somente as variáveis de ambiente (Production) no painel Cloudflare Pages:**
   - `SITE_URL=https://lucidra.com.br`
   - `PUBLIC_SITE_URL=https://lucidra.com.br`
   - `PUBLIC_APP_ENV=production`
   - `PUBLIC_ALLOW_INDEXING=true`
   - `ALLOW_INDEXING=true`
   - `CANONICAL_REDIRECT_HOST=lucidra.com.br` *(ativa automaticamente o redirecionamento `301` de `lucidra.pages.dev/caminho?params` → `https://lucidra.com.br/caminho?params` preservando todos os links compartilhados!)*
   - **Remover** `PREVIEW_AUTH_PASS` e `PREVIEW_AUTH_USER` (libera acesso público).
3. Disparar um novo build (sem tocar no código-fonte): `robots.txt`, `sitemap-0.xml`, `<link rel="canonical">`, Open Graph e ocultação do banner de validação passam automaticamente para o modo produção oficial!
