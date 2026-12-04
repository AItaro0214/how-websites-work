// Renderer, post-processing, camera rig, step navigation, text panel and anchored labels.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildWorld} from './world.js';
import {STEPS} from './steps.js';

const $ = (s) => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- renderer
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 1200);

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
let tween = null;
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
  const dur = instant || reduce ? 0.01 : spec.dur ?? (walk ? clamp(2.4 + len * 0.035, 3.4, 5.6) : clamp(1.7 + len * 0.04, 2.0, 3.6));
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

// ---------------------------------------------------------------- UI
const panel = $('#panel'), kicker = $('#kicker'), title = $('#title'), body = $('#body');
const labelsEl = $('#labels'), overlayEl = $('#overlay');
const count = $('#count'), prog = $('#progress-fill'), ticks = $('#ticks');
STEPS.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'tick'; b.setAttribute('aria-label', `${i + 1}. ${s.title}`); b.title = s.title;
  b.addEventListener('click', () => go(i));
  ticks.appendChild(b);
});

let idx = -1, labels = [], stepStart = 0, panelTimer = null;
function go(i, instant = false) {
  i = clamp(i, 0, STEPS.length - 1);
  if (i === idx) return;
  idx = i;
  const s = STEPS[i];
  world.setState(s.state || {});
  flyTo(s.cam(world), instant);
  stepStart = performance.now();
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
  count.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> / ${String(STEPS.length).padStart(2, '0')}`;
  prog.style.transform = `scaleX(${(i + 1) / STEPS.length})`;
  [...ticks.children].forEach((t, k) => t.classList.toggle('on', k <= i));
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === STEPS.length - 1;
  $('#next').classList.toggle('pulse', i === 0);
}
$('#prev').addEventListener('click', () => go(idx - 1));
$('#next').addEventListener('click', () => go(idx + 1));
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

// ---------------------------------------------------------------- loop
const timer = new THREE.Timer();
const off = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
function frame() {
  timer.update(); const dt = Math.min(timer.getDelta(), 0.05), t = timer.getElapsed();
  world.update(dt);
  // gentle drift + mouse parallax, scaled by how far we look
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
  const d = rig.pos.distanceTo(rig.tgt);
  camera.position.copy(rig.pos);
  camera.lookAt(rig.tgt);
  right.setFromMatrixColumn(camera.matrix, 0); up.setFromMatrixColumn(camera.matrix, 1);
  const amp = reduce ? 0 : d * 0.018 * rig.settle;
  off.copy(right).multiplyScalar(Math.sin(t * 0.21) * amp + mouse.sx * d * 0.035)
    .add(tmp.copy(up).multiplyScalar(Math.sin(t * 0.17 + 1) * amp * 0.5 - mouse.sy * d * 0.02));
  camera.position.add(off);
  camera.lookAt(rig.tgt);
  if (Math.abs(camera.fov - rig.fov) > 1e-3) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
  const wantOffset = innerWidth / innerHeight < 0.9;
  if (wantOffset !== !!camera.view?.enabled) { wantOffset ? camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.17, innerWidth, innerHeight) : camera.clearViewOffset(); }
  composer.render(dt);
  // anchored labels
  for (const l of labels) {
    tmp.copy(world.anchors[l.a]()).project(camera);
    const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    l.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`;
    l.el.style.visibility = vis ? 'visible' : 'hidden';
  }
  requestAnimationFrame(frame);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.clearViewOffset(); camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth, innerHeight);
});

// ---------------------------------------------------------------- start
const startAt = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, STEPS.length - 1);
rig.pos.set(0, 70, 95); rig.tgt.set(0, 0, 0);
frame();
document.body.classList.add('ready');
setTimeout(() => go(startAt), 300);
window.__go = go; // for automated screenshots
