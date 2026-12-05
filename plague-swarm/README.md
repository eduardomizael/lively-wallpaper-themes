# Plague Swarm · A Horda das Sombras

Papel de parede animado em 3D isométrico inspirado nas hordas de *A Plague Tale*, construído com Three.js e renderização instanciada (`InstancedMesh`) para Lively Wallpaper.

## O que faz

- **Massa viva de ratos em 3D:** até 3.200 ratos instanciados com animação de corrida e ondulação de cauda na GPU, empilhamento vertical nas zonas de compressão e milhares de pares de olhos brilhantes cintilando na escuridão.
- **Braseiro medieval fixo:** um braseiro de ferro forjado com brasas incandescentes, chamas procedurais e faíscas mantém uma clareira permanente sobre o chão de pedras, cercada por uma "parede viva" de ratos.
- **Tocha no cursor + mecânica de pederneira:**
  - Mover o mouse carrega uma tocha que afasta os ratos abrindo caminho e deixando a massa se fechar imediatamente atrás da luz.
  - O fogo da tocha **se apaga gradualmente com o tempo**, tremulando nos instantes finais até a escuridão tomar conta do cursor.
  - **1 clique:** simula a pederneira batendo e falhando (rajada curta de faíscas e micro-flash de luz).
  - **2 cliques (duplo clique):** a pederneira acende a tocha com carga total, afastando a horda ao redor.
  - Passar o cursor pelo braseiro também reacende a tocha (opcional nas configurações).

## Personalização no Lively

- Quantidade de ratos (`800` a `3200`)
- Agitação da horda
- Raio da clareira do braseiro e da tocha
- Duração da tocha em segundos
- Cor do brilho dos olhos (Âmbar Brasa, Vermelho Sangue, Ouro Pálido ou Branco Espectral) e intensidade
- Reacender no braseiro, interação com o mouse e painel recolhido

## Créditos

- Inspiração visual e mecânica de luz/enxame: *A Plague Tale* (Asobo Studio).
- Bibliotecas incluídas: Three.js (MIT) e lil-gui (MIT).
