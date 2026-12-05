(function (global) {
  'use strict';

  function createTorchSystem(scene, glowTex) {
    const group = new THREE.Group();
    scene.add(group);

    // Chamas da tocha do mouse (2 planos cruzados leves)
    const flameMats = [];
    const flameMeshes = [];
    const flameGeom = new THREE.PlaneGeometry(0.76, 1.32, 4, 8);
    flameGeom.translate(0, 0.58, 0);

    for (let i = 0; i < 2; i++) {
      const fm = global.PlagueEnv.createFlameMaterial(11.3 + i * 3.17);
      flameMats.push(fm);
      const mesh = new THREE.Mesh(flameGeom, fm);
      mesh.rotation.y = (i / 2) * Math.PI + Math.PI / 4;
      mesh.position.y = 0.65;
      group.add(mesh);
      flameMeshes.push(mesh);
    }

    // Núcleo de brasa incandescente na base da tocha
    const tipMat = new THREE.MeshBasicMaterial({
      color: 0xffa63d,
      transparent: true,
      opacity: 0.9,
    });
    const tipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), tipMat);
    tipMesh.position.set(0, 0.68, 0);
    group.add(tipMesh);

    // Brilho suave de calor no chão sob a tocha
    const groundGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xff6b22,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), groundGlowMat);
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = 0.025;
    group.add(groundGlow);

    // Halo de brilho da tocha
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff9442,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, 1.08, 0);
    glowSprite.scale.set(3.0, 3.0, 1);
    group.add(glowSprite);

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
      // Começa acesa inicialmente para demonstrar o efeito e depois vai se apagando com o tempo
      life: 0.85,
      lit: true,
      intensity: 0.85,
      flintFlash: 0.0,
      flintPos: new THREE.Vector3(3.8, 0, 1.2),
      lastClickTime: -10,
      lastClickPos: new THREE.Vector2(0, 0),
      emberAccum: 0,
      light,
      flintLight,
      group,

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
        this.flintFlash = Math.max(this.flintFlash, 1.0);
        // Explosão forte de faíscas da pederneira acendendo a tocha
        for (let i = 0; i < 42; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.6 + Math.random() * 4.8;
          spawnSpark(
            this.pos.x + (Math.random() - 0.5) * 0.2,
            0.75 + Math.random() * 0.25,
            this.pos.z + (Math.random() - 0.5) * 0.2,
            Math.cos(ang) * spd,
            2.2 + Math.random() * 4.4,
            Math.sin(ang) * spd,
            0.35 + Math.random() * 0.55,
            4.5 + Math.random() * 4.0,
            0.95
          );
        }
      },

      strikeFlintFail(x, z) {
        this.flintPos.set(x, 0, z);
        // Flash curto e fraco: pederneira bateu mas o fogo falhou
        this.flintFlash = Math.max(this.flintFlash, 0.55);
        const dirAngle = Math.random() * Math.PI * 2;
        for (let i = 0; i < 18; i++) {
          const spread = dirAngle + (Math.random() - 0.5) * 1.4;
          const spd = 1.8 + Math.random() * 4.2;
          spawnSpark(
            x + (Math.random() - 0.5) * 0.12,
            0.65 + Math.random() * 0.18,
            z + (Math.random() - 0.5) * 0.12,
            Math.cos(spread) * spd,
            1.4 + Math.random() * 3.0,
            Math.sin(spread) * spd,
            0.20 + Math.random() * 0.30,
            3.5 + Math.random() * 3.0,
            1.0
          );
        }
      },

      handlePointerDown(worldX, worldZ, clientX, clientY, nowSec) {
        this.targetPos.set(worldX, 0, worldZ);
        this.hasPointer = true;

        const dtClick = nowSec - this.lastClickTime;
        const distPx = Math.hypot(clientX - this.lastClickPos.x, clientY - this.lastClickPos.y);

        // Dois cliques rápidos = pederneira acende a tocha!
        if (dtClick > 0.03 && dtClick <= 0.45 && distPx <= 72) {
          this.ignite(worldX, worldZ);
          this.lastClickTime = -10; // reseta para não disparar no 3º clique
        } else {
          // Primeiro clique = pederneira bate e falha (rajada de faíscas + flash breve)
          this.strikeFlintFail(worldX, worldZ);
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

        // Opcional: passar pelo braseiro reacende a tocha suavemente
        if (params.interactiveMouse && params.relightAtBrazier && this.hasPointer) {
          const dBrazier = Math.hypot(this.pos.x - brazierPos.x, this.pos.z - brazierPos.z);
          if (dBrazier < 1.85) {
            if (!this.lit) {
              this.ignite(this.pos.x, this.pos.z);
            } else {
              this.life = Math.min(1.0, this.life + dt * 0.9);
            }
          }
        }

        // A tocha se apaga gradualmente com o tempo
        if (this.lit) {
          const duration = Math.max(6, params.torchDuration || 22);
          this.life -= dt / duration;
          if (this.life <= 0) {
            this.extinguish();
          }
        }

        // Decaimento rápido do flash da pederneira
        if (this.flintFlash > 0) {
          this.flintFlash = Math.max(0, this.flintFlash - dt * 4.8);
        }

        // Cálculo da intensidade visual da tocha (tremula mais quando está acabando)
        let visualStrength = 0;
        if (this.lit && params.interactiveMouse) {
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

        // Atualiza meshes da tocha
        group.position.set(this.pos.x, 0, this.pos.z);
        const flameScale = 0.25 + visualStrength * 0.85;
        group.visible = visualStrength > 0.01;

        for (let i = 0; i < flameMats.length; i++) {
          flameMats[i].uniforms.uTime.value = time;
          flameMats[i].uniforms.uIntensity.value = Math.min(1.0, visualStrength);
          flameMeshes[i].scale.set(flameScale, flameScale, flameScale);
        }

        const tipScale = 0.4 + 0.6 * Math.min(1.0, visualStrength);
        tipMesh.scale.set(tipScale, tipScale, tipScale);
        tipMat.opacity = Math.min(1.0, visualStrength * 1.15);

        glowSprite.scale.set(3.1 * flameScale, 3.1 * flameScale, 1);
        glowMat.opacity = visualStrength * 0.44;

        groundGlow.scale.set(flameScale, flameScale, 1);
        groundGlowMat.opacity = visualStrength * 0.16;

        // Luz da tocha
        const rScale = params.torchRadiusScale || 1.0;
        light.position.set(
          this.pos.x + Math.sin(time * 8.1) * 0.06,
          1.75,
          this.pos.z + Math.cos(time * 7.4) * 0.06
        );
        light.intensity = visualStrength * 28.0 * (0.82 + 0.18 * rScale);
        light.distance = (18.5 * rScale) * (0.45 + 0.55 * Math.min(1.0, visualStrength));

        // Luz do flash da pederneira
        flintLight.position.set(this.flintPos.x, 0.85, this.flintPos.z);
        flintLight.intensity = this.flintFlash * 30.0;
        flintLight.distance = 11.5;

        // Emite brasas/faíscas contínuas quando a tocha está acesa (mais ao mover o mouse)
        if (visualStrength > 0.05) {
          this.emberAccum += dt * (7.5 + Math.min(28, moveSpeed * 2.2)) * visualStrength;
          while (this.emberAccum >= 1.0) {
            this.emberAccum -= 1.0;
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.25 + Math.random() * 0.8;
            spawnSpark(
              this.pos.x + (Math.random() - 0.5) * 0.22,
              0.75 + Math.random() * 0.35,
              this.pos.z + (Math.random() - 0.5) * 0.22,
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
