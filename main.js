import { Game } from './game.js';
import { MODEL_LIBRARY, MODEL_CATEGORIES, buildLibraryModel } from './models.js';
import * as THREE from 'three';

var renderDiv = document.getElementById('renderDiv');

if (!renderDiv) {
  console.error('Fatal Error: renderDiv element not found.');
} else {
  var game = new Game(renderDiv);
  game.start();
  window.holoGame = game;

  // Deep-search helper (up to 3 levels inside game) so we NEVER miss scene or camera
  function deepFind(root, predicate, depth = 0, seen = new Set()) {
    if (!root || typeof root !== 'object' || depth > 3 || seen.has(root)) return null;
    seen.add(root);
    if (predicate(root)) return root;
    for (const key of Object.keys(root)) {
      try {
        const res = deepFind(root[key], predicate, depth + 1, seen);
        if (res) return res;
      } catch (e) {}
    }
    return null;
  }

  function getScene() {
    if (window._cachedScene) return window._cachedScene;
    const s = deepFind(game, v => v && v.isScene === true);
    if (s) window._cachedScene = s;
    return s;
  }

  function getCamera() {
    if (window._cachedCamera) return window._cachedCamera;
    const c = deepFind(game, v => v && v.isCamera === true);
    if (c) window._cachedCamera = c;
    return c;
  }

  // Locate the main model parent (skips lights, cameras, and single-mesh floor rings)
  function getRobotHolder() {
    if (window._modelHolder) return window._modelHolder;
    const scene = getScene();
    if (!scene) return null;

    let best = null;
    let maxMeshes = 0;
    scene.children.forEach(child => {
      if (!child.isLight && !child.isCamera) {
        let count = 0;
        child.traverse(n => { if (n.isMesh) count++; });
        if (count > maxMeshes) {
          maxMeshes = count;
          best = child;
        }
      }
    });
    if (best) window._modelHolder = best;
    return best;
  }

  function getActiveTargetRoot() {
    return window._activeLibModel || getRobotHolder();
  }

  // ==========================================================
  // 1. PART INSPECTOR CARD & FLOATING LABELS
  // ==========================================================
  const infoCard = document.createElement('div');
  Object.assign(infoCard.style, {
    display: 'none', position: 'fixed', top: '85px', left: '20px', maxWidth: '300px',
    zIndex: '1000', background: 'rgba(6, 18, 30, 0.92)', border: '1px solid #00e5ff',
    borderRadius: '8px', padding: '12px 14px', color: '#fff', fontFamily: 'sans-serif',
    boxShadow: '0 0 15px rgba(0, 229, 255, 0.3)', pointerEvents: 'none'
  });
  document.body.appendChild(infoCard);

  const labelsLayer = document.createElement('div');
  Object.assign(labelsLayer.style, {
    position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '900', overflow: 'hidden'
  });
  document.body.appendChild(labelsLayer);

  let labelsEnabled = false;
  let explodeFactor = 0;

  setInterval(() => {
    document.querySelectorAll('button').forEach(b => {
      if (b.textContent && b.textContent.includes('LABELS')) {
        labelsEnabled = b.textContent.includes('ON');
      }
    });
  }, 400);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let highlightedMesh = null;

  // small tooltip that follows the cursor and shows the part name
  const tip = document.createElement('div');
  Object.assign(tip.style, {
    position: 'fixed', display: 'none', zIndex: '1100', pointerEvents: 'none', maxWidth: '260px',
    background: 'rgba(6, 18, 30, 0.94)', border: '1px solid #00e5ff', borderRadius: '6px',
    padding: '6px 10px', color: '#fff', fontFamily: 'sans-serif', boxShadow: '0 0 12px rgba(0,229,255,0.35)'
  });
  document.body.appendChild(tip);

  function setHighlight(mesh) {
    if (highlightedMesh === mesh) return;
    if (highlightedMesh && highlightedMesh.userData._origMat) {
      highlightedMesh.material = highlightedMesh.userData._origMat;
      highlightedMesh.userData._hiMat.dispose();
      highlightedMesh.userData._origMat = null;
    }
    highlightedMesh = mesh;
    if (mesh && mesh.material && mesh.material.emissive) {
      mesh.userData._origMat = mesh.material;
      mesh.userData._hiMat = mesh.material.clone();       // clone so shared materials are never tinted
      mesh.userData._hiMat.emissive.setHex(0x0088cc);
      mesh.userData._hiMat.emissiveIntensity = 0.55;
      mesh.material = mesh.userData._hiMat;
    }
  }

  function inspectAtScreenPoint(clientX, clientY) {
    const targetRoot = getActiveTargetRoot();
    const camera = getCamera();
    if (!targetRoot || !camera) return;

    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const meshes = [];
    targetRoot.traverse(c => { if (c.isMesh && c.visible && !c.userData.ghost) meshes.push(c); });

    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hit = hits[0].object;
      setHighlight(hit);
      const info = hit.userData.info || '';
      tip.innerHTML = '<div style="font-size:13px;font-weight:700;color:#00e5ff;">' + (hit.name || 'Model Part') + '</div>' +
        (info ? '<div style="font-size:11px;color:#cde7f5;line-height:1.35;margin-top:2px;">' + info + '</div>' : '');
      tip.style.display = 'block';
      const w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.min(clientX + 16, window.innerWidth - w - 8) + 'px';
      tip.style.top = Math.min(clientY + 16, window.innerHeight - h - 8) + 'px';
      infoCard.style.display = 'block';
      infoCard.innerHTML = `
        <div style="font-size:11px;color:#00e5ff;letter-spacing:1px;margin-bottom:4px;">SELECTED COMPONENT</div>
        <div style="font-size:15px;font-weight:bold;margin-bottom:4px;">${hit.name || 'Model Part'}</div>
        <div style="font-size:12px;color:#cde7f5;line-height:1.4;">${info || 'Interactive 3D mesh component.'}</div>
      `;
    } else {
      setHighlight(null);
      tip.style.display = 'none';
      infoCard.style.display = 'none';
    }
  }

  window.addEventListener('pointermove', e => inspectAtScreenPoint(e.clientX, e.clientY));
  window.addEventListener('pointerdown', e => inspectAtScreenPoint(e.clientX, e.clientY));

  // ==========================================================
  // 2. BOTTOM-RIGHT HUD CONTROLS (EXPLODE, MODELS, GUIDE)
  // ==========================================================
  const hudBar = document.createElement('div');
  Object.assign(hudBar.style, {
    position: 'fixed', bottom: '20px', right: '195px', zIndex: '1000',
    display: 'flex', gap: '8px', alignItems: 'center'
  });
  document.body.appendChild(hudBar);

  function makeHudBtn(label) {
    const b = document.createElement('button');
    b.innerHTML = label;
    Object.assign(b.style, {
      padding: '9px 13px', background: 'rgba(6, 18, 30, 0.85)', color: '#00e5ff',
      border: '1px solid #00e5ff', borderRadius: '6px', fontFamily: 'inherit',
      fontSize: '13px', fontWeight: '600', cursor: 'pointer'
    });
    return b;
  }

  const explodeBtn = makeHudBtn('💥 Explode: OFF');
  const libBtn = makeHudBtn('🧬 Models');
  const guideBtn = makeHudBtn('📖 Guide');
  hudBar.append(explodeBtn, libBtn, guideBtn);

  // Explode works using world-space bounding-box center so even zero-origin GLTF parts fly apart cleanly!
  explodeBtn.onclick = () => {
    explodeFactor = explodeFactor === 0 ? 1 : 0;
    explodeBtn.innerHTML = explodeFactor ? '💥 Explode: ON' : '💥 Explode: OFF';

    const targetRoot = getActiveTargetRoot();
    if (!targetRoot) {
      console.warn('Explode: targetRoot not ready yet');
      return;
    }

    targetRoot.updateMatrixWorld(true);
    const rootBox = new THREE.Box3().setFromObject(targetRoot);
    const center = rootBox.getCenter(new THREE.Vector3());

    targetRoot.traverse(child => {
      if (child.isMesh && child.visible && !child.userData.noExplode) {
        if (!child.userData.origPos) {
          child.userData.origPos = child.position.clone();
          const meshBox = new THREE.Box3().setFromObject(child);
          const meshCenter = meshBox.getCenter(new THREE.Vector3());
          const dir = meshCenter.sub(center);
          if (dir.lengthSq() < 0.0001) dir.set(Math.random() - 0.5, 1, Math.random() - 0.5);
          dir.normalize();
          // Convert world direction into parent local space
          if (child.parent) {
            const invParent = child.parent.matrixWorld.clone().invert();
            dir.transformDirection(invParent).normalize();
          }
          child.userData.explodeDir = dir;
        }

        if (explodeFactor === 1) {
          child.position.copy(child.userData.origPos).addScaledVector(child.userData.explodeDir, 0.45);
        } else {
          child.position.copy(child.userData.origPos);
        }
      }
    });
  };

  // ==========================================================
  // 3. MODELS DRAWER
  // ==========================================================
  const drawer = document.createElement('div');
  Object.assign(drawer.style, {
    display: 'none', position: 'fixed', bottom: '64px', right: '20px',
    width: '340px', maxHeight: '65vh', overflowY: 'auto', zIndex: '1000',
    background: 'rgba(6, 18, 30, 0.95)', border: '1px solid #00e5ff',
    borderRadius: '8px', padding: '12px', color: '#fff', fontFamily: 'sans-serif'
  });
  document.body.appendChild(drawer);

  libBtn.onclick = () => {
    drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
  };

  // One-time lighting upgrade so the realistic materials (clearcoat, gloss) have something to reflect
  let envDone = false;
  async function setupRealisticLighting() {
    if (envDone) return; envDone = true;
    try {
      const scene = getScene();
      const renderer = deepFind(game, v => v && v.isWebGLRenderer === true);
      if (!scene || !renderer) return;
      const { RoomEnvironment } = await import('three/examples/environments/RoomEnvironment.js');
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      const key = new THREE.DirectionalLight(0xfff2e0, 1.2); key.position.set(-300, 400, 500);
      const rim = new THREE.DirectionalLight(0x88ccff, 0.8); rim.position.set(300, 200, -400);
      scene.add(key, rim);
      scene.traverse(o => { if (o.isAmbientLight) o.intensity = Math.min(o.intensity, 0.6); });
    } catch (err) { console.warn('Environment lighting unavailable:', err); }
  }

  let activeUpdate = null;
  let lastTime = performance.now();
  const tempVec = new THREE.Vector3();

  function tick(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    if (activeUpdate) activeUpdate(now / 1000, dt);

    labelsLayer.innerHTML = '';
    const targetRoot = getActiveTargetRoot();
    if (labelsEnabled && targetRoot) {
      const camera = getCamera();
      if (camera) {
        let count = 0;
        targetRoot.traverse(child => {
          if (child.isMesh && child.visible && child.name && !child.userData.nolabel && count < 18) {
            child.getWorldPosition(tempVec);
            tempVec.project(camera);
            if (tempVec.z < 1) {
              const x = (tempVec.x * 0.5 + 0.5) * window.innerWidth;
              const y = (-(tempVec.y * 0.5) + 0.5) * window.innerHeight;
              const tag = document.createElement('div');
              tag.textContent = child.name;
              Object.assign(tag.style, {
                position: 'absolute', left: `${x}px`, top: `${y}px`,
                transform: 'translate(-50%, -50%)', background: 'rgba(6, 18, 30, 0.85)',
                border: '1px solid #00e5ff', color: '#00e5ff', fontSize: '10px',
                padding: '2px 6px', borderRadius: '4px', whiteSpace: 'nowrap'
              });
              labelsLayer.appendChild(tag);
              count++;
            }
          }
        });
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  MODEL_CATEGORIES.forEach(cat => {
    const title = document.createElement('div');
    title.textContent = cat.toUpperCase();
    Object.assign(title.style, { fontSize: '11px', color: '#00e5ff', margin: '10px 0 6px', letterSpacing: '1px' });
    drawer.appendChild(title);

    MODEL_LIBRARY.filter(m => m.cat === cat).forEach(item => {
      const card = document.createElement('div');
      card.innerHTML = `<strong>${item.icon} ${item.name}</strong><div style="font-size:11px;color:#b0c4de;margin-top:2px;">${item.desc}</div>`;
      Object.assign(card.style, {
        padding: '8px', marginBottom: '6px', background: 'rgba(0, 229, 255, 0.08)',
        border: '1px solid rgba(0, 229, 255, 0.25)', borderRadius: '6px', cursor: 'pointer'
      });
      card.onclick = () => {
        try {
          const built = buildLibraryModel(item.id);
          if (!built || !built.group) {
            console.error('buildLibraryModel returned null for:', item.id);
            return;
          }

          const scene = getScene();
          const holder = getRobotHolder() || scene;
          if (!holder) {
            console.error('Scene/holder not ready yet');
            return;
          }

          // Hide original robot meshes once
          if (!window._robotHidden && holder !== scene) {
            holder.children.forEach(c => { c.visible = false; });
            window._robotHidden = true;
          }

          // Remove previous library model completely
          if (window._activeLibModel) {
            holder.remove(window._activeLibModel);
          }

          setHighlight(null); tip.style.display = 'none';
          explodeFactor = 0;
          explodeBtn.innerHTML = '💥 Explode: OFF';
          infoCard.style.display = 'none';

          setupRealisticLighting();
          window._activeLibModel = built.group;
          holder.add(built.group);
          activeUpdate = built.update || null;
          drawer.style.display = 'none';
        } catch (err) {
          console.error('Error loading model:', item.id, err);
        }
      };
      drawer.appendChild(card);
    });
  });

  // ==========================================================
  // 4. USER GUIDE MODAL
  // ==========================================================
  const guideOverlay = document.createElement('div');
  Object.assign(guideOverlay.style, {
    display: 'none', position: 'fixed', inset: '0', zIndex: '10000',
    background: 'rgba(2, 8, 16, 0.82)', backdropFilter: 'blur(4px)',
    alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'sans-serif'
  });

  const guideModal = document.createElement('div');
  Object.assign(guideModal.style, {
    width: '100%', maxWidth: '580px', maxHeight: '80vh', overflowY: 'auto',
    background: 'rgba(6, 18, 30, 0.97)', border: '1px solid #00e5ff',
    borderRadius: '12px', padding: '22px', color: '#e6f7ff'
  });

  guideModal.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,229,255,0.25);padding-bottom:12px;margin-bottom:16px;">
      <div>
        <div style="font-size:18px;font-weight:700;color:#00e5ff;">HOLOSENSE USER GUIDE</div>
        <div style="font-size:12px;color:#8bb8d0;">Gestures, Part Inspection & Interface Controls</div>
      </div>
      <button id="closeGuideBtn" style="background:transparent;border:1px solid #00e5ff;color:#00e5ff;border-radius:6px;padding:5px 11px;cursor:pointer;font-weight:bold;">✕</button>
    </div>
    <div style="display:grid;gap:8px;font-size:13px;">
      <div style="background:rgba(0,229,255,0.07);padding:9px 12px;border-radius:6px;border-left:3px solid #00e5ff;">
        <strong>🖐️ Open Palm + Move Hand:</strong> Rotates the 3D model smoothly in 360°.
      </div>
      <div style="background:rgba(0,229,255,0.07);padding:9px 12px;border-radius:6px;border-left:3px solid #00e5ff;">
        <strong>🤏 Pinch & Drag:</strong> Moves the model's position across the screen.
      </div>
      <div style="background:rgba(0,229,255,0.07);padding:9px 12px;border-radius:6px;border-left:3px solid #00e5ff;">
        <strong>👍 Thumbs Up / 👎 Thumbs Down:</strong> Zooms in to enlarge or zooms out to shrink the model.
      </div>
      <div style="background:rgba(0,229,255,0.07);padding:9px 12px;border-radius:6px;border-left:3px solid #00e5ff;">
        <strong>👆 Touch / Hover / Click Any Part:</strong> Highlights the exact bone, organ, or robot part and opens its study info card on the top-left.
      </div>
      <div style="background:rgba(255,255,255,0.05);padding:9px 12px;border-radius:6px;">
        <strong>💥 Explode: ON/OFF:</strong> Pulls all model parts apart outward from the center so students can inspect internal layers.
      </div>
      <div style="background:rgba(255,255,255,0.05);padding:9px 12px;border-radius:6px;">
        <strong>🏷️ LABELS ON/OFF (Top Right):</strong> Toggles floating 3D part names directly over the model.
      </div>
    </div>
  `;

  guideOverlay.appendChild(guideModal);
  document.body.appendChild(guideOverlay);

  guideBtn.onclick = () => { drawer.style.display = 'none'; guideOverlay.style.display = 'flex'; };
  guideModal.querySelector('#closeGuideBtn').onclick = () => { guideOverlay.style.display = 'none'; };
  guideOverlay.onclick = e => { if (e.target === guideOverlay) guideOverlay.style.display = 'none'; };
}