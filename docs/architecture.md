# Arquitetura de Software — MVP 01 (Marca Guarda-Chuva: Território *Critério / Lupa*)

**Data:** 28/11/2026 | **Versão:** 1.0 (Fase 02 — Prototipação & Arquitetura)

---

## 1. Visão Arquitetural

Arquitetura **Static-First (SSG) com Ilha Interativa Isolada** e **Domínio Puro Desacoplado**, projetada para custo operacional próximo de R$ 0, carregamento mobile < 1,5s, SEO nativo e zero acoplamento a varejistas ou provedores de nuvem.

```mermaid
flowchart TB
    subgraph Data ["Camada de Dados (Versionada em Git)"]
        D1["data/ac_12k.json\n(8 modelos vigentes PBE)"]
        D2["data/sources.json\n(Fontes oficiais e datas)"]
    end

    subgraph Domain ["Camada de Domínio (TypeScript Puro — Zero UI/Framework)"]
        M1["normative.ts\n(Regras Portaria 550/2026)"]
        M2["tcoEngine.ts\n(Cálculos Determinísticos + Sensibilidade)"]
        M3["recommender.ts\n(Até 3 destaques + Manter Atual)"]
        M4["shareState.ts\n(Serialização URL versionada + Resumo WhatsApp)"]
    end

    subgraph UI ["Camada de Apresentação (Astro SSG + React Island)"]
        P1["/ (Home Editorial — 0 KB JS)"]
        P2["/ar-condicionado/custo-real\n(Astro + React Island)"]
        P3["/metodologia (0 KB JS)"]
        P4["/privacidade (0 KB JS)"]
    end

    subgraph Growth ["Camada de Growth & Observabilidade"]
        G1["telemetry.ts (7 eventos anônimos LGPD — stub local no protótipo)"]
        G2["SEO Técnico (Canonical, OG estática, Sitemap, noindex em query strings)"]
    end

    Data --> Domain
    Domain --> UI
    UI --> Growth
```

## 2. Comparativo de Stacks Avaliadas

| Critério | **Astro 5 (SSG) + React Island** *(Escolhida)* | Next.js (`output: 'export'`) | Vite + React SPA/SSG |
| :--- | :---: | :---: | :---: |
| **JS enviado em páginas editoriais (`/`, `/metodologia`)** | **0 KB** (HTML puro) | ~80–120 KB runtime React | Requer plugin SSG extra |
| **SEO nativo & Core Web Vitals mobile** | **Excelente** | Muito bom | Bom (exige setup manual) |
| **Portabilidade (`dist/` estático → Cloudflare / GitHub / AWS S3)** | **100% nativo** | Bom (alguns recursos Next perdem suporte em export) | 100% nativo |
| **Curva de manutenção p/ dev solo (6–8h/sem)** | **Baixa** | Média | Baixa-Média |
| **Expansão modular para novos verticais (`data/` + `domain/`)** | **Excelente** | Excelente | Excelente |

## 3. Estrutura do Repositório (`mvp/`)

```text
mvp/
├── src/
│   ├── data/                  # Catálogo JSON auditado (sem preços scraped)
│   │   └── ac_12k.json
│   ├── domain/                # Lógica 100% pura, determinística e testável
│   │   ├── types.ts           # Contratos agnósticos + extensões do vertical AC
│   │   ├── normative.ts       # Portaria Inmetro nº 550/2026 (com isolamento de incertezas)
│   │   ├── tcoEngine.ts       # Cálculos TCO 5a, sensibilidade 0.85/1.00/1.25, payback
│   │   ├── recommender.ts     # Seleção de até 3 destaques + "Manter Atual"
│   │   ├── shareState.ts      # Serialização segura de URL + gerador de resumo WhatsApp
│   │   └── telemetry.ts       # Contrato dos 7 eventos mínimos (modo local/console no protótipo)
│   ├── components/            # Design System enxuto + Ilha React do comparador
│   │   ├── Layout.astro       # Layout editorial claro + SEO/Canonical/OG/noindex
│   │   └── AcComparator.tsx   # Ilha interativa mobile-first
│   ├── pages/                 # As 4 rotas aprovadas
│   │   ├── index.astro
│   │   ├── ar-condicionado/custo-real.astro
│   │   ├── metodologia.astro
│   │   └── privacidade.astro
│   └── styles/global.css      # Design tokens (Tailwind v4)
├── tests/                     # Suite Vitest (unitários + integração + segurança URL)
└── astro.config.mjs
```

## 4. Segurança, Privacidade e Git/CI Enxuto

- **Segurança no cliente:** Validação estrita e *clamping* de todos os parâmetros de URL (`shareState.ts`), zero `dangerouslySetInnerHTML`, links externos sempre com `rel="noopener noreferrer sponsored"` (quando afiliado) e lista branca de hosts permitidos.
- **Privacidade (LGPD):** Zero cookies de rastreamento, zero fingerprinting, zero PII em URLs ou eventos de telemetria.
- **Git & CI/CD (local agora; GitHub Actions na produção):** Branch `main` estável + branches `feat/*`, `fix/*`, `docs/*` + commits semânticos (`feat:`, `fix:`, `test:`, `docs:`) + pipeline enxuto: `tsc --noEmit` → `vitest run` → `astro build` → `npm audit --audit-level=high`.
