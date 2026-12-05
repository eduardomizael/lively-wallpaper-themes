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

    const MAX_FRAGMENTS = 12;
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
        location: 'inactive', // 'inactive' | 'ground' | 'left' | 'right' | 'thrown'
        potency: 1.0, // sorteado em range variável (0.60 .. 1.45)
        pos: new THREE.Vector3(0, 0.1, 0),
        vel: new THREE.Vector3(0, 0, 0),
        rotY: Math.random() * Math.PI * 2,
        rxVel: 0,
        rzVel: 0,
        age: 0,
      });
    }

    function spawnFragmentAt(f, x, z) {
      f.location = 'ground';
      // Range de potência variável: cada fragmento alimenta o fogo de forma diferente!
      f.potency = 0.60 + Math.random() * 0.85; // 0.60x a 1.45x
      const sc = 0.80 + (f.potency - 0.60) * 0.56;
      f.mesh.scale.set(sc, sc * (f.type === 'coal' ? 0.82 : 1.0), sc);
      f.pos.set(x, f.type === 'coal' ? 0.11 : 0.07, z);
      f.vel.set(0, 0, 0);
      f.rotY = Math.random() * Math.PI * 2;
      f.mesh.position.copy(f.pos);
      f.mesh.rotation.set(0.08, f.rotY, 0.05);
      f.mesh.visible = true;
      f.age = 0;
    }

    function trySpawnRandomFragment(brazierRad) {
      let slot = null;
      let activeCount = 0;
      for (let i = 0; i < fragments.length; i++) {
        if (fragments[i].location !== 'inactive') activeCount++;
        else if (!slot) slot = fragments[i];
      }
      if (!slot || activeCount >= 9) return false;

      // Surge em ponto aleatório fora da clareira (trazido pelos ratos!)
      const minR = Math.max(5.5, (brazierRad || 4.5) + 1.4);
      for (let tries = 0; tries < 10; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = minR + Math.random() * 6.8;
        const fx = bx + Math.cos(ang) * dist;
        const fz = bz + Math.sin(ang) * dist;
        if (fx > -13.5 && fx < 13.5 && fz > -8.5 && fz < 8.5) {
          spawnFragmentAt(slot, fx, fz);
          return true;
        }
      }
      return false;
    }

    // Já inicia com 5 fragmentos espalhados nas regiões escuras para exploração imediata
    for (let k = 0; k < 5; k++) {
      trySpawnRandomFragment(4.6);
    }

    let spawnTimer = 5.5 + Math.random() * 4.5;
    const meatHitTargets = [hangingMeatMesh, hookCurve, hookStem];

    return {
      rackPos,
      rackGroup,
      fragments,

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
          if (f.location !== 'ground') continue;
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
        f.pos.y = 0.84;
        return true;
      },

      releaseFragment(f, vx, vy, vz) {
        if (!f) return;
        f.location = 'thrown';
        f.vel.set(vx || 0, vy !== undefined ? vy : 0.65, vz || 0);
        f.rxVel = (Math.random() - 0.5) * 6.5;
        f.rzVel = (Math.random() - 0.5) * 6.5;
      },

      // Chamado por rats.js quando ratos alcançam um fragmento no chão: arrastam para mais longe do braseiro!
      dragFragmentByRats(f, dirX, dirZ, dt) {
        if (!f || f.location !== 'ground') return;
        const dragSpd = 1.65;
        f.pos.x += dirX * dragSpd * dt;
        f.pos.z += dirZ * dragSpd * dt;
        f.pos.x = Math.max(-15.5, Math.min(15.5, f.pos.x));
        f.pos.z = Math.max(-10.5, Math.min(10.5, f.pos.z));
        f.rotY += dt * 2.6;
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

        // 2. Spawner periódico de novos fragmentos de carvão/madeira pelo cenário
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 7.5 + Math.random() * 6.5;
          trySpawnRandomFragment(brazier ? brazier.effectiveRadius : 4.5);
        }

        // 3. Atualização física dos fragmentos (na mão, arremessados ou no chão)
        const twoItems = (handsBusyCount || 0) >= 2;
        const sideOffset = twoItems ? 0.56 : 0.28;
        const followLerp = 1.0 - Math.exp(-15.0 * dt);

        for (let i = 0; i < fragments.length; i++) {
          const f = fragments[i];
          if (f.location === 'inactive') continue;
          f.age += dt;

          if (f.location === 'left' || f.location === 'right') {
            if (cursorPos && params && params.interactiveMouse) {
              const sign = f.location === 'left' ? -1 : 1;
              const tx = cursorPos.x + sign * sideOffset;
              const tz = cursorPos.z - sign * (twoItems ? 0.14 : 0.06);
              const ty = 0.84 + Math.sin(time * 4.1 + f.id) * 0.035;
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
            // Se já estiver pousado muito perto do centro do braseiro (< 1.28u), consome como combustível
            if (brazier) {
              const dB = Math.hypot(f.pos.x - bx, f.pos.z - bz);
              if (dB < 1.28) {
                brazier.feedFuel(f.type, f.potency);
                torchApi.emitFlintSparks(bx, 1.15, bz, true);
                f.location = 'inactive';
                f.mesh.visible = false;
                continue;
              }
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
