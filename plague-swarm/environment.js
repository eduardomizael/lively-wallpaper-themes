(function (global) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Hash 2D determinístico e tileable para ruído procedural contínuo
  function hash2(ix, iy, period, seed) {
    const x = ((ix % period) + period) % period;
    const y = ((iy % period) + period) % period;
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoiseTileable(u, v, freq, seed) {
    const x = u * freq;
    const y = v * freq;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);

    const n00 = hash2(ix, iy, freq, seed);
    const n10 = hash2(ix + 1, iy, freq, seed);
    const n01 = hash2(ix, iy + 1, freq, seed);
    const n11 = hash2(ix + 1, iy + 1, freq, seed);

    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function fbmTileable(u, v, baseFreq, octaves, seed) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let freq = baseFreq;
    for (let o = 0; o < octaves; o++) {
      sum += valueNoiseTileable(u, v, freq, seed + o * 17) * amp;
      norm += amp;
      freq *= 2;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Gera Normal Map tangente real via operador Sobel a partir de um heightmap Float32Array
  function buildNormalCanvasFromHeight(heightMap, size, strength) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    const sample = (x, y) => {
      const wx = ((x % size) + size) % size;
      const wy = ((y % size) + size) % size;
      return heightMap[wy * size + wx];
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tl = sample(x - 1, y - 1);
        const t  = sample(x,     y - 1);
        const tr = sample(x + 1, y - 1);
        const l  = sample(x - 1, y);
        const r  = sample(x + 1, y);
        const bl = sample(x - 1, y + 1);
        const b  = sample(x,     y + 1);
        const br = sample(x + 1, y + 1);

        const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = dY * strength;
        let nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const idx = (y * size + x) * 4;
        data[idx]     = clampByte((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  // Cria tabela rápida de value noise tileable 2D (para gerar mapas 1024x1024 em <150ms)
  function createNoiseField(gridSize, seed) {
    const field = new Float32Array(gridSize * gridSize);
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        field[y * gridSize + x] = hash2(x, y, gridSize, seed);
      }
    }
    return field;
  }

  function sampleField(field, gridSize, u, v) {
    const x = (((u % 1) + 1) % 1) * gridSize;
    const y = (((v % 1) + 1) % 1) * gridSize;
    const ix = x | 0;
    const iy = y | 0;
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const ix1 = (ix + 1) % gridSize;
    const iy1 = (iy + 1) % gridSize;

    const r0 = iy * gridSize;
    const r1 = iy1 * gridSize;
    const n00 = field[r0 + ix];
    const n10 = field[r0 + ix1];
    const n01 = field[r1 + ix];
    const n11 = field[r1 + ix1];
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  // Gera texturas PBR realistas 1024x1024 de alvenaria medieval seca e desigual:
  // blocos de tamanhos variados, quebrados, rachados, manchados e contrastes reais de cor e rugosidade
  function createStoneTextures() {
    const size = 1024;
    const heightMap = new Float32Array(size * size);

    const diffCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    diffCanvas.width = roughCanvas.width = size;
    diffCanvas.height = roughCanvas.height = size;

    const dCtx = diffCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const dImg = dCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const dData = dImg.data;
    const rData = rImg.data;

    // Campos de ruído multi-escala pré-computados (tileable, sem emendas)
    const nfWarpX  = createNoiseField(16, 11);
    const nfWarpY  = createNoiseField(16, 29);
    const nfMacro  = createNoiseField(12, 73);
    const nfStain  = createNoiseField(24, 107);
    const nfGrain1 = createNoiseField(48, 131);
    const nfGrain2 = createNoiseField(128, 211);
    const nfMicro  = createNoiseField(256, 307);

    const rand = mulberry32(88421);

    // 5 famílias reais de pedra medieval (calcário claro, arenito ocre, ardósia fria, marrom gasto, rocha escura)
    const STONE_PALETTES = [
      [112, 108, 100], // calcário cinza-claro
      [104,  90,  72], // arenito bege/ocre
      [ 66,  70,  76], // ardósia azulada escura
      [ 86,  76,  67], // pedra marrom-acinzentada
      [ 54,  52,  51], // pedra escura desgastada
    ];

    // 10 fileiras com alturas DESIGUAIS somando exatamente 1.0 (tileable em V)
    const numRows = 10;
    const rawRowH = [];
    let sumH = 0;
    for (let r = 0; r < numRows; r++) {
      const h = 0.72 + rand() * 0.62;
      rawRowH.push(h);
      sumH += h;
    }
    const rowBounds = [0];
    let accH = 0;
    for (let r = 0; r < numRows; r++) {
      accH += rawRowH[r] / sumH;
      rowBounds.push(r === numRows - 1 ? 1.0 : accH);
    }

    // Dentro de cada fileira, 5 a 8 blocos com larguras DESIGUAIS + deslocamento irregular
    const rowsData = [];
    for (let r = 0; r < numRows; r++) {
      const numCols = 5 + Math.floor(rand() * 4); // 5..8 blocos por linha
      const rawW = [];
      let sumW = 0;
      for (let c = 0; c < numCols; c++) {
        const w = 0.55 + rand() * 1.15;
        rawW.push(w);
        sumW += w;
      }
      const colBounds = [0];
      let accW = 0;
      for (let c = 0; c < numCols; c++) {
        accW += rawW[c] / sumW;
        colBounds.push(c === numCols - 1 ? 1.0 : accW);
      }

      const blocks = [];
      for (let c = 0; c < numCols; c++) {
        const pal = STONE_PALETTES[Math.floor(rand() * STONE_PALETTES.length)];
        const shade = 0.78 + rand() * 0.44;

        // Contraste real entre blocos mais lisos/gastos por passos vs blocos bem rugosos/porosos
        const finishRoll = rand();
        let roughBase, grainAmp;
        if (finishRoll < 0.28) {
          // Bloco mais liso/desgastado (acetinado seco, NÃO molhado)
          roughBase = 0.50 + rand() * 0.14;
          grainAmp = 0.45;
        } else if (finishRoll < 0.68) {
          // Bloco médio mineral
          roughBase = 0.72 + rand() * 0.13;
          grainAmp = 0.90;
        } else {
          // Bloco bem rugoso, áspero e poroso
          roughBase = 0.87 + rand() * 0.11;
          grainAmp = 1.45;
        }

        blocks.push({
          baseH: 0.66 + (rand() - 0.5) * 0.16,
          tiltX: (rand() - 0.5) * 0.055,
          tiltY: (rand() - 0.5) * 0.055,
          r: pal[0] * shade,
          g: pal[1] * shade,
          b: pal[2] * shade,
          roughBase,
          grainAmp,
          // Rachaduras e quebras reais
          hasCrack: rand() < 0.52,
          crackAngle: (rand() - 0.5) * 2.2,
          crackOffset: (rand() - 0.5) * 0.36,
          isSplitBroken: rand() < 0.22, // bloco partido ao meio com degrau de altura
          splitStep: (rand() - 0.5) * 0.09,
          // Canto quebrado/faltando (0..3 qual canto, ou -1 nenhum)
          chippedCorner: rand() < 0.26 ? Math.floor(rand() * 4) : -1,
          chipSize: 0.16 + rand() * 0.16,
          // Manchas de sujeira/fuligem/musgo seco
          stainStrength: rand() < 0.55 ? 0.15 + rand() * 0.35 : 0.0,
          mossy: rand() < 0.25 ? 0.35 + rand() * 0.45 : 0.0,
        });
      }

      rowsData.push({
        y0: rowBounds[r],
        y1: rowBounds[r + 1],
        shift: rand(),
        colBounds,
        blocks,
      });
    }

    // Lookup rápido de linha por coordenada v
    const rowLUT = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      const v = i / size;
      let r = numRows - 1;
      for (let k = 0; k < numRows; k++) {
        if (v < rowBounds[k + 1]) {
          r = k;
          break;
        }
      }
      rowLUT[i] = r;
    }

    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;

        // Perturbação sutil e seca nas juntas (quebra linhas mecânicas sem arredondar como barro)
        const wx = (sampleField(nfWarpX, 16, u, v) - 0.5) * 0.0085 +
                   (sampleField(nfGrain1, 48, u, v) - 0.5) * 0.0038;
        const wy = (sampleField(nfWarpY, 16, u, v) - 0.5) * 0.0085 +
                   (sampleField(nfGrain1, 48, u + 0.37, v + 0.19) - 0.5) * 0.0038;

        const wu = ((u + wx) % 1 + 1) % 1;
        const wv = ((v + wy) % 1 + 1) % 1;

        const rowIdx = rowLUT[(wv * size) | 0];
        const row = rowsData[rowIdx];
        const rowH = row.y1 - row.y0;
        const localY = (wv - row.y0) / rowH;

        const su = ((wu + row.shift) % 1 + 1) % 1;
        const cBounds = row.colBounds;
        let colIdx = row.blocks.length - 1;
        for (let c = 0; c < row.blocks.length; c++) {
          if (su < cBounds[c + 1]) {
            colIdx = c;
            break;
          }
        }
        const colW = cBounds[colIdx + 1] - cBounds[colIdx];
        const localX = (su - cBounds[colIdx]) / colW;
        const block = row.blocks[colIdx];

        // Ruídos minerais secos (macro desgaste + grão de pedra + porosidade crocante)
        const macro  = sampleField(nfMacro, 12, u, v);
        const stainN = sampleField(nfStain, 24, u, v);
        const g1     = sampleField(nfGrain1, 48, u, v);
        const g2     = sampleField(nfGrain2, 128, u, v);
        const micro  = sampleField(nfMicro, 256, u, v);

        // Distância real até a junta em espaço de tile (para juntas de espessura uniforme!)
        const distX = Math.min(localX, 1.0 - localX) * colW;
        const distY = Math.min(localY, 1.0 - localY) * rowH;
        const edgeDist = Math.min(distX, distY);

        // Junta nítida e bevel CURTO/LASCADO (elimina o visual de "almofada/barro")
        const chipJitter = (g2 - 0.5) * 0.0045;
        let stoneMask = smoothstep(0.0028, 0.0068, edgeDist + chipJitter);
        const bevelMask = smoothstep(0.0055, 0.0155, edgeDist + chipJitter * 0.8);

        // Canto quebrado/faltando expondo argamassa e cascalho
        let brokenHole = 0.0;
        if (block.chippedCorner >= 0) {
          const cx = (block.chippedCorner === 0 || block.chippedCorner === 2) ? localX : (1.0 - localX);
          const cy = (block.chippedCorner < 2) ? localY : (1.0 - localY);
          const cornerMetric = cx * 0.85 + cy * 0.85 + (g1 - 0.5) * 0.14 + (g2 - 0.5) * 0.06;
          if (cornerMetric < block.chipSize) {
            brokenHole = 1.0 - smoothstep(block.chipSize - 0.045, block.chipSize, cornerMetric);
            stoneMask *= (1.0 - brokenHole);
          }
        }

        // Rachaduras e fraturas que partem o bloco
        let crackMask = 0.0;
        let splitSide = 0.0;
        if (block.hasCrack || block.isSplitBroken) {
          const lx = localX - 0.5;
          const ly = localY - 0.5;
          const signedLine =
            lx * Math.cos(block.crackAngle) +
            ly * Math.sin(block.crackAngle) +
            block.crackOffset +
            (g1 - 0.5) * 0.22 +
            (g2 - 0.5) * 0.08;
          const crackDist = Math.abs(signedLine);
          const crackW = block.isSplitBroken ? 0.028 : 0.016;
          crackMask = (1.0 - smoothstep(crackW * 0.35, crackW, crackDist)) * stoneMask;
          if (block.isSplitBroken) {
            splitSide = signedLine > 0 ? block.splitStep : -block.splitStep;
          }
        }

        // Topo plano/mineral da rocha + micro-porosidade seca (nada de ondas moles!)
        const rockGrain =
          ((g1 - 0.5) * 0.042 + (g2 - 0.5) * 0.032 + (micro - 0.5) * 0.024) * block.grainAmp;
        const flatTopH =
          block.baseH +
          splitSide +
          (localX - 0.5) * block.tiltX +
          (localY - 0.5) * block.tiltY +
          rockGrain;

        // Argamassa/cascalho fundo nas juntas e cantos quebrados
        const mortarH = 0.16 + g2 * 0.08 + micro * 0.06;
        let h = mortarH + (flatTopH - mortarH) * (0.35 * stoneMask + 0.65 * bevelMask * stoneMask);
        h -= crackMask * (block.isSplitBroken ? 0.36 : 0.24);
        heightMap[py * size + px] = h;

        // Oclusão Ambiental (AO) concentrada nas fendas, quebras e rachaduras
        const edgeAO = 0.36 + 0.64 * smoothstep(0.004, 0.018, edgeDist);
        const ao = edgeAO * (1.0 - crackMask * 0.78) * (1.0 - brokenHole * 0.48);

        // Coloração mineral rica e variada por bloco + veios + manchas secas
        const mineralVar = 0.86 + macro * 0.18 + (g1 - 0.5) * 0.14 + (micro - 0.5) * 0.12;
        let rCol = block.r * mineralVar;
        let gCol = block.g * mineralVar;
        let bCol = block.b * mineralVar;

        // Manchas irregulares de sujeira/fuligem mineral em parte dos blocos
        if (block.stainStrength > 0.01) {
          const spot = smoothstep(0.42, 0.78, stainN * 0.75 + g1 * 0.25) * block.stainStrength;
          rCol *= (1.0 - spot * 0.55);
          gCol *= (1.0 - spot * 0.58);
          bCol *= (1.0 - spot * 0.60);
        }

        // Leve musgo seco/líquen terroso perto das juntas em alguns blocos
        if (block.mossy > 0.01) {
          const edgeProximity = 1.0 - smoothstep(0.006, 0.032, edgeDist);
          const moss = edgeProximity * smoothstep(0.40, 0.74, stainN) * block.mossy;
          rCol = rCol * (1.0 - moss) + 46 * moss;
          gCol = gCol * (1.0 - moss) + 52 * moss;
          bCol = bCol * (1.0 - moss) + 34 * moss;
        }

        // Argamassa escura e granulada com pequenos grãos de areia/cascalho
        const gravel = 18 + g2 * 16 + micro * 12;
        const mortarR = gravel * 1.08;
        const mortarG = gravel * 1.00;
        const mortarB = gravel * 0.88;

        rCol = mortarR + (rCol - mortarR) * stoneMask;
        gCol = mortarG + (gCol - mortarG) * stoneMask;
        bCol = mortarB + (bCol - mortarB) * stoneMask;

        // Escurecimento mineral dentro das rachaduras
        rCol *= ao;
        gCol *= ao;
        bCol *= ao;

        // Rugosidade SECA e variada por bloco (blocos lisos ~0.52 vs blocos ásperos ~0.95; juntas ~0.97)
        let rough = block.roughBase + (g2 - 0.5) * 0.14 + (micro - 0.5) * 0.08;
        // Rachaduras e bordas lascadas são sempre bem foscas/ásperas
        rough = Math.max(rough, 0.88 * crackMask);
        rough = 0.97 + (rough - 0.97) * stoneMask;
        rough = Math.max(0.46, Math.min(0.99, rough));

        const idx = (py * size + px) * 4;
        dData[idx]     = clampByte(rCol);
        dData[idx + 1] = clampByte(gCol);
        dData[idx + 2] = clampByte(bCol);
        dData[idx + 3] = 255;

        const rByte = clampByte(rough * 255);
        rData[idx] = rData[idx + 1] = rData[idx + 2] = rByte;
        rData[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Normal map nítido mas calibrado para rocha seca (sem estourar especular como barro)
    const normalCanvas = buildNormalCanvasFromHeight(heightMap, size, 2.5);

    const makeTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      // Cada tile 1024x1024 cobre 13x13 unidades no mundo (zero repetição perceptível na clareira!)
      tex.repeat.set(10, 10);
      tex.anisotropy = 8;
      if (isColor && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      return tex;
    };

    return {
      map: makeTex(diffCanvas, true),
      normalMap: makeTex(normalCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
    };
  }

  // Gera textura procedural de ferro forjado martelado e oxidado para o braseiro
  function createForgedIronTextures() {
    const size = 256;
    const heightMap = new Float32Array(size * size);
    const diffCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    diffCanvas.width = roughCanvas.width = size;
    diffCanvas.height = roughCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const dImg = dCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;
        const hammer = fbmTileable(u, v, 10, 3, 501);
        const pits = valueNoiseTileable(u, v, 32, 617);
        const rust = smoothstep(0.58, 0.78, fbmTileable(u, v, 6, 3, 733));

        heightMap[py * size + px] = hammer * 0.75 + pits * 0.25;

        const base = 24 + hammer * 24;
        const r = base + rust * 42;
        const g = base * 0.96 + rust * 16;
        const b = base * 1.02 + rust * 4;
        const rough = 0.42 + (1.0 - hammer) * 0.26 + rust * 0.30;

        const idx = (py * size + px) * 4;
        dImg.data[idx]     = clampByte(r);
        dImg.data[idx + 1] = clampByte(g);
        dImg.data[idx + 2] = clampByte(b);
        dImg.data[idx + 3] = 255;

        const rb = clampByte(Math.min(0.95, rough) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rb;
        rImg.data[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    const normalCanvas = buildNormalCanvasFromHeight(heightMap, size, 2.4);

    const makeTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    return {
      map: makeTex(diffCanvas, true),
      normalMap: makeTex(normalCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
    };
  }

  function createStoneFloor(scene) {
    const textures = createStoneTextures();
    const geom = new THREE.PlaneGeometry(130, 130, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: textures.map,
      normalMap: textures.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: textures.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(geom, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
    return floor;
  }

  // Shader de fogo realista com domain warping fBm (chama orgânica, sem aspecto geométrico)
  function createFlameMaterial(seedOffset) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
        uSeed: { value: seedOffset || 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uSeed;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float h = clamp(uv.y, 0.0, 1.0);
          float sway = sin(uTime * 6.8 + h * 5.2 + uSeed) * 0.14 * h * h;
          float swayZ = cos(uTime * 5.4 + h * 4.3 + uSeed * 1.7) * 0.10 * h * h;
          pos.x += sway;
          pos.z += swayZ;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        uniform float uSeed;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv;
          float x = (uv.x - 0.5) * 2.0;
          float y = uv.y;

          // Domain warping para línguas de fogo turbulentas e orgânicas
          vec2 q = vec2(
            fbm(vec2(x * 2.2 + uSeed, y * 2.8 - uTime * 3.4)),
            fbm(vec2(x * 2.6 - uSeed * 0.7, y * 3.4 - uTime * 4.6))
          );
          float n = fbm(vec2(x * 3.0 + q.x * 1.4, y * 4.2 - uTime * 5.2 + q.y * 0.8));

          float widthProfile = mix(0.88, 0.04, pow(y, 0.78));
          float lateral = 1.0 - abs(x + (q.x - 0.5) * 0.85 * y) / max(0.04, widthProfile);
          float vertical = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.32, 0.98, y + (n - 0.45) * 0.48));

          float flame = clamp(lateral * vertical * (0.75 + n * 0.85), 0.0, 1.0);
          // Línguas separadas nas pontas
          flame *= smoothstep(0.12, 0.48, n + (1.0 - y) * 0.42);

          float core = smoothstep(0.45, 0.92, flame) * (1.0 - y * 0.62);

          vec3 colTip  = vec3(0.72, 0.10, 0.01);
          vec3 colMid  = vec3(1.0, 0.42, 0.06);
          vec3 colCore = vec3(1.0, 0.94, 0.68);

          vec3 col = mix(colTip, colMid, smoothstep(0.06, 0.52, flame));
          col = mix(col, colCore, core);

          float alpha = smoothstep(0.05, 0.42, flame) * uIntensity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.15 + core * 0.65), alpha * 0.88);
        }
      `,
    });
  }

  function createGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 224, 160, 1.0)');
    g.addColorStop(0.25, 'rgba(255, 122, 34, 0.62)');
    g.addColorStop(0.6, 'rgba(200, 48, 8, 0.16)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Mancha de cinzas/fuligem sob o braseiro para ancorá-lo fisicamente nas pedras
  function createSootDecalTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0, 'rgba(6, 5, 5, 0.86)');
    g.addColorStop(0.45, 'rgba(12, 9, 8, 0.52)');
    g.addColorStop(0.78, 'rgba(18, 14, 12, 0.16)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createBrazier(scene, position) {
    const group = new THREE.Group();
    group.position.copy(position);

    const ironTex = createForgedIronTextures();
    const ironMat = new THREE.MeshStandardMaterial({
      map: ironTex.map,
      normalMap: ironTex.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: ironTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.82,
    });

    // Mancha de fuligem e sombra de contato sob o braseiro
    const sootMat = new THREE.MeshBasicMaterial({
      map: createSootDecalTexture(),
      transparent: true,
      depthWrite: false,
    });
    const sootDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), sootMat);
    sootDisc.rotation.x = -Math.PI / 2;
    sootDisc.position.y = 0.012;
    group.add(sootDisc);

    // Base / anel inferior
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 20), ironMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.06;
    baseRing.castShadow = true;
    baseRing.receiveShadow = true;
    group.add(baseRing);

    // 4 pernas de ferro forjado com pés rebitados
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.065, 0.76, 7), ironMat);
      leg.position.set(Math.cos(ang) * 0.52, 0.37, Math.sin(ang) * 0.52);
      leg.rotation.z = Math.cos(ang) * 0.24;
      leg.rotation.x = -Math.sin(ang) * 0.24;
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    }

    // Bacia inferior
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.42, 0.30, 14), ironMat);
    bowl.position.y = 0.59;
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    group.add(bowl);

    // Anéis da cesta de ferro (grades que projetam sombras reais nas pedras)
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.048, 8, 22), ironMat);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 0.85;
    midRing.castShadow = true;
    group.add(midRing);

    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.056, 8, 22), ironMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 1.13;
    topRing.castShadow = true;
    group.add(topRing);

    // Hastes verticais da cesta
    const barCount = 10;
    for (let i = 0; i < barCount; i++) {
      const ang = (i / barCount) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.032, 0.58, 6), ironMat);
      bar.position.set(Math.cos(ang) * 0.76, 0.87, Math.sin(ang) * 0.76);
      bar.rotation.z = -Math.cos(ang) * 0.30;
      bar.rotation.x = Math.sin(ang) * 0.30;
      bar.castShadow = true;
      group.add(bar);
    }

    // Shader de carvão/madeira carbonizada com fissuras incandescentes realistas
    const coalMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vLocal;
        varying vec3 vNormal;
        void main() {
          vLocal = position;
          vNormal = normalize(normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vLocal;
        varying vec3 vNormal;
        uniform float uTime;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          float n1 = noise3(vLocal * 9.0);
          float n2 = noise3(vLocal * 21.0 + vec3(0.0, uTime * 0.35, 0.0));
          float pulse = 0.72 + 0.28 * sin(uTime * 3.4 + vLocal.x * 8.0 + vLocal.z * 7.0);

          // Fissuras brilhantes entre crostas de carvão preto
          float crack = smoothstep(0.42, 0.76, n1 * 0.65 + n2 * 0.35);
          float heat = clamp(crack * pulse * (0.7 + 0.5 * (1.0 - max(0.0, vNormal.y))), 0.0, 1.0);

          vec3 ashCol = vec3(0.055, 0.045, 0.042);
          vec3 redCol = vec3(0.95, 0.16, 0.015);
          vec3 hotCol = vec3(1.0, 0.82, 0.28);

          vec3 col = mix(ashCol, redCol, smoothstep(0.18, 0.62, heat));
          col = mix(col, hotCol, smoothstep(0.60, 0.96, heat));
          gl_FragColor = vec4(col * (1.0 + heat * 0.65), 1.0);
        }
      `,
    });

    // Base de brasas + 12 pedaços irregulares de carvão/lenha 3D empilhados
    const emberBed = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), coalMat);
    emberBed.scale.set(1.05, 0.45, 1.05);
    emberBed.position.y = 0.84;
    group.add(emberBed);

    const coalRand = mulberry32(9021);
    const chunkGeom = new THREE.DodecahedronGeometry(0.17, 0);
    for (let c = 0; c < 12; c++) {
      const ang = (c / 12) * Math.PI * 2 + coalRand() * 0.4;
      const rad = 0.14 + coalRand() * 0.42;
      const chunk = new THREE.Mesh(chunkGeom, coalMat);
      chunk.position.set(
        Math.cos(ang) * rad,
        0.92 + (1.0 - rad) * 0.24 + (coalRand() - 0.5) * 0.08,
        Math.sin(ang) * rad
      );
      chunk.rotation.set(coalRand() * 3.14, coalRand() * 3.14, coalRand() * 3.14);
      chunk.scale.set(0.8 + coalRand() * 0.9, 0.6 + coalRand() * 0.6, 0.9 + coalRand() * 1.1);
      group.add(chunk);
    }

    // Chamas multi-camada com domain warping
    const flameMats = [];
    const flamePlaneGeom = new THREE.PlaneGeometry(1.55, 2.25, 5, 10);
    flamePlaneGeom.translate(0, 1.04, 0);

    for (let i = 0; i < 4; i++) {
      const fm = createFlameMaterial(i * 2.37);
      flameMats.push(fm);
      const mesh = new THREE.Mesh(flamePlaneGeom, fm);
      mesh.rotation.y = (i / 4) * Math.PI;
      mesh.position.y = 0.88;
      group.add(mesh);
    }

    // Halo de brilho suave
    const glowTex = createGlowTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8632,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, 1.48, 0);
    glowSprite.scale.set(4.8, 4.8, 1);
    group.add(glowSprite);

    // Brilho sutil de brasas refletidas no chão sob o braseiro
    const groundGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xff5214,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), groundGlowMat);
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = 0.02;
    group.add(groundGlow);

    // Partículas de brasas/faíscas subindo do braseiro
    const sparkCount = 56;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSeed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sparkSeed[i] = Math.random();
    }
    const sparkGeom = new THREE.BufferGeometry();
    sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeom.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeed, 1));

    const sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vLife;
        void main() {
          float life = fract(aSeed + uTime * (0.22 + fract(aSeed * 7.13) * 0.22));
          vLife = life;
          float angle = aSeed * 6.28318 + uTime * (0.85 + fract(aSeed * 3.7) * 0.9) + life * 2.8;
          float radius = (0.14 + fract(aSeed * 13.7) * 0.56) * (1.0 + life * 1.55);
          vec3 p = vec3(
            cos(angle) * radius,
            0.96 + life * 4.8,
            sin(angle) * radius
          );
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (3.2 + fract(aSeed * 5.1) * 3.4) * (1.0 - life * 0.65) * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.04, d);
          vec3 col = mix(vec3(1.0, 0.88, 0.45), vec3(1.0, 0.26, 0.03), vLife);
          float alpha = core * smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.62, 1.0, vLife));
          gl_FragColor = vec4(col, alpha * 0.95);
        }
      `,
    });
    const sparks = new THREE.Points(sparkGeom, sparkMat);
    group.add(sparks);

    // Fumaça escura sutil iluminada por baixo pelo fogo
    const smokeCount = 16;
    const smokePos = new Float32Array(smokeCount * 3);
    const smokeSeed = new Float32Array(smokeCount);
    for (let i = 0; i < smokeCount; i++) smokeSeed[i] = i / smokeCount;
    const smokeGeom = new THREE.BufferGeometry();
    smokeGeom.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
    smokeGeom.setAttribute('aSeed', new THREE.BufferAttribute(smokeSeed, 1));

    const smokeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vLife;
        void main() {
          float life = fract(aSeed + uTime * 0.14);
          vLife = life;
          float ang = aSeed * 6.28318 + uTime * 0.35 + life * 1.6;
          float rad = 0.22 + life * 0.95;
          vec3 p = vec3(
            cos(ang) * rad,
            1.75 + life * 4.4,
            sin(ang) * rad
          );
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (28.0 + life * 46.0) * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float puff = pow(1.0 - d * 2.0, 2.2);
          // Iluminação quente na base da fumaça que esfria conforme sobe
          vec3 col = mix(vec3(0.26, 0.11, 0.05), vec3(0.05, 0.045, 0.055), smoothstep(0.0, 0.55, vLife));
          float alpha = puff * smoothstep(0.0, 0.22, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife)) * 0.24;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const smoke = new THREE.Points(smokeGeom, smokeMat);
    group.add(smoke);

    // Luz principal do braseiro com SOMBRAS REAIS das hastes/pernas nas pedras!
    const light = new THREE.PointLight(0xff7b28, 56, 28, 1.5);
    light.position.set(position.x, 1.85, position.z);
    light.castShadow = true;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    light.shadow.camera.near = 0.35;
    light.shadow.camera.far = 20;
    light.shadow.bias = -0.0025;
    scene.add(light);

    // Segunda luz rasa quente para destacar o relevo das fendas das pedras
    const lowLight = new THREE.PointLight(0xff4c12, 20, 16, 1.7);
    lowLight.position.set(position.x, 0.65, position.z);
    scene.add(lowLight);

    scene.add(group);

    return {
      group,
      position: position.clone(),
      light,
      lowLight,
      glowTex,
      currentFlicker: 1.0,
      setPixelRatio(dpr) {
        sparkMat.uniforms.uPixelRatio.value = dpr;
        smokeMat.uniforms.uPixelRatio.value = dpr;
      },
      update(time, radiusScale) {
        const flicker =
          1.0 +
          Math.sin(time * 7.3) * 0.055 +
          Math.sin(time * 13.7 + 1.2) * 0.035 +
          Math.sin(time * 23.1 + 2.7) * 0.02;
        this.currentFlicker = flicker;

        coalMat.uniforms.uTime.value = time;
        sparkMat.uniforms.uTime.value = time;
        smokeMat.uniforms.uTime.value = time;
        for (let i = 0; i < flameMats.length; i++) {
          flameMats[i].uniforms.uTime.value = time;
          flameMats[i].uniforms.uIntensity.value = 0.92 + (flicker - 1.0) * 1.5;
        }

        const rScale = radiusScale || 1.0;
        light.intensity = 56 * flicker * (0.8 + 0.2 * rScale);
        light.distance = 28 * rScale;
        light.position.x = position.x + Math.sin(time * 6.1) * 0.07;
        light.position.z = position.z + Math.cos(time * 5.3) * 0.07;

        lowLight.intensity = 20 * flicker;
        lowLight.distance = 16 * rScale;

        glowSprite.scale.set(4.8 * flicker, 4.8 * flicker, 1);
        glowMat.opacity = 0.52 + (flicker - 1.0) * 0.75;
      },
    };
  }

  global.PlagueEnv = {
    createStoneFloor,
    createBrazier,
    createFlameMaterial,
    createGlowTexture,
  };
})(window);
