# Playbook de Aquisição Orgânica — De 0 a 1.000 Consumidores sem Exposição Pessoal e sem Mídia Paga

**Data:** 28/11/2026  
**Premissas:** Marca nova, zero audiência, fundador anônimo (sem rosto/perfil pessoal), orçamento R\$ 0 em anúncios, zero spam e zero publicidade disfarçada.

---

## 1. Escada Operacional de Aquisição (0 → 10 → 100 → 1.000 + 3 Vendas)

| Marco | Meta Principal | Canais Prioritários | Estratégia Operacional (Manual Inicial) |
|---|---|---|---|
| **0 → 10** *(Semanas 1–2)* | Validar compreensão real e utilidade | Rede próxima (validação humana B6) + 5 a 8 respostas ultra-úteis em `r/ArCondicionado` e `r/comprasbrasil` | Entregar a conta completa no texto da resposta (gasto no mês de uso + TCO em 5 anos) e oferecer o link da simulação apenas quando permitido pelas regras da comunidade. |
| **10 → 100** *(Semanas 2–4)* | Provar compartilhamento espontâneo e primeiros cliques comerciais | 3 peças editoriais de alto valor + 4 vídeos curtos sem rosto (Reels/TikTok/Shorts) + WhatsApp nativo | Publicar comparações contraintuitivas baseadas nos 1.526 registros do Inmetro; estimular o uso natural do botão *Enviar no WhatsApp* (decisão familiar). |
| **100 → 1.000** *(Meses 2–3)* | Construir tráfego recorrente de alta intenção | SEO de cauda longa (guias + códigos PBE) + série semanal de vídeos curtos de dados (1–2/semana) | Capturar buscas de fundo de funil ("ar-condicionado 12000 BTU quanto gasta por mês", "Portaria 550 Inmetro Classe A virou B", "código X vale a pena"). |
| **3 primeiras vendas** *(Até 180 dias)* | Aprovação definitiva na Amazon Associados BR | Cliques comerciais qualificados de usuários que completam a simulação no comparador | Ativar links oficiais nos modelos com preço verificado + disclosure transparente; acompanhar taxa `simulation_completed → commercial_click`. |

---

## 2. Exemplos Concretos de Conteúdo e Roteiros (Sem Exposição Pessoal)

### A. Três Artigos / Posts Editoriais Iniciais (SEO + Comunidades)
1. **"Ar-condicionado barato sai caro? A conta real na fatura de luz de 12.000 BTU (dados Inmetro 2026)"**
   - *Gancho:* compara Philco Convencional (`~R$ 83,56/mês de uso`, `R$ 6.960` em 5 anos) vs. Elgin Eco Inverter II (`~R$ 36,73/mês de uso`, `R$ 5.253` em 5 anos) — economia de `~R$ 46,83/mês de uso`.
2. **"Mudou a etiqueta do Inmetro: mais da metade dos 'Classe A' agora são Classe B ou inferior"**
   - *Gancho:* mostra o achado real da nossa auditoria — de 1.273 Split Hi-Wall registrados como `Classe A` no PBE, apenas **661** atingem o piso vigente (`IDRS ≥ 7,00`) da Portaria nº 550/2026.
3. **"Quando NÃO vale a pena trocar seu ar-condicionado antigo por um Inverter"**
   - *Gancho:* simula uso esporádico (2h/dia, 15d/mês, 4m/ano = 120 h/ano) provando matematicamente por que manter o aparelho antigo custa menos. Constrói confiança editorial imediata.

### B. Roteiro-Modelo de Vídeo Curto Sem Rosto (35–45s — Shorts / Reels / TikTok)
*Formato visual:* gravação de tela limpa da própria ferramenta + gráficos minimalistas em `#F8F9F6` com narração objetiva (voz própria sem aparecer ou locução limpa) e legendas grandes.
- **0–4s (Gancho visual):** *"Esse ar-condicionado custa R\$ 350 mais barato na loja — mas pode custar R\$ 1.700 a mais no seu bolso."*
- **5–18s (Prova na tela):** mostra a barra empilhada comparando Philco Convencional (`R$ 83,56/mês de uso`) vs. Elgin Eco Inverter II (`R$ 36,73/mês de uso`) para 8h/noite.
- **19–30s (Nuance honesta):** *"Mas atenção: se você só liga 2 horas por dia no verão, trocar um aparelho antigo quase nunca se paga."* (mostra o modo *Manter aparelho atual*).
- **31–40s (CTA natural):** *"Quer fazer a conta com o preço que você viu na loja e o kWh da sua cidade? O simulador é gratuito, sem cadastro e tem mais de 1.500 modelos do Inmetro no link da bio."*

### C. Distribuição Natural via WhatsApp
- Decisões de eletrodomésticos de R\$ 2.000–5.000 quase sempre são compartilhadas com cônjuge ou família. O botão **Enviar no WhatsApp** já gera um resumo autocontido (gasto no mês de uso, média anualizada, custo em 5 anos, aviso metodológico e link editável sem PII) que faz sentido para quem nunca ouviu falar da marca.

---

## 3. Regras de Conduta em Comunidades (Anti-Spam)
- **Sempre entregar valor completo no próprio post/comentário** (nunca "acesse meu site para ver a resposta").
- **Transparência total:** quando citar a ferramenta, declarar abertamente *"criei uma calculadora gratuita sem cadastro usando o CSV oficial do Inmetro"*.
- **Respeitar rigorosamente** regras de autopromoção de cada subreddit/fórum; se links forem proibidos, compartilhar apenas a tabela/cálculo no comentário para construir reputação.

---

## 4. Separação: Manual Inicial vs. Automação Futura

| Atividade | Fase Inicial (Manual — R\$ 0) | Fase Futura (Automação — só após validação) |
|---|---|---|
| Conteúdo editorial e vídeos | 1–2 peças/semana produzidas manualmente com dados reais do CSV | Templates programáticos de comparativos para códigos mais buscados |
| Preços comerciais | Revisão manual quinzenal dos modelos-âncora + preço informado pelo usuário | Integração oficial via **Creators API** (somente após ≥10 vendas/30 dias) |
| Alertas de preço e cupons | **Fora do escopo do MVP** | Alertas personalizados e monitoramento de ofertas (AWS Lambda/EventBridge) |
