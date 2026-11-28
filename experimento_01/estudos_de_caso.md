# Estudos de Caso Reproduzíveis — Revisados com CSV Oficial PBE Inmetro (Fase 01B)

**Data:** 28/11/2026  
**Base oficial:** `experimento_01/pbe_inmetro_condicionadores_ar.csv` e `experimento_01/catalogo_inicial.json`  
**Metodologia:** `experimento_01/metodologia_energetica.md` (hipóteses de sensibilidade $F \in \{0{,}85,\; 1{,}00,\; 1{,}25\}$; custos padronizados idênticos aos cartões e rascunhos de validação).

> [!IMPORTANT]
> **Padronização estrita:** Todos os estudos de caso abaixo incluem explicitamente **preço de referência + instalação (considerando diferença de credenciada quando exigida para garantia estendida) + energia estimada + manutenção preventiva padrão (R$ 150/ano)**. Não fazemos afirmações sem comprovação sobre durabilidade superior de nenhuma marca.

---

## Estudo de Caso 1 — Compra Nova: Retorno do Investimento Adicional (12.000 BTU, 220V, Só Frio)

### Premissas Padronizadas
- **Uso:** `8 h/dia × 25 dias/mês × 9 meses/ano` = **`1.800 horas/ano`** ($1.800 / 2.080 = 0{,}8654$).
- **Tarifa marginal variável (excluindo COSIP/fixas):** **R$ 1,00 / kWh**.
- **Manutenção preventiva (limpeza/higienização):** **R$ 150/ano** (igual para todos).
- **Instalação estimada por exigência de garantia:**
  - Padrão técnico qualificado: **R$ 700** (Philco, TCL, LG — 1 ano produto padrão).
  - Credenciada para garantia estendida do produto: **R$ 750** (Elgin 3 anos) e **R$ 800** (Daikin 2 anos + 10 compressor credenciada). *(Valores ilustrativos para refletir o ágio típico de rede autorizada).*

### Comparativo Reproduzível (Horizonte de 5 Anos)

| Modelo (Código Exato PBE) | Registro PBE | Consumo Laboratorial (kWh/ano) | Desembolso Inicial (Aparelho + Inst.) | Energia/ano — Base ($F=1{,}00$) | Faixa Energia/ano ($F=0{,}85$ a $1{,}25$) | **TCO 5 Anos (Base, c/ Manut.)** | Retorno do Investimento Adicional |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Philco `PAC12FI`** *(On/Off, Classe F)* | `009156/2024` | 869,0 | R$ 2.450 *(1.750+700)* | **R$ 752** | R$ 639 – R$ 940 | **R$ 6.960** | *Baseline* |
| **TCL `TAC-12CTG2-INV`** *(Inverter, IDRS 5,50)* | `003924/2024` | 508,0 | R$ 2.700 *(2.000+700)* | **R$ 440** | R$ 374 – R$ 550 | **R$ 5.648** | **~8 a 11 meses** vs. Philco *(Base: ~9,6 meses; $\Delta$ = +R$ 250)* |
| **Elgin `HJFI12C2WB`** *(Inverter, IDRS 7,62)* | `006724/2014` | 382,0 | R$ 2.850 *(2.100+750)* | **R$ 331** | R$ 281 – R$ 413 | **R$ 5.253** | **~1,1 a 1,6 anos** vs. TCL *(Base: ~1,4 anos; $\Delta$ = +R$ 150)* |
| **LG `S3NQ120AKH0`** *(Dual Inv., IDRS 7,60)* | `004733/2023` | 382,5 | R$ 3.350 *(2.650+700)* | **R$ 331** | R$ 281 – R$ 414 | **R$ 5.755** | **Não se paga em energia** vs. Elgin *(consumo laboratorial equivalente, +R$ 500 inicial)* |
| **Daikin `FTKP12S5VL`** *(Inverter, IDRS 8,30)* | `001167/2021` | 350,0 | R$ 4.100 *(3.300+800)* | **R$ 303** | R$ 257 – R$ 379 | **R$ 6.365** | **~35 a 52 anos** vs. Elgin *(Base: ~45 anos; economiza ~R$ 28/ano para +R$ 1.250 inicial)* |

### Leitura Honesta e Não-Categórica
1. **Salto Convencional → Inverter:** Mesmo na hipótese inferior ($F=0{,}85$), investir +R$ 250 no TCL `TAC-12CTG2-INV` se paga em menos de 1 ano (~11 meses) — recomendação robusta sob todas as hipóteses de sensibilidade.
2. **Descoberta do CSV Oficial PBE (modelos vigentes):** O **Elgin `HJFI12C2WB/HJFE12C2CB`** (IDRS `7,62`, `382,0` kWh/ano) apresenta o menor TCO em 5 anos (**R$ 5.253**), pagando a diferença de +R$ 150 sobre o TCL em **~1,1 a 1,6 anos** (lembrando que os 3 anos de garantia exigem instalador credenciado Elgin).
3. **Modelos mais caros (LG / Daikin `FTKP12S5VL`):** Mesmo com o Daikin vigente `FTKP12S5VL` atingindo excelente IDRS de `8,30` (`350,0` kWh/ano), a diferença de consumo para o Elgin (`382,0` kWh/ano) gera apenas ~R$ 28/ano de economia estimada neste perfil — não se pagando apenas pela conta de luz frente ao desembolso adicional de +R$ 1.250. A escolha por eles depende de critérios não energéticos verificados pelo consumidor (rede de assistência local, recursos/app e nível de ruído medido sob o mesmo critério técnico nos manuais oficiais) — sem presumir durabilidade superior não comprovada.

---

## Estudo de Caso 2 — Substituição Financeira: Trocar Equipamento Existente Funcionando (RJ)

### Premissas Padronizadas
- **Uso:** `10 h/dia × 28 dias/mês × 10 meses/ano` = **`2.800 horas/ano`** ($2.800 / 2.080 = 1{,}3462$).
- **Tarifa marginal variável RJ:** **R$ 1,45 / kWh**.
- **Equipamento antigo (limitação explícita):** Aparelho Convencional antigo sem etiqueta IDRS. Adotamos referência ilustrativa de `900 kWh/ano` no ciclo 2.080h (nível de confiança: **baixo — estimativa sem etiqueta IDRS**).
- **Alternativa de substituição:** **LG `S3NQ120AKH0`** (`382,5` kWh/ano, R$ 2.650) + desinstalação/instalação RJ (`R$ 900`) = **R$ 3.550** de desembolso total (assumindo R$ 0 de revenda do antigo e manutenção anual equivalente de R$ 150/ano para ambos).

### Análise de Sensibilidade (Substituição)

| Hipótese de Sensibilidade | Energia Antigo/ano (Est.) | Energia LG Novo/ano (Est.) | Economia Anual Estimada | **Prazo Estimado de Retorno** |
| :--- | :---: | :---: | :---: | :---: |
| **Inferior ($F = 0{,}85$)** | R$ 1.493 | R$ 635 | R$ 859/ano | **~4,1 anos** |
| **Base ($F = 1{,}00$)** | R$ 1.757 | R$ 747 | **R$ 1.010/ano** | **~3,5 anos** |
| **Superior ($F = 1{,}25$)** | R$ 2.196 | R$ 933 | R$ 1.263/ano | **~2,8 anos** |

### Leitura Honesta e Não-Categórica
- O prazo estimado varia entre **2,8 e 4,1 anos** (e ainda pode ser maior se considerarmos custo de oportunidade do capital em renda fixa ou se o aparelho antigo consumir menos que `900 kWh/ano`).
- **Zona de decisão condicional:** Faz sentido financeiro apenas se o usuário pretende permanecer no imóvel por **4+ anos** (ou se o aparelho antigo já exigir reparo caro). Em aluguel de curto prazo (1–2 anos), a troca tende a dar prejuízo financeiro por causa do custo de desinstalação/instalação.

---

## Estudo de Caso 3 — Baixa Frequência de Uso: Quando NÃO Compensa Trocar nem Pagar Caro

### Premissas Padronizadas
- **Uso:** `2 h/dia × 15 dias/mês × 4 meses/ano` = **`120 horas/ano`** ($120 / 2.080 = 0{,}0577$).
- **Tarifa marginal variável:** **R$ 0,95 / kWh**.

### Resultados (Hipótese Base $F = 1{,}00$)
- **Philco `PAC12FI` (869,0 kWh/ano):** **R$ 47,63/ano** de energia estimada.
- **TCL `TAC-12CTG2-INV` (508,0 kWh/ano):** **R$ 27,84/ano** (economia de apenas R$ 19,79/ano vs. Philco → ~12,6 anos de retorno para +R$ 250).
- **Elgin `HJFI12C2WB` (382,0 kWh/ano):** **R$ 20,94/ano** (economia de R$ 26,69/ano vs. Philco → ~15 anos de retorno para +R$ 400 com instalação credenciada).

### Leitura Honesta
- **Substituir um aparelho antigo funcionando neste perfil:** Prazo estimado de retorno > **80–100 anos** sob qualquer hipótese de sensibilidade. **Recomendação clara: não troque por economia de energia.**
- **Compra nova:** A diferença de consumo anual é de apenas **R$ 20 a R$ 27/ano** — irrelevante financeiramente. A escolha entre modelos aqui deve se basear em conforto térmico/acústico e preço de aquisição, não em retorno energético.
