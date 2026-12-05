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

  // Distância celular Worley/Voronoi tileable para micro-clivagem angular de rocha (elimina aspecto de barro)
  function createVoronoiRockField(cells, seed) {
    const ptsX = new Float32Array(cells * cells);
    const ptsY = new Float32Array(cells * cells);
    const rand = mulberry32(seed);
    for (let i = 0; i < cells * cells; i++) {
      ptsX[i] = rand();
      ptsY[i] = rand();
    }
    return { cells, ptsX, ptsY };
  }

  const _voronoiOut = { d1: 0, edge: 0, id: 0 };

  function sampleVoronoiEdge(vf, u, v, out) {
    const n = vf.cells;
    const x = (((u % 1) + 1) % 1) * n;
    const y = (((v % 1) + 1) % 1) * n;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let d1Sq = 81.0;
    let d2Sq = 81.0;
    let bestId = 0;

    for (let dy = -1; dy <= 1; dy++) {
      const cy = ((iy + dy) % n + n) % n;
      const rowOff = cy * n;
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ((ix + dx) % n + n) % n;
        const idx = rowOff + cx;
        const px = (ix + dx) + vf.ptsX[idx];
        const py = (iy + dy) + vf.ptsY[idx];
        const ddx = x - px;
        const ddy = y - py;
        const distSq = ddx * ddx + ddy * ddy;
        if (distSq < d1Sq) {
          d2Sq = d1Sq;
          d1Sq = distSq;
          bestId = idx;
        } else if (distSq < d2Sq) {
          d2Sq = distSq;
        }
      }
    }
    const d1 = Math.sqrt(d1Sq);
    const d2 = Math.sqrt(d2Sq);
    const res = out || _voronoiOut;
    res.d1 = d1;
    res.edge = d2 - d1;
    res.id = bestId;
    return res;
  }

  // Gera textura PURAMENTE MINERAL de rocha seca cortada (clivagem Voronoi + poros finos, zero aspecto de barro)
  function createDryRockTextures() {
    const size = 512;
    const heightMap = new Float32Array(size * size);
    const diffCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    diffCanvas.width = roughCanvas.width = size;
    diffCanvas.height = roughCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const dImg = dCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    const vorMacro = createVoronoiRockField(10, 4111);
    const vorMicro = createVoronoiRockField(28, 7219);
    const nfGrit1  = createNoiseField(64, 1901);
    const nfGrit2  = createNoiseField(192, 3313);
    const nfPores  = createNoiseField(256, 5507);

    // Alturas planas por faceta de rocha (clivagem mineral real)
    const facetH = new Float32Array(100);
    const fRand = mulberry32(9917);
    for (let i = 0; i < 100; i++) facetH[i] = fRand();

    const vmOut = { d1: 0, edge: 0, id: 0 };
    const vsOut = { d1: 0, edge: 0, id: 0 };

    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;

        const vm = sampleVoronoiEdge(vorMacro, u, v, vmOut);
        const vs = sampleVoronoiEdge(vorMicro, u, v, vsOut);
        const g1 = sampleField(nfGrit1, 64, u, v);
        const g2 = sampleField(nfGrit2, 192, u, v);
        const p  = sampleField(nfPores, 256, u, v);

        // Facetas planas minerais + linhas secas de clivagem + micro-porosidade
        const planeH = facetH[vm.id % 100] * 0.28;
        const microFacet = smoothstep(0.0, 0.14, vs.edge) * 0.18;
        const pores = p < 0.16 ? -(0.16 - p) * 1.45 : 0.0;
        const grit = (g1 - 0.5) * 0.16 + (g2 - 0.5) * 0.14;

        const h = 0.5 + planeH + microFacet + grit + pores;
        heightMap[py * size + px] = h;

        // Albedo neutro de alta frequência (multiplicado pela cor de vértice de cada pedra!)
        const lum = 202 + (planeH - 0.14) * 52 + (g1 - 0.5) * 28 + (g2 - 0.5) * 24 + pores * 95;
        const idx = (py * size + px) * 4;
        dImg.data[idx]     = clampByte(lum);
        dImg.data[idx + 1] = clampByte(lum * 0.99);
        dImg.data[idx + 2] = clampByte(lum * 0.98);
        dImg.data[idx + 3] = 255;

        // Rugosidade mineral seca (0.62..0.97, mais áspera nos poros e arestas de clivagem)
        let rough = 0.76 + (1.0 - smoothstep(0.0, 0.16, vm.edge)) * 0.12 + (g2 - 0.5) * 0.14 - pores * 0.25;
        rough = Math.max(0.58, Math.min(0.98, rough));
        const rb = clampByte(rough * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rb;
        rImg.data[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    const normalCanvas = buildNormalCanvasFromHeight(heightMap, size, 1.55);

    const makeTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    return {
      map: makeTex(diffCanvas, true),
      normalMap: makeTex(normalCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
    };
  }

  // Textura seca de terra batida / argamassa arenosa / cascalho fino para o leito entre as pedras 3D
  function createMortarBedTextures() {
    const size = 256;
    const heightMap = new Float32Array(size * size);
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');
    const dImg = dCtx.createImageData(size, size);

    const nf1 = createNoiseField(32, 601);
    const nf2 = createNoiseField(128, 709);
    const nf3 = createNoiseField(256, 827);

    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;
        const n1 = sampleField(nf1, 32, u, v);
        const n2 = sampleField(nf2, 128, u, v);
        const n3 = sampleField(nf3, 256, u, v);
        const pebble = n3 > 0.78 ? 0.35 : 0.0;
        heightMap[py * size + px] = n1 * 0.4 + n2 * 0.35 + pebble;

        const base = 18 + n1 * 14 + n2 * 10 + pebble * 26;
        const idx = (py * size + px) * 4;
        dImg.data[idx]     = clampByte(base * 1.04);
        dImg.data[idx + 1] = clampByte(base * 0.99);
        dImg.data[idx + 2] = clampByte(base * 0.92);
        dImg.data[idx + 3] = 255;
      }
    }
    dCtx.putImageData(dImg, 0, 0);
    const normalCanvas = buildNormalCanvasFromHeight(heightMap, size, 1.8);

    const makeTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(42, 42);
      if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    return {
      map: makeTex(diffCanvas, true),
      normalMap: makeTex(normalCanvas, false),
    };
  }

  // Recorte de polígono 2D por semiplano (Sutherland-Hodgman): corta lajotas 3D ao longo de fraturas reais
  function clipPolygonHalfPlane(poly, ox, oz, nx, nz, keepPositive) {
    if (poly.length < 3) return [];
    const out = [];
    const sign = keepPositive ? 1 : -1;
    const evalSide = (pt) => ((pt[0] - ox) * nx + (pt[1] - oz) * nz) * sign;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = evalSide(a);
      const db = evalSide(b);
      if (da >= 0) {
        out.push(a);
        if (db < 0) {
          const t = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      } else if (db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }

  function polygonArea2D(poly) {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) * 0.5;
  }

  function ensureCCW(poly) {
    // Em XZ (olhando de +Y para baixo), queremos winding positivo para normal +Y:
    // cross(B-A, C-A).y > 0 => (bx-ax)*(cz-az) - (bz-az)*(cx-ax) < 0 em XZ -> area assinada < 0
    let signed = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      signed += (q[0] - p[0]) * (q[1] + p[1]);
    }
    // signed > 0 => horário em (x,z), que dá normal +Y em Three.js
    if (signed < 0) poly.reverse();
    return poly;
  }

  function createStoneFloor(scene, brazierPos, initialTone) {
    const bx = brazierPos ? brazierPos.x : -2.6;
    const bz = brazierPos ? brazierPos.z : -0.6;

    const floorGroup = new THREE.Group();
    scene.add(floorGroup);

    // 1. Leito inferior escuro de argamassa seca, terra e cascalho (visível nos rejuntes 3D reais e longe da luz)
    const mortarTex = createMortarBedTextures();
    const bedMat = new THREE.MeshStandardMaterial({
      map: mortarTex.map,
      normalMap: mortarTex.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 0.97,
      metalness: 0.0,
    });
    const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), bedMat);
    bedMesh.rotation.x = -Math.PI / 2;
    bedMesh.position.y = 0.0;
    bedMesh.receiveShadow = true;
    floorGroup.add(bedMesh);

    // 2. Direção de Arte Compositiva distribuída por TODO o salão (não só junto ao braseiro):
    // - 3 fraturas estruturais saindo da base do braseiro + 4 fraturas em zonas externas do piso
    // - 8 pontos de recalque/ruína espalhados pela clareira e áreas escuras onde a tocha passa
    // - 1 trilha orgânica de passagem + marca escura de arrasto saindo da parte superior-direita do braseiro
    const fractures = [
      // Fraturas radiais a partir do peso/calor do braseiro
      { ox: bx + 0.35, oz: bz + 0.20, dx:  0.88, dz:  0.47, len: 6.2, width: 0.025 },
      { ox: bx - 0.30, oz: bz + 0.15, dx: -0.84, dz:  0.54, len: 5.2, width: 0.022 },
      { ox: bx + 0.08, oz: bz - 0.35, dx:  0.18, dz: -0.98, len: 5.0, width: 0.021 },
      // Fraturas estruturais no restante do salão (lado direito, frente-direita, esquerda e fundo)
      { ox: bx + 6.8,  oz: bz + 3.4,  dx:  0.76, dz: -0.65, len: 6.8, width: 0.024 },
      { ox: bx + 9.2,  oz: bz - 2.6,  dx: -0.35, dz:  0.94, len: 6.0, width: 0.022 },
      { ox: bx - 6.8,  oz: bz - 3.8,  dx:  0.62, dz: -0.78, len: 6.4, width: 0.023 },
      { ox: bx + 1.5,  oz: bz + 7.2,  dx:  0.92, dz:  0.39, len: 5.8, width: 0.022 },
    ];

    const subsidences = [
      // Próximos à clareira do braseiro
      { x: bx + 4.3,  z: bz + 2.5, rad: 2.55, depth: 0.048 },
      { x: bx - 3.0,  z: bz + 2.9, rad: 2.25, depth: 0.040 },
      { x: bx + 2.6,  z: bz - 3.1, rad: 2.15, depth: 0.036 },
      // Distribuídos pelo restante do piso (onde a tocha revela ruína orgânica)
      { x: bx + 8.6,  z: bz + 1.2, rad: 3.10, depth: 0.052 },
      { x: bx + 6.2,  z: bz + 6.8, rad: 2.85, depth: 0.046 },
      { x: bx + 5.8,  z: bz - 7.8, rad: 2.95, depth: 0.048 },
      { x: bx - 7.6,  z: bz - 1.5, rad: 2.75, depth: 0.044 },
      { x: bx - 2.2,  z: bz + 8.4, rad: 2.65, depth: 0.042 },
    ];

    // Campos contínuos de manchas compostas em coordenadas de mundo (sem repetição de tile!)
    const nfWorldStain = createNoiseField(32, 9103);
    const nfWorldMoss  = createNoiseField(24, 5209);
    const nfWorldTone  = createNoiseField(48, 3187);

    // Buffers da malha 3D única de todas as lajotas + lascas
    const positions = [];
    const normals = [];
    const uvs = [];
    const colorsSlate = [];
    const colorsSand = [];
    const roughMuls = [];
    const indices = [];

    // Paletas minerais secas (0: Cinza-Calcário/Ardósia Frio, 1: Calcário/Arenito Claro Seco)
    const SLATE_PALETTE = [
      [0.42, 0.44, 0.46], // calcário cinza claro
      [0.34, 0.36, 0.39], // ardósia fria média
      [0.27, 0.29, 0.32], // ardósia escura
      [0.38, 0.38, 0.37], // pedra cinza neutra gasta
      [0.31, 0.30, 0.29], // pedra escura mineral
    ];

    const SAND_PALETTE = [
      [0.54, 0.50, 0.43], // calcário claro seco
      [0.47, 0.43, 0.37], // arenito bege gasto
      [0.41, 0.38, 0.34], // pedra ocre-cinza
      [0.36, 0.35, 0.33], // calcário acinzentado
      [0.44, 0.39, 0.33], // arenito envelhecido
    ];

    const rand = mulberry32(202612);

    function pushTri(ax, ay, az, bx_, by_, bz_, cx, cy, cz, nx, ny, nz, uva, uvb, uvc, cSa, cSb, cSc, cDa, cDb, cDc, rA, rB, rC) {
      const base = positions.length / 3;
      positions.push(ax, ay, az, bx_, by_, bz_, cx, cy, cz);
      normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      uvs.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
      colorsSlate.push(cSa[0], cSa[1], cSa[2], cSb[0], cSb[1], cSb[2], cSc[0], cSc[1], cSc[2]);
      colorsSand.push(cDa[0], cDa[1], cDa[2], cDb[0], cDb[1], cDb[2], cDc[0], cDc[1], cDc[2]);
      roughMuls.push(rA, rB, rC);
      indices.push(base, base + 1, base + 2);
    }

    // Extruda um polígono 2D de pedra em volume 3D com topo plano-inclinado, chanfro firme e laterais até o leito
    function addStonePolygon3D(poly, topY, tiltX, tiltZ, bevelIn, bevelDrop, uvOffX, uvOffZ, uvRot, slateRgb, sandRgb, roughMul) {
      if (poly.length < 3) return;
      ensureCCW(poly);
      const rTop = roughMul || 1.0;
      const rEdge = Math.min(1.22, rTop + 0.14);
      const rBase = 1.25;

      // Centroide do polígono
      let cx = 0;
      let cz = 0;
      for (let i = 0; i < poly.length; i++) {
        cx += poly[i][0];
        cz += poly[i][1];
      }
      cx /= poly.length;
      cz /= poly.length;

      const cosR = Math.cos(uvRot);
      const sinR = Math.sin(uvRot);
      const toUV = (x, z) => {
        const dx = (x - cx) * 0.42;
        const dz = (z - cz) * 0.42;
        return [dx * cosR - dz * sinR + uvOffX, dx * sinR + dz * cosR + uvOffZ];
      };

      const topHAt = (x, z) => Math.max(0.022, topY + (x - cx) * tiltX + (z - cz) * tiltZ);

      // Anel interno (topo plano da pedra) e anel externo (borda chanfrada)
      const inner = [];
      const outer = [];
      for (let i = 0; i < poly.length; i++) {
        const px = poly[i][0];
        const pz = poly[i][1];
        const dx = px - cx;
        const dz = pz - cz;
        const dist = Math.hypot(dx, dz) || 1;
        const shrink = Math.max(0.55, (dist - bevelIn) / dist);
        const ix = cx + dx * shrink;
        const iz = cz + dz * shrink;
        const hTop = topHAt(ix, iz);
        const hEdge = Math.max(0.014, topHAt(px, pz) - bevelDrop);
        inner.push([ix, hTop, iz]);
        outer.push([px, hEdge, pz]);
      }

      // Normal do topo inclinado
      const tLen = Math.hypot(-tiltX, 1, -tiltZ);
      const topNx = -tiltX / tLen;
      const topNy = 1.0 / tLen;
      const topNz = -tiltZ / tLen;

      // Cores com variação de cavidade (topo mais claro, chanfro médio, base da junta bem escura = AO real!)
      const edgeS = [slateRgb[0] * 0.78, slateRgb[1] * 0.78, slateRgb[2] * 0.78];
      const baseS = [slateRgb[0] * 0.24, slateRgb[1] * 0.24, slateRgb[2] * 0.24];
      const edgeD = [sandRgb[0] * 0.78, sandRgb[1] * 0.78, sandRgb[2] * 0.78];
      const baseD = [sandRgb[0] * 0.24, sandRgb[1] * 0.24, sandRgb[2] * 0.24];

      // 1. Face superior (fan a partir do centroide)
      const cY = topHAt(cx, cz);
      const uvC = toUV(cx, cz);
      for (let i = 0; i < inner.length; i++) {
        const a = inner[i];
        const b = inner[(i + 1) % inner.length];
        pushTri(
          cx, cY, cz,
          a[0], a[1], a[2],
          b[0], b[1], b[2],
          topNx, topNy, topNz,
          uvC, toUV(a[0], a[2]), toUV(b[0], b[2]),
          slateRgb, slateRgb, slateRgb,
          sandRgb, sandRgb, sandRgb,
          rTop, rTop, rTop
        );
      }

      // 2. Chanfro superior firme (lascado) + parede lateral real até o leito (y = -0.01)
      const nPts = inner.length;
      for (let i = 0; i < nPts; i++) {
        const next = (i + 1) % nPts;
        const ia = inner[i];
        const ib = inner[next];
        const oa = outer[i];
        const ob = outer[next];

        // Normal horizontal PARA FORA da pedra: em polígono CCW visto de +Y, cross(E, +Y) = (-ez, 0, ex)
        const ex = ob[0] - oa[0];
        const ez = ob[2] - oa[2];
        const eLen = Math.hypot(ex, ez) || 1;
        const outNx = -ez / eLen;
        const outNz = ex / eLen;
        const bNx = outNx * 0.72;
        const bNy = 0.69;
        const bNz = outNz * 0.72;

        const uIA = toUV(ia[0], ia[2]);
        const uIB = toUV(ib[0], ib[2]);
        const uOA = toUV(oa[0], oa[2]);
        const uOB = toUV(ob[0], ob[2]);

        // Quad do chanfro (2 triângulos)
        pushTri(
          ia[0], ia[1], ia[2],
          oa[0], oa[1], oa[2],
          ob[0], ob[1], ob[2],
          bNx, bNy, bNz,
          uIA, uOA, uOB,
          slateRgb, edgeS, edgeS,
          sandRgb, edgeD, edgeD,
          rTop, rEdge, rEdge
        );
        pushTri(
          ia[0], ia[1], ia[2],
          ob[0], ob[1], ob[2],
          ib[0], ib[1], ib[2],
          bNx, bNy, bNz,
          uIA, uOB, uIB,
          slateRgb, edgeS, slateRgb,
          sandRgb, edgeD, sandRgb,
          rTop, rEdge, rTop
        );

        // Parede lateral vertical até o leito escuro (rejunte físico real!)
        const floorY = -0.012;
        pushTri(
          oa[0], oa[1], oa[2],
          oa[0], floorY, oa[2],
          ob[0], floorY, ob[2],
          outNx, 0.0, outNz,
          uOA, uOA, uOB,
          edgeS, baseS, baseS,
          edgeD, baseD, baseD,
          rEdge, rBase, rBase
        );
        pushTri(
          oa[0], oa[1], oa[2],
          ob[0], floorY, ob[2],
          ob[0], ob[1], ob[2],
          outNx, 0.0, outNz,
          uOA, uOB, uOB,
          edgeS, baseS, edgeS,
          edgeD, baseD, edgeD,
          rEdge, rBase, rEdge
        );
      }
    }

    // 3. Gera a composição única de lajotas rústicas cobrindo 16:9 e 21:9 (~1.36 x 1.00 = 2 a 3 ratos por lajota)
    const cellW = 1.36;
    const cellD = 1.00;
    const minX = -38.0;
    const maxX = 22.0;
    const minZ = -35.0;
    const maxZ = 17.5;

    const numRows = Math.ceil((maxZ - minZ) / cellD);

    for (let r = 0; r < numRows; r++) {
      const zCenter = minZ + (r + 0.5) * cellD;
      // Offset inicial variado por fileira (quebra alinhamento mecânico de grade mantendo fiadas rústicas)
      let xCursor = minX - rand() * cellW * 0.9;

      while (xCursor < maxX) {
        // Largura sutilmente variada ao redor do módulo rústico (média ~1.36)
        const blockW = cellW * (0.82 + rand() * 0.36);
        const xCenter = xCursor + blockW * 0.5;
        xCursor += blockW;

        // Filtro diagonal conservador para o frustum isométrico 16:9 e 21:9 (evita gerar blocos muito fora da câmera)
        const diagSum = xCenter + zCenter;
        const diagDiff = xCenter - zCenter;
        if (diagSum < -64.0 || diagSum > 36.0 || diagDiff < -40.0 || diagDiff > 52.0) {
          continue;
        }

        // Variação artesanal sutil no recorte (lados levemente gastos/tortos)
        const halfW = blockW * 0.5 - (0.028 + rand() * 0.020);
        const halfD = cellD * 0.5 - (0.026 + rand() * 0.018);

        // Constrói polígono rústico de 8 vértices (4 cantos + 4 meios de aresta levemente irregulares)
        const skew = (rand() - 0.5) * 0.045;
        const j = () => (rand() - 0.5) * 0.036;
        const poly = [
          [xCenter - halfW + skew + j(), zCenter - halfD + j()],
          [xCenter + j() * 1.4,          zCenter - halfD + j()],
          [xCenter + halfW + skew + j(), zCenter - halfD + j()],
          [xCenter + halfW + j(),        zCenter + j() * 1.4],
          [xCenter + halfW - skew + j(), zCenter + halfD + j()],
          [xCenter + j() * 1.4,          zCenter + halfD + j()],
          [xCenter - halfW - skew + j(), zCenter + halfD + j()],
          [xCenter - halfW + j(),        zCenter + j() * 1.4],
        ];

        // Avalia influência das zonas da Direção de Arte sobre esta pedra
        let sinkY = 0;
        let subTiltX = 0;
        let subTiltZ = 0;
        let nearSubsidence = 0;

        for (let s = 0; s < subsidences.length; s++) {
          const sub = subsidences[s];
          const dx = xCenter - sub.x;
          const dz = zCenter - sub.z;
          const d = Math.hypot(dx, dz);
          if (d < sub.rad) {
            const k = 1.0 - d / sub.rad;
            const smoothK = k * k * (3 - 2 * k);
            sinkY += sub.depth * smoothK;
            nearSubsidence = Math.max(nearSubsidence, k);
            if (d > 0.15) {
              // Pedra inclina suavemente em direção ao centro do recalque!
              const tiltMag = 0.042 * k;
              subTiltX += (dx / d) * tiltMag;
              subTiltZ += (dz / d) * tiltMag;
            }
          }
        }

        // Distância até o braseiro e até a trilha de passagem
        const dBrazier = Math.hypot(xCenter - bx, zCenter - bz);
        // Trilha curva que contorna o braseiro pela frente-direita
        const pathDist = Math.abs(Math.hypot(xCenter - (bx + 0.6), zCenter - (bz + 0.4)) - 3.35);
        const onPath = 1.0 - smoothstep(0.0, 1.35, pathDist);

        // Recorte de pedaço faltando na quina: coerente nos recalques, junto ao braseiro e em pontos de desgaste
        let workingPoly = poly;
        const shouldChipCorner =
          (nearSubsidence > 0.26 && rand() < 0.48) ||
          (dBrazier > 1.2 && dBrazier < 3.8 && rand() < 0.18);

        if (shouldChipCorner) {
          const cornerIdx = Math.floor(rand() * 4) * 2; // 0, 2, 4 ou 6
          const cp = workingPoly[cornerIdx];
          // Direção do canto para o centro da pedra
          const nx = xCenter - cp[0];
          const nz = zCenter - cp[1];
          const nLen = Math.hypot(nx, nz) || 1;
          const cutDepth = 0.24 + rand() * 0.20;
          const ox = cp[0] + (nx / nLen) * cutDepth;
          const oz = cp[1] + (nz / nLen) * cutDepth;
          const clipped = clipPolygonHalfPlane(workingPoly, ox, oz, nx / nLen, nz / nLen, true);
          if (polygonArea2D(clipped) > 0.35) {
            workingPoly = clipped;
            // Adiciona 1 ou 2 lascas 3D reais caídas no vão quebrado!
            const chipX = cp[0] + (nx / nLen) * (cutDepth * 0.38);
            const chipZ = cp[1] + (nz / nLen) * (cutDepth * 0.38);
            const chipRad = 0.09 + rand() * 0.07;
            const chipPoly = [
              [chipX - chipRad, chipZ - chipRad * 0.6],
              [chipX + chipRad * 0.9, chipZ - chipRad * 0.7],
              [chipX + chipRad * 0.7, chipZ + chipRad * 0.8],
              [chipX - chipRad * 0.8, chipZ + chipRad * 0.5],
            ];
            addStonePolygon3D(
              chipPoly, 0.034, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06,
              0.012, 0.008, rand(), rand(), rand() * 6.28,
              [0.24, 0.25, 0.27], [0.34, 0.31, 0.27], 1.18
            );
          }
        }

        // Verifica se alguma das 3 linhas contínuas de fratura estrutural corta esta pedra
        let pieces = [{ poly: workingPoly, yOff: 0, extraTiltX: 0, extraTiltZ: 0 }];
        for (let f = 0; f < fractures.length; f++) {
          const fr = fractures[f];
          const relX = xCenter - fr.ox;
          const relZ = zCenter - fr.oz;
          const proj = relX * fr.dx + relZ * fr.dz;
          if (proj < -0.5 || proj > fr.len) continue;
          const perpX = -fr.dz;
          const perpZ = fr.dx;
          const perpDist = Math.abs(relX * perpX + relZ * perpZ);
          if (perpDist > 0.72) continue;

          // Pequena ondulação coerente ao longo da linha de fratura
          const wobble = Math.sin(proj * 1.9 + f * 2.1) * 0.14;
          const cutOx = fr.ox + fr.dx * proj + perpX * wobble;
          const cutOz = fr.oz + fr.dz * proj + perpZ * wobble;

          const nextPieces = [];
          for (let pIdx = 0; pIdx < pieces.length; pIdx++) {
            const pc = pieces[pIdx];
            const halfA = clipPolygonHalfPlane(pc.poly, cutOx + perpX * fr.width, cutOz + perpZ * fr.width, perpX, perpZ, true);
            const halfB = clipPolygonHalfPlane(pc.poly, cutOx - perpX * fr.width, cutOz - perpZ * fr.width, perpX, perpZ, false);
            const areaA = polygonArea2D(halfA);
            const areaB = polygonArea2D(halfB);
            if (areaA > 0.12 && areaB > 0.12) {
              // Pedra realmente partida em 2 metades com leve degrau de recalque!
              nextPieces.push({
                poly: halfA,
                yOff: pc.yOff + 0.008,
                extraTiltX: pc.extraTiltX + perpX * 0.018,
                extraTiltZ: pc.extraTiltZ + perpZ * 0.018,
              });
              nextPieces.push({
                poly: halfB,
                yOff: pc.yOff - 0.012,
                extraTiltX: pc.extraTiltX - perpX * 0.022,
                extraTiltZ: pc.extraTiltZ - perpZ * 0.022,
              });
            } else {
              nextPieces.push(pc);
            }
          }
          pieces = nextPieces;
        }

        // Cor mineral individual + manchas compostas em coordenadas de mundo (fuligem, trilha, musgo/sujeira)
        const palIdx = Math.floor(rand() * SLATE_PALETTE.length);
        const shade = 0.80 + rand() * 0.38;

        const wu = (xCenter - minX) / (maxX - minX);
        const wv = (zCenter - minZ) / (maxZ - minZ);
        const worldStain = sampleField(nfWorldStain, 32, wu, wv);
        const worldMoss  = sampleField(nfWorldMoss, 24, wu, wv);
        const worldTone  = sampleField(nfWorldTone, 48, wu, wv);

        // Fuligem concentrada sob e ao redor do braseiro
        const sootFactor = 1.0 - 0.42 * (1.0 - smoothstep(0.5, 2.9, dBrazier));
        // Manchas irregulares de sujeira/desgaste no salão
        const stainMul = (1.0 - smoothstep(0.54, 0.86, worldStain) * 0.32) * (0.90 + worldTone * 0.20);
        // Pedras na trilha de passagem ficam ligeiramente mais claras/polidas
        const pathLight = 1.0 + onPath * 0.14;
        // Leve toque musgoso-terroso nas zonas de recalque/borda
        const mossAmt = nearSubsidence * smoothstep(0.42, 0.78, worldMoss) * 0.36;

        const buildColor = (basePal) => {
          let rr = basePal[0] * shade * sootFactor * stainMul * pathLight;
          let gg = basePal[1] * shade * sootFactor * stainMul * pathLight;
          let bb = basePal[2] * shade * sootFactor * stainMul * pathLight;
          // Mistura sutil de sujeira/musgo seco nas depressões
          rr = rr * (1.0 - mossAmt) + 0.17 * mossAmt;
          gg = gg * (1.0 - mossAmt) + 0.19 * mossAmt;
          bb = bb * (1.0 - mossAmt) + 0.13 * mossAmt;
          return [Math.min(1, rr), Math.min(1, gg), Math.min(1, bb)];
        };

        const slateRgb = buildColor(SLATE_PALETTE[palIdx]);
        const sandRgb  = buildColor(SAND_PALETTE[palIdx]);

        const baseTopY = 0.068 + (rand() - 0.5) * 0.032 - sinkY;
        const baseTiltX = (rand() - 0.5) * 0.038 + subTiltX;
        const baseTiltZ = (rand() - 0.5) * 0.038 + subTiltZ;
        // Pedras na trilha têm chanfro levemente mais gasto; fora dela mais vivo/lascado
        const bevelIn = 0.024 + onPath * 0.014;
        const bevelDrop = 0.018 + onPath * 0.006;

        const uvOffX = rand();
        const uvOffZ = rand();
        const uvRot = rand() * Math.PI * 2;

        // Rugosidade variável por bloco: mais lisa/desgastada na trilha, mais áspera nos recalques/bordas
        let blockRoughMul = 0.84 + rand() * 0.32;
        if (onPath > 0.25) {
          blockRoughMul *= (1.0 - onPath * 0.22); // trilha de passagem mais lisa/polida por passos
        }
        if (nearSubsidence > 0.2 || pieces.length > 1) {
          blockRoughMul = Math.max(blockRoughMul, 1.06 + rand() * 0.14); // blocos quebrados mais ásperos
        }

        for (let pIdx = 0; pIdx < pieces.length; pIdx++) {
          const pc = pieces[pIdx];
          addStonePolygon3D(
            pc.poly,
            baseTopY + pc.yOff,
            baseTiltX + pc.extraTiltX,
            baseTiltZ + pc.extraTiltZ,
            bevelIn,
            bevelDrop,
            uvOffX,
            uvOffZ,
            uvRot,
            slateRgb,
            sandRgb,
            blockRoughMul
          );
        }
      }
    }

    const stoneGeom = new THREE.BufferGeometry();
    stoneGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    stoneGeom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    stoneGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    stoneGeom.setAttribute('aRoughMul', new THREE.Float32BufferAttribute(roughMuls, 1));

    const slateAttr = new THREE.Float32BufferAttribute(colorsSlate, 3);
    const sandAttr  = new THREE.Float32BufferAttribute(colorsSand, 3);
    const useSand = Number(initialTone) === 1;
    stoneGeom.setAttribute('color', useSand ? sandAttr : slateAttr);
    stoneGeom.setIndex(indices);

    const rockTex = createDryRockTextures();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: rockTex.map,
      normalMap: rockTex.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: rockTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    // Shader customizado: rugosidade por pedra + manchas contínuas em coordenadas de mundo + marca escura de arrasto
    const dragOriginX = bx + 2.1; // parte superior-direita em relação ao braseiro na câmera isométrica
    const dragOriginZ = bz - 2.3;

    stoneMat.onBeforeCompile = (shader) => {
      shader.uniforms.uDragOrigin = { value: new THREE.Vector2(dragOriginX, dragOriginZ) };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aRoughMul;\nvarying float vRoughMul;\nvarying vec3 vStoneWorldPos;'
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvRoughMul = aRoughMul;\nvStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec2 uDragOrigin;
          varying float vRoughMul;
          varying vec3 vStoneWorldPos;

          float stHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float stNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = stHash(i);
            float b = stHash(i + vec2(1.0, 0.0));
            float c = stHash(i + vec2(0.0, 1.0));
            float d = stHash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float stFbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * stNoise(p);
              p *= 2.03;
              a *= 0.5;
            }
            return v;
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 wp = vStoneWorldPos.xz;

          // 1. Manchas contínuas e irregularidades orgânicas atravessando múltiplas pedras em todo o salão
          float nMacro = stFbm(wp * 0.16 + vec2(3.7, -1.9));
          float nMid   = stFbm(wp * 0.48 + vec2(-5.2, 4.1));
          float nFine  = stNoise(wp * 2.15 + vec2(1.3, 7.4));

          // Manchas de sujeira antiga / desgaste irregular que cruzam pedras e rejuntes
          float grimePatch = smoothstep(0.46, 0.80, nMacro * 0.65 + nMid * 0.35);
          float paleWear   = smoothstep(0.58, 0.86, stFbm(wp * 0.22 + vec2(-9.1, -6.3)));
          float speck      = smoothstep(0.55, 0.90, nMid * 0.6 + nFine * 0.4);

          diffuseColor.rgb *= mix(1.0, 0.54, grimePatch * 0.68);
          diffuseColor.rgb *= mix(1.0, 1.18, paleWear * 0.38);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.82, 0.78, 0.72), speck * 0.28);

          // 2. Mancha escura de algo arrastado da parte superior-direita do braseiro até o escuro
          vec2 dRel = wp - uDragOrigin;
          vec2 dDir = normalize(vec2(0.46, -0.89)); // direção superior-direita na câmera isométrica
          vec2 dPerp = vec2(-dDir.y, dDir.x);

          float along = dot(dRel, dDir);
          float across = dot(dRel, dPerp);

          // Curva levemente sinuosa + perturbação orgânica nas bordas
          float dragNoise = stFbm(vec2(along * 0.35, across * 0.85) + vec2(11.2, 2.7));
          float curvedAcross = across - sin(along * 0.48) * 0.42 - (dragNoise - 0.5) * 0.52;

          // Poça/mancha inicial mais larga onde começou a ser arrastado (along ~ -0.6..2.2)
          float startPoolDist = length((dRel + vec2(0.15, 0.10)) * vec2(1.0, 0.85)) + (dragNoise - 0.5) * 0.55;
          float startPool = 1.0 - smoothstep(0.45, 1.35, startPoolDist);

          // Estrias paralelas irregulares de arrasto indo até o escuro (along = 0..22)
          float alongEnv = smoothstep(-0.55, 0.45, along) * (1.0 - smoothstep(14.0, 22.0, along));
          float trackWidth = mix(0.88, 0.52, clamp(along / 14.0, 0.0, 1.0));
          float trackBody = 1.0 - smoothstep(trackWidth * 0.25, trackWidth, abs(curvedAcross));

          // 3 sulcos/estrias alongadas (como corpo/tecido/dedos raspando na pedra)
          float streakNoise = stNoise(vec2(along * 0.28, curvedAcross * 5.2 + 4.1));
          float streaks = 0.45 + 0.55 * smoothstep(0.28, 0.76, streakNoise);
          // Pequenas falhas onde a pedra era mais baixa/irregular
          float breakup = smoothstep(0.20, 0.62, stNoise(wp * 1.15 + vec2(0.0, along * 0.12)) + 0.25 * (1.0 - clamp(along / 12.0, 0.0, 1.0)));

          float dragMask = clamp(max(startPool * 0.92, alongEnv * trackBody * streaks * breakup * 0.96), 0.0, 1.0);
          // Só aplica no topo das pedras (reduz na parede vertical para não parecer decalque artificial)
          dragMask *= smoothstep(0.015, 0.045, vStoneWorldPos.y);

          vec3 dragDarkCol = vec3(0.045, 0.020, 0.016); // mancha escura seca/oxidada (sangue seco/lodo)
          diffuseColor.rgb = mix(diffuseColor.rgb, dragDarkCol, dragMask * 0.86);
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor * vRoughMul, 0.48, 0.98);
          // A mancha de arrasto capta um leve brilho sombrio quando a tocha passa por cima
          roughnessFactor = mix(roughnessFactor, max(0.38, roughnessFactor * 0.72), dragMask * 0.75);
          `
        );
    };

    const stoneMesh = new THREE.Mesh(stoneGeom, stoneMat);
    stoneMesh.receiveShadow = true;
    floorGroup.add(stoneMesh);

    return {
      group: floorGroup,
      setTone(toneIndex) {
        const isSand = Number(toneIndex) === 1;
        stoneGeom.setAttribute('color', isSand ? sandAttr : slateAttr);
        stoneGeom.attributes.color.needsUpdate = true;
      },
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
    group.position.set(position.x, 0.068, position.z);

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
    sootDisc.position.y = 0.034;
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
    groundGlow.position.y = 0.040;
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
