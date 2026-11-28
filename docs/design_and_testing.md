# Design System, Estratégia de Testes e Plano de Implementação — MVP 01

**Data:** 28/11/2026

---

## 1. Design System Enxuto (Território *Critério / Lupa* — Editorial Claro)

- **Identidade provisória no protótipo:** **`Critério`** *(placeholder conceitual — não definitivo)*.
- **Tipografia:** `Plus Jakarta Sans` / `Inter` (leitura editorial limpa) + `JetBrains Mono` com `font-variant-numeric: tabular-nums` exclusivamente para códigos PBE, registros Inmetro, kWh e valores monetários.
- **Cores semânticas (contraste WCAG AA ≥ 4.5:1):**
  - Superfície principal: `#F8FAFC` (off-white editorial) | Cartões/blocos: `#FFFFFF` com borda sutil `#E2E8F0`.
  - Texto primário: `#0F172A` | Texto secundário: `#475569`.
  - Acento institucional (confiança técnica): `#1E3A5F` (Azul Petróleo Sóbrio) / hover `#152942`.
  - Semântico positivo (economia / melhor TCO): `#0F766E` (verde petróleo sóbrio) sobre `#F0FDFA`.
  - Semântico alerta (incerteza / garantia credenciada / transição Inmetro): `#B45309` (âmbar editorial) sobre `#FFFBEB`.
- **Regras anti-poluição:** Máximo 1 coluna focada no mobile (`max-w-4xl` no desktop), zero gradientes decorativos, zero badges piscantes, gráficos de barras horizontais empilhadas com legenda direta (sem bibliotecas pesadas).

---

## 2. Estratégia de Testes & Definition of Done (DoD)

| Camada | Ferramenta | Escopo Coberto |
| :--- | :--- | :--- |
| **Unitários** | `Vitest` | `tcoEngine.ts` (3 estudos de caso reproduzíveis, arredondamento, uso=0h, payback infinito/negativo, parcelamento separado de energia), `normative.ts` (A, B, transição, isolamento `<6.00`), `recommender.ts` (≤3 destaques, modo "Manter atual"). |
| **Integração** | `Vitest` | Carga real de `src/data/ac_12k.json` no motor + `shareState.ts` (round-trip de serialização/desserialização + versionamento `v=1` + geração de resumo WhatsApp). |
| **Segurança** | `Vitest` + Build | Fuzzing de query strings maliciosas (XSS, `NaN`, negativos, valores absurdos `h=99999`), validação de hosts externos e ausência de PII na URL. |
| **Interface & A11y** | Inspeção local no navegador | Jornada completa das 4 rotas em mobile (`390px`) e desktop (`1280px`), navegação por teclado (`Tab`), labels ARIA, estados de erro/vazio e cópia de link/resumo. |

**Definition of Done (DoD) do MVP:**
1. `npx tsc --noEmit` passa com 0 erros.
2. `npm test` (Vitest) passa 100% dos testes unitários, integração e segurança.
3. `npm run build` (Astro SSG) gera `dist/` limpo com sitemap e metadados corretos.
4. Verificação visual e funcional em mobile e desktop sem links comerciais fictícios apresentados como reais.

---

## 3. Plano de Implementação do MVP (Marcos Verificáveis Pós-Aprovação)

| Marco | Entregável Verificável | Critério de Aceitação |
| :--- | :--- | :--- |
| **M1 — Base & Domínio (Já prototipado nesta fase)** | Estrutura Astro SSG + `src/domain/` + `ac_12k.json` + suite Vitest + protótipo navegável das 4 rotas. | Todos os testes verdes + protótipo local navegável aprovado visualmente pelo fundador. |
| **M2 — Revisão Normativa & Links Reais** | Conferência final do PDF Anexo I da Portaria 550/2026 + substituição dos placeholders simulados por links oficiais reais da Amazon Associados (após aprovação da conta) + teste físico Web-to-App em iOS/Android. | Zero links simulados; abertura correta verificada em smartphone real. |
| **M3 — Telemetria & SEO Técnico de Produção** | Plugue do provider privacy-first (Umami/Cloudflare) nos 7 eventos + OG image estática final + `robots.txt` + revisão de contraste/Lighthouse ≥ 95. | Eventos chegando limpos sem cookies invasivos; Lighthouse mobile ≥ 95. |
| **M4 — Publicação Gratuita & Validação Real** | Deploy estático (R$ 0 — Cloudflare Pages ou S3+CloudFront após aprovação) + execução do plano de 10 → 100 usuários (Frente A + PLG). | Primeiros usuários reais concluindo simulações e gerando eventos `share_initiated` e `commercial_click`. |

---

## 4. Registro de Riscos e Decisões Pendentes

1. **Incerteza normativa `< 6,00` (Portaria 550/2026):** Isolada no código; pendente conferência do PDF oficial do Anexo I antes de exibir letra C/D/E/F recalculada.
2. **Naming & Domínio:** Marca provisória `Critério` usada apenas no protótipo; nome definitivo e domínio `.com.br` aguardam decisão humana.
3. **Links comerciais no protótipo:** Todos os botões de loja no protótipo local estão **explicitamente marcados como `[SIMULAÇÃO DE PROTÓTIPO]`** e não apontam para links de afiliados ativos.
4. **Retorno da Frente A:** Resultados reais das 4 interações no `r/ArCondicionado` calibrarão microcopy e eventuais ajustes antes do M2.
