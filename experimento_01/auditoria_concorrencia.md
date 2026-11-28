# Auditoria Direta da Concorrência Brasileira (Atividade B)

**Data da auditoria direta no navegador:** 28/11/2026  
**Método:** Acesso e interação direta (somente leitura/simulação) nas principais ferramentas públicas brasileiras de ar-condicionado. Todas as observações abaixo foram verificadas diretamente nas páginas carregadas.

---

## 1. Resumo Comparativo das Ferramentas Auditadas

| Ferramenta | URL Auditada | Compara Modelos Reais? | Usa IDRS / kWh/ano (Norma Atual)? | Calcula TCO (Compra + Instalação + Luz)? | Diz "Trocar ou Manter?" | Independência Comercial |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **WebArCondicionado (Consumo)** | `webarcondicionado.com.br/como-calcular-o-consumo-do-ar-condicionado` | ❌ Não | ❌ Não (usa `kWh/mês` antigo!) | ❌ Não | ❌ Não | ❌ Loja WebAr / Frigelar |
| **WebArCondicionado (BTUs)** | `webarcondicionado.com.br/calculadora-btus` | ❌ Não | ❌ Não | ❌ Não | ❌ Não | ❌ Vitrine Frigelar |
| **SimulaConta** | `simulaconta.com/calculadora-ar-condicionado/` | ❌ Não (só perfis genéricos) | ❌ Não (usa Selo antigo `A–E` + desconto fixo 40%) | ❌ Não (só energia/ano) | ⚠️ Parcial (só economia de luz, sem preço/payback) | ✅ Sim (apenas AdSense) |
| **PBE Inmetro (Oficial)** | `pbe.inmetro.gov.br/#/programas` | ❌ Não (tabela paginada de 29 colunas) | ✅ Sim (fonte primária oficial!) | ❌ Não | ❌ Não | ✅ Sim (Gov. Federal) |
| **WebContinental (BTUs)** | `webcontinental.com.br/calculadora-de-btus` | ❌ Não | ❌ Não | ❌ Não | ❌ Não | ❌ Estoque próprio VTEX |

---

## 2. Análise Individual Detalhada

### 2.1. WebArCondicionado (Calculadoras de Consumo e de BTUs)
- **Entradas disponíveis (Consumo):** 4 campos de texto: horas/dia, dias/mês, consumo do aparelho (rotulado incorretamente como `kW/h p/ mês`) e tarifa (`reais p/ kW/h`).
- **Metodologia verificada na simulação:** Testando `8 h/dia`, `20 dias`, `20,9` e `R$ 0,684` → retorno `R$ 76,25/mês`, confirmando a fórmula antiga `(consumo_mensal / 30) × horas × dias × tarifa`.
- **Limitações críticas:**
  1. **Metodologia obsoleta:** incompatível com as etiquetas vigentes do Inmetro (que informam **kWh/ano** em 2.080h/ano).
  2. Erro de unidade (`kW/h` em vez de `kWh`), sem presets de tarifa/impostos.
  3. Na Calculadora de BTUs (`4m × 5m`, sol à tarde, 2 pessoas, 2 eletrônicos → `17.800 BTUs`), empurra 6 cards da **Loja WebAr / Frigelar** misturando Split comum e **Multisplit Bi (R$ 6.000+)** sem comparativo técnico.

### 2.2. SimulaConta (`simulaconta.com/calculadora-ar-condicionado/`)
- **Entradas disponíveis:** Capacidade (7.500 a 60.000 BTU), Tipo (Convencional/Inverter), Selo Procel (`A–E`), horas/dia, dias/mês, tarifa R$/kWh.
- **Pontos positivos:** É a ferramenta mais limpa e **comercialmente independente** entre as auditadas (monetizada apenas por 2 slots de Google AdSense, sem empurrar loja) e traz um bloco útil *"Se fosse Inverter"* mostrando a economia anual em reais.
- **Limitações críticas:**
  1. **Heurística fixa genérica:** aplica um desconto fixo de **40%** para Inverter (`1.100 W → 660 W` em 12.000 BTU Selo A) ignorando diferenças reais entre modelos (IDRS 5,5 vs. 7,2).
  2. Usa classificação antiga `A–E` em vez do IDRS vigente.
  3. **Não compara modelos reais**, **não inclui preço de aquisição nem instalação**, **não calcula TCO** e **não informa prazo de retorno (payback)** — ou seja, não responde se vale a pena comprar ou trocar.

### 2.3. PBE Inmetro (`pbe.inmetro.gov.br/#/programas`)
- **Descoberta estratégica de dados (`[FATO VERIFICADO]`):** O sistema oficial contém **7.770 registros** de condicionadores de ar (2.590 na Faixa A) com **29 colunas técnicas completas** (IDRS, Consumo Anual em kWh, capacidades e potências em carga total e parcial a 29 °C e 35 °C, tensão, rotação, fluido refrigerante) **e opção oficial de `Download CSV`**.
- **Por que NÃO atende o consumidor comum:**
  1. Interface SPA Angular/PrimeNG extremamente técnica (27 colunas em rolagem horizontal, sem busca guiada por faixa de BTUs, sem tradução para reais).
  2. **Bugs de usabilidade:** clicar no botão principal *"Pesquisar"* no topo recarrega todos os 7.770 registros e **descarta os filtros já digitados nos cabeçalhos das colunas**.
  3. **Inconsistências na própria base oficial:** há registros antigos (2014–2018) preenchidos com `-` no topo da listagem e **erros pontuais de digitação** (ex.: modelo Agratto `ICST9FI-02` 9.000 BTU/h IDRS 5,50 listado com `39,6 kWh/ano` em vez de `396,0 kWh/ano`). Isso demonstra que **curadoria e validação de sanidade dos dados** agregam valor real!

### 2.4. WebContinental (`webcontinental.com.br/calculadora-de-btus`)
- **Entradas disponíveis:** Comprimento, Largura, Altura (ou área m²), janelas, lâmpadas, pessoas, eletrônicos, computadores, outros e exposição solar.
- **Limitações e falhas críticas observadas no teste direto:**
  1. **Input de Altura quebrado:** alterar a altura de `3 m` para `4 m` manteve exatamente o mesmo resultado (`14.700 BTUs`), contradizendo o texto da própria página.
  2. **Inconsistência comercial grave:** para um resultado de **14.700 BTUs**, os 10 primeiros produtos exibidos na vitrine são **todos subdimensionados (12.000 BTUs)**, e o filtro de "ver todos" mistura **Cassete 1 Via comercial** com Split Hi-Wall residencial!
  3. Problemas de layout no desktop (rótulos sobrepondo inputs e corte horizontal).

---

## 3. Conclusão da Auditoria Competitiva

**Nenhuma das ferramentas auditadas entrega nossa proposta de valor.** O mercado brasileiro hoje está dividido entre:
- **Lojas com calculadoras enviesadas ou obsoletas** (WebArCondicionado, WebContinental);
- **Simuladores genéricos sem modelos reais nem TCO/payback** (SimulaConta);
- **A base oficial completa do Inmetro (PBE), porém inutilizável para o consumidor leigo.**

**Diferencial concreto e defensável confirmado:** Traduzir a base oficial do Inmetro PBE (auditada contra erros de digitação) em um **comparador determinístico de modelos reais com TCO de 5 anos (incluindo instalação) + prazo estimado de retorno em 3 cenários + dossiê de ruído/garantia/alertas reais + veredito honesto de quando NÃO comprar ou NÃO trocar**.
