(function () {
  'use strict';

  const urlParams = new URLSearchParams(window.location.search);
  const isPreview = urlParams.has('preview');
  const isDebug = urlParams.has('debug') || isPreview;
  const isDemoBait = urlParams.has('demoBait');

  const params = {
    ratCount: 2200,
    swarmSpeed: 100,
    brazierRadiusScale: 1.0,
    torchRadiusScale: 1.0,
    torchDuration: 22,
    torchDurationVariance: 45,
    eyeColor: 0,
    eyeBrightness: 115,
    stoneTone: 0,
    activeTool: 0,
    relightAtBrazier: true,
    interactiveMouse: true,
    showGui: isPreview,
    // Flags de Debug (somente para testes no preview/debug)
    debugInfiniteTorches: false,
    debugInfiniteBrazier: false,
    debugInstantCraft: false,
    debugChestAlwaysOpen: false,
    igniteTorch: () => {
      if (torch) {
        const t = torch.getAnyHeldTorch() || torch.torches[0];
        if (t) torch.igniteTorch(t, true);
      }
    },
    strikeFlint: () => {
      if (torch) {
        const t = torch.getAnyHeldTorch() || torch.torches[0];
        if (t) torch.emitFlintSparks(t.tipWorldPos.x, t.tipWorldPos.y, t.tipWorldPos.z, false);
      }
    },
    extinguishTorch: () => {
      if (torch) {
        const t = torch.getAnyHeldTorch();
        if (t) torch.extinguishTorch(t, false);
      }
    },
  };

  const canvas = document.getElementById('plague-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  if (THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.0125);

  // Câmera 3/4 isométrica com FOV estreito para profundidade cinematográfica + zoom suave com scroll
  const BASE_CAM_OFFSET = new THREE.Vector3(11.0, 19.5, 17.5);
  const ZOOM_MIN = 1.0;
  const ZOOM_MAX = 1.85;
  let camZoom = 1.0;
  let camTargetZoom = 1.0;
  const camTargetLook = new THREE.Vector3(0, 0, 0);
  const camDesiredLook = new THREE.Vector3(0, 0, 0);

  const camera = new THREE.PerspectiveCamera(
    34,
    window.innerWidth / window.innerHeight,
    0.5,
    120
  );
  camera.position.copy(BASE_CAM_OFFSET);
  camera.lookAt(camTargetLook);

  function applyCameraTransform() {
    camera.position.copy(camTargetLook).addScaledVector(BASE_CAM_OFFSET, 1.0 / camZoom);
    camera.lookAt(camTargetLook);
    camera.updateMatrixWorld();
  }

  // Luz ambiente fria de cripta/luar (inicia em 0 no escuro absoluto e sobe suavemente quando há fogo ativo)
  const hemiLight = new THREE.HemisphereLight(0x4b689c, 0x080a10, 0.0);
  scene.add(hemiLight);

  const moonRimLight = new THREE.DirectionalLight(0x4d6b9e, 0.0);
  moonRimLight.position.set(-14, 22, -16);
  scene.add(moonRimLight);

  // Braseiro principal (foco fixo mantendo uma clareira permanente)
  const brazierPos = new THREE.Vector3(-2.6, 0, -0.6);

  // Piso medieval PBR multi-camada com anisotropia máxima da GPU e 9 zonas de descoberta
  const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy
    ? renderer.capabilities.getMaxAnisotropy()
    : 16;
  const stoneFloor = window.PlagueEnv.createStoneFloor(scene, brazierPos, params.stoneTone, maxAniso);

  const brazier = window.PlagueEnv.createBrazier(scene, brazierPos);

  // Sistema de 3 Tochas Reais (duas mãos, 3 estados, vento, arremesso e pederneira)
  const torch = window.PlagueTorch.createTorchSystem(scene, brazier.glowTex, brazierPos);

  // Sistema de Isca de Carne (duas mãos, arremesso físico e manchas de sangue)
  const baitSystem = window.PlagueBait.createBaitSystem(scene);

  // Baú 3D (6 slots), Poste Alto de Carne e Fragmentos de Carvão/Madeira
  const sceneProps = window.PlagueProps.createSceneProps(scene, brazierPos, torch, baitSystem);

  // Interface da janela rústica de slots do baú (ZERO texto — apenas ilustrações orgânicas dos 4 materiais!)
  const chestModalEl = document.getElementById('chest-modal');
  const chestSlotsEl = document.getElementById('chest-slots');
  const chestCloseEl = document.getElementById('chest-close');
  const craftLoaderEl = document.getElementById('craft-loader');
  const craftRingFillEl = document.getElementById('craft-ring-fill');
  const pointerDotEl = document.getElementById('pointer-dot');
  const hoverItemBadgeEl = document.getElementById('hover-item-badge');
  const handOverlayEl = document.getElementById('hand-overlay');
  const handOverlayLeftEl = document.getElementById('hand-overlay-left');
  const handOverlayRightEl = document.getElementById('hand-overlay-right');
  const CRAFT_RING_CIRC = 144.51;

  function buildRusticItemSvg(type, potency) {
    const p = typeof potency === 'number' ? potency : 1.0;
    const scale = (0.88 + Math.max(0, Math.min(1, (p - 0.6) / 0.85)) * 0.16).toFixed(2);
    const wrap = (inner, useScale) =>
      `<svg class="chest-item-svg" width="54" height="54" viewBox="0 0 64 64"${useScale ? ` style="transform:scale(${scale})"` : ''}>${inner}</svg>`;

    if (type === 'wood') {
      // 2 toras de lenha cruzadas em X com pontas cortadas claras (inconfundível de Cabo e Tábua)
      return wrap(
        `<g stroke="#1c120a" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M12 46 L46 14 L54 22 L20 54 Z" fill="#7c5634"/>` +
        `<path d="M14 44 L46 14 L50 18 L18 48 Z" fill="#9c7046" stroke="none"/>` +
        `<ellipse cx="16" cy="50" rx="5.5" ry="4.2" transform="rotate(-43 16 50)" fill="#dfc093"/>` +
        `<path d="M14 18 L22 10 L54 42 L46 50 Z" fill="#8b613b"/>` +
        `<path d="M18 14 L22 10 L54 42 L50 46 Z" fill="#ad8052" stroke="none"/>` +
        `<ellipse cx="50" cy="46" rx="5.5" ry="4.2" transform="rotate(-45 50 46)" fill="#e6c99e"/>` +
        `<circle cx="50" cy="46" r="1.8" fill="none" stroke="#8a623c" stroke-width="1.2"/>` +
        `<path d="M24 20 L42 38 M26 42 L44 24" stroke="#472d18" stroke-width="1.5" stroke-linecap="round"/>` +
        `</g>`,
        true
      );
    }
    if (type === 'pole') {
      // Haste longa e fina na diagonal com amarrações de corda clara nas pontas
      return wrap(
        `<g stroke="#1c120a" stroke-width="2" stroke-linejoin="round">` +
        `<path d="M8 52 L52 8 L57 13 L13 57 Z" fill="#8d6640"/>` +
        `<path d="M10 50 L52 8 L54 10 L12 52 Z" fill="#b4895c" stroke="none"/>` +
        `<path d="M17 42 L23 48 M20 39 L26 45" stroke="#d8c39e" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="M39 20 L45 26 M42 17 L48 23" stroke="#d8c39e" stroke-width="2.6" stroke-linecap="round"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'plank') {
      // Prancha retangular larga horizontal com 4 pregos metálicos nos cantos
      return wrap(
        `<g stroke="#1d130b" stroke-width="2.2" stroke-linejoin="round">` +
        `<rect x="6" y="18" width="52" height="28" rx="2.5" fill="#936a40"/>` +
        `<rect x="8" y="20" width="48" height="8" fill="#b58756" stroke="none"/>` +
        `<path d="M8 31 L56 31 M8 39 L56 39" stroke="#57391e" stroke-width="1.6"/>` +
        `<circle cx="13" cy="24" r="2.3" fill="#b7c2cc" stroke="#1b1c1e" stroke-width="1.2"/>` +
        `<circle cx="51" cy="24" r="2.3" fill="#b7c2cc" stroke="#1b1c1e" stroke-width="1.2"/>` +
        `<circle cx="13" cy="40" r="2.3" fill="#b7c2cc" stroke="#1b1c1e" stroke-width="1.2"/>` +
        `<circle cx="51" cy="40" r="2.3" fill="#b7c2cc" stroke="#1b1c1e" stroke-width="1.2"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'cloth') {
      // Pedaço solto de tecido rasgado claro bege-areia com trama visível
      return wrap(
        `<g stroke="#292017" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M10 18 L27 11 L52 16 L47 31 L54 45 L38 51 L26 45 L11 50 L15 33 Z" fill="#cbb696"/>` +
        `<path d="M13 20 L27 14 L49 18 L46 26 L15 28 Z" fill="#dfd0b6" stroke="none" opacity="0.8"/>` +
        `<path d="M16 25 Q31 20 46 25 M14 35 Q30 30 47 36 M15 44 Q30 40 44 45" fill="none" stroke="#6f5d47" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M24 14 L26 44 M38 15 L36 48" stroke="#8b775d" stroke-width="1.2" opacity="0.7"/>` +
        `</g>`,
        true
      );
    }
    if (type === 'thick_cloth') {
      // Rolo grosso e compacto de tecido com espiral na ponta e 2 faixas de amarração
      return wrap(
        `<g stroke="#261e16" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M14 18 L46 18 C52 18 55 24 55 32 C55 40 52 46 46 46 L14 46 C9 46 6 40 6 32 C6 24 9 18 14 18 Z" fill="#bfa886"/>` +
        `<path d="M14 20 L44 20 L44 28 L12 28 Z" fill="#d9c6a6" stroke="none" opacity="0.85"/>` +
        `<ellipse cx="47" cy="32" rx="7" ry="14" fill="#9a8364"/>` +
        `<path d="M47 24 C50 24 51 28 51 32 C51 36 48 39 46 38 C44 37 44 33 46 31" fill="none" stroke="#3c3023" stroke-width="1.8" stroke-linecap="round"/>` +
        `<path d="M21 18 L21 46 M33 18 L33 46" stroke="#523b24" stroke-width="3.4"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'iron') {
      // Cantoneira/barra metálica em L cinza-aço com brilho frio e ferrugem cobre
      return wrap(
        `<g stroke="#14181d" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M14 12 L28 12 L28 38 L52 38 L52 52 L14 52 Z" fill="#6f7b87"/>` +
        `<path d="M16 14 L25 14 L25 41 L50 41 L50 45 L16 45 Z" fill="#9aa7b4" stroke="none" opacity="0.85"/>` +
        `<path d="M20 42 L34 40 L32 49 L18 50 Z" fill="#a8562b" stroke="none" opacity="0.72"/>` +
        `<circle cx="21" cy="20" r="2.2" fill="#2c333a" stroke="none"/>` +
        `<circle cx="21" cy="45" r="2.2" fill="#2c333a" stroke="none"/>` +
        `<circle cx="44" cy="45" r="2.2" fill="#2c333a" stroke="none"/>` +
        `</g>`,
        true
      );
    }
    if (type === 'iron_plate') {
      // Chapa quadrada pesada de aço com chanfro brilhante e 4 rebites
      return wrap(
        `<g stroke="#14181d" stroke-width="2.3" stroke-linejoin="round">` +
        `<rect x="10" y="10" width="44" height="44" rx="4" fill="#66727e"/>` +
        `<polygon points="12,12 52,12 46,18 18,18 18,46 12,52" fill="#9aa8b6" stroke="none" opacity="0.8"/>` +
        `<rect x="18" y="18" width="28" height="28" rx="2" fill="#545f6a" stroke="#2c333b" stroke-width="1.5"/>` +
        `<path d="M24 28 L39 24 L37 36 L22 38 Z" fill="#a65329" stroke="none" opacity="0.65"/>` +
        `<circle cx="16" cy="16" r="2.4" fill="#cfd8e0" stroke="#1b2026" stroke-width="1.1"/>` +
        `<circle cx="48" cy="16" r="2.4" fill="#cfd8e0" stroke="#1b2026" stroke-width="1.1"/>` +
        `<circle cx="16" cy="48" r="2.4" fill="#cfd8e0" stroke="#1b2026" stroke-width="1.1"/>` +
        `<circle cx="48" cy="48" r="2.4" fill="#cfd8e0" stroke="#1b2026" stroke-width="1.1"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'dense_coal') {
      // Bloco mineral maciço escuro com fissuras incandescentes laranja-vermelhas bem visíveis
      return wrap(
        `<g stroke="#090709" stroke-width="2.3" stroke-linejoin="round">` +
        `<polygon points="12,44 8,24 22,9 44,9 56,24 52,45 36,55 18,53" fill="#242026"/>` +
        `<polygon points="22,9 44,9 45,25 21,27" fill="#3d3740"/>` +
        `<polygon points="44,9 56,24 49,38 45,25" fill="#2f2a32"/>` +
        `<path d="M18 28 L31 24 L46 27 M31 24 L34 42 M22 43 L34 42 L45 37" fill="none" stroke="#ff5e1a" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="M24 26 L31 24 L39 26 M31 24 L33 36" fill="none" stroke="#ffd066" stroke-width="1.2" stroke-linecap="round"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'flare_bundle') {
      // Trouxa redonda amarrada em cruz com pavio longo e faísca estrelada acesa na ponta
      return wrap(
        `<g stroke="#1b140f" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M32 22 Q36 10 47 13" fill="none" stroke="#c89f68" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="30" cy="39" r="17" fill="#7d6750"/>` +
        `<path d="M18 32 Q30 24 42 32" fill="none" stroke="#9e8569" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="M17 31 L43 47 M17 47 L43 31" stroke="#36271b" stroke-width="3.2" stroke-linecap="round"/>` +
        `<polygon points="49,5 51,11 57,13 51,15 49,21 47,15 41,13 47,11" fill="#ff9e2c" stroke="#ff4e00" stroke-width="1.2"/>` +
        `<circle cx="49" cy="13" r="2.6" fill="#fff2a6" stroke="none"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'meat') {
      // Corte de carne vermelho-carmesim vivo com osso/marmorização clara
      return wrap(
        `<g stroke="#290908" stroke-width="2.3" stroke-linejoin="round">` +
        `<path d="M10 38 C7 22 20 12 37 13 C51 14 57 25 53 38 C49 49 34 53 22 50 C14 48 11 43 10 38 Z" fill="#9e2722"/>` +
        `<path d="M16 32 C16 21 26 17 39 18 C46 19 49 24 48 31 C40 27 25 28 16 32 Z" fill="#bf3932" stroke="none" opacity="0.8"/>` +
        `<ellipse cx="36" cy="33" rx="6.5" ry="5" transform="rotate(-18 36 33)" fill="#e7d6ba" stroke="#5b3d2b" stroke-width="1.6"/>` +
        `<circle cx="36" cy="33" r="2.2" fill="#8f362c" stroke="none"/>` +
        `<path d="M17 39 Q25 35 30 41 M42 40 Q47 38 49 33" fill="none" stroke="#e5c8ad" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'meat_stick') {
      // Haste diagonal com pedaço de carne vermelho espetado na ponta superior
      return wrap(
        `<g stroke="#1c110a" stroke-width="2.1" stroke-linejoin="round">` +
        `<path d="M8 53 L41 20 L46 25 L13 58 Z" fill="#8d6640"/>` +
        `<path d="M35 19 C36 9 47 6 54 12 C60 18 57 29 47 30 C39 31 35 25 35 19 Z" fill="#a62923" stroke="#2a0908"/>` +
        `<ellipse cx="47" cy="19" rx="3.8" ry="2.8" transform="rotate(-25 47 19)" fill="#ead8bc" stroke="none"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'lantern') {
      // Lampião metálico com alça, teto cônico, grades de aço e núcleo âmbar aceso
      return wrap(
        `<g stroke="#15181c" stroke-width="2.1" stroke-linejoin="round">` +
        `<path d="M25 13 C25 6 39 6 39 13" fill="none" stroke="#9aa7b4" stroke-width="2.4"/>` +
        `<polygon points="15,22 32,11 49,22" fill="#5e6a75"/>` +
        `<rect x="19" y="22" width="26" height="28" rx="3" fill="#2c241d"/>` +
        `<ellipse cx="32" cy="36" rx="8.5" ry="10.5" fill="#ffad3b" stroke="none"/>` +
        `<ellipse cx="32" cy="36" rx="4.5" ry="6" fill="#fff0a8" stroke="none"/>` +
        `<path d="M25 22 L25 50 M39 22 L39 50 M16 50 L48 50" stroke="#7d8a97" stroke-width="2.6" stroke-linecap="round"/>` +
        `<rect x="16" y="50" width="32" height="5" rx="2" fill="#4f5a64"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'fixed_torch') {
      // Estaca vertical alta com base de pedras e cabeça de tocha no topo
      return wrap(
        `<g stroke="#1c120a" stroke-width="2.1" stroke-linejoin="round">` +
        `<rect x="29" y="20" width="6" height="36" rx="1.5" fill="#8b633c"/>` +
        `<ellipse cx="32" cy="17" rx="8.5" ry="10" fill="#c2ae8e"/>` +
        `<path d="M25 15 L39 17 M25 20 L38 22" stroke="#53422f" stroke-width="1.7"/>` +
        `<path d="M28 8 Q32 1 36 8 Q34 12 32 12 Q30 12 28 8 Z" fill="#ff9429" stroke="#9c3208" stroke-width="1.2"/>` +
        `<ellipse cx="24" cy="54" rx="6" ry="3.8" fill="#6d757d"/>` +
        `<ellipse cx="40" cy="54" rx="6" ry="3.8" fill="#5a626a"/>` +
        `<ellipse cx="32" cy="56" rx="6.5" ry="3.8" fill="#7d868f"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'large_torch') {
      // Tocha Maior: cabeça bem volumosa com aro de reforço e chama forte
      return wrap(
        `<g stroke="#1c120a" stroke-width="2.1" stroke-linejoin="round">` +
        `<path d="M27 56 L30 26 L36 26 L33 56 Z" fill="#8b623b"/>` +
        `<ellipse cx="33" cy="21" rx="12" ry="12.5" fill="#c7b292"/>` +
        `<path d="M22 18 L44 21 M22 24 L43 27" stroke="#584531" stroke-width="2"/>` +
        `<rect x="24" y="29" width="17" height="4.5" rx="1.5" fill="#7d8a96"/>` +
        `<path d="M27 10 Q33 1 39 10 Q36 15 33 15 Q30 15 27 10 Z" fill="#ff9a2e" stroke="#9e3408" stroke-width="1.3"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'torch') {
      // Tocha Comum: cabo inclinado + trapo amarrado no topo
      return wrap(
        `<g stroke="#1c120a" stroke-width="2.1" stroke-linejoin="round">` +
        `<path d="M24 56 L32 24 L37 25 L29 57 Z" fill="#87603a"/>` +
        `<ellipse cx="36" cy="19" rx="8.5" ry="10.5" transform="rotate(14 36 19)" fill="#bda88a"/>` +
        `<path d="M29 17 L43 20 M28 22 L41 25" stroke="#4f3e2d" stroke-width="1.7"/>` +
        `<path d="M33 9 Q38 2 42 10 Q39 14 37 14 Q34 14 33 9 Z" fill="#ff962c" stroke="#9c3208" stroke-width="1.2"/>` +
        `</g>`,
        false
      );
    }
    if (type === 'mini_pyre') {
      // Mini-Pira: bacia baixa de ferro com brasas vermelhas vivas
      return wrap(
        `<g stroke="#14181c" stroke-width="2.2" stroke-linejoin="round">` +
        `<path d="M10 28 L54 28 L46 48 L18 48 Z" fill="#5e6872"/>` +
        `<ellipse cx="32" cy="28" rx="22" ry="6.5" fill="#2b211f"/>` +
        `<circle cx="24" cy="27" r="4.8" fill="#ff5e1c" stroke="none"/>` +
        `<circle cx="33" cy="26" r="5.5" fill="#ff9d2e" stroke="none"/>` +
        `<circle cx="41" cy="28" r="4.2" fill="#e64212" stroke="none"/>` +
        `<path d="M22 28 L24 48 M42 28 L40 48" stroke="#363e46" stroke-width="2"/>` +
        `</g>`,
        false
      );
    }
    // Carvão comum ('coal'): 3 pedras facetadas grafite com reflexo frio nas arestas e pequena brasa
    return wrap(
      `<g stroke="#0a090b" stroke-width="2.1" stroke-linejoin="round">` +
      `<polygon points="11,42 8,28 19,17 34,19 37,33 26,45" fill="#2c2a30"/>` +
      `<polygon points="19,17 34,19 29,28 15,27" fill="#4c4952" stroke="none"/>` +
      `<polygon points="28,46 31,30 45,22 56,31 53,45 40,51" fill="#232127"/>` +
      `<polygon points="31,30 45,22 49,31 36,36" fill="#423f48" stroke="none"/>` +
      `<polygon points="19,49 23,37 36,36 41,47 30,54" fill="#1d1b20"/>` +
      `<path d="M28 36 L34 39" stroke="#ff6c24" stroke-width="2.2" stroke-linecap="round"/>` +
      `</g>`,
      true
    );
  }

  let lastHoverBadgeKey = '';
  function showHoverBadge(type, potency, clientX, clientY) {
    if (!hoverItemBadgeEl || !type) return;
    const p = typeof potency === 'number' ? potency : 1.0;
    const key = `${type}_${p.toFixed(2)}`;
    if (key !== lastHoverBadgeKey) {
      lastHoverBadgeKey = key;
      hoverItemBadgeEl.innerHTML = buildRusticItemSvg(type, p);
    }
    const flipLeft = clientX > window.innerWidth - 96;
    hoverItemBadgeEl.classList.toggle('flip-left', flipLeft);
    hoverItemBadgeEl.style.left = `${clientX}px`;
    hoverItemBadgeEl.style.top = `${Math.max(36, Math.min(window.innerHeight - 36, clientY))}px`;
    hoverItemBadgeEl.classList.remove('hidden');
  }

  function hideHoverBadge() {
    if (!hoverItemBadgeEl) return;
    hoverItemBadgeEl.classList.add('hidden');
  }

  const chestProjVec = new THREE.Vector3();
  function positionChestModalNearChest() {
    if (!chestModalEl || !sceneProps || !sceneProps.chestPos) return;
    chestProjVec.set(sceneProps.chestPos.x, 0.45, sceneProps.chestPos.z);
    chestProjVec.project(camera);
    const sx = (chestProjVec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-chestProjVec.y * 0.5 + 0.5) * window.innerHeight;
    const modalW = chestModalEl.offsetWidth || 276;
    const modalH = chestModalEl.offsetHeight || 190;
    const leftPx = Math.max(12, Math.min(window.innerWidth - modalW - 12, sx + 44));
    const topPx = Math.max(modalH * 0.5 + 16, Math.min(window.innerHeight - modalH * 0.5 - 16, sy));
    chestModalEl.style.left = `${Math.round(leftPx)}px`;
    chestModalEl.style.top = `${Math.round(topPx)}px`;
  }

  let lastOverlayLeftKey = '';
  let lastOverlayRightKey = '';
  function getHandItemDescriptor(hand) {
    const f = sceneProps.getHeldFragment(hand);
    if (f) return { type: f.type, potency: f.potency, key: `${f.type}_${f.potency.toFixed(2)}` };
    const t = torch.getHeldTorch(hand);
    if (t) {
      const tType = t.tier === 'lantern' ? 'lantern' : (t.tier === 'large' ? 'large_torch' : 'torch');
      return { type: tType, potency: 1.0, key: tType };
    }
    const ft = sceneProps.getHeldFixedTorch(hand);
    if (ft) return { type: 'fixed_torch', potency: 1.0, key: 'fixed_torch' };
    const mp = sceneProps.getHeldMiniPyre(hand);
    if (mp) return { type: 'mini_pyre', potency: 1.0, key: 'mini_pyre' };
    if (baitSystem.holding[hand]) return { type: 'meat', potency: 1.0, key: 'meat' };
    return null;
  }

  function syncHandOverlay() {
    if (!handOverlayEl || !handOverlayLeftEl || !handOverlayRightEl) return;
    const show = sceneProps.isChestOpen() && params.interactiveMouse && getHandsBusyCount() > 0;
    handOverlayEl.classList.toggle('hidden', !show);
    if (!show) return;
    handOverlayEl.style.left = `${lastClientPos.x}px`;
    handOverlayEl.style.top = `${lastClientPos.y}px`;

    const descL = getHandItemDescriptor('left');
    const keyL = descL ? descL.key : '';
    if (keyL !== lastOverlayLeftKey) {
      lastOverlayLeftKey = keyL;
      handOverlayLeftEl.innerHTML = descL ? buildRusticItemSvg(descL.type, descL.potency) : '';
    }
    const descR = getHandItemDescriptor('right');
    const keyR = descR ? descR.key : '';
    if (keyR !== lastOverlayRightKey) {
      lastOverlayRightKey = keyR;
      handOverlayRightEl.innerHTML = descR ? buildRusticItemSvg(descR.type, descR.potency) : '';
    }
  }

  function renderChestModal(slots, isOpen) {
    if (!chestModalEl || !chestSlotsEl) return;
    chestModalEl.classList.toggle('hidden', !isOpen);
    chestModalEl.classList.toggle('tier-2', slots.length > 9);
    if (isOpen) {
      hideHoverBadge();
    }
    if (!isOpen) {
      syncHandOverlay();
      return;
    }

    chestSlotsEl.innerHTML = '';
    for (let i = 0; i < slots.length; i++) {
      const item = slots[i];
      const slotBtn = document.createElement('div');
      slotBtn.className = 'chest-slot' + (item ? ' filled' : '');
      slotBtn.dataset.slotIndex = String(i);
      if (item) {
        slotBtn.innerHTML = buildRusticItemSvg(item.type, item.potency);
      }

      slotBtn.addEventListener('mousedown', (ev) => {
        ev.stopPropagation();
        if (ev.button !== 0 && ev.button !== 2) return;
        const hand = ev.button === 0 ? 'left' : 'right';
        const heldFrag = sceneProps.getHeldFragment(hand);

        if (!item) {
          // Slot vazio + fragmento naquela mão -> devolve o fragmento para o baú!
          if (heldFrag) {
            sceneProps.putFragmentInChestSlot(heldFrag, i);
            syncHandOverlay();
            syncCanvasCursor();
          }
          return;
        }

        // Slot ocupado: se a mão estiver vazia, pega; se estiver com outro fragmento, troca (swap)!
        if (!hasItemInHand(hand)) {
          sceneProps.takeFragmentFromChestSlot(i, hand, torch.handAnchor.x, torch.handAnchor.z);
          syncHandOverlay();
          syncCanvasCursor();
        } else if (heldFrag) {
          sceneProps.swapFragmentWithChestSlot(heldFrag, i, hand);
          syncHandOverlay();
          syncCanvasCursor();
        }
      });
      slotBtn.addEventListener('contextmenu', (ev) => ev.preventDefault());
      chestSlotsEl.appendChild(slotBtn);
    }
    positionChestModalNearChest();
    syncHandOverlay();
  }

  sceneProps.setOnChestChange(renderChestModal);
  if (sceneProps.isChestOpen()) {
    renderChestModal(sceneProps.chestSlots, true);
  }
  if (chestCloseEl) {
    chestCloseEl.addEventListener('mousedown', (ev) => {
      ev.stopPropagation();
      sceneProps.setChestOpen(false);
    });
  }
  if (chestModalEl) {
    chestModalEl.addEventListener('mousedown', (ev) => ev.stopPropagation());
    chestModalEl.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }

  // Horda de ratos instanciados com olhos brilhantes
  const swarm = window.PlagueRats.createRatSwarm(scene, brazierPos);

  // Modo demonstração opcional (?demoBait) para inspeção visual da carne e sangue
  if (isDemoBait) {
    baitSystem.throwMeat(1.5, 2.2);
  }

  function hasItemInHand(hand) {
    return Boolean(
      torch.getHeldTorch(hand) ||
      baitSystem.holding[hand] ||
      sceneProps.getHeldFragment(hand) ||
      sceneProps.getHeldFixedTorch(hand) ||
      sceneProps.getHeldMiniPyre(hand)
    );
  }
  function getHandsBusyCount() {
    return (hasItemInHand('left') ? 1 : 0) + (hasItemInHand('right') ? 1 : 0);
  }

  let hoveringProp = false;
  function syncCanvasCursor() {
    const busyCount = getHandsBusyCount();
    const holdingAny = params.interactiveMouse && busyCount > 0;
    const canPickUp = params.interactiveMouse && busyCount < 2 && hoveringProp && !sceneProps.isChestOpen();
    canvas.classList.toggle('custom-cursor', holdingAny);
    canvas.classList.toggle('hover-interact', !holdingAny && canPickUp);
    if (pointerDotEl) {
      pointerDotEl.classList.toggle('hidden', !holdingAny);
      pointerDotEl.classList.toggle('hover-target', holdingAny && canPickUp);
    }
    syncHandOverlay();
  }
  syncCanvasCursor();

  // Bloqueia menu de contexto para o botão direito controlar a Mão Direita
  window.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('.lil-gui')) return;
    e.preventDefault();
  });

  // Projeção do cursor no chão (y = 0) e no plano elevado das mãos (y = 1.50, alinhado ao raio da câmera!)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const handPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.50);
  const intersectPoint = new THREE.Vector3();
  const handIntersectPoint = new THREE.Vector3();
  const camRightVec = new THREE.Vector3(1, 0, 0);

  function updateCamRight() {
    camRightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camRightVec.y = 0;
    camRightVec.normalize();
  }
  updateCamRight();

  function projectToGround(clientX, clientY) {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, intersectPoint)) {
      if (!raycaster.ray.intersectPlane(handPlane, handIntersectPoint)) {
        handIntersectPoint.set(intersectPoint.x, 1.50, intersectPoint.z);
      }
      return intersectPoint;
    }
    return null;
  }

  let elapsedTime = 0;

  // Modo demonstração opcional (?demoCraft / ?demoItems) para inspeção visual
  if (urlParams.has('demoCraft')) {
    sceneProps.placeFixedTorch(brazierPos.x - 4.4, brazierPos.z + 2.8, true);
  }
  if (urlParams.has('demoItems')) {
    const demoTypes = ['wood', 'coal', 'cloth', 'iron', 'plank', 'iron_plate', 'thick_cloth', 'flare_bundle'];
    for (let i = 0; i < demoTypes.length; i++) {
      const f = sceneProps.debugSpawnNearBrazier(demoTypes[i]);
      const ang = -0.3 + i * 0.52;
      const dist = 2.75 + (i % 2) * 0.55;
      f.pos.set(brazierPos.x + Math.cos(ang) * dist, 0.08, brazierPos.z + Math.sin(ang) * dist);
      f.mesh.position.copy(f.pos);
      if (i === 2) sceneProps.setHoverHighlight(f.pos.x, f.pos.z, 1.0);
    }
  }

  // Estado de arraste por mão e estado de crafting (LMB + RMB simultâneos)
  const dragState = { left: null, right: null };
  const buttonsDown = { left: false, right: false };
  const lastClientPos = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  const crafting = {
    active: false,
    recipe: null,
    progress: 0,
    suppressRelease: { left: false, right: false },
  };

  function detectCraftRecipe(hit) {
    const fL = sceneProps.getHeldFragment('left');
    const fR = sceneProps.getHeldFragment('right');
    const tL = torch.getHeldTorch('left');
    const tR = torch.getHeldTorch('right');
    const ftL = sceneProps.getHeldFixedTorch('left');
    const ftR = sceneProps.getHeldFixedTorch('right');
    const mL = baitSystem.holding.left;
    const mR = baitSystem.holding.right;

    // A. Combinações envolvendo Tocha Comum / Tocha Maior:
    // - Cabo + Tocha Comum -> Tocha Fixa
    if (fL && fL.type === 'pole' && tR && tR.tier === 'common') {
      return { id: 'fixed_torch', duration: 1.65, poleFrag: fL, torchObj: tR, resultHand: 'left' };
    }
    if (fR && fR.type === 'pole' && tL && tL.tier === 'common') {
      return { id: 'fixed_torch', duration: 1.65, poleFrag: fR, torchObj: tL, resultHand: 'right' };
    }
    // - Tocha Comum + Pano Grosso -> Tocha Maior (não apaga tão facilmente!)
    if (fL && fL.type === 'thick_cloth' && tR && tR.tier === 'common') {
      return { id: 'large_torch', duration: 1.55, clothFrag: fL, torchObj: tR };
    }
    if (fR && fR.type === 'thick_cloth' && tL && tL.tier === 'common') {
      return { id: 'large_torch', duration: 1.55, clothFrag: fR, torchObj: tL };
    }
    // - Tocha Maior + Ferro -> Lampião (imune ao vento, luz mais fraca!)
    if (fL && fL.type === 'iron' && tR && tR.tier === 'large') {
      return { id: 'lantern', duration: 1.75, ironFrag: fL, torchObj: tR };
    }
    if (fR && fR.type === 'iron' && tL && tL.tier === 'large') {
      return { id: 'lantern', duration: 1.75, ironFrag: fR, torchObj: tL };
    }

    // B. Tocha Fixa (apagada na mão) + Pano Grosso -> Tocha Fixa Melhorada (dura bem mais!)
    if (fL && fL.type === 'thick_cloth' && ftR && ftR.tier < 2) {
      return { id: 'fixed_torch_upgrade', duration: 1.60, clothFrag: fL, fixedTorchObj: ftR };
    }
    if (fR && fR.type === 'thick_cloth' && ftL && ftL.tier < 2) {
      return { id: 'fixed_torch_upgrade', duration: 1.60, clothFrag: fR, fixedTorchObj: ftL };
    }

    // C. Cabo + Carne -> Vara com Carne na ponta (atrai ratos por um tempo e depois quebra!)
    if (fL && fL.type === 'pole' && mR) {
      return { id: 'meat_stick', duration: 1.45, poleFrag: fL, meatHand: 'right', resultHand: 'left' };
    }
    if (fR && fR.type === 'pole' && mL) {
      return { id: 'meat_stick', duration: 1.45, poleFrag: fR, meatHand: 'left', resultHand: 'right' };
    }

    // D. Combinações de 2 Fragmentos:
    if (!fL || !fR) return null;
    const a = fL.type;
    const b = fR.type;
    const pair = (x, y) => (a === x && b === y) || (a === y && b === x);

    // - Madeira + Trapo -> Tocha Comum
    if (pair('wood', 'cloth')) {
      return { id: 'common_torch', duration: 1.45, fL, fR };
    }
    // - Madeira + Madeira -> Cabo
    if (a === 'wood' && b === 'wood') {
      return { id: 'pole', duration: 1.35, fL, fR };
    }
    // - Cabo + Cabo -> Tábua
    if (a === 'pole' && b === 'pole') {
      return { id: 'plank', duration: 1.45, fL, fR };
    }
    // - Ferro + Ferro -> Placa de Ferro
    if (a === 'iron' && b === 'iron') {
      return { id: 'iron_plate', duration: 1.50, fL, fR };
    }
    // - Trapo + Trapo -> Pano Grosso
    if (a === 'cloth' && b === 'cloth') {
      return { id: 'thick_cloth', duration: 1.35, fL, fR };
    }
    // - Carvão + Carvão -> Bloco de Carvão Denso
    if (a === 'coal' && b === 'coal') {
      return { id: 'dense_coal', duration: 1.40, fL, fR };
    }
    // - Carvão + Trapo -> Estopim / Trouxa Incendiária
    if (pair('coal', 'cloth')) {
      return { id: 'flare_bundle', duration: 1.40, fL, fR };
    }
    // - Placa de Ferro + Carvão -> Mini-Pira (segundo foco de luz no chão!)
    if (pair('iron_plate', 'coal')) {
      return { id: 'mini_pyre', duration: 1.65, fL, fR };
    }

    // E. Upgrades de Estruturas (em cima do Baú ou do Braseiro!):
    const overChest =
      sceneProps.hitTestChest(raycaster, hit) ||
      (hit && Math.hypot(hit.x - sceneProps.chestPos.x, hit.z - sceneProps.chestPos.z) < 2.3);
    // - Madeira + Ferro sobre o Baú -> Baú Nível 2 (6 -> 9 slots)
    if (pair('wood', 'iron') && sceneProps.canUpgradeChest(0) && overChest) {
      return { id: 'chest_upgrade', duration: 1.75, fL, fR };
    }
    // - Tábua + Placa de Ferro sobre o Baú -> Baú Nível 3 (9 -> 12 slots)
    if (pair('plank', 'iron_plate') && sceneProps.canUpgradeChest(1) && overChest) {
      return { id: 'chest_upgrade', duration: 1.85, fL, fR };
    }
    // - Placa de Ferro + Placa de Ferro sobre o Braseiro -> Upgrade do Braseiro (dura muito mais + leve ganho de luz!)
    const overBrazier = hit && Math.hypot(hit.x - brazierPos.x, hit.z - brazierPos.z) < 2.4;
    if (a === 'iron_plate' && b === 'iron_plate' && brazier.canUpgradeBrazier() && overBrazier) {
      return { id: 'brazier_upgrade', duration: 1.90, fL, fR };
    }

    return null;
  }

  function updateCraftLoaderVisual() {
    if (!craftLoaderEl || !craftRingFillEl) return;
    if (!crafting.active) {
      craftLoaderEl.classList.add('hidden');
      return;
    }
    craftLoaderEl.classList.remove('hidden');
    craftLoaderEl.style.left = `${lastClientPos.x}px`;
    craftLoaderEl.style.top = `${lastClientPos.y}px`;
    const offset = CRAFT_RING_CIRC * (1.0 - Math.max(0, Math.min(1, crafting.progress)));
    craftRingFillEl.style.strokeDashoffset = offset.toFixed(2);
  }

  function cancelCrafting() {
    if (!crafting.active) return;
    crafting.active = false;
    crafting.recipe = null;
    crafting.progress = 0;
    updateCraftLoaderVisual();
  }

  // Usa mousemove / mousedown / mouseup (Pointer Events NÃO disparam um 2º pointerdown quando outro botão já está pressionado!)
  window.addEventListener('blur', () => {
    buttonsDown.left = false;
    buttonsDown.right = false;
    dragState.left = null;
    dragState.right = null;
    cancelCrafting();
    hideHoverBadge();
  });

  document.addEventListener('mouseleave', () => {
    hideHoverBadge();
  });

  window.addEventListener('mousemove', (e) => {
    lastClientPos.x = e.clientX;
    lastClientPos.y = e.clientY;
    buttonsDown.left = Boolean(e.buttons & 1);
    buttonsDown.right = Boolean(e.buttons & 2);
    if (crafting.active && (!buttonsDown.left || !buttonsDown.right)) {
      cancelCrafting();
    }
    if (pointerDotEl) {
      pointerDotEl.style.left = `${e.clientX}px`;
      pointerDotEl.style.top = `${e.clientY}px`;
    }
    if (!params.interactiveMouse) return;
    const hit = projectToGround(e.clientX, e.clientY);
    if (!hit) return;

    torch.setCursorTarget(hit.x, hit.z, handIntersectPoint.x, handIntersectPoint.z, camRightVec.x, camRightVec.z);
    syncHandOverlay();
    if (crafting.active) {
      updateCraftLoaderVisual();
    }

    // Registra amostras recentes do gesto de arraste para direção e distância do lançamento
    const hNames = ['left', 'right'];
    for (let i = 0; i < 2; i++) {
      const ds = dragState[hNames[i]];
      if (ds) {
        ds.samples.push({ x: hit.x, z: hit.z, t: elapsedTime });
        while (ds.samples.length > 10 && elapsedTime - ds.samples[0].t > 0.16) {
          ds.samples.shift();
        }
      }
    }

    // Detecta o item exato sob o ponteiro, acende a aura no chão e mostra o ícone de identificação ao lado!
    hoveringProp = false;
    if (!sceneProps.isChestOpen() && !crafting.active) {
      const canGrab = getHandsBusyCount() < 2;
      const hTorch = torch.hitTestGroundTorch(hit.x, hit.z);
      const hFixed = !hTorch ? sceneProps.hitTestGroundFixedTorch(hit.x, hit.z) : null;
      const hFrag = !hTorch && !hFixed ? sceneProps.hitTestGroundFragment(hit.x, hit.z) : null;
      const hMeat = !hTorch && !hFixed && !hFrag ? baitSystem.hitTestGroundMeat(hit.x, hit.z) : null;
      const hHang = !hTorch && !hFixed && !hFrag && !hMeat && sceneProps.hitTestHangingMeat(raycaster, hit);
      const hPyre = !hTorch && !hFixed && !hFrag && !hMeat && !hHang ? sceneProps.hitTestGroundMiniPyre(hit.x, hit.z) : null;
      const hChest = canGrab && !hTorch && !hFixed && !hFrag && !hMeat && !hHang && !hPyre && (!brazier.isEmber() || params.debugChestAlwaysOpen) && sceneProps.hitTestChest(raycaster, hit);
      const hEmber = canGrab && !hTorch && !hFixed && !hFrag && !hMeat && !hHang && !hPyre && !hChest && brazier.isEmber() && Math.hypot(hit.x - brazierPos.x, hit.z - brazierPos.z) < 1.65;

      if (hTorch) {
        const tType = hTorch.tier === 'lantern' ? 'lantern' : (hTorch.tier === 'large' ? 'large_torch' : 'torch');
        showHoverBadge(tType, 1.0, e.clientX, e.clientY);
        if (canGrab) {
          hoveringProp = true;
          sceneProps.setHoverHighlight(hTorch.pos.x, hTorch.pos.z, 1.05);
        } else {
          sceneProps.clearHoverHighlight();
        }
      } else if (hFixed) {
        showHoverBadge('fixed_torch', 1.0, e.clientX, e.clientY);
        if (canGrab) {
          hoveringProp = true;
          sceneProps.setHoverHighlight(hFixed.pos.x, hFixed.pos.z, 1.05);
        } else {
          sceneProps.clearHoverHighlight();
        }
      } else if (hFrag) {
        showHoverBadge(hFrag.type, hFrag.potency, e.clientX, e.clientY);
        if (canGrab) {
          hoveringProp = true;
          sceneProps.setHoverHighlight(hFrag.pos.x, hFrag.pos.z, 0.92);
        } else {
          sceneProps.clearHoverHighlight();
        }
      } else if (hMeat) {
        showHoverBadge('meat', 1.0, e.clientX, e.clientY);
        if (canGrab) {
          hoveringProp = true;
          sceneProps.setHoverHighlight(hMeat.x, hMeat.z, 0.95);
        } else {
          sceneProps.clearHoverHighlight();
        }
      } else if (hHang) {
        showHoverBadge('meat', 1.0, e.clientX, e.clientY);
        if (canGrab) {
          hoveringProp = true;
          sceneProps.setHoverHighlight(sceneProps.rackPos.x - 0.24, sceneProps.rackPos.z + 0.02, 1.25);
        } else {
          sceneProps.clearHoverHighlight();
        }
      } else if (hPyre) {
        showHoverBadge('mini_pyre', 1.0, e.clientX, e.clientY);
        sceneProps.clearHoverHighlight();
      } else if (hChest) {
        hideHoverBadge();
        hoveringProp = true;
        sceneProps.setHoverHighlight(sceneProps.chestPos.x, sceneProps.chestPos.z, 1.35);
      } else if (hEmber) {
        hideHoverBadge();
        hoveringProp = true;
        sceneProps.setHoverHighlight(brazierPos.x, brazierPos.z, 1.45);
      } else {
        hideHoverBadge();
        sceneProps.clearHoverHighlight();
      }
    } else {
      hideHoverBadge();
      sceneProps.clearHoverHighlight();
    }
    syncCanvasCursor();
  });

  window.addEventListener('mousedown', (e) => {
    if (!params.interactiveMouse) return;
    if (e.button !== 0 && e.button !== 2) return;
    if (e.target && e.target.closest && (e.target.closest('.lil-gui') || e.target.closest('#chest-modal'))) return;

    lastClientPos.x = e.clientX;
    lastClientPos.y = e.clientY;
    if (pointerDotEl) {
      pointerDotEl.style.left = `${e.clientX}px`;
      pointerDotEl.style.top = `${e.clientY}px`;
    }
    const hit = projectToGround(e.clientX, e.clientY);
    if (!hit) return;
    torch.setCursorTarget(hit.x, hit.z, handIntersectPoint.x, handIntersectPoint.z, camRightVec.x, camRightVec.z);

    const hand = e.button === 0 ? 'left' : 'right';
    const otherHand = hand === 'left' ? 'right' : 'left';
    buttonsDown.left = Boolean(e.buttons & 1) || hand === 'left';
    buttonsDown.right = Boolean(e.buttons & 2) || hand === 'right';

    // Se AMBOS os botões (Esq. + Dir.) estão pressionados com dois materiais combináveis nas mãos -> inicia CRAFTING!
    if (buttonsDown.left && buttonsDown.right) {
      const recipe = detectCraftRecipe(hit);
      if (recipe) {
        dragState.left = null;
        dragState.right = null;
        crafting.active = true;
        crafting.recipe = recipe;
        crafting.progress = 0;
        crafting.suppressRelease.left = true;
        crafting.suppressRelease.right = true;
        hideHoverBadge();
        updateCraftLoaderVisual();
        return;
      }
    }

    const hitChest = sceneProps.hitTestChest(raycaster, hit);
    const hitBrazier = Math.hypot(hit.x - brazierPos.x, hit.z - brazierPos.z) < 1.85;

    // Se a janela do baú estiver aberta, QUALQUER clique fora do modal fecha o baú e traz os itens para o ambiente 3D!
    if (sceneProps.isChestOpen()) {
      sceneProps.setChestOpen(false);
      syncCanvasCursor();
      return;
    }

    // Se a mão clicada já segura um item: apenas inicia dragState (ações de braseiro/baú/soltar ocorrem no pointerup!)
    // Isso permite clicar e segurar 1 botão primeiro e depois o 2º botão sem precisar de timing simultâneo para crafting!
    if (hasItemInHand(hand)) {
      dragState[hand] = {
        startX: hit.x,
        startZ: hit.z,
        samples: [{ x: hit.x, z: hit.z, t: elapsedTime }],
      };
      return;
    }

    // Mão vazia:
    // 1. Prioridade absoluta para itens no chão (tocha, tocha fixa apagada, fragmento ou carne)
    const groundTorch = torch.hitTestGroundTorch(hit.x, hit.z);
    if (groundTorch) {
      torch.pickUpTorch(groundTorch, hand);
      hideHoverBadge();
      sceneProps.clearHoverHighlight();
      syncCanvasCursor();
      return;
    }

    // Tocha Fixa no chão só pode ser pega/movida se estiver APAGADA!
    const groundFixedTorch = sceneProps.hitTestGroundFixedTorch(hit.x, hit.z);
    if (groundFixedTorch) {
      sceneProps.pickUpFixedTorch(groundFixedTorch, hand);
      hideHoverBadge();
      sceneProps.clearHoverHighlight();
      syncCanvasCursor();
      return;
    }

    const groundFrag = sceneProps.hitTestGroundFragment(hit.x, hit.z);
    if (groundFrag) {
      sceneProps.pickUpFragment(groundFrag, hand);
      hideHoverBadge();
      syncCanvasCursor();
      return;
    }

    const groundMeat = baitSystem.hitTestGroundMeat(hit.x, hit.z);
    if (groundMeat) {
      baitSystem.pickUpGroundMeat(groundMeat, hand);
      hideHoverBadge();
      syncCanvasCursor();
      return;
    }

    // 2. Clicou no Baú: se houver algum item caído atrás/oculto pelo baú, pega o item com prioridade!
    if (hitChest) {
      const cx = sceneProps.chestPos.x;
      const cz = sceneProps.chestPos.z;
      // Verifica tocha oculta atrás/encostada no baú
      let behindTorch = null;
      let bestTD = 1.75;
      for (let i = 0; i < torch.torches.length; i++) {
        const t = torch.torches[i];
        if (t.location !== 'ground') continue;
        const d = Math.hypot(t.pos.x - cx, t.pos.z - cz);
        if (d < bestTD) { bestTD = d; behindTorch = t; }
      }
      if (behindTorch) {
        torch.pickUpTorch(behindTorch, hand);
        syncCanvasCursor();
        return;
      }

      // Verifica fragmento de carvão/madeira oculto atrás/encostado no baú
      let behindFrag = null;
      let bestFD = 1.65;
      for (let i = 0; i < sceneProps.fragments.length; i++) {
        const f = sceneProps.fragments[i];
        if (f.location !== 'ground') continue;
        const d = Math.hypot(f.pos.x - cx, f.pos.z - cz);
        if (d < bestFD) { bestFD = d; behindFrag = f; }
      }
      if (behindFrag) {
        sceneProps.pickUpFragment(behindFrag, hand);
        syncCanvasCursor();
        return;
      }

      // Verifica carne caída atrás/encostada no baú
      let behindMeat = null;
      let bestMD = 1.65;
      for (let i = 0; i < baitSystem.baits.length; i++) {
        const b = baitSystem.baits[i];
        if (!b.active || b.falling || b.amount < 0.22) continue;
        const d = Math.hypot(b.x - cx, b.z - cz);
        if (d < bestMD) { bestMD = d; behindMeat = b; }
      }
      if (behindMeat) {
        baitSystem.pickUpGroundMeat(behindMeat, hand);
        syncCanvasCursor();
        return;
      }

      // Nenhum item atrás do baú -> abre/fecha o baú (somente se o braseiro estiver aceso ou em modo debug!)
      if (!brazier.isEmber() || params.debugChestAlwaysOpen) {
        sceneProps.setChestOpen(!sceneProps.isChestOpen());
      } else {
        sceneProps.triggerChestLockedFeedback();
      }
      syncCanvasCursor();
      return;
    }

    // 4. Se passou sobre a carne pendurada no poste alto -> pega um pedaço de carne nessa mão!
    if (sceneProps.hitTestHangingMeat(raycaster, hit)) {
      baitSystem.pickUpMeat(hand, hit.x, hit.z);
      sceneProps.triggerMeatPickup();
      syncCanvasCursor();
      return;
    }

    // 5. Se o braseiro está apenas em brasa ('ember') e clicou sobre ele -> pederneira no braseiro!
    if (brazier.isEmber() && Math.hypot(hit.x - brazierPos.x, hit.z - brazierPos.z) < 1.75) {
      torch.handleBrazierFlintClick(brazier, e.clientX, e.clientY, elapsedTime);
      return;
    }

    // 6. Mão vazia clicando no vazio: se a OUTRA mão segura uma tocha, bate a pederneira!
    // (Se ambas as mãos estiverem ocupadas, nunca entra aqui — impossível usar pederneira!)
    const otherTorch = torch.getHeldTorch(otherHand);
    if (otherTorch) {
      torch.handleFlintClick(otherTorch, e.clientX, e.clientY, elapsedTime);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    const hand = e.button === 0 ? 'left' : 'right';
    buttonsDown[hand] = false;
    buttonsDown.left = Boolean(e.buttons & 1);
    buttonsDown.right = Boolean(e.buttons & 2);

    // Se soltou qualquer um dos botões no meio do crafting -> cancela o processo sem soltar os itens!
    if (crafting.active) {
      cancelCrafting();
    }
    if (crafting.suppressRelease[hand]) {
      crafting.suppressRelease[hand] = false;
      dragState[hand] = null;
      return;
    }

    const ds = dragState[hand];
    if (!ds) return;
    dragState[hand] = null;

    if (!params.interactiveMouse || !hasItemInHand(hand)) return;

    const hit = projectToGround(e.clientX, e.clientY);
    const endX = hit ? hit.x : torch.cursorPos.x;
    const endZ = hit ? hit.z : torch.cursorPos.z;

    // Calcula vetor de lançamento a partir do movimento recente do mouse (direção + distância)
    const totalDisp = Math.hypot(endX - ds.startX, endZ - ds.startZ);
    let vx = 0;
    let vy = 0.45;
    let vz = 0;

    if (totalDisp >= 0.35 && ds.samples.length > 0) {
      const ref = ds.samples[0];
      const dtMove = Math.max(0.035, elapsedTime - ref.t);
      let rawVx = ((endX - ref.x) / dtMove) * 0.72;
      let rawVz = ((endZ - ref.z) / dtMove) * 0.72;
      const spd = Math.hypot(rawVx, rawVz);
      const maxThrowSpd = 15.0;
      if (spd > maxThrowSpd) {
        const s = maxThrowSpd / spd;
        rawVx *= s;
        rawVz *= s;
      }
      const clampedSpd = Math.min(spd, maxThrowSpd);
      vx = rawVx;
      vz = rawVz;
      vy = 1.25 + Math.min(5.2, clampedSpd * 0.38);
    }

    const heldTorch = torch.getHeldTorch(hand);
    const heldFixedTorch = sceneProps.getHeldFixedTorch(hand);
    const heldMiniPyre = sceneProps.getHeldMiniPyre(hand);
    const heldFrag = sceneProps.getHeldFragment(hand);
    if (heldFixedTorch) {
      // Ao soltar uma Tocha Fixa da mão, ela se finca verticalmente no chão naquele ponto!
      sceneProps.plantFixedTorchFromHand(heldFixedTorch, endX, endZ);
    } else if (heldMiniPyre) {
      // Ao soltar uma Mini-Pira da mão, ela pousa baixa no chão naquele ponto!
      sceneProps.plantMiniPyreFromHand(heldMiniPyre, endX, endZ);
    } else if (heldTorch) {
      torch.releaseTorch(heldTorch, vx, vy, vz);
    } else if (heldFrag) {
      // Vara com Carne: ao soltar, finca verticalmente no chão naquele ponto!
      if (heldFrag.type === 'meat_stick') {
        sceneProps.plantMeatStickFromHand(heldFrag, endX, endZ);
      } else {
        // Se soltou parado em cima do braseiro, de uma Mini-Pira ou do baú, executa a ação dedicada!
        const isStationaryClick = totalDisp < 0.45;
        const hitBrazierUp = Math.hypot(endX - brazierPos.x, endZ - brazierPos.z) < 1.85;
        const hitPyreUp = sceneProps.hitTestGroundMiniPyre(endX, endZ);
        const hitChestUp = hit ? sceneProps.hitTestChest(raycaster, hit) : false;
        if (isStationaryClick && hitBrazierUp && sceneProps.isCombustibleFragment(heldFrag.type)) {
          sceneProps.dropFragmentIntoBrazier(heldFrag);
        } else if (isStationaryClick && hitPyreUp && sceneProps.isCombustibleFragment(heldFrag.type)) {
          sceneProps.feedMiniPyre(hitPyreUp, heldFrag.type, heldFrag.potency);
          sceneProps.consumeFragment(heldFrag);
        } else if (isStationaryClick && hitChestUp) {
          if (!brazier.isEmber() || params.debugChestAlwaysOpen) {
            sceneProps.depositFragmentToChest(heldFrag);
          } else {
            sceneProps.triggerChestLockedFeedback();
          }
        } else {
          sceneProps.releaseFragment(heldFrag, vx, vy, vz);
        }
      }
    } else if (baitSystem.holding[hand]) {
      baitSystem.throwMeatFromHand(hand, vx, vy, vz);
    }
    syncCanvasCursor();
  });

  // Atalhos opcionais de teclado (Esc larga os itens das duas mãos no chão)
  let toolGuiCtrl = null;
  function setActiveTool(toolNum) {
    params.activeTool = toolNum;
    if (toolNum === 0) {
      const hl = torch.getHeldTorch('left');
      const hr = torch.getHeldTorch('right');
      const ftl = sceneProps.getHeldFixedTorch('left');
      const ftr = sceneProps.getHeldFixedTorch('right');
      const mpl = sceneProps.getHeldMiniPyre('left');
      const mpr = sceneProps.getHeldMiniPyre('right');
      const fl = sceneProps.getHeldFragment('left');
      const fr = sceneProps.getHeldFragment('right');
      if (hl) torch.releaseTorch(hl, 0, 0.3, 0);
      if (hr) torch.releaseTorch(hr, 0, 0.3, 0);
      if (ftl) sceneProps.plantFixedTorchFromHand(ftl, torch.cursorPos.x - 0.5, torch.cursorPos.z);
      if (ftr) sceneProps.plantFixedTorchFromHand(ftr, torch.cursorPos.x + 0.5, torch.cursorPos.z);
      if (mpl) sceneProps.plantMiniPyreFromHand(mpl, torch.cursorPos.x - 0.5, torch.cursorPos.z);
      if (mpr) sceneProps.plantMiniPyreFromHand(mpr, torch.cursorPos.x + 0.5, torch.cursorPos.z);
      if (fl) {
        if (fl.type === 'meat_stick') sceneProps.plantMeatStickFromHand(fl, torch.cursorPos.x - 0.5, torch.cursorPos.z);
        else sceneProps.releaseFragment(fl, 0, 0.3, 0);
      }
      if (fr) {
        if (fr.type === 'meat_stick') sceneProps.plantMeatStickFromHand(fr, torch.cursorPos.x + 0.5, torch.cursorPos.z);
        else sceneProps.releaseFragment(fr, 0, 0.3, 0);
      }
      if (baitSystem.holding.left) baitSystem.throwMeatFromHand('left', 0, 0.3, 0);
      if (baitSystem.holding.right) baitSystem.throwMeatFromHand('right', 0, 0.3, 0);
    }
    syncCanvasCursor();
    if (toolGuiCtrl) toolGuiCtrl.updateDisplay();
  }

  let debugGui = null;

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (sceneProps.isChestOpen()) {
        sceneProps.setChestOpen(false);
      } else {
        setActiveTool(0);
      }
    } else if (e.key === 'F2' && debugGui) {
      debugGui.domElement.classList.toggle('hidden-gui');
    }
  });

  // Projeção exata dos 4 cantos da câmera no plano y = 0 (zero cantos vazios em 16:9, 21:9, 32:9)
  const cornerNdc = [
    new THREE.Vector2(-1,  1), // TL
    new THREE.Vector2( 1,  1), // TR
    new THREE.Vector2( 1, -1), // BR
    new THREE.Vector2(-1, -1), // BL
  ];
  const cornerWorld = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];

  window.addEventListener('wheel', (e) => {
    if (!params.interactiveMouse) return;
    if (e.target && e.target.closest && (e.target.closest('.lil-gui') || e.target.closest('#chest-modal'))) return;
    if (!e.deltaY) return;
    e.preventDefault();

    const step = -Math.sign(e.deltaY) * 0.14;
    const prevTarget = camTargetZoom;
    camTargetZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, camTargetZoom + step));
    if (Math.abs(camTargetZoom - prevTarget) < 0.0001) return;

    if (camTargetZoom <= ZOOM_MIN + 0.001) {
      camTargetZoom = ZOOM_MIN;
      camDesiredLook.set(0, 0, 0);
    } else if (step > 0) {
      // Zoom-in: puxa o foco suavemente em direção ao ponto sob o cursor no chão
      const hit = projectToGround(e.clientX, e.clientY);
      if (hit) {
        const clampedX = Math.max(-11.0, Math.min(11.0, hit.x));
        const clampedZ = Math.max(-7.5, Math.min(7.5, hit.z));
        const w = (camTargetZoom - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN);
        const pull = 0.32 + w * 0.44;
        camDesiredLook.x += (clampedX * 0.72 - camDesiredLook.x) * pull;
        camDesiredLook.z += (clampedZ * 0.72 - camDesiredLook.z) * pull;
      }
    } else {
      // Zoom-out: traz o foco proporcionalmente de volta ao centro (0, 0, 0)
      const prevSpan = Math.max(0.001, prevTarget - ZOOM_MIN);
      const nextSpan = Math.max(0.0, camTargetZoom - ZOOM_MIN);
      const ratio = nextSpan / prevSpan;
      camDesiredLook.multiplyScalar(ratio);
    }
  }, { passive: false });

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(dpr);

    brazier.setPixelRatio(dpr);
    torch.setPixelRatio(dpr);

    // Projeta o frustum da simulação SEMPRE a partir da câmera base (1.0x) para não comprimir/espalhar os ratos!
    camera.position.copy(BASE_CAM_OFFSET);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    let allHit = true;
    for (let i = 0; i < 4; i++) {
      raycaster.setFromCamera(cornerNdc[i], camera);
      if (!raycaster.ray.intersectPlane(groundPlane, cornerWorld[i])) {
        allHit = false;
        break;
      }
    }
    if (allHit) {
      swarm.setFrustumQuad(cornerWorld[0], cornerWorld[1], cornerWorld[2], cornerWorld[3]);
      sceneProps.setFrustumQuad(cornerWorld[0], cornerWorld[1], cornerWorld[2], cornerWorld[3]);
    }

    // Restaura a pose atual com o zoom aplicado
    applyCameraTransform();
    updateCamRight();
    positionChestModalNearChest();
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  // Painel lil-gui opcional (aberto/recolhido no preview ou via propriedade do Lively)
  let gui = null;
  if (typeof window.lil !== 'undefined' && window.lil.GUI) {
    gui = new window.lil.GUI({ title: 'Plague Swarm' });
    gui.add(params, 'ratCount', 800, 3200, 100).name('Ratos');
    gui.add(params, 'swarmSpeed', 50, 180, 5).name('Agitação (%)');
    gui.add(params, 'brazierRadiusScale', 0.6, 1.6, 0.05).name('Raio Braseiro');
    gui.add(params, 'torchRadiusScale', 0.6, 1.6, 0.05).name('Raio Tocha');
    gui.add(params, 'torchDuration', 8, 60, 2).name('Duração Média Tocha (s)');
    gui.add(params, 'torchDurationVariance', 0, 70, 5).name('Variação Duração (%)');
    gui
      .add(params, 'eyeColor', {
        'Âmbar Brasa': 0,
        'Vermelho Sangue': 1,
        'Ouro Pálido': 2,
        'Branco Espectral': 3,
      })
      .name('Cor dos Olhos')
      .onChange((v) => swarm.setEyePalette(Number(v)));
    gui.add(params, 'eyeBrightness', 40, 180, 5).name('Brilho Olhos (%)');
    gui
      .add(params, 'stoneTone', {
        'Cinza-Calcário Frio': 0,
        'Arenito Claro Seco': 1,
      })
      .name('Tom da Pedra')
      .onChange((v) => stoneFloor.setTone(Number(v)));
    toolGuiCtrl = gui
      .add(params, 'activeTool', {
        'Mão Vazia': 0,
        '1 · Tocha Improvisada': 1,
        '2 · Pedaço de Carne': 2,
      })
      .name('Item na Mão')
      .onChange((v) => setActiveTool(Number(v)));
    gui.add(params, 'relightAtBrazier').name('Reacender no Braseiro');
    gui.add(params, 'interactiveMouse').name('Mouse Interativo').onChange(() => syncCanvasCursor());
    gui.add(params, 'igniteTorch').name('Acender Tocha (2x Clique)');
    gui.add(params, 'strikeFlint').name('Pederneira Falha (1x Clique)');
    gui.add(params, 'extinguishTorch').name('Apagar Tocha');

    gui.close();
    if (!params.showGui) {
      gui.domElement.classList.add('hidden-gui');
    }

    // Painel dedicado de Debug para testes (canto superior esquerdo — alternável com F2, aberto em ?preview / ?debug)
    debugGui = new window.lil.GUI({ title: 'Debug · Testes (F2)' });
    debugGui.domElement.classList.add('debug-gui');
    if (!isDebug) {
      debugGui.domElement.classList.add('hidden-gui');
    }

    const debugActions = {
      brazierLit: () => brazier.debugSetState('lit'),
      brazierMax: () => brazier.debugSetState('max'),
      brazierEmber: () => brazier.debugSetState('ember'),
      igniteAllTorches: () => torch.debugIgniteAllTorches(),
      resetTorches: () => torch.debugResetTorchesNearBrazier(),
      placeFixedTorch: () => sceneProps.placeFixedTorch(brazierPos.x - 4.0, brazierPos.z + 2.4, true),
      spawnWood: () => sceneProps.debugSpawnNearBrazier('wood'),
      spawnCoal: () => sceneProps.debugSpawnNearBrazier('coal'),
      spawnCloth: () => sceneProps.debugSpawnNearBrazier('cloth'),
      spawnIron: () => sceneProps.debugSpawnNearBrazier('iron'),
      spawnPole: () => sceneProps.debugSpawnNearBrazier('pole'),
      spawnPlank: () => sceneProps.debugSpawnNearBrazier('plank'),
      spawnIronPlate: () => sceneProps.debugSpawnNearBrazier('iron_plate'),
      spawnThickCloth: () => sceneProps.debugSpawnNearBrazier('thick_cloth'),
      spawnDenseCoal: () => sceneProps.debugSpawnNearBrazier('dense_coal'),
      spawnFlare: () => sceneProps.debugSpawnNearBrazier('flare_bundle'),
      forceBorderFrag: () => sceneProps.debugForceBorderSpawn(brazier.effectiveRadius),
      fillChest: () => sceneProps.debugFillChest(),
      upgradeChest: () => sceneProps.upgradeChest(),
      upgradeBrazier: () => brazier.upgradeBrazier(),
    };

    const fToggles = debugGui.addFolder('Travas de Teste');
    fToggles.add(params, 'debugInfiniteTorches').name('Tochas não apagam');
    fToggles.add(params, 'debugInfiniteBrazier').name('Braseiro não apaga');
    fToggles.add(params, 'debugInstantCraft').name('Crafting instantâneo');
    fToggles.add(params, 'debugChestAlwaysOpen').name('Baú abre no escuro');

    const fFire = debugGui.addFolder('Braseiro & Tochas');
    fFire.add(debugActions, 'brazierLit').name('Acender Braseiro (Normal)');
    fFire.add(debugActions, 'brazierMax').name('Chama Máxima no Braseiro');
    fFire.add(debugActions, 'brazierEmber').name('Apagar Braseiro (Brasas)');
    fFire.add(debugActions, 'igniteAllTorches').name('Acender Todas as Tochas');
    fFire.add(debugActions, 'resetTorches').name('Trazer 3 Tochas p/ Braseiro');
    fFire.add(debugActions, 'placeFixedTorch').name('Fincar Tocha Fixa Acesa');

    const fSpawn = debugGui.addFolder('Gerar Materiais & Baú');
    fSpawn.add(debugActions, 'spawnWood').name('+ Madeira (perto)');
    fSpawn.add(debugActions, 'spawnCoal').name('+ Carvão (perto)');
    fSpawn.add(debugActions, 'spawnCloth').name('+ Trapo (perto)');
    fSpawn.add(debugActions, 'spawnIron').name('+ Ferro (perto)');
    fSpawn.add(debugActions, 'spawnPole').name('+ Cabo (perto)');
    fSpawn.add(debugActions, 'spawnPlank').name('+ Tábua (perto)');
    fSpawn.add(debugActions, 'spawnIronPlate').name('+ Placa Ferro (perto)');
    fSpawn.add(debugActions, 'spawnThickCloth').name('+ Pano Grosso (perto)');
    fSpawn.add(debugActions, 'spawnDenseCoal').name('+ Carvão Denso (perto)');
    fSpawn.add(debugActions, 'spawnFlare').name('+ Estopim (perto)');
    fSpawn.add(debugActions, 'forceBorderFrag').name('Forçar Entrada das Bordas');
    fSpawn.add(debugActions, 'fillChest').name('Encher Baú (Misto)');
    fSpawn.add(debugActions, 'upgradeChest').name('Upgrade Baú (6 → 9 → 12)');
    fSpawn.add(debugActions, 'upgradeBrazier').name('Upgrade Braseiro');
    fSpawn.close();
  }

  function syncGuiVisibility() {
    if (!gui) return;
    if (params.showGui) {
      gui.domElement.classList.remove('hidden-gui');
    } else {
      gui.domElement.classList.add('hidden-gui');
    }
  }

  // Integração com Lively Wallpaper
  window.livelyPropertyListener = function (name, val) {
    if (name === 'ratCount') {
      params.ratCount = Math.max(800, Math.min(3200, Number(val) || 2200));
    } else if (name === 'swarmSpeed') {
      params.swarmSpeed = Number(val) || 100;
    } else if (name === 'brazierRadius') {
      params.brazierRadiusScale = (Number(val) || 100) / 100;
    } else if (name === 'torchRadius') {
      params.torchRadiusScale = (Number(val) || 100) / 100;
    } else if (name === 'torchDuration') {
      params.torchDuration = Math.max(8, Math.min(60, Number(val) || 22));
    } else if (name === 'torchDurationVariance') {
      params.torchDurationVariance = Math.max(0, Math.min(70, Number(val) || 0));
    } else if (name === 'eyeColor') {
      params.eyeColor = Number(val) || 0;
      swarm.setEyePalette(params.eyeColor);
    } else if (name === 'eyeBrightness') {
      params.eyeBrightness = Number(val) || 115;
    } else if (name === 'stoneTone') {
      params.stoneTone = Number(val) || 0;
      stoneFloor.setTone(params.stoneTone);
    } else if (name === 'activeTool') {
      setActiveTool(Number(val) === 1 ? 2 : 1);
    } else if (name === 'relightAtBrazier') {
      params.relightAtBrazier = Boolean(val);
    } else if (name === 'interactiveMouse') {
      params.interactiveMouse = Boolean(val);
      syncCanvasCursor();
    } else if (name === 'showGui') {
      params.showGui = Boolean(val);
      syncGuiVisibility();
    }
  };

  // Pausa automática quando o Lively pausa o wallpaper / aba fica oculta
  let paused = false;
  let lastFrameMs = performance.now();

  document.addEventListener('visibilitychange', () => {
    paused = Boolean(document.hidden);
    if (!paused) {
      lastFrameMs = performance.now();
    }
  });

  function animate(nowMs) {
    requestAnimationFrame(animate);
    if (paused) return;

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    elapsedTime += dt;

    const busyCount = getHandsBusyCount();

    // Atualiza progresso do crafting enquanto os dois botões estiverem segurados
    if (crafting.active && crafting.recipe) {
      const rec = crafting.recipe;
      const stillValid = buttonsDown.left && buttonsDown.right;

      if (!stillValid) {
        cancelCrafting();
      } else {
        const craftDur = params.debugInstantCraft ? 0.15 : rec.duration;
        crafting.progress += dt / craftDur;
        updateCraftLoaderVisual();
        if (crafting.progress >= 1.0) {
          const cx = torch.handAnchor.x;
          const cz = torch.handAnchor.z;
          if (rec.id === 'common_torch') {
            sceneProps.consumeFragment(rec.fL);
            sceneProps.consumeFragment(rec.fR);
            torch.createCraftedTorchInHand('left', cx, cz);
          } else if (rec.id === 'large_torch') {
            sceneProps.consumeFragment(rec.clothFrag);
            torch.upgradeTorchTier(rec.torchObj, 'large');
          } else if (rec.id === 'lantern') {
            sceneProps.consumeFragment(rec.ironFrag);
            torch.upgradeTorchTier(rec.torchObj, 'lantern');
          } else if (rec.id === 'fixed_torch') {
            sceneProps.consumeFragment(rec.poleFrag);
            torch.consumeTorch(rec.torchObj);
            sceneProps.createFixedTorchInHand(rec.resultHand, cx, cz);
          } else if (rec.id === 'fixed_torch_upgrade') {
            sceneProps.consumeFragment(rec.clothFrag);
            sceneProps.upgradeFixedTorch(rec.fixedTorchObj);
          } else if (rec.id === 'meat_stick') {
            sceneProps.consumeFragment(rec.poleFrag);
            baitSystem.holding[rec.meatHand] = false;
            sceneProps.spawnCraftedFragmentInHand('meat_stick', rec.resultHand, cx, cz);
          } else if (rec.id === 'mini_pyre') {
            sceneProps.consumeFragment(rec.fL);
            sceneProps.consumeFragment(rec.fR);
            sceneProps.createMiniPyreInHand('left', cx, cz);
          } else if (
            rec.id === 'pole' || rec.id === 'plank' || rec.id === 'iron_plate' ||
            rec.id === 'thick_cloth' || rec.id === 'dense_coal' ||
            rec.id === 'flare_bundle'
          ) {
            sceneProps.consumeFragment(rec.fL);
            sceneProps.consumeFragment(rec.fR);
            sceneProps.spawnCraftedFragmentInHand(rec.id, 'left', cx, cz);
          } else if (rec.id === 'chest_upgrade') {
            sceneProps.consumeFragment(rec.fL);
            sceneProps.consumeFragment(rec.fR);
            sceneProps.upgradeChest();
          } else if (rec.id === 'brazier_upgrade') {
            sceneProps.consumeFragment(rec.fL);
            sceneProps.consumeFragment(rec.fR);
            brazier.upgradeBrazier();
            torch.emitFlintSparks(brazierPos.x, 1.15, brazierPos.z, true);
          }
          crafting.active = false;
          crafting.recipe = null;
          crafting.progress = 0;
          updateCraftLoaderVisual();
          syncCanvasCursor();
        }
      }
    }

    // Interpolação suave do zoom da câmera (dolly em direção ao cursor sem alterar o frustum dos ratos)
    const zoomDiff = Math.abs(camTargetZoom - camZoom);
    const lookDiff =
      Math.abs(camDesiredLook.x - camTargetLook.x) +
      Math.abs(camDesiredLook.z - camTargetLook.z);
    if (zoomDiff > 0.0002 || lookDiff > 0.0005) {
      const zLerp = 1.0 - Math.exp(-10.5 * dt);
      camZoom += (camTargetZoom - camZoom) * zLerp;
      camTargetLook.x += (camDesiredLook.x - camTargetLook.x) * zLerp;
      camTargetLook.z += (camDesiredLook.z - camTargetLook.z) * zLerp;
      if (Math.abs(camTargetZoom - camZoom) <= 0.0002) camZoom = camTargetZoom;
      if (Math.abs(camDesiredLook.x - camTargetLook.x) <= 0.0005) camTargetLook.x = camDesiredLook.x;
      if (Math.abs(camDesiredLook.z - camTargetLook.z) <= 0.0005) camTargetLook.z = camDesiredLook.z;
      applyCameraTransform();
      updateCamRight();
      if (sceneProps.isChestOpen()) {
        positionChestModalNearChest();
      }
      if (params.interactiveMouse && torch.hasPointer) {
        const zHit = projectToGround(lastClientPos.x, lastClientPos.y);
        if (zHit) {
          torch.setCursorTarget(zHit.x, zHit.z, handIntersectPoint.x, handIntersectPoint.z, camRightVec.x, camRightVec.z);
        }
      }
    }

    brazier.update(dt, elapsedTime, params.brazierRadiusScale, params.debugInfiniteBrazier);
    // Se o braseiro apagar (virar brasa) enquanto a janela do baú estiver aberta, fecha o baú (exceto modo debug)!
    if (sceneProps.isChestOpen() && brazier.isEmber() && !params.debugChestAlwaysOpen) {
      sceneProps.setChestOpen(false);
    }
    const inUiLayer = sceneProps.isChestOpen();
    sceneProps.update(dt, elapsedTime, params, torch.cursorPos, busyCount, brazier, crafting.active ? crafting.progress : 0);
    torch.update(dt, elapsedTime, params, brazier, busyCount, inUiLayer);
    baitSystem.update(dt, elapsedTime, params, torch.handAnchor, torch.camRight, inUiLayer);
    swarm.update(dt, elapsedTime, params, brazier, torch, baitSystem, sceneProps);
    syncCanvasCursor();

    // Modula a luz ambiente fria conforme a presença real de fogo na cena (braseiro + tochas portáteis + tochas fixas)
    let maxTorchInt = 0;
    for (let ti = 0; ti < torch.torches.length; ti++) {
      if (torch.torches[ti].intensity > maxTorchInt) maxTorchInt = torch.torches[ti].intensity;
    }
    for (let fi = 0; fi < sceneProps.fixedTorches.length; fi++) {
      const ft = sceneProps.fixedTorches[fi];
      if (ft.active && ft.intensity > maxTorchInt) maxTorchInt = ft.intensity;
    }
    const sceneLightFactor = Math.min(1.0, Math.max(brazier.isEmber() ? 0.0 : brazier.fireLevel, maxTorchInt));
    const targetHemi = sceneLightFactor * 0.18;
    const targetMoon = sceneLightFactor * 0.13;
    hemiLight.intensity += (targetHemi - hemiLight.intensity) * Math.min(1.0, dt * 4.0);
    moonRimLight.intensity += (targetMoon - moonRimLight.intensity) * Math.min(1.0, dt * 4.0);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
