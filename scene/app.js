import * as THREE from '/node_modules/three/build/three.module.js';

let timeline = null;
let renderer, scene, camera;
let currentModelKey = null;
let modelGroup = null;
let envGroup = null;
let particles = null;

function createScene(theme) {
  const container = document.getElementById('canvas-container');
  const bgHex = theme?.bgHex || '#EDE4D3';
  const accentHex = theme?.accentHex || '#2563EB';
  const secondaryHex = theme?.secondaryHex || '#EA580C';

  document.body.style.background = bgHex;
  document.getElementById('progress-bar-fill').style.background = accentHex;
  document.getElementById('kicker-dot').style.background = accentHex;
  document.getElementById('callout-badge').style.background = accentHex;

  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1080, 1920);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, 24, 58);

  camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 120);
  camera.position.set(8.5, 6.2, 11.5);
  camera.lookAt(0, 1.4, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8d99ae, 1.15);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xfff6e5, 1.55);
  dir.position.set(10, 18, 12);
  dir.castShadow = true;
  scene.add(dir);

  const rim = new THREE.DirectionalLight(new THREE.Color(accentHex), 0.55);
  rim.position.set(-10, 6, -8);
  scene.add(rim);

  envGroup = new THREE.Group();
  const grid = new THREE.GridHelper(36, 36, new THREE.Color(accentHex), 0xb8b0a0);
  grid.position.y = -0.02;
  grid.material.opacity = 0.28;
  grid.material.transparent = true;
  envGroup.add(grid);

  const floorGeo = new THREE.CircleGeometry(22, 48);
  const floorColor = theme?.envType === 'ocean' ? 0x1d6fa5 : (theme?.envType === 'space' ? 0x1e293b : 0xdccfb8);
  const floorMat = new THREE.MeshStandardMaterial({
    color: floorColor,
    roughness: theme?.envType === 'ocean' ? 0.25 : 0.85,
    metalness: theme?.envType === 'ocean' ? 0.2 : 0.05
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.05;
  floor.receiveShadow = true;
  envGroup.add(floor);

  // Floating subtle particles
  const pCount = 90;
  const pGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pos[i * 3] = (Math.sin(i * 12.7) * 10);
    pos[i * 3 + 1] = 0.5 + (i % 15) * 0.55;
    pos[i * 3 + 2] = (Math.cos(i * 9.3) * 10);
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: new THREE.Color(accentHex), size: 0.14, transparent: true, opacity: 0.55 })
  );
  envGroup.add(particles);
  scene.add(envGroup);

  modelGroup = new THREE.Group();
  scene.add(modelGroup);

  return { accentHex, secondaryHex };
}

function buildEngineeringModel(type, accentHex, secondaryHex) {
  const g = new THREE.Group();
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const matAccent = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), roughness: 0.35, metalness: 0.2 });
  const matSec = new THREE.MeshStandardMaterial({ color: new THREE.Color(secondaryHex), roughness: 0.35, metalness: 0.25 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.72 });

  const addPart = (mesh, delay = 0) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.baseY = mesh.position.y;
    mesh.userData.delay = delay;
    g.add(mesh);
    return mesh;
  };

  if (type === 'bridge') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.38, 1.9), matConcrete);
    deck.position.set(0, 2.2, 0);
    addPart(deck, 0.15);
    for (const x of [-3.2, 3.2]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.8, 1.8), matAccent);
      pylon.position.set(x, 2.9, 0);
      addPart(pylon, 0.05);
      for (let c = -3; c <= 3; c++) {
        if (c === 0) continue;
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8), matSec);
        cable.position.set(x + c * 0.65, 3.9, 0.75);
        cable.rotation.z = c * 0.22;
        addPart(cable, 0.25 + Math.abs(c) * 0.04);
      }
    }
  } else if (type === 'tower') {
    for (let i = 0; i < 8; i++) {
      const w = 3.2 - i * 0.28;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, w), i % 2 === 0 ? matGlass : matSteel);
      tier.position.set(0, 0.45 + i * 0.88, 0);
      addPart(tier, i * 0.07);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.4, 12), matSec);
    spire.position.set(0, 8.2, 0);
    addPart(spire, 0.6);
  } else if (type === 'tunnel') {
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 8.5, 32, 1, true), matConcrete);
    outer.rotation.z = Math.PI / 2;
    outer.position.set(0, 2.6, 0);
    addPart(outer, 0.05);
    for (let i = -3; i <= 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.14, 12, 32), i % 2 === 0 ? matAccent : matSteel);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(i * 1.25, 2.6, 0);
      addPart(ring, 0.12 + (i + 3) * 0.06);
    }
    const road = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.25, 3.0), matSteel);
    road.position.set(0, 1.3, 0);
    addPart(road, 0.2);
  } else if (type === 'rocket') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 5.4, 24), matConcrete);
    body.position.set(0, 3.3, 0);
    addPart(body, 0.1);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.9, 24), matAccent);
    nose.position.set(0, 6.95, 0);
    addPart(nose, 0.25);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 1.1), matSec);
      const ang = (i * Math.PI) / 2;
      fin.position.set(Math.cos(ang) * 1.15, 1.2, Math.sin(ang) * 1.15);
      fin.rotation.y = -ang;
      addPart(fin, 0.18);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 16), matSec);
    flame.rotation.x = Math.PI;
    flame.position.set(0, 0.2, 0);
    flame.userData.pulse = true;
    addPart(flame, 0.35);
  } else if (type === 'turbine') {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 6.2, 16), matConcrete);
    mast.position.set(0, 3.1, 0);
    addPart(mast, 0.05);
    const hub = new THREE.Group();
    hub.position.set(0, 6.1, 0.55);
    hub.userData.spinZ = true;
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 1.4), matAccent);
    nacelle.position.set(0, 0, -0.5);
    hub.add(nacelle);
    for (let b = 0; b < 3; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.08), matSec);
      blade.position.y = 1.65;
      bladeWrap.add(blade);
      hub.add(bladeWrap);
    }
    g.add(hub);
  } else if (type === 'dam') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.6, 1.6), matConcrete);
    wall.position.set(0, 2.3, 0);
    addPart(wall, 0.08);
    const waterHigh = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.8, 4.0), matGlass);
    waterHigh.position.set(0, 1.9, -2.8);
    addPart(waterHigh, 0.2);
    for (const x of [-2.2, 0, 2.2]) {
      const gate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.45), matAccent);
      gate.position.set(x, 1.2, 0.9);
      addPart(gate, 0.3);
    }
  } else if (type === 'ship') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.6, 2.5), matSteel);
    hull.position.set(0, 1.0, 0);
    addPart(hull, 0.05);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 2.4), matSec);
    deck.position.set(0, 1.95, 0);
    addPart(deck, 0.15);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 2.0), matConcrete);
    bridge.position.set(-2.4, 3.0, 0);
    addPart(bridge, 0.25);
    for (let i = 0; i < 4; i++) {
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.8), i % 2 === 0 ? matAccent : matSec);
      cargo.position.set(-0.4 + i * 1.35, 2.55, 0);
      addPart(cargo, 0.3 + i * 0.06);
    }
  } else if (type === 'foundation') {
    for (let x = -2; x <= 2; x += 2) {
      for (let z = -2; z <= 2; z += 2) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.8, 14), matSteel);
        pile.position.set(x, 1.9, z);
        addPart(pile, 0.06 * (x + z + 5));
      }
    }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.75, 6.2), matConcrete);
    slab.position.set(0, 4.1, 0);
    addPart(slab, 0.35);
    const core = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), matAccent);
    core.position.set(0, 5.5, 0);
    addPart(core, 0.45);
  } else if (type === 'compare') {
    const small = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.4), matConcrete);
    small.position.set(-2.6, 1.1, 0);
    addPart(small, 0.05);
    const big = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.2, 2.4), matAccent);
    big.position.set(1.8, 3.1, 0);
    addPart(big, 0.2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 0.18), matSec);
    bar.position.set(0, 6.6, 0);
    addPart(bar, 0.35);
  } else {
    // cutaway default
    const shell = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 3.8), matGlass);
    shell.position.set(0, 2.2, 0);
    addPart(shell, 0.05);
    for (let i = -1; i <= 1; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 3.2), matSteel);
      rib.position.set(i * 1.5, 2.2, 0);
      addPart(rib, 0.15 + (i + 1) * 0.08);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 4.4, 20), matSec);
    core.rotation.z = Math.PI / 2;
    core.position.set(0, 2.2, 0);
    addPart(core, 0.3);
  }

  return g;
}

function updateHud(act, timeSec) {
  const pct = Math.min(100, Math.max(0, (timeSec / timeline.totalDuration) * 100));
  document.getElementById('progress-bar-fill').style.width = `${pct.toFixed(2)}%`;

  document.getElementById('kicker-text').textContent = act.kicker || 'HOW TO BUILD';
  const titleEl = document.getElementById('section-title');
  titleEl.innerHTML = (act.titleParts || [])
    .map((p) => (p.highlight ? `<span class="hl" style="color:${timeline.theme.accentHex}">${p.text}</span>` : p.text))
    .join('');

  const statCard = document.getElementById('stat-card');
  if (act.statValue) {
    statCard.style.display = 'block';
    document.getElementById('stat-value').textContent = act.statValue;
    document.getElementById('stat-label').textContent = act.statLabel || '';
  } else {
    statCard.style.display = 'none';
  }

  const badge = document.getElementById('callout-badge');
  if (act.accentNote) {
    badge.style.display = 'block';
    badge.textContent = act.accentNote;
  } else {
    badge.style.display = 'none';
  }

  const capBox = document.getElementById('caption-box');
  const activeChunk = timeline.captions.find((c) => timeSec >= c.start - 0.03 && timeSec <= c.end + 0.08);
  if (!activeChunk) {
    capBox.style.visibility = 'hidden';
  } else {
    capBox.style.visibility = 'visible';
    capBox.innerHTML = activeChunk.words
      .map((w) => {
        const isNow = timeSec >= w.start && timeSec <= w.end;
        const cls = ['cap-word', w.highlight ? 'hl' : '', isNow ? 'active' : ''].filter(Boolean).join(' ');
        const em = w.emoji ? ` ${w.emoji}` : '';
        return `<span class="${cls}">${w.text}${em}</span>`;
      })
      .join('');
  }
}

async function init() {
  const res = await fetch('/assets/timeline.json');
  timeline = await res.json();
  const { accentHex, secondaryHex } = createScene(timeline.theme);

  window.seekTo = (timeSec) => {
    const act =
      timeline.acts.find((a) => timeSec >= a.start && timeSec < a.end) ||
      timeline.acts[timeline.acts.length - 1];

    const actDur = Math.max(0.5, act.end - act.start);
    const localT = Math.min(1, Math.max(0, (timeSec - act.start) / actDur));

    const modelKey = `${act.id}:${act.visualModel}`;
    if (currentModelKey !== modelKey) {
      currentModelKey = modelKey;
      while (modelGroup.children.length) modelGroup.remove(modelGroup.children[0]);
      modelGroup.add(buildEngineeringModel(act.visualModel, accentHex, secondaryHex));
    }

    // Smooth camera orbit
    const angle = 0.55 + timeSec * 0.22;
    camera.position.set(Math.cos(angle) * 12.2, 5.4 + Math.sin(timeSec * 0.5) * 0.6, Math.sin(angle) * 12.2);
    camera.lookAt(0, 2.3, 0);

    // Animate build-in and spinning parts
    const root = modelGroup.children[0];
    if (root) {
      for (const child of root.children) {
        if (child.userData.spinZ) {
          child.rotation.z = timeSec * 3.8;
          continue;
        }
        if (child.userData.pulse) {
          const s = 0.85 + 0.25 * Math.sin(timeSec * 16);
          child.scale.set(s, s, s);
        }
        const delay = child.userData.delay || 0;
        const p = Math.min(1, Math.max(0, (localT - delay * 0.45) / 0.35));
        const ease = 1 - Math.pow(1 - p, 3);
        const baseY = child.userData.baseY ?? child.position.y;
        child.position.y = baseY + (1 - ease) * 1.4;
        child.scale.setScalar(Math.max(0.001, ease));
      }
    }

    if (particles) {
      particles.rotation.y = timeSec * 0.08;
    }

    updateHud(act, timeSec);
    renderer.render(scene, camera);
  };

  window.seekTo(0);
  window.__READY__ = true;
}

init();
