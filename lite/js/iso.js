// Voxel pictures drawn as isometric SVG (no WebGL): the 2D scenes use these so they share the look of the 3D chapter.
// A box is [x, y, z, w, d, h, color, faces?]: x runs to the lower right, y to the lower left, z up.
// faces = {top, fx, fy} overrides the color of one visible face (fy faces the lower left, fx the lower right).
// Boxes are painted in the order given, so list them back to front.
const C = Math.cos(Math.PI / 6);

function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export function shade(hex, k) {
  const [r, g, b] = rgb(hex).map((v) => Math.round(Math.min(255, v * k)));
  return `rgb(${r},${g},${b})`;
}

export function iso(boxes, {u = 10, pad = 4, cls = '', title = ''} = {}) {
  const P = (x, y, z) => [(x - y) * C * u, (x + y) * 0.5 * u - z * u];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, out = '';
  const poly = (pts, fill, extra = '') => {
    const s = pts.map(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
    out += `<polygon points="${s}" fill="${fill}"${extra}/>`;
  };
  for (const [x, y, z, w, d, h, col, f = {}] of boxes) {
    const edge = ` stroke="${shade(col, 0.42)}" stroke-width="${(u * 0.05).toFixed(2)}" stroke-linejoin="round"`;
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], f.top || shade(col, 1.06), edge);
    poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], f.fx || shade(col, 0.62), edge);
    poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], f.fy || shade(col, 0.82), edge);
  }
  const vb = [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2].map((v) => v.toFixed(1)).join(' ');
  return `<svg class="iso ${cls}" viewBox="${vb}" role="img" aria-label="${title}">${out}</svg>`;
}

// ---------------------------------------------------------------- the pictures
const WALL = '#d9d4c8', ROOF = '#b8664f', LIGHT = '#ffd98a', DARK = '#2b3340', GREY = '#c9cfd8', TEAL = '#58c9d6';

export const ICON = {
  house: () => iso([
    [0, 0, 0, 6, 6, 4, WALL],
    [3.6, 6, 0, 1.4, 0.15, 2.4, '#7a5a44'],
    [0.8, 6, 1.4, 1.8, 0.15, 1.4, LIGHT],
    [6, 1.2, 1.4, 0.15, 1.8, 1.4, LIGHT],
    [-0.4, -0.4, 4, 6.8, 6.8, 0.7, ROOF],
    [0.4, -0.4, 4.7, 5.2, 6.8, 0.7, ROOF],
    [1.2, -0.4, 5.4, 3.6, 6.8, 0.7, ROOF],
    [2.0, -0.4, 6.1, 2.0, 6.8, 0.7, ROOF],
  ], {title: '家'}),
  pc: () => iso([
    [0, 0, 0, 5, 3, 0.4, '#8b96a6'],
    [2, 1, 0.4, 1, 0.6, 1.4, '#8b96a6'],
    [0, 1.2, 1.6, 5, 0.4, 3.2, DARK, {fy: '#1d2a3a'}],
    [0.4, 1.6, 2.0, 4.2, 0.05, 2.4, '#3d6e8f', {fy: '#5aa7d6'}],
  ], {title: 'パソコン'}),
  router: () => iso([
    [0.5, 0, 1.2, 0.3, 0.3, 2.4, DARK],
    [3.2, 0, 1.2, 0.3, 0.3, 2.4, DARK],
    [0, 0, 0, 4, 2.6, 1.2, '#3a4352'],
    [0.6, 2.6, 0.4, 0.4, 0.05, 0.4, '#7ed69a', {fy: '#7ed69a'}],
    [1.4, 2.6, 0.4, 0.4, 0.05, 0.4, '#7ed69a', {fy: '#7ed69a'}],
  ], {title: 'ルーター'}),
  phone: (scr = '#9fc2ff') => iso([
    [0, 0, 0, 2.2, 0.35, 4, DARK],
    [0.2, 0.35, 0.3, 1.8, 0.04, 3.4, scr, {fy: scr}],
  ], {title: 'スマホ'}),
  dc: () => {
    const b = [[0, 0, 0, 11, 7, 5, GREY]];
    for (let i = 0; i < 4; i++) b.push([0.8 + i * 2.6, 7, 1.2, 1.8, 0.12, 0.5, '#2c6b75', {fy: '#58c9d6'}], [0.8 + i * 2.6, 7, 3.0, 1.8, 0.12, 0.5, '#2c6b75', {fy: '#58c9d6'}]);
    for (let i = 0; i < 2; i++) b.push([11, 1 + i * 3, 1.2, 0.12, 2, 0.5, '#2c6b75', {fx: '#3a9aa6'}], [11, 1 + i * 3, 3.0, 0.12, 2, 0.5, '#2c6b75', {fx: '#3a9aa6'}]);
    b.push([1.5, 1.5, 5, 2.2, 2.2, 1, '#8b96a6'], [5, 1.5, 5, 2.2, 2.2, 1, '#8b96a6']);
    return iso(b, {title: 'データセンター'});
  },
  server: (lit = TEAL) => {
    const b = [[0, 0, 0, 2.6, 2.6, 6, DARK]];
    for (let i = 0; i < 6; i++) b.push([0.2, 2.6, 0.4 + i * 0.92, 2.2, 0.1, 0.7, '#3a4352', {fy: '#465163'}], [0.4, 2.7, 0.65 + i * 0.92, 0.25, 0.03, 0.2, lit, {fy: lit}]);
    return iso(b, {title: 'サーバー'});
  },
  files: () => iso([
    [0, 0, 0, 3, 4, 0.35, '#f2994a'],
    [0.5, -0.5, 0.35, 3, 4, 0.35, '#6ea8fe'],
    [1.0, -1.0, 0.7, 3, 4, 0.35, '#c39bff'],
  ], {title: 'ファイル'}),
  block: (col) => iso([[0, 0, 0, 2, 2, 2, col]], {title: ''}),
};
