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

    // 1. Perfil anatômico do corpo + pescoço + cabeça + focinho (+Z frente, -Z trás)
    const bodyRings = [
      { z: -0.43, rx: 0.022, ry: 0.022, cy: 0.068 },
      { z: -0.35, rx: 0.135, ry: 0.105, cy: 0.112 },
      { z: -0.19, rx: 0.178, ry: 0.145, cy: 0.148 }, // garupa/dorso arqueado
      { z: -0.02, rx: 0.162, ry: 0.138, cy: 0.142 },
      { z: 0.11,  rx: 0.122, ry: 0.102, cy: 0.118 }, // leve depressão do pescoço
      { z: 0.22,  rx: 0.112, ry: 0.098, cy: 0.122 }, // crânio
      { z: 0.34,  rx: 0.078, ry: 0.068, cy: 0.104 },
      { z: 0.44,  rx: 0.030, ry: 0.026, cy: 0.084 }, // focinho
      { z: 0.49,  rx: 0.008, ry: 0.008, cy: 0.076 },
    ];

    const radialSegs = 10;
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
        uTorch0Pos: { value: new THREE.Vector3(0, 1.0, 0) },
        uTorch0Power: { value: 0.0 },
        uTorch1Pos: { value: new THREE.Vector3(0, 1.0, 0) },
        uTorch1Power: { value: 0.0 },
        uTorch2Pos: { value: new THREE.Vector3(0, 1.0, 0) },
        uTorch2Power: { value: 0.0 },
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
        varying vec3 vWorldTangent;
        varying vec3 vLocalPos;
        varying float vTail;
        varying float vTone;
        varying float vPile;

        void main() {
          vTail = aTail;
          vTone = aAnim.z;
          vPile = aAnim.w;
          vLocalPos = position;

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
          mat3 worldMat = mat3(modelMatrix) * instNormalMat;
          vWorldNormal = normalize(worldMat * normal);
          vWorldTangent = normalize(worldMat * vec3(0.0, 0.0, 1.0));

          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uBrazierPos;
        uniform float uBrazierPower;
        uniform float uBrazierRadius;

        uniform vec3 uTorch0Pos;
        uniform float uTorch0Power;
        uniform vec3 uTorch1Pos;
        uniform float uTorch1Power;
        uniform vec3 uTorch2Pos;
        uniform float uTorch2Power;
        uniform float uTorchRadius;

        uniform vec3 uFlintPos;
        uniform float uFlintPower;

        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldTangent;
        varying vec3 vLocalPos;
        varying float vTail;
        varying float vTone;
        varying float vPile;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
                mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        // GGX simplificado para especular orgânico (substitui Blinn-Phong plástico)
        float ggxSpec(float NdotH, float rough) {
          float a = rough * rough;
          float a2 = a * a;
          float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
          return a2 / max(0.001, 3.14159 * d * d);
        }

        vec3 evalFireLight(
          vec3 lightPos, float power, float maxDist, vec3 lightCol,
          vec3 N, vec3 V, vec3 baseCol, float rough, float wetSheen, float earOrTail, float ao
        ) {
          if (power <= 0.001) return vec3(0.0);
          vec3 Lvec = lightPos - vWorldPos;
          float dist = length(Lvec);
          vec3 L = Lvec / max(0.001, dist);

          float atten = 1.0 / (1.0 + 0.08 * dist * dist);
          float edgeFade = smoothstep(maxDist * 1.48, maxDist * 0.22, dist);
          float falloff = atten * edgeFade * power;

          float NdotL = max(dot(N, L), 0.0);
          float NdotV = max(dot(N, V), 0.001);
          vec3 H = normalize(L + V);
          float NdotH = max(dot(N, H), 0.0);
          float VdotH = max(dot(V, H), 0.0);

          // Fresnel Schlick (dielétrico orgânico F0 = 0.04)
          float F = 0.04 + 0.96 * pow(1.0 - VdotH, 5.0);
          float spec = ggxSpec(NdotH, rough) * F * NdotL * (0.45 + wetSheen * 0.85);

          // Sheen fibroso de pelo iluminado de raspão pelo fogo
          float sheen = pow(1.0 - NdotV, 3.2) * (0.25 + 0.75 * NdotL) * (0.32 + wetSheen * 0.35);

          // Translucidez avermelhada sutil (SSS) nas orelhas e cauda quando contraluz
          float backLight = pow(max(0.0, dot(V, -L)), 2.5) * earOrTail * 0.32;
          vec3 sssCol = vec3(0.85, 0.20, 0.08) * backLight;

          vec3 diffuse = baseCol * NdotL * 1.35 * ao;
          vec3 specCol = mix(lightCol, vec3(1.0, 0.78, 0.52), 0.35) * (spec + sheen * 0.42);
          return (diffuse + specCol + sssCol) * lightCol * falloff;
        }

        void main() {
          vec3 geomN = normalize(vWorldNormal);
          vec3 rawT = vWorldTangent - geomN * dot(vWorldTangent, geomN);
          float tLen = length(rawT);
          vec3 T = tLen > 0.001 ? (rawT / tLen) : normalize(cross(geomN, abs(geomN.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
          vec3 B = normalize(cross(geomN, T));
          vec3 V = normalize(cameraPosition - vWorldPos);

          // Micro-textura procedural de PELO DIRECIONAL (fios alongados no eixo Z) vs ANÉIS NA CAUDA
          float isTail = smoothstep(0.16, 0.25, vTail);
          float isEar = smoothstep(0.10, 0.15, vTail) * (1.0 - isTail);

          // Coordenadas anisótropas para fios de pelo (curtos lateralmente, alongados ao longo do corpo)
          vec3 furCoord = vec3(vLocalPos.x * 58.0, vLocalPos.y * 58.0, vLocalPos.z * 16.0) + vec3(vTone * 19.0);
          float furStrand = noise3(furCoord);
          float furTuft = noise3(vec3(vLocalPos.x * 22.0, vLocalPos.y * 22.0, vLocalPos.z * 9.0) + vec3(vTone * 7.0));
          float furShiftT = noise3(furCoord + vec3(0.0, 0.0, 0.65));
          float furShiftB = noise3(furCoord + vec3(0.65, 0.0, 0.0));

          // Anéis sutis de pele na cauda
          float tailRings = sin(vLocalPos.z * 105.0 + furTuft * 2.5) * 0.5 + 0.5;
          float tailBump = cos(vLocalPos.z * 105.0 + furTuft * 2.5);

          // Perturbação real da normal (bump mapping procedural que elimina o aspecto plástico)
          float bumpT = mix((furStrand - furShiftT) * 1.15, tailBump * 0.35, isTail);
          float bumpB = mix((furStrand - furShiftB) * 1.35, (furTuft - 0.5) * 0.25, isTail);
          vec3 N = normalize(geomN + T * bumpT * 0.42 + B * bumpB * 0.48);

          // Variação orgânica de cor do pelo (carvão, marrom-sépia sujo, dorso mais escuro, flancos gastos)
          vec3 furCharcoal = vec3(0.045, 0.038, 0.036);
          vec3 furBrown    = vec3(0.135, 0.088, 0.064);
          vec3 furDusty    = vec3(0.175, 0.132, 0.102);
          vec3 furCol = mix(furCharcoal, furBrown, vTone);
          furCol = mix(furCol, furDusty, smoothstep(0.55, 0.92, furTuft) * 0.42);
          // Sombreamento fino entre mechas de pelo
          furCol *= (0.68 + 0.52 * furStrand);

          // Cor da orelha (pele escura levemente rosada-amarronzada) e da cauda (anéis sujos)
          vec3 earCol  = vec3(0.16, 0.095, 0.082);
          vec3 tailCol = vec3(0.22, 0.135, 0.105) * (0.78 + 0.34 * tailRings);

          vec3 baseCol = mix(furCol, earCol, isEar);
          baseCol = mix(baseCol, tailCol, isTail);

          // Rugosidade variável por mecha de pelo (acabamento seco-fibroso natural, sem parecer barro molhado)
          float furRough = mix(0.92, 0.56, smoothstep(0.38, 0.88, furStrand * 0.72 + furTuft * 0.28));
          float rough = mix(furRough, 0.54, isTail);
          float wetSheen = mix(smoothstep(0.52, 0.92, furTuft) * 0.55, 0.52, isTail);

          // Oclusão Ambiental (AO) de contato com o chão + profundidade de camadas na massa
          float groundAO = smoothstep(0.015, 0.145, vLocalPos.y);
          float crowdAO = mix(0.46, 1.0, clamp(vPile * 0.85 + 0.32, 0.0, 1.0));
          float ao = mix(0.24, 1.0, groundAO) * crowdAO;

          float earOrTail = max(isEar, isTail * 0.65);

          // Luz real recebida de todas as fontes de fogo (braseiro, 3 tochas, pederneira)
          vec3 fireCol = vec3(0.0);
          fireCol += evalFireLight(uBrazierPos, uBrazierPower * 3.0, uBrazierRadius, vec3(1.0, 0.50, 0.16), N, V, baseCol, rough, wetSheen, earOrTail, ao);
          fireCol += evalFireLight(uTorch0Pos,  uTorch0Power * 2.6,  uTorchRadius,   vec3(1.0, 0.56, 0.20), N, V, baseCol, rough, wetSheen, earOrTail, ao);
          fireCol += evalFireLight(uTorch1Pos,  uTorch1Power * 2.6,  uTorchRadius,   vec3(1.0, 0.56, 0.20), N, V, baseCol, rough, wetSheen, earOrTail, ao);
          fireCol += evalFireLight(uTorch2Pos,  uTorch2Power * 2.6,  uTorchRadius,   vec3(1.0, 0.56, 0.20), N, V, baseCol, rough, wetSheen, earOrTail, ao);
          fireCol += evalFireLight(uFlintPos,   uFlintPower * 2.8,   6.2,            vec3(1.0, 0.84, 0.46), N, V, baseCol, rough, wetSheen, earOrTail, ao);

          // No escuro absoluto (sem luz de fogo), o corpo do rato SOME 100% na escuridão — sobrando APENAS os olhos!
          float fireVis = smoothstep(0.006, 0.085, length(fireCol));

          // Luz ambiente de cripta só aparece proporcionalmente onde há fogo iluminando a cena
          float hemi = N.y * 0.5 + 0.5;
          float topRim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * max(0.0, N.y);
          vec3 ambient = (baseCol * mix(vec3(0.025, 0.03, 0.045), vec3(0.11, 0.14, 0.19), hemi) * ao
                       + vec3(0.028, 0.036, 0.055) * topRim * (0.55 + vPile * 1.15) * ao) * fireVis;

          vec3 col = fireCol + ambient;

          // Fog escuro suave fundindo os ratos na escuridão total longe da luz
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          col = mix(col, vec3(0.008, 0.007, 0.009) * fireVis, clamp(fogFactor * 0.78, 0.0, 0.92));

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

    let prevHoldingLitTorch = false;
    let prevHeldCount = 0;
    let ratReactionDelay = 0.0;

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
      update(dt, time, params, brazier, torchSys, baitSys, propsSys) {
        const count = Math.max(200, Math.min(MAX_RATS, Math.round(params.ratCount || 2200)));
        ratMesh.count = count;
        eyeMesh.count = count;

        const speedMult = (params.swarmSpeed || 100) / 100;
        // Raio real do braseiro varia dinamicamente com o combustível (enorme com chama forte, quase nulo em brasa!)
        const brazierRad = (brazier.effectiveRadius || 4.55) * (0.97 + 0.03 * Math.min(1.4, brazier.currentFlicker));
        const rScale = params.torchRadiusScale || 1.0;

        const flintActive = params.interactiveMouse && torchSys.flintFlash > 0.04;
        const flintRad = flintActive ? 2.15 * torchSys.flintFlash : 0.0;

        // Verifica se o jogador está segurando alguma tocha ACESA em uma das mãos
        const allTorches = torchSys.torches || [];
        let holdingLitTorch = false;
        for (let tIdx = 0; tIdx < allTorches.length; tIdx++) {
          const t = allTorches[tIdx];
          if ((t.location === 'left' || t.location === 'right') && t.intensity > 0.02) {
            holdingLitTorch = true;
            break;
          }
        }

        // Tempo de reação humano dos ratos:
        // - Quando o fogo da tocha acaba de apagar: ~0.85s antes do bote
        // - Quando o jogador acaba de pegar um objeto: ~0.72s para puxar a mão perto dos ratos
        if (prevHoldingLitTorch && !holdingLitTorch) {
          ratReactionDelay = Math.max(ratReactionDelay, 0.85);
        }
        prevHoldingLitTorch = holdingLitTorch;

        // Enquanto a janela do baú estiver aberta, os itens nas mãos estão na camada de manipulação (acima do cenário),
        // portanto não entram em contato com os ratos até a janela fechar!
        const inUiLayer = Boolean(propsSys && propsSys.isChestOpen && propsSys.isChestOpen());

        // Conta quantos itens estão atualmente nas mãos para detectar o momento exato em que algo é pego
        let curHeldCount = 0;
        for (let tIdx = 0; tIdx < allTorches.length; tIdx++) {
          if (allTorches[tIdx].location === 'left' || allTorches[tIdx].location === 'right') curHeldCount++;
        }
        if (propsSys) {
          const frags = propsSys.fragments || [];
          for (let fIdx = 0; fIdx < frags.length; fIdx++) {
            if (frags[fIdx].location === 'left' || frags[fIdx].location === 'right') curHeldCount++;
          }
          const fts = propsSys.fixedTorches || [];
          for (let ftIdx = 0; ftIdx < fts.length; ftIdx++) {
            if (fts[ftIdx].active && (fts[ftIdx].location === 'left' || fts[ftIdx].location === 'right')) curHeldCount++;
          }
        }
        if (baitSys) {
          if (baitSys.holding.left) curHeldCount++;
          if (baitSys.holding.right) curHeldCount++;
        }
        if (!inUiLayer && curHeldCount > prevHeldCount) {
          ratReactionDelay = Math.max(ratReactionDelay, 0.72);
        }
        prevHeldCount = curHeldCount;
        if (ratReactionDelay > 0) {
          ratReactionDelay = Math.max(0, ratReactionDelay - dt);
        }
        const canReactNow = ratReactionDelay <= 0.001;

        // Coleta tochas acesas (na mão OU no chão), TODOS os itens não-carne carregados nas mãos e tochas apagadas no chão
        const litTorches = [];
        const heldNonMeatItems = []; // { kind: 'torch'|'frag'|'fixedTorch', ref, x, z, attract, hits }
        const unlitGroundTorches = [];
        for (let tIdx = 0; tIdx < allTorches.length; tIdx++) {
          const t = allTorches[tIdx];
          if (t.location === 'consumed') continue;
          if (t.intensity > 0.02) {
            const isHeld = t.location === 'left' || t.location === 'right';
            const baseR = t.tier === 'lantern' ? 3.55 : (t.tier === 'large' ? 5.05 : 4.65);
            const rad = baseR * rScale * (0.38 + 0.62 * Math.min(1.0, t.intensity));
            litTorches.push({
              x: t.tipWorldPos.x - (isHeld ? 0.35 : 0.0),
              z: t.tipWorldPos.z - (isHeld ? 0.42 : 0.0),
              rad,
              intensity: t.intensity,
            });
          } else if (!inUiLayer && (t.location === 'left' || t.location === 'right') && params.interactiveMouse) {
            const dB = Math.hypot(t.pos.x - brazier.position.x, t.pos.z - brazier.position.z);
            heldNonMeatItems.push({
              kind: 'torch',
              ref: t,
              x: t.pos.x,
              z: t.pos.z,
              // Só vão para cima se NÃO houver tocha acesa protegendo e fora da luz do braseiro!
              attract: !holdingLitTorch && dB > brazierRad * 0.88,
              hits: 0,
            });
          } else if (t.location === 'ground' && t.burnState === 'out' && !t.ratContaminated) {
            unlitGroundTorches.push({ torch: t, x: t.pos.x, z: t.pos.z, stepped: false });
          }
        }

        // Adiciona fragmentos e Tochas Fixas apagadas carregados nas mãos + Varas com Carne fincadas no chão!
        const plantedMeatSticks = [];
        const heldMeats = [];
        if (propsSys) {
          const frags = propsSys.fragments || [];
          for (let fIdx = 0; fIdx < frags.length; fIdx++) {
            const f = frags[fIdx];
            if (f.type === 'meat_stick' && f.location === 'planted_stick') {
              // Vara com Carne fincada no chão: atrai os ratos e vai desgastando a base até quebrar!
              const dB = Math.hypot(f.pos.x - brazier.position.x, f.pos.z - brazier.position.z);
              if (dB > brazierRad * 0.85) {
                plantedMeatSticks.push({ frag: f, x: f.pos.x, z: f.pos.z, bites: 0 });
              }
            } else if (!inUiLayer && params.interactiveMouse && (f.location === 'left' || f.location === 'right')) {
              if (f.type === 'meat_stick') {
                // Vara com Carne na mão: mesmo comportamento da carne (ratos se aglomeram em volta da luz e derrubam se encostar!)
                heldMeats.push({ hand: f.location, frag: f, x: f.pos.x, z: f.pos.z, hits: 0, attractRad: holdingLitTorch ? 11.0 : 6.5 });
              } else {
                const dB = Math.hypot(f.pos.x - brazier.position.x, f.pos.z - brazier.position.z);
                heldNonMeatItems.push({
                  kind: 'frag',
                  ref: f,
                  x: f.pos.x,
                  z: f.pos.z,
                  attract: !holdingLitTorch && dB > brazierRad * 0.88,
                  hits: 0,
                });
              }
            }
          }
          if (!inUiLayer && params.interactiveMouse) {
            const fts = propsSys.fixedTorches || [];
            for (let ftIdx = 0; ftIdx < fts.length; ftIdx++) {
              const ft = fts[ftIdx];
              if (ft.active && (ft.location === 'left' || ft.location === 'right')) {
                const dB = Math.hypot(ft.pos.x - brazier.position.x, ft.pos.z - brazier.position.z);
                heldNonMeatItems.push({
                  kind: 'fixedTorch',
                  ref: ft,
                  x: ft.pos.x,
                  z: ft.pos.z,
                  attract: !holdingLitTorch && dB > brazierRad * 0.88,
                  hits: 0,
                });
              }
            }
          }
        }

        // Adiciona também todas as Tochas Fixas fincadas no chão que estiverem acesas!
        // Por ser mais alta e ter luz mais suave/fraca, os ratos chegam mais perto dela (raio menor que a tocha comum!)
        if (propsSys && propsSys.fixedTorches) {
          for (let ftIdx = 0; ftIdx < propsSys.fixedTorches.length; ftIdx++) {
            const ft = propsSys.fixedTorches[ftIdx];
            if (!ft.active || ft.location !== 'ground' || ft.intensity <= 0.02) continue;
            const rad = 2.70 * rScale * (0.42 + 0.58 * Math.min(1.0, ft.intensity));
            litTorches.push({
              x: ft.pos.x,
              z: ft.pos.z,
              rad,
              intensity: ft.intensity * 0.72,
            });
          }
        }

        // Adiciona também Estopins ativos ('activeFlares') e Mini-Piras acesas ('miniPyres') na repulsão de luz!
        if (propsSys && propsSys.activeFlares) {
          for (let flIdx = 0; flIdx < propsSys.activeFlares.length; flIdx++) {
            const fl = propsSys.activeFlares[flIdx];
            if (!fl.active || fl.intensity <= 0.02) continue;
            litTorches.push({ x: fl.x, z: fl.z, rad: 5.2 * rScale * Math.min(1.1, fl.intensity), intensity: fl.intensity });
          }
        }
        if (propsSys && propsSys.miniPyres) {
          for (let mpIdx = 0; mpIdx < propsSys.miniPyres.length; mpIdx++) {
            const mp = propsSys.miniPyres[mpIdx];
            if (!mp.active || mp.location !== 'ground' || mp.intensity <= 0.02) continue;
            litTorches.push({
              x: mp.pos.x,
              z: mp.pos.z,
              rad: 4.15 * rScale * (0.42 + 0.58 * Math.min(1.0, mp.intensity)),
              intensity: mp.intensity,
            });
          }
        }

        // Fragmentos de carvão/madeira/trapo/ferro pousados no chão: ratos podem movimentá-los!
        const groundFragments = [];
        if (propsSys && propsSys.fragments) {
          for (let fIdx = 0; fIdx < propsSys.fragments.length; fIdx++) {
            const f = propsSys.fragments[fIdx];
            if (f.location !== 'ground') continue;
            groundFragments.push({ frag: f, x: f.pos.x, z: f.pos.z, pushX: 0, pushZ: 0, carriers: 0 });
          }
        }

        // Carne segurada na mão esquerda ou direita (somente no ambiente 3D, fora da UI do baú!)
        if (!inUiLayer && baitSys && params.interactiveMouse) {
          const hNames = ['left', 'right'];
          for (let h = 0; h < 2; h++) {
            const hn = hNames[h];
            if (!baitSys.holding[hn]) continue;
            const mp = baitSys.handMeatPos[hn];
            heldMeats.push({ hand: hn, x: mp.x, z: mp.z, hits: 0, attractRad: holdingLitTorch ? 11.0 : 6.0 });
          }
        }

        // Filtra pedaços de carne ativos no chão que não estejam diretamente sob fogo intenso
        const activeBaits = [];
        const baits = baitSys ? baitSys.baits : [];
        if (baits && baits.length) {
          for (let b = 0; b < baits.length; b++) {
            const bt = baits[b];
            bt.eatingCount = 0;
            if (!bt.active || bt.amount <= 0 || bt.falling) continue;
            const dB = Math.hypot(bt.x - brazier.position.x, bt.z - brazier.position.z);
            if (dB < brazierRad * 0.85) continue;
            activeBaits.push(bt);
          }
        }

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
        const fx = torchSys.flintPos.x;
        const fz = torchSys.flintPos.z;

        const matArray = ratMesh.instanceMatrix.array;
        const eAx0 = edgeAx[0], eAz0 = edgeAz[0], eNx0 = edgeNx[0], eNz0 = edgeNz[0];
        const eAx1 = edgeAx[1], eAz1 = edgeAz[1], eNx1 = edgeNx[1], eNz1 = edgeNz[1];
        const eAx2 = edgeAx[2], eAz2 = edgeAz[2], eNx2 = edgeNx[2], eNz2 = edgeNz[2];
        const eAx3 = edgeAx[3], eAz3 = edgeAz[3], eNx3 = edgeNx[3], eNz3 = edgeNz[3];

        // 2. Atualiza cada rato
        for (let i = 0; i < count; i++) {
          let x = rx[i];
          let z = rz[i];
          const curVx = vx[i];
          const curVz = vz[i];

          // Campo de fluxo incompressível (curl/divergence-free): nunca acumula ratos num canto da tela!
          const flowX =
            Math.sin(z * 0.17 + time * 0.34) * 1.45 +
            Math.cos((x - z) * 0.11 - time * 0.23) * 0.95;
          const flowZ =
            Math.cos(x * 0.17 - time * 0.31) * 1.45 +
            Math.cos((x - z) * 0.11 - time * 0.23) * 0.95;

          let ax = flowX;
          let az = flowZ;

          // Agitação nervosa individual
          jitterTimer[i] -= dt;
          if (jitterTimer[i] <= 0) {
            jitterTimer[i] = 0.28 + Math.random() * 0.95;
            jitterAngle[i] = Math.random() * Math.PI * 2;
          }
          ax += Math.cos(jitterAngle[i]) * 2.6;
          az += Math.sin(jitterAngle[i]) * 2.6;

          // Itens carregados na mão (tocha apagada, fragmento, tocha fixa apagada):
          // Respeita o tempo de reação dos ratos (canReactNow) ao pegar algo ou quando o fogo apaga!
          if (canReactNow) {
            for (let u = 0; u < heldNonMeatItems.length; u++) {
              const it = heldNonMeatItems[u];
              const dxU = it.x - x;
              const dzU = it.z - z;
              const dU = Math.hypot(dxU, dzU) || 0.001;
              if (it.attract && dU < 8.5) {
                const rush = 19.5 * (1.0 - dU / 8.5) + 4.8;
                ax += (dxU / dU) * rush;
                az += (dzU / dU) * rush;
              }
              if (dU < 0.72) {
                it.hits++;
              }
            }
          }

          // Vara com Carne FINCADA NO CHÃO ('planted_stick'): atrai os ratos para roer a base até quebrar!
          for (let ms = 0; ms < plantedMeatSticks.length; ms++) {
            const pms = plantedMeatSticks[ms];
            const dxS = pms.x - x;
            const dzS = pms.z - z;
            const dS = Math.hypot(dxS, dzS) || 0.001;
            if (dS < 11.5) {
              const pullS = 24.0 * (1.0 - dS / 11.5) + 5.5;
              ax += (dxS / dS) * pullS;
              az += (dzS / dS) * pullS;
              if (dS < 1.15) {
                pms.bites++;
              }
            }
          }

          // Se há carne segurada na mão: ratos cercam a borda da luz da tocha tentando atacar (e derrubam se encostar!)
          for (let m = 0; m < heldMeats.length; m++) {
            const hm = heldMeats[m];
            const dxM = hm.x - x;
            const dzM = hm.z - z;
            const dM = Math.hypot(dxM, dzM) || 0.001;
            if (dM < hm.attractRad) {
              const pullM = holdingLitTorch
                ? (20.0 * (1.0 - dM / hm.attractRad) + 4.5)
                : (13.0 * (1.0 - dM / hm.attractRad) + 2.2);
              ax += (dxM / dM) * pullM;
              az += (dzM / dM) * pullM;
              if (canReactNow && dM < 0.72) {
                hm.hits++;
              }
            }
          }

          // Verifica se o rato passou por cima de alguma tocha apagada no chão (inutiliza para pederneira!)
          for (let ug = 0; ug < unlitGroundTorches.length; ug++) {
            const ugt = unlitGroundTorches[ug];
            if (!ugt.stepped) {
              const dUG = Math.hypot(ugt.x - x, ugt.z - z);
              if (dUG < 0.85) {
                ugt.stepped = true;
              }
            }
          }

          // Verifica se o rato passou por algum fragmento de carvão/madeira no chão (para possivelmente movimentá-lo!)
          for (let gf = 0; gf < groundFragments.length; gf++) {
            const gfo = groundFragments[gf];
            const dGF = Math.hypot(gfo.x - x, gfo.z - z);
            if (dGF < 0.90) {
              gfo.carriers++;
              // Usa a direção real em que o rato está se movendo (mais uma leve variação orgânica)
              gfo.pushX += curVx + (Math.random() - 0.5) * 0.8;
              gfo.pushZ += curVz + (Math.random() - 0.5) * 0.8;
            }
          }

          // Verifica atração por pedaços de carne no chão
          let feeding = false;
          let feedStrength = 0.0;
          let feedX = 0;
          let feedZ = 0;
          if (activeBaits.length > 0) {
            let bestDist = 9.5;
            let bestBait = null;
            for (let b = 0; b < activeBaits.length; b++) {
              const bt = activeBaits[b];
              const d = Math.hypot(bt.x - x, bt.z - z);
              if (d < bestDist) {
                bestDist = d;
                bestBait = bt;
              }
            }
            if (bestBait) {
              const dxB = bestBait.x - x;
              const dzB = bestBait.z - z;
              const invD = 1.0 / (bestDist || 0.001);
              // Ratos correm em frenesi para cima da carne e se amontoam para comer
              const pull = bestDist < 1.35 ? (18.0 * (bestDist / 1.35)) : (26.0 * (1.0 - bestDist / 9.5) + 6.0);
              ax += dxB * invD * pull;
              az += dzB * invD * pull;
              if (bestDist < 1.55) {
                feeding = true;
                feedStrength = 1.0 - bestDist / 1.55;
                feedX = bestBait.x;
                feedZ = bestBait.z;
                bestBait.eatingCount++;
              }
            }
          }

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
          // Quando estão comendo a carne, permitem amontoar muito mais juntos!
          const sepRadius = feeding ? 0.34 : 0.74;
          const sepRadiusSq = sepRadius * sepRadius;
          const sepGain = feeding ? 7.5 : 14.5;

          for (let dz = -1; dz <= 1 && checked < 14; dz++) {
            const rowOff = (gz + dz) * GRID_W;
            for (let dx = -1; dx <= 1 && checked < 14; dx++) {
              let j = cellHead[rowOff + gx + dx];
              while (j !== -1 && checked < 14) {
                if (j !== i) {
                  const ddx = x - rx[j];
                  const ddz = z - rz[j];
                  const d2 = ddx * ddx + ddz * ddz;
                  if (d2 < sepRadiusSq && d2 > 0.0001) {
                    const distN = Math.sqrt(d2);
                    const push = (sepRadius - distN) * sepGain / distN;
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

          let panic = feeding ? 0.65 : 0.0;

          // Fotofobia: Braseiro Principal — SEM atração! Se a luz está na frente, o rato DESVIA e segue caminho
          {
            const ddx = x - bx;
            const ddz = z - bz;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            const avoidOuter = brazierRad + 2.0;
            if (dist < brazierRad) {
              const t = 1.0 - dist / brazierRad;
              const repel = 28.0 + t * 62.0;
              ax += (ddx / dist) * repel;
              az += (ddz / dist) * repel;
              panic = Math.max(panic, 0.85 + t);
              feeding = false;
            } else if (dist < avoidOuter) {
              const nx = ddx / dist;
              const nz = ddz / dist;
              // Se o rato está indo em direção à luz, desvia tangencialmente contornando a clareira
              const approach = -(curVx * nx + curVz * nz);
              const k = 1.0 - (dist - brazierRad) / 2.0;
              if (approach > -0.4) {
                // Escolhe lado tangencial coerente com o movimento atual do rato
                const crossSide = (curVx * (-nz) + curVz * nx) >= 0 ? 1.0 : -1.0;
                const tangX = -nz * crossSide;
                const tangZ =  nx * crossSide;
                const steer = (7.5 + Math.max(0, approach) * 4.5) * k;
                ax += tangX * steer + nx * (4.5 * k);
                az += tangZ * steer + nz * (4.5 * k);
              } else {
                ax += nx * (2.5 * k);
                az += nz * (2.5 * k);
              }
            }
          }

          // Fotofobia: todas as tochas acesas (na mão ou deixadas acesas no chão!)
          for (let lt = 0; lt < litTorches.length; lt++) {
            const tr = litTorches[lt];
            const ddx = x - tr.x;
            const ddz = z - tr.z;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            const avoidOuter = tr.rad + 1.8;
            if (dist < tr.rad) {
              const t = 1.0 - dist / tr.rad;
              const repel = (32.0 + t * 72.0) * Math.min(1.15, tr.intensity);
              ax += (ddx / dist) * repel;
              az += (ddz / dist) * repel;
              panic = Math.max(panic, 1.0 + t);
              feeding = false;
            } else if (dist < avoidOuter) {
              const nx = ddx / dist;
              const nz = ddz / dist;
              const approach = -(curVx * nx + curVz * nz);
              const k = 1.0 - (dist - tr.rad) / 1.8;
              if (approach > -0.3) {
                const crossSide = (curVx * (-nz) + curVz * nx) >= 0 ? 1.0 : -1.0;
                const tangX = -nz * crossSide;
                const tangZ =  nx * crossSide;
                const steer = (8.5 + Math.max(0, approach) * 5.0) * k * Math.min(1.0, tr.intensity);
                ax += tangX * steer + nx * (4.8 * k);
                az += tangZ * steer + nz * (4.8 * k);
              }
            }
          }

          // Flash rápido da pederneira (micro-susto local)
          if (flintActive) {
            const ddx = x - fx;
            const ddz = z - fz;
            const dist = Math.hypot(ddx, ddz) || 0.001;
            if (dist < flintRad) {
              const t = 1.0 - dist / flintRad;
              const repel = 22.0 * t * torchSys.flintFlash;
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
          let nvx = curVx * damping + ax * dt;
          let nvz = curVz * damping + az * dt;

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

          // Clamp rígido suave fora do frustum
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

          // Empilhamento vertical 3D (mais alto quando estão se amontoando sobre a carne!)
          const densityFactor = Math.min(1.0, Math.max(0.0, (neighbors - 1.2) / 5.5));
          const feedPile = feeding ? feedStrength * (0.28 + layerPref[i] * 0.58) : 0.0;
          const pileTarget =
            (densityFactor * (0.06 + layerPref[i] * 0.34) + feedPile) *
            (0.85 + 0.25 * Math.sin(time * (feeding ? 9.0 : 5.2) + phaseArr[i]));
          ry[i] += (pileTarget - ry[i]) * Math.min(1.0, dt * 9.0);

          // Orientação do rato (segue o movimento ou morde a carne quando está comendo)
          let targetAngle = heading[i];
          if (feeding) {
            targetAngle = Math.atan2(feedX - x, feedZ - z) + Math.sin(time * 14.0 + phaseArr[i]) * 0.22;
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

        // Se os ratos encostaram em QUALQUER item carregado na mão (após a janela de reação), derrubam no chão!
        for (let u = 0; u < heldNonMeatItems.length; u++) {
          const it = heldNonMeatItems[u];
          if (it.hits >= 2) {
            if (it.kind === 'torch') {
              torchSys.knockOutOfHand(it.ref);
            } else if (it.kind === 'frag' && propsSys) {
              propsSys.knockFragmentOutOfHand(it.ref);
            } else if (it.kind === 'fixedTorch' && propsSys) {
              propsSys.knockFixedTorchOutOfHand(it.ref);
            }
          }
        }

        // Se ratos passaram por cima de uma tocha apagada no chão, ela não pode mais ser acesa com pederneira!
        for (let ug = 0; ug < unlitGroundTorches.length; ug++) {
          if (unlitGroundTorches[ug].stepped) {
            torchSys.markRatContaminated(unlitGroundTorches[ug].torch);
          }
        }

        // Se ratos alcançaram fragmentos de carvão/madeira no chão, arrastam-nos para mais longe!
        if (propsSys) {
          for (let gf = 0; gf < groundFragments.length; gf++) {
            const gfo = groundFragments[gf];
            if (gfo.carriers >= 1) {
              const pLen = Math.hypot(gfo.pushX, gfo.pushZ) || 1.0;
              propsSys.dragFragmentByRats(gfo.frag, gfo.pushX / pLen, gfo.pushZ / pLen, dt);
            }
          }
        }

        // Desgaste da base da Vara com Carne fincada no chão conforme os ratos roem a base até quebrar!
        for (let ms = 0; ms < plantedMeatSticks.length; ms++) {
          if (plantedMeatSticks[ms].bites > 0) {
            plantedMeatSticks[ms].frag.stickLife -= dt * (0.45 + Math.min(3.2, plantedMeatSticks[ms].bites * 0.14));
          }
        }

        // Se a carne (ou Vara com Carne) segurada na mão encostou nos ratos (após a janela de reação), cai no chão para ser consumida!
        for (let m = 0; m < heldMeats.length; m++) {
          if (heldMeats[m].hits >= 2) {
            if (heldMeats[m].frag && propsSys) {
              propsSys.knockFragmentOutOfHand(heldMeats[m].frag);
            } else {
              baitSys.dropHeldMeat(heldMeats[m].hand);
            }
          }
        }

        ratMesh.instanceMatrix.needsUpdate = true;
        animAttrRat.needsUpdate = true;
        animAttrEye.needsUpdate = true;

        // Atualiza uniforms de iluminação dos ratos e olhos (todas as 3 tochas + braseiro + pederneira)
        ratMat.uniforms.uTime.value = time;
        ratMat.uniforms.uBrazierPos.value.copy(brazier.light.position);
        ratMat.uniforms.uBrazierPower.value = brazier.currentFlicker;
        ratMat.uniforms.uBrazierRadius.value = Math.max(2.2, brazierRad * 2.4);

        // Coleta as até 3 luzes de tochas mais fortes (portáteis + fixas) para iluminar o pelo dos ratos
        const shaderLights = [];
        for (let ti = 0; ti < allTorches.length; ti++) {
          if (allTorches[ti].intensity > 0.01) {
            shaderLights.push({ pos: allTorches[ti].light.position, power: allTorches[ti].intensity });
          }
        }
        if (propsSys && propsSys.fixedTorches) {
          for (let fi = 0; fi < propsSys.fixedTorches.length; fi++) {
            const ft = propsSys.fixedTorches[fi];
            if (ft.active && ft.location === 'ground' && ft.intensity > 0.01) {
              shaderLights.push({ pos: ft.light.position, power: ft.intensity * 0.62 });
            }
          }
        }
        if (propsSys && propsSys.activeFlares) {
          for (let fli = 0; fli < propsSys.activeFlares.length; fli++) {
            const fl = propsSys.activeFlares[fli];
            if (fl.active && fl.intensity > 0.01) {
              shaderLights.push({ pos: fl.light.position, power: fl.intensity * 1.15 });
            }
          }
        }
        if (propsSys && propsSys.miniPyres) {
          for (let mpi = 0; mpi < propsSys.miniPyres.length; mpi++) {
            const mp = propsSys.miniPyres[mpi];
            if (mp.active && mp.location === 'ground' && mp.intensity > 0.01) {
              shaderLights.push({ pos: mp.light.position, power: mp.intensity });
            }
          }
        }
        shaderLights.sort((a, b) => b.power - a.power);

        if (shaderLights[0]) {
          ratMat.uniforms.uTorch0Pos.value.copy(shaderLights[0].pos);
          ratMat.uniforms.uTorch0Power.value = shaderLights[0].power;
        } else {
          ratMat.uniforms.uTorch0Power.value = 0.0;
        }
        if (shaderLights[1]) {
          ratMat.uniforms.uTorch1Pos.value.copy(shaderLights[1].pos);
          ratMat.uniforms.uTorch1Power.value = shaderLights[1].power;
        } else {
          ratMat.uniforms.uTorch1Power.value = 0.0;
        }
        if (shaderLights[2]) {
          ratMat.uniforms.uTorch2Pos.value.copy(shaderLights[2].pos);
          ratMat.uniforms.uTorch2Power.value = shaderLights[2].power;
        } else {
          ratMat.uniforms.uTorch2Power.value = 0.0;
        }
        ratMat.uniforms.uTorchRadius.value = 9.0 * rScale;

        ratMat.uniforms.uFlintPos.value.copy(torchSys.flintLight.position);
        ratMat.uniforms.uFlintPower.value = flintActive ? torchSys.flintFlash : 0.0;

        eyeMat.uniforms.uTime.value = time;
        eyeMat.uniforms.uBrightness.value = (params.eyeBrightness || 115) / 100;
      },
    };
  }

  global.PlagueRats = {
    createRatSwarm,
  };
})(window);
