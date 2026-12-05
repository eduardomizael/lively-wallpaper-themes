(function () {
  'use strict';

  const urlParams = new URLSearchParams(window.location.search);
  const isPreview = urlParams.has('preview');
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
    igniteTorch: () => {
      if (torch) torch.ignite(torch.pos.x, torch.pos.z);
    },
    strikeFlint: () => {
      if (torch) torch.strikeFlintFail(torch.pos.x, torch.pos.z);
    },
    extinguishTorch: () => {
      if (torch) torch.extinguish();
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
  scene.background = new THREE.Color(0x050406);
  scene.fog = new THREE.FogExp2(0x050406, 0.0125);

  // Câmera 3/4 isométrica com FOV estreito para profundidade cinematográfica
  const camera = new THREE.PerspectiveCamera(
    34,
    window.innerWidth / window.innerHeight,
    0.5,
    120
  );
  camera.position.set(11.0, 19.5, 17.5);
  camera.lookAt(0, 0, 0);

  // Luz ambiente fria de cripta/luar calibrada (mantém escuridão profunda nas bordas + contraste frio vs fogo)
  const hemiLight = new THREE.HemisphereLight(0x4b689c, 0x080a10, 0.22);
  scene.add(hemiLight);

  const moonRimLight = new THREE.DirectionalLight(0x4d6b9e, 0.16);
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

  // Sistema da Tocha Improvisada + Pederneira probabilística
  const torch = window.PlagueTorch.createTorchSystem(scene, brazier.glowTex);

  // Sistema de Isca de Carne + Manchas de Sangue
  const baitSystem = window.PlagueBait.createBaitSystem(scene);

  // Objetos diegéticos ao lado do braseiro: Pilha de Tochas + Carne Pendurada gotejando sobre poça de sangue escuro
  const sceneProps = window.PlagueProps.createSceneProps(scene, brazierPos, torch, baitSystem);

  // Horda de ratos instanciados com olhos brilhantes
  const swarm = window.PlagueRats.createRatSwarm(scene, brazierPos);

  // Modo demonstração opcional (?demoBait) para inspeção visual da carne e sangue
  if (isDemoBait) {
    baitSystem.pickUpMeat();
    torch.setTarget(0.8, 1.3);
    torch.pos.set(0.8, 0, 1.3);
    baitSystem.throwMeat(1.5, 2.2);
  }

  let hoveringProp = false;
  function syncCanvasCursor() {
    const holdingAny = params.interactiveMouse && (torch.holding || baitSystem.holdingMeat);
    canvas.classList.toggle('custom-cursor', holdingAny);
    canvas.classList.toggle('hover-interact', !holdingAny && params.interactiveMouse && hoveringProp);
  }
  syncCanvasCursor();

  // Projeção do cursor no chão (y = 0)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const intersectPoint = new THREE.Vector3();

  function projectToGround(clientX, clientY) {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, intersectPoint)) {
      return intersectPoint;
    }
    return null;
  }

  let elapsedTime = 0;

  window.addEventListener('pointermove', (e) => {
    if (!params.interactiveMouse) return;
    const hit = projectToGround(e.clientX, e.clientY);
    if (hit) {
      torch.setTarget(hit.x, hit.z);
      hoveringProp =
        sceneProps.hitTestTorchPile(raycaster, hit) ||
        sceneProps.hitTestHangingMeat(raycaster, hit);
      syncCanvasCursor();
    }
  });

  window.addEventListener('pointerdown', (e) => {
    if (!params.interactiveMouse) return;
    if (e.button !== 0) return;
    // Ignora cliques dentro do painel lil-gui
    if (e.target && e.target.closest && e.target.closest('.lil-gui')) return;
    const hit = projectToGround(e.clientX, e.clientY);
    if (!hit) return;

    // 1. Clicou na Pilha de Tochas ao lado do braseiro -> pega uma tocha na mão!
    if (sceneProps.hitTestTorchPile(raycaster, hit)) {
      baitSystem.putAwayMeat();
      torch.pickUp(hit.x, hit.z, false);
      sceneProps.triggerPilePickup();
      syncCanvasCursor();
      return;
    }

    // 2. Clicou na Peça de Carne pendurada -> pega um pedaço de carne na mão!
    if (sceneProps.hitTestHangingMeat(raycaster, hit)) {
      torch.putAway();
      baitSystem.pickUpMeat();
      sceneProps.triggerMeatPickup();
      syncCanvasCursor();
      return;
    }

    // 3. Se estiver segurando carne -> joga a carne no chão!
    if (baitSystem.holdingMeat) {
      baitSystem.throwMeat(hit.x, hit.z);
      syncCanvasCursor();
      return;
    }

    // 4. Se estiver segurando tocha -> pederneira (1 clique faisquinha, 2 cliques chance de acender!)
    if (torch.holding) {
      torch.handlePointerDown(hit.x, hit.z, e.clientX, e.clientY, elapsedTime);
    }
  });

  // Atalhos opcionais de teclado (Esc larga o item da mão)
  let toolGuiCtrl = null;
  function setActiveTool(toolNum) {
    params.activeTool = toolNum;
    if (toolNum === 1) {
      baitSystem.putAwayMeat();
      if (!torch.holding) torch.pickUp(torch.pos.x, torch.pos.z, false);
    } else if (toolNum === 2) {
      torch.putAway();
      baitSystem.pickUpMeat();
    } else {
      torch.putAway();
      baitSystem.putAwayMeat();
    }
    syncCanvasCursor();
    if (toolGuiCtrl) toolGuiCtrl.updateDisplay();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setActiveTool(0);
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
    }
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

    brazier.update(elapsedTime, params.brazierRadiusScale);
    sceneProps.update(dt, elapsedTime);
    torch.update(dt, elapsedTime, params, brazierPos);
    baitSystem.update(dt, elapsedTime, params, torch.pos);
    swarm.update(dt, elapsedTime, params, brazier, torch, baitSystem.baits);
    syncCanvasCursor();

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
