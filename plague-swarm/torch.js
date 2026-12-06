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

  // Deforma vértices de uma geometria com irregularidade orgânica rústica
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

  function createTorchSystem(scene, glowTex, brazierPos) {
    const bx = brazierPos ? brazierPos.x : -2.6;
    const bz = brazierPos ? brazierPos.z : -0.6;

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

    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x6c5b43,
      roughness: 0.96,
      metalness: 0.0,
    });

    // Geometrias compartilhadas das 3 tochas rústicas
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
    const burnShellGeom = roughenGeometry(new THREE.DodecahedronGeometry(0.215, 2), 0.028, 0.024, 0.028);
    const flameGeom = new THREE.PlaneGeometry(0.56, 0.92, 4, 8);
    flameGeom.translate(0, 0.28, 0);
    const frontFlameGeom = new THREE.PlaneGeometry(0.46, 0.78, 4, 8);
    frontFlameGeom.translate(0, 0.24, 0);
    const tipGeom = new THREE.SphereGeometry(0.09, 8, 6);
    const groundGlowGeom = new THREE.PlaneGeometry(3.2, 3.2);

    const bandGeoms = [];
    const ropeGeoms = [];
    for (let i = 0; i < 3; i++) {
      bandGeoms.push(roughenGeometry(new THREE.TorusGeometry(0.125 + i * 0.015, 0.034, 6, 10), 0.022, 0.016, 0.022));
      ropeGeoms.push(roughenGeometry(new THREE.TorusGeometry(0.115 + i * 0.018, 0.015, 5, 11), 0.011, 0.009, 0.011));
    }

    function createTorchModel(clothMaterial) {
      const mGroup = new THREE.Group();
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

      const wb = new THREE.Mesh(wrapBaseGeom, clothMaterial);
      wb.scale.set(1.05, 1.45, 0.92);
      wb.position.set(0.01, 0.05, 0.0);
      mGroup.add(wb);

      const wt = new THREE.Mesh(wrapTopGeom, clothMaterial);
      wt.scale.set(0.96, 0.88, 1.08);
      wt.position.set(-0.02, 0.24, 0.015);
      mGroup.add(wt);

      for (let w = 0; w < 3; w++) {
        const band = new THREE.Mesh(bandGeoms[w], clothMaterial);
        band.position.set((w - 1) * 0.018, -0.08 + w * 0.12, (w % 2 === 0 ? 0.015 : -0.015));
        band.rotation.set(Math.PI / 2 + (w - 1) * 0.30, w * 0.24, w * 0.65);
        mGroup.add(band);
      }

      const r1 = new THREE.Mesh(rag1Geom, clothMaterial);
      r1.position.set(0.13, -0.22, 0.055);
      r1.rotation.set(0.26, 0.5, 0.48);
      mGroup.add(r1);

      const r2 = new THREE.Mesh(rag2Geom, clothMaterial);
      r2.position.set(-0.115, -0.22, -0.045);
      r2.rotation.set(-0.32, -0.4, -0.44);
      mGroup.add(r2);

      const r3 = new THREE.Mesh(rag3Geom, clothMaterial);
      r3.position.set(0.02, -0.25, -0.11);
      r3.rotation.set(-0.48, 0.2, 0.18);
      mGroup.add(r3);

      for (let r = 0; r < 3; r++) {
        const rope = new THREE.Mesh(ropeGeoms[r], ropeMat);
        rope.position.y = -0.14 + r * 0.135;
        rope.rotation.set(Math.PI / 2 + (r === 1 ? -0.32 : 0.26), (r - 1) * 0.20, r * 0.75);
        mGroup.add(rope);
      }

      mGroup.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      return mGroup;
    }

    function createBurnShellMaterial() {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0.0 },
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
    }

    // Luz de flash da pederneira (compartilhada)
    const flintLight = new THREE.PointLight(0xffcb6b, 0, 12, 1.7);
    flintLight.position.set(0, 0.9, 0);
    scene.add(flintLight);

    // Pool de partículas para faíscas de pederneira + brasas das 3 tochas
    const MAX_SPARKS = 220;
    const positions = new Float32Array(MAX_SPARKS * 3);
    const velocities = new Float32Array(MAX_SPARKS * 3);
    const ages = new Float32Array(MAX_SPARKS);
    const maxAges = new Float32Array(MAX_SPARKS);
    const sizes = new Float32Array(MAX_SPARKS);
    const heats = new Float32Array(MAX_SPARKS);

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

    // =========================================================================
    // 3 TOCHAS REAIS E PERSISTENTES DISPOSTAS AO REDOR DO BRASEIRO (SEM PILHA!)
    // =========================================================================
    const initialSpawns = [
      { x: bx - 1.55, z: bz + 1.80, rotY: 0.65 },   // frente-esquerda do braseiro
      { x: bx - 2.15, z: bz - 0.35, rotY: 1.95 },   // esquerda do braseiro
      { x: bx + 0.50, z: bz + 2.20, rotY: -0.55 },  // frente-direita do braseiro (livre do cavalete de carne)
    ];

    const torches = [];
    function addTorchInstance(id, sp) {
      const group = new THREE.Group();
      scene.add(group);

      const clothMat = new THREE.MeshStandardMaterial({
        color: 0xb4a48c,
        map: clothTex.map,
        bumpMap: clothTex.bumpMap,
        bumpScale: 0.065,
        roughness: 0.97,
        metalness: 0.0,
        emissive: new THREE.Color(0x2e1206),
        emissiveIntensity: 0.0,
      });

      const torchProp = new THREE.Group();
      torchProp.scale.set(0.96, 0.92, 0.96);
      group.add(torchProp);
      torchProp.add(createTorchModel(clothMat));

      // Gaiola de ferro enferrujado do Lampião (visível apenas quando tier === 'lantern')
      const lanternCage = new THREE.Group();
      lanternCage.visible = false;
      const cageIronMat = new THREE.MeshStandardMaterial({
        color: 0x342c27,
        roughness: 0.86,
        metalness: 0.36,
      });
      const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 6, 12), cageIronMat);
      botRing.rotation.x = Math.PI / 2;
      botRing.position.y = -0.10;
      lanternCage.add(botRing);
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 12), cageIronMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 0.34;
      lanternCage.add(topRing);
      const capCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 8), cageIronMat);
      capCone.position.y = 0.42;
      lanternCage.add(capCone);
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 5), cageIronMat);
        bar.position.set(Math.cos(ang) * 0.22, 0.12, Math.sin(ang) * 0.22);
        lanternCage.add(bar);
      }
      torchProp.add(lanternCage);

      const tipAnchor = new THREE.Object3D();
      tipAnchor.position.set(0, 0.14, 0);
      torchProp.add(tipAnchor);

      const burnShellMat = createBurnShellMaterial();
      const burnShell = new THREE.Mesh(burnShellGeom, burnShellMat);
      burnShell.scale.set(1.08, 1.42, 1.05);
      burnShell.position.set(0, 0.10, 0);
      burnShell.visible = false;
      torchProp.add(burnShell);

      const flameGroup = new THREE.Group();
      flameGroup.visible = false;
      group.add(flameGroup);

      const flameMats = [];
      const flameMeshes = [];
      for (let i = 0; i < 3; i++) {
        const fm = global.PlagueEnv.createFlameMaterial(11.3 + id * 7.1 + i * 2.41);
        flameMats.push(fm);
        const mesh = new THREE.Mesh(flameGeom, fm);
        mesh.rotation.y = (i / 3) * Math.PI + 0.35;
        flameGroup.add(mesh);
        flameMeshes.push(mesh);
      }
      const frontFlameMat = global.PlagueEnv.createFlameMaterial(19.7 + id * 5.3);
      flameMats.push(frontFlameMat);
      const frontFlame = new THREE.Mesh(frontFlameGeom, frontFlameMat);
      frontFlame.position.set(0.08, -0.04, 0.12);
      frontFlame.rotation.y = 0.56;
      flameGroup.add(frontFlame);
      flameMeshes.push(frontFlame);

      const tipMat = new THREE.MeshBasicMaterial({
        color: 0xffa038,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tipMesh = new THREE.Mesh(tipGeom, tipMat);
      tipMesh.position.set(0, 0.04, 0);
      flameGroup.add(tipMesh);

      const groundGlowMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xff6b22,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const groundGlow = new THREE.Mesh(groundGlowGeom, groundGlowMat);
      groundGlow.rotation.x = -Math.PI / 2;
      groundGlow.position.y = 0.025;
      groundGlow.visible = false;
      group.add(groundGlow);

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
      glowSprite.visible = false;
      group.add(glowSprite);

      const light = new THREE.PointLight(0xffc982, 0, 22, 1.50);
      light.position.set(sp.x, 0.6, sp.z);
      scene.add(light);

      const obj = {
        id,
        group,
        torchProp,
        lanternCage,
        clothMat,
        tipAnchor,
        burnShell,
        burnShellMat,
        flameGroup,
        flameMats,
        flameMeshes,
        tipMesh,
        tipMat,
        groundGlow,
        groundGlowMat,
        glowSprite,
        glowMat,
        light,

        // Estado físico e de combustão
        tier: 'common',     // 'common' | 'large' | 'lantern'
        location: 'ground', // 'ground' | 'left' | 'right' | 'thrown' | 'consumed'
        burnState: 'out',   // 'burning' | 'dying' | 'out'
        ratContaminated: false, // true quando ratos passaram por cima (inutilizada para pederneira até voltar ao braseiro!)
        pos: new THREE.Vector3(sp.x, 0.11, sp.z),
        prevPos: new THREE.Vector3(sp.x, 0.11, sp.z),
        vel: new THREE.Vector3(0, 0, 0),
        groundRotY: sp.rotY,
        rxVel: 0,
        rzVel: 0,

        burnTimer: 0,
        burnDuration: 16,
        dyingTimer: 0,
        dyingDuration: 5.5,
        windStress: 0,
        intensity: 0,
        emberAccum: 0,
        tipWorldPos: new THREE.Vector3(sp.x, 0.25, sp.z),
        tipLocalInGroup: new THREE.Vector3(0, 0.25, 0),
      };
      torches.push(obj);
      return obj;
    }

    for (let id = 0; id < 3; id++) {
      addTorchInstance(id, initialSpawns[id]);
    }

    let baseBurnDuration = 22;
    let durationVariancePct = 45;
    let baseDyingDuration = 5.5;

    function rollRandomRange(baseVal, variancePct, minVal) {
      const spread = Math.max(0, Math.min(0.75, variancePct / 100));
      const factor = Math.max(0.28, 1.0 + (Math.random() * 2.0 - 1.0) * spread);
      return Math.max(minVal, baseVal * factor);
    }

    function igniteTorch(t, withSparks) {
      if (!t) return;
      t.burnState = 'burning';
      t.ratContaminated = false;
      const tierDurMult = t.tier === 'lantern' ? 2.25 : (t.tier === 'large' ? 1.75 : 1.0);
      t.burnDuration = rollRandomRange(baseBurnDuration * tierDurMult, durationVariancePct, 5.0);
      t.burnTimer = t.burnDuration;
      t.dyingDuration = rollRandomRange(baseDyingDuration * (t.tier === 'common' ? 1.0 : 1.4), Math.min(70, durationVariancePct + 10), 2.2);
      t.dyingTimer = t.dyingDuration;
      t.windStress = 0;

      if (withSparks) {
        state.flintFlash = Math.max(state.flintFlash, 1.0);
        state.flintPos.copy(t.pos);
        for (let i = 0; i < 38; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.6 + Math.random() * 4.6;
          spawnSpark(
            t.tipWorldPos.x + (Math.random() - 0.5) * 0.16,
            Math.max(0.28, t.tipWorldPos.y),
            t.tipWorldPos.z + (Math.random() - 0.5) * 0.16,
            Math.cos(ang) * spd,
            2.0 + Math.random() * 4.2,
            Math.sin(ang) * spd,
            0.35 + Math.random() * 0.55,
            4.5 + Math.random() * 4.0,
            0.95
          );
        }
      }
    }

    function extinguishTorch(t, byWind) {
      if (!t || t.burnState === 'out') return;
      t.burnState = 'out';
      t.burnTimer = 0;
      t.dyingTimer = 0;
      t.windStress = 0;
      const count = byWind ? 18 : 10;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = byWind ? (1.2 + Math.random() * 2.4) : (0.4 + Math.random() * 0.9);
        spawnSpark(
          t.tipWorldPos.x,
          Math.max(0.22, t.tipWorldPos.y),
          t.tipWorldPos.z,
          Math.cos(ang) * spd,
          0.9 + Math.random() * 1.8,
          Math.sin(ang) * spd,
          0.35 + Math.random() * 0.45,
          2.8 + Math.random() * 2.2,
          0.18
        );
      }
    }

    const state = {
      torches,
      cursorPos: new THREE.Vector3(0, 0, 0),
      handAnchor: new THREE.Vector3(0, 1.50, 0),
      camRight: new THREE.Vector3(0.85, 0, -0.53),
      hasPointer: false,
      flintFlash: 0.0,
      flintPos: new THREE.Vector3(0, 0, 0),
      flintLight,
      lastFlintClickTime: -10,
      lastFlintClickPos: new THREE.Vector2(0, 0),
      barkTex,
      clothTex,
      roughenGeometry,
      createTorchModel,
      igniteTorch,
      extinguishTorch,

      setPixelRatio(dpr) {
        sparkMat.uniforms.uPixelRatio.value = dpr;
      },

      setCursorTarget(x, z, hx, hz, rx, rz) {
        this.cursorPos.set(x, 0, z);
        if (typeof hx === 'number' && typeof hz === 'number') {
          this.handAnchor.set(hx, 1.50, hz);
        } else {
          this.handAnchor.set(x, 1.50, z);
        }
        if (typeof rx === 'number' && typeof rz === 'number') {
          this.camRight.set(rx, 0, rz);
        }
        this.hasPointer = true;
      },

      getHeldTorch(hand) {
        for (let i = 0; i < torches.length; i++) {
          if (torches[i].location === hand) return torches[i];
        }
        return null;
      },

      getAnyHeldTorch() {
        for (let i = 0; i < torches.length; i++) {
          if (torches[i].location === 'left' || torches[i].location === 'right') return torches[i];
        }
        return null;
      },

      hitTestGroundTorch(worldX, worldZ, extraReach) {
        let best = null;
        let bestDist = 1.08 + (extraReach || 0);
        for (let i = 0; i < torches.length; i++) {
          const t = torches[i];
          if (t.location !== 'ground') continue;
          const d = Math.hypot(worldX - t.pos.x, worldZ - t.pos.z);
          if (d < bestDist) {
            bestDist = d;
            best = t;
          }
        }
        return best;
      },

      // Evolui uma tocha na mão: 'common' -> 'large' (Tocha Maior) -> 'lantern' (Lampião)
      upgradeTorchTier(t, newTier) {
        if (!t) return false;
        t.tier = newTier;
        if (newTier === 'large') {
          t.torchProp.scale.set(1.16, 1.10, 1.16);
          t.lanternCage.visible = false;
        } else if (newTier === 'lantern') {
          t.torchProp.scale.set(1.06, 1.02, 1.06);
          t.lanternCage.visible = true;
        } else {
          t.torchProp.scale.set(0.96, 0.92, 0.96);
          t.lanternCage.visible = false;
        }
        if (t.burnState !== 'out') {
          igniteTorch(t, true);
        } else {
          this.emitFlintSparks(t.pos.x, 1.50, t.pos.z, false);
        }
        return true;
      },

      pickUpTorch(t, hand) {
        if (!t || (hand !== 'left' && hand !== 'right')) return false;
        t.location = hand;
        t.group.visible = true;
        t.vel.set(0, 0, 0);
        t.windStress = 0;
        t.pos.y = 1.48; // sempre acima da bacia do braseiro!
        return true;
      },

      // Cria (ou recicla) uma tocha comum fabricada com Madeira + Trapo direto na mão!
      createCraftedTorchInHand(hand, x, z) {
        if (hand !== 'left' && hand !== 'right') return null;
        let t = null;
        for (let i = 0; i < torches.length; i++) {
          if (torches[i].location === 'consumed') {
            t = torches[i];
            break;
          }
        }
        if (!t && torches.length < 7) {
          t = addTorchInstance(torches.length, { x: x || 0, z: z || 0, rotY: 0 });
        }
        if (!t) return null;
        t.location = hand;
        t.burnState = 'out';
        t.ratContaminated = false;
        t.burnTimer = 0;
        t.dyingTimer = 0;
        t.windStress = 0;
        t.intensity = 0;
        t.vel.set(0, 0, 0);
        t.pos.set(typeof x === 'number' ? x : this.cursorPos.x, 1.48, typeof z === 'number' ? z : this.cursorPos.z);
        t.prevPos.copy(t.pos);
        t.group.visible = true;
        this.emitFlintSparks(t.pos.x, 1.48, t.pos.z, false);
        return t;
      },

      // Consome uma tocha comum quando usada junto com um Cabo para fabricar uma Tocha Fixa!
      consumeTorch(t) {
        if (!t) return;
        t.location = 'consumed';
        t.burnState = 'out';
        t.burnTimer = 0;
        t.dyingTimer = 0;
        t.intensity = 0;
        t.light.intensity = 0;
        t.group.visible = false;
      },

      // Soltar no lugar ou arremessar na direção/velocidade do arraste (mantém o estado acesa/apagando/apagada!)
      releaseTorch(t, vx, vy, vz) {
        if (!t) return;
        t.location = 'thrown';
        t.vel.set(vx || 0, vy !== undefined ? vy : 0.6, vz || 0);
        t.rxVel = (Math.random() - 0.5) * 3.5;
        t.rzVel = (Math.random() - 0.5) * 3.5;
        t.windStress = 0;
      },

      // Quando uma tocha apagada na mão encosta nos ratos, ela cai no chão e fica inutilizada para pederneira!
      knockOutOfHand(t) {
        if (!t || (t.location !== 'left' && t.location !== 'right')) return false;
        const kickAng = Math.random() * Math.PI * 2;
        const spd = 1.1 + Math.random() * 1.0;
        t.location = 'thrown';
        t.ratContaminated = true;
        t.vel.set(Math.cos(kickAng) * spd, 1.05 + Math.random() * 0.65, Math.sin(kickAng) * spd);
        t.rxVel = (Math.random() - 0.5) * 6.0;
        t.rzVel = (Math.random() - 0.5) * 6.0;
        t.windStress = 0;
        return true;
      },

      // Quando ratos passam por cima de uma tocha apagada no chão, ela não pode mais ser acesa na pederneira!
      markRatContaminated(t) {
        if (t && t.burnState === 'out') {
          t.ratContaminated = true;
        }
      },

      emitFlintSparks(x, y, z, strongFail) {
        this.flintPos.set(x, 0, z);
        this.flintFlash = Math.max(this.flintFlash, strongFail ? 0.72 : 0.42);
        const count = strongFail ? 26 : 12;
        const dirAngle = Math.random() * Math.PI * 2;
        for (let i = 0; i < count; i++) {
          const spread = dirAngle + (Math.random() - 0.5) * (strongFail ? 2.4 : 1.3);
          const spd = (strongFail ? 2.0 : 1.5) + Math.random() * 3.8;
          spawnSpark(
            x + (Math.random() - 0.5) * 0.12,
            Math.max(0.4, y),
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

      // Pederneira na tocha: SÓ pode ser acionada quando a outra mão está livre!
      // Pode acender tanto em 'dying' quanto em 'out' (independente do motivo que apagou).
      // ÚNICA restrição: se os ratos já passaram por cima (ratContaminated === true), só acende de volta no braseiro!
      handleFlintClick(targetTorch, clientX, clientY, nowSec) {
        if (!targetTorch) return;
        const fx = targetTorch.tipWorldPos.x;
        const fy = targetTorch.tipWorldPos.y;
        const fz = targetTorch.tipWorldPos.z;

        const dtClick = nowSec - this.lastFlintClickTime;
        const distPx = Math.hypot(clientX - this.lastFlintClickPos.x, clientY - this.lastFlintClickPos.y);

        if (dtClick > 0.03 && dtClick <= 0.45 && distPx <= 80) {
          if (!targetTorch.ratContaminated && targetTorch.burnState !== 'burning') {
            if (Math.random() < 0.58) {
              igniteTorch(targetTorch, true);
            } else {
              this.emitFlintSparks(fx, fy, fz, true);
            }
          } else {
            // Se ratos passaram por cima (inutilizada) ou se já está firme, solta faísca mas não acende!
            this.emitFlintSparks(fx, fy, fz, targetTorch.ratContaminated);
          }
          this.lastFlintClickTime = -10;
        } else {
          this.emitFlintSparks(fx, fy, fz, false);
          this.lastFlintClickTime = nowSec;
          this.lastFlintClickPos.set(clientX, clientY);
        }
      },

      // Pederneira diretamente no braseiro quando ele está apenas em brasa ('ember')
      handleBrazierFlintClick(brazier, clientX, clientY, nowSec) {
        if (!brazier || !brazier.isEmber()) return;
        const fx = brazier.position.x;
        const fy = 1.05;
        const fz = brazier.position.z;

        const dtClick = nowSec - this.lastFlintClickTime;
        const distPx = Math.hypot(clientX - this.lastFlintClickPos.x, clientY - this.lastFlintClickPos.y);

        if (dtClick > 0.03 && dtClick <= 0.45 && distPx <= 80) {
          const lit = brazier.tryFlintRelight();
          this.emitFlintSparks(fx, fy, fz, true);
          if (lit) {
            this.flintFlash = 1.0;
          }
          this.lastFlintClickTime = -10;
        } else {
          this.emitFlintSparks(fx, fy, fz, false);
          this.lastFlintClickTime = nowSec;
          this.lastFlintClickPos.set(clientX, clientY);
        }
      },

      // Helpers de Debug: trazer as 3 tochas principais para perto do braseiro e/ou acender todas
      debugResetTorchesNearBrazier() {
        for (let i = 0; i < Math.min(3, torches.length); i++) {
          const t = torches[i];
          const sp = initialSpawns[i];
          t.location = 'ground';
          t.ratContaminated = false;
          t.vel.set(0, 0, 0);
          t.pos.set(sp.x, 0.11, sp.z);
          t.groundRotY = sp.rotY;
          t.group.visible = true;
        }
      },

      debugIgniteAllTorches() {
        for (let i = 0; i < torches.length; i++) {
          if (torches[i].location !== 'consumed') {
            igniteTorch(torches[i], true);
          }
        }
      },

      update(dt, time, params, brazier, handsBusyCount, hideHeldInUi) {
        const bPos = brazier ? brazier.position : null;
        const brazierCanLight = brazier ? brazier.canLightTorch() : true;
        baseBurnDuration = Math.max(6, params.torchDuration || 22);
        durationVariancePct = typeof params.torchDurationVariance === 'number' ? params.torchDurationVariance : 45;
        baseDyingDuration = Math.max(2.5, baseBurnDuration * 0.26);

        const rScale = params.torchRadiusScale || 1.0;
        const followLerp = 1.0 - Math.exp(-15.0 * dt);
        const MAX_SAFE_SPEED = 9.2; // limite de velocidade antes do vento começar a apagar a chama

        if (this.flintFlash > 0) {
          this.flintFlash = Math.max(0, this.flintFlash - dt * 4.8);
        }

        // Sempre desloca claramente à esquerda ou à direita do ponto do ponteiro (na orientação da câmera!)
        const handSideOffset = 0.62;

        for (let i = 0; i < torches.length; i++) {
          const t = torches[i];
          if (t.location === 'consumed') continue;
          t.prevPos.copy(t.pos);

          const isHeld = (t.location === 'left' || t.location === 'right') && params.interactiveMouse;
          let moveSpeed = 0;

          if (isHeld) {
            t.group.visible = !hideHeldInUi;
            const sideSign = t.location === 'left' ? -1 : 1;
            const targetX = this.handAnchor.x + this.camRight.x * sideSign * handSideOffset;
            const targetZ = this.handAnchor.z + this.camRight.z * sideSign * handSideOffset;
            t.pos.x += (targetX - t.pos.x) * followLerp;
            t.pos.z += (targetZ - t.pos.z) * followLerp;
            t.pos.y += (1.48 - t.pos.y) * followLerp; // SEMPRE acima do braseiro!

            const vxM = (t.pos.x - t.prevPos.x) / Math.max(0.001, dt);
            const vzM = (t.pos.z - t.prevPos.z) / Math.max(0.001, dt);
            moveSpeed = Math.hypot(vxM, vzM);

            // Movimento muito rápido apaga o fogo pelo vento:
            // - Lampião ('lantern'): IMUNE ao vento!
            // - Tocha Maior ('large'): bem mais resistente ao vento (MAX_SAFE_SPEED = 17.5)!
            // - Tocha Comum ('common'): padrão (MAX_SAFE_SPEED = 9.2)
            if (t.burnState !== 'out' && !params.debugInfiniteTorches && t.tier !== 'lantern') {
              const safeSpd = t.tier === 'large' ? 17.5 : MAX_SAFE_SPEED;
              const instantSpd = t.tier === 'large' ? 35.0 : 23.0;
              if (moveSpeed > instantSpd) {
                extinguishTorch(t, true);
              } else if (moveSpeed > safeSpd) {
                t.windStress += dt * (moveSpeed - safeSpd) * (t.tier === 'large' ? 0.16 : 0.30);
                if (t.windStress >= 1.0) {
                  extinguishTorch(t, true);
                }
              } else {
                t.windStress = Math.max(0, t.windStress - dt * 1.45);
              }
            }

            // Interação de mão dupla entre tocha na mão e braseiro:
            // - Braseiro aceso -> acende/reabastece a tocha e limpa contaminação dos ratos!
            // - Tocha acesa passando no braseiro apagado ('ember') -> ACENDE O BRASEIRO!
            if (bPos) {
              const dTorch = Math.hypot(t.pos.x - bPos.x, t.pos.z - bPos.z);
              const dCursor = Math.hypot(this.cursorPos.x - bPos.x, this.cursorPos.z - bPos.z);
              const dBrazier = Math.min(dTorch, dCursor);
              if (dBrazier < 1.95) {
                if (brazierCanLight && params.relightAtBrazier) {
                  if (t.burnState !== 'burning' || t.burnTimer < t.burnDuration * 0.75) {
                    igniteTorch(t, t.burnState === 'out');
                  }
                } else if (brazier && brazier.isEmber() && t.burnState !== 'out') {
                  if (brazier.lightFromTorch()) {
                    this.emitFlintSparks(bPos.x, 1.15, bPos.z, true);
                    this.flintFlash = 1.0;
                  }
                }
              }
            }

            // Pose inclinada na mão esquerda ou direita com balanço inercial
            const baseRoll = t.location === 'left' ? 1.04 : -1.04;
            t.torchProp.position.set(0, 0, 0);
            t.torchProp.rotation.set(
              0.44 + Math.max(-0.26, Math.min(0.26, vzM * 0.018)),
              t.location === 'left' ? 0.25 : -0.25,
              baseRoll + Math.max(-0.28, Math.min(0.28, -vxM * 0.018))
            );
          } else if (t.location === 'thrown') {
            // Física parabólica ao soltar, arremessar ou cair dos ratos
            t.vel.y -= 15.0 * dt;
            t.pos.x += t.vel.x * dt;
            t.pos.y += t.vel.y * dt;
            t.pos.z += t.vel.z * dt;
            t.torchProp.rotation.x += t.rxVel * dt;
            t.torchProp.rotation.z += t.rzVel * dt;

            // Limites suaves da arena para a tocha nunca sair fora da tela
            t.pos.x = Math.max(-16.5, Math.min(16.5, t.pos.x));
            t.pos.z = Math.max(-11.5, Math.min(11.5, t.pos.z));

            if (t.pos.y <= 0.11) {
              t.pos.y = 0.11;
              if (Math.abs(t.vel.y) > 1.8) {
                t.vel.y = Math.abs(t.vel.y) * 0.24;
                t.vel.x *= 0.52;
                t.vel.z *= 0.52;
              } else {
                t.location = 'ground';
                t.groundRotY = Math.atan2(t.vel.x || Math.cos(t.id * 2.1), t.vel.z || Math.sin(t.id * 2.1));
                t.vel.set(0, 0, 0);
              }
            }
          } else {
            // Pousada no chão (pode estar acesa, apagando ou apagada!)
            t.pos.y = 0.11;
            t.torchProp.position.set(0, 0, 0);
            t.torchProp.rotation.set(Math.PI / 2 - 0.06, t.groundRotY, 0.12);
          }

          // Evolução da combustão (congelada se debugInfiniteTorches estiver ativo!)
          if (!params.debugInfiniteTorches) {
            if (t.burnState === 'burning') {
              t.burnTimer -= dt;
              if (t.burnTimer <= 0) {
                t.burnState = 'dying';
                t.burnTimer = 0;
              }
            } else if (t.burnState === 'dying') {
              t.dyingTimer -= dt;
              if (t.dyingTimer <= 0) {
                extinguishTorch(t, false);
              }
            }
          }

          // Intensidade visual da chama (dá leitura clara entre 'burning' firme, 'dying' falhando e 'out')
          let visualStrength = 0;
          if (t.burnState === 'burning') {
            const flicker = 1.0 + Math.sin(time * 9.7 + t.id * 2.1) * 0.07 + Math.sin(time * 18.3 + t.id * 4.3) * 0.04;
            const windDim = 1.0 - t.windStress * 0.52;
            visualStrength = Math.max(0.25, Math.min(1.25, flicker * windDim));
          } else if (t.burnState === 'dying') {
            const dyingRatio = Math.max(0.05, t.dyingTimer / Math.max(0.1, t.dyingDuration));
            // Engasgos nítidos para o jogador perceber visualmente que está apagando e precisa usar a pederneira!
            const sputter = 0.34 + 0.66 * Math.pow(0.5 + 0.5 * Math.sin(time * 22.0 + Math.sin(time * 7.5 + t.id) * 3.4), 1.4);
            const windDim = 1.0 - t.windStress * 0.55;
            visualStrength = Math.max(0.08, Math.min(0.68, (0.28 + 0.42 * dyingRatio) * sputter * windDim));
          }

          // Lampião tem luz mais fraca porém estável e imune ao vento!
          const tierLightMult = t.tier === 'lantern' ? 0.62 : (t.tier === 'large' ? 1.12 : 1.0);
          t.intensity = visualStrength * tierLightMult;
          t.group.position.copy(t.pos);

          t.clothMat.emissiveIntensity =
            t.burnState === 'out'
              ? 0.0
              : (t.burnState === 'dying' ? 0.05 + visualStrength * 0.16 : 0.04 + visualStrength * 0.14);

          // Posição exata da ponta do trapo no mundo
          t.group.updateMatrixWorld(true);
          t.tipAnchor.getWorldPosition(t.tipWorldPos);
          t.tipLocalInGroup.copy(t.tipWorldPos).sub(t.group.position);

          t.burnShell.visible = visualStrength > 0.02;
          t.burnShellMat.uniforms.uTime.value = time;
          t.burnShellMat.uniforms.uIntensity.value = Math.min(1.0, visualStrength);

          const flameScale = 0.22 + visualStrength * 0.86;
          t.flameGroup.position.copy(t.tipLocalInGroup);
          t.flameGroup.visible = visualStrength > 0.01;

          // Quando há vento (movimento rápido), a chama deita na direção oposta ao movimento como aviso!
          const leanX = isHeld ? Math.max(-0.55, Math.min(0.55, -(t.pos.x - t.prevPos.x) / Math.max(0.001, dt) * 0.045)) : 0;
          const leanZ = isHeld ? Math.max(-0.55, Math.min(0.55, -(t.pos.z - t.prevPos.z) / Math.max(0.001, dt) * 0.045)) : 0;
          t.flameGroup.rotation.set(leanZ, 0, -leanX);

          for (let f = 0; f < t.flameMats.length; f++) {
            t.flameMats[f].uniforms.uTime.value = time;
            t.flameMats[f].uniforms.uIntensity.value = Math.min(1.0, visualStrength);
            t.flameMeshes[f].scale.set(flameScale, flameScale, flameScale);
          }

          const tipScale = 0.35 + 0.65 * Math.min(1.0, visualStrength);
          t.tipMesh.scale.set(tipScale, tipScale, tipScale);
          t.tipMat.opacity = Math.min(0.75, visualStrength * 0.75);

          t.glowSprite.visible = visualStrength > 0.01;
          t.glowSprite.position.set(t.tipLocalInGroup.x, t.tipLocalInGroup.y + 0.16, t.tipLocalInGroup.z);
          t.glowSprite.scale.set(2.2 * flameScale, 2.2 * flameScale, 1);
          t.glowMat.opacity = visualStrength * 0.30;

          t.groundGlow.visible = visualStrength > 0.01;
          t.groundGlow.position.set(t.tipLocalInGroup.x, 0.025 - t.pos.y + 0.01, t.tipLocalInGroup.z);
          t.groundGlow.scale.set(flameScale, flameScale, 1);
          t.groundGlowMat.opacity = visualStrength * 0.16;

          // Luz individual de cada tocha/lampião (usa t.intensity com tierLightMult para o Lampião ter luz mais fraca!)
          const lightY = isHeld ? 1.72 : 0.72;
          const tierDistMult = t.tier === 'lantern' ? 0.78 : (t.tier === 'large' ? 1.08 : 1.0);
          t.light.position.set(
            t.tipWorldPos.x + Math.sin(time * 8.1 + t.id) * 0.05,
            lightY,
            t.tipWorldPos.z + Math.cos(time * 7.4 + t.id) * 0.05
          );
          t.light.intensity = t.intensity * 27.0 * (0.82 + 0.18 * rScale);
          t.light.distance = (18.0 * rScale * tierDistMult) * (0.45 + 0.55 * Math.min(1.0, visualStrength));

          // Emissão de brasas (aumenta bastante quando está no limite do vento ou na fase 'dying')
          if (visualStrength > 0.05) {
            const windBoost = t.windStress * 22.0;
            const dyingBoost = t.burnState === 'dying' ? 6.0 : 0.0;
            t.emberAccum += dt * (6.0 + Math.min(26, moveSpeed * 2.0) + windBoost + dyingBoost) * Math.max(0.35, visualStrength);
            while (t.emberAccum >= 1.0) {
              t.emberAccum -= 1.0;
              const ang = Math.random() * Math.PI * 2;
              const spd = 0.25 + Math.random() * 0.8 + t.windStress * 1.4;
              spawnSpark(
                t.tipWorldPos.x + (Math.random() - 0.5) * 0.14,
                Math.max(0.22, t.tipWorldPos.y + Math.random() * 0.14),
                t.tipWorldPos.z + (Math.random() - 0.5) * 0.14,
                Math.cos(ang) * spd,
                1.0 + Math.random() * 1.9,
                Math.sin(ang) * spd,
                0.32 + Math.random() * 0.50,
                2.5 + Math.random() * 2.5,
                t.burnState === 'dying' ? 0.15 : 0.28
              );
            }
          }
        }

        // Luz do flash da pederneira
        flintLight.position.set(this.flintPos.x, 1.15, this.flintPos.z);
        flintLight.intensity = this.flintFlash * 30.0;
        flintLight.distance = 11.5;

        // Atualiza física das partículas de faíscas e brasas
        const lifeAttr = sparkGeom.attributes.aLife.array;
        for (let i = 0; i < MAX_SPARKS; i++) {
          if (ages[i] >= maxAges[i]) {
            lifeAttr[i] = 1.0;
            continue;
          }
          ages[i] += dt;
          lifeAttr[i] = Math.min(1.0, ages[i] / maxAges[i]);

          const i3 = i * 3;
          const grav = heats[i] > 0.6 ? -11.5 : -1.2;
          velocities[i3 + 1] += grav * dt;
          velocities[i3] *= 1.0 - dt * 1.6;
          velocities[i3 + 2] *= 1.0 - dt * 1.6;

          positions[i3] += velocities[i3] * dt;
          positions[i3 + 1] += velocities[i3 + 1] * dt;
          positions[i3 + 2] += velocities[i3 + 2] * dt;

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
