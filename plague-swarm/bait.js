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

  function hash2D(ix, iy, seed) {
    let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise2D(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = hash2D(ix, iy, seed);
    const n10 = hash2D(ix + 1, iy, seed);
    const n01 = hash2D(ix, iy + 1, seed);
    const n11 = hash2D(ix + 1, iy + 1, seed);
    return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
  }

  function fbm2D(x, y, octaves, seed) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let freq = 1;
    for (let o = 0; o < octaves; o++) {
      sum += noise2D(x * freq, y * freq, seed + o * 31) * amp;
      norm += amp;
      freq *= 2.05;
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

  // Gera texturas PBR realistas 512x512 de mancha de sangue coagulado, oxidado, com estrias e respingos
  function createRealisticBloodStainTextures() {
    const size = 512;
    const diffC = document.createElement('canvas');
    const alphaC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    diffC.width = alphaC.width = roughC.width = bumpC.width = size;
    diffC.height = alphaC.height = roughC.height = bumpC.height = size;

    const dCtx = diffC.getContext('2d');
    const aCtx = alphaC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    const dImg = dCtx.createImageData(size, size);
    const aImg = aCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    const dData = dImg.data;
    const aData = aImg.data;
    const rData = rImg.data;
    const bData = bImg.data;

    for (let py = 0; py < size; py++) {
      const ny = (py / size - 0.5) * 2.0;
      for (let px = 0; px < size; px++) {
        const nx = (px / size - 0.5) * 2.0;
        const r = Math.hypot(nx, ny);
        const ang = Math.atan2(ny, nx);

        // Domain warping orgânico para bordas irregulares de poça real (zero círculo artificial!)
        const w1 = fbm2D(nx * 2.6 + 5.1, ny * 2.6 - 3.4, 4, 101);
        const w2 = fbm2D(nx * 6.8 - 2.2, ny * 6.8 + 4.7, 3, 211);
        const clot = fbm2D(nx * 14.0 + w1 * 2.0, ny * 14.0 + w2 * 2.0, 3, 307);

        // Estrias radiais sutis (como patinhas de ratos arrastando sangue para fora)
        const streakWave = fbm2D(Math.cos(ang) * 4.5 + r * 2.2, Math.sin(ang) * 4.5 + r * 2.2, 3, 419);
        const radialSmear = smoothstep(0.56, 0.84, streakWave) * (1.0 - smoothstep(0.32, 0.92, r + (w1 - 0.5) * 0.25));

        const distortedR = r + (w1 - 0.5) * 0.42 + (w2 - 0.5) * 0.16;
        // Poça principal coagulada com borda nítida-orgânica
        const poolMask = 1.0 - smoothstep(0.30, 0.62, distortedR);
        // Núcleo espesso/coagulado mais escuro no centro
        const thickCore = 1.0 - smoothstep(0.08, 0.42, distortedR + (clot - 0.5) * 0.22);

        // Gotículas/respingos finos irregulares ao redor
        const spatterField = fbm2D(nx * 22.0 + 1.7, ny * 22.0 - 8.3, 2, 521);
        const spatter = smoothstep(0.75, 0.84, spatterField) * (1.0 - smoothstep(0.45, 0.95, r)) * smoothstep(0.20, 0.38, r);

        const alpha = Math.min(1.0, Math.max(poolMask * 0.95, radialSmear * 0.72, spatter * 0.85));

        // Coloração PBR legível de sangue real sobre pedra sob luz de fogo:
        // núcleo coagulado bordô-escuro -> intermediário carmesim profundo -> bordas secas oxidadas
        const edgeDry = smoothstep(0.16, 0.56, distortedR);
        let red   = 78 + (1.0 - thickCore) * 76 + clot * 22 - edgeDry * 32;
        let green = 8 + (1.0 - thickCore) * 9 + edgeDry * 8;
        let blue  = 7 + (1.0 - thickCore) * 7 + edgeDry * 6;

        // Variação de coágulos mais escuros dentro da poça
        const darkClot = smoothstep(0.56, 0.85, clot) * poolMask;
        red   *= (1.0 - darkClot * 0.45);
        green *= (1.0 - darkClot * 0.60);
        blue  *= (1.0 - darkClot * 0.60);

        // Rugosidade realista fosca/coagulada (SEM superfície brilhante/plástica!)
        const rough = 0.88 - thickCore * 0.28 - poolMask * 0.06 + clot * 0.12;
        const bump = 100 + thickCore * 105 + clot * 50;

        const idx = (py * size + px) * 4;
        dData[idx]     = clampByte(red);
        dData[idx + 1] = clampByte(green);
        dData[idx + 2] = clampByte(blue);
        dData[idx + 3] = 255;

        const aByte = clampByte(alpha * 255);
        aData[idx] = aData[idx + 1] = aData[idx + 2] = aByte;
        aData[idx + 3] = 255;

        const rByte = clampByte(Math.max(0.56, Math.min(0.96, rough)) * 255);
        rData[idx] = rData[idx + 1] = rData[idx + 2] = rByte;
        rData[idx + 3] = 255;

        const bByte = clampByte(bump);
        bData[idx] = bData[idx + 1] = bData[idx + 2] = bByte;
        bData[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(diffC);
    const alphaMap = new THREE.CanvasTexture(alphaC);
    const roughnessMap = new THREE.CanvasTexture(roughC);
    const bumpMap = new THREE.CanvasTexture(bumpC);
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    return { map, alphaMap, roughnessMap, bumpMap };
  }

  // Gera texturas PBR viscerais de carne crua meio podre (fibras escuras, manchas arroxeadas/esverdeadas, fáscia suja)
  function createRottenMeatTextures() {
    const size = 256;
    const diffC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    diffC.width = roughC.width = bumpC.width = size;
    diffC.height = roughC.height = bumpC.height = size;

    const dCtx = diffC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    const dImg = dCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;

        // Fibras musculares alongadas + dobras rasgadas
        const warp = fbm2D(u * 4.5, v * 4.5, 3, 601) * 1.4;
        const fibers = fbm2D(u * 18.0 + warp, v * 5.0 - warp * 0.5, 3, 709);
        const rotPatch = fbm2D(u * 3.8 + 4.2, v * 3.8 - 2.9, 3, 811);
        const fascia = smoothstep(0.64, 0.84, fbm2D(u * 8.5 - 1.3, v * 6.5 + 3.7, 3, 919));

        // Base de carne crua legível sob luz de fogo (bordô/vermelho-carne com contraste real)
        let r = 132 + fibers * 76;
        let g = 28 + fibers * 26;
        let b = 24 + fibers * 22;

        // Manchas lívidas/esverdeadas-acinzentadas de carne meio podre
        const rot = smoothstep(0.46, 0.76, rotPatch);
        r = r * (1.0 - rot * 0.58) + 98 * rot * 0.58;
        g = g * (1.0 - rot * 0.55) + 114 * rot * 0.55;
        b = b * (1.0 - rot * 0.52) + 80 * rot * 0.52;

        // Veios e bordas claros de gordura/fáscia amarelada-suja (dá leitura imediata de carne!)
        r = r * (1.0 - fascia * 0.78) + 218 * fascia * 0.78;
        g = g * (1.0 - fascia * 0.78) + 194 * fascia * 0.78;
        b = b * (1.0 - fascia * 0.78) + 148 * fascia * 0.78;

        // Fendas escuras entre fibras rasgadas
        const tear = smoothstep(0.36, 0.16, fibers);
        r *= (1.0 - tear * 0.52);
        g *= (1.0 - tear * 0.58);
        b *= (1.0 - tear * 0.58);

        // Rugosidade realista de carne crua/envelhecida (SEM brilho plástico/verniz!)
        const rough = 0.58 + rot * 0.24 + fascia * 0.10 + tear * 0.14;
        const bump = 85 + fibers * 135 + fascia * 40 - tear * 70;

        const idx = (py * size + px) * 4;
        dImg.data[idx]     = clampByte(r);
        dImg.data[idx + 1] = clampByte(g);
        dImg.data[idx + 2] = clampByte(b);
        dImg.data[idx + 3] = 255;

        const rb = clampByte(Math.max(0.55, Math.min(0.95, rough)) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rb;
        rImg.data[idx + 3] = 255;

        const bb = clampByte(bump);
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bb;
        bImg.data[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(diffC);
    const roughnessMap = new THREE.CanvasTexture(roughC);
    const bumpMap = new THREE.CanvasTexture(bumpC);
    map.wrapS = map.wrapT = roughnessMap.wrapS = roughnessMap.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    return { map, roughnessMap, bumpMap };
  }

  // Constrói um pedaço de carne crua/meio podre rasgado e assimétrico (ZERO forma redondinha ou osso de desenho!)
  function createRottenMeatChunkMesh(meatTex, isCursor, seed) {
    const group = new THREE.Group();
    const rand = mulberry32(seed || 5150);

    const meatMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: meatTex.map,
      roughnessMap: meatTex.roughnessMap,
      bumpMap: meatTex.bumpMap,
      bumpScale: 0.055,
      roughness: 1.0,
      metalness: 0.0,
      emissive: new THREE.Color(0x3a120f),
      emissiveIntensity: isCursor ? 0.28 : 0.04,
    });

    // Massa principal rasgada e irregular (achatada, torcida e cheia de reentrâncias orgânicas)
    const mainGeom = new THREE.IcosahedronGeometry(0.28, 3);
    const pos = mainGeom.attributes.position;
    const sOff = rand() * 20.0;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Alonga e achata de forma irregular como um retalho rasgado de carne
      x *= 1.55;
      y *= 0.46;
      z *= 1.05;

      const n1 = Math.sin(x * 7.2 + sOff) * Math.cos(z * 6.8 - sOff) + Math.sin(y * 11.0 + x * 5.0) * 0.5;
      const n2 = Math.sin(x * 16.5 - z * 14.2 + sOff) * Math.cos(y * 19.0 + z * 12.0);
      const tearCut = (x > 0.12 && z > 0.04) ? -0.11 : 0.0; // mordida/rasgo assimétrico em um lado

      x += n1 * 0.065 + n2 * 0.025 + tearCut;
      y += n1 * 0.042 + n2 * 0.020;
      z += n1 * 0.060 - n2 * 0.025;
      // Base levemente achatada para assentar naturalmente no chão
      if (y < -0.10) y = -0.10 + (y + 0.10) * 0.35;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    mainGeom.computeVertexNormals();

    const mainMesh = new THREE.Mesh(mainGeom, meatMat);
    group.add(mainMesh);

    // 2 retalhos/tiras rasgadas menores grudadas lateralmente (quebra qualquer silhueta redonda!)
    for (let s = 0; s < 2; s++) {
      const scrapGeom = new THREE.IcosahedronGeometry(0.13, 2);
      const sPos = scrapGeom.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        let x = sPos.getX(i) * (1.7 + s * 0.4);
        let y = sPos.getY(i) * 0.34;
        let z = sPos.getZ(i) * 0.72;
        const d = Math.sin(x * 14.0 + s * 5.0) * 0.025;
        sPos.setXYZ(i, x + d, y + d * 0.5, z - d);
      }
      sPos.needsUpdate = true;
      scrapGeom.computeVertexNormals();
      const scrap = new THREE.Mesh(scrapGeom, meatMat);
      scrap.position.set(s === 0 ? 0.24 : -0.22, -0.02, s === 0 ? 0.10 : -0.12);
      scrap.rotation.set(0.12 * (s === 0 ? 1 : -1), 0.7 + s * 1.4, 0.15);
      group.add(scrap);
    }

    return group;
  }

  function createBaitSystem(scene) {
    const bloodTex = createRealisticBloodStainTextures();
    const meatTex = createRottenMeatTextures();

    // Meshes 3D de carne para Mão Esquerda e Mão Direita
    const handMeatMeshes = {
      left: createRottenMeatChunkMesh(meatTex, true, 1024),
      right: createRottenMeatChunkMesh(meatTex, true, 1409),
    };
    handMeatMeshes.left.scale.set(1.08, 1.08, 1.08);
    handMeatMeshes.right.scale.set(1.08, 1.08, 1.08);
    handMeatMeshes.left.visible = false;
    handMeatMeshes.right.visible = false;
    scene.add(handMeatMeshes.left);
    scene.add(handMeatMeshes.right);

    const handMeatPos = {
      left: new THREE.Vector3(0, 1.54, 0),
      right: new THREE.Vector3(0, 1.54, 0),
    };

    const MAX_BAITS = 6;
    const MAX_STAINS = 12;
    const baits = [];
    const stains = [];

    for (let i = 0; i < MAX_BAITS; i++) {
      const mesh = createRottenMeatChunkMesh(meatTex, false, 2000 + i * 73);
      mesh.visible = false;
      scene.add(mesh);
      baits.push({
        active: false,
        falling: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        amount: 0,
        eatingCount: 0,
        stainRef: null,
        mesh,
      });
    }

    // Manchas de sangue PBR reais (reagem à iluminação do fogo/tocha com centro coagulado úmido e bordas secas!)
    const stainGeom = new THREE.PlaneGeometry(3.0, 3.0);
    for (let i = 0; i < MAX_STAINS; i++) {
      const mat = new THREE.MeshLambertMaterial({
        color: 0x9c1c18,
        map: bloodTex.map,
        alphaMap: bloodTex.alphaMap,
        bumpMap: bloodTex.bumpMap,
        bumpScale: 0.03,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const mesh = new THREE.Mesh(stainGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.012;
      mesh.receiveShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      stains.push({
        active: false,
        age: 0,
        targetScale: 1.0,
        currentScale: 0.25,
        mesh,
        mat,
      });
    }

    let baitCursor = 0;
    let stainCursor = 0;

    function allocateStain(x, z) {
      const st = stains[stainCursor];
      stainCursor = (stainCursor + 1) % MAX_STAINS;
      st.active = true;
      st.age = 0;
      st.currentScale = 0.32;
      st.targetScale = 0.92 + Math.random() * 0.46;
      st.mesh.position.set(x, 0.012, z);
      st.mesh.rotation.z = Math.random() * Math.PI * 2;
      st.mesh.scale.set(st.currentScale, st.currentScale, 1);
      st.mesh.visible = true;
      st.mat.opacity = 0.0;
      return st;
    }

    function spawnThrownMeat(x, y, z, vx, vy, vz) {
      const b = baits[baitCursor];
      baitCursor = (baitCursor + 1) % MAX_BAITS;
      b.active = true;
      b.falling = true;
      b.x = x;
      b.y = Math.max(0.35, y);
      b.z = z;
      b.vx = vx || 0;
      b.vy = vy !== undefined ? vy : 0.5;
      b.vz = vz || 0;
      b.amount = 1.0;
      b.eatingCount = 0;
      b.stainRef = null;
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.set(
        (Math.random() - 0.5) * 0.5,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.5
      );
      b.mesh.scale.set(1.12, 1.12, 1.12);
      b.mesh.visible = true;
      return b;
    }

    return {
      baits,
      meatTex,
      bloodTex,
      holding: { left: false, right: false },
      handMeatPos,
      allocateStain,

      pickUpMeat(hand, startX, startZ) {
        if (hand !== 'left' && hand !== 'right') return false;
        this.holding[hand] = true;
        if (typeof startX === 'number' && typeof startZ === 'number') {
          handMeatPos[hand].set(startX, 1.54, startZ);
        }
        return true;
      },

      // Todos os itens caídos no chão podem ser pegos novamente (enquanto restar pedaço de carne!)
      hitTestGroundMeat(worldX, worldZ) {
        let best = null;
        let bestDist = 0.95;
        for (let i = 0; i < baits.length; i++) {
          const b = baits[i];
          if (!b.active || b.falling || b.amount < 0.22) continue;
          const d = Math.hypot(worldX - b.x, worldZ - b.z);
          if (d < bestDist) {
            bestDist = d;
            best = b;
          }
        }
        return best;
      },

      pickUpGroundMeat(b, hand) {
        if (!b || !b.active || (hand !== 'left' && hand !== 'right')) return false;
        b.active = false;
        b.mesh.visible = false;
        this.holding[hand] = true;
        handMeatPos[hand].set(b.x, 1.54, b.z);
        return true;
      },

      isHoldingAny() {
        return this.holding.left || this.holding.right;
      },

      // Soltar no lugar ou arremessar fisicamente com velocidade/direção do gesto de arraste
      throwMeatFromHand(hand, vx, vy, vz) {
        if (!this.holding[hand]) return false;
        this.holding[hand] = false;
        const p = handMeatPos[hand];
        spawnThrownMeat(p.x, p.y, p.z, vx, vy, vz);
        return true;
      },

      // Quando a carne na mão encosta nos ratos, ela cai imediatamente no chão ali mesmo!
      dropHeldMeat(hand) {
        if (!this.holding[hand]) return false;
        this.holding[hand] = false;
        const p = handMeatPos[hand];
        const ang = Math.random() * Math.PI * 2;
        spawnThrownMeat(p.x, p.y, p.z, Math.cos(ang) * 0.65, 0.4, Math.sin(ang) * 0.65);
        return true;
      },

      // Compatibilidade para modo demo (?demoBait)
      throwMeat(x, z) {
        spawnThrownMeat(x, 1.45, z, 0, -1.2, 0);
      },

      update(dt, time, params, handAnchor, camRight, hideHeldInUi) {
        const sideOffset = 0.62;
        const followLerp = 1.0 - Math.exp(-15.0 * dt);
        const rx = camRight ? camRight.x : 0.85;
        const rz = camRight ? camRight.z : -0.53;

        const hands = ['left', 'right'];
        for (let h = 0; h < 2; h++) {
          const hand = hands[h];
          const mesh = handMeatMeshes[hand];
          const show = this.holding[hand] && params.interactiveMouse;
          mesh.visible = show && !hideHeldInUi;
          if (show && handAnchor) {
            const sign = hand === 'left' ? -1 : 1;
            const tx = handAnchor.x + rx * sign * sideOffset;
            const tz = handAnchor.z + rz * sign * sideOffset;
            const ty = 1.54 + Math.sin(time * 3.8 + h * 1.7) * 0.04; // SEMPRE acima do braseiro!
            handMeatPos[hand].x += (tx - handMeatPos[hand].x) * followLerp;
            handMeatPos[hand].z += (tz - handMeatPos[hand].z) * followLerp;
            handMeatPos[hand].y += (ty - handMeatPos[hand].y) * followLerp;

            mesh.position.copy(handMeatPos[hand]);
            mesh.rotation.set(
              0.22 + Math.sin(time * 2.4 + h) * 0.07,
              time * 0.55 + h * 1.5,
              -0.16 * sign + Math.cos(time * 2.1 + h) * 0.07
            );
          }
        }

        for (let i = 0; i < MAX_BAITS; i++) {
          const b = baits[i];
          if (!b.active) continue;

          if (b.falling) {
            b.vy -= 17.5 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.z += b.vz * dt;
            b.x = Math.max(-16.5, Math.min(16.5, b.x));
            b.z = Math.max(-11.5, Math.min(11.5, b.z));
            b.mesh.rotation.x += dt * 3.8;
            b.mesh.rotation.z += dt * 2.2;
            if (b.y <= 0.12) {
              b.y = 0.12;
              if (Math.abs(b.vy) > 2.4) {
                b.vy = Math.abs(b.vy) * 0.26;
                b.vx *= 0.48;
                b.vz *= 0.48;
              } else {
                b.falling = false;
                b.vx = 0;
                b.vy = 0;
                b.vz = 0;
                b.mesh.rotation.x = 0.06;
                b.stainRef = allocateStain(b.x, b.z);
              }
            }
            b.mesh.position.set(b.x, b.y, b.z);
          } else {
            const eatRate = 0.025 + Math.min(1.0, b.eatingCount / 42.0) * 0.135;
            b.amount -= eatRate * dt;

            if (b.stainRef) {
              const eatenFrac = 1.0 - Math.max(0, b.amount);
              const desired = 0.38 + eatenFrac * b.stainRef.targetScale;
              b.stainRef.currentScale += (desired - b.stainRef.currentScale) * Math.min(1.0, dt * 3.5);
              b.stainRef.mesh.scale.set(b.stainRef.currentScale, b.stainRef.currentScale, 1);
              b.stainRef.mat.opacity = Math.min(0.95, 0.42 + eatenFrac * 0.55);
            }

            if (b.amount <= 0) {
              b.active = false;
              b.amount = 0;
              b.mesh.visible = false;
            } else {
              const sc = (0.28 + 0.87 * b.amount);
              b.mesh.scale.set(sc, sc * 0.85, sc);
              const shake = b.eatingCount > 2 ? 0.024 : 0.0;
              b.mesh.position.set(
                b.x + (Math.random() - 0.5) * shake,
                0.07 + 0.06 * b.amount,
                b.z + (Math.random() - 0.5) * shake
              );
            }
          }
        }

        for (let i = 0; i < MAX_STAINS; i++) {
          const st = stains[i];
          if (!st.active) continue;
          st.age += dt;
          if (st.age > 55.0) {
            st.mat.opacity = Math.max(0, st.mat.opacity - dt * 0.04);
            if (st.mat.opacity <= 0.01) {
              st.active = false;
              st.mesh.visible = false;
            }
          }
        }
      },
    };
  }

  global.PlagueBait = {
    createBaitSystem,
  };
})(window);
