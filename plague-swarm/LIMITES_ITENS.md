# Plague Swarm · Limites e Quantidades de Itens no Cenário

Guia de referência rápida com todas as quantidades iniciais, limites simultâneos e locais exatos no código para modificar cada parâmetro do cenário.

> **Nota sobre o build:** este arquivo é apenas para consulta durante o desenvolvimento e não é incluído no pacote `dist/` definido em `catalogo.json`.

---

## 1. Iluminação e Fogo

| Item | Inicial | Máximo simultâneo | Comportamento ao atingir o limite | Onde modificar |
| :--- | :---: | :---: | :--- | :--- |
| **Tochas portáteis** *(Comum / Maior / Lampião)* | `3` | `7` | `createCraftedTorchInHand` retorna `null` até uma tocha ser consumida (ex.: ao virar Tocha Fixa). | **Iniciais:** `torch.js` (`initialSpawns`, linhas 393–397; loop `id < 3`, linhas 568–570)<br>**Máximo:** `torch.js` (`torches.length < 7`, linha 744) |
| **Tochas Fixas altas** *(Tier 1 / Tier 2)* | `0` | `6` | Recicla a instância mais antiga via cursor circular (`fixedTorchCursor`). | `props.js` (`MAX_FIXED_TORCHES = 6`, linha 762) |
| **Mini-Piras** | `0` | `4` | Recicla a instância mais antiga via cursor circular (`pyreCursor`). | `props.js` (`MAX_PYRES = 4`, linha 683) |
| **Estopins / Flares ativos no chão** | `0` | `4` | Recicla o flare mais antigo (`flareCursor`). Cada um dura `5.5s–8.0s`. | **Limite:** `props.js` (`MAX_FLARES = 4`, linha 628)<br>**Duração:** `props.js` (`triggerFlareAt`, linha 671) |
| **Partículas de faíscas / brasas (tochas)** | — | `220` | Pool circular (`sparkCursor`) sobrescreve as partículas mais antigas. | `torch.js` (`MAX_SPARKS = 220`, linha 309) |

> **Atenção ao aumentar luzes:** cada Tocha Portátil, Tocha Fixa, Mini-Pira e Estopim cria uma `THREE.PointLight` própria na cena. Aumentar muito esses limites eleva o custo de shaders de iluminação no WebGL.

---

## 2. Fragmentos, Materiais e Itens Fabricados *(Pool Compartilhado)*

Os materiais brutos (**Madeira**, **Carvão**, **Trapo**, **Ferro**) e itens fabricados (**Cabo**, **Tábua**, **Placa de Ferro**, **Pano Grosso**, **Carvão Denso**, **Estopim** antes de explodir e **Vara com Carne** na mão ou fincada) compartilham o mesmo pool físico `fragments`.

| Parâmetro | Valor atual | Descrição | Onde modificar |
| :--- | :---: | :--- | :--- |
| **Pool físico total no mundo** | `16` | Soma de chão + entrando + arremessados + nas mãos + Varas com Carne fincadas. Se encher, recicla o item no chão mais distante do braseiro. | `props.js` (`MAX_FRAGMENTS = 16`, linha 868) |
| **Máximo trazido pelos ratos** | `7` | Teto de itens soltos/entrando/arremessados para o spawner automático das bordas. | `props.js` (`MAX_SCENARIO_FRAGMENTS = 7`, linha 1025) |
| **Fragmentos iniciais no chão** | `3` | Posicionados no escuro ao redor do braseiro na inicialização. | `props.js` (loop `k < 3`, linhas 1121–1127) |
| **Intervalo de spawn pelas bordas** | `6s–20s` | Tempo variável entre a chegada de novos fragmentos trazidos pelos ratos. | `props.js` (`rollNextSpawnDelay`, linhas 1115–1117; timer inicial na linha 1129) |
| **Probabilidades de spawn natural** | Madeira `38%`<br>Carvão `34%`<br>Trapo `15%`<br>Ferro `13%` | Distribuição sorteada ao gerar fragmentos pelas bordas. | `props.js` (`rollFragmentType`, linhas 750–756) |

---

## 3. Baú (Armazenamento)

Os itens guardados no baú **não** ocupam slots do pool físico `fragments` enquanto estão armazenados.

| Parâmetro | Valor atual | Descrição | Onde modificar |
| :--- | :---: | :--- | :--- |
| **Slots iniciais (Nível 0)** | `6` | Começa preenchido com 1 madeira, 1 carvão, 1 trapo, 1 ferro + 2 aleatórios (madeira/carvão). | `props.js` (`chestSlots`, linhas 430–437) |
| **Slots por upgrade** | `+3` por nível (`6 → 9 → 12`) | Nível 1 (`Madeira + Ferro`): `9` slots.<br>Nível 2 (`Tábua + Placa de Ferro`): `12` slots. | **Lógica de slots e limite de níveis:** `props.js` (`chestLevel`, linha 446; `canUpgradeChest` e `upgradeChest`, linhas 1150–1167)<br>**Layout CSS (tier-2):** `app.js` (`slots.length > 9`, linha 322) e `style.css` |
| **Total máximo de fragmentos (mundo + baú)** | `28` | `16` no pool físico do mundo + `12` guardados no baú Nível 2. | Decorrente de `MAX_FRAGMENTS` + capacidade máxima de `chestSlots`. |

---

## 4. Carne (Iscas) e Manchas de Sangue

| Item | Inicial | Máximo simultâneo | Comportamento ao atingir o limite | Onde modificar |
| :--- | :---: | :---: | :--- | :--- |
| **Iscas de carne no chão / ar** | `0` | `6` | Recicla a isca mais antiga (`baitCursor`). | `bait.js` (`MAX_BAITS = 6`, linha 335) |
| **Carne nas mãos** | `0` | `2` | 1 na mão esquerda + 1 na mão direita (o poste fornece carne infinita). | `bait.js` (`handMeatMeshes` e `holding`, linhas 319–322 e 439) |
| **Manchas de sangue no piso** | `0` *(+1 poça fixa)* | `12` | Recicla a mancha mais antiga (`stainCursor`); começam a esmaecer após `55s`. | **Limite:** `bait.js` (`MAX_STAINS = 12`, linha 336)<br>**Tempo para sumir:** `bait.js` (`st.age > 55.0`, linha 597) |

---

## 5. Ratos e Estruturas Fixas

| Elemento | Padrão / Inicial | Limite | Onde modificar |
| :--- | :---: | :---: | :--- |
| **Ratos na horda** | `2200` | `800` a `3200` | Para alterar o teto de ratos, atualize todos os pontos abaixo:<br>1. `rats.js` (`MAX_RATS = 3200`, linha 4)<br>2. `app.js` (`params.ratCount`, linha 10; slider GUI, linha 1062; `livelyPropertyListener`, linha 1178)<br>3. `LivelyProperties.json` (`ratCount.min` / `max` / `value`, linhas 2–9) |
| **Braseiro / Baú / Poste de carne** | `1` cada | `1` cada | Instâncias únicas criadas em `app.js` (linhas 95 e 104), `environment.js` (`createBrazier`) e `props.js` (`createSceneProps`). |
| **Mãos do jogador** | `2` | `2` | Fixo em `'left'` e `'right'` (LMB / RMB) em `app.js`, `torch.js`, `bait.js` e `props.js`. |
