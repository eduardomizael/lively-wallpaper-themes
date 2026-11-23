# Abyssal Garden — Tema para Lively Wallpaper

Adaptação para **Lively Wallpaper** do projeto [Abyssal Garden](https://github.com/Noniv/abyssal-garden) (licença MIT, autor original **Noniv**), preservando integralmente o visual, os shaders WGSL e a construção procedural do mundo subaquático em **WebGPU**.

## O que foi adicionado para Lively Wallpaper

- **Início direto na cena:** sem menu nem blur cobrindo a área de trabalho após o carregamento.
- **Navegação Dinâmica da Câmera (padrão):** percorre continuamente toda a rota subaquática (floresta de kelp, jardim de esponjas, gruta roxa, naufrágio, raios de luz e arcos) com deriva orgânica e olhar contemplativo suaves, sempre respeitando a colisão SDF com as rochas.
- **Configurações integradas ao Lively (`LivelyProperties.json`):**
  - **Modo de Câmera:** Navegação Dinâmica, Passeio Guiado (Rota 60s), Ponto de Vista Fixo (1–6) ou Livre (`WASD` / `QE` / Mouse).
  - **Velocidade da Câmera Automática (`10%–300%`)** e **Velocidade de Nado Livre (`30%–250%`)**.
  - **Ponto de Vista (1–6)** e **Nível de Detalhe (Alto / Médio / Baixo)**.
  - **Exibir Menu**, **Som Ambiente Subaquático** e **Estatísticas de Desempenho**.
- **Pausa automática:** suporta `livelyWallpaperPlaybackChanged` e `visibilitychange` (pausando renderização e áudio quando o wallpaper está oculto/pausado).

> **Requisito:** navegador/WebView2 com suporte a **WebGPU** (Lively Wallpaper atualizado no Windows 10/11 ou Chrome/Edge via servidor local).

## Licença

[MIT](LICENSE) — créditos originais a **Noniv** (`abyssal-garden`).
