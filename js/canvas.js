// 2D drawings that become textures in the 3D world (monitor, layers, signboard, tool panels, cards).
// Every draw function is a pure function of its arguments (mostly a time `t` in seconds), so a step can be replayed.

export const FONT = {
  sans: '"Zen Kaku Gothic New", "Hiragino Sans", "Yu Gothic", sans-serif',
  serif: '"Shippori Mincho B1", "Hiragino Mincho ProN", "Yu Mincho", serif',
  mono: '"JetBrains Mono", "Consolas", monospace',
};
export const COL = {cyan: '#5ff3ff', gold: '#ffcf7a', goldDeep: '#d9b46a', ink: '#e9eef5', dim: '#7f8ba0', red: '#ff5a6a', green: '#64ffb4', bg: '#070a10'};

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function glowText(ctx, s, x, y, col, blur = 18) {
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = blur; ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}

// ---------------------------------------------------------------- monitor: editor (left) + live preview (right)
const SRC = [
  ['<!-- HTML：骨組み -->', 'c'],
  ['<header>', 't'], ['  <h1>MY SHOP</h1>', 't'], ['  <button>予約する</button>', 't'], ['</header>', 't'],
  ['', ''],
  ['/* CSS：見た目 */', 'c'],
  ['h1 { color: #d9b46a; }', 's'], ['button { border-radius: 99px; }', 's'],
  ['', ''],
  ['// JavaScript：動き・機能', 'c'],
  ['button.onclick = () => {', 'j'], ['  openReserve();', 'j'], ['};', 'j'],
];
const SYN = {c: '#6f7d93', t: '#8fd3ff', s: '#ffcf7a', j: '#9dffcf', '': '#fff'};

export function drawEditorPreview(ctx, W, H, t) {
  const chars = Math.max(0, (t - 0.6) * 34);
  ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, W, H);
  // editor
  const ex = 0, ew = W * 0.5;
  ctx.fillStyle = '#0a0f17'; ctx.fillRect(ex, 0, ew, H);
  ctx.fillStyle = '#121a26'; ctx.fillRect(ex, 0, ew, 54);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(28 + i * 26, 27, 8, 0, 7); ctx.fill(); });
  ctx.font = `500 22px ${FONT.mono}`; ctx.fillStyle = COL.dim; ctx.fillText('index.html', 120, 35);
  ctx.font = `500 25px ${FONT.mono}`;
  let left = chars, y = 104;
  let lastX = 70, lastY = 104;
  SRC.forEach(([s, k], i) => {
    ctx.fillStyle = '#3a4558'; ctx.fillText(String(i + 1).padStart(2, ' '), 18, y);
    const n = Math.floor(clamp(left, 0, s.length));
    if (n > 0 || left > 0) {
      ctx.fillStyle = SYN[k]; ctx.fillText(s.slice(0, n), 70, y);
      if (left > 0 && left <= s.length + 1) { lastX = 70 + ctx.measureText(s.slice(0, n)).width; lastY = y; }
    }
    left -= s.length + 1;
    y += 50;
  });
  if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = COL.cyan; ctx.fillRect(lastX + 2, lastY - 22, 3, 28); }
  // progress through the three languages, from what has been typed
  const total = SRC.reduce((a, [s]) => a + s.length + 1, 0);
  const done = (i) => chars >= SRC.slice(0, i).reduce((a, [s]) => a + s.length + 1, 0);
  const html = done(5), css = done(9), js = done(14);
  // preview
  const px = ew + 40, pw = W - ew - 80, py = 70, ph = H - 140;
  ctx.fillStyle = '#0d1219'; rr(ctx, px - 16, py - 50, pw + 32, ph + 66, 18); ctx.fill();
  ctx.fillStyle = '#18202c'; rr(ctx, px + 70, py - 36, pw - 140, 26, 13); ctx.fill();
  ctx.font = `400 16px ${FONT.mono}`; ctx.fillStyle = COL.dim; ctx.fillText('https://example.com', px + 90, py - 17);
  ctx.fillStyle = css ? '#0f141c' : '#ffffff'; ctx.fillRect(px, py, pw, ph);
  if (html) {
    ctx.fillStyle = css ? '#151c27' : '#ffffff'; ctx.fillRect(px, py, pw, 110);
    if (!css) { ctx.strokeStyle = '#9aa'; ctx.setLineDash([6, 5]); ctx.strokeRect(px + 10, py + 10, pw - 20, 90); ctx.setLineDash([]); }
    ctx.font = css ? `600 48px ${FONT.serif}` : `400 34px Times New Roman, serif`;
    ctx.fillStyle = css ? COL.goldDeep : '#000'; ctx.fillText('MY SHOP', px + 34, py + 72);
    // button
    const bx = px + pw - 230, by = py + 30, bw = 190, bh = 54;
    const pulse = js ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
    if (css) {
      ctx.save(); ctx.shadowColor = COL.cyan; ctx.shadowBlur = 30 * pulse;
      ctx.fillStyle = '#1f3b4d'; rr(ctx, bx, by, bw, bh, 27); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = `700 24px ${FONT.sans}`; ctx.fillText('予約する', bx + 47, by + 36);
    } else {
      ctx.fillStyle = '#eee'; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = '#777'; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#000'; ctx.font = `400 22px ${FONT.sans}`; ctx.fillText('予約する', bx + 50, by + 35);
    }
    // body blocks
    for (let i = 0; i < 3; i++) {
      const yy = py + 150 + i * 120;
      if (css) {
        ctx.fillStyle = ['#2a2216', '#122431', '#1a1a2a'][i]; rr(ctx, px + 30, yy, pw - 60, 96, 14); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(px + 60, yy + 28, (pw - 200) * (0.7 - i * 0.12), 12); ctx.fillRect(px + 60, yy + 54, (pw - 200) * 0.45, 10);
      } else {
        ctx.strokeStyle = '#bbb'; ctx.strokeRect(px + 30, yy, pw - 60, 96);
      }
    }
    if (js) {
      // a reservation popup slides in and out, to show "function"
      const k = (t % 4) / 4, u = ease(clamp(k * 4)) * (1 - ease(clamp((k - 0.7) * 4)));
      ctx.save(); ctx.globalAlpha = u;
      ctx.fillStyle = 'rgba(7,10,16,0.88)'; rr(ctx, px + pw * 0.2, py + ph * 0.32 + (1 - u) * 30, pw * 0.6, 170, 18); ctx.fill();
      ctx.strokeStyle = COL.cyan; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = COL.ink; ctx.font = `700 28px ${FONT.sans}`; ctx.fillText('ご予約フォーム', px + pw * 0.2 + 34, py + ph * 0.32 + 58 + (1 - u) * 30);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(px + pw * 0.2 + 34, py + ph * 0.32 + 90 + (1 - u) * 30, pw * 0.6 - 68, 40);
      ctx.restore();
    }
  }
  // language badges under the preview
  [['HTML', '骨組み', html], ['CSS', '見た目', css], ['JavaScript', '動き・機能', js]].forEach(([a, b, on], i) => {
    const x = px + i * (pw / 3), y = H - 44;
    ctx.globalAlpha = on ? 1 : 0.25;
    ctx.font = `700 22px ${FONT.mono}`; ctx.fillStyle = on ? COL.cyan : COL.dim; ctx.fillText(a, x, y);
    ctx.font = `500 20px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText(b, x + ctx.measureText(a).width + 60, y);
    ctx.globalAlpha = 1;
  });
  return total;
}

// ---------------------------------------------------------------- monitor: big code being executed line by line
const EXEC = [
  ['// 合計を計算する', 'c', -1], ['let total = 1200 * 3;', 'j', 0],
  ['// 画面に表示する', 'c', -1], ['price.textContent = total + "円";', 'j', 1],
  ['// 注文を保存する', 'c', -1], ['saveOrder({ total });', 'j', 2],
];
export function drawExec(ctx, W, H, t) {
  ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, W, H);
  const step = Math.floor(clamp((t - 1.2) / 1.6, 0, 3.999)); // 0..3 : which statement is running
  ctx.font = `500 40px ${FONT.mono}`;
  EXEC.forEach(([s, k, n], i) => {
    const y = 130 + i * 112;
    const active = n === step && step < 3, ran = n >= 0 && n < step;
    if (active) { ctx.fillStyle = 'rgba(95,243,255,0.10)'; ctx.fillRect(30, y - 56, W * 0.66, 80); ctx.fillStyle = COL.cyan; ctx.fillRect(30, y - 56, 6, 80); }
    ctx.fillStyle = k === 'c' ? '#6f7d93' : active ? '#ffffff' : ran ? '#9dffcf' : '#5d6b80';
    ctx.fillText(s, 60, y);
  });
  // results column
  const R = [['計算', '3600'], ['表示', '3600円'], ['保存', '注文 #1024']];
  R.forEach(([a, b], i) => {
    const on = step > i || (step === i && (t - 1.2) % 1.6 > 0.9);
    const x = W * 0.72, y = 70 + i * 230;
    ctx.globalAlpha = on ? 1 : 0.18;
    ctx.strokeStyle = on ? COL.gold : '#334'; ctx.lineWidth = 3; rr(ctx, x, y, W * 0.25, 190, 20); ctx.stroke();
    ctx.font = `700 34px ${FONT.sans}`; ctx.fillStyle = COL.gold; ctx.fillText(a, x + 32, y + 64);
    ctx.font = `600 44px ${FONT.mono}`; ctx.fillStyle = COL.ink; ctx.fillText(b, x + 32, y + 140);
    ctx.globalAlpha = 1;
  });
}

// ---------------------------------------------------------------- monitor: "now public" status
export function drawPublic(ctx, W, H, t, danger) {
  ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, W, H);
  const col = danger ? COL.red : COL.cyan;
  ctx.font = `700 64px ${FONT.sans}`; glowText(ctx, danger ? '不正なアクセスを検知' : '自宅PCを公開中', 80, 190, col, 30);
  ctx.font = `500 30px ${FONT.mono}`; ctx.fillStyle = COL.dim;
  const n = danger ? Math.floor(t * 37) % 1000 + 120 : Math.floor(t * 3) + 1;
  ctx.fillText(`接続: ${n} 件 / 公開ポート: 80, 443`, 84, 260);
  for (let i = 0; i < 9; i++) {
    const y = 340 + i * 58, k = (t * (danger ? 3 : 0.8) + i * 0.37) % 1;
    ctx.fillStyle = danger && i % 2 ? 'rgba(255,90,106,0.75)' : 'rgba(127,139,160,0.6)';
    const ip = `${(i * 37 + 41) % 223}.${(i * 91 + 7) % 255}.x.x`;
    ctx.fillText(`${danger ? (i % 2 ? 'BLOCK' : 'ALLOW') : 'GET  '}  ${ip}  ${'█'.repeat(Math.floor(k * 18))}`, 84, y);
  }
}

// ---------------------------------------------------------------- exploded layers in front of the monitor
export function drawLayer(ctx, W, H, kind) {
  ctx.clearRect(0, 0, W, H);
  const col = {html: COL.cyan, css: COL.gold, js: COL.green}[kind];
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = 0.9; rr(ctx, 6, 6, W - 12, H - 12, 18); ctx.stroke();
  ctx.fillStyle = col + '14'; ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = 3;
  if (kind === 'html') {
    ctx.setLineDash([10, 8]); ctx.strokeStyle = col;
    [[40, 100, W - 80, 80], [40, 200, W - 80, 60], [40, 280, W - 80, 50], [40, 350, (W - 100) / 2, 80], [W / 2 + 10, 350, (W - 100) / 2, 80]].forEach(([x, y, w, h]) => ctx.strokeRect(x, y, w, h));
    ctx.setLineDash([]);
  } else if (kind === 'css') {
    ['#d9b46a', '#1f3b4d', '#2a2216', '#122431', '#ffffff'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(90 + i * 120, 180, 42, 0, 7); ctx.fill(); });
    ctx.font = `600 64px ${FONT.serif}`; ctx.fillStyle = COL.goldDeep; ctx.fillText('Aa あ', 60, 360);
  } else {
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(W / 2, H / 2 + 20, 110, -0.4, 4.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2 + 95, H / 2 - 50); ctx.lineTo(W / 2 + 108, H / 2 - 16); ctx.lineTo(W / 2 + 70, H / 2 - 22); ctx.stroke();
    ctx.font = `600 44px ${FONT.mono}`; ctx.fillStyle = col; ctx.fillText('onclick', 60, 150);
  }
  // label in the top-left corner, on a dark tab, so stacked layers never cover each other's names
  const name = kind === 'js' ? 'JavaScript' : kind.toUpperCase(), label = {html: '骨組み・文章', css: '色・形・配置', js: '動き・機能'}[kind];
  ctx.font = `800 40px ${FONT.mono}`; const nw = ctx.measureText(name).width;
  ctx.font = `700 32px ${FONT.sans}`; const lw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(5,8,13,0.85)'; rr(ctx, 6, 6, nw + lw + 90, 70, 18); ctx.fill();
  ctx.font = `800 40px ${FONT.mono}`; glowText(ctx, name, 30, 56, col, 12);
  ctx.font = `700 32px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText(label, 30 + nw + 30, 54);
}

// ---------------------------------------------------------------- back end panel (behind the screen)
export function drawBackend(ctx, W, H, t) {
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = COL.gold; ctx.lineWidth = 3; ctx.globalAlpha = 0.85; rr(ctx, 6, 6, W - 12, H - 12, 22); ctx.stroke();
  ctx.fillStyle = 'rgba(255,207,122,0.07)'; ctx.fill(); ctx.globalAlpha = 1;
  ctx.font = `700 46px ${FONT.sans}`; glowText(ctx, '裏側の処理（バックエンド）', 40, 74, COL.gold, 14);
  // rotating rings = processing
  const cx = 170, cy = H / 2 + 40;
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = `rgba(255,207,122,${0.9 - k * 0.25})`; ctx.lineWidth = 6 - k;
    ctx.beginPath(); ctx.arc(cx, cy, 50 + k * 30, t * (1.2 - k * 0.5) + k, t * (1.2 - k * 0.5) + k + 4.2); ctx.stroke();
  }
  const jobs = ['お問い合わせを受け付ける', '会員かどうか確かめる', '予約の空きを数える'];
  jobs.forEach((j, i) => {
    const y = 170 + i * 92, on = Math.floor(t / 1.1) % 3 === i;
    ctx.fillStyle = on ? 'rgba(255,207,122,0.18)' : 'rgba(255,255,255,0.04)'; rr(ctx, 330, y - 50, W - 380, 70, 14); ctx.fill();
    ctx.font = `600 34px ${FONT.sans}`; ctx.fillStyle = on ? COL.ink : COL.dim; ctx.fillText(j, 360, y - 4);
    if (on) { ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.arc(W - 90, y - 15, 9, 0, 7); ctx.fill(); }
  });
  ctx.font = `500 26px ${FONT.sans}`; ctx.fillStyle = COL.dim; ctx.fillText('処理の例', 330, H - 26);
}

// ---------------------------------------------------------------- signboard (domain)
export function drawSign(ctx, W, H, t, text, mode) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1017'); g.addColorStop(1, '#07090d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,207,122,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(24, 24, W - 48, H - 48);
  const n = mode === 'off' ? 0 : Math.floor(clamp((t - 0.6) * 9, 0, text.length));
  ctx.font = `600 ${Math.round(H * 0.2)}px ${FONT.mono}`;
  const tw = ctx.measureText(text).width, x = (W - tw) / 2, y = H * 0.56;
  glowText(ctx, text.slice(0, n), x, y, COL.gold, 26);
  if (n < text.length && mode !== 'off' && Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = COL.gold; ctx.fillRect(x + ctx.measureText(text.slice(0, n)).width + 6, y - H * 0.16, 5, H * 0.19); }
  ctx.font = `500 ${Math.round(H * 0.075)}px ${FONT.sans}`; ctx.fillStyle = COL.dim;
  const sub = mode === 'plate' ? 'ここが、わたしの事務所の表札であり連絡先です' : '独自ドメイン（例）';
  ctx.fillText(sub, (W - ctx.measureText(sub).width) / 2, H * 0.8);
  if (mode === 'plate' && t > 2.2) {
    const u = ease((t - 2.2) / 0.6);
    ctx.save(); ctx.globalAlpha = u; ctx.translate(W - 170, 140); ctx.rotate(-0.18);
    ctx.strokeStyle = COL.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 84, 0, 7); ctx.stroke();
    ctx.font = `800 40px ${FONT.sans}`; ctx.fillStyle = COL.red; ctx.fillText('先着順', -62, 14); ctx.restore();
  }
}

// ---------------------------------------------------------------- file cards (index.html / style.css / script.js)
export function drawFile(ctx, W, H, name, col) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(8,12,18,0.9)'; rr(ctx, 4, 4, W - 8, H - 8, 16); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = col; ctx.fillRect(26, 30, 46, 58); ctx.fillStyle = '#070a10'; ctx.fillRect(34, 44, 30, 4); ctx.fillRect(34, 56, 30, 4); ctx.fillRect(34, 68, 20, 4);
  ctx.font = `700 40px ${FONT.mono}`; glowText(ctx, name, 92, 76, col, 10);
}

// ---------------------------------------------------------------- lock and device glyphs (sprites)
export function drawLock(ctx, W, H, col) {
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = col; ctx.lineWidth = W * 0.07; ctx.shadowColor = col; ctx.shadowBlur = W * 0.15;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.42, W * 0.2, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = col; rr(ctx, W * 0.22, H * 0.42, W * 0.56, H * 0.4, W * 0.06); ctx.fill();
}
export function drawDevice(ctx, W, H, col, kind) {
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = col; ctx.lineWidth = W * 0.06; ctx.shadowColor = col; ctx.shadowBlur = W * 0.2;
  if (kind === 0) { rr(ctx, W * 0.32, H * 0.18, W * 0.36, H * 0.64, W * 0.06); ctx.stroke(); }
  else { rr(ctx, W * 0.2, H * 0.28, W * 0.6, H * 0.38, W * 0.04); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.1, H * 0.74); ctx.lineTo(W * 0.9, H * 0.74); ctx.stroke(); }
}
export function drawGlow(ctx, W, H, col) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
  g.addColorStop(0, col); g.addColorStop(0.35, col + '55'); g.addColorStop(1, col + '00');
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- site-builder panels
export function drawWP(ctx, W, H, t) {
  ctx.fillStyle = '#0b0f16'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#121925'; ctx.fillRect(0, 0, 230, H);
  ctx.font = `700 30px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText('管理画面', 34, 64);
  ['投稿', '固定ページ', 'メディア', 'プラグイン', '設定'].forEach((s, i) => { ctx.font = `500 26px ${FONT.sans}`; ctx.fillStyle = i === 1 ? COL.cyan : COL.dim; ctx.fillText(s, 34, 140 + i * 58); });
  // editor blocks
  const bx = 280;
  ctx.font = `700 38px ${FONT.serif}`; ctx.fillStyle = COL.ink; ctx.fillText('トップページを編集', bx, 74);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 1 ? 'rgba(95,243,255,0.10)' : 'rgba(255,255,255,0.05)'; rr(ctx, bx, 110 + i * 110, W - bx - 40, 90, 12); ctx.fill(); }
  // a hand-moved cursor drags text, by hand
  const k = (t % 3.2) / 3.2, cx = bx + 120 + Math.sin(k * 6.28) * 140 + k * 200, cy = 250 + Math.cos(k * 6.28) * 40;
  ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 26, cy + 30); ctx.lineTo(cx + 12, cy + 30); ctx.lineTo(cx + 18, cy + 46); ctx.lineTo(cx + 10, cy + 48); ctx.lineTo(cx + 4, cy + 32); ctx.lineTo(cx - 6, cy + 40); ctx.closePath(); ctx.fill();
  ctx.font = `600 26px ${FONT.sans}`; ctx.fillStyle = COL.gold; ctx.fillText('手作業で一つずつ更新', bx, H - 40);
  // PHP badge
  ctx.fillStyle = 'rgba(122,134,184,0.25)'; rr(ctx, W - 210, 30, 170, 60, 30); ctx.fill();
  ctx.font = `800 32px ${FONT.mono}`; ctx.fillStyle = '#aab4ff'; ctx.fillText('PHP', W - 160, 72);
}
export function drawWix(ctx, W, H, t) {
  ctx.fillStyle = '#0b0f16'; ctx.fillRect(0, 0, W, H);
  ctx.font = `700 34px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText('ドラッグで作るエディター', 40, 64);
  // blocks snapping into place
  const slots = [[40, 110, 620, 120], [40, 250, 300, 200], [360, 250, 300, 200]];
  slots.forEach(([x, y, w, h], i) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.setLineDash([8, 6]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
    const k = clamp(((t - i * 0.9) % 3.6) / 1.2);
    const u = ease(k), ox = (1 - u) * (W - x), oy = (1 - u) * -60;
    ctx.fillStyle = ['rgba(255,207,122,0.25)', 'rgba(95,243,255,0.18)', 'rgba(100,255,180,0.16)'][i]; rr(ctx, x + ox, y + oy, w, h, 14); ctx.fill();
  });
  // monthly meter
  const months = Math.floor(t / 0.8) % 37;
  ctx.fillStyle = 'rgba(255,90,106,0.12)'; rr(ctx, 700, 110, W - 740, 340, 18); ctx.fill();
  ctx.font = `600 28px ${FONT.sans}`; ctx.fillStyle = COL.dim; ctx.fillText('月額の利用料', 730, 160);
  ctx.font = `800 64px ${FONT.mono}`; glowText(ctx, `${months}`, 730, 260, COL.red, 12);
  ctx.font = `600 30px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText('か月目', 730 + 40 * String(months).length + 30, 258);
  ctx.font = `500 26px ${FONT.sans}`; ctx.fillStyle = COL.dim; ctx.fillText('使う限り、毎月かかります', 730, 330);
  ctx.font = `600 26px ${FONT.sans}`; ctx.fillStyle = COL.gold; ctx.fillText('サーバー込み・作業は手動', 40, H - 40);
}

// ---------------------------------------------------------------- commission cards
export function drawDeal(ctx, W, H, n) {
  const D = [
    {no: '01', title: 'まとめて依頼', price: '数十万〜数百万円', flow: ['制作を依頼', '一括で支払う', '管理・修正は自分で'], note: '公開後のサーバー管理や修正は、自分で行います'},
    {no: '02', title: '保守まで依頼', price: '制作費 ＋ 月額・更新費', flow: ['制作を依頼', '毎月・更新ごとに支払う', '保守も任せる'], note: '公開後の管理や修正も、継続して任せます'},
    {no: '03', title: '作るだけ依頼', price: '制作費 ＋ ツールの月額', flow: ['制作を依頼', '月額制ツールで公開', 'できるだけ楽に保つ'], note: '作るのはプロ、維持は使いやすいツールで'},
  ][n];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#121722'); g.addColorStop(1, '#07090e');
  ctx.fillStyle = g; rr(ctx, 4, 4, W - 8, H - 8, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,122,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = `400 120px ${FONT.serif}`; ctx.fillStyle = 'rgba(255,207,122,0.85)'; ctx.fillText(D.no, 50, 160);
  ctx.font = `700 64px ${FONT.serif}`; ctx.fillStyle = COL.ink; ctx.fillText(D.title, 50, 270);
  ctx.fillStyle = 'rgba(255,207,122,0.6)'; ctx.fillRect(50, 300, 120, 3);
  ctx.font = `700 38px ${FONT.sans}`; ctx.fillStyle = COL.gold; ctx.fillText(D.price, 50, 370);
  D.flow.forEach((s, i) => {
    const y = 470 + i * 120;
    ctx.strokeStyle = 'rgba(95,243,255,0.7)'; ctx.lineWidth = 3; rr(ctx, 50, y - 54, W - 100, 80, 40); ctx.stroke();
    ctx.font = `600 36px ${FONT.sans}`; ctx.fillStyle = COL.ink; ctx.fillText(s, 90, y);
    if (i < 2) { ctx.fillStyle = COL.cyan; ctx.beginPath(); ctx.moveTo(W / 2 - 14, y + 34); ctx.lineTo(W / 2 + 14, y + 34); ctx.lineTo(W / 2, y + 56); ctx.fill(); }
  });
  ctx.font = `500 30px ${FONT.sans}`; ctx.fillStyle = COL.dim;
  wrap(ctx, D.note, 50, H - 120, W - 100, 44);
}
function wrap(ctx, s, x, y, w, lh) {
  let line = '';
  for (const ch of s) {
    if (ctx.measureText(line + ch).width > w) { ctx.fillText(line, x, y); line = ch; y += lh; } else line += ch;
  }
  ctx.fillText(line, x, y);
}

// ---------------------------------------------------------------- raised-floor tiles of the server hall (one tile = 0.6 m)
export function drawFloorTiles(ctx, W, H) {
  ctx.fillStyle = '#3a3f47'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#454b54'; ctx.fillRect(6, 6, W - 12, H - 12);
  ctx.fillStyle = '#2c3036';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { ctx.beginPath(); ctx.arc(W * (0.2 + x * 0.085), H * (0.2 + y * 0.085), W * 0.018, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#1c1f24'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, W, H);
}

// ---------------------------------------------------------------- facade with windows for the surrounding buildings
// one tile = one window bay (about 1.6 m wide, 3 m high). `lit` draws the emissive version.
export function drawFacadeTiles(ctx, W, H, lit, seed = 7) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cols = 16, rows = 16, cw = W / cols, ch = H / rows;
  ctx.fillStyle = lit ? '#000' : '#1a1d23'; ctx.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cw + cw * 0.14, y = r * ch + ch * 0.22, w = cw * 0.72, h = ch * 0.58;
    if (lit) {
      const k = rnd();
      if (k < 0.34) { ctx.fillStyle = k < 0.22 ? '#ffcf8a' : '#cfe3ff'; ctx.globalAlpha = 0.55 + rnd() * 0.45; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
    } else {
      ctx.fillStyle = '#0c1016'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y, w, h * 0.12);
    }
  }
  if (!lit) { ctx.fillStyle = '#121418'; ctx.fillRect(0, 0, cw * 0.06, H); }
}
