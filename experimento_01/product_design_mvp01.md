# Product Design & Descoberta do Produto — MVP 01

**Data:** 28/11/2026  
**Estágio:** Preparação de Product Design (Frente B — em paralelo à validação manual da Frente A).  
**Restrições respeitadas:** Sem código de aplicação, sem provisionamento AWS, sem registro de domínio e sem despesas.

---

## 1. Visão de Produto

- **Proposta central de valor:** Ajudar consumidores comuns a descobrir se uma compra realmente vale a pena — traduzindo dados técnicos oficiais, custos ocultos de uso e alertas reais em decisões claras, inclusive quando a melhor decisão é **esperar ou não comprar**.
- **Público-alvo inicial (Vertical 01 — Climatização):** Compradores residenciais brasileiros (22–48 anos, perfil racional/planejado) decidindo a compra ou substituição de um ar-condicionado Split de 12.000 BTU/h, sem domínio técnico sobre IDRS, kWh ou garantia credenciada.
- **Problemas resolvidos:**
  1. Confusão diante de etiquetas técnicas e promessas genéricas de marketing ("até 70% de economia").
  2. Dificuldade de comparar o **custo total em 5 anos** (aparelho + instalação + energia estimada + manutenção) entre modelos reais.
  3. Falta de resposta honesta para *"vale a pena trocar meu aparelho antigo?"* ou *"vale pagar R$ 1.200 a mais por um modelo mais eficiente?"*.
  4. Ausência de alertas objetivos sobre pegadinhas (ex.: garantia estendida que cai para 90 dias sem instalador credenciado).
- **Diferenciais competitivos:** Dados oficiais vigentes do PBE Inmetro (`Status do Registro = Ativo` e `Status do Modelo = Incluido`), cálculos 100% determinísticos com faixas de sensibilidade (zero falsa precisão), independência comercial real e transparência radical sobre afiliados.
- **Posicionamento de marca:** Marca **guarda-chuva independente de inteligência de consumo** (não presa à climatização). Climatização é o primeiro módulo; a mesma espinha dorsal suportará futuramente Casa Inteligente, Hardware/Energia, Eletrodomésticos e outras categorias.
- **Experiência desejada:** Calma, clara, rápida no celular (< 60 segundos para um veredito útil), sem anúncios intrusivos, sem jargão técnico obrigatório e sem pressão psicológica de compra.
- **Princípios editoriais e comerciais:**
  - A taxa de comissão **nunca** altera o ranking ou a recomendação.
  - Todo link comercial exibe aviso explícito em primeiro plano (conformidade CONAR): *"Link de afiliado — você paga o mesmo preço e apoia este projeto independente."*
  - Produtos sem link de afiliado podem ser recomendados normalmente quando forem a melhor opção.

---

## 2. Jornada do Consumidor (Mapeamento de Fricções e Oportunidades)

```mermaid
flowchart LR
    A["1. Descoberta\n(Busca / Comunidade / Link)"] --> B["2. Identificação\nda Necessidade"]
    B --> C["3. Uso da\nFerramenta"]
    C --> D["4. Comparação\nPersonalizada"]
    D --> E["5. Compreensão\ndos Resultados"]
    E --> F["6. Confiança"]
    F --> G["7. Decisão\n(Comprar / Esperar / Manter)"]
    G --> H["8. Conversão\nTransparente"]
    H --> I["9. Retorno\nEspontâneo"]
```

| Etapa | Fricção / Ponto de Abandono | Solução de Design no MVP 01 |
| :--- | :--- | :--- |
| **1–2. Descoberta → Necessidade** | Chegar numa tela genérica sem saber por onde começar. | Pergunta inicial binária em linguagem humana: **"Vou comprar um aparelho novo"** ou **"Quero saber se vale trocar o meu antigo"**. |
| **3. Uso da ferramenta** | Não saber a tarifa exata em R$/kWh ou desistir de formulários longos. | Máximo de **3 a 4 entradas simples** (horas/dia, meses/ano, preset de tarifa por região editável + custo de instalação sugerido). Resultado já aparece pré-calculado e atualiza em tempo real. |
| **4–5. Comparação → Compreensão** | Tabelas densas com cara de planilha financeira ou siglas como "IDRS" e "TCO" que afastam leigos. | Traduzir termos: usar **"Custo total em 5 anos"**, **"Prazo estimado de retorno"** e **gráfico visual simples de barras/linhas**, deixando a fórmula e o IDRS em um bloco expansível *"Ver base técnica e cálculo"*. |
| **6. Confiança** | Desconfiança de marca desconhecida ("quem pagou por esse ranking?"). | Exibir em cada resultado: **Nº do Registro Inmetro**, **data de verificação**, faixa de sensibilidade (`-15%` a `+25%`), selo **"Quando NÃO vale a pena"** e link direto para a página *"Como calculamos e como nos mantemos"*. |
| **7–8. Decisão → Conversão** | Usuário confia no resultado, mas esquece os modelos ou abre o app da loja dias depois. | Botão **"Copiar link desta simulação"** (para salvar no WhatsApp/favoritos ou enviar à família) + botões limpos multi-loja (Amazon / Shopee / ML) com aviso transparente. |
| **9. Retorno espontâneo** | Não haver motivo para voltar após resolver a compra. | Página inicial apresentando a visão guarda-chuva (outros guias/ferramentas futuras + botão discreto "Avise-me quando lançarmos novas categorias"). |

---

## 3. Escopo do Primeiro MVP (MVP 01)

| Classificação | Itens |
| :--- | :--- |
| **✅ Indispensáveis (Obrigatório no MVP 01)** | • **Landing enxuta da marca guarda-chuva** explicando propósito, independência e levando direto à Ferramenta #1.<br>• **Comparador de Custo Real & Substituição de Ar-Condicionado (12.000 BTU, 220V, Frio)** com os **8 modelos vigentes** auditados do CSV PBE Inmetro.<br>• **Dois modos claros:** *Compra Nova* vs. *Substituição de Aparelho Antigo* (com aviso explícito de limitação de dados para aparelhos pré-2023).<br>• **Cálculo determinístico com 3 hipóteses de sensibilidade** (`0,85 / 1,00 / 1,25`) e tarifa marginal variável (excluindo COSIP/fixas).<br>• **Gráfico comparativo de custo acumulado (5 anos)** + **Veredito em linguagem humana** (incluindo alertas de quando *não* compensa pagar mais ou trocar).<br>• **Mini-dossiê por modelo** (código exato, registro PBE, garantia oficial + alerta de credenciada, limitações/dados ausentes).<br>• **Compartilhamento por URL de estado** (ex.: `?modo=novo&h=8&m=9&t=1.00`).<br>• **Página "Metodologia & Transparência"** + **Política de Privacidade (LGPD)** + disclosure CONAR em primeiro plano.<br>• **Telemetria leve e privada (LGPD)** medindo: visitantes qualificados, conclusões reais de simulação, cliques em "Copiar Link" e cliques de saída por loja. |
| **🟡 Desejáveis (Entra se couber sem atrasar)** | • Exportação de **Cartão-Resumo em imagem (PNG)** gerado no navegador (client-side) para envio no WhatsApp.<br>• Seletor rápido de **9.000 BTU** (reaproveitando os registros vigentes já auditados no CSV PBE).<br>• Botão discreto **"Reportar erro ou sugerir modelo"** (via formulário simples/e-mail). |
| **🔵 Futuras (Somente pós-validação do MVP 01)** | • Alerta voluntário de preço-alvo / lembrete de compra (Telegram / e-mail via AWS Serverless).<br>• Integração oficial com **Shopee Affiliate GraphQL API** e **Amazon Creators API** (após volume mínimo de vendas).<br>• Novos verticais usando o mesmo motor (Casa Inteligente, Nobreaks/PFC Ativo, Geladeiras/Eletros).<br>• Conteúdo audiovisual sem rosto alimentado pelos dados reais da plataforma. |
| **❌ Explicitamente Fora do Escopo** | • Login, contas de usuário ou senhas.<br>• Banco de dados gerenciado ou backend complexo.<br>• Scraping automático de lojas ou armazenamento permanente de preços da Amazon.<br>• LLM/IA gerando cálculos, especificações ou recomendações.<br>• Feed de promoções/cupons 24h ou banners publicitários intrusivos. |

---

## 4. Experiência e Arquitetura da Informação

### 4.1. Mapa de Páginas (4 Rotas Enxutas)
1. **`/` (Home Guarda-Chuva):** Proposta clara em 1 frase + acesso direto à ferramenta ativa (*Ar-Condicionado 12.000 BTU*) + prévia discreta de próximos verticais (*Casa Inteligente*, *Energia & Hardware*) + resumo de independência editorial.
2. **`/ar-condicionado/custo-real` (Ferramenta Principal):** Experiência focada, mobile-first, sem distrações.
3. **`/metodologia` (Metodologia & Transparência):** Explicação acessível de como funciona o Inmetro (IDRS / 2.080h), o que são as hipóteses de sensibilidade, diferença entre consumo laboratorial/estimado/medido e como a plataforma é financiada.
4. **`/privacidade` (LGPD & Termos):** Política curta, clara e honesta sobre dados coletados e links de afiliado.

### 4.2. Fluxo Visual da Ferramenta (Mobile-First — Sem Cara de Planilha)
1. **Cabeçalho contextual:** Título humano (*"Quanto um ar-condicionado custa de verdade em 5 anos?"*) + alternador limpo em 2 abas: **[Comprar novo]** | **[Trocar meu antigo]**.
2. **Bloco de Perfil de Uso (Cartão Compacto — 30% da tela):**
   - Sliders/seletores táteis amigáveis no polegar: **Horas por dia**, **Meses por ano**, **Sua tarifa de energia** (com 3 atalhos rápidos: *Baixa ~R$ 0,85 · Média ~R$ 1,00 · Alta ~R$ 1,45* + campo editável e tooltip *"Como achar na conta sem somar iluminação pública"*).
   - Toggle opcional *"Ajustar custo de instalação / manutenção"* (já preenchido com valores transparentes padrão para não assustar leigos).
3. **Cartão de Veredito Principal (Destaque Visual):**
   - Frase clara e humana resumindo o resultado para aquele perfil (ex.: *"No seu uso de 8h/noite, sair de um modelo Convencional para um Inverter se paga em cerca de 8 a 11 meses. Acima de R$ 2.100, a economia extra de luz fica pequena — avalie garantia e conforto."*).
   - Botão proeminente **"Copiar link desta simulação"**.
4. **Comparativo Visual + Cartões de Modelos (Não uma tabela gigante):**
   - Gráfico horizontal limpo comparando o **Custo Total em 5 anos** (segmentado por cor: *Compra + Instalação* vs. *Energia Estimada* vs. *Manutenção*), mostrando a barra de incerteza das 3 hipóteses.
   - Cards limpos para os modelos (ordenáveis por *Menor Custo em 5 Anos*, *Menor Preço Inicial* ou *Maior IDRS*).
   - Cada card mostra: Nome + Código exato, selo PBE/IDRS, Custo 5 anos (com faixa), alerta de garantia credenciada e 2 ações: **[Ver ficha e alertas]** (abre drawer/acordeão com registro PBE, dados ausentes e "Quando não comprar") e **[Ver preço atual nas lojas]** (links transparentes com aviso CONAR).

---

## 5. Identidade e Posicionamento (Marca Guarda-Chuva)

- **Personalidade da marca:** *Engenheiro paciente e honesto* — rigoroso com os fatos, simples na explicação, zero sensacionalismo, respeitoso com o dinheiro e o tempo do consumidor.
- **Tom de voz:** Direto, calmo, transparente. Troca *"ECONOMIZE ATÉ 70% HOJE!"* por *"Neste perfil de uso, a economia estimada é de R$ 310/ano (faixa de R$ 265 a R$ 390)."*
- **Direção visual (Design System enxuto):**
  - **Modo claro como padrão** (transmite clareza editorial, transparência e confiança imediata — estilo *Stripe Docs / Wirecutter / Linear Light*), com excelente contraste (WCAG AA).
  - **Paleta conceitual:** Base off-white/slate claríssimo (`#F8FAFC`), texto grafite profundo (`#0F172A`), cor primária **Azul Petróleo / Índigo Sóbrio** (confiança técnica), verde discreto para indicadores de eficiência/economia, âmbar suave para alertas de incerteza/garantia.
  - **Tipografia:** Sans-serif limpa para leitura (`Inter` ou `Plus Jakarta Sans`) + fonte monoespaçada (`JetBrains Mono`) exclusivamente para códigos de modelo, registros Inmetro e valores numéricos tabulares (`tabular-nums`).
- **Direções conceituais de Naming (apenas exploração inicial — sem registrar nada):**
  - *Território "Conta Clara / Custo Real":* **ContaReal**, **CustoClaro**, **ValeAConta**, **VereditoReal**.
  - *Território "Critério / Rigor / Lupa":* **Criterio**, **LupaReal**, **CompraClara**, **MedidaCerta**.
  - *Território "Neutro / Expansível":* **DecidaBem**, **FatoDeCompra**, **RadarReal**.

---

## 6. Aquisição Orgânica Integrada ao Produto

A aquisição nasce **dentro** do MVP 01, sem depender de exposição pessoal do fundador:

1. **Compartilhamento utilitário nativo:** O botão **"Copiar link desta simulação"** gera uma URL legível que reconstrói exatamente o cenário do usuário — ideal para mandar no grupo da família, para o cônjuge ou em fóruns (*"galera, fiz essa simulação pro meu quarto, faz sentido?"*).
2. **SEO de cauda longa com páginas enxutas e reais:** Além da ferramenta principal (`/ar-condicionado/custo-real`), criar no futuro imediato 3–5 seções/âncoras ou páginas estáticas respondendo dúvidas reais verificadas na Fase 01A (*"Inverter vs. Convencional: quando realmente compensa?"*, *"Como ler o IDRS e o kWh/ano da nova etiqueta do Inmetro"*, *"Vale a pena trocar ar-condicionado antigo?"*).
3. **Comunidades (continuidade ética da Frente A):** Após validar interesse nas interações manuais, disponibilizar o link da ferramenta apenas quando agregar valor direto a perguntas reais (sempre entregando a síntese no próprio comentário).
4. **Audiovisual anônimo (Fase pós-lançamento do MVP):** Gravações de tela de 30–40s mostrando o gráfico reagindo ao vivo (ex.: *"O que acontece quando você muda de 2h/dia para 8h/dia"*), com narração limpa e sem aparecer em câmera.

---

## 7. Preparação para Engenharia de Software

Requisitos enxutos que guiarão a futura arquitetura (sem criar infraestrutura ou abstrações prematuras agora):

### 7.1. Requisitos Funcionais (RF)
- **RF01:** Carregar catálogo estruturado por categoria a partir de arquivo JSON versionado e auditado (`schema` comum entre categorias: identificação oficial, parâmetros técnicos, custos de referência, condições de garantia, metadados de origem/data e links).
- **RF02:** Executar motor de cálculo determinístico 100% client-side para *Compra Nova* e *Substituição*, produzindo os 3 cenários de sensibilidade (`0,85 / 1,00 / 1,25`) e faixas de retorno.
- **RF03:** Serializar e desserializar o estado completo da simulação na URL (query string) com validação/fallback seguro.
- **RF04:** Exibir claramente campos ausentes (`null`) sem quebrar o layout nem inventar valores.
- **RF05:** Registrar eventos anônimos de uso (sem dados pessoais / sem cookies invasivos) compatíveis com LGPD: visualização qualificada, conclusão de simulação, compartilhamento de link e clique em link de loja (com `Tracking ID`/`subId`).

### 7.2. Requisitos Não Funcionais (RNF)
- **RNF01 — Desempenho:** Site estático pré-renderizado/leve, carregamento inicial < 1,5s em 4G mobile (Core Web Vitals verdes).
- **RNF02 — Acessibilidade:** Conformidade básica WCAG 2.1 AA (contraste, navegação por teclado, labels ARIA nos sliders/gráficos).
- **RNF03 — Confiabilidade Matemática (Testes):** Motor de cálculo isolado em módulo puro com **testes unitários automatizados** validando os 3 estudos de caso reproduzíveis e casos de borda (divisão por zero, economia negativa, uso = 0h).
- **RNF04 — Modularidade sem Overengineering:** Separar claramente `data/` (catálogos JSON auditados por vertical), `domain/` (fórmulas determinísticas testáveis) e `ui/` (componentes reutilizáveis) — permitindo plugar um 2º vertical no futuro sem reescrever a base.
- **RNF05 — Custo e Operação:** Compatível com hospedagem estática de **R$ 0** durante validação (ex.: Cloudflare Pages / GitHub Pages) e migração trivial para `S3 + CloudFront` (AWS Always Free) quando validado.
- **RNF06 — Governança de Engenharia:** Repositório Git com versionamento semântico, **ADRs** (Architecture Decision Records) enxutas para decisões-chave (stack, hospedagem, telemetria LGPD, schema de catálogo), pipeline de CI (lint + testes unitários do motor matemático antes de deploy) e observabilidade proporcional ao estágio.
