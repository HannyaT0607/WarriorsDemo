// 雜兵外觀：低面數＋一張手繪圖集（前幾代無雙的做法）。臉、札甲、布褶、鉚釘全部畫在貼圖裡。
// 關節座標：軀幹原點在髖；手臂、腿的原點在上端關節、沿 -Y 延伸（肘 ELBOW、膝 KNEE 由著色器彎曲）
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, at, merge, deform } from './modelkit.js';
import { paintTex } from './look.js';
export const ELBOW = -0.26, KNEE = -0.42;
const H = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const CELL = { face: 0, lame: 1, cloth: 2, helm: 3, pants: 4, hide: 5, wood: 6, steel: 7, scarf: 8, skin: 9, gold: 10, shield: 11, cape: 12, plume: 13, face2: 14, face3: 15 };

export function atlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
  const cell = (n, base, fn) => { const k = CELL[n]; g.save(); g.scale(2, 2); g.translate((k % 4) * S, (k >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.fillStyle = base; g.fillRect(0, 0, S, S); fn?.(); const t = { lame: 'metal', helm: 'metal', steel: 'steel', gold: 'metal', cloth: 'cloth', pants: 'cloth', scarf: 'cloth', cape: 'cloth', plume: 'cloth', hide: 'leather', wood: 'leather', shield: 'leather' }[n]; if (t) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.95; g.drawImage(paintTex(t).image, 0, 0, S, S); } g.restore(); };
  const grime = (n, a, sd = 1, col = '30,22,14') => { for (let i = 0; i < n; i++) { const x = H(i * 3 + sd) * S, y = H(i * 7 + sd) * S, r = 5 + H(i * 5 + sd) * 46, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${H(i * 11 + sd) > 0.62 ? '236,220,190' : col},${a * (0.3 + H(i))})`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); } };
  const folds = (n, a, sd = 1) => { for (let i = 0; i < n; i++) { const x = H(i * 3 + sd) * S, q = 4 + H(i * 5 + sd) * 15, l = g.createLinearGradient(x - q, 0, x + q, 0), s = i % 2 ? '12,10,8' : '236,226,196'; l.addColorStop(0, `rgba(${s},0)`); l.addColorStop(0.5, `rgba(${s},${i % 2 ? a : a * 0.5})`); l.addColorStop(1, `rgba(${s},0)`); g.fillStyle = l; g.fillRect(x - q, 0, q * 2, S); } };
  const shade = (a, b) => { const l = g.createLinearGradient(0, 0, 0, S); l.addColorStop(0, `rgba(255,244,220,${a})`); l.addColorStop(0.45, 'rgba(0,0,0,0)'); l.addColorStop(1, `rgba(16,10,6,${b})`); g.fillStyle = l; g.fillRect(0, 0, S, S); };
  const dab = (x, y, rx, ry, col) => { g.save(); g.translate(x, y); g.scale(rx, ry); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, `rgba(${col})`); l.addColorStop(1, `rgba(${col.split(',').slice(0, 3)},0)`); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const lames = (rows, cols, a, b, cord) => { const h = S / rows, w = S / cols; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = k * w, y = r * h, l = g.createLinearGradient(0, y, 0, y + h), v = H(r * 13 + k * 7); l.addColorStop(0, '#16120f'); l.addColorStop(0.16, a); l.addColorStop(0.72, b); l.addColorStop(0.95, '#a3967c'); l.addColorStop(1, '#171310'); g.fillStyle = l; g.fillRect(x + 1, y, w - 2, h); g.fillStyle = `rgba(${v > 0.5 ? '255,240,214' : '14,10,8'},${v * 0.2})`; g.fillRect(x + 1, y, w - 2, h); g.fillStyle = 'rgba(12,8,6,.75)'; g.fillRect(x - 1, y, 2, h); g.fillStyle = cord; g.fillRect(x + w * 0.3, y + h * 0.26, w * 0.13, h * 0.36); g.fillRect(x + w * 0.6, y + h * 0.26, w * 0.13, h * 0.36); } };
  // 三張臉：老兵（鬍鬚）、青年（無鬚、眉清）、悍卒（絡腮、刀疤）。正面在中央；y 由上（額）往下（下巴）
  const face = (n, base, v) => cell(n, base, () => {
    grime(34, 0.1, 3 + v, '96,48,30'); dab(128, 96, 54, 26, '246,206,160,.4');
    for (const s of [-1, 1]) {
      const X = 128 + s * 26; dab(128 + s * 78, 150, 50, 130, '70,34,22,.8'); dab(X, 114, 27, 14, '48,20,14,.85'); dab(128 + s * 11, 116, 10, 18, '60,26,18,.7'); dab(128 + s * 42, 168, 24, 12, '92,42,28,.65'); dab(128 + s * 36, 143, 18, 9, '246,200,158,.6'); dab(X, 133, 17, 5, '90,42,32,.55');
      g.fillStyle = '#d8ccb8'; g.beginPath(); g.ellipse(X, 121, 11.5, 4.2, s * 0.12, 0, 7); g.fill(); g.fillStyle = '#1a0e09'; g.beginPath(); g.arc(X - s * 0.5, 120.4, 4.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,246,228,.85)'; g.fillRect(X - 2.4, 117.6, 1.7, 1.7);
      g.strokeStyle = '#120907'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(X - s * 13, 121.5); g.quadraticCurveTo(X - s * 2, 111.5, X + s * 14, 117.5); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(X - s * 9, 125.5); g.quadraticCurveTo(X, 127.5, X + s * 11, 122.5); g.stroke(); g.strokeStyle = 'rgba(70,32,24,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X - s * 12, 113.5); g.quadraticCurveTo(X, 106.5, X + s * 14, 112.5); g.stroke();
      for (let i = 0; i < 46; i++) { const t = H(i + v * 9), x = 128 + s * (9 + t * 40), y = (v === 1 ? 103 : 106) - Math.sin(t * 2.4) * (v === 1 ? 8 : 11) + (H(i + 4) - 0.5) * (v === 2 ? 9 : 6) * (1.2 - t); g.strokeStyle = `rgba(20,12,9,${0.5 + H(i + 2) * 0.5})`; g.lineWidth = 1.1 + H(i) * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 8, y - 4 + t * 5); g.stroke(); }
      dab(128 + s * 10, 150, 6, 22, '92,42,28,.6'); dab(128 + s * 8, 160, 5, 3.6, '40,14,10,.95'); dab(128 + s * 15, 156, 4, 6, '80,36,26,.7'); if (v !== 1) { g.strokeStyle = 'rgba(70,32,22,.5)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(128 + s * 18, 158); g.quadraticCurveTo(128 + s * 30, 170, 128 + s * 29, 184); g.stroke(); }
    }
    dab(128, 134, 5.5, 32, '252,214,172,.75'); dab(128, 153, 7, 6, '252,214,172,.8'); dab(128, 165, 13, 4, '60,26,18,.75');
    g.fillStyle = '#6e352b'; g.beginPath(); g.moveTo(109, 182); g.quadraticCurveTo(120, 174.5, 128, 177); g.quadraticCurveTo(136, 174.5, 147, 182); g.closePath(); g.fill(); g.fillStyle = '#8e4c3c'; g.beginPath(); g.moveTo(111, 182); g.quadraticCurveTo(128, 194, 145, 182); g.closePath(); g.fill(); g.strokeStyle = '#2a0e0b'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(107, 183.5); g.quadraticCurveTo(128, 180, 149, 183.5); g.stroke(); dab(128, 197, 15, 5, '60,26,18,.7'); dab(128, 212, 14, 9, '240,196,154,.45');
    const hair = (n, fn) => { for (let i = 0; i < n; i++) { const [x, y, dx, dy] = fn(H(i + 3), H(i + 71), i); g.strokeStyle = `rgba(22,14,10,${0.4 + H(i + 9) * 0.5})`; g.lineWidth = 0.9 + H(i) * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); } };
    if (v === 0) { hair(110, (a, b, i) => { const s = i % 2 ? 1 : -1; return [128 + s * (3 + a * 24), 171 + a * a * 8 + b * 3, s * 5, 4 + a * 5]; }); hair(150, (a, b) => [128 + (a - 0.5) * 30, 200 + b * 26, (a - 0.5) * 2, 13]); }
    if (v === 2) { hair(720, (a, b) => { const q = (a - 0.5) * 2, x = 128 + q * 76, y = 168 + Math.abs(q) * -34 + b * (70 + Math.abs(q) * 40); return Math.abs(q) < 0.3 && y < 194 ? [128 + q * 74, 170, q * 9, 4] : [x, y, q * 3, 8]; }); g.strokeStyle = 'rgba(232,166,138,.9)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(146, 96); g.lineTo(158, 122); g.lineTo(168, 156); g.stroke(); g.strokeStyle = 'rgba(90,30,24,.8)'; g.lineWidth = 1.2; g.stroke(); }
    dab(128, 250, 130, 28, '48,24,16,.9'); const l = g.createLinearGradient(0, 24, 0, 96); l.addColorStop(0, 'rgba(16,10,7,.97)'); l.addColorStop(1, 'rgba(16,10,7,0)'); g.fillStyle = l; g.fillRect(0, 0, S, 96);
  });
  face('face', '#b98560', 0); face('face2', '#c4936e', 1); face('face3', '#a8714e', 2);
  cell('skin', '#b9835d', () => grime(40, 0.2, 9, '80,38,24'));
  cell('lame', '#2a2420', () => { lames(7, 14, '#37322c', '#6b6252', '#7c2a1e'); grime(60, 0.3, 5); shade(0.16, 0.4); });
  cell('cloth', '#56675a', () => { folds(34, 0.5, 2); grime(50, 0.24, 4); shade(0.12, 0.5); g.fillStyle = '#2c2a22'; g.fillRect(0, 232, S, 24); g.fillStyle = '#8f7a48'; g.fillRect(0, 229, S, 4); });
  cell('helm', '#6a6459', () => { for (let i = 0; i < 8; i++) { const x = i * 32, l = g.createLinearGradient(x, 0, x + 32, 0); l.addColorStop(0, 'rgba(14,10,8,.75)'); l.addColorStop(0.2, 'rgba(240,228,200,.4)'); l.addColorStop(1, 'rgba(14,10,8,.35)'); g.fillStyle = l; g.fillRect(x, 0, 32, S); for (let k = 0; k < 7; k++) { g.fillStyle = '#c9b88e'; g.beginPath(); g.arc(x + 2, 30 + k * 30, 3, 0, 7); g.fill(); } } g.fillStyle = '#7a5d2c'; g.fillRect(0, 196, S, 60); g.fillStyle = '#d2ac62'; g.fillRect(0, 196, S, 7); g.fillRect(0, 244, S, 6); grime(50, 0.28, 8); shade(0.2, 0.25); });
  cell('pants', '#4d4133', () => { folds(30, 0.5, 7); grime(40, 0.24, 6); shade(0.05, 0.45); });
  cell('hide', '#5d432d', () => { for (let i = 0; i < 11; i++) { const y = i * 24; g.fillStyle = 'rgba(14,8,4,.65)'; g.save(); g.translate(0, y); g.rotate(-0.06); g.fillRect(-10, 0, S + 30, 5); g.fillStyle = 'rgba(226,190,146,.28)'; g.fillRect(-10, 6, S + 30, 5); g.restore(); } grime(60, 0.3, 11); });
  cell('wood', '#6d4b30', () => { folds(26, 0.35, 12); grime(30, 0.2, 13); });
  cell('steel', '#a5a39c', () => { const l = g.createLinearGradient(0, 0, S, 0); l.addColorStop(0, '#f1eee4'); l.addColorStop(0.3, '#8b8a86'); l.addColorStop(0.5, '#dedbd0'); l.addColorStop(0.7, '#77756f'); l.addColorStop(1, '#f1eee4'); g.fillStyle = l; g.fillRect(0, 0, S, S); grime(50, 0.3, 14, '70,44,28'); });
  cell('scarf', '#8a2a1e', () => { folds(22, 0.5, 15); grime(30, 0.24, 16); });
  cell('gold', '#a07c3c', () => { grime(70, 0.45, 17, '46,28,10'); shade(0.35, 0.4); });
  cell('cape', '#6e2018', () => { folds(30, 0.5, 18); shade(0.1, 0.55); g.strokeStyle = '#b08a44'; g.lineWidth = 8; g.strokeRect(8, -20, S - 16, S + 8); grime(40, 0.24, 19); });
  cell('plume', '#a3281b', () => { folds(40, 0.55, 20); shade(0.15, 0.5); });
  cell('shield', '#3d2a1e', () => { g.translate(128, 128); for (const [r, k] of [[124, '#8a6a34'], [114, '#4a1d16'], [84, '#9a7638'], [78, '#33241b']]) { g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); } for (let i = 0; i < 16; i++) { g.fillStyle = '#d0ac66'; g.beginPath(); g.arc(Math.cos(i * 0.3927) * 99, Math.sin(i * 0.3927) * 99, 6, 0, 7); g.fill(); } g.fillStyle = '#b08a46'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * 0.7854); g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(26, -46, 0, -76); g.quadraticCurveTo(-9, -46, 0, -20); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.fillStyle = '#6b4a22'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.translate(-128, -128); grime(50, 0.3, 21); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// 把幾何的 UV 收進圖集格子；byY：垂直方向改依高度展開（臉需要）
function T(g, name, { u = [0, 1], v = [0, 1], byY } = {}) {
  const k = CELL[name], a = g.attributes.uv, p = g.attributes.position, c = (k % 4) / 4, r = 1 - ((k >> 2) + 1) / 4, pad = 0.008, w = 0.25 - pad * 2;
  for (let i = 0; i < a.count; i++) { let V = a.getY(i); if (byY) V = (p.getY(i) - byY[0]) / (byY[1] - byY[0]); a.setXY(i, c + pad + w * (u[0] + (u[1] - u[0]) * Math.min(1, Math.max(0, a.getX(i)))), r + pad + w * (v[0] + (v[1] - v[0]) * Math.min(1, Math.max(0, V)))); }
  return g;
}
export function soldier(q) { // q=1 近景、q=0 遠景
  const n = (a, b) => (q ? a : b), L = (r, s, a = -180, b = 180, cap = false) => loft(r, s, a, b, cap), J = (...l) => merge(l.flat().filter(Boolean)), near = (f) => (q ? f() : null);
  const arm = (s) => [
    T(L(q ? [[0.05, 0.045, 0.045], [0, 0.068, 0.07], [-0.13, 0.066, 0.07], [-0.21, 0.06, 0.064], [-0.26, 0.058, 0.062], [-0.31, 0.056, 0.06], [-0.35, 0.06, 0.064]] : [[0.05, 0.06, 0.06], [-0.13, 0.066, 0.07], [-0.26, 0.058, 0.062], [-0.35, 0.06, 0.064]], n(9, 5)), 'cloth', { v: [0.3, 1] }),
    T(L([[-0.3, 0.045, 0.048], [-0.47, 0.035, 0.038]], n(8, 4)), 'hide', { v: [0, 0.6] }), T(at(ball(0.044, 7, 5), 0, -0.51, 0.004, 0, 0, 0, 0.8, 1.15, 1), 'skin'),
    T(L(q ? [[0.085, 0.03, 0.035], [0.06, 0.085, 0.09], [-0.03, 0.1, 0.104], [-0.16, 0.112, 0.114]] : [[0.08, 0.05, 0.05], [-0.16, 0.112, 0.114]], n(9, 4), s > 0 ? -20 : -200, s > 0 ? 200 : 20), 'lame', { u: [0, 0.55], v: [0.14, 0.72] }),
  ];
  const spear = [T(at(cyl(0.015, 0.015, 2.2, n(5, 3)), 0, -0.52, 0.16, 90), 'wood'), T(at(cone(0.045, 0.3, 4), 0, -0.52, 1.4, 90, 0, 0, 1, 1, 0.35), 'steel'), near(() => T(at(loft([[0, 0.02, 0.02], [-0.05, 0.05, 0.05], [-0.17, 0.035, 0.035]], 6), 0, -0.52, 1.24, 90), 'plume')), near(() => T(at(cyl(0.022, 0.022, 0.07, 6), 0, -0.52, 1.25, 90), 'gold'))];
  const dao = [T(deform(at(box(0.012, 0.075, 0.78), 0, -0.52, 0.5), (v) => { const t = (v.z - 0.11) / 0.78; if (v.y > -0.52) v.y += t * t * 0.1; else v.y += t * 0.13; }), 'steel'), T(at(cyl(0.016, 0.016, 0.2, n(6, 3)), 0, -0.52, 0.02, 90), 'hide'), near(() => T(at(box(0.05, 0.11, 0.02), 0, -0.52, 0.12), 'gold'))];
  const shield = T(at(loft([[0.035, 0.02, 0.02], [0.02, 0.17, 0.17], [-0.02, 0.33, 0.33]], n(18, 9), 0, 360, false), 0, 0, 0), 'shield'); { const p = shield.attributes.position, a = shield.attributes.uv; for (let i = 0; i < p.count; i++) a.setXY(i, 0.875 + (p.getX(i) / 0.33) * 0.115, 0.375 + (p.getZ(i) / 0.33) * 0.115); } at(shield, 0.075, -0.4, 0.02, 0, 0, -90);
  const leg = () => J(T(L(q ? [[0.06, 0.088, 0.096], [-0.14, 0.096, 0.104], [-0.3, 0.084, 0.092], [-0.37, 0.078, 0.086], [-0.42, 0.074, 0.083], [-0.47, 0.072, 0.08], [-0.54, 0.066, 0.07]] : [[0.06, 0.09, 0.098], [-0.3, 0.084, 0.092], [-0.42, 0.074, 0.083], [-0.54, 0.066, 0.07]], n(9, 5)), 'pants'), T(L([[-0.5, 0.06, 0.068], [-0.6, 0.06, 0.07], [-0.77, 0.046, 0.052]], n(8, 4)), 'hide'), T(at(deform(box(0.1, 0.09, 0.26, 1, 1, 2), (v) => { if (v.z > 0.05 && v.y > 0) v.y -= 0.035; if (v.z > 0.05) v.x *= 0.82; }), 0, -0.805, 0.05), 'hide', { v: [0.1, 0.5] }), near(() => T(L([[-0.46, 0.07, 0.082, 0, 0.008], [-0.52, 0.072, 0.084, 0, 0.008], [-0.72, 0.054, 0.062, 0, 0.006]], 6, -75, 75), 'lame', { u: [0, 0.4], v: [0, 0.5] })));
  const pleat = (v) => { const a = Math.atan2(v.x, v.z), k = Math.min(1, Math.max(0, (0.05 - v.y) / 0.3)), d = 1 + Math.sin(a * 9) * 0.055 * k; v.x *= d; v.z *= d; };
  return {
    torso: J(
      T(L([[0.6, 0.06, 0.058], [0.575, 0.15, 0.095], [0.5, 0.2, 0.125]], n(12, 7)), 'cloth', { v: [0.6, 1] }),
      T(L(q ? [[0.585, 0.115, 0.085], [0.54, 0.178, 0.126], [0.45, 0.208, 0.15, 0, 0.004], [0.36, 0.204, 0.156, 0, 0.006], [0.22, 0.184, 0.142], [0.1, 0.188, 0.146]] : [[0.57, 0.14, 0.1], [0.45, 0.208, 0.15], [0.1, 0.188, 0.146]], n(14, 7)), 'lame'),
      T(L([[0.145, 0.194, 0.152], [0.12, 0.2, 0.158], [0.06, 0.2, 0.158]], n(12, 7)), 'hide', { v: [0.2, 0.5] }), near(() => T(at(box(0.075, 0.065, 0.022), 0, 0.1, 0.162), 'gold')),
      T(deform(L([[0.08, 0.185, 0.145], [-0.06, 0.212, 0.172], [-0.2, 0.238, 0.196], [-0.36, 0.262, 0.22]].filter((_, i) => q || i % 3 === 0), n(28, 7)), pleat), 'cloth'),
      ...(q ? [[-40, 40], [52, 128], [-128, -52]] : [[-40, 40], [90, 270]]).map(([a, b]) => T(L([[0.07, 0.2, 0.16], [-0.08, 0.232, 0.194], [-0.2, 0.256, 0.216]], n(6, 3), a, b), 'lame', { u: [0, 0.4], v: [0.1, 0.7] })),
      T(L([[0.675, 0.066, 0.068], [0.655, 0.092, 0.09], [0.61, 0.112, 0.102], [0.575, 0.1, 0.09]].filter((_, i) => q || i !== 1), n(10, 6)), 'scarf'), near(() => T(at(loft([[0, 0.025, 0.014], [-0.06, 0.04, 0.014], [-0.18, 0.045, 0.01]], 6), 0.05, 0.6, 0.118, -8, 0, 12), 'scarf')),
      T(L(q ? [[0.93, 0.03, 0.035], [0.885, 0.076, 0.086], [0.83, 0.082, 0.094], [0.79, 0.081, 0.094], [0.745, 0.076, 0.093], [0.705, 0.062, 0.088], [0.675, 0.04, 0.07, 0, 0.008], [0.66, 0.012, 0.03, 0, 0.03]] : [[0.9, 0.07, 0.08], [0.79, 0.082, 0.095], [0.67, 0.035, 0.065]], n(14, 7)), 'face', { byY: [0.655, 0.93] }), near(() => T(at(deform(cone(0.016, 0.05, 4), (v) => { v.z *= 0.9; }), 0, 0.765, 0.094, -12), 'skin')),
      T(L(q ? [[0.995, 0.012, 0.012], [0.975, 0.045, 0.05], [0.93, 0.084, 0.094], [0.875, 0.1, 0.112], [0.845, 0.102, 0.115]] : [[0.99, 0.02, 0.02], [0.93, 0.088, 0.096], [0.845, 0.102, 0.115]], n(12, 7)), 'helm'), near(() => T(L([[0.862, 0.101, 0.114], [0.838, 0.118, 0.15]], 8, -72, 72), 'helm', { v: [0, 0.2] })),
      T(L([[0.855, 0.104, 0.117], [0.76, 0.116, 0.13, 0, -0.008], [0.66, 0.15, 0.16, 0, -0.016]], n(10, 5), 68, 292), 'lame', { v: [0.2, 0.75], u: [0, 0.8] }),
      T(at(cone(0.016, 0.1, n(6, 3)), 0, 1.03, 0), 'gold'), near(() => T(at(loft([[0.02, 0.014, 0.014], [-0.03, 0.04, 0.04], [-0.1, 0.05, 0.055, 0, -0.03], [-0.19, 0.02, 0.025, 0, -0.07]], 7), 0, 1.06, 0), 'plume')),
    ),
    armL: J(arm(1)), armL2: J(arm(1), shield), armR: J(arm(-1), spear), armR2: J(arm(-1), dao), legL: leg(), legR: leg(),
  };
}
export const officerKit = () => merge([ // 敵將加掛：高盔纓、金肩獸、披風
  T(at(loft([[0.06, 0.02, 0.02], [0, 0.05, 0.05], [-0.1, 0.075, 0.08, 0, -0.06], [-0.28, 0.07, 0.08, 0, -0.15], [-0.5, 0.02, 0.03, 0, -0.2]], 9), 0, 1.2, 0), 'plume'), T(at(cyl(0.012, 0.03, 0.24, 6), 0, 1.08, 0), 'gold'),
  ...[-1, 1].flatMap((s) => [T(at(loft([[0.05, 0.03, 0.03], [0.03, 0.09, 0.1], [-0.05, 0.12, 0.125]], 10, 0, 360, false), s * 0.225, 0.59, 0, 0, 0, s * -16), 'gold'), T(at(cone(0.03, 0.15, 5), s * 0.27, 0.7, 0, 0, 0, s * -28), 'gold'), T(at(cone(0.02, 0.17, 5), s * 0.07, 0.95, 0.1, 30, 0, s * -30), 'gold')]),
  T(at(loft([[0.05, 0.03, 0.01], [0, 0.07, 0.03], [-0.05, 0.03, 0.01]], 8), 0, 0.42, 0.17), 'gold'),
  T(deform(loft([[0.58, 0.18, 0.06, 0, -0.1], [0.45, 0.24, 0.08, 0, -0.13], [0.1, 0.28, 0.11, 0, -0.17], [-0.3, 0.34, 0.16, 0, -0.22], [-0.62, 0.38, 0.2, 0, -0.27]], 20, 90, 270, false), (v) => { v.z += Math.sin(v.x * 34) * 0.022 * Math.min(1, 0.6 - v.y); }), 'cape'),
]);
export const shadowProxy = () => merge([loft([[1.0, 0.05, 0.05], [0.87, 0.11, 0.12], [0.66, 0.13, 0.13], [0.57, 0.27, 0.14], [0.08, 0.2, 0.16], [-0.34, 0.26, 0.21]], 6), at(box(0.13, 0.56, 0.14), 0.1, -0.56, 0.06, -8), at(box(0.13, 0.56, 0.14), -0.1, -0.56, -0.06, 8), at(box(0.03, 0.03, 2.2), -0.26, 0.28, 0.5, -34)]);
