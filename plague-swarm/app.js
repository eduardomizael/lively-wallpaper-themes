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

  // Câmera 3/4 isométrica com FOV estreito para profundidade cinematográfica
  const camera = new THREE.PerspectiveCamera(
    34,
    window.innerWidth / window.innerHeight,
    0.5,
    120
  );
  camera.position.set(11.0, 19.5, 17.5);
  camera.lookAt(0, 0, 0);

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
  const handOverlayEl = document.getElementById('hand-overlay');
  const handOverlayLeftEl = document.getElementById('hand-overlay-left');
  const handOverlayRightEl = document.getElementById('hand-overlay-right');
  const CRAFT_RING_CIRC = 144.51;

  function buildRusticItemSvg(type, potency) {
    const scale = (0.78 + Math.max(0, Math.min(1, (potency - 0.6) / 0.85)) * 0.36).toFixed(2);
    if (type === 'wood') {
      return (
        `<svg class="chest-item-svg" width="58" height="46" viewBox="0 0 64 52" style="transform:scale(${scale})">` +
        `<path d="M8 34 L16 26 L44 12 L56 15 L53 23 L48 25 L24 39 L12 41 Z" fill="#6f5032" stroke="#2d1e12" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M16 26 L44 12 L51 15 L23 30 Z" fill="#8f6b45" opacity="0.85"/>` +
        `<path d="M19 31 L42 19 M25 34 L48 21 M14 35 L29 27" stroke="#3b2615" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M51 15 L56 15 L54 21 L49 22 Z" fill="#a8845a"/>` +
        `<ellipse cx="32" cy="27" rx="3.2" ry="1.8" transform="rotate(-26 32 27)" fill="#462e1a"/>` +
        `</svg>`
      );
    }
    if (type === 'torch' || type === 'fixed_torch' || type === 'lantern') {
      const h = type === 'fixed_torch' ? 54 : 46;
      if (type === 'lantern') {
        return (
          `<svg class="chest-item-svg" width="44" height="50" viewBox="0 0 44 52">` +
          `<path d="M12 16 L22 7 L32 16 Z" fill="#3a312c" stroke="#161210" stroke-width="1.8"/>` +
          `<rect x="13" y="16" width="18" height="22" rx="2" fill="#2c2420" stroke="#14100e" stroke-width="1.8"/>` +
          `<ellipse cx="22" cy="27" rx="5" ry="7" fill="#d88636" opacity="0.85"/>` +
          `<path d="M18 16 L18 38 M26 16 L26 38 M12 38 L32 38" stroke="#1a1512" stroke-width="2"/>` +
          `</svg>`
        );
      }
      return (
        `<svg class="chest-item-svg" width="40" height="${h}" viewBox="0 0 40 52">` +
        `<path d="M18 48 L22 18 L25 18 L22 48 Z" fill="#6d4f32" stroke="#281a0f" stroke-width="1.6"/>` +
        `<ellipse cx="23" cy="14" rx="7" ry="9" fill="#8b7a64" stroke="#2d231a" stroke-width="1.6"/>` +
        `<path d="M17 12 L29 14 M17 17 L28 19" stroke="#3c2f23" stroke-width="1.4"/>` +
        `</svg>`
      );
    }
    if (type === 'mini_pyre') {
      return (
        `<svg class="chest-item-svg" width="52" height="44" viewBox="0 0 54 46">` +
        `<path d="M8 20 L46 20 L40 36 L14 36 Z" fill="#3b322d" stroke="#161210" stroke-width="2" stroke-linejoin="round"/>` +
        `<ellipse cx="27" cy="20" rx="18" ry="5" fill="#231d1c" stroke="#161210" stroke-width="1.6"/>` +
        `<circle cx="22" cy="19" r="3.5" fill="#5e2514"/><circle cx="31" cy="20" r="3" fill="#471d12"/>` +
        `</svg>`
      );
    }
    if (type === 'iron_plate') {
      return (
        `<svg class="chest-item-svg" width="58" height="48" viewBox="0 0 64 54">` +
        `<polygon points="9,36 15,13 54,11 56,37 14,42" fill="#463d39" stroke="#181311" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<polygon points="15,13 54,11 52,20 13,22" fill="#655851" opacity="0.75"/>` +
        `<circle cx="19" cy="19" r="2.2" fill="#201916"/><circle cx="48" cy="17" r="2.2" fill="#201916"/>` +
        `<circle cx="17" cy="35" r="2.2" fill="#201916"/><circle cx="49" cy="32" r="2.2" fill="#201916"/>` +
        `<path d="M26 24 L42 22 L39 32 L24 33 Z" fill="#6f4124" opacity="0.5"/>` +
        `</svg>`
      );
    }
    if (type === 'plank') {
      return (
        `<svg class="chest-item-svg" width="60" height="48" viewBox="0 0 64 52">` +
        `<polygon points="6,32 13,18 57,14 55,30 11,38" fill="#7c5a37" stroke="#2c1d11" stroke-width="2" stroke-linejoin="round"/>` +
        `<polygon points="13,18 57,14 56,21 12,25" fill="#9e764c" opacity="0.8"/>` +
        `<path d="M13 27 L54 22 M11 32 L52 27" stroke="#3c2614" stroke-width="1.5"/>` +
        `</svg>`
      );
    }
    if (type === 'thick_cloth') {
      return (
        `<svg class="chest-item-svg" width="56" height="48" viewBox="0 0 60 52">` +
        `<rect x="10" y="15" width="40" height="22" rx="8" fill="#9a886f" stroke="#32281e" stroke-width="2"/>` +
        `<path d="M18 15 L18 37 M30 15 L30 37 M42 15 L42 37" stroke="#4f4131" stroke-width="2.2"/>` +
        `<ellipse cx="48" cy="26" rx="4" ry="9" fill="#6c5d49" stroke="#32281e" stroke-width="1.6"/>` +
        `</svg>`
      );
    }
    if (type === 'dense_coal') {
      return (
        `<svg class="chest-item-svg" width="56" height="50" viewBox="0 0 60 54">` +
        `<polygon points="10,38 7,20 20,8 42,7 53,20 49,38 34,47 16,45" fill="#1e1b1d" stroke="#080708" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<polygon points="20,8 42,7 43,23 21,25" fill="#322e31"/>` +
        `<polygon points="42,7 53,20 46,32 43,23" fill="#272427"/>` +
        `<path d="M21 25 L43 23 M26 36 L38 33" stroke="#5c2a18" stroke-width="1.4" opacity="0.75"/>` +
        `</svg>`
      );
    }
    if (type === 'flare_bundle') {
      return (
        `<svg class="chest-item-svg" width="52" height="48" viewBox="0 0 56 52">` +
        `<circle cx="28" cy="28" r="15" fill="#6d5d4a" stroke="#282018" stroke-width="2"/>` +
        `<path d="M16 24 L40 32 M16 32 L40 24" stroke="#3b2f23" stroke-width="2.4"/>` +
        `<path d="M28 13 Q33 6 38 10" fill="none" stroke="#c97a34" stroke-width="2.2" stroke-linecap="round"/>` +
        `<circle cx="38" cy="10" r="2.6" fill="#ff9e38"/>` +
        `</svg>`
      );
    }
    if (type === 'meat_stick') {
      return (
        `<svg class="chest-item-svg" width="60" height="50" viewBox="0 0 64 54">` +
        `<path d="M8 44 L44 16 L47 20 L11 48 Z" fill="#7a5938" stroke="#2c1d11" stroke-width="1.8"/>` +
        `<path d="M39 16 Q44 6 54 11 Q59 20 49 25 Q40 27 39 16 Z" fill="#6e221d" stroke="#290a08" stroke-width="1.8"/>` +
        `</svg>`
      );
    }
    if (type === 'meat') {
      return (
        `<svg class="chest-item-svg" width="46" height="42" viewBox="0 0 48 44">` +
        `<path d="M10 30 Q8 16 20 11 Q34 8 39 20 Q41 33 27 36 Q15 38 10 30 Z" fill="#6b201c" stroke="#260908" stroke-width="2"/>` +
        `<path d="M16 19 Q24 14 33 21 M15 27 Q25 23 34 28" fill="none" stroke="#a67c63" stroke-width="1.6" opacity="0.65"/>` +
        `</svg>`
      );
    }
    if (type === 'pole') {
      return (
        `<svg class="chest-item-svg" width="60" height="50" viewBox="0 0 64 54">` +
        `<path d="M7 44 L53 8 L58 13 L12 49 Z" fill="#7c5b3b" stroke="#2d1e12" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M9 43 L53 9 L55 11 L11 45 Z" fill="#9e7850" opacity="0.8"/>` +
        `<path d="M18 37 L46 15 M26 35 L49 17" stroke="#3c2614" stroke-width="1.4" stroke-linecap="round"/>` +
        `</svg>`
      );
    }
    if (type === 'cloth') {
      return (
        `<svg class="chest-item-svg" width="56" height="48" viewBox="0 0 60 52" style="transform:scale(${scale})">` +
        `<path d="M12 16 L28 10 L48 15 L45 28 L51 37 L35 42 L24 38 L10 41 L14 27 Z" fill="#8f7e67" stroke="#332a20" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M16 20 Q30 14 44 19 M14 29 Q28 24 43 30 M16 36 Q29 33 42 37" fill="none" stroke="#534636" stroke-width="1.5" stroke-linecap="round"/>` +
        `<path d="M22 13 L25 38 M36 12 L34 40" stroke="#6d5e4b" stroke-width="1.1" opacity="0.55"/>` +
        `</svg>`
      );
    }
    if (type === 'iron') {
      return (
        `<svg class="chest-item-svg" width="58" height="46" viewBox="0 0 64 52" style="transform:scale(${scale})">` +
        `<polygon points="10,33 17,17 52,13 55,25 46,37 14,39" fill="#463d39" stroke="#1a1513" stroke-width="2" stroke-linejoin="round"/>` +
        `<polygon points="17,17 52,13 49,21 15,24" fill="#635650" opacity="0.8"/>` +
        `<path d="M19 29 L46 25 M26 19 L22 36" stroke="#2c2420" stroke-width="1.5"/>` +
        `<circle cx="21" cy="23" r="2.2" fill="#251d1a"/>` +
        `<circle cx="45" cy="29" r="2.2" fill="#251d1a"/>` +
        `<path d="M32 22 L40 20 L38 26 L30 27 Z" fill="#704327" opacity="0.55"/>` +
        `</svg>`
      );
    }
    return (
      `<svg class="chest-item-svg" width="52" height="48" viewBox="0 0 56 52" style="transform:scale(${scale})">` +
      `<polygon points="14,38 9,24 18,12 34,9 46,18 44,33 33,42 20,42" fill="#232022" stroke="#0c0a0b" stroke-width="2" stroke-linejoin="round"/>` +
      `<polygon points="18,12 34,9 36,21 20,23" fill="#363235"/>` +
      `<polygon points="34,9 46,18 41,28 36,21" fill="#2b272a"/>` +
      `<polygon points="9,24 20,23 23,35 14,38" fill="#181618"/>` +
      `<polygon points="20,23 36,21 41,28 33,42 23,35" fill="#1d1a1c"/>` +
      `<path d="M20 23 L36 21 M23 35 L33 42 M18 12 L20 23" stroke="#494245" stroke-width="1.1" opacity="0.6"/>` +
      `</svg>`
    );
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
    if (t) return { type: t.tier === 'lantern' ? 'lantern' : 'torch', potency: 1.0, key: t.tier };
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

    // Detecta o item exato sob o ponteiro e acende uma aura sutil no chão embaixo dele!
    hoveringProp = false;
    if (!sceneProps.isChestOpen() && getHandsBusyCount() < 2) {
      const hTorch = torch.hitTestGroundTorch(hit.x, hit.z);
      const hFixed = !hTorch ? sceneProps.hitTestGroundFixedTorch(hit.x, hit.z) : null;
      const hFrag = !hTorch && !hFixed ? sceneProps.hitTestGroundFragment(hit.x, hit.z) : null;
      const hMeat = !hTorch && !hFixed && !hFrag ? baitSystem.hitTestGroundMeat(hit.x, hit.z) : null;
      const hHang = !hTorch && !hFixed && !hFrag && !hMeat && sceneProps.hitTestHangingMeat(raycaster, hit);
      const hChest = !hTorch && !hFixed && !hFrag && !hMeat && !hHang && (!brazier.isEmber() || params.debugChestAlwaysOpen) && sceneProps.hitTestChest(raycaster, hit);
      const hEmber = !hTorch && !hFixed && !hFrag && !hMeat && !hHang && !hChest && brazier.isEmber() && Math.hypot(hit.x - brazierPos.x, hit.z - brazierPos.z) < 1.65;

      if (hTorch) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(hTorch.pos.x, hTorch.pos.z, 1.05);
      } else if (hFixed) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(hFixed.pos.x, hFixed.pos.z, 1.05);
      } else if (hFrag) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(hFrag.pos.x, hFrag.pos.z, 0.92);
      } else if (hMeat) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(hMeat.x, hMeat.z, 0.95);
      } else if (hHang) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(sceneProps.rackPos.x - 0.24, sceneProps.rackPos.z + 0.02, 1.25);
      } else if (hChest) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(sceneProps.chestPos.x, sceneProps.chestPos.z, 1.35);
      } else if (hEmber) {
        hoveringProp = true;
        sceneProps.setHoverHighlight(brazierPos.x, brazierPos.z, 1.45);
      } else {
        sceneProps.clearHoverHighlight();
      }
    } else {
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
      sceneProps.clearHoverHighlight();
      syncCanvasCursor();
      return;
    }

    // Tocha Fixa no chão só pode ser pega/movida se estiver APAGADA!
    const groundFixedTorch = sceneProps.hitTestGroundFixedTorch(hit.x, hit.z);
    if (groundFixedTorch) {
      sceneProps.pickUpFixedTorch(groundFixedTorch, hand);
      sceneProps.clearHoverHighlight();
      syncCanvasCursor();
      return;
    }

    const groundFrag = sceneProps.hitTestGroundFragment(hit.x, hit.z);
    if (groundFrag) {
      sceneProps.pickUpFragment(groundFrag, hand);
      syncCanvasCursor();
      return;
    }

    const groundMeat = baitSystem.hitTestGroundMeat(hit.x, hit.z);
    if (groundMeat) {
      baitSystem.pickUpGroundMeat(groundMeat, hand);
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

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(w, h);
    renderer.setPixelRatio(dpr);

    brazier.setPixelRatio(dpr);
    torch.setPixelRatio(dpr);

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
