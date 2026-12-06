# Plague Swarm — Mecânicas e Combinações

Documentação completa das mecânicas interativas, comportamento da horda e combinações de crafting implementadas até o momento no tema **Plague Swarm**.

---

## 1. Sistema de Duas Mãos (Controles)

- **Cursor inerte:** com as duas mãos vazias, o mouse não faz parte do cenário e não afasta os ratos.
- **Mão Esquerda = Botão Esquerdo (`LMB`)** · **Mão Direita = Botão Direito (`RMB`)** *(menu de contexto bloqueado)*.
- **Altura das mãos:** todos os itens segurados ficam sempre **acima** da bacia do braseiro.
- **Pegar item:** com uma mão vazia sobre um item (tocha no chão, fragmento, carne caída, carne pendurada ou tocha fixa apagada), clique com o botão da mão desejada.
  - Se houver um item caído atrás ou encostado no baú, clicar no baú com a mão vazia **prioriza pegar o item**.
- **Soltar no lugar:** com um item na mão, clique e solte parado o botão daquela mão.
- **Arremessar (tochas comuns, carne e fragmentos):** segure o botão da mão ocupada, movimente o mouse na direção desejada e solte — a direção e a velocidade do movimento determinam o rumo e a distância do lançamento parabólico.
- **Pederneira pela mão livre:** segurando uma tocha em uma mão e com a **outra mão vazia**, clicar no vazio com o botão da mão vazia bate a pederneira:
  - **1 clique:** solta apenas uma faísca curta.
  - **2 cliques rápidos:** chance probabilística (~58%) de acender.
  - Se **ambas as mãos estiverem ocupadas**, não é possível usar a pederneira.
- **Tecla `Esc`:** fecha o baú (se aberto) ou larga os itens das mãos.

---

## 2. Braseiro Dinâmico

- **Início em brasas (`ember`):** o cenário começa sem chama, apenas com brasas fracas e luminosidade quase nula (no escuro, os corpos dos ratos somem completamente, restando apenas os olhos).
- **Acender o braseiro:**
  - **2 cliques rápidos com mão vazia** sobre o braseiro em brasas (pederneira probabilística); **ou**
  - **Passar uma tocha acesa** sobre o braseiro apagado.
- **Alimentar o fogo:** clicar em cima do braseiro segurando um fragmento combustível (`Madeira`, `Carvão`, `Trapo` — *Ferro não queima*) dispara a animação do fragmento caindo na bacia, gerando faíscas e uma subida momentânea da labareda que depois estabiliza.
  - Também é possível colocar combustível enquanto o braseiro está em brasas: o nível do fogo aparece assim que ele for aceso.
- **Queima não-linear (trade-off):** quanto mais forte a chama, maior o raio de clareira que afasta os ratos, porém mais rápido o combustível é consumido.

---

## 3. Tochas Comuns e Tochas Fixas

### Tocha Comum (portátil)
- **3 tochas iniciais** dispostas ao redor do braseiro (mais tochas podem ser fabricadas).
- **3 estados (`burning` → `dying` → `out`):** tanto a duração acesa quanto a duração apagando são sorteadas em ranges variáveis independentes.
- **Vento / movimento rápido:** mover a tocha acesa rápido demais inclina a chama, solta faíscas e apaga o fogo.
- **Pederneira:** pode reacender em `dying` ou `out` (desde que a outra mão esteja livre). **Única restrição:** se os ratos passarem por cima da tocha (ou a derrubarem), ela fica contaminada e só volta a acender no braseiro aceso.
- **Deixada no chão:** uma tocha acesa solta/arremessada no chão continua queimando e afastando os ratos até apagar, permanecendo onde caiu até ser resgatada.

### Tocha Fixa (poste alto portátil)
- **Mais alta** que a tocha comum, com **luz mais fraca/suave porém de maior alcance** (ilumina mais longe no cenário, mas os ratos chegam mais perto dela do que de uma tocha comum).
- **Duração maior** que a tocha comum (com tempo variável acesa e apagando).
- **Transporte e instalação:**
  - Ao ser fabricada, fica **apagada em uma das mãos** para ser levada a qualquer ponto do cenário.
  - Ao **soltar**, finca verticalmente no chão naquele ponto.
  - Para acender, basta aproximar uma **tocha comum acesa**.
  - Pode ser **movida de lugar**, mas **somente quando estiver apagada**.

---

## 4. Baú Rústico (Sem Texto)

- Posicionado próximo ao braseiro, com interior oco escuro e tampa articulada.
- **Inicia com 6 fragmentos aleatórios** (mistura de madeira, carvão, trapo e ferro).
- **Só pode ser aberto com o braseiro aceso** (fecha automaticamente se o braseiro voltar a brasas).
- **Abrir / Retirar:** clicar no baú com a mão vazia abre a tampa e exibe a janela rústica sem texto. Botão Esquerdo pega o item do nicho na Mão Esquerda; Botão Direito pega na Mão Direita.
- **Guardar:** clicar no baú segurando um fragmento (com fogo aceso e vaga disponível) anima a tampa abrindo, o item entrando e a tampa fechando.
- **Upgrade:** evolui de **6 → 9 slots** (Nível 2: `Madeira + Ferro`) até **12 slots** (Nível 3: `Tábua + Placa de Ferro`, grade 4×3 e reforços pesados de ferro).

---

## 5. Carne Pendurada e Comportamento dos Ratos

- **Poste alto de carne:** carne crua pendurada bem acima do alcance dos ratos (mesmo no escuro), gotejando sobre uma poça de sangue quase preto fosca. Clicar arranca um pedaço para a mão livre.
- **Comportamento dos ratos por item:**
  - **No escuro (sem luz):** corpos invisíveis — apenas os olhos brilham.
  - **Tocha acesa:** fotofobia; ratos desviam e fogem da luz.
  - **Tocha acesa + outro item (tocha apagada / fragmento / tocha fixa apagada):** o medo da luz prevalece (os ratos fogem e não cercam); porém, se algum rato encostar em qualquer item carregado, ele o derruba no chão.
  - **Qualquer item carregado sem luz protegendo (se a luz apagar):** os ratos avançam imediatamente para cima do que estiver sendo carregado (tocha apagada, fragmento, tocha fixa apagada ou carne) e derrubam no chão ao encostar.
  - **Carne na mão:** se encostar nos ratos, cai imediatamente no chão. A diferença da carne é que, mesmo segurando **Tocha acesa + Carne**, os ratos se reúnem em volta da borda da luz tentando alcançar a carne.
  - **Carne no chão:** ratos correm, se amontoam para comer e deixam uma mancha de sangue texturizada.
  - **Fragmentos no chão:** surgem **fora das 4 bordas da câmera** em intervalos variáveis (6s–20s, limite de 7 soltos no cenário) e entram arrastados pelos ratos. Quando ratos passam por um fragmento no chão, há uma chance probabilística de movimentá-lo por uma distância curta aleatória (nunca empurrando para cima do braseiro).

---

## 6. Materiais e Combinações (Crafting)

### Materiais e Ferramentas
| Item | Origem | Uso principal |
| :--- | :--- | :--- |
| **Madeira** (`wood`) | Trazida pelos ratos / Baú | Combustível rápido no braseiro; crafting |
| **Carvão** (`coal`) | Trazido pelos ratos / Baú | Combustível duradouro no braseiro; crafting |
| **Trapo** (`cloth`) | Raro — trazido pelos ratos / Baú | Crafting de tochas, pano grosso e estopim |
| **Ferro** (`iron`) | Raro — trazido pelos ratos / Baú | Upgrade do baú, placas de ferro e lampião (*não queima*) |
| **Cabo** (`pole`) | `Madeira + Madeira` | Base de Tábua, Tocha Fixa, Vara com Carne e Gancho |
| **Tábua** (`plank`) | `Cabo + Cabo` | Upgrade do Baú Nível 3 (ou combustível forte) |
| **Placa de Ferro** (`iron_plate`) | `Ferro + Ferro` | Upgrade do Baú Nível 3, Upgrade do Braseiro, Gancho e Mini-Pira |
| **Pano Grosso** (`thick_cloth`) | `Trapo + Trapo` | Evolui Tocha Comum → Tocha Maior e Tocha Fixa → Tocha Fixa Melhorada |
| **Bloco de Carvão Denso** (`dense_coal`) | `Carvão + Carvão` | Combustível premium (1 slot no baú, altíssima duração) |
| **Estopim** (`flare_bundle`) | `Carvão + Trapo` | Arremessável longe no escuro; cria clareira brilhante temporária (~6s) |
| **Vara com Carne** (`meat_stick`) | `Cabo + Carne` | Atrai e conduz a horda por um tempo até quebrar e derrubar a carne no chão |
| **Gancho** (`hook_pole`) | `Cabo + Placa de Ferro` | Segurado em uma mão, aumenta o alcance da outra mão para puxar itens de longe |
| **Mini-Pira** (`mini_pyre`) | `Placa de Ferro + Carvão` | Pousa baixa no chão; acende com tocha acesa, afasta bem os ratos e pode ser alimentada |

### Como combinar
Segure **1 item em cada mão** e pressione **ambos os botões do mouse (`LMB + RMB`)** (você pode apertar um botão primeiro e o segundo depois no seu ritmo). Os itens se aproximam e um **loader circular rústico** preenche no cursor. Soltar qualquer botão antes de completar cancela sem derrubar os itens.

### Tabela completa de receitas
| Mão 1 | Mão 2 | Condição | Resultado |
| :--- | :--- | :--- | :--- |
| **Madeira** | **Trapo** | Em qualquer lugar | **Tocha Comum** (apagada, vai para a mão) |
| **Tocha Comum** | **Pano Grosso** | Em qualquer lugar | **Tocha Maior** (dura mais e resiste muito melhor ao vento) |
| **Tocha Maior** | **Ferro** | Em qualquer lugar | **Lampião** (imune ao vento, luz mais fraca porém estável) |
| **Madeira** | **Madeira** | Em qualquer lugar | **Cabo** (`pole`) |
| **Cabo** | **Cabo** | Em qualquer lugar | **Tábua** (`plank`) |
| **Ferro** | **Ferro** | Em qualquer lugar | **Placa de Ferro** (`iron_plate`) |
| **Trapo** | **Trapo** | Em qualquer lugar | **Pano Grosso** (`thick_cloth`) |
| **Carvão** | **Carvão** | Em qualquer lugar | **Bloco de Carvão Denso** (`dense_coal`) |
| **Carvão** | **Trapo** | Em qualquer lugar | **Estopim / Trouxa Incendiária** (`flare_bundle`) |
| **Cabo** | **Carne** | Em qualquer lugar | **Vara com Carne na ponta** (`meat_stick`) |
| **Cabo** | **Placa de Ferro** | Em qualquer lugar | **Gancho / Haste Longa** (`hook_pole`) |
| **Placa de Ferro** | **Carvão** | Em qualquer lugar | **Mini-Pira** (`mini_pyre` — pousa no chão ao soltar) |
| **Cabo** | **Tocha Comum** | Em qualquer lugar | **Tocha Fixa** (alta, luz difusa longa, movível só apagada) |
| **Tocha Fixa** *(apagada)* | **Pano Grosso** | Em qualquer lugar | **Tocha Fixa Melhorada** (mesma luz, duração ~1,85x maior) |
| **Madeira** | **Ferro** | **Sobre o Baú (Nv. 1)** | **Baú Nível 2** (`6 → 9` slots + reforços de ferro) |
| **Tábua** | **Placa de Ferro** | **Sobre o Baú (Nv. 2)** | **Baú Nível 3** (`9 → 12` slots + grade 4×3 + reforços pesados) |
| **Placa de Ferro** | **Placa de Ferro** | **Sobre o Braseiro** | **Braseiro Melhorado** (consumo -40% + leve ganho de luminosidade) |
