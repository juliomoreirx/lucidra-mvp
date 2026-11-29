# Avaliação de Viabilidade da Marca — Valora

**Data:** 28/11/2026  
**Parecer objetivo:** **REVISE** *(Alto risco de colisão jurídica no INPI, domínio principal e variações centrais 100% ocupados no Registro.br e forte competição orgânica no Google Brasil).*  
**Autorização respeitada:** nenhum domínio registrado, nenhuma conta criada e nenhuma alteração de marca aplicada ao código.

---

## 1. Verificação Factual de Domínios (Consulta Oficial RDAP Registro.br e Verisign)

Consulta executada diretamente em `https://rdap.registro.br/domain/<dominio>` e `https://rdap.verisign.com/com/v1/domain/` em 28/11/2026:

| Domínio | Status Oficial (RDAP) | Observação / Titularidade |
|---|---|---|
| `valora.com.br` | **OCUPADO** (`active`) | Pessoa física registrada no Registro.br |
| `valora.com` | **OCUPADO** (`client transfer prohibited`) | Usado pela carteira cripto global **Valora** (`@ValoraApp`) |
| `valora.app.br` | **OCUPADO** (`active`) | Pessoa física registrada no Registro.br |
| `valora.net.br` | **OCUPADO** | Registrado no Registro.br |
| `valora.tec.br` / `valora.ia.br` | **OCUPADO** | Ambos registrados no Registro.br |
| `valoraoficial.com.br` | **OCUPADO** (`active`) | **VALORA SOLUÇÕES DIGITAIS LTDA** (software / soluções digitais / e-commerce!) |
| `valorareal.com.br` / `usevalora.com.br` | **OCUPADO** | Ambos registrados no Registro.br |
| `valoraapp.com.br` / `valorabr.com.br` | **OCUPADO** | Ambos registrados no Registro.br |
| `valoradados.com.br` / `valoracompras.com.br` / `valoramais.com.br` | **OCUPADO** | Todos registrados no Registro.br |
| `valoraclaro.com.br` | **DISPONÍVEL** (`RDAP 404`) | Alternativa composta livre no Registro.br (não garante INPI) |
| `valoraescolha.com.br` / `valoracerta.com.br` | **DISPONÍVEL** (`RDAP 404`) | Alternativas compostas livres no Registro.br (não garante INPI) |
| `valora.eco.br` | **DISPONÍVEL** (`RDAP 404`) | Extensão de nicho ecológico/sustentabilidade (restringe visão guarda-chuva) |

---

## 2. Conflitos de Marca, INPI, Redes Sociais e SEO

1. **Conflito direto no setor de tecnologia e comércio digital (Classes 9, 35 e 42 do INPI):**
   - **VALORA SOLUÇÕES DIGITAIS LTDA** (`valoraoficial.com.br`, `valorasolucoes.com.br`) opera no Brasil com software, automação comercial, vitrines digitais e e-commerce.
   - **Valora Prevenção** (`valoraprevencao.com.br`) atua em eficiência operacional no varejo brasileiro.
   - **Aplicativos "Valora"** já publicados na Google Play Store para precificação e cálculos financeiros (`valorapp.com.br`).
2. **Domínio da 1ª página do Google Brasil (risco alto de descoberta orgânica):**
   - **Valora Investimentos** (`valorainvest.com.br`), gestora bilionária de fundos (FIIs/FIDCs), ocupa massivamente a busca orgânica brasileira por "Valora".
   - **Valora App** (`valora.com`, `@ValoraApp` no YouTube/redes) domina resultados globais de aplicativo e tecnologia.
3. **Redes sociais:** `@valora`, `@ValoraApp` e variações diretas já são ocupados por empresas estabelecidas, dificultando memorização e busca orgânica sem mídia paga.
4. **Nota INPI:** o portal oficial `busca.inpi.gov.br/pePI` exige consulta manual autenticada por classe; porém, diante da existência comprovada de **VALORA SOLUÇÕES DIGITAIS LTDA** e múltiplos apps homônimos, o risco de indeferimento ou notificação extrajudicial nas Classes 35 e 42 é **alto**.

---

## 3. Propostas Visuais Conceituais (Caso deseje avaliar estética para Valora ou variação)

Preservando integralmente a paleta editorial aprovada (`#F8F9F6` canvas, `#142B39` autoridade, `#167568` verde-petróleo funcional, `#DCE4E0` hairline), a tipografia (`Plus Jakarta Sans` + `JetBrains Mono`) e a arquitetura atual:

### Proposta A — Minimalista Editorial (`valora.`) *(Recomendada esteticamente)*
- **Logotipo:** `valora.` em `Plus Jakarta Sans` Bold (`700`), tracking `-0.035em`, letras minúsculas em `#142B39` com ponto final funcional em verde-petróleo `#167568` (simbolizando precisão e veredito objetivo).
- **Favicon (32×32):** quadrado arredondado `#142B39` com `v.` em branco e ponto `#5EEAD4`.
- **Header Desktop/Mobile:** wordmark limpo `valora.` à esquerda (sem subtítulo no mobile para economizar largura em `360px`).
- **Open Graph (`1200×630`):** topo `valora.`, headline *"Descubra o valor real."*, subtítulo *"Compare impacto mensal e custo total com dados oficiais — sem ranking pago."*

### Proposta B — Geométrica com Símbolo (`[Lupa/V] valora`)
- **Logotipo:** mantém o quadrado arredondado `#142B39` atual substituindo a lupa por um monograma geométrico `V` com traço de confirmação/precisão em `#5EEAD4`, seguido de `valora` em SemiBold (`600`).
- **Vantagem:** transição quase imperceptível sobre o layout já aprovado.

### Proposta C — Institucional Contemporânea (`VALORA`)
- **Logotipo:** `VALORA` em caixa alta com tracking aberto (`+0.12em`), peso `700` e linha de base fina em `#167568`. Mais formal (lembra consultoria/fintech — menos amigável para o consumidor final).

---

## 4. Inventário Completo e Plano de Migração de Marca (`Critério` → Marca Definitiva)

O mapeamento exato em `mvp/` identificou **20 arquivos** com referências à marca provisória (45 ocorrências no total). **O motor matemático (`tcoEngine.ts`, `normative.ts`, `recommender.ts`, `search.ts`, `shareState.ts`), o pipeline de dados e os 1.526 IDs de modelos têm ZERO dependência da marca!**

| Camada | Arquivos afetados | Ação necessária na migração |
|---|---|---|
| **Configuração & SEO** | `mvp/.env.example`, `mvp/astro.config.mjs`, `mvp/package.json`, `.github/workflows/ci.yml` | Atualizar `SITE_URL`, `PUBLIC_SITE_URL` e nome do pacote/workflow. |
| **Layout & Identidade** | `mvp/src/components/Layout.astro`, `mvp/public/og-default.svg` → `og-default.png` | Trocar wordmark, ícone, `og:site_name`, `og:image:alt` e regenerar `og-default.png` via `npm run og:build`. |
| **Páginas & Guias** | `src/pages/index.astro`, `ar-condicionado/custo-real.astro`, `metodologia.astro`, `privacidade.astro`, `guias/*.astro` (4 arquivos) | Atualizar `<title>`, `description`, JSON-LD `SoftwareApplication` e menções editoriais no texto. |
| **CSS & Identificadores internos** | `mvp/src/styles/global.css` (`.criterio-range`), `mvp/src/components/AcComparator.tsx` (`criterio-range`), `mvp/src/domain/telemetry.ts` (`__criterioTelemetry`) | Opcional/limpo: renomear classe CSS para `.brand-range` e variável de debug para `__brandTelemetry` (evitando acoplar código interno ao nome da marca!). |
| **Testes** | `mvp/tests/domain.test.ts`, `mvp/tests/intake.test.ts`, `mvp/e2e/comparator.spec.ts` | Atualizar URLs de exemplo (`exemplo.br`) e títulos de `describe`. |
| **Zero alteração necessária** | `tcoEngine.ts`, `normative.ts`, `recommender.ts`, `search.ts`, `shareState.ts`, `catalogPipeline.ts`, `intake.ts`, `commercial_overrides.json` | **Nenhuma mudança** — arquitetura permanece 100% intacta e retrocompatível. |

---

## 5. Recomendação Objetiva: **REVISE**

- **Não recomendamos** adotar **Valora** isolado para lançamento: os domínios `.com.br`, `.com`, `.app.br`, `.tec.br`, `.ia.br`, `usevalora`, `valorareal` e `valoraoficial` estão **todos ocupados**, há conflito direto com **VALORA SOLUÇÕES DIGITAIS LTDA** em tecnologia/e-commerce e forte dominação de busca por **Valora Investimentos** e **Valora App**.
- **Duas saídas práticas antes de registrar qualquer domínio:**
  1. **Se fizer questão do radical Valora:** testar a aceitação de uma variação composta com `.com.br` livre (`valoraclaro.com.br` ou `valoraescolha.com.br`) **e** consultar formalmente o INPI (Classes 35 e 42) para checar risco de colisão com `VALORA SOLUÇÕES DIGITAIS LTDA`.
  2. **Rota mais segura e limpa para SEO/INPI (Recomendada):** escolher um nome curto original cujo **`.com.br` esteja comprovadamente livre no RDAP do Registro.br** (posso testar em 10 segundos um lote de 15–20 nomes curtos/neologismos diretamente na API oficial do Registro.br para trazer apenas opções com `.com.br` confirmado livre!).
