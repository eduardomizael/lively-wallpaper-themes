(function (global) {
  'use strict';

  const MAX_RATS = 3200;

  // Paletas de cor para o brilho dos olhos
  const EYE_PALETTES = [
    { core: new THREE.Color(1.0, 0.90, 0.55), glow: new THREE.Color(1.0, 0.36, 0.05) }, // 0: Âmbar Brasa
    { core: new THREE.Color(1.0, 0.72, 0.52), glow: new THREE.Color(1.0, 0.08, 0.02) }, // 1: Vermelho Sangue
    { core: new THREE.Color(1.0, 0.96, 0.76), glow: new THREE.Color(0.95, 0.68, 0.16) }, // 2: Ouro Pálido
    { core: new THREE.Color(0.95, 0.98, 1.0), glow: new THREE.Color(0.55, 0.78, 1.0) }, // 3: Branco Espectral
  ];

  // Constrói geometria 3D leve de um rato (corpo arqueado + orelhas + cauda longa segmentada)
  function createRatGeometry() {
    const positions = [];
    const normals = [];
    const tailFactors = [];
    const indices = [];

    // 1. Perfil do corpo + cabeça + focinho (+Z frente, -Z trás)
    const bodyRings = [
      { z: -0.42, rx: 0.02, ry: 0.02, cy: 0.07 },
      { z: -0.34, rx: 0.13, ry: 0.10, cy: 0.11 },
      { z: -0.18, rx: 0.17, ry: 0.135, cy: 0.14 },
      { z: 0.02,  rx: 0.155, ry: 0.13, cy: 0.135 },
      { z: 0.18,  rx: 0.115, ry: 0.10, cy: 0.12 },
      { z: 0.31,  rx: 0.085, ry: 0.075, cy: 0.105 },
      { z: 0.43,  rx: 0.032, ry: 0.028, cy: 0.085 },
      { z: 0.48,  rx: 0.008, ry: 0.008, cy: 0.078 },
    ];

    const radialSegs = 8;
    const baseBodyIdx = 0;

    for (let r = 0; r < bodyRings.length; r++) {
      const ring = bodyRings[r];
      for (let s = 0; s <= radialSegs; s++) {
        const theta = (s / radialSegs) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const x = cosT * ring.rx;
        // Achatamento sutil na barriga
        const yOff = sinT < 0 ? sinT * ring.ry * 0.72 : sinT * ring.ry;
        const y = Math.max(0.01, ring.cy + yOff);
        positions.push(x, y, ring.z);

        const nx = cosT / Math.max(0.01, ring.rx);
        const ny = sinT / Math.max(0.01, ring.ry);
        const nLen = Math.hypot(nx, ny, 0.2) || 1;
        normals.push(nx / nLen, ny / nLen, (r === bodyRings.length - 1 ? 0.8 : r === 0 ? -0.8 : 0.0) / nLen);
        tailFactors.push(0.0);
      }
    }

    const stride = radialSegs + 1;
    for (let r = 0; r < bodyRings.length - 1; r++) {
      for (let s = 0; s < radialSegs; s++) {
        const a = baseBodyIdx + r * stride + s;
        const b = baseBodyIdx + (r + 1) * stride + s;
        const c = baseBodyIdx + (r + 1) * stride + (s + 1);
        const d = baseBodyIdx + r * stride + (s + 1);
        indices.push(a, d, b, b, d, c);
      }
    }

    // 2. Orelhinhas redondas com face frontal e traseira separadas (evita normais nulas em computeVertexNormals)
    function addEar(side) {
      const cx = side * 0.082;
      const cy = 0.195;
      const cz = 0.21;
      const rad = 0.048;
      const segs = 6;

      for (let face = 0; face < 2; face++) {
        const zOff = face === 0 ? 0.006 : -0.006;
        const start = positions.length / 3;

        // Centro da orelha
        positions.push(cx, cy + 0.01, cz + zOff);
        normals.push(side * 0.3, 0.7, face === 0 ? 0.65 : -0.65);
        tailFactors.push(0.15);

        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const ex = cx + Math.cos(ang) * rad * 0.75;
          const ey = cy + Math.sin(ang) * rad;
          const ez = cz + zOff - Math.cos(ang) * side * 0.015;
          positions.push(ex, ey, ez);
          normals.push(side * 0.3, 0.7, face === 0 ? 0.65 : -0.65);
          tailFactors.push(0.15);
        }
        for (let i = 1; i <= segs; i++) {
          if (face === 0) {
            indices.push(start, start + i, start + i + 1);
          } else {
            indices.push(start, start + i + 1, start + i);
          }
        }
      }
    }
    addEar(-1);
    addEar(1);

    // 3. Cauda longa e afunilada (segmentada para ondular no Vertex Shader)
    const tailSegs = 6;
    const tailRadial = 5;
    const tailStartIdx = positions.length / 3;

    for (let t = 0; t <= tailSegs; t++) {
      const f = t / tailSegs; // 0 na base, 1 na ponta
      const z = -0.39 - f * 0.76;
      const rad = 0.032 * (1.0 - f * 0.82);
      const cy = 0.075 * (1.0 - f * 0.72) + 0.016;
      for (let s = 0; s <= tailRadial; s++) {
        const ang = (s / tailRadial) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        positions.push(cosA * rad, Math.max(0.01, cy + sinA * rad), z);
        normals.push(cosA, sinA, -0.15);
        tailFactors.push(0.18 + f * 0.82);
      }
    }

    const tailStride = tailRadial + 1;
    for (let t = 0; t < tailSegs; t++) {
      for (let s = 0; s < tailRadial; s++) {
        const a = tailStartIdx + t * tailStride + s;
        const b = tailStartIdx + (t + 1) * tailStride + s;
        const c = tailStartIdx + (t + 1) * tailStride + (s + 1);
        const d = tailStartIdx + t * tailStride + (s + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('aTail', new THREE.Float32BufferAttribute(tailFactors, 1));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  // Geometria de 2 quads billboard para os olhos brilhantes de cada rato
  function createEyesGeometry() {
    const positions = [];
    const eyeCenters = [];
    const corners = [];
    const indices = [];

    const eyes = [
      { x: -0.058, y: 0.158, z: 0.308 },
      { x:  0.058, y: 0.158, z: 0.308 },
    ];

    const quadCorners = [
      [-1, -1],
      [ 1, -1],
      [ 1,  1],
      [-1,  1],
    ];

    for (let e = 0; e < 2; e++) {
      const base = e * 4;
      const eye = eyes[e];
      for (let c = 0; c < 4; c++) {
        positions.push(eye.x, eye.y, eye.z);
        eyeCenters.push(eye.x, eye.y, eye.z);
        corners.push(quadCorners[c][0], quadCorners[c][1]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('aEyeCenter', new THREE.Float32BufferAttribute(eyeCenters, 3));
    geom.setAttribute('aCorner', new THREE.Float32BufferAttribute(corners, 2));
    geom.setIndex(indices);
    return geom;
  }

  function createRatMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBrazierPos: { value: new THREE.Vector3(-3.0, 2.2, -0.6) },
        uBrazierPower: { value: 1.0 },
        uBrazierRadius: { value: 10.0 },
        uTorchPos: { value: new THREE.Vector3(3.0, 1.8, 1.0) },
        uTorchPower: { value: 0.8 },
        uTorchRadius: { value: 8.5 },
        uFlintPos: { value: new THREE.Vector3(0, 0.9, 0) },
        uFlintPower: { value: 0.0 },
        uFogColor: { value: new THREE.Color(0x050406) },
        uFogDensity: { value: 0.0125 },
      },
      vertexShader: `
        attribute float aTail;
        attribute vec4 aAnim; // x: phase, y: speed, z: tone, w: pileBoost

        uniform float uTime;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vTail;
        varying float vTone;
        varying float vPile;

        void main() {
          vTail = aTail;
          vTone = aAnim.z;
          vPile = aAnim.w;

          vec3 pos = position;
          float phase = aAnim.x;
          float spd = aAnim.y;
          float t = uTime * (9.5 + spd * 3.8) + phase;

          // Animação de corrida/frenesi no corpo e ondulação sinuosa na cauda
          if (aTail > 0.16) {
            float tf = (aTail - 0.16) / 0.84;
            pos.x += sin(t * 1.15 - tf * 4.8) * 0.11 * tf;
            pos.y += max(0.0, cos(t * 1.4 - tf * 3.2)) * 0.025 * tf;
          } else {
            // Micro-balanço do dorso e zigue-zague do focinho
            float strideBounce = abs(sin(t)) * 0.028 * clamp(spd, 0.25, 1.5);
            pos.y += strideBounce;
            pos.x += sin(t * 0.85) * 0.022 * clamp(pos.z + 0.2, 0.0, 0.7);
          }

          vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;

          mat3 instNormalMat = mat3(instanceMatrix);
          vWorldNormal = normalize(mat3(modelMatrix) * instNormalMat * normal);

          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uBrazierPos;
        uniform float uBrazierPower;
        uniform float uBrazierRadius;

        uniform vec3 uTorchPos;
        uniform float uTorchPower;
        uniform float uTorchRadius;

        uniform vec3 uFlintPos;
        uniform float uFlintPower;

        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vTail;
        varying float vTone;
        varying float vPile;

        vec3 evalFireLight(vec3 lightPos, float power, float maxDist, vec3 lightCol, vec3 N, vec3 V, vec3 baseCol) {
          if (power <= 0.001) return vec3(0.0);
          vec3 Lvec = lightPos - vWorldPos;
          float dist = length(Lvec);
          vec3 L = Lvec / max(0.001, dist);

          float atten = 1.0 / (1.0 + 0.085 * dist * dist);
          float edgeFade = smoothstep(maxDist * 1.45, maxDist * 0.25, dist);
          float falloff = atten * edgeFade * power;

          float diff = max(dot(N, L), 0.0);
          // Especular úmido/oleoso forte nos dorsos e caudas (assinatura visual de A Plague Tale)
          vec3 H = normalize(L + V);
          float specPow = mix(22.0, 36.0, vTail);
          float spec = pow(max(dot(N, H), 0.0), specPow) * mix(0.65, 0.95, vTail);

          // Rim light quente contornando a silhueta dos ratos na borda da luz
          float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * max(0.15, dot(N, L) * 0.5 + 0.5);

          return (baseCol * diff * 1.45 + lightCol * (spec * 0.82 + rim * 0.42)) * lightCol * falloff;
        }

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);

          // Pelo escuro amarronzado/carvão com variação individual; cauda ligeiramente mais clara/rosada-suja
          vec3 furDark = vec3(0.07, 0.055, 0.05);
          vec3 furBrown = vec3(0.16, 0.11, 0.085);
          vec3 tailCol = vec3(0.26, 0.17, 0.13);
          vec3 baseCol = mix(mix(furDark, furBrown, vTone), tailCol, smoothstep(0.15, 0.7, vTail));

          // Luz ambiente de cripta muito sutil (fria, para destacar silhueta no escuro)
          float hemi = N.y * 0.5 + 0.5;
          float topRim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(0.0, N.y);
          vec3 ambient = baseCol * mix(vec3(0.05, 0.055, 0.08), vec3(0.16, 0.19, 0.25), hemi)
                       + vec3(0.04, 0.05, 0.075) * topRim * (1.0 + vPile * 1.2);

          vec3 col = ambient;
          col += evalFireLight(uBrazierPos, uBrazierPower * 2.5, uBrazierRadius, vec3(1.0, 0.52, 0.18), N, V, baseCol);
          col += evalFireLight(uTorchPos,   uTorchPower * 2.2,   uTorchRadius,   vec3(1.0, 0.58, 0.22), N, V, baseCol);
          col += evalFireLight(uFlintPos,   uFlintPower * 2.6,   6.0,            vec3(1.0, 0.85, 0.48), N, V, baseCol);

          // Fog exponencial suave para fundir as bordas na escuridão
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          col = mix(col, uFogColor, clamp(fogFactor * 0.72, 0.0, 0.85));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  function createEyesMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCoreColor: { value: EYE_PALETTES[0].core.clone() },
        uGlowColor: { value: EYE_PALETTES[0].glow.clone() },
        uBrightness: { value: 1.15 },
      },
      vertexShader: `
        attribute vec3 aEyeCenter;
        attribute vec2 aCorner;
        attribute vec4 aAnim;

        uniform float uTime;

        varying vec2 vUv;
        varying float vTwinkle;
        varying float vFacing;

        void main() {
          vUv = aCorner;
          float phase = aAnim.x;
          float spd = aAnim.y;
          float t = uTime * (9.5 + spd * 3.8) + phase;

          vec3 localCenter = aEyeCenter;
          localCenter.y += abs(sin(t)) * 0.028 * clamp(spd, 0.25, 1.5);
          localCenter.x += sin(t * 0.85) * 0.022 * 0.5;

          vec4 worldCenter = modelMatrix * instanceMatrix * vec4(localCenter, 1.0);

          // Direção frontal do rato no mundo (+Z local)
          vec3 worldForward = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
          vec3 toCam = normalize(cameraPosition - worldCenter.xyz);
          // Olhos brilham mais quando o rato está de frente/lado para a câmera, e suavizam de costas
          vFacing = smoothstep(-0.35, 0.45, dot(worldForward, toCam));

          // Cintilação sutil + piscada ocasional
          float blink = smoothstep(-0.96, -0.82, sin(uTime * 1.3 + phase * 3.7));
          vTwinkle = (0.78 + 0.22 * sin(uTime * 6.5 + phase * 5.1)) * (0.25 + 0.75 * blink);

          vec4 mvCenter = viewMatrix * worldCenter;
          // Tamanho do halo de cada olho no espaço de visão (mantém par de olhos distinto)
          float eyeSize = 0.068 * (0.88 + 0.24 * aAnim.z);
          mvCenter.xy += aCorner * eyeSize;
          // Pequeno bias em direção à câmera para não conflitar com a malha da cabeça
          mvCenter.z += 0.035;

          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: `
        uniform vec3 uCoreColor;
        uniform vec3 uGlowColor;
        uniform float uBrightness;

        varying vec2 vUv;
        varying float vTwinkle;
        varying float vFacing;

        void main() {
          float d = length(vUv);
          if (d > 1.0) discard;

          float core = smoothstep(0.36, 0.04, d);
          float halo = pow(max(0.0, 1.0 - d), 2.5);

          vec3 col = mix(uGlowColor, uCoreColor, core);
          float intensity = (core * 1.45 + halo * 0.58) * vTwinkle * (0.20 + 0.80 * vFacing) * uBrightness;

          if (intensity < 0.01) discard;
          gl_FragColor = vec4(col * intensity, 1.0);
        }
      `,
    });
  }

  function createRatSwarm(scene, brazierPos) {
    const ratGeom = createRatGeometry();
    const eyeGeom = createEyesGeometry();

    const animData = new Float32Array(MAX_RATS * 4);
    const animAttrRat = new THREE.InstancedBufferAttribute(animData, 4);
    animAttrRat.setUsage(THREE.DynamicDrawUsage);
    ratGeom.setAttribute('aAnim', animAttrRat);

    const animAttrEye = new THREE.InstancedBufferAttribute(animData, 4);
    animAttrEye.setUsage(THREE.DynamicDrawUsage);
    eyeGeom.setAttribute('aAnim', animAttrEye);

    const ratMat = createRatMaterial();
    const eyeMat = createEyesMaterial();

    const ratMesh = new THREE.InstancedMesh(ratGeom, ratMat, MAX_RATS);
    ratMesh.frustumCulled = false;
    ratMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(ratMesh);

    // Compartilha o mesmo buffer de matrizes instanciadas entre corpos e olhos (metade da banda RAM/GPU)
    const eyeMesh = new THREE.InstancedMesh(eyeGeom, eyeMat, MAX_RATS);
    eyeMesh.frustumCulled = false;
    eyeMesh.instanceMatrix = ratMesh.instanceMatrix;
    scene.add(eyeMesh);

    // Estado da simulação em TypedArrays (alta performance, zero GC)
    const rx = new Float32Array(MAX_RATS);
    const rz = new Float32Array(MAX_RATS);
    const ry = new Float32Array(MAX_RATS);
    const vx = new Float32Array(MAX_RATS);
    const vz = new Float32Array(MAX_RATS);
    const heading = new Float32Array(MAX_RATS);
    const scaleArr = new Float32Array(MAX_RATS);
    const phaseArr = new Float32Array(MAX_RATS);
    const toneArr = new Float32Array(MAX_RATS);
    const layerPref = new Float32Array(MAX_RATS); // alguns ratos tendem a subir por cima na pilha
    const jitterTimer = new Float32Array(MAX_RATS);
    const jitterAngle = new Float32Array(MAX_RATS);

    // Trapézio exato do frustum da câmera projetado no chão (y = 0)
    // Garante 100% de cobertura da tela em 16:9, 21:9, 32:9 sem cantos vazios
    let quadVerts = [
      { x: -29.3, z: -3.7 },  // TL
      { x:   9.4, z: -28.0 }, // TR
      { x:  15.0, z:  1.9 },  // BR
      { x:  -4.8, z:  14.3 }, // BL
    ];
    // Arestas com normais apontando para DENTRO do polígono visível
    let edgeAx = new Float32Array(4);
    let edgeAz = new Float32Array(4);
    let edgeNx = new Float32Array(4);
    let edgeNz = new Float32Array(4);
    let quadCenterX = -2.4;
    let quadCenterZ = -3.9;
    let quadTopW = 45.0;
    let quadBotW = 23.0;
    let initialized = false;

    function rebuildFrustumEdges() {
      let cx = 0;
      let cz = 0;
      for (let i = 0; i < 4; i++) {
        cx += quadVerts[i].x;
        cz += quadVerts[i].z;
      }
      quadCenterX = cx * 0.25;
      quadCenterZ = cz * 0.25;

      quadTopW = Math.hypot(quadVerts[1].x - quadVerts[0].x, quadVerts[1].z - quadVerts[0].z) || 1;
      quadBotW = Math.hypot(quadVerts[2].x - quadVerts[3].x, quadVerts[2].z - quadVerts[3].z) || 1;

      for (let i = 0; i < 4; i++) {
        const a = quadVerts[i];
        const b = quadVerts[(i + 1) % 4];
        const ex = b.x - a.x;
        const ez = b.z - a.z;
        const len = Math.hypot(ex, ez) || 1;
        // Normal candidata perpendicular à aresta
        let nx = -ez / len;
        let nz = ex / len;
        // Garante que a normal aponta para o centro do trapézio (para dentro)
        if ((quadCenterX - a.x) * nx + (quadCenterZ - a.z) * nz < 0) {
          nx = -nx;
          nz = -nz;
        }
        edgeAx[i] = a.x;
        edgeAz[i] = a.z;
        edgeNx[i] = nx;
        edgeNz[i] = nz;
      }
    }

    function samplePointInQuad(out) {
      // Amostragem uniforme em área no trapézio (compensa a perspectiva: topo mais largo que base)
      const r = Math.random();
      const w0 = quadBotW;
      const w1 = quadTopW;
      let v;
      if (Math.abs(w1 - w0) < 0.01) {
        v = r;
      } else {
        const disc = w0 * w0 + r * (w1 * w1 - w0 * w0);
        v = (Math.sqrt(Math.max(0, disc)) - w0) / (w1 - w0);
      }
      // Expande ligeiramente (-0.04..1.04) para preencher até além das bordas
      v = -0.04 + v * 1.08;
      const u = -0.04 + Math.random() * 1.08;

      const bx = quadVerts[3].x + (quadVerts[2].x - quadVerts[3].x) * u;
      const bz = quadVerts[3].z + (quadVerts[2].z - quadVerts[3].z) * u;
      const tx = quadVerts[0].x + (quadVerts[1].x - quadVerts[0].x) * u;
      const tz = quadVerts[0].z + (quadVerts[1].z - quadVerts[0].z) * u;

      out.x = bx + (tx - bx) * v;
      out.z = bz + (tz - bz) * v;
    }

    function isInsideQuad(x, z, marginOut) {
      for (let e = 0; e < 4; e++) {
        const d = (x - edgeAx[e]) * edgeNx[e] + (z - edgeAz[e]) * edgeNz[e];
        if (d < -marginOut) return false;
      }
      return true;
    }

    rebuildFrustumEdges();

    // Spatial Hash Grid dinâmico (cobre 86u x 72u centrado no frustum, suporta até 32:9)
    const CELL_SIZE = 0.90;
    const GRID_W = 96;
    const GRID_H = 80;
    const GRID_SIZE = GRID_W * GRID_H;
    const cellHead = new Int32Array(GRID_SIZE);
    const ratNext = new Int32Array(MAX_RATS);

    const tmpPt = { x: 0, z: 0 };

    function initRats() {
      for (let i = 0; i < MAX_RATS; i++) {
        // Distribui uniformemente no trapézio visível evitando o núcleo imediato do braseiro
        for (let attempt = 0; attempt < 8; attempt++) {
          samplePointInQuad(tmpPt);
          const db = Math.hypot(tmpPt.x - brazierPos.x, tmpPt.z - brazierPos.z);
          if (db > 4.4) break;
        }
        rx[i] = tmpPt.x;
        rz[i] = tmpPt.z;
        ry[i] = 0;
        const ang = Math.random() * Math.PI * 2;
        heading[i] = ang;
        vx[i] = Math.sin(ang) * 0.8;
        vz[i] = Math.cos(ang) * 0.8;

        scaleArr[i] = 0.88 + Math.random() * 0.42;
        phaseArr[i] = Math.random() * Math.PI * 2;
        toneArr[i] = Math.random();
        layerPref[i] = Math.random();
        jitterTimer[i] = Math.random() * 1.5;
        jitterAngle[i] = (Math.random() - 0.5) * Math.PI * 2;

        const i4 = i * 4;
        animData[i4] = phaseArr[i];
        animData[i4 + 1] = 1.0;
        animData[i4 + 2] = toneArr[i];
        animData[i4 + 3] = 0.0;
      }
      initialized = true;
    }

    initRats();

    return {
      ratMesh,
      eyeMesh,
      setFrustumQuad(tl, tr, br, bl) {
        quadVerts = [
          { x: tl.x, z: tl.z },
          { x: tr.x, z: tr.z },
          { x: br.x, z: br.z },
          { x: bl.x, z: bl.z },
        ];
        rebuildFrustumEdges();
        if (!initialized) {
          initRats();
          return;
        }
        // Reposiciona suavemente apenas os ratos que ficaram fora do novo frustum após resize
        for (let i = 0; i < MAX_RATS; i++) {
          if (!isInsideQuad(rx[i], rz[i], 2.2)) {
            for (let attempt = 0; attempt < 6; attempt++) {
              samplePointInQuad(tmpPt);
              const db = Math.hypot(tmpPt.x - brazierPos.x, tmpPt.z - brazierPos.z);
              if (db > 4.4) break;
            }
            rx[i] = tmpPt.x;
            rz[i] = tmpPt.z;
          }
        }
      },
      setEyePalette(index) {
        const pal = EYE_PALETTES[index] || EYE_PALETTES[0];
        eyeMat.uniforms.uCoreColor.value.copy(pal.core);
        eyeMat.uniforms.uGlowColor.value.copy(pal.glow);
      },
      update(dt, time, params, brazier, torch) {
        const count = Math.max(200, Math.min(MAX_RATS, Math.round(params.ratCount || 2200)));
        ratMesh.count = count;
        eyeMesh.count = count;

        const speedMult = (params.swarmSpeed || 100) / 100;
        const brazierRad = 4.65 * (params.brazierRadiusScale || 1.0) * (0.96 + 0.04 * brazier.currentFlicker);
        const torchActive = params.interactiveMouse && torch.intensity > 0.02;
        const torchRad = torchActive
          ? 3.85 * (params.torchRadiusScale || 1.0) * (0.38 + 0.62 * Math.min(1.0, torch.intensity))
          : 0.0;
        const flintActive = params.interactiveMouse && torch.flintFlash > 0.04;
        const flintRad = flintActive ? 2.15 * torch.flintFlash : 0.0;

        // 1. Preenche Spatial Hash Grid centrado no frustum visível
        cellHead.fill(-1);
        const halfGridW = GRID_W * 0.5;
        const halfGridH = GRID_H * 0.5;
        const invCell = 1.0 / CELL_SIZE;
        const originX = quadCenterX;
        const originZ = quadCenterZ;

        for (let i = 0; i < count; i++) {
          let gx = Math.floor((rx[i] - originX) * invCell + halfGridW);
          let gz = Math.floor((rz[i] - originZ) * invCell + halfGridH);
          if (gx < 0) gx = 0;
          else if (gx >= GRID_W) gx = GRID_W - 1;
          if (gz < 0) gz = 0;
          else if (gz >= GRID_H) gz = GRID_H - 1;
          const cell = gz * GRID_W + gx;
          ratNext[i] = cellHead[cell];
          cellHead[cell] = i;
        }

        const bx = brazier.position.x;
        const bz = brazier.position.z;
        const tx = torch.pos.x;
        const tz = torch.pos.z;
        const fx = torch.flintPos.x;
        const fz = torch.flintPos.z;

        const matArray = ratMesh.instanceMatrix.array;
        const eAx0 = edgeAx[0], eAz0 = edgeAz[0], eNx0 = edgeNx[0], eNz0 = edgeNz[0];
        const eAx1 = edgeAx[1], eAz1 = edgeAz[1], eNx1 = edgeNx[1], eNz1 = edgeNz[1];
        const eAx2 = edgeAx[2], eAz2 = edgeAz[2], eNx2 = edgeNx[2], eNz2 = edgeNz[2];
        const eAx3 = edgeAx[3], eAz3 = edgeAz[3], eNx3 = edgeNx[3], eNz3 = edgeNz[3];

        // 2. Atualiza cada rato
        for (let i = 0; i < count; i++) {
          let x = rx[i];
          let z = rz[i];

          // Campo de fluxo orgânico (faz a massa toda ondular em rios vivos)
          const flowAng =
            Math.sin(x * 0.16 + time * 0.42) * 1.85 +
            Math.cos(z * 0.19 - time * 0.36) * 1.85 +
            Math.sin((x + z) * 0.11 + time * 0.28);

          let ax = Math.cos(flowAng) * 2.25;
          let az = Math.sin(flowAng) * 2.25;

          // Agitação nervosa individual
          jitterTimer[i] -= dt;
          if (jitterTimer[i] <= 0) {
            jitterTimer[i] = 0.26 + Math.random() * 0.90;
            jitterAngle[i] = Math.random() * Math.PI * 2;
          }
          ax += Math.cos(jitterAngle[i]) * 2.85;
          az += Math.sin(jitterAngle[i]) * 2.85;

          // Separação + contagem de densidade local via Spatial Hash
          let gx = Math.floor((x - originX) * invCell + halfGridW);
          let gz = Math.floor((z - originZ) * invCell + halfGridH);
          if (gx < 1) gx = 1;
          else if (gx > GRID_W - 2) gx = GRID_W - 2;
          if (gz < 1) gz = 1;
          else if (gz > GRID_H - 2) gz = GRID_H - 2;

          let sepX = 0;
          let sepZ = 0;
          let neighbors = 0;
          let checked = 0;

          for (let dz = -1; dz <= 1 && checked < 14; dz++) {
            const rowOff = (gz + dz) * GRID_W;
            for (let dx = -1; dx <= 1 && checked < 14; dx++) {
              let j = cellHead[rowOff + gx + dx];
              while (j !== -1 && checked < 14) {
                if (j !== i) {
                  const ddx = x - rx[j];
                  const ddz = z - rz[j];
                  const d2 = ddx * ddx + ddz * ddz;
                  if (d2 < 0.36 && d2 > 0.0001) {
                    const distN = Math.sqrt(d2);
                    const push = (0.60 - distN) * 11.5 / distN;
                    sepX += ddx * push;
                    sepZ += ddz * push;
                    neighbors++;
                  }
                  checked++;
                }
                j = ratNext[j];
              }
            }
          }

          ax += sepX;
          az += sepZ;

          let panic = 0.0;
          let lookAtFire = false;
          let fireLookX = 0;
          let fireLookZ = 0;

          // Fotofobia: Braseiro Principal (clareira permanente + parede viva na borda)
          {
            const ddx = x - bx;
            const ddz = z - bz;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            if (dist < brazierRad) {
              const t = 1.0 - dist / brazierRad;
              const repel = (26.0 + t * 58.0);
              ax += (ddx / dist) * repel;
              az += (ddz / dist) * repel;
              panic = Math.max(panic, 0.8 + t);
            } else if (dist < brazierRad + 2.6) {
              // Pressão na borda da luz: ratos tentam avançar mas param na linha de fogo
              const rimPull = 4.2 * (1.0 - (dist - brazierRad) / 2.6);
              ax -= (ddx / dist) * rimPull;
              az -= (ddz / dist) * rimPull;
              if (dist < brazierRad + 1.05 && layerPref[i] > 0.35) {
                lookAtFire = true;
                fireLookX = bx;
                fireLookZ = bz;
              }
            }
          }

          // Fotofobia: Tocha do Mouse (abre caminho e fecha logo atrás)
          if (torchActive) {
            const ddx = x - tx;
            const ddz = z - tz;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            if (dist < torchRad) {
              const t = 1.0 - dist / torchRad;
              const repel = (30.0 + t * 68.0) * Math.min(1.15, torch.intensity);
              ax += (ddx / dist) * repel;
              az += (ddz / dist) * repel;
              panic = Math.max(panic, 1.0 + t);
            } else if (dist < torchRad + 2.2) {
              // Pressão de fechamento imediato ao redor da tocha
              const rimPull = 5.4 * (1.0 - (dist - torchRad) / 2.2);
              ax -= (ddx / dist) * rimPull;
              az -= (ddz / dist) * rimPull;
              if (dist < torchRad + 0.9 && !lookAtFire && layerPref[i] > 0.3) {
                lookAtFire = true;
                fireLookX = tx;
                fireLookZ = tz;
              }
            }
          }

          // Flash rápido da pederneira (1 clique falha = micro-susto local)
          if (flintActive) {
            const ddx = x - fx;
            const ddz = z - fz;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            if (dist < flintRad) {
              const t = 1.0 - dist / flintRad;
              const repel = 22.0 * t * torch.flintFlash;
              ax += (ddx / dist) * repel;
              az += (ddz / dist) * repel;
              panic = Math.max(panic, 0.55 * t);
            }
          }

          // Retorno suave pelas 4 bordas exatas do frustum da câmera (margem externa de 1.5u)
          const outMargin = 1.5;
          const d0 = (x - eAx0) * eNx0 + (z - eAz0) * eNz0;
          if (d0 < -outMargin) {
            const push = (-outMargin - d0) * 7.5;
            ax += eNx0 * push;
            az += eNz0 * push;
          }
          const d1 = (x - eAx1) * eNx1 + (z - eAz1) * eNz1;
          if (d1 < -outMargin) {
            const push = (-outMargin - d1) * 7.5;
            ax += eNx1 * push;
            az += eNz1 * push;
          }
          const d2e = (x - eAx2) * eNx2 + (z - eAz2) * eNz2;
          if (d2e < -outMargin) {
            const push = (-outMargin - d2e) * 7.5;
            ax += eNx2 * push;
            az += eNz2 * push;
          }
          const d3 = (x - eAx3) * eNx3 + (z - eAz3) * eNz3;
          if (d3 < -outMargin) {
            const push = (-outMargin - d3) * 7.5;
            ax += eNx3 * push;
            az += eNz3 * push;
          }

          // Integração de velocidade com amortecimento orgânico
          const damping = Math.exp(-3.4 * dt);
          let nvx = vx[i] * damping + ax * dt;
          let nvz = vz[i] * damping + az * dt;

          const maxSpd = (3.6 + panic * 5.0) * speedMult;
          const spd = Math.hypot(nvx, nvz);
          if (spd > maxSpd) {
            const s = maxSpd / spd;
            nvx *= s;
            nvz *= s;
          }

          vx[i] = nvx;
          vz[i] = nvz;
          x += nvx * dt;
          z += nvz * dt;

          // Clamp rígido suave fora do frustum (evita qualquer rato escapar para o infinito)
          const hardOut = 3.2;
          let hd = (x - eAx0) * eNx0 + (z - eAz0) * eNz0;
          if (hd < -hardOut) { const c = -hardOut - hd; x += eNx0 * c; z += eNz0 * c; }
          hd = (x - eAx1) * eNx1 + (z - eAz1) * eNz1;
          if (hd < -hardOut) { const c = -hardOut - hd; x += eNx1 * c; z += eNz1 * c; }
          hd = (x - eAx2) * eNx2 + (z - eAz2) * eNz2;
          if (hd < -hardOut) { const c = -hardOut - hd; x += eNx2 * c; z += eNz2 * c; }
          hd = (x - eAx3) * eNx3 + (z - eAz3) * eNz3;
          if (hd < -hardOut) { const c = -hardOut - hd; x += eNx3 * c; z += eNz3 * c; }

          rx[i] = x;
          rz[i] = z;

          // Empilhamento vertical 3D onde a horda se amontoa (especialmente na parede de luz)
          const densityFactor = Math.min(1.0, Math.max(0.0, (neighbors - 1.2) / 5.5));
          const pileTarget =
            densityFactor *
            (0.07 + layerPref[i] * 0.38) *
            (0.85 + 0.25 * Math.sin(time * 5.2 + phaseArr[i]));
          ry[i] += (pileTarget - ry[i]) * Math.min(1.0, dt * 8.5);

          // Orientação do rato (olha na direção do movimento ou fita o fogo na borda)
          let targetAngle = heading[i];
          if (lookAtFire && spd < 2.2) {
            targetAngle = Math.atan2(fireLookX - x, fireLookZ - z);
          } else if (spd > 0.25) {
            targetAngle = Math.atan2(nvx, nvz);
          }

          let diffAng = targetAngle - heading[i];
          while (diffAng > Math.PI) diffAng -= Math.PI * 2;
          while (diffAng < -Math.PI) diffAng += Math.PI * 2;
          heading[i] += diffAng * Math.min(1.0, dt * (9.5 + panic * 6.0));

          // Atualiza atributos de animação
          const i4 = i * 4;
          animData[i4 + 1] = Math.min(2.2, spd * 0.45 + panic * 0.6);
          animData[i4 + 3] = Math.min(1.0, ry[i] * 2.6);

          // Matriz direta Ry(yaw) * Rx(pitch) * Scale(sc) + Translação (zero Euler/Quaternion, ordem YXZ correta)
          const sc = scaleArr[i];
          const yaw = heading[i];
          const pitch = -Math.min(0.36, ry[i] * 0.78) + Math.sin(time * 8.0 + phaseArr[i]) * 0.04;
          const cy = Math.cos(yaw);
          const sy = Math.sin(yaw);
          const cp = Math.cos(pitch);
          const sp = Math.sin(pitch);

          const mOff = i * 16;
          matArray[mOff]      = cy * sc;
          matArray[mOff + 1]  = 0.0;
          matArray[mOff + 2]  = -sy * sc;
          matArray[mOff + 3]  = 0.0;

          matArray[mOff + 4]  = sy * sp * sc;
          matArray[mOff + 5]  = cp * sc;
          matArray[mOff + 6]  = cy * sp * sc;
          matArray[mOff + 7]  = 0.0;

          matArray[mOff + 8]  = sy * cp * sc;
          matArray[mOff + 9]  = -sp * sc;
          matArray[mOff + 10] = cy * cp * sc;
          matArray[mOff + 11] = 0.0;

          matArray[mOff + 12] = x;
          matArray[mOff + 13] = ry[i];
          matArray[mOff + 14] = z;
          matArray[mOff + 15] = 1.0;
        }

        ratMesh.instanceMatrix.needsUpdate = true;
        animAttrRat.needsUpdate = true;
        animAttrEye.needsUpdate = true;

        // Atualiza uniforms de iluminação dos ratos e olhos
        ratMat.uniforms.uTime.value = time;
        ratMat.uniforms.uBrazierPos.value.copy(brazier.light.position);
        ratMat.uniforms.uBrazierPower.value = brazier.currentFlicker;
        ratMat.uniforms.uBrazierRadius.value = 11.0 * (params.brazierRadiusScale || 1.0);

        ratMat.uniforms.uTorchPos.value.copy(torch.light.position);
        ratMat.uniforms.uTorchPower.value = torchActive ? torch.intensity : 0.0;
        ratMat.uniforms.uTorchRadius.value = 9.0 * (params.torchRadiusScale || 1.0);

        ratMat.uniforms.uFlintPos.value.copy(torch.flintLight.position);
        ratMat.uniforms.uFlintPower.value = flintActive ? torch.flintFlash : 0.0;

        eyeMat.uniforms.uTime.value = time;
        eyeMat.uniforms.uBrightness.value = (params.eyeBrightness || 115) / 100;
      },
    };
  }

  global.PlagueRats = {
    createRatSwarm,
  };
})(window);
