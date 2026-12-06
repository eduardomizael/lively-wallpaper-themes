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

    // Reforços visuais extras do Baú para os níveis de upgrade (Tier 1 = 9 slots, Tier 2 = 12 slots)
    const chestUpgradeTier1 = new THREE.Group();
    chestUpgradeTier1.visible = false;
    chestGroup.add(chestUpgradeTier1);
    const midFrontBand = new THREE.Mesh(new THREE.BoxGeometry(0.085, bodyH + 0.02, 0.03), rustedIronMat);
    midFrontBand.position.set(0, bodyH * 0.5, bodyD * 0.5 + 0.012);
    chestUpgradeTier1.add(midFrontBand);
    const topRimFront = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.055, 0.045), rustedIronMat);
    topRimFront.position.set(0, bodyH - 0.02, bodyD * 0.5 + 0.01);
    chestUpgradeTier1.add(topRimFront);
    const botRimFront = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.055, 0.045), rustedIronMat);
    botRimFront.position.set(0, 0.035, bodyD * 0.5 + 0.01);
    chestUpgradeTier1.add(botRimFront);

    const chestUpgradeTier2 = new THREE.Group();
    chestUpgradeTier2.visible = false;
    chestGroup.add(chestUpgradeTier2);
    for (let sx = -1; sx <= 1; sx += 2) {
      const sideStrap = new THREE.Mesh(new THREE.BoxGeometry(0.035, bodyH + 0.02, 0.14), rustedIronMat);
      sideStrap.position.set(sx * (bodyW * 0.5 + 0.012), bodyH * 0.5, 0);
      chestUpgradeTier2.add(sideStrap);
      const sidePlank = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, bodyD + 0.04), chestWoodMat);
      sidePlank.position.set(sx * (bodyW * 0.5 + 0.015), 0.12, 0);
      chestUpgradeTier2.add(sidePlank);
    }

    // 6 slots iniciais do baú — mistura aleatória de madeira, carvão, trapo e ferro!
    const chestSlots = [
      { type: 'wood',  potency: 0.70 + Math.random() * 0.65 },
      { type: 'coal',  potency: 0.70 + Math.random() * 0.65 },
      { type: 'cloth', potency: 0.85 + Math.random() * 0.40 },
      { type: 'iron',  potency: 0.85 + Math.random() * 0.40 },
      { type: Math.random() < 0.5 ? 'wood' : 'coal', potency: 0.65 + Math.random() * 0.75 },
      { type: Math.random() < 0.5 ? 'wood' : 'coal', potency: 0.65 + Math.random() * 0.75 },
    ];
    // Embaralha os 6 slots iniciais para aparência natural
    for (let i = chestSlots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = chestSlots[i];
      chestSlots[i] = chestSlots[j];
      chestSlots[j] = tmp;
    }

    let chestLevel = 0; // 0 -> 6 slots, 1 -> 9 slots, 2 -> 12 slots
    let chestUpgradePop = 0.0;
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

    // Novos materiais raros: Trapo/Pano rasgado ('cloth') e Ferro enferrujado ('iron'), 100% foscos!
    const clothFragMat = new THREE.MeshStandardMaterial({
      color: 0xb0a089,
      map: torchApi.clothTex.map,
      bumpMap: torchApi.clothTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.97,
      metalness: 0.0,
    });
    const clothFragGeom = torchApi.roughenGeometry(
      new THREE.BoxGeometry(0.42, 0.075, 0.30, 4, 2, 3),
      0.032, 0.024, 0.030
    );

    const ironFragMat = new THREE.MeshStandardMaterial({
      color: 0x453b35,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.05,
      roughness: 0.86,
      metalness: 0.34,
    });
    const ironFragGeom = torchApi.roughenGeometry(
      new THREE.BoxGeometry(0.48, 0.055, 0.21, 4, 1, 2),
      0.022, 0.015, 0.020
    );

    // Cabo longo de madeira rústica ('pole', fabricado com Madeira + Madeira)
    const poleFragGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.050, 0.058, 1.28, 8, 10),
      0.014, 0.010, 0.014
    );
    poleFragGeom.rotateZ(Math.PI / 2);

    // Novos itens intermediários e ferramentas (100% foscos!)
    const ironPlateGeom = torchApi.roughenGeometry(
      new THREE.BoxGeometry(0.58, 0.068, 0.44, 4, 1, 3),
      0.018, 0.012, 0.018
    );
    const plankGeom = torchApi.roughenGeometry(
      new THREE.BoxGeometry(0.92, 0.068, 0.30, 5, 1, 3),
      0.016, 0.010, 0.016
    );
    const thickClothGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.15, 0.16, 0.42, 8, 5),
      0.028, 0.020, 0.028
    );
    thickClothGeom.rotateZ(Math.PI / 2);
    const denseCoalGeom = torchApi.roughenGeometry(
      new THREE.DodecahedronGeometry(0.24, 1),
      0.048, 0.042, 0.048
    );
    const flareBundleGeom = torchApi.roughenGeometry(
      new THREE.DodecahedronGeometry(0.18, 1),
      0.035, 0.032, 0.035
    );
    const flareBundleMat = new THREE.MeshStandardMaterial({
      color: 0x56463a,
      map: torchApi.clothTex.map,
      bumpMap: torchApi.clothTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.96,
      metalness: 0.0,
      emissive: new THREE.Color(0x3a1204),
      emissiveIntensity: 0.22,
    });
    const meatStickMat = new THREE.MeshStandardMaterial({
      color: 0x7b3328,
      map: meatTex.map,
      bumpMap: meatTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.0,
    });
    const meatStickGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.055, 0.14, 1.32, 8, 8),
      0.022, 0.014, 0.022
    );
    meatStickGeom.rotateZ(Math.PI / 2);

    // Materiais de detalhe foscos para deixar cada item 3D inconfundível no chão!
    const woodCutMat = new THREE.MeshStandardMaterial({
      color: 0xd4b68c,
      roughness: 0.94,
      metalness: 0.0,
    });
    const rustSpotMat = new THREE.MeshStandardMaterial({
      color: 0x7a4224,
      roughness: 0.94,
      metalness: 0.14,
    });
    const emberTipMat = new THREE.MeshBasicMaterial({ color: 0xff8c2a });
    const coalEmberMat = new THREE.MeshStandardMaterial({
      color: 0x241614,
      emissive: new THREE.Color(0x4a1608),
      emissiveIntensity: 0.35,
      roughness: 0.95,
      metalness: 0.0,
    });
    const smallRivetGeom = new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6);
    const smallCapGeom = new THREE.CylinderGeometry(0.054, 0.054, 0.03, 7);
    smallCapGeom.rotateZ(Math.PI / 2);
    const cordRingGeom = new THREE.TorusGeometry(0.14, 0.018, 5, 10);
    const poleRingGeom = new THREE.TorusGeometry(0.062, 0.014, 5, 8);
    const meatChunkGeom = torchApi.roughenGeometry(new THREE.DodecahedronGeometry(0.18, 1), 0.045, 0.035, 0.045);

    // Aura/brilho sutil no chão ao passar o mouse sobre qualquer item pegável!
    const auraCanvas = document.createElement('canvas');
    auraCanvas.width = auraCanvas.height = 128;
    const aCtx = auraCanvas.getContext('2d');
    const aGrad = aCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    aGrad.addColorStop(0.0, 'rgba(255, 224, 172, 0.38)');
    aGrad.addColorStop(0.55, 'rgba(245, 198, 130, 0.24)');
    aGrad.addColorStop(0.76, 'rgba(255, 214, 152, 0.52)');
    aGrad.addColorStop(0.88, 'rgba(240, 180, 105, 0.16)');
    aGrad.addColorStop(1.0, 'rgba(240, 180, 105, 0.0)');
    aCtx.fillStyle = aGrad;
    aCtx.fillRect(0, 0, 128, 128);
    const auraTex = new THREE.CanvasTexture(auraCanvas);

    const hoverAuraMat = new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const hoverAuraMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), hoverAuraMat);
    hoverAuraMesh.rotation.x = -Math.PI / 2;
    hoverAuraMesh.position.set(0, 0.028, 0);
    hoverAuraMesh.visible = false;
    scene.add(hoverAuraMesh);
    let hoverAuraActive = false;
    let hoverAuraScale = 1.0;

    // =========================================================================
    // 3A. ESTOPINS / TROUXAS INCENDIÁRIAS ATIVAS NO CHÃO (Carvão + Trapo)
    // =========================================================================
    const MAX_FLARES = 4;
    const activeFlares = [];
    for (let i = 0; i < MAX_FLARES; i++) {
      const fLight = new THREE.PointLight(0xffb866, 0, 20, 1.45);
      fLight.position.set(0, 0.7, 0);
      scene.add(fLight);

      const fGroup = new THREE.Group();
      fGroup.visible = false;
      scene.add(fGroup);

      const fMats = [];
      const fMeshes = [];
      for (let j = 0; j < 3; j++) {
        const fm = global.PlagueEnv.createFlameMaterial(44.1 + i * 6.3 + j * 2.2);
        fMats.push(fm);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.35, 4, 8).translate(0, 0.55, 0), fm);
        m.rotation.y = (j / 3) * Math.PI;
        fGroup.add(m);
        fMeshes.push(m);
      }

      activeFlares.push({
        active: false,
        x: 0,
        z: 0,
        timer: 0,
        duration: 6.5,
        intensity: 0,
        group: fGroup,
        mats: fMats,
        meshes: fMeshes,
        light: fLight,
      });
    }
    let flareCursor = 0;

    function triggerFlareAt(x, z) {
      const fl = activeFlares[flareCursor];
      flareCursor = (flareCursor + 1) % MAX_FLARES;
      fl.active = true;
      fl.x = x;
      fl.z = z;
      fl.duration = 5.5 + Math.random() * 2.5;
      fl.timer = fl.duration;
      fl.intensity = 1.25;
      fl.group.position.set(x, 0.05, z);
      fl.group.visible = true;
      fl.light.position.set(x, 0.95, z);
      torchApi.emitFlintSparks(x, 0.45, z, true);
    }

    // =========================================================================
    // 3A2. MINI-PIRAS NO CHÃO (Placa de Ferro + Carvão — segundo foco de luz!)
    // =========================================================================
    const MAX_PYRES = 4;
    const miniPyres = [];
    const pyreBowlGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.46, 0.30, 0.24, 10, 3),
      0.016, 0.010, 0.016
    );
    const pyreFlameGeom = new THREE.PlaneGeometry(0.88, 1.30, 4, 8);
    pyreFlameGeom.translate(0, 0.56, 0);

    for (let i = 0; i < MAX_PYRES; i++) {
      const pGroup = new THREE.Group();
      pGroup.visible = false;
      scene.add(pGroup);

      const bowl = new THREE.Mesh(pyreBowlGeom, rustedIronMat);
      bowl.position.y = 0.14;
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      pGroup.add(bowl);

      const coals = new THREE.Mesh(denseCoalGeom, coalFragMat);
      coals.scale.set(1.25, 0.55, 1.25);
      coals.position.y = 0.24;
      pGroup.add(coals);

      const pFlameGroup = new THREE.Group();
      pFlameGroup.position.set(0, 0.24, 0);
      pFlameGroup.visible = false;
      pGroup.add(pFlameGroup);

      const pMats = [];
      const pMeshes = [];
      for (let j = 0; j < 3; j++) {
        const fm = global.PlagueEnv.createFlameMaterial(58.4 + i * 4.9 + j * 2.3);
        pMats.push(fm);
        const m = new THREE.Mesh(pyreFlameGeom, fm);
        m.rotation.y = (j / 3) * Math.PI;
        pFlameGroup.add(m);
        pMeshes.push(m);
      }

      const pLight = new THREE.PointLight(0xffbe74, 0, 19, 1.50);
      pLight.position.set(0, 0.95, 0);
      scene.add(pLight);

      miniPyres.push({
        id: i,
        active: false,
        location: 'inactive', // 'inactive' | 'ground' | 'left' | 'right'
        group: pGroup,
        flameGroup: pFlameGroup,
        flameMats: pMats,
        flameMeshes: pMeshes,
        light: pLight,
        pos: new THREE.Vector3(0, 0, 0),
        fuel: 0, // 0 = apagada, >0 = acesa (pode ser realimentada!)
        intensity: 0,
      });
    }
    let pyreCursor = 0;

    function igniteMiniPyre(mp, bonusFuel) {
      if (!mp || !mp.active || mp.location !== 'ground') return;
      mp.fuel = Math.min(2.2, Math.max(mp.fuel, 0.95) + (bonusFuel || 0));
      torchApi.emitFlintSparks(mp.pos.x, 0.45, mp.pos.z, true);
    }

    function rollFragmentType() {
      const r = Math.random();
      if (r < 0.38) return 'wood';
      if (r < 0.72) return 'coal';
      if (r < 0.87) return 'cloth';
      return 'iron';
    }

    // =========================================================================
    // 3B. TOCHAS FIXAS ALTAS FINCADAS NO CHÃO (fabricadas com Cabo + Tocha Comum!)
    // Mais alta, luz mais fraca porém ilumina mais longe; pode ser carregada SOMENTE apagada!
    // =========================================================================
    const MAX_FIXED_TORCHES = 6;
    const fixedTorches = [];
    const fixedStakeGeom = torchApi.roughenGeometry(
      new THREE.CylinderGeometry(0.064, 0.092, 2.62, 8, 12),
      0.016, 0.008, 0.016
    );
    const fixedWrapGeom = torchApi.roughenGeometry(
      new THREE.DodecahedronGeometry(0.185, 2),
      0.036, 0.028, 0.036
    );
    const fixedFlameGeom = new THREE.PlaneGeometry(0.54, 0.90, 4, 8);
    fixedFlameGeom.translate(0, 0.28, 0);

    for (let i = 0; i < MAX_FIXED_TORCHES; i++) {
      const ftGroup = new THREE.Group();
      ftGroup.visible = false;
      scene.add(ftGroup);

      const stake = new THREE.Mesh(fixedStakeGeom, rackWoodMat);
      stake.position.y = 1.30;
      stake.castShadow = true;
      stake.receiveShadow = true;
      ftGroup.add(stake);

      // Base rústica de apoio no chão (visível quando fincada no chão)
      const baseRing = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2 + i * 0.7;
        const propStone = new THREE.Mesh(coalFragGeom, rustedIronMat);
        propStone.scale.set(0.62, 0.42, 0.62);
        propStone.position.set(Math.cos(ang) * 0.14, 0.05, Math.sin(ang) * 0.14);
        baseRing.add(propStone);
      }
      ftGroup.add(baseRing);

      const ftClothMat = new THREE.MeshStandardMaterial({
        color: 0xb2a18a,
        map: torchApi.clothTex.map,
        bumpMap: torchApi.clothTex.bumpMap,
        bumpScale: 0.065,
        roughness: 0.97,
        metalness: 0.0,
        emissive: new THREE.Color(0x321305),
        emissiveIntensity: 0.0,
      });
      const wrap = new THREE.Mesh(fixedWrapGeom, ftClothMat);
      wrap.scale.set(1.0, 1.38, 1.0);
      wrap.position.y = 2.62;
      wrap.castShadow = true;
      ftGroup.add(wrap);

      const ftFlameGroup = new THREE.Group();
      ftFlameGroup.position.set(0, 2.70, 0);
      ftFlameGroup.visible = false;
      ftGroup.add(ftFlameGroup);

      const ftFlameMats = [];
      const ftFlameMeshes = [];
      for (let f = 0; f < 3; f++) {
        const fm = global.PlagueEnv.createFlameMaterial(31.2 + i * 5.7 + f * 2.1);
        ftFlameMats.push(fm);
        const mesh = new THREE.Mesh(fixedFlameGeom, fm);
        mesh.rotation.y = (f / 3) * Math.PI + 0.25;
        ftFlameGroup.add(mesh);
        ftFlameMeshes.push(mesh);
      }

      // Luz mais fraca que a tocha comum, porém ilumina bem mais longe (decay menor + distance maior)!
      const ftLight = new THREE.PointLight(0xffc982, 0, 28, 1.24);
      ftLight.position.set(0, 2.88, 0);
      scene.add(ftLight);

      fixedTorches.push({
        id: i,
        active: false,
        tier: 1, // 1 = comum, 2 = melhorada com Pano Grosso (dura ~1.85x mais!)
        location: 'inactive', // 'inactive' | 'ground' | 'left' | 'right'
        group: ftGroup,
        baseRing,
        wrap,
        clothMat: ftClothMat,
        flameGroup: ftFlameGroup,
        flameMats: ftFlameMats,
        flameMeshes: ftFlameMeshes,
        light: ftLight,
        pos: new THREE.Vector3(0, 0, 0),
        groundRotY: 0,
        burnState: 'out', // 'burning' | 'dying' | 'out'
        burnTimer: 0,
        dyingTimer: 0,
        dyingDuration: 8.0,
        intensity: 0.0,
      });
    }
    let fixedTorchCursor = 0;

    function igniteFixedTorch(ft) {
      if (!ft || !ft.active || ft.location !== 'ground') return;
      ft.burnState = 'burning';
      const tierMult = ft.tier >= 2 ? 1.85 : 1.0;
      ft.burnTimer = (42.0 + Math.random() * 32.0) * tierMult;
      ft.dyingDuration = (6.5 + Math.random() * 5.5) * (ft.tier >= 2 ? 1.4 : 1.0);
      ft.dyingTimer = ft.dyingDuration;
      torchApi.emitFlintSparks(ft.pos.x, 2.72, ft.pos.z, true);
    }

    const MAX_FRAGMENTS = 16;
    const fragments = [];
    for (let i = 0; i < MAX_FRAGMENTS; i++) {
      const type = i % 2 === 0 ? 'wood' : 'coal';
      const mesh = new THREE.Group();
      mesh.visible = false;
      scene.add(mesh);

      fragments.push({
        id: i,
        type, // 'wood' | 'coal' | ...
        mesh,
        location: 'inactive', // 'inactive' | 'ground' | 'left' | 'right' | 'thrown' | 'to_chest' | 'to_brazier' | 'entering'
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
        stickLife: 13.0, // durabilidade da Vara com Carne antes de quebrar e soltar a carne no chão!
        age: 0,
      });
    }

    function addPart(parent, geom, mat, px, py, pz, rx, ry, rz, sx, sy, sz) {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(px || 0, py || 0, pz || 0);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sx !== undefined) m.scale.set(sx, sy !== undefined ? sy : sx, sz !== undefined ? sz : sx);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

    function applyFragmentVisual(f, type, potency) {
      f.type = type;
      f.potency = potency;
      // Limpa o modelo composto anterior
      while (f.mesh.children.length > 0) {
        f.mesh.remove(f.mesh.children[0]);
      }

      if (type === 'wood') {
        // 2 torinhas de lenha cruzadas com pontas cortadas claras (inconfundível!)
        addPart(f.mesh, woodFragGeom, woodFragMat, 0, 0.03, 0, 0, 0.22, 0, 1.08, 1.05, 1.05);
        addPart(f.mesh, woodFragGeom, woodFragMat, 0.02, 0.07, 0.03, 0.12, -0.52, 0.08, 0.88, 0.90, 0.90);
        addPart(f.mesh, smallCapGeom, woodCutMat, 0.29, 0.03, -0.06, 0, 0.22, 0, 1.0, 1.0, 1.0);
        addPart(f.mesh, smallCapGeom, woodCutMat, -0.29, 0.03, 0.06, 0, 0.22, 0, 0.9, 0.9, 0.9);
      } else if (type === 'coal') {
        // Aglomerado de 3 pedras facetadas pretas com micro-brasa fosca no núcleo
        addPart(f.mesh, coalFragGeom, coalFragMat, 0, 0.04, 0, 0.2, 0.5, 0.1, 1.12, 0.88, 1.08);
        addPart(f.mesh, coalFragGeom, coalEmberMat, 0.14, 0.02, 0.09, 0.8, 1.1, 0.4, 0.72, 0.65, 0.72);
        addPart(f.mesh, coalFragGeom, coalFragMat, -0.12, 0.02, -0.08, 0.4, 2.0, 0.3, 0.66, 0.60, 0.68);
      } else if (type === 'cloth') {
        // Tecido rasgado bege-estopa em 2 camadas dobradas + tira pendente (alto contraste no piso!)
        addPart(f.mesh, clothFragGeom, clothFragMat, 0, 0.02, 0, 0, 0.18, 0.05, 1.15, 0.95, 1.12);
        addPart(f.mesh, clothFragGeom, clothFragMat, 0.05, 0.065, -0.02, 0.06, -0.35, -0.08, 0.82, 0.85, 0.78);
        addPart(f.mesh, clothFragGeom, clothFragMat, -0.22, 0.015, 0.10, 0, 0.65, 0, 0.55, 0.45, 0.32);
      } else if (type === 'iron') {
        // Sucata metálica em formato de L (cantoneira) com ferrugem e rebites!
        addPart(f.mesh, ironFragGeom, ironFragMat, 0, 0.03, 0, 0, 0.1, 0, 1.15, 1.1, 1.05);
        addPart(f.mesh, ironFragGeom, ironFragMat, 0.16, 0.04, 0.16, 0, Math.PI / 2 + 0.12, 0, 0.75, 1.05, 0.95);
        addPart(f.mesh, ironFragGeom, rustSpotMat, -0.04, 0.055, 0.01, 0, 0.1, 0, 0.42, 0.45, 0.55);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, -0.16, 0.06, 0.02, 0, 0, 0, 1.1);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, 0.16, 0.06, 0.22, 0, 0, 0, 1.1);
      } else if (type === 'pole') {
        // Haste longa com 2 anéis de corda amarrados nas pontas
        addPart(f.mesh, poleFragGeom, woodFragMat, 0, 0.05, 0, 0, 0, 0, 1.05, 1.05, 1.05);
        addPart(f.mesh, poleRingGeom, ropeMat, -0.45, 0.05, 0, 0, Math.PI / 2, 0, 1.0);
        addPart(f.mesh, poleRingGeom, ropeMat, 0.45, 0.05, 0, 0, Math.PI / 2, 0, 1.0);
      } else if (type === 'plank') {
        // Prancha larga de madeira com 2 travessas/pregos enferrujados
        addPart(f.mesh, plankGeom, woodFragMat, 0, 0.04, 0, 0, 0, 0, 1.08, 1.0, 1.08);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, -0.38, 0.075, -0.09, 0, 0, 0, 1.0);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, -0.38, 0.075, 0.09, 0, 0, 0, 1.0);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, 0.38, 0.075, -0.09, 0, 0, 0, 1.0);
        addPart(f.mesh, smallRivetGeom, rustedIronMat, 0.38, 0.075, 0.09, 0, 0, 0, 1.0);
      } else if (type === 'iron_plate') {
        // Chapa larga de ferro com 4 rebites nos cantos e mancha de ferrugem
        addPart(f.mesh, ironPlateGeom, ironFragMat, 0, 0.04, 0, 0, 0, 0, 1.1, 1.0, 1.1);
        addPart(f.mesh, ironPlateGeom, rustSpotMat, 0.04, 0.065, -0.02, 0, 0.2, 0, 0.45, 0.35, 0.45);
        for (let sx = -1; sx <= 1; sx += 2) {
          for (let sz = -1; sz <= 1; sz += 2) {
            addPart(f.mesh, smallRivetGeom, rustedIronMat, sx * 0.23, 0.078, sz * 0.16, 0, 0, 0, 1.15);
          }
        }
      } else if (type === 'thick_cloth') {
        // Rolo grosso de pano amarrado com 2 voltas de corda
        addPart(f.mesh, thickClothGeom, clothFragMat, 0, 0.12, 0, 0, 0, 0, 1.1, 1.1, 1.1);
        addPart(f.mesh, cordRingGeom, ropeMat, -0.10, 0.12, 0, 0, Math.PI / 2, 0, 1.15);
        addPart(f.mesh, cordRingGeom, ropeMat, 0.10, 0.12, 0, 0, Math.PI / 2, 0, 1.15);
      } else if (type === 'dense_coal') {
        // Bloco grande compacto de carvão com fissuras de brasa profunda
        addPart(f.mesh, denseCoalGeom, coalFragMat, 0, 0.11, 0, 0.2, 0.4, 0.1, 1.12, 0.92, 1.12);
        addPart(f.mesh, denseCoalGeom, coalEmberMat, 0.08, 0.09, 0.06, 0.7, 1.2, 0.3, 0.72, 0.65, 0.72);
      } else if (type === 'flare_bundle') {
        // Trouxa redonda amarrada em cruz + pavio com brasa viva na ponta!
        addPart(f.mesh, flareBundleGeom, flareBundleMat, 0, 0.12, 0, 0, 0, 0, 1.12);
        addPart(f.mesh, cordRingGeom, ropeMat, 0, 0.12, 0, Math.PI / 2, 0, 0, 1.32);
        addPart(f.mesh, cordRingGeom, ropeMat, 0, 0.12, 0, 0, Math.PI / 2, 0, 1.32);
        addPart(f.mesh, smallCapGeom, emberTipMat, 0.02, 0.30, 0, 0, 0, Math.PI / 2, 0.95);
      } else if (type === 'meat_stick') {
        // Haste longa de madeira com pedaço irregular de carne crua escura espetado na ponta!
        addPart(f.mesh, poleFragGeom, woodFragMat, 0.56, 0.0, 0, 0, 0, 0, 1.0);
        addPart(f.mesh, meatChunkGeom, meatStickMat, 1.18, 0.0, 0, 0.3, 0.5, 0.2, 1.28, 0.98, 1.08);
        f.stickLife = 16.0 + Math.random() * 6.0;
        f.stickMaxLife = f.stickLife;
      } else {
        addPart(f.mesh, ironFragGeom, ironFragMat, 0, 0.03, 0);
      }

      const fixedScale =
        type === 'pole' || type === 'iron_plate' || type === 'plank' ||
        type === 'thick_cloth' || type === 'dense_coal' || type === 'flare_bundle' ||
        type === 'meat_stick';
      const sc = fixedScale ? 1.0 : (0.85 + (potency - 0.60) * 0.56);
      f.mesh.scale.set(sc, sc, sc);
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
        applyFragmentVisual(slot, rollFragmentType(), potency);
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
      fixedTorches,
      activeFlares,
      miniPyres,

      getChestLevel() {
        return chestLevel;
      },

      // Nível 0 -> 1: Madeira + Ferro (6 -> 9 slots)
      // Nível 1 -> 2: Tábua + Placa de Ferro (9 -> 12 slots)
      canUpgradeChest(requiredCurrentLevel) {
        if (typeof requiredCurrentLevel === 'number') {
          return chestLevel === requiredCurrentLevel;
        }
        return chestLevel < 2;
      },

      upgradeChest() {
        if (chestLevel >= 2) return false;
        chestLevel++;
        chestSlots.push(null, null, null);
        chestUpgradeTier1.visible = chestLevel >= 1;
        chestUpgradeTier2.visible = chestLevel >= 2;
        chestUpgradePop = 1.0;
        torchApi.emitFlintSparks(chestPos.x, 0.85, chestPos.z, true);
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
        return true;
      },

      // Melhora uma Tocha Fixa apagada na mão com Pano Grosso (mesma luz, duração ~1.85x maior!)
      upgradeFixedTorch(ft) {
        if (!ft || !ft.active || ft.tier >= 2) return false;
        ft.tier = 2;
        if (ft.wrap) ft.wrap.scale.set(1.28, 1.56, 1.28);
        torchApi.emitFlintSparks(ft.pos.x, 1.55, ft.pos.z, false);
        return true;
      },

      // Mini-Pira (Placa de Ferro + Carvão): nasce na mão e pousa baixa no chão ao soltar!
      createMiniPyreInHand(hand, x, z) {
        if (hand !== 'left' && hand !== 'right') return null;
        let mp = null;
        for (let i = 0; i < miniPyres.length; i++) {
          if (!miniPyres[i].active) { mp = miniPyres[i]; break; }
        }
        if (!mp) {
          mp = miniPyres[pyreCursor];
          pyreCursor = (pyreCursor + 1) % MAX_PYRES;
        }
        mp.active = true;
        mp.location = hand;
        mp.fuel = 0;
        mp.intensity = 0;
        mp.light.intensity = 0;
        mp.pos.set(typeof x === 'number' ? x : 0, 1.48, typeof z === 'number' ? z : 0);
        mp.group.visible = true;
        mp.flameGroup.visible = false;
        torchApi.emitFlintSparks(mp.pos.x, 1.50, mp.pos.z, false);
        return mp;
      },

      getHeldMiniPyre(hand) {
        for (let i = 0; i < miniPyres.length; i++) {
          if (miniPyres[i].active && miniPyres[i].location === hand) return miniPyres[i];
        }
        return null;
      },

      plantMiniPyreFromHand(mp, x, z) {
        if (!mp || !mp.active) return false;
        mp.location = 'ground';
        mp.pos.set(x, 0, z);
        mp.group.position.set(x, 0, z);
        mp.group.rotation.set(0, Math.random() * Math.PI * 2, 0);
        mp.light.position.set(x, 0.95, z);
        torchApi.emitFlintSparks(x, 0.28, z, false);
        return true;
      },

      hitTestGroundMiniPyre(worldX, worldZ) {
        for (let i = 0; i < miniPyres.length; i++) {
          const mp = miniPyres[i];
          if (!mp.active || mp.location !== 'ground') continue;
          if (Math.hypot(worldX - mp.pos.x, worldZ - mp.pos.z) < 1.15) return mp;
        }
        return null;
      },

      feedMiniPyre(mp, fragType, potency) {
        if (!mp || !mp.active || mp.location !== 'ground') return false;
        const p = potency || 1.0;
        const add = fragType === 'dense_coal' ? 1.35 * p : (fragType === 'coal' ? 0.72 * p : 0.55 * p);
        igniteMiniPyre(mp, add);
        return true;
      },

      // Aura sutil no chão sob o item que está sob o ponteiro do mouse!
      setHoverHighlight(x, z, scale) {
        hoverAuraActive = true;
        hoverAuraScale = scale || 1.0;
        hoverAuraMesh.position.set(x, 0.028, z);
        hoverAuraMesh.visible = true;
      },

      clearHoverHighlight() {
        hoverAuraActive = false;
      },

      // Cria um fragmento fabricado (ex: Cabo = Madeira + Madeira) direto em uma das mãos!
      spawnCraftedFragmentInHand(type, hand, x, z) {
        if (hand !== 'left' && hand !== 'right') return null;
        let slot = findInactiveFragmentSlot();
        if (!slot) {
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
        applyFragmentVisual(slot, type, 1.0);
        slot.location = hand;
        slot.pos.set(typeof x === 'number' ? x : 0, 1.52, typeof z === 'number' ? z : 0);
        slot.vel.set(0, 0, 0);
        slot.mesh.position.copy(slot.pos);
        slot.mesh.visible = true;
        torchApi.emitFlintSparks(slot.pos.x, 1.52, slot.pos.z, false);
        return slot;
      },

      // Cria uma Tocha Fixa (Cabo + Tocha Comum) apagada já em uma das mãos para transportar!
      createFixedTorchInHand(hand, x, z) {
        if (hand !== 'left' && hand !== 'right') return null;
        let ft = null;
        for (let i = 0; i < fixedTorches.length; i++) {
          if (!fixedTorches[i].active) { ft = fixedTorches[i]; break; }
        }
        if (!ft) {
          ft = fixedTorches[fixedTorchCursor];
          fixedTorchCursor = (fixedTorchCursor + 1) % MAX_FIXED_TORCHES;
        }
        ft.active = true;
        ft.location = hand;
        ft.burnState = 'out';
        ft.burnTimer = 0;
        ft.dyingTimer = 0;
        ft.intensity = 0;
        ft.light.intensity = 0;
        ft.pos.set(typeof x === 'number' ? x : 0, 1.48, typeof z === 'number' ? z : 0);
        ft.group.visible = true;
        ft.baseRing.visible = false;
        torchApi.emitFlintSparks(ft.pos.x, 1.50, ft.pos.z, false);
        return ft;
      },

      getHeldFixedTorch(hand) {
        for (let i = 0; i < fixedTorches.length; i++) {
          if (fixedTorches[i].active && fixedTorches[i].location === hand) return fixedTorches[i];
        }
        return null;
      },

      // Soltar a Tocha Fixa da mão -> finca verticalmente no chão naquele ponto!
      plantFixedTorchFromHand(ft, x, z) {
        if (!ft || !ft.active) return false;
        ft.location = 'ground';
        ft.pos.set(x, 0, z);
        ft.groundRotY = Math.random() * Math.PI * 2;
        ft.group.position.set(x, 0, z);
        ft.group.rotation.set(0, ft.groundRotY, 0);
        ft.baseRing.visible = true;
        ft.light.position.set(x, 2.88, z);
        torchApi.emitFlintSparks(x, 0.35, z, false);
        return true;
      },

      // Quando uma Tocha Fixa apagada na mão encosta nos ratos, ela cai no chão ali mesmo!
      knockFixedTorchOutOfHand(ft) {
        if (!ft || !ft.active || (ft.location !== 'left' && ft.location !== 'right')) return false;
        return this.plantFixedTorchFromHand(ft, ft.pos.x, ft.pos.z);
      },

      // Só permite pegar e mover a Tocha Fixa se ela estiver APAGADA ('out')!
      hitTestGroundFixedTorch(worldX, worldZ) {
        let best = null;
        let bestDist = 1.05;
        for (let i = 0; i < fixedTorches.length; i++) {
          const ft = fixedTorches[i];
          if (!ft.active || ft.location !== 'ground' || ft.burnState !== 'out') continue;
          const d = Math.hypot(worldX - ft.pos.x, worldZ - ft.pos.z);
          if (d < bestDist) { bestDist = d; best = ft; }
        }
        return best;
      },

      pickUpFixedTorch(ft, hand) {
        if (!ft || !ft.active || ft.location !== 'ground' || ft.burnState !== 'out') return false;
        if (hand !== 'left' && hand !== 'right') return false;
        ft.location = hand;
        ft.baseRing.visible = false;
        ft.pos.y = 1.48;
        return true;
      },

      // Finca uma Tocha Fixa direto no chão (usado em modo ?demoCraft)
      placeFixedTorch(x, z, startLit) {
        const ft = fixedTorches[fixedTorchCursor];
        fixedTorchCursor = (fixedTorchCursor + 1) % MAX_FIXED_TORCHES;
        ft.active = true;
        ft.location = 'ground';
        ft.pos.set(x, 0, z);
        ft.groundRotY = Math.random() * Math.PI * 2;
        ft.group.position.set(x, 0, z);
        ft.group.rotation.set(0, ft.groundRotY, 0);
        ft.group.visible = true;
        ft.baseRing.visible = true;
        ft.light.position.set(x, 2.88, z);
        if (startLit) {
          igniteFixedTorch(ft);
        } else {
          ft.burnState = 'out';
          ft.burnTimer = 0;
          ft.dyingTimer = 0;
          ft.intensity = 0;
        }
        return ft;
      },

      // Helpers de Debug para testes rápidos
      debugSpawnNearBrazier(type) {
        let slot = findInactiveFragmentSlot();
        if (!slot) {
          slot = fragments[Math.floor(Math.random() * fragments.length)];
        }
        const ang = Math.random() * Math.PI * 2;
        const dist = 2.6 + Math.random() * 1.1;
        applyFragmentVisual(slot, type, 0.85 + Math.random() * 0.45);
        slot.location = 'ground';
        slot.pos.set(bx + Math.cos(ang) * dist, type === 'coal' ? 0.11 : 0.07, bz + Math.sin(ang) * dist);
        slot.vel.set(0, 0, 0);
        slot.rotY = Math.random() * Math.PI * 2;
        slot.dragTimer = 0;
        slot.dragCooldown = 4.0;
        slot.mesh.position.copy(slot.pos);
        slot.mesh.rotation.set(0.08, slot.rotY, 0.05);
        slot.mesh.visible = true;
        return slot;
      },

      debugForceBorderSpawn(brazierRad) {
        return trySpawnEnteringFragment(brazierRad || 4.5);
      },

      debugFillChest() {
        const pool = ['wood', 'coal', 'cloth', 'iron', 'pole'];
        for (let i = 0; i < chestSlots.length; i++) {
          chestSlots[i] = {
            type: pool[i % pool.length],
            potency: 0.75 + Math.random() * 0.65,
          };
        }
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
      },

      // Consome dois fragmentos das mãos ao completar um crafting LMB + RMB
      consumeFragment(f) {
        if (!f) return;
        f.location = 'inactive';
        f.mesh.visible = false;
      },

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

      // Devolve um fragmento da mão diretamente para um slot vazio da janela do baú!
      putFragmentInChestSlot(f, slotIdx) {
        if (!f || slotIdx < 0 || slotIdx >= chestSlots.length || chestSlots[slotIdx]) return false;
        chestSlots[slotIdx] = { type: f.type, potency: f.potency };
        f.location = 'inactive';
        f.mesh.visible = false;
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
        return true;
      },

      // Troca um fragmento da mão pelo item que já está em um slot ocupado da janela do baú!
      swapFragmentWithChestSlot(f, slotIdx, hand) {
        if (!f || slotIdx < 0 || slotIdx >= chestSlots.length || !chestSlots[slotIdx]) return false;
        const prevSlot = chestSlots[slotIdx];
        chestSlots[slotIdx] = { type: f.type, potency: f.potency };
        applyFragmentVisual(f, prevSlot.type, prevSlot.potency);
        f.location = hand;
        if (onChestChangeCb) onChestChangeCb(chestSlots, chestUiOpen);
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
      // Itens metálicos/ferramentas não queimam.
      isCombustibleFragment(type) {
        return type === 'wood' || type === 'coal' || type === 'cloth' || type === 'dense_coal' || type === 'thick_cloth' || type === 'plank' || type === 'pole';
      },

      dropFragmentIntoBrazier(f) {
        if (!f || !this.isCombustibleFragment(f.type)) return false;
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

      // Finca a Vara com Carne verticalmente no chão (atrai os ratos e desgasta a base até quebrar!)
      plantMeatStickFromHand(f, x, z) {
        if (!f || f.type !== 'meat_stick') return false;
        f.location = 'planted_stick';
        f.pos.set(x, 0.0, z);
        f.vel.set(0, 0, 0);
        f.rotY = Math.random() * Math.PI * 2;
        f.mesh.position.set(x, 0.0, z);
        f.mesh.rotation.set(0, f.rotY, Math.PI / 2);
        f.mesh.visible = true;
        torchApi.emitFlintSparks(x, 0.28, z, false);
        return true;
      },

      hitTestGroundFragment(worldX, worldZ) {
        let best = null;
        let bestDist = 1.08;
        for (let i = 0; i < fragments.length; i++) {
          const f = fragments[i];
          if (f.location !== 'ground' && f.location !== 'entering' && f.location !== 'planted_stick') continue;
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

      // Quando qualquer fragmento na mão encosta nos ratos, é derrubado imediatamente no chão!
      // Se for uma Vara com Carne ('meat_stick'), ao cair no chão os ratos já atacam e consomem a carne!
      knockFragmentOutOfHand(f) {
        if (!f || (f.location !== 'left' && f.location !== 'right')) return false;
        if (f.type === 'meat_stick') {
          if (baitApi) baitApi.throwMeat(f.pos.x, f.pos.z);
          torchApi.emitFlintSparks(f.pos.x, 0.55, f.pos.z, false);
          f.location = 'inactive';
          f.mesh.visible = false;
          return true;
        }
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.0 + Math.random() * 0.9;
        this.releaseFragment(f, Math.cos(ang) * spd, 0.85, Math.sin(ang) * spd);
        return true;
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

      update(dt, time, params, cursorPos, handsBusyCount, brazier, craftingProgress) {
        // 0. Pulso suave da aura de hover no item sob o ponteiro
        if (hoverAuraActive) {
          const pulse = 0.94 + 0.08 * Math.sin(time * 6.2);
          hoverAuraMesh.scale.set(hoverAuraScale * pulse, hoverAuraScale * pulse, 1);
          hoverAuraMat.opacity += (0.58 - hoverAuraMat.opacity) * Math.min(1.0, dt * 14.0);
        } else if (hoverAuraMesh.visible) {
          hoverAuraMat.opacity = Math.max(0, hoverAuraMat.opacity - dt * 6.0);
          if (hoverAuraMat.opacity <= 0.01) {
            hoverAuraMesh.visible = false;
          }
        }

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

        // 2B. Animação da tampa do baú, escala de upgrade e sequência de depósito de fragmento
        const baseChestScale = 1.0 + chestLevel * 0.11;
        if (chestUpgradePop > 0) {
          chestUpgradePop = Math.max(0, chestUpgradePop - dt * 2.8);
          const bounce = 1.0 + Math.sin(chestUpgradePop * Math.PI * 2.5) * 0.14 * chestUpgradePop;
          chestGroup.scale.set(baseChestScale * bounce, baseChestScale * (2.0 - bounce), baseChestScale * bounce);
        } else {
          chestGroup.scale.set(baseChestScale, baseChestScale, baseChestScale);
        }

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

        // 2C. Atualização das Tochas Fixas (na mão apagada OU fincadas no chão!)
        const rScale = (params && params.torchRadiusScale) ? params.torchRadiusScale : 1.0;
        const heldTorches = torchApi.torches || [];
        const handAnchor = torchApi.handAnchor || cursorPos;
        const camR = torchApi.camRight || { x: 0.85, z: -0.53 };
        const ftSideOff = 0.64;
        const ftFollow = 1.0 - Math.exp(-15.0 * dt);

        for (let i = 0; i < fixedTorches.length; i++) {
          const ft = fixedTorches[i];
          if (!ft.active) continue;

          if (ft.location === 'left' || ft.location === 'right') {
            // Oculta o mesh 3D enquanto estiver na camada de interface do baú (aparece acima da janela via overlay!)
            ft.group.visible = !chestUiOpen;
            if (handAnchor && params && params.interactiveMouse) {
              const sign = ft.location === 'left' ? -1 : 1;
              const tx = handAnchor.x + camR.x * sign * ftSideOff;
              const tz = handAnchor.z + camR.z * sign * ftSideOff;
              ft.pos.x += (tx - ft.pos.x) * ftFollow;
              ft.pos.z += (tz - ft.pos.z) * ftFollow;
              ft.pos.y += (1.50 - ft.pos.y) * ftFollow;
              ft.group.position.set(ft.pos.x, ft.pos.y - 0.85, ft.pos.z);
              ft.group.rotation.set(0.52, sign * 0.25, sign * -0.92);
            }
            ft.intensity = 0;
            ft.light.intensity = 0;
            ft.flameGroup.visible = false;
            ft.clothMat.emissiveIntensity = 0;
            continue;
          }

          // Fincada no chão: passar uma tocha portátil acesa perto dela acende/reabastece!
          for (let ti = 0; ti < heldTorches.length; ti++) {
            const ht = heldTorches[ti];
            if ((ht.location === 'left' || ht.location === 'right') && ht.burnState !== 'out') {
              const d = Math.hypot(ht.pos.x - ft.pos.x, ht.pos.z - ft.pos.z);
              if (d < 1.85 && (ft.burnState !== 'burning' || ft.burnTimer < 25.0)) {
                igniteFixedTorch(ft);
              }
            }
          }

          if (!params || !params.debugInfiniteTorches) {
            if (ft.burnState === 'burning') {
              ft.burnTimer -= dt;
              if (ft.burnTimer <= 0) {
                ft.burnState = 'dying';
                ft.burnTimer = 0;
              }
            } else if (ft.burnState === 'dying') {
              ft.dyingTimer -= dt;
              if (ft.dyingTimer <= 0) {
                ft.burnState = 'out';
                ft.dyingTimer = 0;
              }
            }
          }

          let strength = 0;
          if (ft.burnState === 'burning') {
            strength = 1.0 + Math.sin(time * 9.2 + ft.id * 2.7) * 0.07 + Math.sin(time * 17.5 + ft.id) * 0.04;
          } else if (ft.burnState === 'dying') {
            const ratio = Math.max(0.05, ft.dyingTimer / Math.max(0.1, ft.dyingDuration));
            const sputter = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * 21.0 + ft.id * 3.1), 1.4);
            strength = Math.max(0.08, (0.28 + 0.42 * ratio) * sputter);
          }

          ft.intensity = strength;
          ft.clothMat.emissiveIntensity = strength > 0.02 ? (0.05 + strength * 0.14) : 0.0;
          ft.flameGroup.visible = strength > 0.02;
          const fScale = 0.22 + strength * 0.72;
          for (let f = 0; f < ft.flameMats.length; f++) {
            ft.flameMats[f].uniforms.uTime.value = time;
            ft.flameMats[f].uniforms.uIntensity.value = Math.min(1.0, strength);
            ft.flameMeshes[f].scale.set(fScale, fScale, fScale);
          }
          // Luz mais fraca que a tocha comum, porém ilumina bem mais longe!
          ft.light.position.set(ft.pos.x, 2.88, ft.pos.z);
          ft.light.intensity = strength * 16.5 * (0.82 + 0.18 * rScale);
          ft.light.distance = (27.5 * rScale) * (0.50 + 0.50 * Math.min(1.0, strength));
        }

        // 2D. Atualização dos Estopins / Trouxas Incendiárias ativas no chão
        for (let i = 0; i < activeFlares.length; i++) {
          const fl = activeFlares[i];
          if (!fl.active) continue;
          fl.timer -= dt;
          if (fl.timer <= 0) {
            fl.active = false;
            fl.intensity = 0;
            fl.light.intensity = 0;
            fl.group.visible = false;
            continue;
          }
          const lifeK = Math.min(1.0, fl.timer / 1.4);
          const flick = 1.0 + Math.sin(time * 16.0 + i * 3.1) * 0.12;
          fl.intensity = lifeK * 1.25 * flick;
          fl.light.intensity = fl.intensity * 34.0;
          fl.light.distance = 22.0 * (0.45 + 0.55 * lifeK);
          const sc = 0.4 + 0.85 * lifeK;
          for (let j = 0; j < fl.mats.length; j++) {
            fl.mats[j].uniforms.uTime.value = time;
            fl.mats[j].uniforms.uIntensity.value = Math.min(1.2, fl.intensity);
            fl.meshes[j].scale.set(sc, sc, sc);
          }
        }

        // 2E. Atualização das Mini-Piras (na mão ou baixas no chão afastando ratos!)
        for (let i = 0; i < miniPyres.length; i++) {
          const mp = miniPyres[i];
          if (!mp.active) continue;
          if (mp.location === 'left' || mp.location === 'right') {
            mp.group.visible = !chestUiOpen;
            if (handAnchor && params && params.interactiveMouse) {
              const sign = mp.location === 'left' ? -1 : 1;
              const tx = handAnchor.x + camR.x * sign * ftSideOff;
              const tz = handAnchor.z + camR.z * sign * ftSideOff;
              mp.pos.x += (tx - mp.pos.x) * ftFollow;
              mp.pos.z += (tz - mp.pos.z) * ftFollow;
              mp.pos.y += (1.46 - mp.pos.y) * ftFollow;
              mp.group.position.copy(mp.pos);
            }
            mp.intensity = 0;
            mp.light.intensity = 0;
            mp.flameGroup.visible = false;
            continue;
          }

          // Passar tocha portátil acesa perto da Mini-Pira acende ela!
          for (let ti = 0; ti < heldTorches.length; ti++) {
            const ht = heldTorches[ti];
            if ((ht.location === 'left' || ht.location === 'right') && ht.burnState !== 'out') {
              if (Math.hypot(ht.pos.x - mp.pos.x, ht.pos.z - mp.pos.z) < 1.85 && mp.fuel < 0.45) {
                igniteMiniPyre(mp, 0);
              }
            }
          }

          if (mp.fuel > 0 && (!params || !params.debugInfiniteBrazier)) {
            mp.fuel = Math.max(0, mp.fuel - dt * 0.022);
          }
          const lit = mp.fuel > 0.02;
          const flick = 1.0 + Math.sin(time * 10.5 + mp.id * 2.1) * 0.08;
          const lvl = lit ? Math.min(1.3, 0.30 + mp.fuel * 0.72) * flick : 0;
          mp.intensity = lvl;
          mp.flameGroup.visible = lit;
          mp.light.position.set(mp.pos.x, 0.95, mp.pos.z);
          mp.light.intensity = lvl * 30.0;
          mp.light.distance = 19.5 * (0.45 + 0.55 * Math.min(1.0, lvl));
          const psc = 0.35 + 0.70 * Math.min(1.2, lvl);
          for (let j = 0; j < mp.flameMats.length; j++) {
            mp.flameMats[j].uniforms.uTime.value = time;
            mp.flameMats[j].uniforms.uIntensity.value = Math.min(1.15, lvl);
            mp.flameMeshes[j].scale.set(psc, psc, psc);
          }
        }

        // 3. Atualização física dos fragmentos (à esq./dir. do ponteiro na tela, SEMPRE acima do braseiro!)
        const craftP = Math.max(0, Math.min(1, craftingProgress || 0));
        // Durante o crafting (LMB + RMB), os dois materiais se aproximam fisicamente do centro!
        const sideOffset = 0.62 * (1.0 - craftP * 0.82);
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
              if (brazier && f.type !== 'iron' && f.type !== 'iron_plate' && f.type !== 'hook_pole') {
                const fuelType =
                  f.type === 'dense_coal' ? 'dense_coal' :
                  (f.type === 'coal' ? 'coal' : 'wood');
                const fuelPot =
                  f.type === 'cloth' ? f.potency * 0.55 :
                  (f.type === 'thick_cloth' ? f.potency * 0.95 :
                  (f.type === 'plank' ? f.potency * 1.65 :
                  (f.type === 'pole' ? f.potency * 1.25 : f.potency)));
                brazier.feedFuel(fuelType, fuelPot);
                torchApi.emitFlintSparks(bx, 1.18, bz, brazier.state === 'lit');
              }
              f.location = 'inactive';
              f.mesh.visible = false;
            }
            continue;
          }

          if (f.location === 'planted_stick') {
            // Vara com Carne fincada no chão: balança e inclina conforme a base vai se desgastando pelos ratos!
            const maxL = f.stickMaxLife || 18.0;
            const wear = Math.max(0, Math.min(1, 1.0 - f.stickLife / maxL));
            const wobble = Math.sin(time * (6.0 + wear * 16.0) + f.id) * (0.04 + wear * 0.22);
            const lean = wear * 0.42;
            f.mesh.visible = true;
            f.mesh.position.set(f.pos.x, 0.0, f.pos.z);
            f.mesh.rotation.set(wobble * 0.6, f.rotY, Math.PI / 2 - lean + wobble);
            if (f.stickLife <= 0) {
              // Quebrou! A carne cai no chão ali mesmo para os ratos devorarem!
              if (baitApi) baitApi.throwMeat(f.pos.x, f.pos.z);
              torchApi.emitFlintSparks(f.pos.x, 0.45, f.pos.z, false);
              f.location = 'inactive';
              f.mesh.visible = false;
            }
            continue;
          }

          if (f.location === 'left' || f.location === 'right') {
            // Oculta o mesh 3D enquanto estiver na camada de interface do baú (aparece acima da janela via overlay!)
            f.mesh.visible = !chestUiOpen;
            if (handAnchor && params && params.interactiveMouse) {
              const sign = f.location === 'left' ? -1 : 1;
              const tx = handAnchor.x + camR.x * sign * sideOffset;
              const tz = handAnchor.z + camR.z * sign * sideOffset;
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

            // Se arremessou/soltou um Estopim ('flare_bundle') e tocou o chão -> explode numa clareira brilhante temporária!
            const restY = f.type === 'coal' || f.type === 'dense_coal' ? 0.11 : 0.07;
            if (f.type === 'flare_bundle' && f.pos.y <= restY + 0.08) {
              triggerFlareAt(f.pos.x, f.pos.z);
              f.location = 'inactive';
              f.mesh.visible = false;
              continue;
            }

            // Se cair direto dentro do braseiro -> alimenta imediatamente o fogo (exceto itens metálicos!)
            if (brazier && f.type !== 'iron' && f.type !== 'iron_plate' && f.type !== 'hook_pole') {
              const dB = Math.hypot(f.pos.x - bx, f.pos.z - bz);
              if (dB < 1.38 && f.pos.y <= 1.25) {
                const fuelType =
                  f.type === 'dense_coal' ? 'dense_coal' :
                  (f.type === 'coal' ? 'coal' : 'wood');
                const fuelPot = f.type === 'cloth' ? f.potency * 0.55 : f.potency;
                brazier.feedFuel(fuelType, fuelPot);
                torchApi.emitFlintSparks(bx, 1.15, bz, true);
                f.location = 'inactive';
                f.mesh.visible = false;
                continue;
              }
            }

            // Se cair sobre uma Mini-Pira no chão -> alimenta a Mini-Pira!
            if (f.type === 'wood' || f.type === 'coal' || f.type === 'dense_coal' || f.type === 'plank') {
              for (let mpI = 0; mpI < miniPyres.length; mpI++) {
                const mp = miniPyres[mpI];
                if (!mp.active || mp.location !== 'ground') continue;
                if (Math.hypot(f.pos.x - mp.pos.x, f.pos.z - mp.pos.z) < 1.05 && f.pos.y <= 0.65) {
                  const add = f.type === 'dense_coal' ? 1.35 : (f.type === 'coal' ? 0.72 : 0.55);
                  igniteMiniPyre(mp, add * f.potency);
                  f.location = 'inactive';
                  f.mesh.visible = false;
                  break;
                }
              }
              if (f.location === 'inactive') continue;
            }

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
