(function (global) {
  'use strict';

  // Gera textura procedural áspera de casca de galho rústico (albedo + bump)
  function createBarkTextures() {
    const w = 128, h = 256;
    const diff = document.createElement('canvas');
    const bump = document.createElement('canvas');
    diff.width = bump.width = w;
    diff.height = bump.height = h;
    const dCtx = diff.getContext('2d');
    const bCtx = bump.getContext('2d');

    let seed = 4123;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    dCtx.fillStyle = '#36271a';
    dCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, w, h);

    // Sulcos longitudinais profundos de casca seca e rachada
    for (let i = 0; i < 110; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 30 + rand() * 110;
      const lw = 1 + rand() * 3.2;
      const dark = rand() > 0.35;
      dCtx.strokeStyle = dark ? `rgba(22, 14, 9, ${(0.45 + rand() * 0.45).toFixed(2)})` : `rgba(88, 66, 46, ${(0.25 + rand() * 0.35).toFixed(2)})`;
      dCtx.lineWidth = lw;
      dCtx.beginPath();
      dCtx.moveTo(x, y);
      dCtx.bezierCurveTo(x + (rand() - 0.5) * 9, y + len * 0.35, x + (rand() - 0.5) * 9, y + len * 0.7, x + (rand() - 0.5) * 6, y + len);
      dCtx.stroke();

      bCtx.strokeStyle = dark ? 'rgba(20, 20, 20, 0.75)' : 'rgba(215, 215, 215, 0.65)';
      bCtx.lineWidth = lw;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + (rand() - 0.5) * 5, y + len);
      bCtx.stroke();
    }

    // Nós e manchas de fuligem perto do topo do galho
    const charGrad = dCtx.createLinearGradient(0, 0, 0, h * 0.35);
    charGrad.addColorStop(0, 'rgba(12, 9, 8, 0.88)');
    charGrad.addColorStop(1, 'rgba(12, 9, 8, 0.0)');
    dCtx.fillStyle = charGrad;
    dCtx.fillRect(0, 0, w, h * 0.35);

    const map = new THREE.CanvasTexture(diff);
    const bumpMap = new THREE.CanvasTexture(bump);
    map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    return { map, bumpMap };
  }

  // Gera textura procedural de trapo/aniagem grosseira rasgada e chamuscada
  function createCharredClothTextures() {
    const size = 128;
    const diff = document.createElement('canvas');
    const bump = document.createElement('canvas');
    diff.width = bump.width = size;
    diff.height = bump.height = size;
    const dCtx = diff.getContext('2d');
    const bCtx = bump.getContext('2d');

    let seed = 8891;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    dCtx.fillStyle = '#473e34';
    dCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#787878';
    bCtx.fillRect(0, 0, size, size);

    // Trama grosseira de tecido de saco/trapo + dobras diagonais
    for (let y = 0; y < size; y += 3) {
      dCtx.fillStyle = `rgba(30, 24, 19, ${(0.18 + rand() * 0.25).toFixed(2)})`;
      dCtx.fillRect(0, y, size, 1.5);
      bCtx.fillStyle = 'rgba(40, 40, 40, 0.5)';
      bCtx.fillRect(0, y, size, 1.2);
    }
    for (let x = 0; x < size; x += 4) {
      dCtx.fillStyle = `rgba(96, 84, 68, ${(0.12 + rand() * 0.22).toFixed(2)})`;
      dCtx.fillRect(x, 0, 1.5, size);
    }
    // Dobras diagonais e manchas de piche/óleo/fuligem
    for (let i = 0; i < 34; i++) {
      const y = rand() * size;
      dCtx.strokeStyle = `rgba(18, 13, 10, ${(0.35 + rand() * 0.45).toFixed(2)})`;
      dCtx.lineWidth = 2 + rand() * 5;
      dCtx.beginPath();
      dCtx.moveTo(0, y);
      dCtx.lineTo(size, y + (rand() - 0.5) * 32);
      dCtx.stroke();

      bCtx.strokeStyle = 'rgba(20, 20, 20, 0.7)';
      bCtx.lineWidth = 2 + rand() * 4;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y + (rand() - 0.5) * 32);
      bCtx.stroke();
    }
    // Topo fortemente carbonizado/chamuscado
    const g = dCtx.createLinearGradient(0, 0, 0, size * 0.55);
    g.addColorStop(0, 'rgba(10, 8, 7, 0.92)');
    g.addColorStop(0.6, 'rgba(28, 20, 14, 0.45)');
    g.addColorStop(1, 'rgba(28, 20, 14, 0.0)');
    dCtx.fillStyle = g;
    dCtx.fillRect(0, 0, size, size * 0.55);

    const map = new THREE.CanvasTexture(diff);
    const bumpMap = new THREE.CanvasTexture(bump);
    map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    return { map, bumpMap };
  }

  // Deforma vértices de uma geometria com irregularidade orgânica rústica (quebra perfeição geométrica!)
  function roughenGeometry(geom, ampX, ampY, ampZ, bendFn) {
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const h = Math.sin(x * 19.3 + y * 13.7 + z * 23.1) * 0.5 + Math.cos(y * 29.1 - x * 17.5 + z * 11.3) * 0.5;
      x += h * ampX;
      y += Math.sin(x * 21.0 + z * 19.0) * ampY;
      z += Math.cos(y * 17.0 + x * 27.0) * ampZ;
      if (bendFn) {
        const b = bendFn(x, y, z);
        x = b[0]; y = b[1]; z = b[2];
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
    return geom;
  }

  function createTorchSystem(scene, glowTex) {
    const group = new THREE.Group();
    scene.add(group);

    // Modelo 3D da tocha improvisada RÚSTICA e COMPACTA (galho torto + trapo rasgado chamuscado)
    const torchProp = new THREE.Group();
    torchProp.position.set(0, 0.68, 0);
    torchProp.scale.set(0.92, 0.88, 0.92);
    torchProp.rotation.set(0.45, 0.25, 1.08);
    group.add(torchProp);

    const barkTex = createBarkTextures();
    const clothTex = createCharredClothTextures();

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xc2a47e,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.055,
      roughness: 0.96,
      metalness: 0.0,
    });
    // Trapo velho de estopa encardida + carbonizado de preto no topo (100% fosco, sem brilho!)
    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xa69780,
      map: clothTex.map,
      bumpMap: clothTex.bumpMap,
      bumpScale: 0.065,
      roughness: 0.97,
      metalness: 0.0,
      emissive: new THREE.Color(0x281206),
      emissiveIntensity: 0.0,
    });
    const staticClothMat = new THREE.MeshStandardMaterial({
      color: 0xb8a890,
      map: clothTex.map,
      bumpMap: clothTex.bumpMap,
      bumpScale: 0.065,
      roughness: 0.97,
      metalness: 0.0,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x6c5b43,
      roughness: 0.96,
      metalness: 0.0,
    });

    // Geometrias compartilhadas da tocha rústica (reutilizadas na mão, na pilha e nas tochas caídas)
    const stickGeom = roughenGeometry(
      new THREE.CylinderGeometry(0.084, 0.056, 1.38, 9, 12),
      0.018, 0.010, 0.018,
      (x, y, z) => {
        const t = (y + 0.69) / 1.38;
        const bendX = Math.sin(t * Math.PI * 1.45) * 0.095;
        const bendZ = Math.cos(t * Math.PI * 1.15) * 0.048;
        const splinter = y < -0.58 ? (x > 0 ? -0.075 : 0.05) : 0;
        return [x + bendX, y + splinter, z + bendZ];
      }
    );
    const knot1Geom = roughenGeometry(new THREE.DodecahedronGeometry(0.072, 0), 0.016, 0.016, 0.016);
    const knot2Geom = new THREE.CylinderGeometry(0.024, 0.042, 0.19, 6);
    const wrapBaseGeom = roughenGeometry(new THREE.DodecahedronGeometry(0.175, 2), 0.042, 0.032, 0.042);
    const wrapTopGeom = roughenGeometry(new THREE.DodecahedronGeometry(0.145, 1), 0.038, 0.030, 0.038);
    const rag1Geom = roughenGeometry(new THREE.BoxGeometry(0.11, 0.34, 0.026, 2, 4, 1), 0.018, 0.012, 0.018);
    const rag2Geom = roughenGeometry(new THREE.BoxGeometry(0.088, 0.28, 0.024, 2, 3, 1), 0.016, 0.012, 0.016);
    const rag3Geom = roughenGeometry(new THREE.BoxGeometry(0.075, 0.24, 0.022, 2, 3, 1), 0.015, 0.01, 0.015);
    const bandGeoms = [];
    const ropeGeoms = [];
    for (let i = 0; i < 3; i++) {
      bandGeoms.push(roughenGeometry(new THREE.TorusGeometry(0.125 + i * 0.015, 0.034, 6, 10), 0.022, 0.016, 0.022));
      ropeGeoms.push(roughenGeometry(new THREE.TorusGeometry(0.115 + i * 0.018, 0.015, 5, 11), 0.011, 0.009, 0.011));
    }

    function createTorchModel(isHandTorch) {
      const mGroup = new THREE.Group();
      const cMat = isHandTorch ? clothMat : staticClothMat;

      const sMesh = new THREE.Mesh(stickGeom, woodMat);
      sMesh.position.y = -0.70;
      mGroup.add(sMesh);

      const k1 = new THREE.Mesh(knot1Geom, woodMat);
      k1.position.set(0.085, -0.50, 0.025);
      k1.scale.set(0.9, 1.4, 0.85);
      mGroup.add(k1);

      const k2 = new THREE.Mesh(knot2Geom, woodMat);
      k2.position.set(-0.072, -0.92, -0.02);
      k2.rotation.set(0.22, 0.3, 1.02);
      mGroup.add(k2);

      const wb = new THREE.Mesh(wrapBaseGeom, cMat);
      wb.scale.set(1.05, 1.45, 0.92);
      wb.position.set(0.01, 0.05, 0.0);
      mGroup.add(wb);

      const wt = new THREE.Mesh(wrapTopGeom, cMat);
      wt.scale.set(0.96, 0.88, 1.08);
      wt.position.set(-0.02, 0.24, 0.015);
      mGroup.add(wt);

      for (let w = 0; w < 3; w++) {
        const band = new THREE.Mesh(bandGeoms[w], cMat);
        band.position.set((w - 1) * 0.018, -0.08 + w * 0.12, (w % 2 === 0 ? 0.015 : -0.015));
        band.rotation.set(Math.PI / 2 + (w - 1) * 0.30, w * 0.24, w * 0.65);
        mGroup.add(band);
      }

      const r1 = new THREE.Mesh(rag1Geom, cMat);
      r1.position.set(0.13, -0.22, 0.055);
      r1.rotation.set(0.26, 0.5, 0.48);
      mGroup.add(r1);

      const r2 = new THREE.Mesh(rag2Geom, cMat);
      r2.position.set(-0.115, -0.22, -0.045);
      r2.rotation.set(-0.32, -0.4, -0.44);
      mGroup.add(r2);

      const r3 = new THREE.Mesh(rag3Geom, cMat);
      r3.position.set(0.02, -0.25, -0.11);
      r3.rotation.set(-0.48, 0.2, 0.18);
      mGroup.add(r3);

      for (let r = 0; r < 3; r++) {
        const rope = new THREE.Mesh(ropeGeoms[r], ropeMat);
        rope.position.y = -0.14 + r * 0.135;
        rope.rotation.set(Math.PI / 2 + (r === 1 ? -0.32 : 0.26), (r - 1) * 0.20, r * 0.75);
        mGroup.add(rope);
      }
      return mGroup;
    }

    torchProp.add(createTorchModel(true));

    // Pool de tochas caídas no chão (quando os ratos alcançam uma tocha apagada, ela cai e é perdida!)
    const MAX_DROPPED = 4;
    const droppedTorches = [];
    for (let i = 0; i < MAX_DROPPED; i++) {
      const dm = createTorchModel(false);
      dm.scale.set(0.90, 0.86, 0.90);
      dm.visible = false;
      scene.add(dm);
      droppedTorches.push({
        active: false,
        mesh: dm,
        vx: 0, vy: 0, vz: 0,
        rxVel: 0, rzVel: 0,
        age: 0,
        landed: false,
      });
    }
    let droppedCursor = 0;

    // Âncora exata no centro da cabeça do trapo (para cravar o fogo envolvendo toda a ponta!)
    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(0, 0.14, 0);
    torchProp.add(tipAnchor);

    // Invólucro de combustão viva que abraça 360° da cabeça do trapo (parece realmente queimando!)
    const burnShellMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        void main() {
          vLocal = position;
          vec3 p = position * (1.0 + 0.08 * sin(uTime * 11.0 + position.y * 18.0 + position.x * 14.0));
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        uniform float uIntensity;
        void main() {
          float n = sin(vLocal.x * 24.0 + uTime * 7.5) * cos(vLocal.y * 22.0 - uTime * 9.2)
                  + sin(vLocal.z * 28.0 - uTime * 6.4) * 0.5;
          float topMask = smoothstep(-0.18, 0.18, vLocal.y);
          float rim = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewDir))), 1.45);
          float burn = smoothstep(-0.25, 0.95, n * 0.55 + rim * 1.15) * topMask;
          vec3 col = mix(vec3(1.0, 0.28, 0.02), vec3(1.0, 0.82, 0.32), smoothstep(0.35, 0.95, burn));
          float alpha = burn * uIntensity * 0.82;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * 1.25, alpha);
        }
      `,
    });
    const burnShell = new THREE.Mesh(
      roughenGeometry(new THREE.DodecahedronGeometry(0.215, 2), 0.028, 0.024, 0.028),
      burnShellMat
    );
    burnShell.scale.set(1.08, 1.42, 1.05);
    burnShell.position.set(0, 0.10, 0);
    torchProp.add(burnShell);

    // Chamas volumétricas envolvendo a ponta inteira do trapo (frente, lados e topo — nunca escondidas atrás!)
    const flameGroup = new THREE.Group();
    group.add(flameGroup);

    const flameMats = [];
    const flameMeshes = [];
    const flameGeom = new THREE.PlaneGeometry(0.56, 0.92, 4, 8);
    // Base da chama desce abaixo do centro do trapo para abraçar toda a ponta em chamas!
    flameGeom.translate(0, 0.28, 0);

    for (let i = 0; i < 3; i++) {
      const fm = global.PlagueEnv.createFlameMaterial(11.3 + i * 2.41);
      flameMats.push(fm);
      const mesh = new THREE.Mesh(flameGeom, fm);
      mesh.rotation.y = (i / 3) * Math.PI + 0.35;
      flameGroup.add(mesh);
      flameMeshes.push(mesh);
    }

    // Língua de fogo frontal sutil voltada para a câmera (garante que o fogo abrace a frente do trapo!)
    const frontFlameMat = global.PlagueEnv.createFlameMaterial(19.7);
    flameMats.push(frontFlameMat);
    const frontFlame = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.78, 4, 8).translate(0, 0.24, 0), frontFlameMat);
    frontFlame.position.set(0.08, -0.04, 0.12);
    frontFlame.rotation.y = 0.56;
    flameGroup.add(frontFlame);
    flameMeshes.push(frontFlame);

    // Núcleo de brasa discreto no centro da chama
    const tipMat = new THREE.MeshBasicMaterial({
      color: 0xffa038,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), tipMat);
    tipMesh.position.set(0, 0.04, 0);
    flameGroup.add(tipMesh);

    // Brilho suave de calor no chão sob a tocha
    const groundGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xff6b22,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), groundGlowMat);
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = 0.025;
    group.add(groundGlow);

    // Halo de brilho envolvendo a ponta da tocha
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff9442,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(2.2, 2.2, 1);
    group.add(glowSprite);

    const tipLocalInGroup = new THREE.Vector3();
    const tipWorldPos = new THREE.Vector3();

    // Luz principal da tocha (dourado-claro natural de fogo, sem tingir a pedra de marrom-terra)
    const light = new THREE.PointLight(0xffc982, 0, 22, 1.50);
    light.position.set(0, 1.85, 0);
    scene.add(light);

    // Luz de flash da pederneira (separada para responder em 1 clique mesmo apagada)
    const flintLight = new THREE.PointLight(0xffcb6b, 0, 12, 1.7);
    flintLight.position.set(0, 0.9, 0);
    scene.add(flintLight);

    // Pool de partículas para faíscas de pederneira + rastro da tocha
    const MAX_SPARKS = 140;
    const positions = new Float32Array(MAX_SPARKS * 3);
    const velocities = new Float32Array(MAX_SPARKS * 3);
    const ages = new Float32Array(MAX_SPARKS);
    const maxAges = new Float32Array(MAX_SPARKS);
    const sizes = new Float32Array(MAX_SPARKS);
    const heats = new Float32Array(MAX_SPARKS); // 0 = laranja/brasa, 1 = faísca metálica branca-dourada

    for (let i = 0; i < MAX_SPARKS; i++) {
      ages[i] = 999;
      maxAges[i] = 1;
      positions[i * 3 + 1] = -50;
    }

    const sparkGeom = new THREE.BufferGeometry();
    sparkGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sparkGeom.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(MAX_SPARKS), 1));
    sparkGeom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    sparkGeom.setAttribute('aHeat', new THREE.BufferAttribute(heats, 1));

    const sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aLife;
        attribute float aSize;
        attribute float aHeat;
        uniform float uPixelRatio;
        varying float vLife;
        varying float vHeat;
        void main() {
          vLife = aLife;
          vHeat = aHeat;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float scale = max(0.0, 1.0 - aLife);
          gl_PointSize = aSize * scale * uPixelRatio * (20.0 / max(1.0, -mvPosition.z));
        }
      `,
      fragmentShader: `
        varying float vLife;
        varying float vHeat;
        void main() {
          if (vLife >= 1.0) discard;
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.04, d);
          vec3 emberCol = mix(vec3(1.0, 0.72, 0.25), vec3(0.95, 0.22, 0.03), vLife);
          vec3 flintCol = mix(vec3(1.0, 0.97, 0.82), vec3(1.0, 0.58, 0.12), vLife);
          vec3 col = mix(emberCol, flintCol, vHeat);
          float alpha = core * (1.0 - smoothstep(0.55, 1.0, vLife));
          gl_FragColor = vec4(col * 1.4, alpha);
        }
      `,
    });

    const sparkPoints = new THREE.Points(sparkGeom, sparkMat);
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);

    let sparkCursor = 0;

    function spawnSpark(x, y, z, vx, vy, vz, lifetime, size, heat) {
      const idx = sparkCursor;
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const i3 = idx * 3;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
      velocities[i3] = vx;
      velocities[i3 + 1] = vy;
      velocities[i3 + 2] = vz;
      ages[idx] = 0;
      maxAges[idx] = lifetime;
      sizes[idx] = size;
      heats[idx] = heat;
    }

    const state = {
      targetPos: new THREE.Vector3(3.8, 0, 1.2),
      pos: new THREE.Vector3(3.8, 0, 1.2),
      prevPos: new THREE.Vector3(3.8, 0, 1.2),
      hasPointer: false,
      // Mão começa vazia: o usuário precisa clicar na pilha de tochas ao lado do braseiro para pegar uma!
      holding: false,
      life: 0.0,
      lit: false,
      durationVariance: 45, // % de variação (+/-) da duração a cada acendimento
      currentDurationFactor: 1.0,
      currentDurationSec: 22.0,
      intensity: 0.0,
      flintFlash: 0.0,
      flintPos: new THREE.Vector3(3.8, 0, 1.2),
      lastClickTime: -10,
      lastClickPos: new THREE.Vector2(0, 0),
      emberAccum: 0,
      light,
      flintLight,
      group,
      barkTex,
      clothTex,
      roughenGeometry,
      createTorchModel,

      pickUp(x, z, startLit) {
        this.holding = true;
        if (typeof x === 'number' && typeof z === 'number') {
          this.targetPos.set(x, 0, z);
          this.pos.set(x, 0, z);
        }
        if (startLit) {
          this.ignite(this.pos.x, this.pos.z);
        } else {
          this.lit = false;
          this.life = 0;
        }
      },

      putAway() {
        this.holding = false;
        this.lit = false;
        this.life = 0;
        this.intensity = 0;
      },

      // Quando a tocha apaga e os ratos a alcançam, ela cai no chão e é perdida!
      dropAndLoseTorch() {
        if (!this.holding) return;
        this.holding = false;
        this.lit = false;
        this.life = 0;
        this.intensity = 0;

        const dtObj = droppedTorches[droppedCursor];
        droppedCursor = (droppedCursor + 1) % MAX_DROPPED;
        dtObj.active = true;
        dtObj.landed = false;
        dtObj.age = 0;
        dtObj.mesh.visible = true;
        dtObj.mesh.position.set(this.pos.x, 0.68, this.pos.z);
        dtObj.mesh.rotation.copy(torchProp.rotation);
        const kickAng = Math.random() * Math.PI * 2;
        dtObj.vx = Math.cos(kickAng) * (1.2 + Math.random() * 1.1);
        dtObj.vy = 1.1 + Math.random() * 0.8;
        dtObj.vz = Math.sin(kickAng) * (1.2 + Math.random() * 1.1);
        dtObj.rxVel = (Math.random() - 0.5) * 6.0;
        dtObj.rzVel = (Math.random() - 0.5) * 6.0;
      },

      setPixelRatio(dpr) {
        sparkMat.uniforms.uPixelRatio.value = dpr;
      },

      setTarget(x, z) {
        this.targetPos.set(x, 0, z);
        this.hasPointer = true;
      },

      ignite(x, z) {
        if (typeof x === 'number' && typeof z === 'number') {
          this.targetPos.set(x, 0, z);
          this.pos.set(x, 0, z);
          this.flintPos.set(x, 0, z);
        }
        this.lit = true;
        this.life = 1.0;
        const spread = Math.max(0, Math.min(0.75, (this.durationVariance || 0) / 100));
        this.currentDurationFactor = Math.max(0.3, 1.0 + (Math.random() * 2.0 - 1.0) * spread);
        this.flintFlash = Math.max(this.flintFlash, 1.0);
        // Explosão forte de faíscas da pederneira saindo da ponta do pano enrolado
        for (let i = 0; i < 42; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.6 + Math.random() * 4.8;
          spawnSpark(
            this.pos.x + (Math.random() - 0.5) * 0.16,
            1.22 + Math.random() * 0.18,
            this.pos.z + (Math.random() - 0.5) * 0.16,
            Math.cos(ang) * spd,
            2.2 + Math.random() * 4.4,
            Math.sin(ang) * spd,
            0.35 + Math.random() * 0.55,
            4.5 + Math.random() * 4.0,
            0.95
          );
        }
      },

      strikeFlintFail(x, z, strongFail) {
        this.flintPos.set(x, 0, z);
        // 1 clique: faisquinha curta; 2 cliques falho: rajada um pouco maior mas não acende!
        this.flintFlash = Math.max(this.flintFlash, strongFail ? 0.72 : 0.42);
        const count = strongFail ? 26 : 12;
        const dirAngle = Math.random() * Math.PI * 2;
        for (let i = 0; i < count; i++) {
          const spread = dirAngle + (Math.random() - 0.5) * (strongFail ? 2.4 : 1.3);
          const spd = (strongFail ? 2.0 : 1.5) + Math.random() * 3.8;
          spawnSpark(
            x + (Math.random() - 0.5) * 0.12,
            0.88 + Math.random() * 0.14,
            z + (Math.random() - 0.5) * 0.12,
            Math.cos(spread) * spd,
            1.4 + Math.random() * 2.8,
            Math.sin(spread) * spd,
            0.18 + Math.random() * 0.28,
            3.2 + Math.random() * 2.8,
            1.0
          );
        }
      },

      handlePointerDown(worldX, worldZ, clientX, clientY, nowSec) {
        if (!this.holding) return;
        this.targetPos.set(worldX, 0, worldZ);
        this.hasPointer = true;

        const dtClick = nowSec - this.lastClickTime;
        const distPx = Math.hypot(clientX - this.lastClickPos.x, clientY - this.lastClickPos.y);

        // Dois cliques rápidos: tem CHANCE (~58%) de acender a tocha ou falhar!
        if (dtClick > 0.03 && dtClick <= 0.45 && distPx <= 72) {
          if (this.lit || Math.random() < 0.58) {
            this.ignite(worldX, worldZ);
          } else {
            this.strikeFlintFail(worldX, worldZ, true);
          }
          this.lastClickTime = -10;
        } else {
          // Um clique: sai apenas uma faisquinha da pederneira
          this.strikeFlintFail(worldX, worldZ, false);
          this.lastClickTime = nowSec;
          this.lastClickPos.set(clientX, clientY);
        }
      },

      extinguish() {
        if (!this.lit) return;
        this.lit = false;
        this.life = 0;
        // Últimas brasas apagando
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2;
          spawnSpark(
            this.pos.x,
            0.75,
            this.pos.z,
            Math.cos(ang) * (0.4 + Math.random() * 0.9),
            1.0 + Math.random() * 1.6,
            Math.sin(ang) * (0.4 + Math.random() * 0.9),
            0.4 + Math.random() * 0.4,
            3.0 + Math.random() * 2.0,
            0.15
          );
        }
      },

      update(dt, time, params, brazierPos) {
        this.prevPos.copy(this.pos);
        const followLerp = 1.0 - Math.exp(-16.0 * dt);
        this.pos.lerp(this.targetPos, followLerp);

        const moveSpeed = this.pos.distanceTo(this.prevPos) / Math.max(0.001, dt);

        const isHoldingTorch = this.holding && params.interactiveMouse;

        // Passar pelo braseiro com a tocha na mão acende/reabastece a tocha
        if (isHoldingTorch && params.relightAtBrazier && this.hasPointer) {
          const dBrazier = Math.hypot(this.pos.x - brazierPos.x, this.pos.z - brazierPos.z);
          if (dBrazier < 1.85) {
            if (!this.lit) {
              this.ignite(this.pos.x, this.pos.z);
            } else {
              this.life = Math.min(1.0, this.life + dt * 0.9);
            }
          }
        }

        // Sincroniza o range de variação configurado para os próximos acendimentos
        if (typeof params.torchDurationVariance === 'number') {
          this.durationVariance = Math.max(0, Math.min(75, params.torchDurationVariance));
        }

        // A tocha se apaga gradualmente com o tempo (duração variável dentro do range sorteado ao acender)
        if (this.holding && this.lit) {
          const baseDuration = Math.max(6, params.torchDuration || 22);
          const duration = Math.max(4, baseDuration * this.currentDurationFactor);
          this.currentDurationSec = duration;
          this.life -= dt / duration;
          if (this.life <= 0) {
            this.extinguish();
          }
        }

        // Decaimento rápido do flash da pederneira
        if (this.flintFlash > 0) {
          this.flintFlash = Math.max(0, this.flintFlash - dt * 4.8);
        }

        // Cálculo da intensidade visual da tocha (somente quando está segurando e acesa)
        let visualStrength = 0;
        if (isHoldingTorch && this.lit) {
          const dyingPhase = this.life < 0.35 ? this.life / 0.35 : 1.0;
          const sputter =
            this.life < 0.35
              ? 0.55 + 0.45 * Math.sin(time * 24.0 + Math.sin(time * 9.0) * 3.0)
              : 1.0;
          const flicker =
            1.0 +
            Math.sin(time * 9.7 + 0.5) * 0.07 +
            Math.sin(time * 18.3 + 2.1) * 0.04;

          visualStrength = Math.pow(dyingPhase, 0.72) * sputter * flicker;
          visualStrength = Math.max(0.0, Math.min(1.25, visualStrength));
        }

        this.intensity = visualStrength;

        // Atualiza posição e balanço inercial da tocha improvisada 3D
        group.position.set(this.pos.x, 0, this.pos.z);
        group.visible = isHoldingTorch;

        // Atualiza física das tochas caídas no chão (perdidas quando os ratos alcançam a tocha apagada)
        for (let i = 0; i < MAX_DROPPED; i++) {
          const d = droppedTorches[i];
          if (!d.active) continue;
          d.age += dt;
          if (!d.landed) {
            d.vy -= 14.5 * dt;
            d.mesh.position.x += d.vx * dt;
            d.mesh.position.y += d.vy * dt;
            d.mesh.position.z += d.vz * dt;
            d.mesh.rotation.x += d.rxVel * dt;
            d.mesh.rotation.z += d.rzVel * dt;
            if (d.mesh.position.y <= 0.12) {
              d.mesh.position.y = 0.12;
              if (Math.abs(d.vy) > 2.0) {
                d.vy = Math.abs(d.vy) * 0.25;
                d.vx *= 0.55;
                d.vz *= 0.55;
              } else {
                d.landed = true;
                d.mesh.rotation.x = Math.PI / 2;
              }
            }
          } else if (d.age > 7.5) {
            d.mesh.position.y -= dt * 0.18;
            if (d.mesh.position.y < -0.25) {
              d.active = false;
              d.mesh.visible = false;
            }
          }
        }

        const vxMove = (this.pos.x - this.prevPos.x) / Math.max(0.001, dt);
        const vzMove = (this.pos.z - this.prevPos.z) / Math.max(0.001, dt);
        torchProp.rotation.z = 1.08 + Math.max(-0.22, Math.min(0.22, -vxMove * 0.015));
        torchProp.rotation.x = 0.45 + Math.max(-0.20, Math.min(0.20, vzMove * 0.015));
        clothMat.emissiveIntensity = 0.02 + visualStrength * 0.14 + this.flintFlash * 0.35;

        // Atualiza posição exata da ponta do trapo para cravar chamas, halo e faíscas envolvendo o pano!
        group.updateMatrixWorld(true);
        tipAnchor.getWorldPosition(tipWorldPos);
        tipLocalInGroup.copy(tipWorldPos).sub(group.position);

        burnShell.visible = visualStrength > 0.02;
        burnShellMat.uniforms.uTime.value = time;
        burnShellMat.uniforms.uIntensity.value = Math.min(1.0, visualStrength);

        const flameScale = 0.25 + visualStrength * 0.85;
        flameGroup.position.copy(tipLocalInGroup);
        flameGroup.visible = visualStrength > 0.01;

        for (let i = 0; i < flameMats.length; i++) {
          flameMats[i].uniforms.uTime.value = time;
          flameMats[i].uniforms.uIntensity.value = Math.min(1.0, visualStrength);
          flameMeshes[i].scale.set(flameScale, flameScale, flameScale);
        }

        const tipScale = 0.4 + 0.6 * Math.min(1.0, visualStrength);
        tipMesh.scale.set(tipScale, tipScale, tipScale);
        tipMat.opacity = Math.min(0.75, visualStrength * 0.75);

        glowSprite.visible = visualStrength > 0.01;
        glowSprite.position.set(tipLocalInGroup.x, tipLocalInGroup.y + 0.18, tipLocalInGroup.z);
        glowSprite.scale.set(2.2 * flameScale, 2.2 * flameScale, 1);
        glowMat.opacity = visualStrength * 0.30;

        groundGlow.visible = visualStrength > 0.01;
        groundGlow.scale.set(flameScale, flameScale, 1);
        groundGlowMat.opacity = visualStrength * 0.16;

        // Luz da tocha (sai da ponta do pano enrolado)
        const rScale = params.torchRadiusScale || 1.0;
        light.position.set(
          this.pos.x + Math.sin(time * 8.1) * 0.06,
          1.78,
          this.pos.z + Math.cos(time * 7.4) * 0.06
        );
        light.intensity = visualStrength * 28.0 * (0.82 + 0.18 * rScale);
        light.distance = (18.5 * rScale) * (0.45 + 0.55 * Math.min(1.0, visualStrength));

        // Luz do flash da pederneira
        flintLight.position.set(this.flintPos.x, 1.15, this.flintPos.z);
        flintLight.intensity = isHoldingTorch ? this.flintFlash * 30.0 : 0.0;
        flintLight.distance = 11.5;

        // Emite brasas/faíscas contínuas da ponta do pano quando a tocha está acesa
        if (visualStrength > 0.05) {
          this.emberAccum += dt * (7.5 + Math.min(28, moveSpeed * 2.2)) * visualStrength;
          while (this.emberAccum >= 1.0) {
            this.emberAccum -= 1.0;
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.25 + Math.random() * 0.8;
            spawnSpark(
              this.pos.x + (Math.random() - 0.5) * 0.16,
              1.25 + Math.random() * 0.25,
              this.pos.z + (Math.random() - 0.5) * 0.16,
              Math.cos(ang) * spd,
              1.1 + Math.random() * 2.0,
              Math.sin(ang) * spd,
              0.35 + Math.random() * 0.55,
              2.6 + Math.random() * 2.6,
              0.25
            );
          }
        }

        // Atualiza física das partículas de faíscas
        const lifeAttr = sparkGeom.attributes.aLife.array;
        for (let i = 0; i < MAX_SPARKS; i++) {
          if (ages[i] >= maxAges[i]) {
            lifeAttr[i] = 1.0;
            continue;
          }
          ages[i] += dt;
          const normLife = Math.min(1.0, ages[i] / maxAges[i]);
          lifeAttr[i] = normLife;

          const i3 = i * 3;
          // Gravidade mais forte para faíscas de pederneira (heat > 0.6), flutuação para brasas
          const grav = heats[i] > 0.6 ? -11.5 : -1.2;
          velocities[i3 + 1] += grav * dt;
          velocities[i3] *= 1.0 - dt * 1.6;
          velocities[i3 + 2] *= 1.0 - dt * 1.6;

          positions[i3] += velocities[i3] * dt;
          positions[i3 + 1] += velocities[i3 + 1] * dt;
          positions[i3 + 2] += velocities[i3 + 2] * dt;

          // Quique realista das faíscas no piso de pedra
          if (positions[i3 + 1] < 0.035) {
            positions[i3 + 1] = 0.035;
            velocities[i3 + 1] = Math.abs(velocities[i3 + 1]) * 0.38;
            velocities[i3] *= 0.72;
            velocities[i3 + 2] *= 0.72;
          }
        }

        sparkGeom.attributes.position.needsUpdate = true;
        sparkGeom.attributes.aLife.needsUpdate = true;
        sparkGeom.attributes.aSize.needsUpdate = true;
        sparkGeom.attributes.aHeat.needsUpdate = true;
      },
    };

    return state;
  }

  global.PlagueTorch = {
    createTorchSystem,
  };
})(window);
