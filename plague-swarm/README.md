# Plague Swarm · A Horda das Sombras

Papel de parede animado e interativo em 3D isométrico inspirado nas hordas de *A Plague Tale*, construído com Three.js, piso PBR multi-camada e renderização instanciada (`InstancedMesh`) para Lively Wallpaper.

![Prévia do Plague Swarm](preview.gif)

## O que faz

- **Massa viva de ratos em 3D:** até 3.200 ratos instanciados com animação de corrida e ondulação de cauda na GPU, empilhamento vertical nas zonas de compressão e milhares de olhos brilhantes cintilando na escuridão total (onde os corpos somem completamente sem luz).
- **Piso medieval PBR multi-camada:** base de pedra mineral seamless, área heroica central com fuligem e fraturas, além de **9 zonas únicas de descoberta** espalhadas pelos quadrantes do salão para explorar com a luz.
- **Sistema de duas mãos (`LMB` e `RMB`):** com as mãos vazias o cursor é inerte; cada botão do mouse controla uma mão independente para pegar, soltar, arremessar itens ou bater a pederneira com a mão livre. Itens no cenário ganham uma aura sutil ao passar o ponteiro por cima.
- **Braseiro dinâmico:** inicia em brasas quase apagadas; acende com dois cliques rápidos (pederneira probabilística) ou passando uma tocha acesa, consome combustível de forma não-linear e pode ser alimentado com madeira, carvão, trapo, tábua ou bloco de carvão denso — além de poder ser melhorado com placas de ferro.
- **Iluminação portátil e fixa:** 3 tochas iniciais ao redor do braseiro com estados `burning → dying → out` e risco de apagar com movimento rápido, evoluindo para **Tocha Maior**, **Lampião** (imune ao vento), **Tocha Fixa** (poste alto de luz longa), **Tocha Fixa Melhorada**, **Mini-Pira** e **Estopim** arremessável.
- **Poste de carne, isca e Vara com Carne:** carne crua pendurada fora do alcance dos ratos com gotejamento de sangue escuro; na mão, atrai os ratos ao redor da borda da luz e cai se encostarem; no chão, gera frenesi de alimentação com mancha de sangue. Combinada com um cabo, forma a **Vara com Carne**, que pode ser fincada no chão para atrair a horda enquanto a base se desgasta até quebrar.
- **Baú rústico e árvore de crafting (16 receitas):** baú oco com interface diegética sem texto (camada de manipulação acima dos ratos) que evolui de 6 para 9 e 12 slots. Segurar um item em cada mão e pressionar `LMB + RMB` aciona o loader circular de combinação.

> Consulte o guia completo de controles, comportamento dos ratos e tabela de todas as 16 receitas em [MECANICAS.md](MECANICAS.md).

## Prévia local (fora do Lively)

Como o tema carrega 33 texturas PBR externas, navegadores bloqueiam a abertura direta via `file:///`. Para testar fora do Lively, execute:

- `plague-swarm/abrir-preview.bat` (duplo clique), ou
- `.\scripts\preview-plague.ps1` pelo PowerShell (pressione `F2` para abrir/recolher o painel de debug).

## Personalização no Lively

- Quantidade de ratos (`800` a `3200`) e agitação da horda
- Raio da clareira do braseiro e da tocha
- Duração média e variação de duração da tocha
- Cor do brilho dos olhos (Âmbar Brasa, Vermelho Sangue, Ouro Pálido ou Branco Espectral) e intensidade
- Tom do piso de pedra (Cinza-Calcário Frio ou Arenito Claro Seco)
- Reacender no braseiro, interação com o mouse e painel recolhido na tela

## Créditos

- Inspiração visual e mecânica de luz/enxame: *A Plague Tale* (Asobo Studio).
- Bibliotecas incluídas: Three.js (MIT) e lil-gui (MIT).
