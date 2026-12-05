(function (global) {
  'use strict';

  // Cria a Pilha de Tochas Rústicas e a Peça de Carne Pendurada com gotejamento e poça de sangue escuro
  function createSceneProps(scene, brazierPos, torchApi, baitApi) {
    const bx = brazierPos.x;
    const bz = brazierPos.z;

    const barkTex = torchApi.barkTex;
    const clothTex = torchApi.clothTex;
    const meatTex = baitApi.meatTex;
    const bloodTex = baitApi.bloodTex;

    // Materiais 100% foscos e realistas (ZERO superfícies brilhantes/plásticas)
    const rackWoodMat = new THREE.MeshStandardMaterial({
      color: 0x7b634b,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.055,
      roughness: 0.95,
      metalness: 0.0,
    });

    const rustedIronMat = new THREE.MeshStandardMaterial({
      color: 0x322b26,
      roughness: 0.88,
      metalness: 0.32,
    });

    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x6f5e46,
      roughness: 0.96,
      metalness: 0.0,
    });

    // =========================================================================
    // 1. PILHA DE TOCHAS AO LADO DO BRASEIRO (área bem iluminada e desobstruída da clareira)
    // =========================================================================
    const pilePos = new THREE.Vector3(bx - 1.35, 0.0, bz + 2.25);
    const pileGroup = new THREE.Group();
    pileGroup.position.copy(pilePos);
    scene.add(pileGroup);

    // 6 tochas rústicas empilhadas/inclinadas com cabos e cabeças de trapo bem legíveis à luz do fogo
    const pileLayouts = [
      { x: -0.26, y: 0.14, z:  0.14, rx: 1.54, ry:  0.55, rz:  0.15 },
      { x:  0.04, y: 0.14, z: -0.06, rx: 1.56, ry:  0.82, rz: -0.10 },
      { x:  0.28, y: 0.14, z:  0.18, rx: 1.55, ry:  0.35, rz:  0.24 },
      { x: -0.12, y: 0.30, z:  0.05, rx: 1.44, ry:  0.65, rz: -0.22 },
      { x:  0.16, y: 0.32, z:  0.10, rx: 1.38, ry:  0.96, rz:  0.18 },
      { x:  0.02, y: 0.48, z:  0.04, rx: 1.24, ry:  0.48, rz: -0.12 },
    ];

    const pileTorches = [];
    for (let i = 0; i < pileLayouts.length; i++) {
      const cfg = pileLayouts[i];
      const tModel = torchApi.createTorchModel(false);
      tModel.scale.set(1.08, 1.05, 1.08);
      tModel.position.set(cfg.x, cfg.y, cfg.z);
      tModel.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      tModel.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      pileGroup.add(tModel);
      pileTorches.push(tModel);
    }

    // =========================================================================
    // 2. PEDAÇO DE CARNE PENDURADO PRÓXIMO AO FOGO (à direita do braseiro, fora da chama e dos ratos!)
    // =========================================================================
    const rackPos = new THREE.Vector3(bx + 2.45, 0.0, bz + 0.55);
    const rackGroup = new THREE.Group();
    rackGroup.position.copy(rackPos);
    rackGroup.rotation.y = -0.35;
    scene.add(rackGroup);

    // Estrutura rústica de madeira bruta (duas estacas + travessa superior amarrada com corda)
    const leftPost = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.065, 0.088, 2.35, 8, 8), 0.015, 0.008, 0.015),
      rackWoodMat
    );
    leftPost.position.set(-0.78, 1.14, 0);
    leftPost.rotation.z = -0.10;
    leftPost.castShadow = true;
    leftPost.receiveShadow = true;
    rackGroup.add(leftPost);

    const rightPost = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.062, 0.085, 2.35, 8, 8), 0.015, 0.008, 0.015),
      rackWoodMat
    );
    rightPost.position.set(0.78, 1.14, 0);
    rightPost.rotation.z = 0.11;
    rightPost.castShadow = true;
    rightPost.receiveShadow = true;
    rackGroup.add(rightPost);

    // Escora traseira para dar estabilidade realista de tripé/cavalete medieval
    const backStrut = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.048, 0.066, 2.55, 7, 6), 0.012, 0.006, 0.012),
      rackWoodMat
    );
    backStrut.position.set(0.0, 1.12, -0.58);
    backStrut.rotation.x = 0.46;
    backStrut.castShadow = true;
    rackGroup.add(backStrut);

    // Travessa superior onde o gancho é pendurado
    const crossBar = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.056, 0.062, 1.92, 8, 8), 0.014, 0.008, 0.014),
      rackWoodMat
    );
    crossBar.rotation.z = Math.PI / 2 + 0.03;
    crossBar.position.set(0, 2.16, 0.02);
    crossBar.castShadow = true;
    rackGroup.add(crossBar);

    // Amarrações de corda grossa nas juntas da madeira
    for (let s = -1; s <= 1; s += 2) {
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 10), ropeMat);
      lash.position.set(s * 0.66, 2.14, 0.02);
      lash.rotation.set(0.4, s * 0.5, 0.3);
      rackGroup.add(lash);
    }

    // Pivô pendular do gancho de ferro + peça de carne pendurada
    const meatPivot = new THREE.Group();
    meatPivot.position.set(0.0, 2.12, 0.04);
    rackGroup.add(meatPivot);

    // Corrente/elo + gancho de açougueiro em ferro escuro enferrujado fosco
    const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), rustedIronMat);
    hookRing.position.set(0, -0.02, 0);
    meatPivot.add(hookRing);

    const hookStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), rustedIronMat);
    hookStem.position.set(0, -0.22, 0);
    meatPivot.add(hookStem);

    const hookCurve = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI * 1.25), rustedIronMat);
    hookCurve.position.set(0, -0.42, 0);
    hookCurve.rotation.z = Math.PI * 0.85;
    meatPivot.add(hookCurve);

    // Peça realista de carne crua escura/bordô visceral (tom profundo para nunca estourar em salmão sob o fogo!)
    const hangingMeatMat = new THREE.MeshStandardMaterial({
      color: 0x6e2420,
      map: meatTex.map,
      roughnessMap: meatTex.roughnessMap,
      bumpMap: meatTex.bumpMap,
      bumpScale: 0.085,
      roughness: 1.0,
      metalness: 0.0,
    });

    const hangGeom = new THREE.IcosahedronGeometry(0.36, 3);
    const hPos = hangGeom.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      let x = hPos.getX(i);
      let y = hPos.getY(i);
      let z = hPos.getZ(i);

      // Perfil alongado pendurado: afina em cima (onde prende no gancho) e alarga/pesa na parte inferior
      const ny = (y + 0.36) / 0.72; // 0 embaixo, 1 em cima
      const widthProfile = 1.22 - ny * 0.76;
      const depthProfile = 0.86 - ny * 0.44;
      x *= widthProfile * 1.02;
      z *= depthProfile * 0.92;
      y *= 1.65;

      // Deformação orgânica de fibras, costelas e cortes assimétricos
      const n1 = Math.sin(y * 8.5 + x * 6.0) * 0.042 + Math.cos(z * 9.0 - y * 7.2) * 0.032;
      const n2 = Math.sin(x * 18.0 + y * 15.0) * 0.016;
      x += n1 + n2;
      z += n1 * 0.8 - n2;
      // Ponta inferior levemente afinada para formar o ponto de gotejamento
      if (ny < 0.14) {
        y -= (0.14 - ny) * 0.45;
      }
      hPos.setXYZ(i, x, y, z);
    }
    hPos.needsUpdate = true;
    hangGeom.computeVertexNormals();

    const hangingMeatMesh = new THREE.Mesh(hangGeom, hangingMeatMat);
    hangingMeatMesh.position.set(0.0, -0.96, 0.0);
    hangingMeatMesh.castShadow = true;
    hangingMeatMesh.receiveShadow = true;
    meatPivot.add(hangingMeatMesh);

    // =========================================================================
    // 3. POÇA DE SANGUE MEIO PRETO EMBAIXO DA CARNE PENDURADA (FOSCA/REALISTA E BEM VISÍVEL)
    // =========================================================================
    // MeshLambertMaterial elimina completamente o reflexo especular dielétrico branco sob o fogo,
    // mantendo a poça genuinamente quase preta / bordô muito escuro e 100% fosca.
    const darkBloodMat = new THREE.MeshLambertMaterial({
      color: 0x3b0606, // sangue coagulado quase preto, fosco e sem brilho plástico
      map: bloodTex.map,
      alphaMap: bloodTex.alphaMap,
      bumpMap: bloodTex.bumpMap,
      bumpScale: 0.035,
      transparent: true,
      opacity: 0.97,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const darkBloodPool = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 2.55), darkBloodMat);
    darkBloodPool.rotation.x = -Math.PI / 2;
    darkBloodPool.position.set(0.0, 0.014, 0.04);
    darkBloodPool.receiveShadow = true;
    rackGroup.add(darkBloodPool);

    // =========================================================================
    // 4. GOTAS DE SANGUE PINGANDO PERIODICAMENTE DA CARNE NA POÇA
    // =========================================================================
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x260505,
      roughness: 0.55,
      metalness: 0.0,
    });
    const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), dropMat);
    dropMesh.scale.set(0.75, 1.55, 0.75);
    dropMesh.visible = false;
    rackGroup.add(dropMesh);

    // Anel discreto de impacto da gota na poça escura
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x450b0a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.09, 16), rippleMat);
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.set(0.0, 0.018, 0.04);
    rippleMesh.visible = false;
    rackGroup.add(rippleMesh);

    let dripState = 'wait'; // 'wait' | 'grow' | 'fall'
    let dripTimer = 1.2;
    let dropY = 0.52;
    let dropVy = 0;
    let rippleAge = 99;

    // Animações de feedback ao clicar nos objetos
    let pileShake = 0;
    let meatSwingVel = 0;
    let meatSwingAng = 0;

    // Alvos de raycast para hover/clique precisos
    const meatHitTargets = [hangingMeatMesh, hookCurve, hookStem];

    return {
      pilePos,
      rackPos,
      pileGroup,
      rackGroup,

      hitTestTorchPile(raycaster, groundHit) {
        if (raycaster && raycaster.intersectObjects(pileTorches, true).length > 0) {
          return true;
        }
        if (groundHit) {
          return Math.hypot(groundHit.x - pilePos.x, groundHit.z - pilePos.z) < 1.35;
        }
        return false;
      },

      hitTestHangingMeat(raycaster, groundHit) {
        if (raycaster && raycaster.intersectObjects(meatHitTargets, true).length > 0) {
          return true;
        }
        if (groundHit) {
          return Math.hypot(groundHit.x - rackPos.x, groundHit.z - rackPos.z) < 1.15;
        }
        return false;
      },

      triggerPilePickup() {
        pileShake = 1.0;
      },

      triggerMeatPickup() {
        meatSwingVel += (Math.random() > 0.5 ? 1 : -1) * 2.2;
      },

      update(dt, time) {
        // Feedback sutil na pilha ao pegar uma tocha
        if (pileShake > 0) {
          pileShake = Math.max(0, pileShake - dt * 3.8);
          const s = 1.0 + Math.sin(pileShake * Math.PI * 3.0) * 0.05 * pileShake;
          pileGroup.scale.set(s, 1.0 / s, s);
        } else {
          pileGroup.scale.set(1, 1, 1);
        }

        // Balanço físico suave (pêndulo amortecido) da carne pendurada
        const springAcc = -11.0 * meatSwingAng - 2.4 * meatSwingVel;
        meatSwingVel += springAcc * dt;
        meatSwingAng += meatSwingVel * dt;
        const idleSwayZ = Math.sin(time * 1.15) * 0.032;
        const idleSwayX = Math.cos(time * 0.85) * 0.018;
        meatPivot.rotation.z = idleSwayZ + meatSwingAng;
        meatPivot.rotation.x = idleSwayX;

        // Gotejamento periódico de sangue escuro na poça embaixo
        const tipX = Math.sin(meatPivot.rotation.z) * 1.52;
        const tipY = 0.54;
        const tipZ = 0.04;

        if (dripState === 'wait') {
          dripTimer -= dt;
          if (dripTimer <= 0) {
            dripState = 'grow';
            dripTimer = 0.75;
            dropMesh.visible = true;
            dropY = tipY;
            dropMesh.position.set(tipX, dropY, tipZ);
            dropMesh.scale.set(0.2, 0.3, 0.2);
          }
        } else if (dripState === 'grow') {
          dripTimer -= dt;
          const p = 1.0 - Math.max(0, dripTimer / 0.75);
          dropMesh.position.set(tipX, tipY - p * 0.06, tipZ);
          dropMesh.scale.set(0.25 + p * 0.55, 0.4 + p * 1.15, 0.25 + p * 0.55);
          if (dripTimer <= 0) {
            dripState = 'fall';
            dropY = tipY - 0.06;
            dropVy = -0.35;
          }
        } else if (dripState === 'fall') {
          dropVy -= 9.8 * dt;
          dropY += dropVy * dt;
          dropMesh.position.y = dropY;
          if (dropY <= 0.025) {
            dropMesh.visible = false;
            dripState = 'wait';
            dripTimer = 2.2 + Math.random() * 2.6;
            // Dispara onda discreta na poça de sangue meio preto
            rippleAge = 0;
            rippleMesh.position.set(dropMesh.position.x, 0.018, tipZ);
            rippleMesh.visible = true;
          }
        }

        if (rippleAge < 0.65) {
          rippleAge += dt;
          const k = rippleAge / 0.65;
          const sc = 0.6 + k * 2.6;
          rippleMesh.scale.set(sc, sc, 1);
          rippleMat.opacity = (1.0 - k) * 0.45;
          if (rippleAge >= 0.65) {
            rippleMesh.visible = false;
          }
        }
      },
    };
  }

  global.PlagueProps = {
    createSceneProps,
  };
})(window);
