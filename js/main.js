// Renderer, post-processing, camera rig, step navigation, text panel and anchored labels.
// Two ways to show the city:
//   '3d'    renders everything live (fast PCs, phones);
//   'video' plays a pre-rendered video of the city and draws only the live layer (data on the move) over it, with the
//           buildings drawn into the depth buffer only, so the data still disappears behind walls (slow PCs).
// ?capture renders the background frame by frame for those videos (see _vendor_src/capture.mjs).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {buildWorld} from './world.js';
import {STEPS} from './steps.js';
import {initBGM} from './bgm.js';

const $ = (s) => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
const CAPTURE = Q.has('capture');
const FPS = 30, VW = 1920, VH = 1080; // the videos: frame rate and size
const pad = (n) => String(n).padStart(2, '0');

// ---------------------------------------------------------------- renderer
// the scene goes through post-processing, which has no multisampling, so the canvas needs no antialias buffer
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias: false, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE});
renderer.setPixelRatio(CAPTURE ? 1 : Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 1200);
camera.layers.enableAll();

async function loadFonts() {
  const list = ['500 20px "Zen Kaku Gothic New"', '700 20px "Zen Kaku Gothic New"', '400 20px "Shippori Mincho B1"', '600 20px "Shippori Mincho B1"', '700 20px "Shippori Mincho B1"',
    '500 20px "JetBrains Mono"', '700 20px "JetBrains Mono"', '800 20px "JetBrains Mono"'];
  await Promise.race([Promise.all(list.map((f) => document.fonts.load(f, 'あA'))), new Promise((r) => setTimeout(r, 5000))]);
}
await loadFonts();
const bar = $('#load-bar');
const world = await buildWorld(renderer, (p) => (bar.style.transform = `scaleX(${0.2 + 0.8 * p})`));

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(world.scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.45, 0.94);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------- camera rig
const rig = {pos: new THREE.Vector3(0, 60, 80), tgt: new THREE.Vector3(0, 0, 0), fov: 40, settle: 0, inside: null};
let tween = null, lastDur = 0;
const narrow = () => innerWidth / innerHeight < 1.2;
// on tall screens, widen the view (and step back when allowed) so the subject keeps its desktop-like width
function adapt(spec) {
  if (!narrow()) return spec;
  const a = innerWidth / innerHeight, fov = spec.fov ?? 40;
  const need = Math.tan((fov * Math.PI) / 360) * 1.65 / a;
  const tanMax = Math.tan(((spec.inside ? 78 : 68) * Math.PI) / 360);
  const use = Math.min(need, tanMax);
  const k = Math.min(need / use, spec.maxPull ?? (spec.inside ? 1.15 : 1.8));
  return {...spec, pos: spec.target.clone().add(spec.pos.clone().sub(spec.target).multiplyScalar(k)), fov: (2 * Math.atan(use) * 180) / Math.PI};
}
function flyTo(raw, instant) {
  const spec = adapt(raw);
  const from = {p: rig.pos.clone(), t: rig.tgt.clone(), f: rig.fov};
  const prevIn = rig.inside, nextIn = spec.inside || null;
  rig.inside = nextIn;
  // doorway waypoints when leaving or entering a building
  const way = [];
  if (prevIn && prevIn !== nextIn) way.push(...world.doorways[prevIn].slice().reverse().map((p) => world.at(prevIn, p.toArray())));
  if (nextIn && prevIn !== nextIn) way.push(...world.doorways[nextIn].map((p) => world.at(nextIn, p.toArray())));
  if (prevIn === 'dc' || nextIn === 'dc') world.setDoors(true);
  let curve, walk = way.length > 0 && !instant;
  if (walk) {
    curve = new THREE.CatmullRomCurve3([from.p, ...way, spec.pos.clone()], false, 'centripetal');
  } else {
    const dist = from.p.distanceTo(spec.pos);
    const mid = from.p.clone().lerp(spec.pos, 0.5);
    mid.y += Math.min(dist * 0.22, 12) * (spec.lift ?? 1);
    curve = new THREE.QuadraticBezierCurve3(from.p, mid, spec.pos.clone());
  }
  const len = curve.getLength();
  const dur = instant || (reduce && !CAPTURE) ? 0.01 : spec.dur ?? (walk ? clamp(2.4 + len * 0.035, 3.4, 5.6) : clamp(1.7 + len * 0.04, 2.0, 3.6));
  lastDur = dur;
  const o = {u: 0};
  tween?.kill();
  rig.settle = 0;
  const tgtEase = gsap.parseEase('power2.inOut');
  const ahead = new THREE.Vector3(), base = new THREE.Vector3();
  tween = gsap.to(o, {
    u: 1, duration: dur, ease: walk ? 'power1.inOut' : 'power3.inOut',
    onUpdate() {
      const u = o.u;
      if (walk) {
        curve.getPointAt(u, rig.pos);
        curve.getPointAt(Math.min(1, u + 0.06), ahead);
        if (u > 0.94) ahead.copy(spec.target);
        // look from the old target toward the path ahead, then settle on the new target
        base.lerpVectors(from.t, ahead, clamp(u / 0.18));
        rig.tgt.lerpVectors(base, spec.target, Math.pow(clamp((u - 0.62) / 0.38), 2));
      } else {
        curve.getPoint(u, rig.pos);
        rig.tgt.lerpVectors(from.t, spec.target, tgtEase(u));
      }
      rig.fov = from.f + ((spec.fov ?? 40) - from.f) * u;
    },
    onComplete() {
      if (nextIn !== 'dc') world.setDoors(false);
      gsap.to(rig, {settle: 1, duration: 1.4, ease: 'power1.inOut'});
    },
  });
}
const mouse = {x: 0, y: 0, sx: 0, sy: 0};
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

// ---------------------------------------------------------------- video mode
let mode = '3d';
const vid = {poses: null, clip: null, els: [...document.querySelectorAll('#bg video')], front: 0, token: 0, mediaT: 0, fresh: true, lastDraw: 0};
const depthOnly = new THREE.MeshBasicMaterial({colorWrite: false});
// the live layer: buildings into the depth buffer only (so data still disappears behind walls), then the live objects
class LivePass extends Pass {
  constructor() { super(); this.needsSwap = false; }
  render(r, _write, read) {
    const sc = world.scene, bg = sc.background;
    sc.background = null; r.setRenderTarget(read); r.setClearColor(0x000000, 0);
    camera.layers.set(3); sc.overrideMaterial = depthOnly; r.render(sc, camera);
    camera.layers.set(1); sc.overrideMaterial = null; r.autoClear = false; r.render(sc, camera);
    r.autoClear = true; camera.layers.enableAll(); sc.background = bg;
  }
}
// its own bloom; adding the glow leaves alpha alone, so the glow adds light over the video instead of covering it
const liveComposer = new EffectComposer(renderer);
const liveBloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.45, 0.94);
Object.assign(liveBloom.blendMaterial, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor});
[new LivePass(), liveBloom, new OutputPass()].forEach((p) => liveComposer.addPass(p));
// the 16:9 box the video covers the window with; the live canvas and the labels use the same box
function stage() {
  if (mode !== 'video') return {x: 0, y: 0, w: innerWidth, h: innerHeight};
  const w = Math.max(innerWidth, (innerHeight * VW) / VH), h = (w * VH) / VW;
  return {x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h};
}
function layout() {
  const s = stage();
  if (mode === 'video') {
    const css = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;right:auto;bottom:auto`;
    canvas.style.cssText = css; vid.els.forEach((el) => (el.style.cssText = css + (el === vid.clip?.el ? '' : ';visibility:hidden')));
    // the live layer is thin lines and dots: pixel ratio 1 leaves the GPU to the video decoder
    renderer.setPixelRatio(1); renderer.setSize(s.w, s.h, false); liveComposer.setPixelRatio(1); liveComposer.setSize(s.w, s.h); liveBloom.resolution.set(s.w, s.h);
  } else {
    canvas.style.cssText = '';
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); composer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth, innerHeight);
  }
  camera.aspect = s.w / s.h; camera.clearViewOffset(); camera.updateProjectionMatrix();
}
// camera of the video at time t of a clip (recorded frame by frame when the video was made)
function videoPose(step, kind, t) {
  const g = vid.poses.steps[step].go;
  const f = kind === 'go' ? clamp(t * FPS, 0, g.length - 1) : g.length - 1;
  const i = Math.floor(f), k = f - i, a = g[i], b = g[Math.min(i + 1, g.length - 1)];
  return a.map((v, j) => v + (b[j] - v) * k);
}
vid.els.forEach((el) => {
  if (!el.requestVideoFrameCallback) return;
  const cb = (_now, meta) => { if (vid.clip?.el === el) { vid.mediaT = meta.mediaTime; vid.fresh = true; } el.requestVideoFrameCallback(cb); };
  el.requestVideoFrameCallback(cb);
});
const clipSrc = (step, kind) => `assets/video/${kind}_${pad(step + 1)}.mp4`;
// show a clip: load it in the hidden element, swap when its first frame is on screen
async function playClip(step, kind, onShow) {
  const token = ++vid.token;
  const el = vid.els[1 - vid.front], src = clipSrc(step, kind);
  if (!el.src.endsWith(src)) el.src = src;
  el.loop = kind === 'loop'; el.onended = null;
  try { el.currentTime = 0; await el.play(); } catch (e) { if (token === vid.token) setMode('3d'); return; }
  await new Promise((r) => (el.requestVideoFrameCallback ? el.requestVideoFrameCallback(() => r()) : el.addEventListener('playing', r, {once: true})));
  if (token !== vid.token) { el.pause(); return; }
  onShow?.();
  const old = vid.els[vid.front];
  vid.front = 1 - vid.front; vid.clip = {step, kind, el}; vid.mediaT = el.currentTime;
  el.style.visibility = 'visible'; old.style.visibility = 'hidden'; old.pause();
  if (kind === 'go') {
    old.src = clipSrc(step, 'loop'); old.load(); // the loop is ready by the time the flight ends
    el.onended = () => { if (vid.clip?.el === el) playClip(step, 'loop'); };
  }
}
async function setMode(m) {
  if (m === mode || CAPTURE) return;
  if (m === 'video') {
    if (!vid.poses) { try { vid.poses = await (await fetch('assets/video/poses.json')).json(); } catch (e) { return; } }
    tween?.kill();
    const show = () => {
      mode = 'video'; document.body.classList.add('video');
      world.setLite(true); renderer.shadowMap.enabled = false; layout();
    };
    if (idx < 0) show(); else await playClip(idx, 'loop', show);
  } else {
    mode = '3d'; document.body.classList.remove('video');
    vid.token++; vid.els.forEach((el) => { el.pause(); el.style.visibility = 'hidden'; }); vid.clip = null;
    world.setLite(false); renderer.shadowMap.enabled = true; layout();
    if (idx >= 0) { rig.inside = null; flyTo(STEPS[idx].cam(world), true); }
  }
  modeBtn.textContent = mode === 'video' ? '3Dで表示' : '軽量表示';
}

// ---------------------------------------------------------------- UI
const panel = $('#panel'), kicker = $('#kicker'), title = $('#title'), body = $('#body');
const labelsEl = $('#labels'), overlayEl = $('#overlay');
const count = $('#count'), prog = $('#progress-fill'), ticks = $('#ticks');
const modeBtn = $('#mode');
STEPS.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'tick'; b.setAttribute('aria-label', `${i + 1}. ${s.title}`); b.title = s.title;
  b.addEventListener('click', () => go(i));
  ticks.appendChild(b);
});

let idx = -1, labels = [], panelTimer = null;
function go(i, instant = false) {
  i = clamp(i, 0, STEPS.length - 1);
  if (i === idx) return;
  const prev = idx;
  idx = i;
  const s = STEPS[i];
  world.setState(s.state || {});
  if (mode === 'video') {
    world.setDoors(s.cam(world).inside === 'dc');
    playClip(i, i === prev + 1 && !reduce ? 'go' : 'loop');
  } else flyTo(s.cam(world), instant);
  history.replaceState(null, '', `#${i + 1}`);
  // text panel: fade out, swap, reveal line by line
  panel.classList.remove('in'); panel.classList.add('out');
  clearTimeout(panelTimer);
  panelTimer = setTimeout(() => {
    kicker.textContent = s.kicker;
    title.textContent = s.title;
    body.innerHTML = s.body.map((t, k) => `<p style="--d:${0.25 + k * 0.14}s">${t}</p>`).join('');
    panel.classList.toggle('compact', !!s.compact);
    panel.classList.remove('out'); void panel.offsetWidth; panel.classList.add('in');
    if (narrow() && s.overlay) { body.insertAdjacentHTML('beforeend', `<div class="extra" style="--d:${0.25 + s.body.length * 0.14}s">${s.overlay}</div>`); overlayEl.innerHTML = ''; overlayEl.className = ''; }
    else { overlayEl.innerHTML = s.overlay || ''; overlayEl.className = (s.overlay ? 'show' : '') + (s.overlayPos ? ' ' + s.overlayPos : ''); }
    panel.scrollTop = 0;
  }, instant ? 0 : 380);
  // labels
  labelsEl.innerHTML = '';
  labels = (s.labels || []).map((l, k) => {
    const el = document.createElement('div');
    el.className = 'label';
    el.innerHTML = `<i></i><span><small>${l.s}</small>${l.t}</span>`;
    el.style.setProperty('--d', `${(l.delay ?? 1.4) + k * 0.15}s`);
    labelsEl.appendChild(el);
    return {el, a: l.a};
  });
  requestAnimationFrame(() => labels.forEach((l) => l.el.classList.add('in')));
  // nav
  count.innerHTML = `<b>${pad(i + 1)}</b> / ${pad(STEPS.length)}`;
  prog.style.transform = `scaleX(${(i + 1) / STEPS.length})`;
  [...ticks.children].forEach((t, k) => t.classList.toggle('on', k <= i));
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === STEPS.length - 1;
  $('#next').classList.toggle('pulse', i === 0);
}
$('#prev').addEventListener('click', () => go(idx - 1));
$('#next').addEventListener('click', () => go(idx + 1));
modeBtn.addEventListener('click', () => { watch.on = false; setMode(mode === 'video' ? '3d' : 'video'); });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(idx + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
});
let touchX = null;
addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), {passive: true});
addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if (Math.abs(dx) > 60 && !e.target.closest('#ui button')) go(idx + (dx < 0 ? 1 : -1));
});

// ---------------------------------------------------------------- drawing
const off = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
// 3D mode: the rig, a gentle drift and mouse parallax (drift is left out of the videos so their loops stay still)
function placeCamera(dt, t, still) {
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
  const d = rig.pos.distanceTo(rig.tgt);
  camera.position.copy(rig.pos);
  camera.lookAt(rig.tgt);
  if (!still) {
    right.setFromMatrixColumn(camera.matrix, 0); up.setFromMatrixColumn(camera.matrix, 1);
    const amp = reduce ? 0 : d * 0.018 * rig.settle;
    off.copy(right).multiplyScalar(Math.sin(t * 0.21) * amp + mouse.sx * d * 0.035)
      .add(tmp.copy(up).multiplyScalar(Math.sin(t * 0.17 + 1) * amp * 0.5 - mouse.sy * d * 0.02));
    camera.position.add(off);
    camera.lookAt(rig.tgt);
  }
  if (Math.abs(camera.fov - rig.fov) > 1e-3) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
  const wantOffset = !CAPTURE && innerWidth / innerHeight < 0.9;
  if (wantOffset !== !!camera.view?.enabled) { wantOffset ? camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.17, innerWidth, innerHeight) : camera.clearViewOffset(); }
}
// video mode: the camera follows the video, the live layer goes on the transparent canvas
function renderLive(dt) {
  const c = vid.clip;
  if (c) {
    const p = videoPose(c.step, c.kind, vid.mediaT);
    camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]);
    if (Math.abs(camera.fov - p[6]) > 1e-3) { camera.fov = p[6]; camera.updateProjectionMatrix(); }
  }
  liveComposer.render(dt);
}
function placeLabels() {
  const s = stage();
  for (const l of labels) {
    tmp.copy(world.anchors[l.a]()).project(camera);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    l.el.style.transform = `translate(${s.x + (tmp.x * 0.5 + 0.5) * s.w}px, ${s.y + (-tmp.y * 0.5 + 0.5) * s.h}px)`;
    l.el.style.visibility = vis ? 'visible' : 'hidden';
  }
}
const timer = new THREE.Timer();
// auto mode: frame times measured under the loader (the first frames compile shaders and are not counted)
const probe = {skip: 2, n: 0, sum: 0, done: true, finish: null};
// later in 3D mode: if a heavy step pulls the average below about 28 fps for 3 s, move to the video once
const watch = {on: false, times: []};
function frame() {
  timer.update(); const raw = timer.getDelta(), dt = Math.min(raw, 0.05), t = timer.getElapsed();
  if (!probe.done) {
    if (probe.skip > 0) probe.skip--;
    else { probe.n++; probe.sum += raw; const avg = probe.sum / probe.n; if ((probe.n >= 4 && avg > 1 / 25) || probe.n >= 30) probe.finish(avg); }
  }
  if (watch.on && mode === '3d' && document.visibilityState === 'visible') {
    watch.times.push(Math.min(raw, 0.25)); if (watch.times.length > 90) watch.times.shift(); // one stall (a shader compile, a hidden tab) cannot trip it alone
    const sum = watch.times.reduce((a, b) => a + b, 0);
    if (watch.times.length === 90 && sum / 90 > 1 / 28) { watch.on = false; setMode('video'); }
  }
  if (mode === 'video') {
    // draw the live layer once per new video frame, so it moves in step with the picture behind it (and costs half)
    const now = performance.now();
    if (vid.fresh || now - vid.lastDraw > 100) {
      const step = Math.min((now - vid.lastDraw) / 1000, 0.1);
      vid.fresh = false; vid.lastDraw = now;
      world.update(step); renderLive(step); placeLabels();
    }
  } else { world.update(dt); placeCamera(dt, t, false); composer.render(dt); placeLabels(); }
  requestAnimationFrame(frame);
}

addEventListener('resize', layout);

// ---------------------------------------------------------------- capture (frame by frame, for the videos)
if (CAPTURE) {
  gsap.ticker.remove(gsap.updateRoot);
  let vt = gsap.ticker.time;
  const step1 = () => { vt += 1 / FPS; gsap.updateRoot(vt); world.update(1 / FPS); };
  const kept = [];
  const mix = document.createElement('canvas'); mix.width = VW; mix.height = VH;
  const mx = mix.getContext('2d');
  camera.layers.disable(1); // the live layer is drawn over the video, not into it
  window.__cap = {
    // settle at the step before, start step i, and return the length of the camera move in seconds
    begin(i) {
      kept.forEach((b) => b.close()); kept.length = 0;
      if (i === 0) { idx = -1; rig.pos.set(0, 70, 95); rig.tgt.set(0, 0, 0); rig.fov = 40; rig.inside = null; }
      else if (idx !== i - 1) { go(i - 1, true); for (let k = 0; k < 8 * FPS; k++) step1(); }
      go(i);
      return lastDur;
    },
    // advance one frame and return it as JPEG; keep = remember it for the loop's crossfade, mixWith/alpha = blend a kept frame over it
    async frame({keep = false, mixWith = -1, alpha = 0} = {}) {
      step1(); placeCamera(1 / FPS, 0, true); composer.render(1 / FPS);
      if (keep) kept.push(await createImageBitmap(canvas));
      let out = canvas;
      if (mixWith >= 0) { mx.globalAlpha = 1; mx.drawImage(canvas, 0, 0); mx.globalAlpha = alpha; mx.drawImage(kept[mixWith], 0, 0); out = mix; }
      const r4 = (v) => Math.round(v * 1e4) / 1e4;
      return {img: out.toDataURL('image/jpeg', 0.93), pose: [...rig.pos.toArray(), ...rig.tgt.toArray(), rig.fov].map(r4)};
    },
  };
  document.body.classList.add('ready');
} else {
  // ---------------------------------------------------------------- start
  initBGM($('#bgm'));
  const startAt = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, STEPS.length - 1);
  rig.pos.set(0, 70, 95); rig.tgt.set(0, 0, 0); placeCamera(0, 0, true);
  const want = Q.get('mode');
  // integrated Intel graphics and software renderers cannot draw this city smoothly: go straight to the video
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const weak = /SwiftShader|llvmpipe|Basic Render|Intel(?!.*Arc)/i.test(gpu);
  if (want === 'video' || (!want && !narrow() && weak)) { await setMode('video'); frame(); }
  else if (!want && !narrow()) {
    // otherwise draw the 3D city under the loader for a moment; a PC that cannot keep about 40 fps gets the video
    const avg = await new Promise((r) => {
      probe.finish = (a) => { probe.done = true; r(a); }; probe.done = false;
      setTimeout(() => probe.finish(probe.n ? probe.sum / probe.n : Infinity), 2500);
      frame();
    });
    if (avg > 1 / 40) await setMode('video');
  } else frame();
  probe.done = true;
  watch.on = !want && !narrow() && mode === '3d';
  modeBtn.hidden = narrow();
  document.body.classList.add('ready');
  setTimeout(() => go(startAt), 300);
}
window.__go = go; // for automated screenshots
window.__mode = setMode;
