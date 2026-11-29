# Roteiro de Validação Humana — Lucidra (3 a 5 Consumidores Não Técnicos)

**Objetivo:** Observar o uso real da Lucidra por 3 a 5 consumidores comuns (não técnicos) para identificar fricções de compreensão, navegação, confiança e utilidade antes do lançamento público.  
**Regra de ouro:** **Não explique a plataforma antes da Tarefa 1, não conduza o clique e não induza respostas positivas.** Silêncio de 5–10 segundos quando o participante hesita revela exatamente onde a interface precisa melhorar.

---

## 1. Como preparar o ambiente local (2 minutos)

No terminal, dentro de `mvp/`:

```powershell
# Opção A: testar no próprio computador (build de produção)
npm run build
npx astro preview --host 0.0.0.0 --port 4321
```

- **No computador:** abra `http://localhost:4321`.
- **No celular do participante (mesma rede Wi-Fi):** use o endereço de rede local exibido pelo Astro (ex.: `http://192.168.x.x:4321`).
- **Dica:** feche abas extras e abra uma janela limpa/anônima para que o participante veja a tela inicial sem distrações.

---

## 2. Regras de condução da sessão (15 a 20 minutos por pessoa)

1. **Abertura neutra (leia em voz alta):**  
   *"Estou testando uma ferramenta que ainda está em desenvolvimento. Não existe resposta certa ou errada — o que estamos testando é o site, não você. Pode pensar em voz alta e dizer o que achar confuso, inútil ou estranho."*
2. **Não ajude imediatamente:** se o participante travar, pergunte *"O que você esperaria que acontecesse aqui?"* em vez de mostrar onde clicar.
3. **Cronometre** o tempo de cada tarefa discretamente e anote hesitações ou erros de interpretação.

---

## 3. Roteiro das 8 Tarefas

| # | Tarefa | Pergunta / Comando neutro ao participante | Critério de sucesso observável |
| :---: | :--- | :--- | :--- |
| **1** | **Propósito sem explicação** | *(Na Home, sem rolar ainda)* "Olhando essa tela por 10 segundos, para que você acha que esse site serve?" | Entende que compara o custo real (compra + conta de luz) de produtos, e não é uma loja nem site de cupom. |
| **2** | **Encontrar um modelo específico** | "Imagine que você viu um ar-condicionado **Midea** ou **LG** de 12.000 BTU na loja (por exemplo, `S3NQ120`). Tente encontrar esse modelo aqui." | Localiza a busca de modelos, encontra o item e reconhece o código/marca. |
| **3** | **Simular uma compra nova** | "Agora simule que você vai comprar um aparelho novo para o seu quarto, ajustando para quantas horas por dia você costuma usar." | Acessa o comparador no modo compra nova e altera horas/dias/meses ou tarifa sem travar. |
| **4** | **Identificar gasto mensal** | "Para o aparelho que apareceu em destaque, quanto você estima que ele aumentaria na sua conta de luz por mês?" | Lê corretamente o valor de **mês de uso** e entende a diferença para a **média anualizada**. |
| **5** | **Comparar dois modelos** | "Compare dois modelos diferentes dessa lista e me diga qual você escolheria — e por quê." | Usa o comparador/fixação ou leitura lado a lado e justifica com base nos números exibidos. |
| **6** | **Preço de compra vs. Custo total** | "Por que um aparelho mais caro na loja pode aparecer como 'menor custo real' aqui?" | Compreende que compra + instalação + manutenção + 5 anos de energia podem inverter o ranking. |
| **7** | **Avaliar substituição de aparelho antigo** | "Imagine que você já tem um ar-condicionado antigo em casa. Use o site para descobrir se vale a pena trocar ou manter." | Alterna para *"Já tenho um — vale trocar?"*, testa um modelo histórico/perfil e lê o veredito (inclusive quando recomenda manter). |
| **8** | **Compartilhar resultado** | "Se você quisesse mandar essa simulação para alguém da sua família no WhatsApp, o que faria?" | Encontra o botão de compartilhar/copiar resumo e entende que o link preserva a simulação. |

---

## 4. Perguntas Finais (sem indução)

1. *"O que mais te gerou dúvida ou desconfiança nos números mostrados?"*
2. *"Teve algum termo técnico que você não entendeu ou ignorou?"*
3. *"Você usaria essa ferramenta antes de comprar um ar-condicionado de verdade? Por quê (ou por que não)?"*
4. *"Se esse site existisse para outros produtos de casa ou tecnologia, em qual categoria você sentiria mais vontade de usar?"* *(deixe responder livremente antes de citar exemplos)*

---

## 5. Ficha de Registro por Participante *(preencher após a execução humana)*

> **Nota:** Nenhum dado abaixo foi preenchido artificialmente. Copie o bloco abaixo para cada participante (P1 a P5).

```markdown
### Participante: P__ | Data: __/__/2026 | Dispositivo: [ ] Celular  [ ] Desktop
**Perfil resumido (sem PII):** faixa etária / familiaridade com compras online

| Tarefa | Concluiu? (Sim / Com ajuda / Abandonou) | Tempo (s) | Dificuldades ou erros de interpretação |
| :--- | :---: | :---: | :--- |
| 1. Propósito sem explicação | | | |
| 2. Buscar modelo específico | | | |
| 3. Simular compra nova | | | |
| 4. Identificar gasto mensal | | | |
| 5. Comparar dois modelos | | | |
| 6. Preço compra vs. Custo total | | | |
| 7. Avaliar substituição | | | |
| 8. Compartilhar resultado | | | |

- **Confiança nas informações (1 a 5 + motivo):**
- **Intenção de uso antes de uma compra real (Sim / Talvez / Não + motivo):**
- **Categorias futuras citadas espontaneamente:**
- **Principal melhoria sugerida pela observação:**
```
