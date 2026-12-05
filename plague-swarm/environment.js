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

  function createStoneTextures() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    diffCanvas.width = bumpCanvas.width = roughCanvas.width = size;
    diffCanvas.height = bumpCanvas.height = roughCanvas.height = size;

    const dCtx = diffCanvas.getContext('2d');
    const bCtx = bumpCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');

    const rand = mulberry32(134809);

    // Base de argamassa escura nas fendas
    dCtx.fillStyle = '#141110';
    dCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#101010';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e8e8e8';
    rCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const rowH = size / rows;

    for (let row = 0; row < rows; row++) {
      const cols = 4 + (row % 2);
      const colW = size / cols;
      const offsetX = (row % 2) * (colW * 0.48);

      for (let col = -1; col <= cols; col++) {
        const gap = 3.2;
        const x = col * colW + offsetX + gap * 0.5;
        const y = row * rowH + gap * 0.5;
        const w = colW - gap;
        const h = rowH - gap;

        const tone = 56 + Math.floor(rand() * 28);
        const warm = Math.floor(rand() * 16);
        const r = tone + warm;
        const g = tone + Math.floor(warm * 0.65);
        const b = tone - 5 + Math.floor(rand() * 8);

        const bumpVal = 155 + Math.floor(rand() * 65);
        const roughVal = 110 + Math.floor(rand() * 90);

        // Desenha pedra com cantos levemente arredondados
        const drawTile = (ctx, fill, inset) => {
          const rx = x + inset;
          const ry = y + inset;
          const rw = w - inset * 2;
          const rh = h - inset * 2;
          const rad = 4;
          ctx.beginPath();
          ctx.moveTo(rx + rad, ry);
          ctx.lineTo(rx + rw - rad, ry);
          ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
          ctx.lineTo(rx + rw, ry + rh - rad);
          ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
          ctx.lineTo(rx + rad, ry + rh);
          ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
          ctx.lineTo(rx, ry + rad);
          ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        };

        // Chanfro externo
        drawTile(dCtx, `rgb(${Math.max(12, r - 14)}, ${Math.max(10, g - 14)}, ${Math.max(10, b - 14)})`, 0);
        drawTile(dCtx, `rgb(${r}, ${g}, ${b})`, 2.2);

        drawTile(bCtx, `rgb(${Math.floor(bumpVal * 0.6)}, ${Math.floor(bumpVal * 0.6)}, ${Math.floor(bumpVal * 0.6)})`, 0);
        drawTile(bCtx, `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`, 2.6);

        drawTile(rCtx, `rgb(${roughVal}, ${roughVal}, ${roughVal})`, 1.5);

        // Manchas sutis de umidade e desgaste na pedra
        const spots = 4 + Math.floor(rand() * 5);
        for (let s = 0; s < spots; s++) {
          const sx = x + rand() * w;
          const sy = y + rand() * h;
          const sr = 6 + rand() * 18;
          const dark = rand() > 0.45;
          const grad = dCtx.createRadialGradient(sx, sy, 1, sx, sy, sr);
          grad.addColorStop(0, dark ? 'rgba(12, 10, 9, 0.28)' : 'rgba(115, 96, 78, 0.16)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          dCtx.fillStyle = grad;
          dCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

          if (dark) {
            const rGrad = rCtx.createRadialGradient(sx, sy, 1, sx, sy, sr);
            rGrad.addColorStop(0, 'rgba(55, 55, 55, 0.45)'); // mais liso/úmido
            rGrad.addColorStop(1, 'rgba(55, 55, 55, 0)');
            rCtx.fillStyle = rGrad;
            rCtx.fillRect(x + 2, y + 2, w - 4, h - 4);
          }
        }

        // Rachadura sutil ocasional
        if (rand() < 0.32) {
          const cx1 = x + 6 + rand() * (w - 12);
          const cy1 = y + 6 + rand() * (h - 12);
          const cx2 = cx1 + (rand() - 0.5) * 34;
          const cy2 = cy1 + (rand() - 0.5) * 24;
          dCtx.strokeStyle = 'rgba(10, 8, 8, 0.55)';
          dCtx.lineWidth = 1.2;
          dCtx.beginPath();
          dCtx.moveTo(cx1, cy1);
          dCtx.lineTo((cx1 + cx2) * 0.5 + (rand() - 0.5) * 8, (cy1 + cy2) * 0.5 + (rand() - 0.5) * 6);
          dCtx.lineTo(cx2, cy2);
          dCtx.stroke();

          bCtx.strokeStyle = 'rgba(20, 20, 20, 0.75)';
          bCtx.lineWidth = 1.5;
          bCtx.beginPath();
          bCtx.moveTo(cx1, cy1);
          bCtx.lineTo(cx2, cy2);
          bCtx.stroke();
        }
      }
    }

    // Granulação fina para textura de pedra real
    const dImg = dCtx.getImageData(0, 0, size, size);
    const bImg = bCtx.getImageData(0, 0, size, size);
    const dData = dImg.data;
    const bData = bImg.data;
    for (let i = 0; i < dData.length; i += 4) {
      const n = (rand() - 0.5) * 16;
      dData[i] = Math.min(255, Math.max(0, dData[i] + n));
      dData[i + 1] = Math.min(255, Math.max(0, dData[i + 1] + n));
      dData[i + 2] = Math.min(255, Math.max(0, dData[i + 2] + n));
      const bn = (rand() - 0.5) * 24;
      const bv = Math.min(255, Math.max(0, bData[i] + bn));
      bData[i] = bData[i + 1] = bData[i + 2] = bv;
    }
    dCtx.putImageData(dImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const makeTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(16, 16);
      tex.anisotropy = 4;
      if (isColor && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      return tex;
    };

    return {
      map: makeTex(diffCanvas, true),
      bumpMap: makeTex(bumpCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
    };
  }

  function createStoneFloor(scene) {
    const textures = createStoneTextures();
    const geom = new THREE.PlaneGeometry(130, 130, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: 0.16,
      roughnessMap: textures.roughnessMap,
      roughness: 0.74,
      metalness: 0.10,
    });
    const floor = new THREE.Mesh(geom, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    scene.add(floor);
    return floor;
  }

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
          float sway = sin(uTime * 6.2 + h * 4.5 + uSeed) * 0.12 * h * h;
          float swayZ = cos(uTime * 5.1 + h * 3.8 + uSeed * 1.7) * 0.08 * h * h;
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
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv;
          float x = (uv.x - 0.5) * 2.0;
          float y = uv.y;

          float n = fbm(vec2(x * 2.1 + uSeed, y * 3.2 - uTime * 3.6));
          float n2 = fbm(vec2(x * 4.0 - uSeed, y * 5.0 - uTime * 5.8));

          float taper = mix(0.95, 0.08, pow(y, 0.85));
          float shape = 1.0 - abs(x + (n - 0.5) * 0.55 * y) / max(0.05, taper);
          float vertical = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.45, 1.0, y + (n2 - 0.45) * 0.35));

          float flame = clamp(shape * vertical * (0.85 + n * 0.55), 0.0, 1.0);
          float core = smoothstep(0.42, 0.92, flame) * (1.0 - y * 0.65);

          vec3 colOuter = vec3(0.85, 0.16, 0.02);
          vec3 colMid = vec3(1.0, 0.48, 0.08);
          vec3 colCore = vec3(1.0, 0.92, 0.62);

          vec3 col = mix(colOuter, colMid, smoothstep(0.08, 0.55, flame));
          col = mix(col, colCore, core);

          float alpha = smoothstep(0.06, 0.45, flame) * uIntensity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.1 + core * 0.5), alpha * 0.92);
        }
      `,
    });
  }

  function createGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 220, 150, 1.0)');
    g.addColorStop(0.25, 'rgba(255, 125, 35, 0.65)');
    g.addColorStop(0.6, 'rgba(210, 55, 10, 0.18)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createBrazier(scene, position) {
    const group = new THREE.Group();
    group.position.copy(position);

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1b191a,
      roughness: 0.62,
      metalness: 0.78,
    });

    // Base / anel inferior
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 18), ironMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.06;
    group.add(baseRing);

    // 4 pernas de ferro forjado
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.72, 6), ironMat);
      leg.position.set(Math.cos(ang) * 0.52, 0.36, Math.sin(ang) * 0.52);
      leg.rotation.z = Math.cos(ang) * 0.22;
      leg.rotation.x = -Math.sin(ang) * 0.22;
      group.add(leg);
    }

    // Bacia inferior
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.42, 0.28, 12), ironMat);
    bowl.position.y = 0.58;
    group.add(bowl);

    // Anéis da cesta de ferro (grades para deixar ver as brasas)
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 20), ironMat);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 0.84;
    group.add(midRing);

    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 8, 20), ironMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 1.12;
    group.add(topRing);

    // Hastes verticais da cesta
    const barCount = 10;
    for (let i = 0; i < barCount; i++) {
      const ang = (i / barCount) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 5), ironMat);
      bar.position.set(Math.cos(ang) * 0.75, 0.86, Math.sin(ang) * 0.75);
      bar.rotation.z = -Math.cos(ang) * 0.30;
      bar.rotation.x = Math.sin(ang) * 0.30;
      group.add(bar);
    }

    // Monte de brasas incandescentes
    const emberMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        uniform float uTime;

        void main() {
          float cells = sin(vPos.x * 16.0) * cos(vPos.z * 16.0) + sin(vPos.y * 22.0 + uTime * 2.4) * 0.5;
          float pulse = 0.65 + 0.35 * sin(uTime * 3.8 + vPos.x * 7.0 - vPos.z * 5.0);
          float heat = smoothstep(-0.35, 0.9, cells * 0.55 + pulse * 0.65);

          vec3 charCol = vec3(0.10, 0.04, 0.03);
          vec3 redCol = vec3(0.95, 0.18, 0.02);
          vec3 hotCol = vec3(1.0, 0.78, 0.24);

          vec3 col = mix(charCol, redCol, smoothstep(0.15, 0.65, heat));
          col = mix(col, hotCol, smoothstep(0.62, 1.0, heat));
          gl_FragColor = vec4(col * 1.35, 1.0);
        }
      `,
    });

    const embers = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 10), emberMat);
    embers.scale.set(1.0, 0.52, 1.0);
    embers.position.y = 0.88;
    group.add(embers);

    // Chamas multi-planos cruzados
    const flameMats = [];
    const flamePlaneGeom = new THREE.PlaneGeometry(1.45, 2.15, 4, 8);
    flamePlaneGeom.translate(0, 1.02, 0);

    for (let i = 0; i < 3; i++) {
      const fm = createFlameMaterial(i * 2.13);
      flameMats.push(fm);
      const mesh = new THREE.Mesh(flamePlaneGeom, fm);
      mesh.rotation.y = (i / 3) * Math.PI;
      mesh.position.y = 0.88;
      group.add(mesh);
    }

    // Halo de brilho suave
    const glowTex = createGlowTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8b36,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, 1.45, 0);
    glowSprite.scale.set(4.6, 4.6, 1);
    group.add(glowSprite);

    // Brilho sutil de brasas no chão sob o braseiro
    const groundGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xff5a18,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), groundGlowMat);
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = 0.02;
    group.add(groundGlow);

    // Partículas de brasas/faíscas subindo do braseiro
    const sparkCount = 46;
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
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vLife;
        void main() {
          float life = fract(aSeed + uTime * (0.24 + fract(aSeed * 7.13) * 0.22));
          vLife = life;
          float angle = aSeed * 6.28318 + uTime * (0.9 + fract(aSeed * 3.7) * 0.9) + life * 2.5;
          float radius = (0.15 + fract(aSeed * 13.7) * 0.55) * (1.0 + life * 1.45);
          vec3 p = vec3(
            cos(angle) * radius,
            0.95 + life * 4.4,
            sin(angle) * radius
          );
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (3.5 + fract(aSeed * 5.1) * 3.5) * (1.0 - life * 0.65) * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.05, d);
          vec3 col = mix(vec3(1.0, 0.85, 0.4), vec3(1.0, 0.28, 0.04), vLife);
          float alpha = core * smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.65, 1.0, vLife));
          gl_FragColor = vec4(col, alpha * 0.95);
        }
      `,
    });
    const sparks = new THREE.Points(sparkGeom, sparkMat);
    group.add(sparks);

    // Luz principal do braseiro
    const light = new THREE.PointLight(0xff7d2c, 52, 26, 1.5);
    light.position.set(position.x, 2.35, position.z);
    scene.add(light);

    // Segunda luz rasa quente para dar brilho lateral nas pedras
    const lowLight = new THREE.PointLight(0xff4a12, 18, 16, 1.7);
    lowLight.position.set(position.x, 0.75, position.z);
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
      },
      update(time, radiusScale) {
        const flicker =
          1.0 +
          Math.sin(time * 7.3) * 0.055 +
          Math.sin(time * 13.7 + 1.2) * 0.035 +
          Math.sin(time * 23.1 + 2.7) * 0.02;
        this.currentFlicker = flicker;

        emberMat.uniforms.uTime.value = time;
        sparkMat.uniforms.uTime.value = time;
        for (let i = 0; i < flameMats.length; i++) {
          flameMats[i].uniforms.uTime.value = time;
          flameMats[i].uniforms.uIntensity.value = 0.96 + (flicker - 1.0) * 1.5;
        }

        const rScale = radiusScale || 1.0;
        light.intensity = 52 * flicker * (0.8 + 0.2 * rScale);
        light.distance = 25 * rScale;
        light.position.x = position.x + Math.sin(time * 6.1) * 0.08;
        light.position.z = position.z + Math.cos(time * 5.3) * 0.08;

        lowLight.intensity = 18 * flicker;
        lowLight.distance = 15 * rScale;

        glowSprite.scale.set(4.8 * flicker, 4.8 * flicker, 1);
        glowMat.opacity = 0.62 + (flicker - 1.0) * 0.8;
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
