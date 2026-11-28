# Architecture Decision Records (ADRs) — MVP 01

Consolidado enxuto das decisões arquiteturais relevantes (28/11/2026).

---

## ADR-001 — Stack: Astro 5 (SSG) + React Island + TypeScript + Tailwind CSS
- **Contexto:** Precisamos de um MVP rápido em mobile 4G, excelente SEO nas 4 rotas, interatividade rica no comparador e custo R$ 0 de hospedagem estática.
- **Alternativas:** Next.js (`output: 'export'`), Vite SPA + plugin SSG, HTML/JS vanilla.
- **Decisão:** **Astro 5 (SSG)** com **ilha React** apenas em `/ar-condicionado/custo-real`, TypeScript estrito e Tailwind CSS v4.
- **Justificativa:** Envia 0 KB de JS nas páginas editoriais, hidrata apenas a calculadora, gera `dist/` 100% portável (Cloudflare Pages, GitHub Pages, AWS S3+CloudFront) e suporta Vitest nativamente.
- **Consequências:** Duas extensões (`.astro` para páginas e `.tsx` para a ilha).
- **Revisão futura:** Reavaliar SSR/edge functions somente quando houver necessidade comprovada de OG dinâmico ou alertas/backend.

## ADR-002 — Separação Estrita entre Domínio Puro (`src/domain/`) e UI
- **Contexto:** Os cálculos de TCO, payback e regras normativas precisam ser auditáveis, determinísticos e reutilizáveis em novos verticais (Casa Inteligente, Geladeiras, Nobreaks).
- **Alternativas:** Colocar cálculos dentro dos componentes React ou em backend Python.
- **Decisão:** Módulo `src/domain/` 100% TypeScript puro, sem dependências de React/DOM/rede.
- **Justificativa:** Permite testar 100% da matemática e das bordas com Vitest em milissegundos e evita divergência entre UI, URL compartilhada e resumo de WhatsApp.
- **Revisão futura:** Se surgir backend em escala, o mesmo contrato TypeScript pode rodar em Workers/Lambda.

## ADR-003 — Catálogo Estático Auditado Versionado em Git (`src/data/`)
- **Contexto:** Amazon Creators API exige ≥ 10 vendas/30d e proíbe armazenar preços permanentes da API; Mercado Livre não tem API pública.
- **Alternativas:** Banco de dados (DynamoDB/Supabase) ou scraping automatizado no Dia 1.
- **Decisão:** JSON estático versionado em Git derivado do CSV oficial do PBE Inmetro (`Status do Registro = Ativo` e `Status do Modelo = Incluido`), com metadados explícitos de origem e data de verificação.
- **Consequências:** Zero custo de banco, auditoria via `git diff`; exige atualização manual quinzenal dos preços de referência nos 8 modelos.
- **Revisão futura:** Migrar camada de preços para APIs oficiais após atingir volume mínimo contratual.

## ADR-004 — Compartilhamento via URL Versionada (`v=1`) Sem Conta de Usuário
- **Contexto:** Requisito R02 exige compartilhamento imediato para família/fóruns sem fricção de cadastro e sem PII.
- **Alternativas:** Salvar simulações em banco com short-ID (`/s/abc123`).
- **Decisão:** Query string versionada e validada (`?v=1&modo=novo&h=8&d=25&m=9&t=1.00&inst=700&ref=share`), com `<meta name="robots" content="noindex, follow">` quando houver parâmetros de simulação.
- **Justificativa:** Zero backend, custo R$ 0, reprodução determinística e proteção contra *Scaled Content Abuse*.
- **Revisão futura:** Introduzir short-URLs em banco apenas se o compartilhamento via URL se provar o principal canal viral e o tamanho da URL incomodar usuários.

## ADR-005 — Telemetria Mínima Orientada a Privacidade (LGPD)
- **Contexto:** Precisamos medir os 7 eventos de funil sem cookies invasivos, sem fingerprinting e sem coletar PII.
- **Alternativas:** Google Analytics 4 (pesado, exige banner complexo de cookies), telemetria própria em banco.
- **Decisão:** Camada de abstração `src/domain/telemetry.ts` que no protótipo local registra eventos em memória/console (inspecionáveis no painel de debug opcional) e na produção pluga em ferramenta privacy-first sem cookies (ex.: Umami/Plausible/Cloudflare Web Analytics).
- **Revisão futura:** Reavaliar ao iniciar tráfego pago ou necessidade de funis multi-sessão.

## ADR-006 — Isolamento Normativo de Incertezas (R01)
- **Contexto:** A Portaria Inmetro nº 550/2026 revogou a 269/2021; os pisos de `Classe A (≥ 7,00)` e `Classe B (≥ 6,00)` são unânimes, mas os cortes exatos abaixo de `6,00` (C/D/E/F) apresentam divergência em fontes secundárias.
- **Decisão:** Computar classe vigente apenas para `A` e `B`, isolando `IDRS < 6,00` com exibição da classe oficial registrada no PBE + nota transparente.
- **Revisão futura:** Atualizar a constante de faixas em `normative.ts` assim que o PDF do Anexo I da Portaria nº 550/2026 for conferido integralmente.
