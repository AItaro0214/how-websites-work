// The 3D diorama: floor, zones (HOME / NET / DC / DOMAIN / BUILDER / DEAL), and their effects.
// Effects are driven by a declarative state per step (see steps.js), so stepping back reproduces the same picture.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as D from './canvas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CYAN = new THREE.Color('#5ff3ff'), GOLD = new THREE.Color('#ffcf7a'), RED = new THREE.Color('#ff4d5e'), GREEN = new THREE.Color('#64ffb4');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
const easeIO = (u) => (u = clamp(u), u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const approach = (cur, target, dt, speed = 3) => cur + (target - cur) * Math.min(1, dt * speed);

function canvasPlane(w, h, cw, ch, opts = {}) {
  const canvas = D.makeCanvas(cw, ch);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: !!opts.transparent, toneMapped: false, side: opts.double ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !opts.transparent});
  if (opts.tint) mat.color.setScalar(opts.tint);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return {mesh, canvas, ctx: canvas.getContext('2d'), tex};
}
function sprite(draw, size, col, extra) {
  const c = D.makeCanvas(128, 128); draw(c.getContext('2d'), 128, 128, col, extra);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
  s.scale.setScalar(size);
  return s;
}

export async function buildWorld(renderer, onProgress = () => {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#04060a');
  scene.fog = new THREE.FogExp2('#04060a', 0.0105);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  // ---------------------------------------------------------------- light
  scene.add(new THREE.HemisphereLight('#3b5578', '#030406', 0.6));
  const key = new THREE.DirectionalLight('#d6e6ff', 1.4);
  key.position.set(-22, 38, 26); key.castShadow = true;
  Object.assign(key.shadow.camera, {left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120});
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);

  // ---------------------------------------------------------------- floor + grid + dust
  const floor = new THREE.Mesh(new THREE.CircleGeometry(110, 96), new THREE.MeshStandardMaterial({color: '#06080c', roughness: 0.2, metalness: 0.8}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const gridMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {uColor: {value: CYAN.clone()}, uTime: {value: 0}, uAmp: {value: 1}},
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uColor; uniform float uTime; uniform float uAmp;
      float ln(float x, float w){ float d = abs(fract(x - 0.5) - 0.5) / fwidth(x); return 1. - min(d / w, 1.); }
      void main(){
        vec2 p = vW.xz / 2.; float fine = max(ln(p.x, 1.), ln(p.y, 1.));
        vec2 q = vW.xz / 10.; float big = max(ln(q.x, 1.3), ln(q.y, 1.3));
        float r = length(vW.xz); float fade = smoothstep(80., 8., r);
        float wave = 0.5 + 0.5 * sin(r * 0.22 - uTime * 1.1);
        vec3 c = uColor * (fine * 0.03 + big * (0.06 + 0.09 * wave)) * fade * uAmp;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), gridMat);
  grid.rotation.x = -Math.PI / 2; grid.position.y = 0.012; scene.add(grid);
  const dustGeo = new THREE.BufferGeometry(), N = 900, dp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - 0.5) * 90; dp[i * 3 + 1] = Math.random() * 22; dp[i * 3 + 2] = (Math.random() - 0.5) * 90; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({color: '#9fdfff', size: 0.06, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(dust);

  // ---------------------------------------------------------------- models
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, done, total) => onProgress(done / total);
  const loader = new GLTFLoader(manager);
  const [houseG, dcG, rackG, signG] = await Promise.all(['house', 'datacenter', 'rack', 'sign'].map((n) => loader.loadAsync(`assets/models/${n}.glb`)));
  const prep = (root) => root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const m = o.material;
    if (m.transparent) { m.depthWrite = false; m.opacity = Math.min(m.opacity, 0.1); o.castShadow = false; m.envMapIntensity = 1.2; }
    if (m.emissiveIntensity > 0 && !m.userData.tamed) { m.emissiveIntensity *= m.name === 'goldglow' ? 0.3 : 0.5; m.userData.tamed = true; }
    if (m.name === 'bezel') { m.metalness = 0.5; m.roughness = 0.45; m.color.set('#14171d'); }
  });

  const zones = {};
  const mkZone = (name, obj, pos, rotY, light) => {
    obj.position.copy(pos); obj.rotation.y = rotY; scene.add(obj);
    const pool = sprite(D.drawGlow, 1, light.color);
    pool.material.blending = THREE.AdditiveBlending; pool.material.opacity = 0;
    const poolMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: pool.material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false}));
    poolMesh.rotation.x = -Math.PI / 2; poolMesh.scale.setScalar(light.pool); poolMesh.position.set(pos.x, 0.03, pos.z); scene.add(poolMesh);
    const pl = new THREE.PointLight(light.color, 0, light.dist, 1.6);
    pl.position.copy(pos).add(light.off); scene.add(pl);
    zones[name] = {obj, pool: poolMesh, light: pl, peak: light.peak, level: 0};
  };

  // HOME
  const house = houseG.scene; prep(house);
  mkZone('HOME', house, V(-15, 0, 6), 0.35, {color: '#ffd29a', dist: 16, peak: 14, pool: 16, off: V(0.5, 4.5, 1)});
  const interior = new THREE.PointLight('#ffcf94', 1.6, 7, 1.5); interior.position.set(-0.6, 2.9, 0.2); house.add(interior);
  // DC + racks
  const dc = dcG.scene; prep(dc);
  mkZone('DC', dc, V(14, 0, -6), -0.3, {color: '#d2ecff', dist: 22, peak: 16, pool: 24, off: V(0, 7, 2)});
  const racks = [];
  const rackSrc = rackG.scene; prep(rackSrc);
  for (const [row, z] of [[0, 1.6], [1, -1.4]]) {
    for (let i = 0; i < 14; i++) {
      const r = rackSrc.clone(true);
      r.position.set(-4.55 + i * 0.7, 0.32, z); dc.add(r);
      // 'leds' mixes two materials, so the loader turns it into a group of meshes
      const leds = []; r.getObjectByName('leds').traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); leds.push(o); } });
      const blinks = [0, 1, 2].map((k) => r.getObjectByName('blink' + k));
      blinks.forEach((b) => (b.material = b.material.clone()));
      racks.push({obj: r, leds, blinks, row, i, phase: Math.random() * 10, level: 0.15});
    }
  }
  const fins = []; dc.traverse((o) => { if (o.isMesh && /^(fin|trayglow)/.test(o.name)) { o.material = o.material.clone(); fins.push(o); } });
  // DOMAIN sign (child of the DC zone, in front of its portal)
  const sign = signG.scene; prep(sign);
  sign.position.set(3.8, 0.3, 7.4); sign.rotation.y = -0.12; dc.add(sign);
  const signFace = sign.getObjectByName('sign_face'); signFace.visible = false;
  const signTex = canvasPlane(2.3, 1.2, 1380, 720);
  signTex.mesh.position.copy(signFace.position).add(V(0, 0, 0.008)); sign.add(signTex.mesh);
  const signLight = new THREE.PointLight('#ffcf7a', 0, 7, 1.6); signLight.position.set(0, 1.4, 2); sign.add(signLight);
  zones.DOMAIN = {obj: sign, pool: null, light: signLight, peak: 8, level: 0};

  // HOME details: screen, layers, back end, router, pc
  const scr = house.getObjectByName('screen'); scr.visible = false;
  const screen = canvasPlane(1.16, 0.66, 1600, 910, {tint: 0.8}); // kept under the bloom threshold, so white pages do not glare
  screen.mesh.position.copy(scr.position).add(V(0, 0, 0.007)); house.add(screen.mesh);
  const bezel = house.getObjectByName('bezel');
  bezel.material = bezel.material.clone(); bezel.material.transparent = true;
  const layers = ['html', 'css', 'js'].map((k, i) => {
    const p = canvasPlane(1.16, 0.66, 800, 455, {transparent: true, double: true});
    D.drawLayer(p.ctx, 800, 455, k); p.tex.needsUpdate = true;
    p.mesh.position.copy(screen.mesh.position); p.mesh.material.opacity = 0; house.add(p.mesh);
    return p;
  });
  const backend = canvasPlane(1.5, 0.82, 1100, 600, {transparent: true, double: true});
  backend.mesh.position.copy(scr.position).add(V(0, 0.12, -0.34)); backend.mesh.material.opacity = 0; house.add(backend.mesh);
  const router = house.getObjectByName('router'), routerLed = house.getObjectByName('router_led'), pcGlow = house.getObjectByName('pc_glow');
  routerLed.material = routerLed.material.clone(); pcGlow.material = pcGlow.material.clone();
  const locks = [];
  for (let i = 0; i < 7; i++) {
    const s = sprite(D.drawLock, 0.17, '#ffcf7a'); s.material.opacity = 0; s.material.color.setScalar(0.55);
    const a = i / 7 * Math.PI * 2;
    s.position.copy(router.position).add(V(0.9 + Math.cos(a) * 0.15, 0.2 + Math.sin(a) * 0.55, Math.cos(a) * 0.75));
    house.add(s); locks.push({s, a});
  }

  // ---------------------------------------------------------------- NET: globe and visitors
  const globe = new THREE.Group(); globe.position.set(0, 8.5, -8); scene.add(globe);
  const gp = [], GN = 1600;
  for (let i = 0; i < GN; i++) { const y = 1 - (i / (GN - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996; gp.push(Math.cos(th) * r * 3.1, y * 3.1, Math.sin(th) * r * 3.1); }
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const globePts = new THREE.Points(gGeo, new THREE.PointsMaterial({color: '#7fefff', size: 0.05, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending}));
  globe.add(globePts);
  const rings = [0, 1, 2].map((k) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(3.6 + k * 0.45, 0.012, 6, 160), new THREE.MeshBasicMaterial({color: k === 1 ? GOLD : CYAN, transparent: true, opacity: 0.5, toneMapped: false, blending: THREE.AdditiveBlending}));
    m.rotation.set(Math.PI / 2 + k * 0.5, k * 0.7, 0); globe.add(m); return m;
  });
  const core = sprite(D.drawGlow, 5, '#5ff3ff'); core.material.opacity = 0.35; globe.add(core);
  const visitors = [];
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2 + 0.07, r = 37 + (i % 3) * 2.5;
    const s = sprite(D.drawDevice, 1.1, '#9fefff', i % 2);
    s.position.set(Math.cos(a) * r, 0.9 + (i % 4) * 0.5, Math.sin(a) * r - 2); s.material.opacity = 0; scene.add(s);
    visitors.push(s);
  }

  // ---------------------------------------------------------------- routes and packets
  const W = (obj, p) => { obj.updateMatrixWorld(true); return obj.localToWorld(p.clone()); };
  scene.updateMatrixWorld(true);
  const routerW = W(house, router.position.clone().add(V(0.1, 0.1, 0)));
  const roofW = W(house, V(-2.4, 3.7, -0.2));
  const globeW = globe.position.clone();
  const dcTop = W(dc, V(0, 4.4, 1.6)), rackA = W(dc, V(0.35, 1.5, 2.15)), portalW = W(dc, V(0, 3.4, 4.8));
  const signTop = W(sign, V(0, 1.9, 0));
  const lift = (a, b, h) => { const m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + h; return m; };
  const routes = {};
  const mkRoute = (name, pts, count = 9, radius = 0.028) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, radius, 6), new THREE.MeshBasicMaterial({color: CYAN.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
    scene.add(line);
    const pk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({color: CYAN.clone().multiplyScalar(3), toneMapped: false}), count);
    pk.frustumCulled = false; scene.add(pk);
    routes[name] = {curve, line, pk, count, level: 0, target: 0, color: CYAN.clone(), dir: 1, speed: 0.22, phase: Math.random()};
  };
  mkRoute('home', [routerW, W(house, V(-2.45, 2.4, -0.2)), roofW, lift(roofW, globeW, 4), globeW], 9, 0.012);
  mkRoute('dc', [globeW, lift(globeW, dcTop, 3), dcTop, rackA]);
  mkRoute('sign', [signTop, lift(signTop, portalW, 1.2), portalW], 6, 0.022);
  mkRoute('upload', [roofW, V(-2, 14, 2), dcTop, rackA], 6);
  visitors.forEach((v, i) => { if (i % 4 === 0) mkRoute('v' + i, [v.position.clone(), lift(v.position, globeW, 3), globeW], 5, 0.016); });
  const visitorRoutes = Object.keys(routes).filter((k) => k[0] === 'v');

  // ---------------------------------------------------------------- uploaded files
  const files = [['index.html', '#5ff3ff'], ['style.css', '#ffcf7a'], ['script.js', '#64ffb4']].map(([n, c], i) => {
    const p = canvasPlane(0.62, 0.2, 620, 200, {transparent: true, double: true});
    D.drawFile(p.ctx, 620, 200, n, c); p.tex.needsUpdate = true;
    p.mesh.visible = false; scene.add(p.mesh);
    return {...p, i};
  });
  const fileSlot = (i) => W(dc, V(0.35, 1.25 + i * 0.26, 2.32));

  // ---------------------------------------------------------------- BUILDER (two plinths with floating panels)
  const builder = new THREE.Group(); builder.position.set(-12, 0, -18); builder.rotation.y = 0.25; scene.add(builder);
  const stone = new THREE.MeshStandardMaterial({color: '#15171c', roughness: 0.5, metalness: 0.3});
  const ringMat = () => new THREE.MeshBasicMaterial({color: GOLD.clone().multiplyScalar(2), toneMapped: false});
  const mkPlinth = (x) => {
    const g = new THREE.Group(); g.position.x = x; builder.add(g);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.4, 64), stone); p.position.y = 0.2; p.castShadow = p.receiveShadow = true; g.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.02, 6, 128), ringMat()); ring.rotation.x = Math.PI / 2; ring.position.y = 0.41; g.add(ring);
    return {g, ring};
  };
  const wpP = mkPlinth(-2.6), wxP = mkPlinth(2.6);
  const wpPanel = canvasPlane(2.6, 1.6, 1200, 740); wpPanel.mesh.position.set(0, 2.2, 0); wpP.g.add(wpPanel.mesh);
  const wxPanel = canvasPlane(2.6, 1.6, 1200, 740); wxPanel.mesh.position.set(0, 2.2, 0); wxP.g.add(wxPanel.mesh);
  // WP side: a small rented server and a small sign beside the panel (it needs both)
  // floating to the upper left of the panel, where the text panel and the side notes do not cover them
  const miniRack = rackSrc.clone(true); miniRack.scale.setScalar(0.42); miniRack.position.set(-2.05, 1.75, 0.2); wpP.g.add(miniRack);
  const miniSign = sign.clone(true); miniSign.scale.setScalar(0.28); miniSign.position.set(-2.0, 3.05, 0.2); wpP.g.add(miniSign);
  // Wix side: a glassy cloud the panel sits on (server included)
  const cloudMat = new THREE.MeshPhysicalMaterial({color: '#9fdfff', roughness: 0.1, transmission: 0.6, thickness: 0.5, transparent: true, opacity: 0.5, envMapIntensity: 1.5});
  const cloud = new THREE.Group(); cloud.position.set(0, 0.95, -0.2); cloud.scale.setScalar(0.62); wxP.g.add(cloud);
  [[0, 0, 0, 0.55], [0.6, 0.05, 0, 0.42], [-0.6, 0.02, 0.05, 0.45], [0.25, 0.3, -0.1, 0.38], [-0.3, 0.28, 0.05, 0.36]].forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), cloudMat); s.position.set(x, y, z); cloud.add(s);
  });
  zones.BUILDER = {obj: builder, pool: null, light: new THREE.PointLight('#bfe8ff', 0, 14, 1.6), peak: 20, level: 0};
  zones.BUILDER.light.position.set(0, 4, 3); builder.add(zones.BUILDER.light);

  // ---------------------------------------------------------------- DEAL (three tall cards rising from the floor)
  const deal = new THREE.Group(); deal.position.set(3, 0, 15); deal.rotation.y = -0.08; scene.add(deal);
  const cards = [0, 1, 2].map((n) => {
    const p = canvasPlane(1.9, 2.9, 760, 1160);
    D.drawDeal(p.ctx, 760, 1160, n); p.tex.needsUpdate = true;
    const g = new THREE.Group(); g.position.set((n - 1) * 2.3, -3.2, 0); g.add(p.mesh); p.mesh.position.y = 1.75;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.3), ringMat()); base.position.y = 0.25; g.add(base);
    deal.add(g);
    return {g, p, n};
  });
  zones.DEAL = {obj: deal, pool: null, light: new THREE.PointLight('#ffd9a0', 0, 12, 1.6), peak: 14, level: 0};
  zones.DEAL.light.position.set(0, 4, 4); deal.add(zones.DEAL.light);

  // ---------------------------------------------------------------- anchors (for camera specs and labels)
  const frames = {house, dc, sign, builder, deal, globe, wp: wpP.g, wix: wxP.g};
  const anchors = {
    screen: () => W(house, screen.mesh.position), router: () => W(house, router.position.clone().add(V(0, 0.15, 0))), pc: () => W(house, V(1.2, 0.95, -1.7)),
    backend: () => W(house, backend.mesh.position.clone().add(V(0, 0.5, 0))), house: () => W(house, V(0, 4.2, 0)),
    dc: () => W(dc, V(0, 4.6, 0)), rackA: () => W(dc, V(-3, 2.7, 1.6)), rackB: () => W(dc, V(3, 2.7, -1.4)), rackFocus: () => W(dc, V(0.35, 2.45, 2.1)),
    sign: () => W(sign, V(0, 1.95, 0)), globe: () => globeW.clone().add(V(0, 3.8, 0)), visitors: () => visitors[30].position.clone().add(V(0, 1.2, 0)),
    wp: () => W(wpP.g, V(0, 3.25, 0)), wix: () => W(wxP.g, V(0, 3.25, 0)), wpServer: () => W(wpP.g, V(-2.05, 2.55, 0.2)), wpSign: () => W(wpP.g, V(-2.0, 3.55, 0.2)),
    wixCloud: () => W(wxP.g, V(0.55, 1.15, 0)),
  };

  // ---------------------------------------------------------------- state
  const S = {
    screen: 'off', layers: 0, backend: 0, exec: 0, routes: {}, attack: 0, visitors: 0, net: 0.35, racks: 'dim', files: 'off', sign: 'off', wp: 0, wix: 0, deal: 0, focus: [],
    lv: {layers: 0, backend: 0, attack: 0, visitors: 0, net: 0.35, wp: 0, wix: 0, deal: 0, bezel: 1},
  };
  let stepT = 0, clock = 0;

  function setState(st) {
    Object.assign(S, {screen: 'off', layers: 0, backend: 0, exec: 0, routes: {}, attack: 0, visitors: 0, net: 0.35, racks: 'dim', files: 'off', sign: 'off', wp: 0, wix: 0, deal: 0, focus: []}, st);
    stepT = 0;
    for (const k in routes) routes[k].target = S.routes[k] ?? 0;
    for (const [k, v] of Object.entries(S.routes)) if (k === 'visitors') visitorRoutes.forEach((r) => (routes[r].target = v));
    const mode = S.routeMode || 'normal';
    for (const k in routes) {
      const r = routes[k];
      r.dir = 1; r.color.copy(CYAN); r.speed = 0.22;
      if (mode === 'attack' && (k === 'home' || k[0] === 'v')) { r.color.copy(RED); r.speed = 0.55; r.dir = k === 'home' ? -1 : 1; }
      if (mode === 'serve' && k === 'dc') r.color.copy(GOLD);
      if (k === 'upload') r.color.copy(GOLD);
      if (k === 'sign') r.color.copy(GOLD);
    }
  }

  const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  function drawScreen() {
    const {ctx, canvas} = screen;
    if (S.screen === 'code') D.drawEditorPreview(ctx, canvas.width, canvas.height, stepT);
    else if (S.screen === 'exec') D.drawExec(ctx, canvas.width, canvas.height, stepT);
    else if (S.screen === 'public') D.drawPublic(ctx, canvas.width, canvas.height, clock, false);
    else if (S.screen === 'attack') D.drawPublic(ctx, canvas.width, canvas.height, clock, true);
    else if (S.screen === 'site') D.drawEditorPreview(ctx, canvas.width, canvas.height, 30 + clock);
    else { ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = 'rgba(95,243,255,0.25)'; ctx.font = `600 60px ${D.FONT.mono}`; ctx.fillText('_', 80, 140); }
    screen.tex.needsUpdate = true;
  }

  function update(dt) {
    clock += dt; stepT += dt;
    const L = S.lv;
    for (const k of ['layers', 'backend', 'attack', 'visitors', 'net', 'wp', 'wix', 'deal']) {
      const target = k === 'layers' && stepT < (S.layersAt ?? 0) ? 0 : S[k];
      L[k] = approach(L[k], target, dt, k === 'layers' ? 1.6 : 2.6);
    }
    gridMat.uniforms.uTime.value = clock;
    dust.rotation.y = clock * 0.004; dust.position.y = Math.sin(clock * 0.1) * 0.3;

    // zones: focus lighting
    for (const [name, z] of Object.entries(zones)) {
      const on = S.focus.includes(name) ? 1 : S.focus.length === 0 ? 0.45 : 0.08;
      z.level = approach(z.level, on, dt, 2.2);
      z.light.intensity = z.peak * z.level;
      if (z.pool) z.pool.material.opacity = 0.32 * z.level;
    }
    gridMat.uniforms.uAmp.value = 0.7 + 0.3 * (S.focus.length === 0 ? 1 : 0.6);

    // screen and layers
    drawScreen();
    const lay = ease(L.layers);
    layers.forEach((p, i) => {
      p.mesh.position.copy(screen.mesh.position).add(V(-0.2 * i * lay, 0.13 * i * lay, 0.08 + (0.3 + i * 0.3) * lay));
      p.mesh.material.opacity = clamp(L.layers * 1.6 - i * 0.25) * 0.85;
      p.mesh.visible = p.mesh.material.opacity > 0.01;
    });
    backend.mesh.visible = L.backend > 0.01; backend.mesh.material.opacity = L.backend;
    if (backend.mesh.visible) { D.drawBackend(backend.ctx, 1100, 600, clock); backend.tex.needsUpdate = true; }
    L.bezel = approach(L.bezel, S.backend ? 0.18 : 1, dt, 3);
    bezel.material.opacity = L.bezel; screen.mesh.material.opacity = 0.35 + 0.65 * L.bezel; screen.mesh.material.transparent = L.bezel < 0.99;
    // pc glow pulses while executing
    pcGlow.material.emissiveIntensity = 2.5 + (S.exec ? 8 * (0.5 + 0.5 * Math.sin(clock * 9)) : 0);

    // router + locks
    const warn = L.attack;
    routerLed.material.emissive.copy(CYAN).lerp(RED, warn);
    routerLed.material.emissiveIntensity = 2.5 + warn * 7 * (0.5 + 0.5 * Math.sin(clock * 12));
    locks.forEach((k, i) => { k.s.material.opacity = warn * (0.55 + 0.45 * Math.sin(clock * 3 + i * 1.7)); k.s.position.y = router.position.y + 0.2 + Math.sin(k.a + clock * 0.6) * 0.55; });

    // globe + visitors
    globe.rotation.y = clock * 0.06;
    rings.forEach((r, k) => (r.rotation.z = clock * (0.1 + k * 0.05)));
    globePts.material.opacity = 0.2 + 0.5 * L.net; core.material.opacity = 0.12 + 0.35 * L.net;
    visitors.forEach((v, i) => (v.material.opacity = L.visitors * (0.6 + 0.4 * Math.sin(clock * 2 + i)) * (warn > 0.2 ? 1 : 0.85)));
    visitors.forEach((v) => v.material.color.copy(CYAN).lerp(RED, warn * 0.8));

    // routes
    for (const r of Object.values(routes)) {
      r.level = approach(r.level, r.target, dt, 2.4);
      r.line.material.opacity = 0.35 * r.level; r.line.material.color.copy(r.color);
      r.line.visible = r.level > 0.01; r.pk.visible = r.line.visible;
      if (!r.pk.visible) continue;
      r.pk.material.color.copy(r.color).multiplyScalar(3);
      for (let i = 0; i < r.count; i++) {
        let u = (r.phase + i / r.count + clock * r.speed) % 1; if (r.dir < 0) u = 1 - u;
        r.curve.getPointAt(u, tmpV);
        tmpS.setScalar(r.level * (0.7 + 0.3 * Math.sin(clock * 6 + i)));
        tmpM.compose(tmpV, tmpQ, tmpS); r.pk.setMatrixAt(i, tmpM);
      }
      r.pk.instanceMatrix.needsUpdate = true;
    }

    // racks
    racks.forEach((rk, n) => {
      let target = 0.15;
      if (S.racks === 'boot') target = stepT > 0.4 + (rk.i * 0.08 + rk.row * 0.5) ? 1 : 0.1;
      else if (S.racks === 'on') target = 1;
      rk.level = approach(rk.level, target, dt, 6);
      rk.leds.forEach((m) => (m.material.emissiveIntensity = 2.6 * rk.level * (0.8 + 0.2 * Math.sin(clock * 3 + rk.phase))));
      rk.blinks.forEach((b, k) => (b.material.emissiveIntensity = rk.level * (Math.sin(clock * (7 + k * 3) + rk.phase * k) > 0.2 ? 5 : 0.3)));
    });
    const finLevel = S.racks === 'dim' ? 0.25 : 1;
    fins.forEach((f, i) => (f.material.emissiveIntensity = approach(f.material.emissiveIntensity, (S.racks === 'boot' ? (stepT > 0.3 + i * 0.05 ? 1.4 : 0.2) : 1.4 * finLevel), dt, 5)));

    // files
    files.forEach((f) => {
      const m = f.mesh;
      if (S.files === 'off') { m.visible = false; return; }
      m.visible = true;
      const slot = fileSlot(f.i);
      if (S.files === 'placed') { m.position.copy(slot); m.scale.setScalar(0.55); }
      else {
        const p = easeIO((stepT - 0.6 - f.i * 0.35) / 3.2);
        if (p <= 0) { m.visible = false; return; }
        if (p < 0.82) routes.upload.curve.getPointAt(p / 0.82 * 0.97, m.position); else m.position.copy(routes.upload.curve.getPointAt(0.97)).lerp(slot, (p - 0.82) / 0.18);
        m.position.y += f.i * 0.28 * (1 - p);
        m.scale.setScalar(1 - 0.45 * p);
      }
      m.lookAt(m.position.clone().add(V(0.2, 0, 1)));
    });

    // sign
    const sm = S.sign;
    D.drawSign(signTex.ctx, 1380, 720, sm === 'off' ? 0 : sm === 'lit' ? 99 : stepT, 'example.com', sm === 'plate' ? 'plate' : sm === 'off' ? 'off' : 'type');
    signTex.tex.needsUpdate = true;

    // builder panels
    wpP.ring.material.color.copy(GOLD).multiplyScalar(0.4 + 2.6 * L.wp);
    wxP.ring.material.color.copy(GOLD).multiplyScalar(0.4 + 2.6 * L.wix);
    wpPanel.mesh.position.y = 2.2 + Math.sin(clock * 0.8) * 0.05; wxPanel.mesh.position.y = 2.2 + Math.sin(clock * 0.8 + 1) * 0.05;
    D.drawWP(wpPanel.ctx, 1200, 740, clock); wpPanel.tex.needsUpdate = true;
    D.drawWix(wxPanel.ctx, 1200, 740, clock); wxPanel.tex.needsUpdate = true;
    wpPanel.mesh.material.color.setScalar(0.35 + 0.65 * Math.max(L.wp, S.focus.length ? 0 : 0.6));
    wxPanel.mesh.material.color.setScalar(0.35 + 0.65 * Math.max(L.wix, S.focus.length ? 0 : 0.6));
    cloud.rotation.y = clock * 0.15;

    // deal cards
    cards.forEach((c) => {
      const u = easeIO(clamp(L.deal * 1.8 - c.n * 0.35));
      c.g.position.y = -3.2 + 3.2 * u + Math.sin(clock * 0.7 + c.n) * 0.04 * u;
      c.g.visible = u > 0.001;
    });
  }

  return {
    scene, update, setState, anchors, frames,
    at: (frame, p) => W(frames[frame], V(...p)),
    get stepTime() { return stepT; },
  };
}
