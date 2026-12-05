# Plague Swarm · A Horda das Sombras

Papel de parede animado em 3D isométrico inspirado nas hordas de *A Plague Tale*, construído com Three.js e renderização instanciada (`InstancedMesh`) para Lively Wallpaper.

## O que faz

- **Massa viva de ratos em 3D:** até 3.200 ratos instanciados com animação de corrida e ondulação de cauda na GPU, empilhamento vertical nas zonas de compressão e milhares de pares de olhos brilhantes cintilando na escuridão.
- **Piso medieval PBR multi-camada:** base de pedra mineral seamless com micro-detalhe em coordenadas de mundo, área heroica central com fuligem, fraturas e marca contínua de arrasto, além de **9 zonas únicas de descoberta** (blocos quebrados, estilhaçados, porosos e erosões) espalhadas por todos os quadrantes do salão para explorar com a tocha.
- **Braseiro medieval fixo:** um braseiro de ferro forjado com brasas incandescentes, chamas procedurais, fumaça e sombras reais mantém uma clareira permanente onde os ratos desviam ao encontrar a luz.
- **Duas ferramentas interativas no cursor (teclas `1` e `2`):**
  - **Ferramenta `1` — Tocha Improvisada + Pederneira:** galho rústico com trapo chamuscado e fogo envolvendo a ponta; afasta os ratos ao passar e se apaga gradualmente com o tempo. **1 clique** bate a pederneira falhando (faíscas); **2 cliques** acendem a tocha (passar pelo braseiro também reacende).
  - **Ferramenta `2` — Pedaço de Carne (Isca):** cursor muda para um pedaço de carne crua/meio podre; ao clicar, joga a carne no chão e os ratos correm em frenesi se amontoando em pilha para devorá-la, dissipando-se depois e deixando uma mancha realista de sangue coagulado no piso.

## Personalização no Lively

- Quantidade de ratos (`800` a `3200`)
- Agitação da horda
- Raio da clareira do braseiro e da tocha
- Duração da tocha em segundos
- Cor do brilho dos olhos (Âmbar Brasa, Vermelho Sangue, Ouro Pálido ou Branco Espectral) e intensidade
- Tom do piso de pedra (Cinza-Calcário Frio ou Arenito Claro Seco)
- Ferramenta ativa (`1` Tocha / `2` Pedaço de Carne), reacender no braseiro, interação com o mouse e painel recolhido

## Créditos

- Inspiração visual e mecânica de luz/enxame: *A Plague Tale* (Asobo Studio).
- Bibliotecas incluídas: Three.js (MIT) e lil-gui (MIT).
