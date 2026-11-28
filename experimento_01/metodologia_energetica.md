# Metodologia Energética e Financeira — Experimento 01 (Revisada — Fase 01B)

**Data de revisão:** 28/11/2026  
**Escopo:** Condicionadores de ar Split Hi-Wall de 12.000 BTU/h (220V, Ciclo Frio, R-32) no Brasil.

---

## 1. Distinção Obrigatória de Tipos de Consumo

Em toda comunicação, resposta ou interface futura, diferenciamos explicitamente três conceitos que o mercado costuma confundir:

1. **Consumo Laboratorial (Oficial Inmetro / ENCE):** Valor homologado em **kWh/ano** pela **Portaria Inmetro nº 269/2021** (ISO 16358-1 / ISO 5151) sob ciclo padronizado de **2.080 horas/ano** distribuídas entre 21 °C e 38 °C, incluindo ensaios de carga plena (35 °C) e carga parcial (ex.: 29 °C). Serve para **comparação padronizada entre modelos**, não como previsão exata de fatura.
2. **Consumo Estimado (Nossa Projeção):** Ajuste matemático determinístico do consumo laboratorial para o volume anual de horas informado pelo usuário, acompanhado de **hipóteses de sensibilidade**.
3. **Consumo Medido:** Leitura física real feita em tomada/quadro com wattímetro ou medidor dedicado sob as condições reais da residência (que nós **não** possuímos na Fase 01).

---

## 2. Hipóteses de Sensibilidade (Não São Previsões Climáticas Validadas)

O ajuste linear simples por horas ($\frac{H_{\text{usuario}}}{2.080}$) ignora variações reais de clima local, isolamento térmico, temperatura configurada no controle, dimensionamento do cômodo e qualidade da instalação.

Para evitar **falsa precisão**, aplicamos três **hipóteses de sensibilidade ilustrativas** ($F \in \{0{,}85,\; 1{,}00,\; 1{,}25\}$):
- **$F = 0{,}85$ (Hipótese de Sensibilidade Inferior / -15%):** Representa cenários em que o consumo real fica abaixo do proporcional ao padrão laboratorial.
- **$F = 1{,}00$ (Hipótese Base / Referência PBE):** Proporcional direto ao ciclo oficial de 2.080 horas/ano.
- **$F = 1{,}25$ (Hipótese de Sensibilidade Superior / +25%):** Representa cenários em que o consumo real fica acima do proporcional ao padrão laboratorial.

> [!IMPORTANT]
> **Transparência metodológica:** Os fatores `0,85`, `1,00` e `1,25` são **hipóteses de sensibilidade analítica** (não há validação empírica de campo específica associando esses percentuais exatos a determinadas cidades ou temperaturas). **Quando a decisão de compra mudar entre `0,85` e `1,25`, a análise NÃO fará recomendação categórica** — informará explicitamente que o caso está na zona de incerteza.

---

## 3. Comparabilidade com Equipamentos Antigos (Pré-2023)

- **Etiqueta antiga (`kWh/mês`, 1h/dia × 30d em carga fixa) NÃO é comparável** com a etiqueta nova (`kWh/ano`, 2.080h/ano sazonais com IDRS).
- Quando o consumidor deseja avaliar a substituição de um aparelho antigo sem etiqueta IDRS:
  - Informamos explicitamente a ausência de dado laboratorial compatível;
  - Adotamos uma **faixa de referência** baseada em um modelo Convencional (On/Off) atual homologado na nova norma (ex.: Philco `PAC12FI` = `869 kWh/ano`, IDRS `3,14`, até `1.000 kWh/ano` para modelos mais antigos/desgastados), rotulando claramente como **Estimativa de Baixa Confiança (sem etiqueta IDRS)**.

---

## 4. Tarifa Marginal Efetiva de Energia (Excluindo Cobranças Fixas)

Para calcular o impacto financeiro real de ligar um ar-condicionado adicional, **NÃO se deve dividir o valor total da conta de luz pelos kWh consumidos**, pois a fatura contém **cobranças fixas que não variam com o uso do aparelho** (como COSIP / Iluminação Pública, custo mínimo de disponibilidade, parcelamentos, juros ou multas).

### Fórmula Correta da Tarifa Marginal Variável ($T_{\text{marginal}}$)
Considerar **apenas** os componentes proporcionais ao consumo (em R$/kWh):
$$T_{\text{marginal}} = \frac{\text{Soma das linhas variáveis da fatura (TE + TUSD variável + Bandeira Tarifária + Tributos sobre consumo)}}{\text{Total de kWh faturados no mês}}$$
- Na prática, na conta de luz residencial (Grupo B1), basta somar o valor cobrado em `Consumo TE` + `Consumo TUSD` + `Adicional Bandeira` (já com ICMS e PIS/COFINS incidentes sobre o kWh) e dividir pelos kWh consumidos — **excluindo COSIP/iluminação pública e demais taxas fixas**.
- Referências ilustrativas de tarifa marginal variável com tributos (2025–2026): **~R$ 0,85/kWh** (regiões de menor tarifa), **~R$ 1,00/kWh** (referência SP/média) e **~R$ 1,45/kWh** (regiões de tarifa elevada como RJ).

---

## 5. Fórmulas Determinísticas Padronizadas

### 5.1. Consumo e Custo Anual Estimado
$$H_{\text{usuario}} = h_{\text{dia}} \times d_{\text{mes}} \times m_{\text{ano}}$$
$$E_{\text{est}}(F) = E_{\text{inmetro}} \times \left(\frac{H_{\text{usuario}}}{2.080}\right) \times F$$
$$C_{\text{energia}}(F) = E_{\text{est}}(F) \times T_{\text{marginal}}$$

### 5.2. Custo Total Acumulado (TCO) em $N$ anos
$$\text{TCO}(N, F) = P_{\text{aquisicao}} + C_{\text{instalacao}} + N \times \left(C_{\text{energia}}(F) + C_{\text{manutencao}}\right)$$
*(Nota: Diferenças de custo de instalação — ex.: exigência de instalador credenciado para garantia estendida — e de manutenção preventiva são modeladas explicitamente por alternativa).*

### 5.3. Distinção Entre Dois Tipos de Prazo Estimado de Retorno
1. **Retorno do Investimento Adicional (Compra Nova — Modelo B vs. Modelo A):**
   $$\text{Prazo Estimado (Compra Nova)} = \frac{(P_B + C_{\text{inst}, B}) - (P_A + C_{\text{inst}, A})}{(C_{\text{energia}, A}(F) + C_{\text{manut}, A}) - (C_{\text{energia}, B}(F) + C_{\text{manut}, B})}$$
2. **Retorno Financeiro de Substituição (Trocar Equipamento Existente Funcionando por Modelo B):**
   $$\text{Prazo Estimado (Substituição)} = \frac{P_B + C_{\text{desinst+inst}, B} - V_{\text{revenda\_antigo}}}{(C_{\text{energia, antigo}}(F) + C_{\text{manut, antigo}}) - (C_{\text{energia}, B}(F) + C_{\text{manut}, B})}$$

**Regra de exibição:** Usar sempre **"prazo estimado de retorno do investimento"** em faixa (hipótese inferior a superior), nunca "mês exato do payback".
