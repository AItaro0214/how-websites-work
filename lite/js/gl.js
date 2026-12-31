// The data-center chapter in 3D, drawn with plain WebGL 1 (no library, about 20 KB).
// Everything is one shared box shape; the voxel lines, rack lamps and fans are painted by the fragment shader,
// so the whole building is about 120 small draws and runs on integrated graphics.
// A state (out / in / files / rental / cloud) sets the camera and a few 0..1 parameters; update() places the boxes
// from those parameters every frame, so going back and forth between steps always lands in the same picture.

const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aU;
uniform mat4 uM, uVP; uniform vec3 uS;
varying vec3 vN, vLN; varying vec2 vG, vDim; varying float vD;
void main() {
  vec4 w = uM * vec4(aP, 1.0);
  vN = mat3(uM) * aN; vLN = aN;
  vec3 a = abs(aN);
  vDim = a.x > 0.5 ? uS.zy : (a.y > 0.5 ? uS.xz : uS.xy);
  vG = aU * vDim;
  vec4 c = uVP * w; vD = c.w;
  gl_Position = c;
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uC, uE, uFog, uL; uniform float uG, uPat, uT, uSeed, uFn, uFf, uDim;
varying vec3 vN, vLN; varying vec2 vG, vDim; varying float vD;
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec3 n = normalize(vN);
  vec3 col = uC * (0.40 + 0.16 * n.y + 0.52 * max(dot(n, uL), 0.0));
  vec3 em = uE;
  float w = 0.01 + vD * 0.0016;
  if (uG > 0.0) {
    vec2 f = fract(vG / uG);
    float g = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * uG;
    col *= mix(0.80, 1.0, smoothstep(w * 0.6, w * 1.4, g));
  }
  if (uPat > 1.5 && uPat < 2.5 && vLN.z > 0.5) {          // rack front: unit lines and lamps
    float r = floor(vG.y / 0.4); float ly = vG.y - r * 0.4;
    col *= mix(0.55, 1.0, smoothstep(0.02, 0.04, ly));
    float on = step(0.35, h(r * 3.1 + uSeed * 7.7 + floor(uT * 1.3 + h(r + uSeed) * 4.0)));
    float l1 = 1.0 - smoothstep(0.035, 0.05, length(vG - vec2(0.16, r * 0.4 + 0.2)));
    float l2 = 1.0 - smoothstep(0.035, 0.05, length(vG - vec2(0.28, r * 0.4 + 0.2)));
    em += vec3(0.30, 0.95, 0.88) * l1 * on + vec3(0.45, 0.9, 0.5) * l2 * (1.0 - on * 0.6);
  }
  if (uPat > 2.5 && uPat < 3.5 && vLN.z > 0.5) {          // one server: two lamps
    float on = step(0.3, h(uSeed + floor(uT * 2.0)));
    em += vec3(0.30, 0.95, 0.88) * (1.0 - smoothstep(0.03, 0.045, length(vG - vec2(0.12, vDim.y * 0.5)))) * on;
    em += vec3(0.45, 0.9, 0.5) * (1.0 - smoothstep(0.03, 0.045, length(vG - vec2(0.24, vDim.y * 0.5))));
  }
  if (uPat > 3.5 && vLN.y > 0.5) {                         // cooling unit: a fan on the top
    float d = length(vG - vDim * 0.5);
    col *= mix(0.45, 1.0, smoothstep(0.62, 0.66, d / min(vDim.x, vDim.y) * 1.6));
  }
  float e = min(min(vG.x, vDim.x - vG.x), min(vG.y, vDim.y - vG.y));
  col *= mix(0.52, 1.0, smoothstep(w, w * 1.8, e));
  col += em;
  col = mix(col, uFog, uDim);
  gl_FragColor = vec4(mix(col, uFog, smoothstep(uFn, uFf, vD)), 1.0);
}`;

// ---------------------------------------------------------------- small math (column-major 4x4)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function perspective(fovy, asp, near, far, shift) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -shift, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(e, t) {
  const z = norm(sub(e, t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
}
const hex = (s) => { const n = parseInt(s.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

function cubeData() {
  // unit box: x and z from -0.5 to 0.5, y from 0 to 1 (so a box stands on its position)
  const F = [[[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [-1, 0, 0]]];
  const out = [];
  for (const [n, u] of F) {
    const v = n[1] !== 0 ? [0, 0, -n[1]] : [0, 1, 0];
    const c = [n[0] * 0.5, 0.5 + n[1] * 0.5, n[2] * 0.5];
    const pt = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b, ...n, a + 0.5, b + 0.5];
    const q = [pt(-0.5, -0.5), pt(0.5, -0.5), pt(0.5, 0.5), pt(-0.5, 0.5)];
    for (const i of [0, 1, 2, 0, 2, 3]) out.push(...q[i]);
  }
  return new Float32Array(out);
}

// ---------------------------------------------------------------- the world
const COL = {ground: '#141a23', lot: '#202835', floor: '#3f4756', wall: '#cdd3dc', roof: '#a9b2bf', rack: '#3c4553', slab: '#3e4757', teal: '#58c9d6', gold: '#e7c98d',
  html: '#f2994a', css: '#6ea8fe', js: '#c39bff', red: '#ff6b5e', fog: '#0b0e14'};
const TENANT = ['#6f7d91', '#7f7196', '#6c9088', '#94866d', '#8c6f76', '#6d8796'];
const RZ = 3.0, RFRONT = RZ + 0.7, SLAB_Y = 1.65;

function buildWorld() {
  const O = [];
  const box = (p, s, c, o = {}) => { const b = {p: [...p], s: [...s], base: {p: [...p], s: [...s]}, c: hex(c), e: o.e ? hex(o.e).map((v) => v * (o.ei ?? 1)) : [0, 0, 0], g: o.g ?? 0, pat: o.pat ?? 0, hi: o.hi || 0, seed: o.seed ?? Math.random() * 50, vis: true, grp: o.grp || ''}; O.push(b); return b; };
  box([0, -0.3, 0], [160, 0.3, 160], COL.ground, {g: 2});
  box([0, -0.02, 2.5], [36, 0.04, 26], COL.lot, {g: 1});
  // building shell
  box([0, 0, 0], [19, 0.06, 13], COL.floor, {g: 1});
  box([0, 0, -6.75], [20, 6, 0.5], COL.wall, {g: 1});
  box([-9.75, 0, 0], [0.5, 6, 14], COL.wall, {g: 1});
  box([9.75, 0, 0], [0.5, 6, 14], COL.wall, {g: 1});
  const front = [box([-5.75, 0, 6.75], [8.5, 6, 0.5], COL.wall, {g: 1, grp: 'front'}), box([5.75, 0, 6.75], [8.5, 6, 0.5], COL.wall, {g: 1, grp: 'front'})];
  const lintel = box([0, 3.2, 6.75], [3, 2.8, 0.5], COL.wall, {g: 1});
  const strips = [];
  for (const x of [-7, -3.6, 3.6, 7]) strips.push(box([x, 4.0, 7.02], [2.6, 0.7, 0.08], '#1f4c55', {e: COL.teal, ei: 0.35}));
  for (const z of [-3.5, 0, 3.5]) strips.push(box([10.02, 4.0, z], [0.08, 0.7, 2.6], '#1f4c55', {e: COL.teal, ei: 0.3}));
  const roof = [box([0, 6, 0], [20.6, 0.5, 14.6], COL.roof, {g: 1})];
  for (const x of [-5, 0, 5]) roof.push(box([x, 6.5, -3], [2.4, 1.0, 2.4], '#9aa4b2', {pat: 4}));
  // outside: power, entry control, the line
  box([-13.2, 0, 3], [3.4, 2, 2.2], '#8a95a5', {g: 0.5});
  box([-13.2, 0, -0.2], [2.4, 1.3, 2.2], '#77808e', {g: 0.5});
  box([7.5, 0, 10.8], [1.8, 2.2, 1.8], COL.wall, {g: 0.5});
  box([7.5, 1.3, 11.72], [1.2, 0.5, 0.05], '#1f4c55', {e: COL.teal, ei: 0.4});
  box([4.9, 0.9, 10.8], [3.2, 0.14, 0.14], COL.red, {e: COL.red, ei: 0.25});
  box([-8, 0, 12.6], [16, 0.7, 0.12], '#4a5262');
  box([15, 0.02, 3], [10.4, 0.06, 0.34], COL.teal, {e: COL.teal, ei: 0.7});
  // server hall: three rows of racks; the focus rack (front row, middle) is open so its servers show
  const racks = [];
  for (const z of [-4.2, -0.6, RZ]) for (let i = 0; i < 7; i++) {
    const x = -6 + i * 2;
    if (z === RZ && i === 3) continue;
    racks.push(box([x, 0.06, z], [1.2, 3.2, 1.4], COL.rack, {pat: 2}));
  }
  box([-0.575, 0.06, RZ], [0.05, 3.2, 1.4], COL.rack); box([0.575, 0.06, RZ], [0.05, 3.2, 1.4], COL.rack);
  box([0, 3.21, RZ], [1.2, 0.05, 1.4], COL.rack); box([0, 0.06, RZ - 0.675], [1.2, 3.2, 0.05], COL.rack);
  for (let i = 0; i < 6; i++) if (i !== 3) box([0, 0.15 + i * 0.5, RZ], [1.1, 0.36, 1.3], COL.slab, {pat: 3});
  const slab = box([0, SLAB_Y, RZ], [1.1, 0.3, 1.3], '#d6dce5', {pat: 3, hi: 1});
  const lid = box([0, SLAB_Y + 0.3, RZ], [1.1, 0.06, 1.3], '#c3cbd7', {hi: 1});
  // inside the focus server: rooms for many users (rental); the gold one is yours
  const rooms = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const mine = i === 1 && j === 2;
    rooms.push(box([-0.39 + i * 0.26, SLAB_Y + 0.3, 0], [0.22, 0.2, 0.36], mine ? COL.gold : TENANT[(i + j * 2) % TENANT.length], {e: mine ? COL.gold : null, ei: 0.25, hi: 1}));
  }
  rooms.forEach((r, k) => { r.dz = -0.42 + Math.floor(k / 4) * 0.42; });
  // your files and the visitors' requests
  const files = [COL.html, COL.css, COL.js].map((c) => box([0, 0, 0], [0.3, 0.04, 0.38], c, {e: c, ei: 0.15, hi: 1}));
  const reqs = [0, 1, 2].map(() => box([0, 0, 0], [0.09, 0.09, 0.09], '#eef2f7', {e: '#eef2f7', ei: 0.5, hi: 1}));
  // cloud: the share you use, spread over many machines
  const gold = [];
  const rng = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
  const slots = [];
  racks.forEach((r, i) => { for (let u = 0; u < 8; u++) slots.push({r, u, k: rng(i * 8 + u + 1)}); });
  slots.sort((a, b) => a.k - b.k);
  for (const {r, u} of slots.slice(0, 26)) gold.push(box([r.p[0], 0.06 + 0.04 + u * 0.4, r.p[2] + 0.72], [1.0, 0.32, 0.06], COL.gold, {e: COL.gold, ei: 0.45, hi: 1}));
  return {O, front, lintel, strips, roof, slab, lid, rooms, files, reqs, gold};
}

const STATES = {
  out:    {cam: {pos: [24, 19, 30], tgt: [0, 2.6, 0], fov: 40}, par: {roof: 0, cut: 0, pull: 0, lid: 0, rooms: 0, files: 0, cloud: 0, focus: 0},
    labels: [{at: [3, 6.3, 5.5], t: 'データセンター（建物）', main: 1}, {at: [-13.2, 2.4, 3], t: '停電に備えた電源'}, {at: [-5, 7.6, -3], t: '熱を逃がす冷房', minor: 1}, {at: [7.5, 2.6, 10.8], t: '入館の管理', minor: 1}, {at: [16, 0.3, 3], t: '太い回線'}]},
  in:     {cam: {pos: [5.5, 12, 15], tgt: [0, 1.2, 0.8], fov: 42}, par: {roof: 1, cut: 1, pull: 1, lid: 0, rooms: 0, files: 0, cloud: 0, focus: 0.45}, pullDelay: 1.3,
    labels: [{at: [0, 2.1, RZ + 1.4], t: 'サーバー（1台のコンピュータ）', main: 1, delay: 1.8}, {at: [-4, 3.4, RZ], t: 'ラック（サーバーを差す棚）'}, {at: [4, 3.4, -4.2], t: 'ずらりと並ぶサーバー', minor: 1}]},
  files:  {cam: {pos: [3.4, 4.6, 10.6], tgt: [0.3, 1.9, 4.2], fov: 36}, par: {roof: 1, cut: 1, pull: 1, lid: 0, rooms: 0, files: 1, cloud: 0, focus: 0.62}, req: true,
    labels: [{at: [0, 2.3, RZ + 1.3], t: 'あなたのファイル', main: 1, delay: 1.6}, {at: [3.9, 2.75, RZ + 1.3 + 2.3], t: '見る人からのアクセス', delay: 2.4}]},
  rental: {cam: {pos: [1.5, 5.6, 8.4], tgt: [0, 2.0, 4.3], fov: 27}, par: {roof: 1, cut: 1, pull: 1, lid: 1, rooms: 1, files: 1, cloud: 0, focus: 0.62},
    labels: [{at: [-0.13, 2.3, RZ + 1.3 + 0.42], t: 'あなたの区画', main: 1, delay: 1.2}, {at: [0.39, 2.25, RZ + 1.3 - 0.42], t: 'ほかの利用者', delay: 1.4}]},
  cloud:  {cam: {pos: [-6, 12.5, 15.5], tgt: [0, 1.2, -0.6], fov: 42}, par: {roof: 1, cut: 1, pull: 0, lid: 0, rooms: 0, files: 0, cloud: 1, focus: 0.4}, cloudLoop: true,
    labels: [{at: [0, 4.4, -0.6], t: '使う分だけ、何台分でも', main: 1, delay: 0.8}]},
};
export const LOAD_PERIOD = 9, REQ_TIME = 12;
export const load = (t) => { const x = clamp((t % LOAD_PERIOD - 1.2) / 5.6); return Math.pow(Math.sin(Math.PI * x), 2); };

export function createGL(canvas, labelBox, {onLoad, onFail} = {}) {
  const gl = canvas.getContext('webgl', {antialias: true, alpha: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true});
  if (!gl) return null;
  // drawn by the CPU instead of a graphics chip: too slow to be worth it, so the caller shows the still 2D pictures
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (info && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, cubeData(), gl.STATIC_DRAW);
  const A = (n, size, off) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 32, off); };
  A('aP', 3, 0); A('aN', 3, 12); A('aU', 2, 24);
  const U = {}; for (const n of ['uM', 'uVP', 'uS', 'uC', 'uE', 'uFog', 'uL', 'uG', 'uPat', 'uT', 'uSeed', 'uFn', 'uFf', 'uDim']) U[n] = gl.getUniformLocation(prog, n);
  gl.enable(gl.DEPTH_TEST);
  const fog = hex(COL.fog); gl.clearColor(...fog, 1);
  gl.uniform3fv(U.uFog, fog); gl.uniform3fv(U.uL, norm([0.45, 0.8, 0.4]));

  const W = buildWorld();
  const par = {...STATES.out.par};
  let state = 'out', stateT0 = 0, active = false, raf = 0, last = 0, shiftPx = 0;
  let cam = {...STATES.out.cam}, camFrom = null, camTo = null, camT0 = 0, camDur = 1;
  let yaw = 0, pitch = 0, drag = null;
  // slow machines: if frames keep arriving late, draw fewer pixels (down to 30 %) before dropping 3D altogether
  let scale = 1, slow = 0, crawl = 0, prevT = 0, failed = false, dirty = false;
  function adapt(t) {
    const dt = t - prevT; prevT = t;
    if (dt > 200) return;                       // first frame after a pause
    // under about 22 fps: draw fewer pixels; still under about 14 fps at the smallest size: give up on 3D
    slow = dt > 45 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 10 && scale > 0.3) { scale = Math.max(0.3, scale * 0.75); slow = 0; }
    crawl = scale <= 0.3 && dt > 70 ? crawl + 1 : Math.max(0, crawl - 1);
    if (crawl > 20) { failed = true; onFail?.('slow'); }
  }
  const tweens = [];
  let labels = [];
  let VP = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tween(key, to, dur, delay = 0) {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].key === key) tweens.splice(i, 1);
    if (reduce || dur === 0) { par[key] = to; return; }
    tweens.push({key, from: par[key], to, t0: performance.now() + delay * 1000, dur: dur * 1000});
  }

  function update(t) {
    const st = (t - stateT0) / 1000;
    for (const b of W.roof) { b.p[1] = b.base.p[1] + par.roof * 18; b.vis = par.roof < 0.97; }
    for (const b of W.front) b.s[1] = lerp(6, 0.7, par.cut);
    W.lintel.vis = par.cut < 0.4; W.lintel.p[1] = lerp(3.2, 0.7, par.cut);
    for (const b of W.strips) b.vis = par.cut < 0.25 && par.roof < 0.5;
    const sz = RZ + par.pull * 1.3;
    W.slab.p[2] = sz; W.slab.e = [0.9, 0.79, 0.55].map((v) => v * 0.16 * par.pull); W.lid.p[2] = sz; W.lid.p[1] = SLAB_Y + 0.3 + par.lid * 0.75; W.lid.vis = par.lid < 0.98;
    W.rooms.forEach((r) => { r.p[2] = sz + r.dz; r.s[1] = Math.max(0.001, 0.2 * par.rooms); r.vis = par.rooms > 0.01; });
    // files: fly in from the left, land on the server; with the rooms open they sit on your (gold) room
    const mine = W.rooms[9];
    W.files.forEach((f, k) => {
      const fly = clamp((par.files * 1.6 - k * 0.2) / 1.0);
      const land = par.rooms > 0.01 ? [mine.p[0], SLAB_Y + 0.3 + 0.2 * par.rooms + 0.005 + k * 0.045, mine.p[2]] : [0.05 * k, SLAB_Y + 0.36 + 0.005 + k * 0.045, sz + 0.05 * k];
      const from = [-3.2, 3.6, sz + 2.2];
      const e = ease(fly);
      f.p = lerp3(from, land, e); f.p[1] += Math.sin(Math.PI * e) * 0.8;
      f.vis = fly > 0.01; f.s = f.base.s.map((v) => v * (par.rooms > 0.01 ? 0.6 : 1));
    });
    W.reqs.forEach((q, k) => {
      const on = STATES[state].req && par.files > 0.99;
      const u = ((st * 0.7 + k / 3) % 1);
      q.vis = on && !reduce && st > 2.0 && st < REQ_TIME; q.p = lerp3([4.5, 2.7, sz + 2.4], [0.45, SLAB_Y + 0.1, sz + 0.66], ease(u));
    });
    const n = par.cloud * (3 + 21 * (STATES[state].cloudLoop ? (reduce ? 0.55 : load(Math.min(st, LOAD_PERIOD * 2))) : 0));
    W.gold.forEach((g, k) => { const v = clamp(n - k); g.s[1] = Math.max(0.001, 0.32 * v); g.vis = v > 0.01; });
    return n;
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, canvas.clientWidth > 1400 ? 1.25 : 1.5) * scale;
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  }

  function camNow(t) {
    if (camTo) {
      const k = clamp((t - camT0) / (camDur * 1000)), e = ease(k);
      const lift = Math.sin(Math.PI * e) * Math.min(6, Math.hypot(...sub(camTo.pos, camFrom.pos)) * 0.12);
      cam = {pos: lerp3(camFrom.pos, camTo.pos, e), tgt: lerp3(camFrom.tgt, camTo.tgt, e), fov: lerp(camFrom.fov, camTo.fov, e)};
      cam.pos[1] += lift;
      if (k >= 1) camTo = null;
    }
    // the visitor can drag to look around; idle sway keeps the picture alive
    const d = sub(cam.pos, cam.tgt), r = Math.hypot(d[0], d[2]);
    const a = Math.atan2(d[0], d[2]) + yaw, el = Math.atan2(d[1], r) + pitch;
    const R = Math.hypot(...d);
    return {pos: [cam.tgt[0] + Math.sin(a) * Math.cos(el) * R, cam.tgt[1] + Math.sin(el) * R, cam.tgt[2] + Math.cos(a) * Math.cos(el) * R], tgt: cam.tgt, fov: cam.fov};
  }

  function render(t) {
    resize();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i], k = clamp((t - w.t0) / w.dur);
      if (t < w.t0) continue;
      par[w.key] = lerp(w.from, w.to, ease(k));
      if (k >= 1) tweens.splice(i, 1);
    }
    const n = update(t);
    const c = camNow(t);
    const asp = canvas.width / canvas.height;
    // narrow screens: keep the sideways view by widening the lens a little and stepping back for the rest
    const k = Math.max(1, 1.45 / asp), kf = Math.min(k, 1.5), back = k / kf;
    const fov = 2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) * kf);
    const pos = lerp3(c.tgt, c.pos, back);
    const shift = canvas.clientWidth ? shiftPx / (canvas.clientWidth / 2) : 0;
    VP = mul(perspective(fov, asp, 0.1, 260, shift), lookAt(pos, c.tgt));
    gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform1f(U.uT, t / 1000);
    const far = Math.hypot(...sub(pos, c.tgt));
    gl.uniform1f(U.uFn, far * 1.1); gl.uniform1f(U.uFf, far * 3.2 + 30);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const M = new Float32Array(16);
    for (const b of W.O) {
      if (!b.vis) continue;
      M[0] = b.s[0]; M[5] = b.s[1]; M[10] = b.s[2]; M[12] = b.p[0]; M[13] = b.p[1]; M[14] = b.p[2]; M[15] = 1;
      gl.uniformMatrix4fv(U.uM, false, M);
      gl.uniform3fv(U.uS, b.s); gl.uniform3fv(U.uC, b.c); gl.uniform3fv(U.uE, b.e);
      gl.uniform1f(U.uDim, b.hi ? 0 : par.focus); gl.uniform1f(U.uG, b.g); gl.uniform1f(U.uPat, b.pat); gl.uniform1f(U.uSeed, b.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
    }
    placeLabels(t);
    if (onLoad && STATES[state].cloudLoop) onLoad(n, (t - stateT0) / 1000);
  }

  function project(p) {
    const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
    if (w <= 0.05) return null;
    return [(x / w * 0.5 + 0.5) * canvas.clientWidth, (0.5 - y / w * 0.5) * canvas.clientHeight];
  }
  // each tag sits above its dot; a tag that would cover an earlier one is raised (the dot stays put)
  function placeLabels(t) {
    const taken = [];
    for (const L of labels) {
      const s = project(L.at), inView = s && s[0] > 4 && s[0] < canvas.clientWidth - 4 && s[1] > 4 && s[1] < canvas.clientHeight - 4;
      const shown = inView && !(L.minor && canvas.clientWidth < 600) && (t - stateT0) / 1000 > (L.delay || 0) + 0.6;
      L.el.classList.toggle('on', !!shown);
      if (!s) continue;
      const span = L.el.lastElementChild;
      L.w ??= span.offsetWidth; L.h ??= span.offsetHeight;
      const flip = s[0] + L.w + 12 > canvas.clientWidth;
      L.el.classList.toggle('flip', flip);
      const x0 = flip ? s[0] - 4 - L.w : s[0] + 4;
      let lift = 0;
      for (let k = 0; k < 4; k++) {
        const y1 = s[1] - 6 - lift, y0 = y1 - L.h;
        const hit = taken.find((r) => x0 < r[2] && x0 + L.w > r[0] && y0 < r[3] && y1 > r[1]);
        if (!hit) break;
        lift += y1 - hit[1] + 3;
      }
      if (shown) taken.push([x0, s[1] - 6 - lift - L.h, x0 + L.w, s[1] - 6 - lift]);
      span.style.bottom = `${6 + lift}px`; L.el.style.setProperty('--lift', `${lift + 6}px`);
      L.el.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
    }
  }

  // Draw only while something moves: a camera move, a tween, a drag, the first seconds of a step (labels fade in),
  // or the two looping pictures (requests arriving, cloud usage; 30 fps at most, a few rounds only). When nothing moves the loop stops,
  // and it never runs while the tab is hidden.
  function needs(t) {
    if (tweens.length || camTo || drag || t - stateT0 < 3500) return 'full';
    const st = (t - stateT0) / 1000;   // the loops play a few rounds and then rest
    if (!reduce && ((STATES[state].cloudLoop && st < LOAD_PERIOD * 2) || (STATES[state].req && st < REQ_TIME))) return 'loop';
    return dirty ? 'once' : '';
  }
  function loop(t) {
    raf = 0;
    if (!active || failed || document.hidden) return;
    const n = needs(t);
    if (n === 'full' || (n === 'loop' && t - last >= 32)) { adapt(t); render(t); last = t; }
    if (n === 'once' || !n) { prevT = 0; if (n) render(t); dirty = false; return; }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && active && !failed) raf = requestAnimationFrame(loop); }

  function setState(name, {instant = false} = {}) {
    const S = STATES[name]; if (!S) return;
    const prev = state; state = name; stateT0 = performance.now();
    yaw = 0; pitch = 0;
    const dur = instant ? 0 : (prev === 'out' && name !== 'out') || (name === 'out' && prev !== 'out') ? 2.4 : 1.7;
    if (dur === 0 || reduce) { cam = {...S.cam, pos: [...S.cam.pos], tgt: [...S.cam.tgt]}; camTo = null; }
    else { camFrom = {pos: [...cam.pos], tgt: [...cam.tgt], fov: cam.fov}; camTo = S.cam; camT0 = performance.now(); camDur = dur; }
    const d = instant ? 0 : null;
    const goingIn = par.roof < 0.5 && S.par.roof > 0.5;
    tween('roof', S.par.roof, d ?? 1.4, 0);
    tween('cut', S.par.cut, d ?? 1.2, goingIn ? 0.3 : 0);
    tween('pull', S.par.pull, d ?? 1.0, S.pullDelay || 0.2);
    tween('lid', S.par.lid, d ?? 0.8, S.par.lid ? 0.6 : 0);
    tween('rooms', S.par.rooms, d ?? 0.9, S.par.rooms ? 1.0 : 0);
    tween('files', S.par.files, d ?? (S.par.files > par.files ? 1.8 : 0.5), S.par.files > par.files ? 0.6 : 0);
    tween('cloud', S.par.cloud, d ?? 0.6, 0);
    tween('focus', S.par.focus, d ?? 1.0, S.par.focus > par.focus ? 0.8 : 0);
    labelBox.innerHTML = '';
    labels = S.labels.map((L) => { const el = document.createElement('div'); el.className = 'lab' + (L.main ? ' main' : ''); el.innerHTML = `<i></i><b></b><span>${L.t}</span>`; labelBox.appendChild(el); return {...L, el}; });
    kick();
  }

  // drag to look around (small range, so nobody gets lost)
  canvas.addEventListener('pointerdown', (e) => { drag = {x: e.clientX, y: e.clientY, yaw, pitch}; canvas.setPointerCapture(e.pointerId); kick(); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; yaw = clamp(drag.yaw - (e.clientX - drag.x) * 0.005, -0.9, 0.9); pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.25, 0.3); });
  const end = () => { drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  addEventListener('resize', () => { dirty = true; kick(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); failed = true; onFail?.('lost'); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  return {
    setState,
    setActive(on) { active = on; if (on) { last = 0; dirty = true; kick(); } },
    setShift(px) { shiftPx = px; dirty = true; kick(); },
    isRunning: () => raf !== 0,
    stats: () => ({draws: W.O.length, scale, w: canvas.width, h: canvas.height}),
  };
}
