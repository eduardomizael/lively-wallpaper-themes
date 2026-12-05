(function (global) {
  'use strict';

  // Cria textura procedural de mancha orgânica de sangue/restos no chão de pedra
  function createBloodStainTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    // Núcleo irregular escuro
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 112);
    grad.addColorStop(0.0, 'rgba(36, 6, 5, 0.92)');
    grad.addColorStop(0.38, 'rgba(54, 10, 8, 0.78)');
    grad.addColorStop(0.70, 'rgba(38, 8, 6, 0.34)');
    grad.addColorStop(1.0, 'rgba(20, 4, 4, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.fill();

    // Respingos e lóbulos irregulares ao redor
    let seed = 7719;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 28; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 26 + rand() * 76;
      const rx = 128 + Math.cos(ang) * dist;
      const ry = 128 + Math.sin(ang) * dist;
      const rad = 6 + rand() * 22;
      const sg = ctx.createRadialGradient(rx, ry, 1, rx, ry, rad);
      sg.addColorStop(0, `rgba(42, 7, 6, ${(0.35 + rand() * 0.45).toFixed(2)})`);
      sg.addColorStop(1, 'rgba(28, 5, 4, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Constrói um pedaço de carne crua 3D orgânico (músculo + camada de gordura + pequeno osso)
  function createMeatChunkMesh(isCursor) {
    const group = new THREE.Group();
    const emScale = isCursor ? 1.0 : 0.0;

    const meatMat = new THREE.MeshStandardMaterial({
      color: 0x7c1c17,
      roughness: 0.42,
      metalness: 0.04,
      emissive: new THREE.Color(0x4a100c),
      emissiveIntensity: 0.65 * emScale,
    });
    const darkMeatMat = new THREE.MeshStandardMaterial({
      color: 0x4d100d,
      roughness: 0.50,
      metalness: 0.02,
      emissive: new THREE.Color(0x2e0907),
      emissiveIntensity: 0.55 * emScale,
    });
    const fatMat = new THREE.MeshStandardMaterial({
      color: 0xd4c0a4,
      roughness: 0.62,
      metalness: 0.0,
      emissive: new THREE.Color(0x52483b),
      emissiveIntensity: 0.55 * emScale,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xe2d7c2,
      roughness: 0.72,
      metalness: 0.0,
      emissive: new THREE.Color(0x5c5548),
      emissiveIntensity: 0.65 * emScale,
    });

    // Corpo principal irregular da carne
    const mainGeom = new THREE.DodecahedronGeometry(0.24, 1);
    const mainMesh = new THREE.Mesh(mainGeom, meatMat);
    mainMesh.scale.set(1.35, 0.68, 0.95);
    group.add(mainMesh);

    // Lóbulo secundário mais escuro
    const lobeMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), darkMeatMat);
    lobeMesh.position.set(0.16, -0.02, 0.06);
    lobeMesh.scale.set(1.15, 0.62, 0.9);
    group.add(lobeMesh);

    // Faixa sutil de gordura
    const fatMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), fatMat);
    fatMesh.position.set(-0.14, 0.05, -0.06);
    fatMesh.scale.set(1.3, 0.45, 0.85);
    group.add(fatMesh);

    // Pequeno osso saindo de um lado (leitura visual imediata de pedaço de carne!)
    const boneCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.34, 7), boneMat);
    boneCyl.rotation.z = Math.PI / 2 - 0.18;
    boneCyl.position.set(-0.26, 0.02, 0.02);
    group.add(boneCyl);

    const boneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.056, 7, 6), boneMat);
    boneKnob.position.set(-0.42, 0.05, 0.02);
    group.add(boneKnob);

    return group;
  }

  function createBaitSystem(scene) {
    const stainTex = createBloodStainTexture();

    // Cursor 3D da Ferramenta 2 (pedaço de carne na mão com realce sutil para ser legível mesmo no escuro!)
    const cursorMeat = createMeatChunkMesh(true);
    cursorMeat.scale.set(1.35, 1.35, 1.35);
    cursorMeat.visible = false;
    scene.add(cursorMeat);

    // Pool de pedaços de carne jogados no chão + manchas persistentes
    const MAX_BAITS = 6;
    const MAX_STAINS = 12;
    const baits = [];
    const stains = [];

    for (let i = 0; i < MAX_BAITS; i++) {
      const mesh = createMeatChunkMesh();
      mesh.visible = false;
      scene.add(mesh);
      baits.push({
        active: false,
        falling: false,
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        amount: 0,
        eatingCount: 0,
        stainRef: null,
        mesh,
      });
    }

    const stainGeom = new THREE.PlaneGeometry(2.6, 2.6);
    for (let i = 0; i < MAX_STAINS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: stainTex,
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
      mesh.visible = false;
      scene.add(mesh);
      stains.push({
        active: false,
        age: 0,
        targetScale: 1.0,
        currentScale: 0.25,
        opacity: 0,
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
      st.currentScale = 0.35;
      st.targetScale = 0.95 + Math.random() * 0.45;
      st.opacity = 0.85;
      st.mesh.position.set(x, 0.012, z);
      st.mesh.rotation.z = Math.random() * Math.PI * 2;
      st.mesh.scale.set(st.currentScale, st.currentScale, 1);
      st.mesh.visible = true;
      st.mat.opacity = 0.0;
      return st;
    }

    return {
      baits,

      throwMeat(x, z) {
        const b = baits[baitCursor];
        baitCursor = (baitCursor + 1) % MAX_BAITS;
        b.active = true;
        b.falling = true;
        b.x = x;
        b.y = 1.45;
        b.z = z;
        b.vy = -1.2;
        b.amount = 1.0;
        b.eatingCount = 0;
        b.stainRef = null;
        b.mesh.position.set(x, b.y, z);
        b.mesh.rotation.set(
          (Math.random() - 0.5) * 0.5,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.5
        );
        b.mesh.scale.set(1.15, 1.15, 1.15);
        b.mesh.visible = true;
      },

      update(dt, time, params, pointerPos) {
        const isMeatTool = (params.activeTool || 1) === 2;

        // Atualiza cursor 3D do pedaço de carne quando Ferramenta 2 está ativa
        cursorMeat.visible = isMeatTool && params.interactiveMouse;
        if (cursorMeat.visible && pointerPos) {
          cursorMeat.position.set(
            pointerPos.x,
            1.18 + Math.sin(time * 3.8) * 0.06,
            pointerPos.z
          );
          cursorMeat.rotation.set(
            0.25 + Math.sin(time * 2.4) * 0.08,
            time * 0.65,
            -0.18 + Math.cos(time * 2.1) * 0.08
          );
        }

        // Atualiza carnes jogadas no chão
        for (let i = 0; i < MAX_BAITS; i++) {
          const b = baits[i];
          if (!b.active) continue;

          if (b.falling) {
            b.vy -= 18.0 * dt;
            b.y += b.vy * dt;
            b.mesh.rotation.x += dt * 3.4;
            if (b.y <= 0.14) {
              b.y = 0.14;
              if (Math.abs(b.vy) > 3.2) {
                b.vy = Math.abs(b.vy) * 0.28;
              } else {
                b.falling = false;
                b.vy = 0;
                b.mesh.rotation.x = 0.08;
                b.stainRef = allocateStain(b.x, b.z);
              }
            }
            b.mesh.position.set(b.x, b.y, b.z);
          } else {
            // Carne sendo devorada pelos ratos (encolhe e treme enquanto comem)
            const eatRate = 0.025 + Math.min(1.0, b.eatingCount / 42.0) * 0.135;
            b.amount -= eatRate * dt;

            if (b.stainRef) {
              const eatenFrac = 1.0 - Math.max(0, b.amount);
              const desired = 0.40 + eatenFrac * b.stainRef.targetScale;
              b.stainRef.currentScale += (desired - b.stainRef.currentScale) * Math.min(1.0, dt * 3.5);
              b.stainRef.mesh.scale.set(b.stainRef.currentScale, b.stainRef.currentScale, 1);
              b.stainRef.mat.opacity = Math.min(0.88, 0.35 + eatenFrac * 0.55);
            }

            if (b.amount <= 0) {
              b.active = false;
              b.amount = 0;
              b.mesh.visible = false;
            } else {
              const sc = (0.28 + 0.87 * b.amount);
              b.mesh.scale.set(sc, sc * 0.85, sc);
              // Leve tremor quando os ratos estão mordendo a carne
              const shake = b.eatingCount > 2 ? 0.025 : 0.0;
              b.mesh.position.set(
                b.x + (Math.random() - 0.5) * shake,
                0.08 + 0.07 * b.amount,
                b.z + (Math.random() - 0.5) * shake
              );
            }
          }
        }

        // Atualiza manchas no chão (permanecem bastante tempo e depois desvanecem lentamente após 45s)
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
