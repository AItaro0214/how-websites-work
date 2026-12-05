// The 3D night city: roads, blocks, street lamps, trees, cars, surrounding buildings, and the explainer zones
// (HOME / NET / DC / DOMAIN / BUILDER / DEAL) with their effects.
// Effects are driven by a declarative state per step (see steps.js), so stepping back reproduces the same picture.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as D from './canvas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CYAN = new THREE.Color('#5ff3ff'), GOLD = new THREE.Color('#ffcf7a'), RED = new THREE.Color('#ff4d5e');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
const easeIO = (u) => (u = clamp(u), u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const approach = (cur, target, dt, speed = 3) => cur + (target - cur) * Math.min(1, dt * speed);
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- city plan (world metres, Y up)
const ROADS_X = [-34, 0, 34], ROADS_Z = [-30, 0, 30], ROAD_W = 8, EXTENT = 92, CURB = 0.15;
const XS = [[-86, -38], [-30, -4], [4, 30], [38, 86]], ZS = [[-86, -34], [-26, -4], [4, 26], [34, 86]];
export const ZONE = {HOME: V(-17, CURB, 15), DC: V(17, CURB, -15), BUILDER: V(-17, CURB, -15), DEAL: V(17, CURB, 15), GLOBE: V(0, 14, 0)};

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
function glowTexture(col) {
  const c = D.makeCanvas(128, 128); D.drawGlow(c.getContext('2d'), 128, 128, col);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a flat XZ rectangle whose UVs follow world metres (so textures tile at a fixed real size)
function rectXZ(x0, x1, z0, z1, y, tile) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
  return g;
}
// instanced copies of every mesh in a glTF scene (geometry baked to the scene root)
function instanced(root, mats, opts = {}) {
  root.updateMatrixWorld(true);
  const g = new THREE.Group();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const im = new THREE.InstancedMesh(geo, o.material, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = !!opts.shadow && o.castShadow; im.receiveShadow = true; im.name = o.name; im.userData = {...o.userData};
    g.add(im);
  });
  return g;
}
// merge the static meshes under root into one mesh per material: the same picture with far fewer draw calls.
// Meshes inside an object for which keep(obj) is true (moved, recoloured or hidden by the code) and transparent ones stay as they are.
function bakeStatic(root, keep = () => false) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.isBufferGeometry || o.material.transparent || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (!p.visible || keep(p)) return;
    const g = o.geometry;
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, !!g.index, Object.keys(g.attributes).sort().join()].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geo = mergeGeometries(list.map((o) => o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))));
    if (!geo) continue;
    const m = new THREE.Mesh(geo, list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    root.add(m);
    list.forEach((o) => o.removeFromParent());
  }
}
// a standard material whose emissive brightness comes from a per-instance `glow` attribute (one draw call for every rack's LEDs)
function glowMaterial(src) {
  const m = src.clone(); m.emissiveIntensity = 1;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGlow = glow;');
    sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vGlow;');
  };
  m.customProgramCacheKey = () => 'glow';
  return m;
}
const mat4 = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));

export async function buildWorld(renderer, onProgress = () => {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060a12');
  scene.fog = new THREE.FogExp2('#070b14', 0.0068);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  // ---------------------------------------------------------------- sky and moonlight
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y, -0.1, 1.);
      vec3 top = vec3(0.012,0.02,0.045), hor = vec3(0.075,0.085,0.13), glow = vec3(0.16,0.11,0.12);
      vec3 c = mix(hor, top, smoothstep(0.0, 0.45, h)); c += glow * exp(-abs(h) * 14.) * 0.6;
      gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(sky);
  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 900; i++) { const a = rnd() * Math.PI * 2, e = 0.12 + rnd() * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({color: '#cfe0ff', size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false, depthWrite: false})));
  scene.add(new THREE.HemisphereLight('#3a4a6e', '#0b0d12', 0.75));
  const moon = new THREE.DirectionalLight('#a9c0ff', 0.75);
  moon.position.set(-40, 60, 30); moon.castShadow = true;
  Object.assign(moon.shadow.camera, {left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200});
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
  scene.add(moon);

  // ---------------------------------------------------------------- textures
  const tl = new THREE.TextureLoader();
  const pbr = (name, color = '#ffffff', rough = 1) => {
    const ld = (f, srgb) => { const t = tl.load(`assets/tex/${name}/${f}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    return new THREE.MeshStandardMaterial({map: ld('diff', true), normalMap: ld('nor'), roughnessMap: ld('rough'), roughness: rough, color: new THREE.Color(color)});
  };
  const asphalt = pbr('asphalt_02', '#8a8f99'), paving = pbr('rectangular_paving', '#9a958c'), grass = pbr('leafy_grass', '#6f8a66'), concrete = pbr('brushed_concrete', '#8c8c8c');

  // ---------------------------------------------------------------- ground: lawn base, roads, blocks with sidewalks
  const ground = new THREE.Mesh(rectXZ(-200, 200, -200, 200, -0.02, 5), grass); ground.receiveShadow = true; scene.add(ground);
  const roadGeos = [];
  ROADS_X.forEach((x) => roadGeos.push(rectXZ(x - ROAD_W / 2, x + ROAD_W / 2, -EXTENT, EXTENT, 0.005, 6)));
  ROADS_Z.forEach((z) => roadGeos.push(rectXZ(-EXTENT, EXTENT, z - ROAD_W / 2, z + ROAD_W / 2, 0.006, 6)));
  const roads = new THREE.Mesh(mergeGeometries(roadGeos), asphalt); roads.receiveShadow = true; scene.add(roads);
  // lane markings: centre dashes, skipped inside intersections; zebra crossings around the core
  const paint = new THREE.MeshStandardMaterial({color: '#d9d9d2', roughness: 0.7});
  const marks = [];
  const inX = (x) => ROADS_X.some((c) => Math.abs(x - c) < ROAD_W / 2 + 0.5), inZ = (z) => ROADS_Z.some((c) => Math.abs(z - c) < ROAD_W / 2 + 0.5);
  for (const z of ROADS_Z) for (let x = -EXTENT; x < EXTENT; x += 4) if (!inX(x) && !inX(x + 2.2)) marks.push(rectXZ(x, x + 2.2, z - 0.08, z + 0.08, 0.012, 1));
  for (const x of ROADS_X) for (let z = -EXTENT; z < EXTENT; z += 4) if (!inZ(z) && !inZ(z + 2.2)) marks.push(rectXZ(x - 0.08, x + 0.08, z, z + 2.2, 0.012, 1));
  for (const xc of ROADS_X) for (const zc of ROADS_Z) {
    if (Math.abs(xc) > 1 && Math.abs(zc) > 1) continue;
    for (let k = -3; k <= 3; k++) {
      marks.push(rectXZ(xc - ROAD_W / 2 - 3.2, xc - ROAD_W / 2 - 0.6, zc + k - 0.25, zc + k + 0.25, 0.013, 1));
      marks.push(rectXZ(xc + ROAD_W / 2 + 0.6, xc + ROAD_W / 2 + 3.2, zc + k - 0.25, zc + k + 0.25, 0.013, 1));
      marks.push(rectXZ(xc + k - 0.25, xc + k + 0.25, zc - ROAD_W / 2 - 3.2, zc - ROAD_W / 2 - 0.6, 0.013, 1));
      marks.push(rectXZ(xc + k - 0.25, xc + k + 0.25, zc + ROAD_W / 2 + 0.6, zc + ROAD_W / 2 + 3.2, 0.013, 1));
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(marks), paint));
  // blocks: a curb box with a paved top; inner lots get lawn or plaza
  const blockTops = [], blockSides = [], lawns = [], plazas = [];
  const SIDE = 2.4;
  for (const [x0, x1] of XS) for (const [z0, z1] of ZS) {
    blockTops.push(rectXZ(x0, x1, z0, z1, CURB, 2.4));
    const b = new THREE.BoxGeometry(x1 - x0, CURB, z1 - z0); b.translate((x0 + x1) / 2, CURB / 2, (z0 + z1) / 2); blockSides.push(b);
    const core = Math.abs(x0) < 32 && Math.abs(z0) < 28;
    const lot = rectXZ(x0 + SIDE, x1 - SIDE, z0 + SIDE, z1 - SIDE, CURB + 0.004, core ? 3 : 5);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (core && !(cx < 0 && cz > 0)) plazas.push(lot); else lawns.push(lot);
  }
  const addMesh = (geo, mat, shadow = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = shadow; scene.add(m); return m; };
  addMesh(mergeGeometries(blockSides), concrete);
  addMesh(mergeGeometries(blockTops), paving);
  addMesh(mergeGeometries(lawns), grass);
  const plazaMat = paving.clone(); plazaMat.color.set('#7f7a72');
  addMesh(mergeGeometries(plazas), plazaMat);

  // ---------------------------------------------------------------- models
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, done, total) => onProgress(done / total);
  const loader = new GLTFLoader(manager);
  const names = ['house', 'datacenter', 'rack', 'sign', 'lamp', 'car', 'tree_round', 'tree_tall'];
  const G = Object.fromEntries((await Promise.all(names.map((n) => loader.loadAsync(`assets/models/${n}.glb`)))).map((g, i) => [names[i], g.scene]));
  const prep = (root) => root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const m = o.material;
    if (m.transparent) { m.depthWrite = false; m.opacity = Math.min(m.opacity, m.name === 'carglass' ? 0.8 : 0.12); o.castShadow = false; m.envMapIntensity = 1.2; }
    if (m.emissiveIntensity > 0 && !m.userData.tamed) { m.emissiveIntensity *= m.name === 'goldglow' ? 0.3 : 0.5; m.userData.tamed = true; }
    if (m.name === 'bezel') { m.metalness = 0.5; m.roughness = 0.45; m.color.set('#14171d'); }
    if (m.name === 'facade') m.color.set('#77746f');
    if (m.name === 'winlight' || m.name === 'winwarm') { m.color.set('#1c2431'); m.emissiveIntensity = 0.55; }
    if (m.name === 'hall_light') m.emissiveIntensity = 0.9;
    if (m.name === 'warm') { m.color.set('#5a4532'); m.emissiveIntensity = 0.5; }
    if (m.name === 'brass') { m.roughness = 0.55; m.color.set('#8a6f45'); }
  });
  Object.values(G).forEach(prep);

  // ---------------------------------------------------------------- street lamps (+ light pools), trees, hedges
  const lampMats = [], poolMats = [], treeA = [], treeB = [];
  const along = (x0, x1, z0, z1, fn) => {
    // walk the four curb edges of a block; fn(x, z, angle that turns the lamp arm toward the road)
    for (let x = x0 + 5; x < x1 - 3; x += 11) { fn(x, z0 + 0.7, Math.PI); fn(x, z1 - 0.7, 0); }
    for (let z = z0 + 5; z < z1 - 3; z += 11) { fn(x0 + 0.7, z, -Math.PI / 2); fn(x1 - 0.7, z, Math.PI / 2); }
  };
  for (const [x0, x1] of XS) for (const [z0, z1] of ZS) {
    if (Math.max(Math.abs(x0), Math.abs(x1)) > 70 && Math.max(Math.abs(z0), Math.abs(z1)) > 70) continue;
    let k = 0;
    along(x0, x1, z0, z1, (x, z, a) => {
      if (k++ % 2 === 0) {
        lampMats.push(mat4(x, CURB, z, a));
        const dir = V(Math.sin(a), 0, Math.cos(a));
        poolMats.push(new THREE.Matrix4().compose(V(x + dir.x * 1.6, 0.03, z + dir.z * 1.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V(9, 9, 1)));
      } else if (!(x > 6 && x < 30 && z > -6 && z < 6)) { // keep the view of the data center entrance clear
        (rnd() < 0.6 ? treeA : treeB).push(mat4(x, CURB, z, rnd() * 6.28, 0.8 + rnd() * 0.35));
      }
    });
  }
  scene.add(instanced(G.lamp, lampMats, {shadow: false}));
  const poolMat = new THREE.MeshBasicMaterial({map: glowTexture('#ffc27a'), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), poolMat, poolMats.length);
  poolMats.forEach((m, i) => pools.setMatrixAt(i, m)); scene.add(pools);
  const lotTrees = [[-27, 7.5], [-27, 22], [-8, 22], [-25, 10], [8, 22], [26, 22], [-27, -7], [-27, -23], [-7, -23], [-7, -7], [27, -23], [7, -23]];
  lotTrees.forEach(([x, z]) => (rnd() < 0.5 ? treeA : treeB).push(mat4(x, CURB, z, rnd() * 6.28, 0.9 + rnd() * 0.4)));
  scene.add(instanced(G.tree_round, treeA, {shadow: true}));
  scene.add(instanced(G.tree_tall, treeB, {shadow: true}));
  // garden for the house: hedges around the lot and a path to the front door
  const hedgeMat = new THREE.MeshStandardMaterial({color: '#213a24', roughness: 0.9});
  const hedges = [[-27.6, -19.2, 6.2, 6.9], [-15.4, -6.4, 6.2, 6.9], [-27.6, -6.4, 23.1, 23.8], [-27.9, -27.2, 6.4, 23.6], [-6.8, -6.1, 6.4, 23.6]].map(([x0, x1, z0, z1]) => {
    const b = new THREE.BoxGeometry(x1 - x0, 0.9, z1 - z0); b.translate((x0 + x1) / 2, CURB + 0.45, (z0 + z1) / 2); return b;
  });
  addMesh(mergeGeometries(hedges), hedgeMat, true);
  addMesh(rectXZ(-18.0, -15.4, 6.4, 11.8, CURB + 0.01, 2), plazaMat);

  // ---------------------------------------------------------------- surrounding buildings (lit windows) = the rest of the world
  const facC = D.makeCanvas(1024, 1024), facL = D.makeCanvas(1024, 1024);
  D.drawFacadeTiles(facC.getContext('2d'), 1024, 1024, false); D.drawFacadeTiles(facL.getContext('2d'), 1024, 1024, true);
  const facMap = new THREE.CanvasTexture(facC), facEm = new THREE.CanvasTexture(facL);
  [facMap, facEm].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; });
  const facMat = new THREE.MeshStandardMaterial({map: facMap, emissiveMap: facEm, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.1, roughness: 0.6, metalness: 0.2});
  const fillers = [], roofTops = [];
  for (const [x0, x1] of XS) for (const [z0, z1] of ZS) {
    if (Math.abs(x0) < 32 && Math.abs(z0) < 28) continue; // the four core blocks hold the zones
    const cw = (x1 - x0 - 2 * SIDE) / 2, cd = (z1 - z0 - 2 * SIDE) / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      if (rnd() < 0.15) continue;
      const w = cw * (0.55 + rnd() * 0.35), d = cd * (0.55 + rnd() * 0.35);
      const cx = x0 + SIDE + cw * (i + 0.5), cz = z0 + SIDE + cd * (j + 0.5);
      // the cameras look from the south-west: keep that side low, put the skyline to the north and east
      const h = cz > 30 ? 3 + rnd() * 5 : cx < -36 ? 4 + rnd() * 8 : cz < -32 ? 10 + rnd() * (cz < -60 ? 26 : 18) : 8 + rnd() * 16;
      const b = new THREE.BoxGeometry(w, h, d); b.translate(cx, CURB + h / 2, cz);
      const p = b.attributes.position, n = b.attributes.normal, uv = b.attributes.uv;
      for (let k = 0; k < p.count; k++) {
        if (Math.abs(n.getY(k)) > 0.5) { uv.setXY(k, 0.003, 0.003); continue; }
        const a = Math.abs(n.getX(k)) > 0.5 ? p.getZ(k) : p.getX(k);
        uv.setXY(k, (a + 500) / 1.6 / 16, (p.getY(k) - CURB) / 3 / 16 + ((cx * 0.37) % 1));
      }
      fillers.push(b);
      roofTops.push(V(cx, CURB + h, cz));
    }
  }
  const fillerMesh = addMesh(mergeGeometries(fillers), facMat, true);
  const beacon = new THREE.MeshBasicMaterial({color: new THREE.Color(3, 0.3, 0.4), toneMapped: false});
  const tall = roofTops.filter((p) => p.y > 20);
  const beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 6), beacon, Math.max(1, tall.length));
  tall.forEach((p, i) => beacons.setMatrixAt(i, mat4(p.x, p.y + 0.4, p.z))); scene.add(beacons);

  // ---------------------------------------------------------------- cars (moving, keep left)
  const paints = ['#8a1f2a', '#1f2f4a', '#d8d8d8', '#1a1a1a', '#5a6470', '#2f4a3a', '#b8b2a6'];
  const cars = [], lanes = [];
  ROADS_Z.forEach((z) => { lanes.push({axis: 'x', c: z - 2, dir: 1}); lanes.push({axis: 'x', c: z + 2, dir: -1}); });
  ROADS_X.forEach((x) => { lanes.push({axis: 'z', c: x - 2, dir: -1}); lanes.push({axis: 'z', c: x + 2, dir: 1}); });
  lanes.forEach((ln, li) => {
    for (let k = 0; k < 2; k++) cars.push({ln, off: rnd() * 180, speed: 7 + rnd() * 4, paint: new THREE.Color(paints[(li * 2 + k) % paints.length])});
  });
  // every car is one instance: one draw call per car material for the whole traffic, paint colour per instance
  bakeStatic(G.car);
  const carFleet = instanced(G.car, cars.map(() => new THREE.Matrix4()), {shadow: true});
  carFleet.children.forEach((im) => {
    im.frustumCulled = false;
    if (im.material.name === 'carpaint') { im.material = im.material.clone(); im.material.color.set('#ffffff'); cars.forEach((c, i) => im.setColorAt(i, c.paint)); }
  });
  scene.add(carFleet);

  // ---------------------------------------------------------------- zones
  const zones = {};
  const mkZone = (name, obj, pos, rotY, light) => {
    obj.position.copy(pos); obj.rotation.y = rotY; scene.add(obj);
    const pl = new THREE.PointLight(light.color, 0, light.dist, 1.6);
    pl.position.copy(pos).add(light.off); scene.add(pl);
    zones[name] = {obj, light: pl, peak: light.peak, level: 0};
  };
  // HOME
  const house = G.house;
  mkZone('HOME', house, ZONE.HOME, Math.PI, {color: '#ffd29a', dist: 16, peak: 12, off: V(-3.5, 4.5, -0.5)});
  const interior = new THREE.PointLight('#ffcf94', 2.2, 7, 1.5); interior.position.set(-0.4, 2.7, 0.2); house.add(interior);
  const pendant = house.getObjectByName('pendant'); if (pendant) pendant.position.y += 0.5; // keep it above the close-up shots
  // DC building + interior lights + racks
  const dc = G.datacenter;
  mkZone('DC', dc, ZONE.DC, 0, {color: '#ffe6c4', dist: 26, peak: 9, off: V(0, 5, 12)});
  [[0, 4.2, 4.4, '#ffe2b8', 3], [0, 5.6, -1.0, '#dff1ff', 3.5], [0, 5.6, -4.6, '#dff1ff', 3]].forEach(([x, y, z, c, I]) => { const l = new THREE.PointLight(c, I, 12, 1.5); l.position.set(x, y, z); dc.add(l); });
  scene.updateMatrixWorld(true);
  const hallFloor = dc.getObjectByName('hall_floor');
  if (hallFloor) {
    hallFloor.visible = false;
    const fc = D.makeCanvas(256, 256); D.drawFloorTiles(fc.getContext('2d'), 256, 256);
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
    const bb = new THREE.Box3().setFromObject(hallFloor);
    addMesh(rectXZ(bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.max.y + 0.002, 0.6), new THREE.MeshStandardMaterial({map: ft, roughness: 0.55, metalness: 0.2}));
  }
  // dark linings on the inner faces of the server hall walls
  const lining = new THREE.MeshStandardMaterial({color: '#23262c', roughness: 0.8, metalness: 0.1});
  [[[0, 3.45, -6.13], [17.2, 6.3], 0], [[-8.63, 3.45, -1.8], [8.6, 6.3], Math.PI / 2], [[8.63, 3.45, -1.8], [8.6, 6.3], -Math.PI / 2]].forEach(([p, [w, h], ry]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lining); m.position.set(...p); m.rotation.y = ry; m.receiveShadow = true; dc.add(m);
  });
  const doorL = dc.getObjectByName('door_l'), doorR = dc.getObjectByName('door_r');
  const doorL0 = doorL.position.x, doorR0 = doorR.position.x;
  const dcBeacon = dc.getObjectByName('beacon');
  if (dcBeacon) dcBeacon.material = dcBeacon.material.clone();
  const racks = [], rackMats = [];
  const rackSrc = G.rack;
  for (const [x, ry] of [[-4.6, -Math.PI / 2], [-1.15, Math.PI / 2], [1.15, -Math.PI / 2], [4.6, Math.PI / 2]]) {
    for (let i = 0; i < 11; i++) {
      rackMats.push(mat4(x, 0.32, 1.3 - i * 0.62, ry));
      racks.push({i, row: x, phase: rnd() * 10, level: 0.15});
    }
  }
  // all 44 racks are instances of one template; each LED part reads its brightness per rack from a `glow` attribute
  rackSrc.getObjectByName('leds').traverse((o) => { if (o.isMesh) o.userData.glow = -1; });
  [0, 1, 2].forEach((k) => (rackSrc.getObjectByName('blink' + k).userData.glow = k));
  const rackFleet = instanced(rackSrc, rackMats, {shadow: true}); dc.add(rackFleet);
  const rackGlows = rackFleet.children.filter((im) => im.userData.glow !== undefined).map((im) => {
    im.material = glowMaterial(im.material);
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(racks.length), 1); attr.setUsage(THREE.DynamicDrawUsage);
    im.geometry.setAttribute('glow', attr);
    return {attr, k: im.userData.glow};
  });
  const glows = []; dc.traverse((o) => { if (o.isMesh && /^(trayglow|gate_light)/.test(o.name)) { o.material = o.material.clone(); glows.push(o); } });
  // DOMAIN sign on the DC forecourt
  const sign = G.sign;
  sign.position.set(5.0, 0.0, 7.6); sign.rotation.y = -0.12; dc.add(sign);
  const signFace = sign.getObjectByName('sign_face'); signFace.visible = false;
  const signTex = canvasPlane(2.3, 1.2, 1380, 720);
  signTex.mesh.position.copy(signFace.position).add(V(0, 0, 0.008)); sign.add(signTex.mesh);
  const signLight = new THREE.PointLight('#ffcf7a', 0, 7, 1.6); signLight.position.set(0, 1.4, 2); sign.add(signLight);
  zones.DOMAIN = {obj: sign, light: signLight, peak: 6, level: 0};

  // HOME details: screen, layers, back end, router, pc
  const scr = house.getObjectByName('screen'); scr.visible = false;
  const screen = canvasPlane(1.16, 0.66, 1600, 910, {tint: 0.8}); // kept under the bloom threshold, so white pages do not glare
  screen.mesh.position.copy(scr.position).add(V(0, 0, 0.007)); house.add(screen.mesh);
  const bezel = house.getObjectByName('bezel');
  bezel.material = bezel.material.clone(); bezel.material.transparent = true;
  const layers = ['html', 'css', 'js'].map((k) => {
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

  // ---------------------------------------------------------------- NET: globe and visitors (lit rooftops around the city)
  const globe = new THREE.Group(); globe.position.copy(ZONE.GLOBE); scene.add(globe);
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
  const visitorSpots = roofTops.filter((p) => p.z < 40).sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x)).filter((_, i) => i % 2 === 0).slice(0, 18);
  const visitors = visitorSpots.map((p, i) => {
    const s = sprite(D.drawDevice, 1.6, '#9fefff', i % 2);
    s.position.copy(p).add(V(0, 1.6, 0)); s.material.opacity = 0; scene.add(s);
    return s;
  });

  // ---------------------------------------------------------------- routes and packets
  const W = (obj, p) => { obj.updateMatrixWorld(true); return obj.localToWorld(p.clone()); };
  scene.updateMatrixWorld(true);
  const routerW = W(house, router.position.clone().add(V(0.1, 0.1, 0)));
  const roofW = W(house, V(-2.4, 3.8, -0.2));
  const globeW = globe.position.clone();
  const dcRoof = W(dc, V(6.8, 13.4, 3.5)), dcHall = W(dc, V(0.3, 6.2, -0.1)), rackA = W(dc, V(0.62, 1.55, 0.06));
  const signTop = W(sign, V(0, 1.9, 0)), portalW = W(dc, V(0, 4.3, 8.0));
  const lift = (a, b, h) => { const m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + h; return m; };
  const routes = {};
  const mkRoute = (name, pts, count = 9, radius = 0.028, psize = 1) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, radius, 6), new THREE.MeshBasicMaterial({color: CYAN.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
    scene.add(line);
    const pk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({color: CYAN.clone().multiplyScalar(3), toneMapped: false}), count);
    pk.frustumCulled = false; scene.add(pk);
    routes[name] = {curve, line, pk, count, psize, level: 0, target: 0, color: CYAN.clone(), dir: 1, speed: 0.22, phase: rnd()};
  };
  mkRoute('home', [routerW, W(house, V(-2.45, 2.4, -0.2)), roofW, lift(roofW, globeW, 4), globeW], 9, 0.012);
  mkRoute('dc', [globeW, lift(globeW, dcRoof, 3), dcRoof]);
  mkRoute('dcIn', [dcHall, W(dc, V(0.45, 3.0, -0.05)), rackA], 6, 0.006, 0.35);
  mkRoute('sign', [signTop, lift(signTop, portalW, 1.0), portalW], 6, 0.022);
  mkRoute('upload', [roofW, V(0, 20, 0), lift(dcRoof, dcRoof, 4), dcHall, rackA], 6, 0.02, 0.6);
  visitors.forEach((v, i) => mkRoute('v' + i, [v.position.clone(), lift(v.position, globeW, 4), globeW], 5, 0.018));
  const visitorRoutes = Object.keys(routes).filter((k) => /^v\d/.test(k));

  // ---------------------------------------------------------------- uploaded files
  const files = [['index.html', '#5ff3ff'], ['style.css', '#ffcf7a'], ['script.js', '#64ffb4']].map(([n, c], i) => {
    const p = canvasPlane(0.62, 0.2, 620, 200, {transparent: true, double: true});
    D.drawFile(p.ctx, 620, 200, n, c); p.tex.needsUpdate = true;
    p.mesh.visible = false; scene.add(p.mesh);
    return {...p, i};
  });
  const fileSlot = (i) => W(dc, V(0.6, 1.2 + i * 0.27, 0.06));
  const fileFace = W(dc, V(-1, 1.2, 0.06));

  // ---------------------------------------------------------------- BUILDER (two plinths with floating panels, in a plaza)
  const builder = new THREE.Group(); builder.position.copy(ZONE.BUILDER); scene.add(builder);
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
  const miniRack = rackSrc.clone(true); miniRack.scale.setScalar(0.42); miniRack.position.set(-2.05, 1.75, 0.2); wpP.g.add(miniRack);
  const miniSign = sign.clone(true); miniSign.scale.setScalar(0.28); miniSign.position.set(-2.0, 3.05, 0.2); miniSign.rotation.y = 0; wpP.g.add(miniSign);
  const cloudMat = new THREE.MeshPhysicalMaterial({color: '#9fdfff', roughness: 0.1, transmission: 0.6, thickness: 0.5, transparent: true, opacity: 0.5, envMapIntensity: 1.5});
  const cloud = new THREE.Group(); cloud.position.set(0, 0.95, -0.2); cloud.scale.setScalar(0.62); wxP.g.add(cloud);
  [[0, 0, 0, 0.55], [0.6, 0.05, 0, 0.42], [-0.6, 0.02, 0.05, 0.45], [0.25, 0.3, -0.1, 0.38], [-0.3, 0.28, 0.05, 0.36]].forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), cloudMat); s.position.set(x, y, z); cloud.add(s);
  });
  zones.BUILDER = {obj: builder, light: new THREE.PointLight('#bfe8ff', 0, 14, 1.6), peak: 18, level: 0};
  zones.BUILDER.light.position.set(0, 4, 3); builder.add(zones.BUILDER.light);

  // ---------------------------------------------------------------- DEAL (three tall cards rising out of the plaza)
  const deal = new THREE.Group(); deal.position.copy(ZONE.DEAL); scene.add(deal);
  const clip = [new THREE.Plane(V(0, 1, 0), -CURB)];
  const cards = [0, 1, 2].map((n) => {
    const p = canvasPlane(1.9, 2.9, 760, 1160);
    D.drawDeal(p.ctx, 760, 1160, n); p.tex.needsUpdate = true;
    const g = new THREE.Group(); g.position.set((n - 1) * 2.3, -3.4, 0); g.add(p.mesh); p.mesh.position.y = 1.75;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.3), ringMat()); base.position.y = 0.25; g.add(base);
    g.traverse((o) => { if (o.material) o.material.clippingPlanes = clip; });
    deal.add(g);
    return {g, p, n};
  });
  renderer.localClippingEnabled = true;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.04, 0.6), stone); slot.position.set(0, 0.02, 0); deal.add(slot);
  zones.DEAL = {obj: deal, light: new THREE.PointLight('#ffd9a0', 0, 12, 1.6), peak: 12, level: 0};
  zones.DEAL.light.position.set(0, 4, 4); deal.add(zones.DEAL.light);

  // ---------------------------------------------------------------- fewer draw calls: merge what never changes
  bakeStatic(dc, (o) => o === sign || o === rackFleet || /^(door_l|door_r|beacon|trayglow|gate_light|hall_floor)/.test(o.name));
  bakeStatic(house, (o) => ['bezel', 'router', 'router_led', 'pc_glow', 'screen'].includes(o.name));

  // ---------------------------------------------------------------- anchors (camera specs and labels)
  const frames = {house, dc, sign, builder, deal, globe, wp: wpP.g, wix: wxP.g};
  const anchors = {
    screen: () => W(house, screen.mesh.position), router: () => W(house, router.position.clone().add(V(0, 0.15, 0))),
    backend: () => W(house, backend.mesh.position.clone().add(V(0, 0.5, 0))), house: () => W(house, V(0, 4.4, 0)),
    dc: () => W(dc, V(0, 11.5, 0)), dcDoor: () => W(dc, V(-2.6, 5.9, 6.9)), hall: () => W(dc, V(0, 2.75, -2.6)), rackFocus: () => W(dc, V(0.62, 2.45, 0.06)),
    sign: () => W(sign, V(0, 1.95, 0)), globe: () => globeW.clone().add(V(0, 3.8, 0)), visitors: () => visitors[Math.min(5, visitors.length - 1)].position.clone().add(V(0, 1.4, 0)),
    wp: () => W(wpP.g, V(0, 3.25, 0)), wix: () => W(wxP.g, V(0, 3.25, 0)), wpServer: () => W(wpP.g, V(-2.05, 2.55, 0.2)), wpSign: () => W(wpP.g, V(-2.0, 3.55, 0.2)),
    wixCloud: () => W(wxP.g, V(0.55, 1.15, 0)), builder: () => W(builder, V(0, 4.2, 0)), deal: () => W(deal, V(0, 4.0, 0)),
  };
  // walking routes into the buildings (local points, from outside to inside)
  const doorways = {
    house: [V(8.0, 2.5, -0.3), V(2.4, 2.0, -0.3)],
    dc: [V(0, 2.3, 15), V(0, 1.85, 7.4), V(0, 1.8, 4.6), V(0, 1.75, 2.8)],
  };

  // ---------------------------------------------------------------- state
  const BASE = {screen: 'off', layers: 0, backend: 0, exec: 0, routes: {}, attack: 0, visitors: 0, net: 0.35, racks: 'dim', files: 'off', sign: 'off', wp: 0, wix: 0, deal: 0, focus: []};
  const S = {...BASE, lv: {layers: 0, backend: 0, attack: 0, visitors: 0, net: 0.35, wp: 0, wix: 0, deal: 0, bezel: 1, doors: 0}};
  let stepT = 0, clock = 0, doorsOpen = 0, screenTick = 1;
  let lite = false; // video mode: the city, lights and screens come from the video; only the live layer is updated

  function setState(st) {
    Object.assign(S, BASE, st);
    stepT = 0;
    for (const k in routes) routes[k].target = S.routes[k] ?? 0;
    if (S.routes.visitors !== undefined) visitorRoutes.forEach((r) => (routes[r].target = S.routes.visitors));
    const mode = S.routeMode || 'normal';
    for (const k in routes) {
      const r = routes[k];
      r.dir = 1; r.color.copy(CYAN); r.speed = 0.22;
      if (mode === 'attack' && (k === 'home' || /^v\d/.test(k))) { r.color.copy(RED); r.speed = 0.55; r.dir = k === 'home' ? -1 : 1; }
      if (mode === 'serve' && (k === 'dc' || k === 'dcIn')) r.color.copy(GOLD);
      if (k === 'upload' || k === 'sign') r.color.copy(GOLD);
    }
  }

  const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  const carM = new THREE.Matrix4(), UP = V(0, 1, 0), ONE = V(1, 1, 1);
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

  let lastDt = 0;
  function update(dt) {
    clock += dt; stepT += dt; lastDt = dt;
    const L = S.lv;
    for (const k of ['layers', 'backend', 'attack', 'visitors', 'net', 'wp', 'wix', 'deal']) {
      const target = k === 'layers' && stepT < (S.layersAt ?? 0) ? 0 : S[k];
      L[k] = approach(L[k], target, dt, k === 'layers' ? 1.6 : 2.6);
    }
    L.bezel = approach(L.bezel, S.backend ? 0.18 : 1, dt, 3);
    // doors and deal cards also hide the live layer behind them, so they move in both modes
    doorsOpen = approach(doorsOpen, L.doors, dt, 2.4);
    doorL.position.x = doorL0 - 1.42 * easeIO(doorsOpen); doorR.position.x = doorR0 + 1.42 * easeIO(doorsOpen);
    cards.forEach((c) => {
      const u = easeIO(clamp(L.deal * 1.8 - c.n * 0.35));
      c.g.position.y = -3.4 + 3.4 * u + Math.sin(clock * 0.7 + c.n) * 0.04 * u;
      c.g.visible = u > 0.001;
    });
    if (!lite) updateBackground(dt, L);
    updateLive(L);
  }

  // the part a video can replace: lights, traffic, screens, racks, panels
  function updateBackground(dt, L) {
    for (const [name, z] of Object.entries(zones)) {
      const on = S.focus.includes(name) ? 1 : S.focus.length === 0 ? 0.5 : 0.12;
      z.level = approach(z.level, on, dt, 2.2);
      z.light.intensity = z.peak * z.level;
    }
    cars.forEach((c, i) => {
      const v = c.ln.dir * ((((c.off + clock * c.speed) % (2 * EXTENT)) + 2 * EXTENT) % (2 * EXTENT) - EXTENT);
      if (c.ln.axis === 'x') carM.compose(tmpV.set(v, 0.01, c.ln.c), tmpQ.setFromAxisAngle(UP, c.ln.dir > 0 ? 0 : Math.PI), ONE);
      else carM.compose(tmpV.set(c.ln.c, 0.01, v), tmpQ.setFromAxisAngle(UP, c.ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2), ONE);
      carFleet.children.forEach((im) => im.setMatrixAt(i, carM));
    });
    carFleet.children.forEach((im) => (im.instanceMatrix.needsUpdate = true));
    tmpQ.identity();
    if (dcBeacon) dcBeacon.material.emissiveIntensity = Math.sin(clock * 3) > 0.6 ? 6 : 0.3;
    beacon.color.setRGB(3, 0.3, 0.4).multiplyScalar(Math.sin(clock * 2.4) > 0.5 ? 1 : 0.15);

    // canvas pictures are redrawn and re-uploaded about 30 times a second, not every frame
    screenTick += dt; const redraw = screenTick > 1 / 30; if (redraw) { screenTick = 0; drawScreen(); }
    const lay = ease(L.layers);
    layers.forEach((p, i) => {
      p.mesh.position.copy(screen.mesh.position).add(V(-0.2 * i * lay, 0.13 * i * lay, 0.08 + (0.3 + i * 0.3) * lay));
      p.mesh.material.opacity = clamp(L.layers * 1.6 - i * 0.25) * 0.85;
      p.mesh.visible = p.mesh.material.opacity > 0.01;
    });
    backend.mesh.visible = L.backend > 0.01; backend.mesh.material.opacity = L.backend;
    if (backend.mesh.visible && redraw) { D.drawBackend(backend.ctx, 1100, 600, clock); backend.tex.needsUpdate = true; }
    bezel.material.opacity = L.bezel; screen.mesh.material.opacity = 0.35 + 0.65 * L.bezel; screen.mesh.material.transparent = L.bezel < 0.99;
    pcGlow.material.emissiveIntensity = 2.5 + (S.exec ? 8 * (0.5 + 0.5 * Math.sin(clock * 9)) : 0);
    const warn = L.attack;
    routerLed.material.emissive.copy(CYAN).lerp(RED, warn);
    routerLed.material.emissiveIntensity = 2.5 + warn * 7 * (0.5 + 0.5 * Math.sin(clock * 12));

    racks.forEach((rk, j) => {
      let target = 0.15;
      if (S.racks === 'boot') target = stepT > (S.bootAt ?? 1.6) + rk.i * 0.12 + Math.abs(rk.row) * 0.08 ? 1 : 0.1;
      else if (S.racks === 'on') target = 1;
      rk.level = approach(rk.level, target, dt, 6);
      for (const {attr, k} of rackGlows) {
        attr.array[j] = k < 0 ? 2.6 * rk.level * (0.8 + 0.2 * Math.sin(clock * 3 + rk.phase)) : rk.level * (Math.sin(clock * (7 + k * 3) + rk.phase * k) > 0.2 ? 5 : 0.3);
      }
    });
    rackGlows.forEach((g) => (g.attr.needsUpdate = true));
    glows.forEach((f) => (f.material.emissiveIntensity = approach(f.material.emissiveIntensity, S.racks === 'dim' ? 0.4 : 1.6, dt, 4)));

    const sm = S.sign;
    if (redraw) {
      D.drawSign(signTex.ctx, 1380, 720, sm === 'off' ? 0 : sm === 'lit' ? 99 : stepT, 'example.com', sm === 'plate' ? 'plate' : sm === 'off' ? 'off' : 'type');
      signTex.tex.needsUpdate = true;
    }
    wpP.ring.material.color.copy(GOLD).multiplyScalar(0.4 + 2.6 * L.wp);
    wxP.ring.material.color.copy(GOLD).multiplyScalar(0.4 + 2.6 * L.wix);
    wpPanel.mesh.position.y = 2.2 + Math.sin(clock * 0.8) * 0.05; wxPanel.mesh.position.y = 2.2 + Math.sin(clock * 0.8 + 1) * 0.05;
    if (redraw) { D.drawWP(wpPanel.ctx, 1200, 740, clock); wpPanel.tex.needsUpdate = true; D.drawWix(wxPanel.ctx, 1200, 740, clock); wxPanel.tex.needsUpdate = true; }
    wpPanel.mesh.material.color.setScalar(0.35 + 0.65 * Math.max(L.wp, S.focus.length ? 0 : 0.6));
    wxPanel.mesh.material.color.setScalar(0.35 + 0.65 * Math.max(L.wix, S.focus.length ? 0 : 0.6));
    cloud.rotation.y = clock * 0.15;
  }

  // the live layer: data on the move (drawn over the video in video mode)
  function updateLive(L) {
    const warn = L.attack;
    locks.forEach((k, i) => { k.s.material.opacity = warn * (0.55 + 0.45 * Math.sin(clock * 3 + i * 1.7)); k.s.position.y = router.position.y + 0.2 + Math.sin(k.a + clock * 0.6) * 0.55; });
    globe.rotation.y = clock * 0.06;
    rings.forEach((r, k) => (r.rotation.z = clock * (0.1 + k * 0.05)));
    globePts.material.opacity = 0.2 + 0.5 * L.net; core.material.opacity = 0.12 + 0.35 * L.net;
    visitors.forEach((v, i) => { v.material.opacity = L.visitors * (0.6 + 0.4 * Math.sin(clock * 2 + i)); v.material.color.copy(CYAN).lerp(RED, warn * 0.8); });

    for (const r of Object.values(routes)) {
      r.level = approach(r.level, r.target, lastDt, 2.4);
      r.line.material.opacity = 0.35 * r.level; r.line.material.color.copy(r.color);
      r.line.visible = r.level > 0.01; r.pk.visible = r.line.visible;
      if (!r.pk.visible) continue;
      r.pk.material.color.copy(r.color).multiplyScalar(3);
      for (let i = 0; i < r.count; i++) {
        let u = (r.phase + i / r.count + clock * r.speed) % 1; if (r.dir < 0) u = 1 - u;
        r.curve.getPointAt(u, tmpV);
        tmpS.setScalar(r.psize * r.level * (0.7 + 0.3 * Math.sin(clock * 6 + i)));
        tmpM.compose(tmpV, tmpQ, tmpS); r.pk.setMatrixAt(i, tmpM);
      }
      r.pk.instanceMatrix.needsUpdate = true;
    }

    files.forEach((f) => {
      const m = f.mesh;
      if (S.files === 'off') { m.visible = false; return; }
      m.visible = true;
      const slotP = fileSlot(f.i);
      if (S.files === 'placed') { m.position.copy(slotP); m.scale.setScalar(0.55); }
      else {
        const p = easeIO((stepT - 0.6 - f.i * 0.35) / 3.2);
        if (p <= 0) { m.visible = false; return; }
        if (p < 0.85) routes.upload.curve.getPointAt(0.6 + (p / 0.85) * 0.38, m.position); else m.position.copy(routes.upload.curve.getPointAt(0.98)).lerp(slotP, (p - 0.85) / 0.15);
        m.position.y += f.i * 0.28 * (1 - p);
        m.scale.setScalar(1 - 0.45 * p);
      }
      m.lookAt(fileFace.x, m.position.y, fileFace.z);
    });
  }

  // layers: 0 = opaque background, 1 = live layer, 2 = transparent background (never hides the live layer),
  // 3 = also on the buildings that can hide the live layer (the only ones drawn into the depth buffer in video mode)
  const live = [globe, ...visitors, ...locks.map((k) => k.s), ...Object.values(routes).flatMap((r) => [r.line, r.pk]), ...files.map((f) => f.mesh)];
  live.forEach((o) => o.traverse((c) => c.layers.set(1)));
  scene.traverse((o) => {
    if (o.layers.mask !== 1 || !(o.isMesh || o.isPoints || o.isSprite)) return;
    if (o.isPoints || o.isSprite || o.material.transparent) o.layers.set(2);
  });
  [house, dc, sign, fillerMesh].forEach((root) => root.traverse((o) => { if (o.layers.mask === 1 && o.isMesh) o.layers.enable(3); }));

  return {
    scene, update, setState, anchors, frames, doorways,
    setDoors: (open) => (S.lv.doors = open ? 1 : 0),
    at: (frame, p) => W(frames[frame], V(...p)),
    get stepTime() { return stepT; },
    // video mode: the background comes from the video, so only the live layer is updated
    setLite(on) { lite = on; },
  };
}
