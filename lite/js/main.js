// Step navigation, text panel, and switching between the 2D pictures and the 3D data center.
import {STEPS, CHAPTERS} from './steps.js';
import {SCENES} from './scenes2d.js';
import {initBGM} from './bgm.js';

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const scene = $('#scene'), canvas = $('#gl'), labels = $('#labels');
let G = null, glTried = false, cur = -1, busy = 0;

async function ensureGL() {
  if (glTried) return G;
  glTried = true;
  try {
    const {createGL} = await import('./gl.js');
    // ?no3d shows the still 2D pictures that stand in when 3D is unavailable (for checking them)
    G = /[?&]no3d/.test(location.search) ? null : createGL(canvas, labels, {onLoad: meter, onFail: dropGL});
  } catch (e) { console.warn('3D off:', e); G = null; }
  if (G) { layout(); addEventListener('resize', layout); }
  return G;
}

// 3D lost (GPU reset) or far too slow: switch to the still pictures and redraw the current step with them
function dropGL(why) {
  console.warn('3D off:', why);
  G = null;
  document.body.classList.remove('three');
  labels.innerHTML = '';
  const i = cur; cur = -1; go(i);
}

// the cloud step's meter follows the 3D animation
let mv = null, mu = null;
function meter(n) {
  mv ??= $('#m-vis'); mu ??= $('#m-use');
  if (!mv || !mv.isConnected) { mv = $('#m-vis'); mu = $('#m-use'); if (!mv) return; }
  const v = (n - 3) / 21;
  mv.style.transform = `scaleX(${(0.12 + v * 0.88).toFixed(3)})`;
  mu.style.transform = `scaleX(${(n / 24).toFixed(3)})`;
}

// on wide screens the text panel covers the left, so the 3D view is centred on the free area to its right
function layout() {
  if (!G) return;
  const wide = matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches;
  const panel = $('#panel').getBoundingClientRect();
  G.setShift(wide ? (panel.right + 24) / 2 : 0);
}

// ---------------------------------------------------------------- progress
const ticks = $('#ticks');
ticks.innerHTML = CHAPTERS.map((c, i) => {
  const first = STEPS.findIndex((s) => s.chap === i), n = STEPS.filter((s) => s.chap === i).length;
  return `<button type="button" data-i="${first}" style="flex:${n}" title="${c}"><span>${c}</span></button>`;
}).join('');
ticks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(Number(b.dataset.i)); });

async function go(i) {
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  if (!Number.isFinite(i)) i = 0;
  if (i === cur) return;
  const s = STEPS[i], token = ++busy;
  cur = i;
  history.replaceState(null, '', `#${i + 1}`);
  // text
  const panel = $('#panel');
  panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter');
  $('#kicker').textContent = s.kicker;
  $('#title').textContent = s.title;
  $('#body').innerHTML = s.body.map((p) => `<p>${p}</p>`).join('');
  $('#extra').innerHTML = s.extra || '';
  panel.scrollTop = 0;
  $('#count').innerHTML = `<b>${pad(i + 1)}</b> / ${pad(STEPS.length)}`;
  $('#prev').disabled = i === 0; $('#next').disabled = i === STEPS.length - 1;
  $('#progress-fill').style.transform = `scaleX(${(i + 1) / STEPS.length})`;
  ticks.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === s.chap));
  sizeStage();
  // stage
  const is3D = !!s.gl;
  if (is3D) await ensureGL();
  if (token !== busy) return;
  const use3D = is3D && !!G;
  document.body.classList.toggle('three', use3D);
  if (G) { G.setActive(use3D); if (use3D) { layout(); G.setState(s.gl); } }
  if (!use3D) labels.innerHTML = '';
  const id = use3D ? s.scene : is3D ? `still_${s.gl}` : s.scene;
  scene.innerHTML = id ? SCENES[id]() : '';
  scene.className = id ? `on sc-${id}` : '';
  mv = mu = null;
  place();
}

// size the picture; on a small phone where it cannot fit at the smallest type, give it back the height taken for the text
function place() {
  if (fit()) return;
  if (narrow.matches && document.documentElement.style.getPropertyValue('--stage-h')) {
    document.documentElement.style.removeProperty('--stage-h'); moreHint();
    if (fit()) return;
  }
  shrink();
}
// last resort: scale the whole picture down as one image
function shrink() {
  const sc = scene.querySelector('.sc'); if (!sc) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of sc.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (!r.width) continue; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
  const f = Math.min(1, (scene.clientWidth * 0.98) / (x1 - x0), (scene.clientHeight * 0.96) / (y1 - y0));
  if (f < 1) sc.style.transform = `scale(${f.toFixed(3)})`;
}

// Phones: the picture sits above the text. When the text does not fit, the picture gives up height (down to 46 %);
// if it still does not fit, a hint at the bottom says the text continues.
const narrow = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
function sizeStage() {
  const root = document.documentElement.style, panel = $('#panel');
  root.removeProperty('--stage-h');
  if (narrow.matches) {
    const over = panel.scrollHeight - panel.clientHeight;
    if (over > 0) root.setProperty('--stage-h', `${Math.max(innerHeight * 0.46, innerHeight * 0.54 - over - 8)}px`);
  }
  moreHint();
}
function moreHint() { const p = $('#panel'); p.classList.toggle('more', p.scrollHeight - p.clientHeight - p.scrollTop > 24); }
$('#panel').addEventListener('scroll', moreHint, {passive: true});

// 2D pictures grow or shrink to fill the free area (the parts are sized in em, so one font size scales the whole picture)
function fit() {
  scene.classList.toggle('port', scene.clientWidth <= scene.clientHeight);   // portrait layouts (instead of container queries)
  const sc = scene.querySelector('.sc');
  if (!sc || sc.classList.contains('meter')) return true;
  sc.style.transform = '';
  const W = scene.clientWidth, H = scene.clientHeight;
  const boxes = sc.querySelectorAll('.zone, .zb, .engine, .cb code, .lines p, .hall, .card, .col, .part, .cell, .win, .admin, .search');
  // the largest size at which the picture stays inside the area and no box overflows its own content
  const fits = (fs) => {
    sc.style.fontSize = `${fs}px`;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const c of sc.children) { const r = c.getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }
    if (x1 - x0 > W * 0.98 || y1 - y0 > H * 0.94 || sc.scrollWidth > W + 1) return false;
    for (const b of boxes) if (b.scrollWidth > b.clientWidth + 1) return false;
    return true;
  };
  let lo = 10, hi = 28;
  for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
  return fits(lo);
}
let rz = 0;
addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { sizeStage(); place(); }); });

$('#next').addEventListener('click', () => go(cur + 1));
$('#prev').addEventListener('click', () => go(cur - 1));
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); go(cur + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
});
// swipe on the text panel (the 3D view keeps its own drag)
let sx = null;
$('#panel').addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, {passive: true});
$('#panel').addEventListener('touchend', (e) => {
  if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
  if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1));
});

initBGM($('#bgm'));
window.__go = go;
window.__gl = () => ({on: !!G, running: !!G?.isRunning()});   // for the review scripts
go(Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1));
// warm up the 3D part while the visitor reads, so the data-center chapter opens without a pause
(window.requestIdleCallback || setTimeout)(() => ensureGL(), {timeout: 4000});
