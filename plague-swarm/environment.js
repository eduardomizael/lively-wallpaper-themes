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

  // Gera máscara suave orgânica (retangular para área heroica, radial para decals únicos)
  function createFeatheredMaskTexture(size, isRadial, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const nf = createNoiseField(16, seed || 401);

    for (let y = 0; y < size; y++) {
      const v = y / (size - 1);
      for (let x = 0; x < size; x++) {
        const u = x / (size - 1);
        const n = (sampleField(nf, 16, u, v) - 0.5) * 0.14;
        let alpha;
        if (isRadial) {
          const dx = (u - 0.5) * 2.0;
          const dy = (v - 0.5) * 2.0;
          const dist = Math.hypot(dx, dy) + n;
          alpha = 1.0 - smoothstep(0.52, 0.96, dist);
        } else {
          const edgeX = Math.min(u, 1.0 - u);
          const edgeY = Math.min(v, 1.0 - v);
          const edge = Math.min(edgeX, edgeY) + n * 0.45;
          alpha = smoothstep(0.02, 0.16, edge);
        }
        const b = clampByte(alpha * 255);
        const idx = (y * size + x) * 4;
        data[idx] = data[idx + 1] = data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(canvas);
  }

  // Piso PBR Fotorrealista Multi-Camada:
  // 1) Base limpa seamless cobrindo 100% do salão (16:9 e 21:9) com macro-manchas em coordenadas de mundo
  // 2) Área Heroica Central alinhada ao braseiro (fuligem + fraturas + marca escura de arrasto superior-direita)
  // 3) 3 Decals/Patches únicos de pedras quebradas e recessões espalhados fora da clareira
  function createStoneFloor(scene, brazierPos, initialTone, maxAniso) {
    const bx = brazierPos ? brazierPos.x : -2.6;
    const bz = brazierPos ? brazierPos.z : -0.6;
    const aniso = Math.min(16, maxAniso || 16);

    const floorGroup = new THREE.Group();
    // Rotação alinhada à perspectiva horizontal da câmera isométrica (11, 19.5, 17.5 -> 0, 0, 0)
    const floorRotY = 0.56;
    floorGroup.rotation.y = floorRotY;
    scene.add(floorGroup);

    // Converte a posição do braseiro do mundo para o espaço local do floorGroup
    const cosR = Math.cos(floorRotY);
    const sinR = Math.sin(floorRotY);
    const brazierLocalX = bx * cosR - bz * sinR;
    const brazierLocalZ = bx * sinR + bz * cosR;

    const loader = new THREE.TextureLoader();
    const loadPbrTex = (url, isColor, repX, repY) => {
      const tex = loader.load(url);
      tex.anisotropy = aniso;
      if (repX && repY) {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repX, repY);
      } else {
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      }
      if (isColor && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      return tex;
    };

    const TONE_SLATE = new THREE.Color(0x9aa4b2);
    const TONE_SAND  = new THREE.Color(0xc6b394);
    const startColor = Number(initialTone) === 1 ? TONE_SAND : TONE_SLATE;

    // 1. Camada Base Limpa Seamless (escala casada 1:1 com as fileiras da imagem heroica 24.0 x 13.5 -> 0.96u/fileira)
    const baseAlbedo = loadPbrTex('assets/stone-base-albedo.jpg', true, 8.4, 8.4);
    const baseNormal = loadPbrTex('assets/stone-base-normal.jpg', false, 8.4, 8.4);
    const baseRough  = loadPbrTex('assets/stone-base-rough.jpg', false, 8.4, 8.4);

    const baseMat = new THREE.MeshStandardMaterial({
      color: startColor.clone(),
      map: baseAlbedo,
      normalMap: baseNormal,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: baseRough,
      roughness: 1.0,
      metalness: 0.0,
    });

    // Posição local da imagem heroica: traz a fratura principal e o início do rastro para dentro da clareira iluminada!
    const heroW = 24.0;
    const heroH = 13.5;
    const heroCenterX = brazierLocalX + 0.06 * heroW;
    const heroCenterZ = brazierLocalZ + 0.02 * heroH;
    // Ponto onde o rastro de arrasto começa (borda superior-direita do braseiro, bem dentro da clareira iluminada!)
    const dragStartLocalX = brazierLocalX + 1.35;
    const dragStartLocalZ = brazierLocalZ - 1.05;

    // Função compartilhada: usa vFloorWorldPos.xz convertido por -floorRotY para garantir alinhamento EXATO entre baseMesh e heroMesh!
    function applyWorldDetailShader(mat, dragStrength, grimeStrength) {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uDragStartLocal = { value: new THREE.Vector2(dragStartLocalX, dragStartLocalZ) };
        shader.uniforms.uFloorRotCS = { value: new THREE.Vector2(cosR, sinR) };
        shader.uniforms.uDragStrength = { value: dragStrength };
        shader.uniforms.uGrimeStrength = { value: grimeStrength };

        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vFloorWorldPos;')
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvFloorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform vec2 uDragStartLocal;
            uniform vec2 uFloorRotCS;
            uniform float uDragStrength;
            uniform float uGrimeStrength;
            varying vec3 vFloorWorldPos;
            float flHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float flNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(mix(flHash(i), flHash(i + vec2(1.0, 0.0)), f.x),
                         mix(flHash(i + vec2(0.0, 1.0)), flHash(i + vec2(1.0, 1.0)), f.x), f.y);
            }
            float flFbm(vec2 p) {
              float v = 0.0; float a = 0.5;
              for (int i = 0; i < 3; i++) { v += a * flNoise(p); p *= 2.04; a *= 0.5; }
              return v;
            }
            `
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            vec2 fwp = vFloorWorldPos.xz;
            // Converte coordenada de mundo para o espaço exato do floorGroup (sem depender de offset local do mesh)
            vec2 floorLocalXZ = vec2(
              fwp.x * uFloorRotCS.x - fwp.y * uFloorRotCS.y,
              fwp.x * uFloorRotCS.y + fwp.y * uFloorRotCS.x
            );

            // Micro-detalhe mineral em alta frequência (resolução nativa de tela: elimina aspecto de baixa resolução!)
            float microGrain1 = flNoise(fwp * 11.5);
            float microGrain2 = flNoise(fwp * 27.0 + vec2(4.2, -3.1));
            float microPore   = smoothstep(0.14, 0.24, microGrain2);
            float microDetail = (microGrain1 - 0.5) * 0.14 + (microGrain2 - 0.5) * 0.10 - (1.0 - microPore) * 0.16;

            // Realce sutil de contraste mineral entre blocos claros e escuros + micro-textura cristalina seca
            diffuseColor.rgb = clamp((diffuseColor.rgb - 0.14) * 1.24 + 0.14 + vec3(microDetail * 0.22), 0.015, 1.0);

            float macroGrime = smoothstep(0.40, 0.80, flFbm(fwp * 0.14 + vec2(2.3, -4.1)));
            float macroWear  = smoothstep(0.50, 0.84, flFbm(fwp * 0.22 + vec2(-6.7, 3.4)));
            diffuseColor.rgb *= mix(1.0, 0.52, macroGrime * uGrimeStrength);
            diffuseColor.rgb *= mix(1.0, 1.20, macroWear * (uGrimeStrength * 0.65));

            // Rastro escuro contínuo de arrasto saindo da parte superior-direita do braseiro até sair da tela!
            vec2 dRel = floorLocalXZ - uDragStartLocal;
            vec2 dDir = normalize(vec2(0.84, -0.54));
            vec2 dPerp = vec2(-dDir.y, dDir.x);
            float along = dot(dRel, dDir);
            float across = dot(dRel, dPerp);

            float dragN = flFbm(vec2(along * 0.30, across * 0.85) + vec2(7.1, 3.4));
            float curvedAcross = across - sin(along * 0.34) * 0.28 - (dragN - 0.5) * 0.42;
            float startPool = 1.0 - smoothstep(0.38, 1.28, length(dRel * vec2(0.82, 1.08)) + (dragN - 0.5) * 0.42);
            float alongEnv = smoothstep(-0.55, 0.75, along) * (1.0 - smoothstep(28.0, 38.0, along));
            float trackW = mix(1.18, 0.74, clamp(along / 24.0, 0.0, 1.0));
            float trackBody = 1.0 - smoothstep(trackW * 0.18, trackW, abs(curvedAcross));
            float streaks = 0.42 + 0.58 * smoothstep(0.24, 0.72, flNoise(vec2(along * 0.20, curvedAcross * 5.2 + 2.3)));
            float breakup = smoothstep(0.12, 0.50, flNoise(fwp * 1.05 + vec2(0.0, along * 0.08)) + 0.28);

            float dragMask = clamp(max(startPool * 0.94, alongEnv * trackBody * streaks * breakup * 0.98), 0.0, 1.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.042, 0.014, 0.012), dragMask * uDragStrength);
            `
          )
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            // Micro-bump mineral de alta frequência em coordenadas de mundo (nitidez 4K mesmo de perto!)
            float mH0 = flNoise(vFloorWorldPos.xz * 22.0);
            float mHx = flNoise((vFloorWorldPos.xz + vec2(0.035, 0.0)) * 22.0);
            float mHz = flNoise((vFloorWorldPos.xz + vec2(0.0, 0.035)) * 22.0);
            normal = normalize(normal + vec3((mH0 - mHx) * 0.42, (mH0 - mHz) * 0.42, 0.0));
            `
          );
      };
    }

    applyWorldDetailShader(baseMat, 0.90, 0.56);

    const baseMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), baseMat);
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.position.y = 0.0;
    baseMesh.receiveShadow = true;
    floorGroup.add(baseMesh);

    // 2. Camada Heroica Central (24.0 x 13.5 = 16:9) com fratura e rastro bem visíveis na clareira
    const heroMask = createFeatheredMaskTexture(256, false, 773);

    const heroMat = new THREE.MeshStandardMaterial({
      color: startColor.clone(),
      map: loadPbrTex('assets/stone-hero-albedo.jpg', true),
      normalMap: loadPbrTex('assets/stone-hero-normal.jpg', false),
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughnessMap: loadPbrTex('assets/stone-hero-rough.jpg', false),
      roughness: 1.0,
      metalness: 0.0,
      alphaMap: heroMask,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    // Mesma força de rastro do baseMat para continuidade 100% invisível saindo da clareira até o escuro
    applyWorldDetailShader(heroMat, 0.90, 0.24);

    const heroMesh = new THREE.Mesh(new THREE.PlaneGeometry(heroW, heroH), heroMat);
    heroMesh.rotation.x = -Math.PI / 2;
    heroMesh.position.set(heroCenterX, 0.004, heroCenterZ);
    heroMesh.receiveShadow = true;
    floorGroup.add(heroMesh);

    // 3. Camada de 9 Zonas de Descoberta Únicas espalhadas por TODO o salão (para explorar com a tocha no escuro!)
    const decalMask = createFeatheredMaskTexture(192, true, 919);
    const decalSpecs = [
      // Visível na clareira + entorno imediato
      { id: 'decal-2', x: brazierLocalX - 2.35, z: brazierLocalZ + 1.55, size: 3.9, rot: 0.0 },
      // Quadrante inferior-direito (perto de onde a tocha começa e abaixo dela)
      { id: 'decal-7', x: brazierLocalX + 5.6,  z: brazierLocalZ + 3.2,  size: 5.2, rot: 0.0 },
      { id: 'decal-4', x: brazierLocalX + 11.2, z: brazierLocalZ + 4.8,  size: 5.4, rot: Math.PI },
      // Quadrante direito / extremo-direito (antigo braseiro apagado + bloco partido)
      { id: 'decal-8', x: brazierLocalX + 12.6, z: brazierLocalZ - 1.2,  size: 5.8, rot: 0.0 },
      { id: 'decal-6', x: brazierLocalX + 16.4, z: brazierLocalZ - 5.4,  size: 5.2, rot: Math.PI },
      // Quadrante superior-direito (ao longo da exploração do rastro de arrasto no escuro)
      { id: 'decal-9', x: brazierLocalX + 8.4,  z: brazierLocalZ - 7.6,  size: 5.4, rot: 0.0 },
      // Quadrante superior-central e superior-esquerdo (no fundo escuro)
      { id: 'decal-5', x: brazierLocalX - 1.2,  z: brazierLocalZ - 8.2,  size: 5.4, rot: 0.0 },
      { id: 'decal-3', x: brazierLocalX - 9.4,  z: brazierLocalZ - 5.6,  size: 5.4, rot: Math.PI },
      // Quadrante esquerdo e inferior-esquerdo (no escuro à esquerda do braseiro)
      { id: 'decal-1', x: brazierLocalX - 10.6, z: brazierLocalZ + 3.6,  size: 5.6, rot: 0.0 },
    ];

    const allStoneMats = [baseMat, heroMat];
    for (let i = 0; i < decalSpecs.length; i++) {
      const ds = decalSpecs[i];
      const dMat = new THREE.MeshStandardMaterial({
        color: startColor.clone(),
        map: loadPbrTex(`assets/${ds.id}-albedo.jpg`, true),
        normalMap: loadPbrTex(`assets/${ds.id}-normal.jpg`, false),
        normalScale: new THREE.Vector2(0.76, 0.76),
        roughnessMap: loadPbrTex(`assets/${ds.id}-rough.jpg`, false),
        roughness: 1.0,
        metalness: 0.0,
        alphaMap: decalMask,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      // Mesma nitidez 4K + continuidade do rastro também sobre todos os decals!
      applyWorldDetailShader(dMat, 0.85, 0.28);
      allStoneMats.push(dMat);

      const dMesh = new THREE.Mesh(new THREE.PlaneGeometry(ds.size, ds.size), dMat);
      dMesh.rotation.x = -Math.PI / 2;
      dMesh.rotation.z = ds.rot || 0;
      dMesh.position.set(ds.x, 0.008 + i * 0.0002, ds.z);
      dMesh.receiveShadow = true;
      floorGroup.add(dMesh);
    }

    return {
      group: floorGroup,
      setTone(toneIndex) {
        const col = Number(toneIndex) === 1 ? TONE_SAND : TONE_SLATE;
        for (let i = 0; i < allStoneMats.length; i++) {
          allStoneMats[i].color.copy(col);
        }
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
    group.position.set(position.x, 0.0, position.z);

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
    sootDisc.position.y = 0.015;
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
    const flameMeshes = [];
    const flamePlaneGeom = new THREE.PlaneGeometry(1.55, 2.25, 5, 10);
    flamePlaneGeom.translate(0, 1.04, 0);

    for (let i = 0; i < 4; i++) {
      const fm = createFlameMaterial(i * 2.37);
      flameMats.push(fm);
      const mesh = new THREE.Mesh(flamePlaneGeom, fm);
      mesh.rotation.y = (i / 4) * Math.PI;
      mesh.position.y = 0.88;
      group.add(mesh);
      flameMeshes.push(mesh);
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
    groundGlow.position.y = 0.022;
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

    // Luz principal do braseiro: dourado-claro natural de chama (revela cor mineral real da pedra, sem tingir de terra)
    const light = new THREE.PointLight(0xffc684, 56, 30, 1.48);
    light.position.set(position.x, 1.85, position.z);
    light.castShadow = true;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    light.shadow.camera.near = 0.35;
    light.shadow.camera.far = 20;
    light.shadow.bias = -0.0025;
    scene.add(light);

    // Segunda luz rasa âmbar suave perto das brasas
    const lowLight = new THREE.PointLight(0xff8438, 12, 16, 1.75);
    lowLight.position.set(position.x, 0.65, position.z);
    scene.add(lowLight);

    scene.add(group);

    // Reforço visual de ferro para o Upgrade do Braseiro (Placa de Ferro + Placa de Ferro)
    const brazierUpgradeGroup = new THREE.Group();
    brazierUpgradeGroup.visible = false;
    const upgIronMat = new THREE.MeshStandardMaterial({
      color: 0x3b322c,
      roughness: 0.84,
      metalness: 0.38,
    });
    const upgRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.055, 8, 20), upgIronMat);
    upgRing.rotation.x = Math.PI / 2;
    upgRing.position.y = 0.94;
    brazierUpgradeGroup.add(upgRing);
    for (let u = 0; u < 6; u++) {
      const ang = (u / 6) * Math.PI * 2;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.05), upgIronMat);
      plate.position.set(Math.cos(ang) * 0.92, 0.84, Math.sin(ang) * 0.92);
      plate.rotation.y = -ang + Math.PI / 2;
      brazierUpgradeGroup.add(plate);
    }
    group.add(brazierUpgradeGroup);

    // Estado dinâmico do combustível do braseiro
    // Inicia SEMPRE apenas em brasas ('ember'), exceto se ?litStart for passado em teste visual
    const startLit = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('litStart');
    const brazierApi = {
      group,
      position: position.clone(),
      light,
      lowLight,
      glowTex,
      upgradeLevel: 0, // 0 = padrão, 1 = reforçado com 2x Placa de Ferro (dura muito mais + leve ganho de luz!)
      state: startLit ? 'lit' : 'ember', // 'lit' | 'ember'
      flare: startLit ? 0.96 : 0.0,
      pendingFlare: 0.0, // combustível colocado enquanto estava apagado (só aparece ao acender!)
      coalReserve: startLit ? 0.82 : 0.0,
      stirBoost: 0.0, // pico momentâneo da labareda quando joga combustível ("mexida no fogo")
      fireLevel: startLit ? 1.0 : 0.0,
      effectiveRadius: startLit ? 4.55 : 0.95,
      currentFlicker: startLit ? 1.0 : 0.06,

      setPixelRatio(dpr) {
        sparkMat.uniforms.uPixelRatio.value = dpr;
        smokeMat.uniforms.uPixelRatio.value = dpr;
      },

      isEmber() {
        return this.state === 'ember';
      },

      canLightTorch() {
        return this.state === 'lit' && this.fireLevel > 0.14;
      },

      canUpgradeBrazier() {
        return this.upgradeLevel < 1;
      },

      upgradeBrazier() {
        if (this.upgradeLevel >= 1) return false;
        this.upgradeLevel = 1;
        brazierUpgradeGroup.visible = true;
        this.stirBoost = Math.min(1.0, this.stirBoost + 0.55);
        return true;
      },

      // Alimenta o braseiro com madeira (chama forte, queima rápida), carvão ou bloco de carvão denso (longa duração!)
      // Se o braseiro estiver apagado ('ember'), guarda o combustível até ser aceso!
      feedFuel(type, potency) {
        const p = Math.max(0.45, Math.min(1.8, potency || 1.0));
        if (type === 'dense_coal') {
          this.coalReserve = Math.min(3.6, this.coalReserve + 1.55 * p);
          if (this.state === 'lit') {
            this.flare = Math.min(2.25, this.flare + 0.28 * p);
            this.stirBoost = Math.min(0.95, this.stirBoost + 0.45 * p);
          } else {
            this.pendingFlare = Math.min(2.0, this.pendingFlare + 0.35 * p);
          }
        } else if (type === 'wood') {
          this.coalReserve = Math.min(3.6, this.coalReserve + 0.14 * p);
          if (this.state === 'lit') {
            this.flare = Math.min(2.25, this.flare + 0.56 * p);
            this.stirBoost = Math.min(1.15, this.stirBoost + 0.68 * p);
          } else {
            this.pendingFlare = Math.min(2.0, this.pendingFlare + 0.52 * p);
          }
        } else {
          // Carvão: menos pico, muito mais sustentação
          this.coalReserve = Math.min(3.6, this.coalReserve + 0.68 * p);
          if (this.state === 'lit') {
            this.flare = Math.min(2.25, this.flare + 0.20 * p);
            this.stirBoost = Math.min(0.95, this.stirBoost + 0.36 * p);
          } else {
            this.pendingFlare = Math.min(2.0, this.pendingFlare + 0.22 * p);
          }
        }
      },

      // Acende o braseiro ao passar uma tocha acesa sobre ele!
      lightFromTorch() {
        if (this.state !== 'ember') return false;
        this.state = 'lit';
        this.flare = Math.min(2.25, 0.34 + this.pendingFlare + Math.min(0.28, this.coalReserve * 0.32));
        this.pendingFlare = 0;
        this.stirBoost = Math.min(1.0, 0.48 + this.flare * 0.22);
        return true;
      },

      // Pederneira no braseiro quando está apenas em brasa ('ember'): chance de reacender chama inicial
      tryFlintRelight() {
        if (this.state !== 'ember') return false;
        if (Math.random() < 0.58) {
          this.state = 'lit';
          this.flare = Math.min(2.25, 0.28 + this.pendingFlare + Math.min(0.25, this.coalReserve * 0.35));
          this.pendingFlare = 0;
          this.stirBoost = Math.min(0.95, 0.42 + this.flare * 0.20);
          return true;
        }
        return false;
      },

      // Helpers de Debug para testes rápidos
      debugSetState(mode) {
        if (mode === 'ember') {
          this.state = 'ember';
          this.flare = 0;
          this.coalReserve = 0;
          this.pendingFlare = 0;
          this.stirBoost = 0;
        } else if (mode === 'max') {
          this.state = 'lit';
          this.flare = 2.15;
          this.coalReserve = 2.0;
          this.stirBoost = 0.5;
        } else {
          this.state = 'lit';
          this.flare = 1.0;
          this.coalReserve = 0.9;
          this.stirBoost = 0.25;
        }
      },

      update(dt, time, radiusScale, infiniteFuel) {
        const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));

        // Decaimento suave do pico momentâneo ("mexida no fogo" estabilizando)
        if (this.stirBoost > 0) {
          this.stirBoost = Math.max(0, this.stirBoost - safeDt * (0.55 + this.stirBoost * 0.65));
        }

        // 1. Dinâmica de queima (no braseiro melhorado, consome 40% mais devagar!)
        const effMult = this.upgradeLevel >= 1 ? 0.60 : 1.0;
        if (this.state === 'lit' && !infiniteFuel) {
          if (this.coalReserve > 0.001) {
            const coalConsume = Math.min(this.coalReserve, safeDt * effMult * (0.011 + 0.007 * Math.min(1.6, this.flare)));
            this.coalReserve -= coalConsume;
            if (this.flare < 0.78) {
              this.flare = Math.min(0.78, this.flare + coalConsume * 1.65);
            }
          }

          // Consumo não-linear: chama muito forte abre muita luz, porém dura bem menos!
          const burnRate = (0.017 + Math.pow(Math.max(0, this.flare), 1.85) * 0.044) * effMult;
          this.flare = Math.max(0, this.flare - safeDt * burnRate);

          if (this.flare <= 0.025 && this.coalReserve <= 0.01) {
            this.state = 'ember';
            this.flare = 0;
            this.coalReserve = 0;
            this.stirBoost = 0;
          }
        }

        const targetLevel = this.state === 'lit' ? Math.max(0.08, this.flare + this.stirBoost) : 0.0;
        const lerpRate = targetLevel > this.fireLevel ? 8.5 : 3.2; // sobe rápido ao mexer no fogo, estabiliza suave!
        this.fireLevel += (targetLevel - this.fireLevel) * Math.min(1.0, safeDt * lerpRate);

        const flicker =
          1.0 +
          Math.sin(time * 7.3) * 0.055 +
          Math.sin(time * 13.7 + 1.2) * 0.035 +
          Math.sin(time * 23.1 + 2.7) * 0.02;

        const lvl = this.fireLevel;
        this.currentFlicker = this.state === 'ember' ? (0.06 + 0.025 * Math.sin(time * 3.1)) : (flicker * Math.min(1.55, 0.25 + lvl * 0.75));

        coalMat.uniforms.uTime.value = time;
        sparkMat.uniforms.uTime.value = time;
        smokeMat.uniforms.uTime.value = time;

        const showFlames = lvl > 0.04;
        const flameScaleW = 0.42 + Math.pow(Math.min(2.2, lvl), 0.72) * 0.58;
        const flameScaleH = 0.28 + Math.pow(Math.min(2.2, lvl), 0.88) * 0.74;
        for (let i = 0; i < flameMats.length; i++) {
          flameMeshes[i].visible = showFlames;
          flameMeshes[i].scale.set(flameScaleW, flameScaleH, flameScaleW);
          flameMats[i].uniforms.uTime.value = time;
          flameMats[i].uniforms.uIntensity.value = Math.min(1.35, (0.25 + lvl * 0.72) + (flicker - 1.0) * 1.4);
        }

        sparks.visible = lvl > 0.14;
        smoke.visible = lvl > 0.05 || this.state === 'ember';

        const rScale = radiusScale || 1.0;
        if (this.state === 'ember') {
          // Estado de brasa: luminosidade praticamente nula (os ratos avançam quase até o braseiro!)
          const emberPulse = 0.85 + 0.15 * Math.sin(time * 2.8);
          light.intensity = 2.6 * emberPulse;
          light.distance = 4.2;
          lowLight.intensity = 2.2 * emberPulse;
          lowLight.distance = 3.2;
          glowSprite.visible = true;
          glowSprite.scale.set(1.35 * emberPulse, 1.35 * emberPulse, 1);
          glowMat.opacity = 0.16;
          groundGlowMat.opacity = 0.05;
          this.effectiveRadius = 0.95;
        } else {
          // Chama ativa: raio de luz cresce com a força do fogo (braseiro melhorado ganha leve bônus de +12%!)
          const upgLightBoost = this.upgradeLevel >= 1 ? 1.12 : 1.0;
          const powerRadiusMult = (0.34 + Math.pow(Math.min(2.25, lvl), 0.62) * 0.66) * upgLightBoost;
          light.intensity = 56 * flicker * (0.18 + Math.pow(lvl, 0.88) * 0.82) * (0.8 + 0.2 * rScale) * upgLightBoost;
          light.distance = 28 * rScale * powerRadiusMult;
          light.position.x = position.x + Math.sin(time * 6.1) * 0.07;
          light.position.z = position.z + Math.cos(time * 5.3) * 0.07;

          lowLight.intensity = 12 * flicker * (0.25 + lvl * 0.75);
          lowLight.distance = 16 * rScale * powerRadiusMult;

          glowSprite.visible = true;
          const gs = (1.9 + lvl * 2.9) * flicker;
          glowSprite.scale.set(gs, gs, 1);
          glowMat.opacity = Math.min(0.72, 0.18 + lvl * 0.37);
          groundGlowMat.opacity = Math.min(0.40, 0.08 + lvl * 0.20);

          this.effectiveRadius = 4.55 * rScale * powerRadiusMult;
        }
      },
    };

    return brazierApi;
  }

  global.PlagueEnv = {
    createStoneFloor,
    createBrazier,
    createFlameMaterial,
    createGlowTexture,
  };
})(window);
