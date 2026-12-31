// 玄戈的頭部：解析式雕塑（不是貼圖硬畫），五官起伏都由 relief() 決定。
import * as THREE from 'three';
import { loft, ball, cone, cyl, ring, at, wire, merge, weldNormals, canvasTex, edge, scroll, smoothstep } from '../../src/modelkit.js';

// y, 半寬, 前緣 z, 後緣 z
const SEC = [[0.267, 0.002, -0.018, -0.022], [0.262, 0.026, 0.012, -0.05], [0.25, 0.046, 0.038, -0.074], [0.232, 0.061, 0.06, -0.092], [0.205, 0.0725, 0.0785, -0.105], [0.175, 0.0768, 0.0868, -0.108], [0.145, 0.077, 0.0885, -0.103], [0.12, 0.0757, 0.0872, -0.094], [0.095, 0.0715, 0.0862, -0.081], [0.07, 0.0622, 0.0852, -0.065], [0.048, 0.0485, 0.0838, -0.05], [0.03, 0.0365, 0.0815, -0.038], [0.014, 0.0235, 0.0765, -0.022], [0.004, 0.0125, 0.07, 0.002], [-0.003, 0.0015, 0.054, 0.036]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function sec(y) { let i = 0; while (i < SEC.length - 2 && y < SEC[i + 1][0]) i++; const A = SEC[Math.max(0, i - 1)], B = SEC[i], C = SEC[i + 1], D = SEC[Math.min(SEC.length - 1, i + 2)], t = Math.min(1, Math.max(0, (y - B[0]) / (C[0] - B[0]))); return [1, 2, 3].map((k) => cr(A[k], B[k], C[k], D[k], t)); }
// 下頜以下的截面中心往前移，讓下巴底部圓順收口
const mid = (y, zf, zb) => Math.max(0, (zf + zb) / 2) * smoothstep(0.052, 0.004, y);
const G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
export const EX = 0.0336, EY = 0.1268; // 眼睛中心
function relief(x, y) {
  const a = Math.abs(x); let z = 0;
  z -= 0.0078 * G(a - EX, 0.0155) * G(y - EY, 0.0095); // 眼窩
  z -= 0.004 * G(a - 0.013, 0.006) * G(y - 0.132, 0.008); // 內眼角
  z += 0.0024 * G(a - 0.032, 0.018) * G(y - 0.1475, 0.0055); // 眉弓
  const nt = y > 0.0945 ? smoothstep(0.158, 0.0965, y) : G(y - 0.0945, 0.0038); z += (0.0042 + 0.0128 * nt * nt) * nt * G(x, 0.0048 + 0.0016 * nt) * (y > 0.08 ? 1 : 0.2); // 鼻樑→鼻尖
  z += 0.0052 * G(a - 0.0092, 0.0034) * G(y - 0.0938, 0.0042); // 鼻翼
  z += 0.0042 * G(a - 0.0055, 0.0065) * G(y - 0.0722, 0.0029) + 0.0052 * G(x, 0.0115) * G(y - 0.0632, 0.0034); // 上下唇
  z -= 0.0046 * G(x, 0.0145) * G(y - 0.0682, 0.0013); z -= 0.0012 * G(x, 0.013) * G(y - 0.0535, 0.004); // 唇縫、頦唇溝
  z += 0.0042 * G(x, 0.0125) * G(y - 0.03, 0.012); // 下巴
  z += 0.0032 * G(a - 0.05, 0.013) * G(y - 0.108, 0.011); z -= 0.0034 * G(a - 0.05, 0.012) * G(y - 0.075, 0.015); // 顴骨、面頰
  return z;
}
export function faceZ(x, y) { const [rx, zf] = sec(y); const c = mid(y, zf, sec(y)[2]); return c + (zf - c) * Math.pow(Math.max(0, 1 - (x / rx) ** 2), 0.4) + relief(x, y) * smoothstep(-0.003, 0.022, y); }
export const onFace = (x, y, o = 0) => new THREE.Vector3(x, y, faceZ(x, y) + o);
export function scalp(a, y, off = 0) { const [rx, zf, zb] = sec(y), r = (a * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r), m = mid(y, zf, zb), zr = c > 0 ? zf - m : m - zb, p = new THREE.Vector3(s * rx, y, m + Math.sign(c) * Math.pow(Math.abs(c), 0.8) * zr), n = new THREE.Vector3(s / rx, 0, c / zr).normalize(); n.y = smoothstep(0.17, 0.262, y) * 1.6; n.normalize(); return p.addScaledVector(n, off); }

const opts = { detail: 1 }; export const setHeadDetail = (d) => { opts.detail = Math.max(0.5, d); };
function skull() {
  const D = opts.detail, rows = Math.round(150 * D), cols = Math.round(128 * D), P = [], U = [], I = [];
  for (let i = 0; i <= rows; i++) { const y = 0.267 - 0.27 * (i / rows); for (let j = 0; j <= cols; j++) { const t = (j / cols) * 2 - 1, a = 180 * (0.42 * t + 0.58 * t * t * t), q = scalp(a, y); if (Math.abs(a) < 88) q.z = faceZ(Math.max(-0.0999, Math.min(0.0999, q.x)), y) * 1; P.push(q.x, q.y, q.z); U.push(0.5 + q.x / 0.2, (y + 0.01) / 0.29); if (i < rows && j < cols) { const e = i * (cols + 1) + j; I.push(e, e + cols + 1, e + 1, e + 1, e + cols + 1, e + cols + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return weldNormals(g);
}
// 鳳眼：上下眼瞼曲線，u∈[-1,1]（-1 內眼角、1 外眼角）
const lidU = (u) => 0.0072 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u + 0.06) / 1.06, 2.2)), 0.72) + 0.0023 * (u + 0.1), lidL = (u) => -0.0058 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.12) / (u > 0.12 ? 0.88 : 1.12), 2.2)), 0.8) + 0.0023 * (u + 0.1);
function eye(s) {
  const n = 22, m = 10, P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n) * 2 - 1, v = j / m, y = lidL(u) + (lidU(u) - lidL(u)) * v, x = u * 0.0188, bulge = 0.0042 * (1 - u * u * 0.8) * (0.72 + 0.28 * Math.sin(v * Math.PI)); P.push(s * (EX + x), EY + y, faceZ(EX, EY) + bulge - Math.abs(x) * 0.05 - x * 0.17); U.push(0.5 + x / 0.04, 0.5 + (y - 0.0021) / 0.04); if (i < n && j < m) { const e = i * (m + 1) + j; s > 0 ? I.push(e, e + m + 1, e + 1, e + 1, e + m + 1, e + m + 2) : I.push(e, e + 1, e + m + 1, e + 1, e + m + 2, e + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const lidPt = (s, u, f, o = 0.0044, dy = 0) => { const x = u * 0.0191, b = 0.0042 * (1 - Math.min(1, u * u) * 0.8); return new THREE.Vector3(s * (EX + x), EY + f(Math.max(-1, Math.min(1, u))) + dy, faceZ(EX, EY) + b - Math.abs(x) * 0.05 - x * 0.17 + o - 0.0032); };

// ── 五官比例校正：雕塑完成後，用一條平滑曲線重新分配垂直比例（調臉長、額高只動這裡）
//   [雕塑時的 y, 最終 y]。目標：眉→鼻底＝鼻底→下巴，頭高寬比約 1.5
const PROP = [[-0.12, -0.093], [-0.003, 0.0238], [0.03, 0.0432], [0.057, 0.0582], [0.0685, 0.0675], [0.0935, 0.0893], [0.1275, 0.1262], [0.15, 0.148], [0.2, 0.1935], [0.267, 0.2545], [0.45, 0.4375]];
const slope = PROP.map((_, i) => { if (!i || i === PROP.length - 1) return 1; const a = (PROP[i][1] - PROP[i - 1][1]) / (PROP[i][0] - PROP[i - 1][0]), b = (PROP[i + 1][1] - PROP[i][1]) / (PROP[i + 1][0] - PROP[i][0]); return (2 * a * b) / (a + b); });
export function fitY(y) {
  const n = PROP.length; if (y <= PROP[0][0]) return y + PROP[0][1] - PROP[0][0]; if (y >= PROP[n - 1][0]) return y + PROP[n - 1][1] - PROP[n - 1][0];
  let i = 0; while (y > PROP[i + 1][0]) i++; const [x0, y0] = PROP[i], [x1, y1] = PROP[i + 1], h = x1 - x0, t = (y - x0) / h, u = t * t, w = u * t;
  return (2 * w - 3 * u + 1) * y0 + (w - 2 * u + t) * h * slope[i] + (3 * u - 2 * w) * y1 + (w - u) * h * slope[i + 1];
}
function fit(g) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), d = (fitY(y + 1e-4) - fitY(y - 1e-4)) / 2e-4, a = n.getX(i), b = n.getY(i) / d, c = n.getZ(i), l = Math.hypot(a, b, c) || 1; p.setY(i, fitY(y)); n.setXYZ(i, a / l, b / l, c / l); } return g; }

export function buildHead(parts, M) {
  const P = { add: (b, m, ...g) => parts.add(b, m, ...g.map(fit)) };
  const Z = new THREE.Vector3(0, 0, 1), us = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
  M.face.map = canvasTex(1024, 1024, paintFace); M.eye = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, paintEye), roughness: 0.12 });
  P.add('head', M.face, skull()); P.add('head', M.eye, eye(1), eye(-1));
  for (const s of [-1, 1]) {
    // 睫毛線（外眼角上挑）、下眼線、雙眼皮、眉
    P.add('head', M.lash, wire([...us.map((u) => lidPt(s, u, lidU, 0.0046, 0.0004)), lidPt(s, 1.2, lidU, 0.0032, 0.0018)], 1, 1, { flat: 0.6, out: Z, sides: 6, seg: 26, ease: (t) => 0.0005 + 0.0015 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86) ** 0.8 * (t > 0.86 ? (1 - t) * 6 + 0.12 : 1) }));
    P.add('head', M.lash, wire(us.map((u) => lidPt(s, u, lidL, 0.0036, -0.0002)), 0.0002, 0.0006, { flat: 0.5, out: Z, sides: 4, seg: 18 }));
    P.add('head', M.skin, wire(us.map((u) => lidPt(s, u * 1.05, lidU, 0.0033, 0.0031)), 0.0009, 0.0009, { flat: 0.7, out: Z, sides: 8, seg: 28, ease: (t) => 0.0003 + 0.0018 * Math.sin(t * Math.PI) }));
    // 睫毛：只在外側三分之二，越靠外越長、向外捲
    for (let i = 0; i < 13; i++) { const u = -0.2 + i * 0.095, L = 0.0012 + 0.0032 * smoothstep(-0.2, 0.85, u), a = lidPt(s, u, lidU, 0.0046, 0.0006), dx = s * (u * 0.9 + 0.3) * L; P.add('head', M.lash, wire([a, new THREE.Vector3(a.x + dx * 0.5, a.y + L * 0.05, a.z + L * 0.6), new THREE.Vector3(a.x + dx, a.y + L * 0.5, a.z + L * 0.8)], 0.0006, 0.0001, { sides: 5, seg: 7, out: Z })); }
    P.add('head', M.lash, wire([[0.0135, 0.1475], [0.0215, 0.1508], [0.032, 0.1538], [0.043, 0.1555], [0.0545, 0.1535]].map(([x, y]) => onFace(s * x, y, 0.0013)), 1, 1, { flat: 0.45, out: Z, sides: 6, seg: 24, ease: (t) => 0.0003 + 0.0023 * Math.sin(Math.pow(t, 0.6) * Math.PI) ** 0.9 * (1 - t * 0.45) }));
    // 耳
    P.add('head', M.skin, wire([[s * 0.074, 0.095, 0.002], [s * 0.081, 0.108, -0.01], [s * 0.086, 0.132, -0.016], [s * 0.082, 0.146, -0.006], [s * 0.076, 0.138, 0.006], [s * 0.075, 0.116, 0.004]], 0.005, 0.004), at(ball(0.012, 8, 6), s * 0.076, 0.12, -0.004, 0, 0, 0, 0.5, 1.7, 1));
    P.add('head', M.gold, at(ring(0.0085, 0.0016, 14), s * 0.08, 0.084, -0.002, 0, 90)); P.add('head', M.red, at(cone(0.004, 0.032, 6), s * 0.08, 0.06, -0.002));
  }
  // ── 頭髮：頭皮底＋髮束
  const cap = []; for (let i = 0; i <= 16; i++) { const y = 0.268 - i * 0.0172; cap.push(y); } const CP = [], CI = [], CU = [], n = 48;
  const line = (a) => { a = Math.abs(a); return a < 40 ? 0.203 - 0.012 * G(a, 9) + 0.004 * G(a - 26, 10) : a < 64 ? 0.2025 - (a - 40) * 0.0016 : a < 84 ? 0.164 - (a - 64) * 0.0017 : a < 104 ? 0.13 - (a - 84) * 0.0045 : Math.max(0.034, 0.04 - (a - 104) * 0.0022); }; // 髮際線
  for (let j = 0; j <= n; j++) for (let i = 0; i <= 16; i++) { const a = (j / n) * 360 - 180, y = 0.267 + (line(a) - 0.267) * (i / 16), q = scalp(a, y, (0.006 + 0.006 * smoothstep(0.22, 0.262, y)) * smoothstep(1.02, 0.86, i / 16)); CP.push(q.x, q.y, q.z); CU.push((j / n) * 10, i / 16); if (j < n && i < 16) { const e = j * 17 + i; CI.push(e, e + 1, e + 17, e + 17, e + 1, e + 18); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(CP, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(CU, 2)); cg.setIndex(CI); P.add('head', M.hair, weldNormals(cg));
  const lock = (pts, w, o = {}) => P.add('head', M.hair, wire(pts, 1, 1, { sides: 9, seg: 24, flat: 0.28, ...o, ease: o.ease || ((t) => w * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.5)) * Math.pow(1 - t, 0.55) + 0.0006) }));
  const RND = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1;
  for (let i = 0; i < 46; i++) { const a = -172 + i * 7.6 + RND(i + 7) * 3, l = line(a), k = Math.abs(RND(i)) * 0.0035, pts = []; for (let q = 0; q <= 6; q++) { const t = q / 6, y = l + (0.262 - l) * Math.pow(t, 0.72), b = a * (1 - t * 0.12) + (Math.abs(a) < 90 ? Math.sign(a) * t * 12 : 0); pts.push(scalp(b, y, 0.006 + k + Math.sin(t * Math.PI) * 0.008 + t * 0.004)); } pts.push(new THREE.Vector3(0, 0.284, -0.052)); const w = 0.0125 + Math.abs(RND(i + 3)) * 0.008; lock(pts, w, { flat: 0.24, sides: 9, ease: (t) => w * (0.5 + 0.5 * Math.sin(Math.min(1, t * 2) * Math.PI * 0.5)) * (1 - t * 0.55) }); } // 梳往髮髻
  for (const s of [-1, 1]) {
    for (const [x0, x1, x2, len, w, z] of [[0.006, 0.02, 0.026, 0.07, 0.0095, 0.012], [0.012, 0.036, 0.052, 0.085, 0.0125, 0.013], [0.022, 0.054, 0.068, 0.115, 0.0135, 0.009], [0.004, 0.012, 0.01, 0.052, 0.0065, 0.014]]) lock([scalp(s * x0 * 700, 0.212, 0.006), onFace(s * (x0 + x1) * 0.55, 0.2, z), new THREE.Vector3(s * x1, 0.196 - len * 0.42, faceZ(Math.min(0.06, x1), 0.196 - len * 0.42) + z * 0.75), new THREE.Vector3(s * x2, 0.2 - len, faceZ(Math.min(0.062, x2), 0.2 - len) + z * 0.5 + 0.003)], w); // 瀏海
    for (const [a, l, w, o] of [[78, 0.19, 0.013, 0.01], [87, 0.215, 0.015, 0.011], [96, 0.17, 0.013, 0.013], [69, 0.135, 0.012, 0.011], [60, 0.105, 0.011, 0.012], [51, 0.085, 0.009, 0.013]]) lock([scalp(s * a, 0.196, 0.006), scalp(s * a, 0.16, o), scalp(s * a, 0.11, o + 0.004), new THREE.Vector3(s * (a > 66 ? 0.082 : 0.079), 0.17 - l * 0.7, a > 66 ? 0.03 : 0.047), new THREE.Vector3(s * (0.066 + w), 0.19 - l, a > 66 ? 0.036 : 0.056)], w); // 鬢髮
  }
  for (let i = 0; i < 9; i++) { const a = 122 + i * 14.5; lock([scalp(a, 0.1, 0.007), scalp(a, 0.05, 0.01), scalp(a, 0.03, 0.014), new THREE.Vector3(Math.sin((a * Math.PI) / 180) * 0.055, -0.03 - Math.abs(RND(i)) * 0.03, -0.07)], 0.021); } // 後頸
  P.add('head', M.hair, at(ball(0.043, 16, 12), 0, 0.297, -0.056, 0, 0, 0, 1, 1.05, 1)); for (let i = 0; i < 7; i++) { const a = i * 0.9; P.add('head', M.hair, wire([0, 1, 2, 3, 4].map((k) => { const t = k / 4, b = a + t * 2.4; return [Math.cos(b) * 0.043 * Math.sin(0.4 + t * 2.2), 0.297 + Math.cos(0.4 + t * 2.2) * 0.045, -0.056 + Math.sin(b) * 0.043 * Math.sin(0.4 + t * 2.2)]; }), 0.009, 0.007, { out: (p) => new THREE.Vector3(p.x, p.y - 0.297, p.z + 0.056), flat: 0.6 })); }
  // ── 抹額與額飾
  const band = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * 360 - 180; band.push(scalp(a, 0.196 + 0.012 * Math.cos((a * Math.PI) / 180) * -1 + 0.006, 0.013 + 0.0095 * smoothstep(20, 60, Math.abs(a)))); }
  P.add('head', M.gold, wire(band, 0.0062, 0.0062, { flat: 0.42, seg: 96, sides: 8 })); P.add('head', M.red, wire(band, 0.0032, 0.0032, { flat: 1.15, seg: 96, sides: 6 }));
  const F = (x, y, o = 0) => new THREE.Vector3(x, y, scalp(Math.asin(Math.max(-1, Math.min(1, x / 0.075))) * 57.3, Math.min(0.225, y), 0.016 + o).z);
  for (const s of [-1, 1]) {
    P.add('head', M.gold, wire([F(s * 0.006, 0.19), F(s * 0.018, 0.214), F(s * 0.036, 0.226), F(s * 0.056, 0.246, -0.004), new THREE.Vector3(s * 0.082, 0.285, 0.03)], 0.0055, 0.0008, { flat: 0.5, out: Z, seg: 26 }));
    P.add('head', M.gold, wire([F(s * 0.012, 0.186), F(s * 0.03, 0.2), F(s * 0.052, 0.206), new THREE.Vector3(s * 0.078, 0.224, 0.044), new THREE.Vector3(s * 0.098, 0.25, 0.016)], 0.0045, 0.0007, { flat: 0.5, out: Z, seg: 26 }));
    P.add('head', M.gold, wire(Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = 1.2 + t * 7.5, r = 0.0115 * (1 - t * 0.8); return F(s * (0.026 + Math.cos(a) * r), 0.205 + Math.sin(a) * r, 0.003); }), 0.0012, 0.0024, { out: Z, seg: 30 }));
  }
  P.add('head', M.gold, at(new THREE.OctahedronGeometry(0.02, 1), 0, 0.204, F(0, 0.204).z, -8, 0, 0, 0.72, 1.7, 0.42), wire([F(0, 0.232), new THREE.Vector3(0, 0.262, 0.088), new THREE.Vector3(0, 0.3, 0.07)], 0.006, 0.0006, { flat: 0.6, out: Z }));
  P.add('head', M.glow, at(new THREE.OctahedronGeometry(0.0085, 1), 0, 0.205, F(0, 0.205).z + 0.0068, 0, 0, 0, 0.8, 1.6, 0.6));
  // ── 束髮冠：七星冠
  const K = [[0.05, 0.034, 0.034], [0.03, 0.04, 0.038], [0.006, 0.046, 0.044], [-0.012, 0.043, 0.042]], kg = [loft(K, 26, 0, 360, false), edge(K, -0.01, 0.0035), edge(K, 0.022, 0.0022)]; for (let i = 0; i < 7; i++) { const a = -90 + i * 30, r = (a * Math.PI) / 180, h = i === 3 ? 0.07 : 0.05 - Math.abs(i - 3) * 0.008; kg.push(wire([[Math.sin(r) * 0.034, 0.045, Math.cos(r) * 0.034], [Math.sin(r) * 0.042, 0.045 + h * 0.5, Math.cos(r) * 0.042], [Math.sin(r) * 0.037, 0.045 + h, Math.cos(r) * 0.037]], 1, 1, { flat: 0.35, ease: (t) => 0.0088 * Math.sin((0.25 + t * 0.75) * Math.PI) + 0.0006 })); }
  for (const s of [-1, 1]) kg.push(scroll(K, s * 28, 0.012, 0.011, { dir: s, r: 0.0022 }));
  kg.push(at(cyl(0.0032, 0.0032, 0.17, 8), 0, 0.018, 0, 0, 0, 90), at(ball(0.0085, 10, 8), 0.088, 0.018, 0), at(ball(0.0085, 10, 8), -0.088, 0.018, 0));
  P.add('head', M.gold, at(merge(kg), 0, 0.304, -0.056, -16)); P.add('head', M.glow, at(ball(0.0055, 8, 6), 0, 0.327, -0.012, 0, 0, 0, 1, 1.5, 0.6));
}

function paintEye(g, w, h) {
  g.fillStyle = '#f1edea'; g.fillRect(0, 0, w, h); let l = g.createRadialGradient(w / 2, h / 2, w * 0.26, w / 2, h / 2, w * 0.5); l.addColorStop(0, 'rgba(196,140,136,0)'); l.addColorStop(1, 'rgba(190,120,116,.6)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  const R = 50; g.save(); g.translate(w / 2, h / 2 - 1); l = g.createRadialGradient(0, 0, 12, 0, 0, R); l.addColorStop(0, '#8fc4d8'); l.addColorStop(0.45, '#5f9fc4'); l.addColorStop(0.8, '#2f6291'); l.addColorStop(0.94, '#152c4c'); l.addColorStop(1, 'rgba(18,30,48,0)'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = i * 0.0698, q = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1; g.strokeStyle = q > 0.5 ? `rgba(214,240,248,${0.12 + q * 0.26})` : `rgba(16,40,72,${0.2 + q * 0.4})`; g.lineWidth = 1 + q; g.beginPath(); g.moveTo(Math.cos(a) * 19, Math.sin(a) * 19); g.lineTo(Math.cos(a + 0.03) * (30 + q * 14), Math.sin(a + 0.03) * (30 + q * 14)); g.stroke(); }
  l = g.createRadialGradient(0, 0, 13, 0, 0, 21); l.addColorStop(0, '#04050a'); l.addColorStop(0.7, '#04050a'); l.addColorStop(1, 'rgba(4,5,10,0)'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill();
  l = g.createLinearGradient(0, -R, 0, 6); l.addColorStop(0, 'rgba(20,10,24,.75)'); l.addColorStop(1, 'rgba(20,10,24,0)'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-13, -13, 7, 9, 0.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(14, 17, 4.5, 0, 7); g.fill(); g.restore();
  l = g.createLinearGradient(0, h * 0.26, 0, h * 0.44); l.addColorStop(0, 'rgba(80,40,54,.6)'); l.addColorStop(1, 'rgba(80,40,54,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
}
function paintFace(g, w, h) {
  const X = (x) => w * (0.5 + x / 0.2), Y = (y) => h - ((y + 0.01) / 0.29) * h, dab = (x, y, rx, ry, c, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.scale(rx, ry); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, `rgba(${c})`); l.addColorStop(1, `rgba(${c.split(',').slice(0, 3)},0)`); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.fillStyle = '#ecb994'; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    dab(s * 0.08, 0.09, 170, 400, '190,112,92,.38'); dab(s * 0.045, 0.098, 110, 70, '222,104,88,.34'); dab(s * EX, EY + 0.0065, 128, 60, '196,92,80,.55'); dab(s * (EX + 0.012), EY + 0.004, 70, 40, '178,60,58,.45'); dab(s * EX, EY - 0.012, 90, 26, '206,120,104,.35'); dab(s * 0.013, 0.132, 34, 46, '150,76,62,.34'); dab(s * 0.0125, 0.0935, 26, 22, '150,64,52,.45'); dab(s * 0.0062, 0.0895, 15, 9, '70,20,20,.75');
    dab(s * 0.056, 0.1335, 56, 17, '196,36,38,.7', s * -0.35); // 丹鳳眼妝
  }
  dab(0, 0.045, 120, 34, '160,84,68,.32'); dab(0, 0.0, 420, 70, '130,66,58,.6'); dab(0, 0.18, 240, 90, '255,214,180,.4'); dab(0, 0.112, 16, 110, '255,222,196,.5'); dab(0, 0.0965, 18, 16, '255,230,210,.55');
  // 唇
  const L = (y, k) => [-0.0205, -0.012, -0.0035, 0, 0.0035, 0.012, 0.0205].map((x, i) => [X(x), Y(y + k[i])]), path = (a) => { g.moveTo(...a[0]); for (let i = 1; i < a.length - 1; i++) g.quadraticCurveTo(...a[i], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2); g.lineTo(...a.at(-1)); };
  g.fillStyle = '#b04b48'; g.beginPath(); path(L(0.0682, [0, 0.0048, 0.0072, 0.0058, 0.0072, 0.0048, 0])); path(L(0.0682, [0, -0.006, -0.0088, -0.0092, -0.0088, -0.006, 0]).reverse()); g.fill(); dab(0, 0.0632, 46, 13, '240,150,138,.6');
  g.strokeStyle = '#4f1a1e'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); path(L(0.0682, [0.0006, -0.0002, 0.0004, -0.0006, 0.0004, -0.0002, 0.0006])); g.stroke();
}
