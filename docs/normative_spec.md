# Especificação Normativa Verificada — Inmetro (R01)

**Data da auditoria normativa:** 28/11/2026  
**Responsável:** Auditoria Técnica Pré-Implementação (Seção 4)

---

## 1. Marco Regulatório Vigente (`[FATO VERIFICADO]` — 28/11/2026)

- **Ato vigente:** **Portaria Inmetro nº 550, de 10 de setembro de 2026** (publicada no DOU em 11/09/2026).
- **Revogação expressa:** Revogou a **Portaria Inmetro nº 269, de 22 de junho de 2021** e suas portarias modificatórias (incluindo nº 179/2022 e nº 230/2022).
- **Escopo:** Condicionadores de ar monobloco, janela/parede e *split system* com capacidade até 17,58 kW (60.000 BTU/h).
- **Normas de ensaio:** ISO 5151 e ISO 16358-1 (IDRS em Wh/Wh; ciclo anual padronizado de **2.080 horas/ano**).
- **Fontes consultadas:** `pbe.inmetro.gov.br` (CSV oficial baixado em 28/11/2026 com 7.770 registros), `gov.br/inmetro`, `legisweb.com.br`, `atlaspublico.com.br`, `omniaonline.com.br`.

## 2. Cronograma de Transição Verificado

| Elo da Cadeia | Prazo Verificado | Regra |
| :--- | :---: | :--- |
| **Fabricação / Importação** | **31/12/2025** | Obrigatoriedade de fabricar/importar sob a nova régua de eficiência. |
| **Comercialização por Fabricantes / Importadores** | **31/12/2026** | Saída de fábrica/importador restrita ao novo padrão. |
| **Comércio / Varejo (físico e virtual)** | **31/12/2027** | Prazo limite para escoamento legal de estoques regularizados anteriormente. |

> **Regra editorial inegociável:** É estritamente legal comercializar estoques da régua anterior durante o período de transição. **Nunca** utilizar a expressão "Falsa Classe A" nem insinuar fraude ou irregularidade.

## 3. Regra Determinística Implementada em `src/domain/normative.ts` (Com Isolamento de Incertezas)

Aplicando rigorosamente o princípio de **não apresentar classificações não verificadas ao consumidor**:

| Condição de IDRS (Split Hi-Wall) | Status de Verificação | Classificação Equivalente Exibida na UI |
| :--- | :---: | :--- |
| **`IDRS >= 7.00`** | ✅ Confirmado em 100% das fontes | **`Classe A` (régua vigente — Portaria nº 550/2026)** |
| **`6.00 <= IDRS < 7.00`** | ✅ Confirmado em 100% das fontes | **`Classe B` (régua vigente — Portaria nº 550/2026)** |
| **`IDRS < 6.00`** | ⚠️ Divergência entre fontes secundárias para limites exatos de C/D/E/F (`C ≥ 5,30` vs. `C ≥ 5,00`) | **Isolado:** exibe a **Classificação Oficial Registrada no PBE** + nota neutra *"IDRS abaixo do piso da Classe B vigente (6,00 Wh/Wh); faixa exata C–F pendente de conferência direta no Anexo I oficial da Portaria nº 550/2026."* |

## 4. Casos de Teste Normativos (Validados no Vitest)
- `Daikin FTKP12S5VL` (`IDRS 8.30`, PBE `A`) → `A` (confirmado; sem divergência de transição).
- `Midea 42AGVCI12M5` (`IDRS 6.00`, PBE `A`, reg. 2023) → `B` na régua vigente (sinaliza transição neutra: registrado como `A` na régua anterior, equivale a `B` na régua vigente).
- `Samsung AR12DYFAAWKNAZ` (`IDRS 6.00`, PBE `B`, reg. 2024) → `B` (alinhado à régua vigente).
- `TCL TAC-12CTG2-INV` (`IDRS 5.50`, PBE `A`, reg. 2024) → Isolado (`below_B_unverified_exact_band`), sinalizando claramente que `IDRS 5,50` está abaixo de `6,00` (piso da Classe B vigente) sem chutar letra C ou D.
- `Philco PAC12FI` (`IDRS 3.14`, PBE `F`, reg. 2024) → Isolado (`below_B_unverified_exact_band`), exibindo a Classe `F` oficial do PBE.
