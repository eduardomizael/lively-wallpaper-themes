(function (global) {
  'use strict';

  // Cria:
  // 1) Poste alto rústico com Carne Pendurada bem acima do alcance dos ratos + gotejamento + poça de sangue quase preto
  // 2) Sistema de fragmentos coletáveis de Carvão e Madeira trazidos pelos ratos pelo cenário
  function createSceneProps(scene, brazierPos, torchApi, baitApi) {
    const bx = brazierPos.x;
    const bz = brazierPos.z;

    const barkTex = torchApi.barkTex;
    const meatTex = baitApi.meatTex;
    const bloodTex = baitApi.bloodTex;

    // Materiais 100% foscos e realistas (ZERO brilho plástico)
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
    // 1. POSTE ALTO RÚSTICO COM CARNE PENDURADA (fora do alcance dos ratos mesmo se o braseiro apagar!)
    // =========================================================================
    const rackPos = new THREE.Vector3(bx + 2.55, 0.0, bz + 0.45);
    const rackGroup = new THREE.Group();
    rackGroup.position.copy(rackPos);
    rackGroup.rotation.y = -0.35;
    scene.add(rackGroup);

    // Poste principal alto (3.55u de altura — bem acima da altura máxima dos ratos empilhados!)
    const mainPost = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.082, 0.118, 3.55, 9, 12), 0.016, 0.008, 0.016),
      rackWoodMat
    );
    mainPost.position.set(0.62, 1.76, -0.10);
    mainPost.rotation.z = 0.04;
    mainPost.castShadow = true;
    mainPost.receiveShadow = true;
    rackGroup.add(mainPost);

    // Base reforçada com duas escoras curtas de madeira fincadas no chão
    const baseBrace1 = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.045, 0.062, 1.15, 7, 5), 0.012, 0.006, 0.012),
      rackWoodMat
    );
    baseBrace1.position.set(0.95, 0.46, -0.32);
    baseBrace1.rotation.set(0.32, 0.2, 0.52);
    baseBrace1.castShadow = true;
    rackGroup.add(baseBrace1);

    const baseBrace2 = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.045, 0.060, 1.05, 7, 5), 0.012, 0.006, 0.012),
      rackWoodMat
    );
    baseBrace2.position.set(0.58, 0.42, 0.26);
    baseBrace2.rotation.set(-0.56, 0.1, 0.08);
    baseBrace2.castShadow = true;
    rackGroup.add(baseBrace2);

    // Braço horizontal suspenso no topo do poste (estilo forca/gancho de açougueiro medieval)
    const topArm = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.056, 0.068, 1.25, 8, 8), 0.013, 0.008, 0.013),
      rackWoodMat
    );
    topArm.rotation.z = Math.PI / 2 + 0.04;
    topArm.position.set(0.20, 3.38, -0.04);
    topArm.castShadow = true;
    rackGroup.add(topArm);

    // Mão francesa diagonal travando o braço superior no poste
    const topStrut = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.CylinderGeometry(0.042, 0.048, 0.92, 7, 5), 0.010, 0.006, 0.010),
      rackWoodMat
    );
    topStrut.position.set(0.35, 3.04, -0.07);
    topStrut.rotation.z = -0.78;
    topStrut.castShadow = true;
    rackGroup.add(topStrut);

    // Amarração de corda grossa no topo do poste
    const topLash = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 6, 10), ropeMat);
    topLash.position.set(0.58, 3.36, -0.09);
    topLash.rotation.set(0.45, 0.5, 0.35);
    rackGroup.add(topLash);

    // Pivô da carne pendurada no extremo do braço alto (pêndulo suave)
    const meatPivot = new THREE.Group();
    meatPivot.position.set(-0.24, 3.34, 0.02);
    rackGroup.add(meatPivot);

    // Corda + Gancho de ferro enferrujado descendo do braço alto
    const hangRope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6), ropeMat);
    hangRope.position.y = -0.22;
    meatPivot.add(hangRope);

    const hookStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6), rustedIronMat);
    hookStem.position.y = -0.52;
    meatPivot.add(hookStem);

    const hookCurve = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI * 1.35), rustedIronMat);
    hookCurve.position.set(0, -0.68, 0);
    hookCurve.rotation.z = Math.PI * 0.85;
    meatPivot.add(hookCurve);

    // Peça alongada de carne crua/envelhecida pendurada bem alta (100% fosca, escura e visceral)
    const hangingMeatMat = new THREE.MeshStandardMaterial({
      color: 0x6e2420,
      map: meatTex.map,
      roughnessMap: meatTex.roughnessMap,
      bumpMap: meatTex.bumpMap,
      bumpScale: 0.085,
      roughness: 0.94,
      metalness: 0.0,
    });

    const hangGeom = new THREE.CylinderGeometry(0.11, 0.32, 1.12, 14, 10);
    const hPos = hangGeom.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      let x = hPos.getX(i);
      let y = hPos.getY(i);
      let z = hPos.getZ(i);
      const t = (y + 0.56) / 1.12;
      const taper = 0.42 + Math.sin(t * Math.PI * 0.82) * 0.78;
      x *= taper * 1.15;
      z *= taper * 0.64;
      const n =
        Math.sin(x * 16.0 + y * 11.0) * 0.042 +
        Math.cos(z * 19.0 - y * 14.0) * 0.036;
      x += n;
      z += n * 0.7;
      y += Math.sin(x * 14.0 + z * 12.0) * 0.035;
      hPos.setXYZ(i, x, y, z);
    }
    hPos.needsUpdate = true;
    hangGeom.computeVertexNormals();

    const hangingMeatMesh = new THREE.Mesh(hangGeom, hangingMeatMat);
    // Base da carne fica em ~y = 1.55 (muito acima dos ratos!)
    hangingMeatMesh.position.set(0.0, -1.24, 0.0);
    hangingMeatMesh.castShadow = true;
    hangingMeatMesh.receiveShadow = true;
    meatPivot.add(hangingMeatMesh);

    // =========================================================================
    // 2. POÇA DE SANGUE QUASE PRETO EMBAIXO DA CARNE (MeshLambertMaterial 100% fosco)
    // =========================================================================
    const darkBloodMat = new THREE.MeshLambertMaterial({
      color: 0x3b0606,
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
    darkBloodPool.position.set(-0.24, 0.014, 0.02);
    darkBloodPool.receiveShadow = true;
    rackGroup.add(darkBloodPool);

    // Gotas de sangue pingando da carne alta até a poça
    const dropMat = new THREE.MeshLambertMaterial({ color: 0x260404 });
    const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), dropMat);
    dropMesh.scale.set(0.75, 1.55, 0.75);
    dropMesh.visible = false;
    rackGroup.add(dropMesh);

    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x450b0a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.09, 16), rippleMat);
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.set(-0.24, 0.018, 0.02);
    rippleMesh.visible = false;
    rackGroup.add(rippleMesh);

    let dripState = 'wait';
    let dripTimer = 1.6;
    let dropY = 1.52;
    let dropVy = 0;
    let rippleAge = 99;
    let meatSwingVel = 0;
    let meatSwingAng = 0;

    // =========================================================================
    // 2B. BAÚ RÚSTICO PRÓXIMO AO BRASEIRO (6 SLOTS DE FRAGMENTOS, TAMPA ARTICULADA)
    // =========================================================================
    const chestPos = new THREE.Vector3(bx - 0.15, 0.0, bz - 2.35);
    const chestGroup = new THREE.Group();
    chestGroup.position.copy(chestPos);
    chestGroup.rotation.y = 0.28; // voltado suavemente para a câmera e o braseiro
    scene.add(chestGroup);

    const chestWoodMat = new THREE.MeshStandardMaterial({
      color: 0x6f553c,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.055,
      roughness: 0.95,
      metalness: 0.0,
    });
    // Interior escuro fosco (MeshLambertMaterial = zero reflexo especular, profundidade real!)
    const chestDarkInteriorMat = new THREE.MeshLambertMaterial({
      color: 0x070505,
    });
    const chestWallInnerMat = new THREE.MeshLambertMaterial({
      color: 0x16100c,
    });

    // Corpo inferior OCO com 4 paredes reais e cavidade funda escura!
    const chestBody = new THREE.Group();
    chestGroup.add(chestBody);

    const wallThick = 0.085;
    const bodyH = 0.54;
    const bodyW = 1.18;
    const bodyD = 0.74;

    // Fundo rebaixado da cavidade (bem lá embaixo, em y = 0.08!)
    const chestBottom = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.02, 0.08, bodyD - 0.02), chestDarkInteriorMat);
    chestBottom.position.set(0, 0.04, 0);
    chestBottom.receiveShadow = true;
    chestBody.add(chestBottom);

    // Plano negro profundo no fundo interno para reforçar a escuridão da cavidade
    const chestDeepVoid = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - wallThick * 2.02, bodyD - wallThick * 2.02), chestDarkInteriorMat);
    chestDeepVoid.rotation.x = -Math.PI / 2;
    chestDeepVoid.position.set(0, 0.085, 0);
    chestBody.add(chestDeepVoid);

    // Parede frontal e traseira (com espessura real!)
    const frontWall = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.BoxGeometry(bodyW, bodyH, wallThick, 4, 3, 1), 0.009, 0.007, 0.006),
      chestWoodMat
    );
    frontWall.position.set(0, bodyH * 0.5, (bodyD - wallThick) * 0.5);
    frontWall.castShadow = true;
    frontWall.receiveShadow = true;
    chestBody.add(frontWall);

    const backWall = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.BoxGeometry(bodyW, bodyH, wallThick, 4, 3, 1), 0.009, 0.007, 0.006),
      chestWoodMat
    );
    backWall.position.set(0, bodyH * 0.5, -(bodyD - wallThick) * 0.5);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    chestBody.add(backWall);

    // Paredes laterais esquerda e direita
    const sideWallGeom = torchApi.roughenGeometry(
      new THREE.BoxGeometry(wallThick, bodyH, bodyD - wallThick * 1.9, 1, 3, 3),
      0.006, 0.007, 0.009
    );
    const leftWall = new THREE.Mesh(sideWallGeom, chestWoodMat);
    leftWall.position.set(-(bodyW - wallThick) * 0.5, bodyH * 0.5, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    chestBody.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeom, chestWoodMat);
    rightWall.position.set((bodyW - wallThick) * 0.5, bodyH * 0.5, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    chestBody.add(rightWall);

    // Revestimento interno escuro nas 4 paredes internas da cavidade
    const innerBack = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - wallThick * 2.02, bodyH - 0.08), chestWallInnerMat);
    innerBack.position.set(0, bodyH * 0.5 + 0.02, -(bodyD * 0.5 - wallThick - 0.004));
    chestBody.add(innerBack);

    const innerFront = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - wallThick * 2.02, bodyH - 0.08), chestWallInnerMat);
    innerFront.rotation.y = Math.PI;
    innerFront.position.set(0, bodyH * 0.5 + 0.02, bodyD * 0.5 - wallThick - 0.004);
    chestBody.add(innerFront);

    const innerLeft = new THREE.Mesh(new THREE.PlaneGeometry(bodyD - wallThick * 2.02, bodyH - 0.08), chestWallInnerMat);
    innerLeft.rotation.y = Math.PI / 2;
    innerLeft.position.set(-(bodyW * 0.5 - wallThick - 0.004), bodyH * 0.5 + 0.02, 0);
    chestBody.add(innerLeft);

    const innerRight = new THREE.Mesh(new THREE.PlaneGeometry(bodyD - wallThick * 2.02, bodyH - 0.08), chestWallInnerMat);
    innerRight.rotation.y = -Math.PI / 2;
    innerRight.position.set(bodyW * 0.5 - wallThick - 0.004, bodyH * 0.5 + 0.02, 0);
    chestBody.add(innerRight);

    // Faixas verticais de ferro enferrujado APENAS nas faces externas (sem cruzar a boca aberta!)
    for (let s = -1; s <= 1; s += 2) {
      const fBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, bodyH + 0.01, 0.024), rustedIronMat);
      fBand.position.set(s * 0.36, bodyH * 0.5, bodyD * 0.5 + 0.008);
      chestBody.add(fBand);

      const bBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, bodyH + 0.01, 0.024), rustedIronMat);
      bBand.position.set(s * 0.36, bodyH * 0.5, -(bodyD * 0.5 + 0.008));
      chestBody.add(bBand);

      // Alças laterais de ferro enferrujado
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 12), rustedIronMat);
      handle.rotation.y = Math.PI / 2;
      handle.position.set(s * (bodyW * 0.5 + 0.018), 0.30, 0);
      chestBody.add(handle);
    }

    // Cantoneiras de ferro nos 4 cantos do baú
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.065, bodyH + 0.015, 0.065), rustedIronMat);
        corner.position.set(sx * (bodyW * 0.5 - 0.015), bodyH * 0.5, sz * (bodyD * 0.5 - 0.015));
        chestBody.add(corner);
      }
    }

    // Fechadura frontal rústica com argola
    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.036), rustedIronMat);
    lockPlate.position.set(0, 0.43, bodyD * 0.5 + 0.014);
    chestBody.add(lockPlate);

    // Pivô da tampa na dobradiça traseira superior (rotação em X abre a tampa!)
    const chestLidPivot = new THREE.Group();
    chestLidPivot.position.set(0, bodyH, -bodyD * 0.5);
    chestGroup.add(chestLidPivot);

    // Tampa também oca por baixo (4 bordas + teto arqueado + forro interno escuro!)
    const lidH = 0.16;
    const chestLid = new THREE.Group();
    chestLidPivot.add(chestLid);

    const lidTop = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.BoxGeometry(bodyW + 0.02, 0.075, bodyD + 0.02, 4, 1, 3), 0.010, 0.008, 0.010),
      chestWoodMat
    );
    lidTop.position.set(0, lidH, bodyD * 0.5);
    lidTop.castShadow = true;
    lidTop.receiveShadow = true;
    chestLid.add(lidTop);

    const chestLidCrown = new THREE.Mesh(
      torchApi.roughenGeometry(new THREE.BoxGeometry(bodyW - 0.04, 0.085, bodyD * 0.72, 4, 1, 2), 0.010, 0.008, 0.010),
      chestWoodMat
    );
    chestLidCrown.position.set(0, lidH + 0.07, bodyD * 0.5);
    chestLidCrown.castShadow = true;
    chestLid.add(chestLidCrown);

    // Forro interno escuro sob a tampa (visível quando a tampa levanta!)
    const lidInnerDark = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - 0.12, bodyD - 0.12), chestDarkInteriorMat);
    lidInnerDark.rotation.x = Math.PI / 2;
    lidInnerDark.position.set(0, lidH - 0.04, bodyD * 0.5);
    chestLid.add(lidInnerDark);

    // Saia frontal, traseira e laterais da tampa (formam a cavidade da tampa)
    const lidRimFront = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.02, lidH, 0.065), chestWoodMat);
    lidRimFront.position.set(0, lidH * 0.5, bodyD - 0.025);
    chestLid.add(lidRimFront);

    const lidRimBack = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.02, lidH, 0.065), chestWoodMat);
    lidRimBack.position.set(0, lidH * 0.5, 0.025);
    chestLid.add(lidRimBack);

    const lidRimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.065, lidH, bodyD - 0.04), chestWoodMat);
    lidRimLeft.position.set(-bodyW * 0.5 + 0.025, lidH * 0.5, bodyD * 0.5);
    chestLid.add(lidRimLeft);

    const lidRimRight = new THREE.Mesh(new THREE.BoxGeometry(0.065, lidH, bodyD - 0.04), chestWoodMat);
    lidRimRight.position.set(bodyW * 0.5 - 0.025, lidH * 0.5, bodyD * 0.5);
    chestLid.add(lidRimRight);

    // Faixas de ferro arqueadas por cima da tampa
    for (let s = -1; s <= 1; s += 2) {
      const lidBand = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.13, bodyD + 0.04), rustedIronMat);
      lidBand.position.set(s * 0.36, lidH + 0.045, bodyD * 0.5);
      chestLid.add(lidBand);
    }
    // Lingueta do fecho na frente da tampa
    const lidClasp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.03), rustedIronMat);
    lidClasp.position.set(0, 0.05, bodyD + 0.015);
    chestLid.add(lidClasp);

    // 6 slots internos do baú — inicia preenchido com 6 fragmentos aleatórios (madeira/carvão)!
    const chestSlots = [];
    for (let i = 0; i < 6; i++) {
      chestSlots.push({
        type: Math.random() < 0.5 ? 'wood' : 'coal',
        potency: 0.60 + Math.random() * 0.85,
      });
    }

    const startOpenChest = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('openChest');
    let chestUiOpen = startOpenChest;
    let chestLidAngle = startOpenChest ? -1.35 : 0.0;
    let chestShake = 0.0;
    let chestDepositAnim = null; // { frag, slotIdx, phase: 'opening'|'dropping'|'closing', t, startPos }
    let onChestChangeCb = null;

    // =========================================================================
    // 3. FRAGMENTOS COLETÁVEIS DE CARVÃO E MADEIRA (trazidos pelos ratos pelo cenário!)
    // =========================================================================
    const woodFragMat = new THREE.MeshStandardMaterial({
      color: 0xa4825c,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.055,
      roughness: 0.96,
      metalness: 0.0,
    });

    const coalFragMat = new THREE.MeshStandardMaterial({
      color: 0x2c292b,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.04,
      emissive: new THREE.Color(0x160906),
      emissiveIntensity: 0.08,
    });

    const woodFragGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.068, 0.052, 0.56, 7, 5),
      0.016, 0.014, 0.016
    );
    woodFragGeom.rotateZ(Math.PI / 2);

    const coalFragGeom = torchApi.roughenGeometry(
      new THREE.DodecahedronGeometry(0.165, 1),
      0.042, 0.038, 0.042
    );

    const MAX_FRAGMENTS = 16;
    const fragments = [];
    for (let i = 0; i < MAX_FRAGMENTS; i++) {
      const type = i % 2 === 0 ? 'wood' : 'coal';
      const mesh = new THREE.Mesh(type === 'wood' ? woodFragGeom : coalFragGeom, type === 'wood' ? woodFragMat : coalFragMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      scene.add(mesh);

      fragments.push({
        id: i,
        type, // 'wood' | 'coal'
        mesh,
        location: 'inactive', // 'inactive' | 'ground' | 'left' | 'right' | 'thrown' | 'to_chest' | 'to_brazier'
        potency: 1.0, // sorteado em range variável (0.60 .. 1.45)
        pos: new THREE.Vector3(0, 0.1, 0),
        startPos: new THREE.Vector3(0, 1.5, 0),
        animT: 0,
        vel: new THREE.Vector3(0, 0, 0),
        rotY: Math.random() * Math.PI * 2,
        rxVel: 0,
        rzVel: 0,
        dragTimer: 0,
        dragVx: 0,
        dragVz: 0,
        dragCooldown: 0,
        enterTargetX: 0,
        enterTargetZ: 0,
        enterSpeed: 1.5,
        age: 0,
      });
    }

    function applyFragmentVisual(f, type, potency) {
      f.type = type;
      f.potency = potency;
      f.mesh.geometry = type === 'wood' ? woodFragGeom : coalFragGeom;
      f.mesh.material = type === 'wood' ? woodFragMat : coalFragMat;
      const sc = 0.80 + (potency - 0.60) * 0.56;
      f.mesh.scale.set(sc, sc * (type === 'coal' ? 0.82 : 1.0), sc);
    }

    function spawnFragmentAt(f, x, z) {
      f.location = 'ground';
      const potency = 0.60 + Math.random() * 0.85; // 0.60x a 1.45x
      applyFragmentVisual(f, f.type, potency);
      f.pos.set(x, f.type === 'coal' ? 0.11 : 0.07, z);
      f.vel.set(0, 0, 0);
      f.rotY = Math.random() * Math.PI * 2;
      f.dragTimer = 0;
      f.dragVx = 0;
      f.dragVz = 0;
      f.dragCooldown = 1.2 + Math.random() * 2.5;
      f.mesh.position.copy(f.pos);
      f.mesh.rotation.set(0.08, f.rotY, 0.05);
      f.mesh.visible = true;
      f.age = 0;
    }

    // Quadrilátero exato da área visível da câmera no plano y = 0 (atualizado via setFrustumQuad)
    let frustumPts = [
      new THREE.Vector3(-13.0, 0, -8.5), // TL
      new THREE.Vector3( 13.0, 0, -8.5), // TR
      new THREE.Vector3( 13.0, 0,  8.5), // BR
      new THREE.Vector3(-13.0, 0,  8.5), // BL
    ];
    let frustumCenterX = 0;
    let frustumCenterZ = 0;

    // Limite máximo de fragmentos soltos/entrando simultaneamente no cenário (nunca se empilham indefinidamente!)
    const MAX_SCENARIO_FRAGMENTS = 7;

    function countScenarioFragments() {
      let c = 0;
      for (let i = 0; i < fragments.length; i++) {
        const loc = fragments[i].location;
        if (loc === 'ground' || loc === 'entering' || loc === 'thrown') c++;
      }
      return c;
    }

    function findInactiveFragmentSlot() {
      for (let i = 0; i < fragments.length; i++) {
        if (fragments[i].location === 'inactive') return fragments[i];
      }
      return null;
    }

    // Nasce FORA das 4 bordas visíveis da câmera e entra arrastado pelos ratos até dentro da tela!
    function trySpawnEnteringFragment(brazierRad) {
      if (countScenarioFragments() >= MAX_SCENARIO_FRAGMENTS) return false;
      const slot = findInactiveFragmentSlot();
      if (!slot) return false;

      const minClearance = Math.max(5.0, (brazierRad || 4.5) + 1.2);
      for (let tries = 0; tries < 20; tries++) {
        // Sorteia uma das 4 bordas reais do frustum (Norte, Leste, Sul, Oeste)
        const edgeIdx = Math.floor(Math.random() * 4);
        const pA = frustumPts[edgeIdx];
        const pB = frustumPts[(edgeIdx + 1) % 4];
        const tEdge = 0.12 + Math.random() * 0.76;
        const ex = pA.x + (pB.x - pA.x) * tEdge;
        const ez = pA.z + (pB.z - pA.z) * tEdge;

        // Direção apontando de fora da borda para o centro da tela
        const toCenterX = frustumCenterX - ex;
        const toCenterZ = frustumCenterZ - ez;
        const tcLen = Math.hypot(toCenterX, toCenterZ) || 1.0;
        const inX = toCenterX / tcLen;
        const inZ = toCenterZ / tcLen;

        // Posição inicial GARANTIDAMENTE fora da vista (+2.2u a +3.4u além da borda)
        const outMargin = 2.2 + Math.random() * 1.2;
        const startX = ex - inX * outMargin;
        const startZ = ez - inZ * outMargin;

        // Profundidade aleatória para dentro da área visível onde os ratos vão largar o fragmento
        const inDepth = 2.2 + Math.random() * 6.2;
        const jitterT = (Math.random() - 0.5) * 3.0;
        const targetX = ex + inX * inDepth - inZ * jitterT;
        const targetZ = ez + inZ * inDepth + inX * jitterT;

        // Nunca mira perto/em cima do braseiro!
        if (Math.hypot(targetX - bx, targetZ - bz) < minClearance) continue;

        // Evita aglomerar em cima de outro fragmento já existente
        let tooClose = false;
        for (let i = 0; i < fragments.length; i++) {
          const other = fragments[i];
          if (other.location !== 'ground' && other.location !== 'entering') continue;
          const ox = other.location === 'entering' ? other.enterTargetX : other.pos.x;
          const oz = other.location === 'entering' ? other.enterTargetZ : other.pos.z;
          if (Math.hypot(targetX - ox, targetZ - oz) < 3.4) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const potency = 0.60 + Math.random() * 0.85;
        applyFragmentVisual(slot, Math.random() < 0.5 ? 'wood' : 'coal', potency);
        slot.location = 'entering';
        slot.pos.set(startX, slot.type === 'coal' ? 0.11 : 0.07, startZ);
        slot.enterTargetX = targetX;
        slot.enterTargetZ = targetZ;
        slot.enterSpeed = 1.15 + Math.random() * 0.95;
        slot.vel.set(0, 0, 0);
        slot.rotY = Math.random() * Math.PI * 2;
        slot.dragTimer = 0;
        slot.dragCooldown = 2.5 + Math.random() * 3.0;
        slot.mesh.position.copy(slot.pos);
        slot.mesh.rotation.set(0.08, slot.rotY, 0.05);
        slot.mesh.visible = true;
        slot.age = 0;
        return true;
      }
      return false;
    }

    // Tempo entre aparecimentos é sempre VARIÁVEL (entre 6s e 20s)
    function rollNextSpawnDelay() {
      return 6.0 + Math.random() * 14.0;
    }

    // Começa com apenas 3 fragmentos escondidos no escuro profundo (bem longe do braseiro);
    // os demais vão sendo trazidos de fora da tela pelos ratos em intervalos variáveis!
    for (let k = 0; k < 3; k++) {
      const slot = findInactiveFragmentSlot();
      if (!slot) break;
      const ang = (k / 3) * Math.PI * 2 + Math.random() * 1.2;
      const dist = 6.5 + Math.random() * 4.2;
      spawnFragmentAt(slot, bx + Math.cos(ang) * dist, bz + Math.sin(ang) * dist);
    }

    let spawnTimer = 4.0 + Math.random() * 8.0;
    const meatHitTargets = [hangingMeatMesh, hookCurve, hookStem];
    const chestHitTargets = [chestBody, chestLid, chestLidCrown, lockPlate];

    return {
      rackPos,
      rackGroup,
      chestPos,
      chestGroup,
      chestSlots,
      fragments,

      setFrustumQuad(tl, tr, br, bl) {
        if (!tl || !tr || !br || !bl) return;
        frustumPts[0].copy(tl);
        frustumPts[1].copy(tr);
        frustumPts[2].copy(br);
        frustumPts[3].copy(bl);
        frustumCenterX = (tl.x + tr.x + br.x + bl.x) * 0.25;
        frustumCenterZ = (tl.z + tr.z + br.z + bl.z) * 0.25;
      },

      setOnChestChange(cb) {
        onChestChangeCb = cb;
      },

      isChestOpen() {
        return chestUiOpen;
      },

      setChestOpen(open) {
        chestUiOpen = Boolean(open);
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
      },

      triggerChestLockedFeedback() {
        chestShake = 1.0;
      },

      hitTestChest(raycaster, groundHit) {
        if (raycaster && raycaster.intersectObjects(chestHitTargets, true).length > 0) {
          return true;
        }
        if (groundHit) {
          return Math.hypot(groundHit.x - chestPos.x, groundHit.z - chestPos.z) < 1.08;
        }
        return false;
      },

      // Guarda um fragmento da mão dentro do baú com animação: abre tampa -> entra -> fecha tampa!
      depositFragmentToChest(f) {
        if (!f || chestDepositAnim) return false;
        let freeSlot = -1;
        for (let i = 0; i < chestSlots.length; i++) {
          if (!chestSlots[i]) {
            freeSlot = i;
            break;
          }
        }
        if (freeSlot === -1) {
          chestShake = 1.0;
          return false;
        }
        f.location = 'to_chest';
        f.startPos.copy(f.pos);
        f.vel.set(0, 0, 0);
        chestDepositAnim = {
          frag: f,
          slotIdx: freeSlot,
          phase: 'opening',
          t: 0,
        };
        return true;
      },

      // Retira um fragmento de um dos 6 slots da janela do baú direto para a mão escolhida!
      takeFragmentFromChestSlot(slotIdx, hand, startX, startZ) {
        if (slotIdx < 0 || slotIdx >= chestSlots.length) return false;
        const item = chestSlots[slotIdx];
        if (!item || (hand !== 'left' && hand !== 'right')) return false;

        let slot = null;
        for (let i = 0; i < fragments.length; i++) {
          if (fragments[i].location === 'inactive') {
            slot = fragments[i];
            break;
          }
        }
        if (!slot) {
          // Reutiliza o fragmento no chão mais distante caso o pool esteja cheio
          let farthest = null;
          let maxD = -1;
          for (let i = 0; i < fragments.length; i++) {
            if (fragments[i].location === 'ground') {
              const d = Math.hypot(fragments[i].pos.x - bx, fragments[i].pos.z - bz);
              if (d > maxD) { maxD = d; farthest = fragments[i]; }
            }
          }
          slot = farthest || fragments[0];
        }

        applyFragmentVisual(slot, item.type, item.potency);
        slot.location = hand;
        slot.pos.set(typeof startX === 'number' ? startX : chestPos.x, 1.52, typeof startZ === 'number' ? startZ : chestPos.z);
        slot.mesh.position.copy(slot.pos);
        slot.mesh.visible = true;
        slot.vel.set(0, 0, 0);

        chestSlots[slotIdx] = null;
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
        return true;
      },

      // Animação dedicada do fragmento caindo no braseiro ao clicar em cima dele!
      dropFragmentIntoBrazier(f) {
        if (!f) return false;
        f.location = 'to_brazier';
        f.startPos.copy(f.pos);
        f.animT = 0;
        f.vel.set(0, 0, 0);
        return true;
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

      triggerMeatPickup() {
        meatSwingVel += (Math.random() > 0.5 ? 1 : -1) * 2.2;
      },

      getHeldFragment(hand) {
        for (let i = 0; i < fragments.length; i++) {
          if (fragments[i].location === hand) return fragments[i];
        }
        return null;
      },

      hitTestGroundFragment(worldX, worldZ) {
        let best = null;
        let bestDist = 0.92;
        for (let i = 0; i < fragments.length; i++) {
          const f = fragments[i];
          if (f.location !== 'ground' && f.location !== 'entering') continue;
          const d = Math.hypot(worldX - f.pos.x, worldZ - f.pos.z);
          if (d < bestDist) {
            bestDist = d;
            best = f;
          }
        }
        return best;
      },

      pickUpFragment(f, hand) {
        if (!f || (hand !== 'left' && hand !== 'right')) return false;
        f.location = hand;
        f.vel.set(0, 0, 0);
        f.pos.y = 1.52; // sempre acima da borda do braseiro!
        return true;
      },

      releaseFragment(f, vx, vy, vz) {
        if (!f) return;
        f.location = 'thrown';
        f.vel.set(vx || 0, vy !== undefined ? vy : 0.65, vz || 0);
        f.rxVel = (Math.random() - 0.5) * 6.5;
        f.rzVel = (Math.random() - 0.5) * 6.5;
      },

      // Chamado por rats.js quando ratos passam por um fragmento no chão:
      // há uma CHANCE probabilística do rato movimentar o fragmento por uma certa distância!
      dragFragmentByRats(f, dirX, dirZ, dt) {
        if (!f || f.location !== 'ground') return;
        if (f.dragTimer > 0 || f.dragCooldown > 0) return;

        // Chance por contato ao longo do tempo (evita empurrar tudo de uma vez até as paredes)
        if (Math.random() < dt * 0.72) {
          let dx = dirX;
          let dz = dirZ;
          // Nunca empurra o fragmento para cima do braseiro!
          const toBx = bx - f.pos.x;
          const toBz = bz - f.pos.z;
          const dB = Math.hypot(toBx, toBz) || 1.0;
          if (dB < 3.4) {
            const dotB = (dx * toBx + dz * toBz) / dB;
            if (dotB > 0) {
              dx -= (toBx / dB) * (dotB + 0.65);
              dz -= (toBz / dB) * (dotB + 0.65);
            }
          }
          // Se estiver muito perto da borda da tela, puxa suavemente de volta para a área visível
          if (f.pos.x > 11.2 && dx > 0) dx = -Math.abs(dx) - 0.35;
          if (f.pos.x < -11.2 && dx < 0) dx = Math.abs(dx) + 0.35;
          if (f.pos.z > 6.8 && dz > 0) dz = -Math.abs(dz) - 0.35;
          if (f.pos.z < -6.8 && dz < 0) dz = Math.abs(dz) + 0.35;
          const len = Math.hypot(dx, dz) || 1.0;
          const spd = 1.25 + Math.random() * 1.55; // velocidade variável do empurrão
          f.dragVx = (dx / len) * spd;
          f.dragVz = (dz / len) * spd;
          f.dragTimer = 0.40 + Math.random() * 0.95; // percorre uma distância curta aleatória (~0.5u a 2.8u)
          f.dragCooldown = 1.8 + Math.random() * 3.0;
        }
      },

      update(dt, time, params, cursorPos, handsBusyCount, brazier) {
        // 1. Pêndulo da carne pendurada no poste alto
        const springAcc = -10.0 * meatSwingAng - 2.3 * meatSwingVel;
        meatSwingVel += springAcc * dt;
        meatSwingAng += meatSwingVel * dt;
        meatPivot.rotation.z = Math.sin(time * 1.15) * 0.028 + meatSwingAng;
        meatPivot.rotation.x = Math.cos(time * 0.85) * 0.016;

        // Gotejamento longo de sangue escuro do alto até a poça
        const tipX = -0.24 + Math.sin(meatPivot.rotation.z) * 1.78;
        const tipY = 1.54;
        const tipZ = 0.02;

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

        // 2. Spawner em intervalos VARIÁVEIS (6s..20s) trazendo fragmentos de fora da tela até o limite máximo!
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = rollNextSpawnDelay();
          trySpawnEnteringFragment(brazier ? brazier.effectiveRadius : 4.5);
        }

        // 2B. Animação da tampa do baú e sequência de depósito de fragmento
        if (chestShake > 0) {
          chestShake = Math.max(0, chestShake - dt * 4.2);
          chestGroup.rotation.y = 0.28 + Math.sin(chestShake * Math.PI * 4.0) * 0.08 * chestShake;
        } else {
          chestGroup.rotation.y = 0.28;
        }

        let targetLidAngle = chestUiOpen ? -1.32 : 0.0;
        if (chestDepositAnim) {
          const anim = chestDepositAnim;
          const af = anim.frag;
          anim.t += dt;
          if (anim.phase === 'opening') {
            targetLidAngle = -1.32;
            const k = Math.min(1.0, anim.t / 0.26);
            // Fragmento sobe e se alinha acima da boca do baú enquanto a tampa abre
            af.pos.set(
              af.startPos.x + (chestPos.x - af.startPos.x) * k,
              af.startPos.y + (1.68 - af.startPos.y) * k,
              af.startPos.z + (chestPos.z - af.startPos.z) * k
            );
            af.mesh.position.copy(af.pos);
            af.mesh.rotation.y += dt * 4.0;
            if (k >= 1.0) {
              anim.phase = 'dropping';
              anim.t = 0;
            }
          } else if (anim.phase === 'dropping') {
            targetLidAngle = -1.32;
            const k = Math.min(1.0, anim.t / 0.30);
            const easeIn = k * k;
            af.pos.set(chestPos.x, 1.68 - easeIn * 1.24, chestPos.z);
            af.mesh.position.copy(af.pos);
            af.mesh.rotation.x += dt * 5.0;
            if (k >= 1.0) {
              chestSlots[anim.slotIdx] = { type: af.type, potency: af.potency };
              af.location = 'inactive';
              af.mesh.visible = false;
              if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
              anim.phase = 'closing';
              anim.t = 0;
            }
          } else if (anim.phase === 'closing') {
            targetLidAngle = chestUiOpen ? -1.32 : 0.0;
            if (anim.t >= 0.28) {
              chestDepositAnim = null;
            }
          }
        }
        chestLidAngle += (targetLidAngle - chestLidAngle) * Math.min(1.0, dt * 11.0);
        chestLidPivot.rotation.x = chestLidAngle;

        // 3. Atualização física dos fragmentos (na mão SEMPRE acima do braseiro, arremessados ou no chão)
        const twoItems = (handsBusyCount || 0) >= 2;
        const sideOffset = twoItems ? 0.56 : 0.28;
        const followLerp = 1.0 - Math.exp(-15.0 * dt);

        for (let i = 0; i < fragments.length; i++) {
          const f = fragments[i];
          if (f.location === 'inactive' || f.location === 'to_chest') continue;
          f.age += dt;

          if (f.location === 'entering') {
            // Fragmento entrando de fora da tela sendo arrastado organicamente pelos ratos!
            const dx = f.enterTargetX - f.pos.x;
            const dz = f.enterTargetZ - f.pos.z;
            const dist = Math.hypot(dx, dz);
            // Pequenos trancos orgânicos de arraste (como se empurrado por ratos no escuro)
            const tugPulse = 0.55 + 0.45 * Math.sin(time * 5.8 + f.id * 2.3);
            const step = f.enterSpeed * tugPulse * dt;
            if (dist <= step + 0.15) {
              f.pos.x = f.enterTargetX;
              f.pos.z = f.enterTargetZ;
              f.location = 'ground';
            } else {
              f.pos.x += (dx / dist) * step;
              f.pos.z += (dz / dist) * step;
              f.rotY += dt * 1.8 * tugPulse;
            }
            f.mesh.position.copy(f.pos);
            f.mesh.rotation.set(0.08, f.rotY, 0.05);
            continue;
          }

          if (f.location === 'to_brazier') {
            // Animação dedicada do fragmento caindo dentro do braseiro!
            f.animT += dt / 0.38;
            const k = Math.min(1.0, f.animT);
            const arcY = Math.sin(k * Math.PI) * 0.65;
            f.pos.set(
              f.startPos.x + (bx - f.startPos.x) * k,
              f.startPos.y + (0.94 - f.startPos.y) * (k * k) + arcY,
              f.startPos.z + (bz - f.startPos.z) * k
            );
            f.mesh.position.copy(f.pos);
            f.mesh.rotation.x += dt * 7.5;
            f.mesh.rotation.z += dt * 5.0;
            if (k >= 1.0) {
              if (brazier) {
                brazier.feedFuel(f.type, f.potency);
                torchApi.emitFlintSparks(bx, 1.18, bz, brazier.state === 'lit');
              }
              f.location = 'inactive';
              f.mesh.visible = false;
            }
            continue;
          }

          if (f.location === 'left' || f.location === 'right') {
            if (cursorPos && params && params.interactiveMouse) {
              const sign = f.location === 'left' ? -1 : 1;
              const tx = cursorPos.x + sign * sideOffset;
              const tz = cursorPos.z - sign * (twoItems ? 0.14 : 0.06);
              const ty = 1.52 + Math.sin(time * 4.1 + f.id) * 0.035; // SEMPRE acima da borda do braseiro!
              f.pos.x += (tx - f.pos.x) * followLerp;
              f.pos.z += (tz - f.pos.z) * followLerp;
              f.pos.y += (ty - f.pos.y) * followLerp;
              f.mesh.position.copy(f.pos);
              f.mesh.rotation.set(0.35, time * 0.7 + f.id, 0.2 * sign);
            }
          } else if (f.location === 'thrown') {
            f.vel.y -= 16.5 * dt;
            f.pos.x += f.vel.x * dt;
            f.pos.y += f.vel.y * dt;
            f.pos.z += f.vel.z * dt;
            f.pos.x = Math.max(-16.0, Math.min(16.0, f.pos.x));
            f.pos.z = Math.max(-11.0, Math.min(11.0, f.pos.z));
            f.mesh.rotation.x += f.rxVel * dt;
            f.mesh.rotation.z += f.rzVel * dt;

            // Se cair direto dentro do braseiro -> alimenta imediatamente o fogo!
            if (brazier) {
              const dB = Math.hypot(f.pos.x - bx, f.pos.z - bz);
              if (dB < 1.38 && f.pos.y <= 1.25) {
                brazier.feedFuel(f.type, f.potency);
                torchApi.emitFlintSparks(bx, 1.15, bz, true);
                f.location = 'inactive';
                f.mesh.visible = false;
                continue;
              }
            }

            const restY = f.type === 'coal' ? 0.11 : 0.07;
            if (f.pos.y <= restY) {
              f.pos.y = restY;
              if (Math.abs(f.vel.y) > 2.0) {
                f.vel.y = Math.abs(f.vel.y) * 0.25;
                f.vel.x *= 0.5;
                f.vel.z *= 0.5;
              } else {
                f.location = 'ground';
                f.vel.set(0, 0, 0);
                f.mesh.rotation.set(0.08, f.rotY, 0.05);
              }
            }
            f.mesh.position.copy(f.pos);
          } else if (f.location === 'ground') {
            // Executa o deslocamento curto quando um rato movimentou este fragmento
            if (f.dragTimer > 0) {
              f.dragTimer = Math.max(0, f.dragTimer - dt);
              const easeOut = Math.min(1.0, f.dragTimer / 0.25);
              const nx = Math.max(-12.8, Math.min(12.8, f.pos.x + f.dragVx * easeOut * dt));
              const nz = Math.max(-7.8, Math.min(8.2, f.pos.z + f.dragVz * easeOut * dt));
              // Garante que o arraste dos ratos NUNCA empurre um fragmento para cima do braseiro!
              if (Math.hypot(nx - bx, nz - bz) >= 2.45) {
                f.pos.x = nx;
                f.pos.z = nz;
              } else {
                f.dragTimer = 0;
              }
              f.rotY += dt * 2.4 * easeOut;
            } else if (f.dragCooldown > 0) {
              f.dragCooldown = Math.max(0, f.dragCooldown - dt);
            }

            f.mesh.position.copy(f.pos);
            f.mesh.rotation.set(0.08, f.rotY, 0.05);
          }
        }
      },
    };
  }

  global.PlagueProps = {
    createSceneProps,
  };
})(window);
