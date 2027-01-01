// 李存孝的頭部：由玄戈的雕塑流程改出，骨相較硬、怒眉壓眼、左眼染血。
// 解析式雕塑（不是貼圖硬畫），五官起伏都由 relief() 決定。
import * as THREE from 'three';
import { loft, ball, cone, cyl, ring, at, wire, merge, weldNormals, canvasTex, edge, scroll, smoothstep } from '../../src/modelkit.js';

// y, 半寬, 前緣 z, 後緣 z
const SEC = [[0.267, 0.002, -0.018, -0.022], [0.262, 0.026, 0.012, -0.05], [0.25, 0.046, 0.038, -0.074], [0.232, 0.061, 0.06, -0.092], [0.205, 0.0725, 0.0785, -0.105], [0.175, 0.0768, 0.0868, -0.108], [0.145, 0.077, 0.0885, -0.103], [0.12, 0.0757, 0.0872, -0.094], [0.095, 0.0728, 0.0862, -0.081], [0.07, 0.0658, 0.0852, -0.065], [0.048, 0.0535, 0.084, -0.05], [0.03, 0.0405, 0.082, -0.038], [0.014, 0.0262, 0.077, -0.022], [0.004, 0.0125, 0.07, 0.002], [-0.003, 0.0015, 0.054, 0.036]];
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
  z += 0.0052 * G(a - 0.03, 0.02) * G(y - (0.1415 + a * 0.16), 0.0052); z += 0.0022 * G(a - 0.0065, 0.0026) * G(y - 0.146, 0.008) - 0.002 * G(a, 0.0022) * G(y - 0.146, 0.008); // 眉弓與眉間皺紋
  const nt = y > 0.0945 ? smoothstep(0.158, 0.0965, y) : G(y - 0.0945, 0.0038); z += (0.0052 + 0.0138 * nt * nt) * nt * G(x, 0.005 + 0.0019 * nt) * (y > 0.08 ? 1 : 0.2); // 鼻樑→鼻尖
  z += 0.0052 * G(a - 0.0092, 0.0034) * G(y - 0.0938, 0.0042); // 鼻翼
  z += 0.0042 * G(a - 0.0055, 0.0065) * G(y - 0.0722, 0.0029) + 0.0052 * G(x, 0.0115) * G(y - 0.0632, 0.0034); // 上下唇
  z -= 0.0046 * G(x, 0.0145) * G(y - 0.0682, 0.0013); z -= 0.0012 * G(x, 0.013) * G(y - 0.0535, 0.004); // 唇縫、頦唇溝
  z += 0.0042 * G(x, 0.0125) * G(y - 0.03, 0.012); // 下巴
  z += 0.0032 * G(a - 0.05, 0.013) * G(y - 0.108, 0.011); z -= 0.0048 * G(a - 0.048, 0.012) * G(y - 0.074, 0.016); // 顴骨、面頰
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
const lidU = (u) => 0.0056 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.1) / (u > 0.1 ? 0.9 : 1.1), 2.4)), 0.8) + 0.0032 * (u + 0.1), lidL = (u) => -0.0058 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.12) / (u > 0.12 ? 0.88 : 1.12), 2.2)), 0.8) * 0.82 + 0.0032 * (u + 0.1);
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
  M.face.map = canvasTex(1024, 1024, paintFace); M.eye = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => paintEye(g, w, h, 0)), roughness: 0.12 }); const re = canvasTex(256, 256, (g, w, h) => paintEye(g, w, h, 1)); M.eyeR = new THREE.MeshStandardMaterial({ map: re, emissive: '#ff2a1a', emissiveMap: re, emissiveIntensity: 1.1, roughness: 0.2 });
  P.add('head', M.face, skull()); P.add('head', M.eye, eye(-1)); P.add('head', M.eyeR, eye(1)); // 左眼（+X）染血
  for (const s of [-1, 1]) {
    // 睫毛線（外眼角上挑）、下眼線、雙眼皮、眉
    P.add('head', M.lash, wire([...us.map((u) => lidPt(s, u, lidU, 0.0046, 0.0004)), lidPt(s, 1.2, lidU, 0.0032, 0.0018)], 1, 1, { flat: 0.6, out: Z, sides: 6, seg: 26, ease: (t) => 0.0005 + 0.0015 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86) ** 0.8 * (t > 0.86 ? (1 - t) * 6 + 0.12 : 1) }));
    P.add('head', M.lash, wire(us.map((u) => lidPt(s, u, lidL, 0.0036, -0.0002)), 0.0002, 0.0006, { flat: 0.5, out: Z, sides: 4, seg: 18 }));
    P.add('head', M.skin, wire(us.map((u) => lidPt(s, u * 1.05, lidU, 0.0033, 0.0031)), 0.0009, 0.0009, { flat: 0.7, out: Z, sides: 8, seg: 28, ease: (t) => 0.0003 + 0.0018 * Math.sin(t * Math.PI) }));
    // 怒眉：眉頭壓低、中段厚、眉尾上挑，外加幾撮逆生的眉毛
    const bp = [[0.0095, 0.1402], [0.018, 0.1438], [0.03, 0.1502], [0.043, 0.1558], [0.0575, 0.1562]].map(([x, y]) => onFace(s * x, y, 0.0017));
    P.add('head', M.lash, wire(bp, 1, 1, { flat: 0.5, out: Z, sides: 7, seg: 26, ease: (t) => 0.0005 + 0.0027 * Math.sin(Math.pow(t, 0.5) * Math.PI) ** 0.75 * (1 - t * 0.35) + (t < 0.12 ? 0.0011 * (t / 0.12) : 0.0011 * (1 - t)) }));
    for (let i = 0; i < 9; i++) { const x = 0.011 + i * 0.0048, y = 0.1412 + (x - 0.0095) * 0.34; P.add('head', M.lash, wire([onFace(s * x, y, 0.0016), onFace(s * (x + 0.003), y + 0.0055, 0.003)], 0.0011, 0.0002, { sides: 4, seg: 3, out: Z })); }
    // 耳
    P.add('head', M.skin, wire([[s * 0.074, 0.095, 0.002], [s * 0.081, 0.108, -0.01], [s * 0.086, 0.132, -0.016], [s * 0.082, 0.146, -0.006], [s * 0.076, 0.138, 0.006], [s * 0.075, 0.116, 0.004]], 0.005, 0.004), at(ball(0.012, 8, 6), s * 0.076, 0.12, -0.004, 0, 0, 0, 0.5, 1.7, 1));
  }
  // ── 頭髮：頭皮底＋髮束
  const cap = []; for (let i = 0; i <= 16; i++) { const y = 0.268 - i * 0.0172; cap.push(y); } const CP = [], CI = [], CU = [], n = 48;
  const line = (a) => { a = Math.abs(a); return a < 40 ? 0.209 - 0.006 * G(a, 8) + 0.004 * G(a - 28, 10) : a < 64 ? 0.209 - (a - 40) * 0.0016 : a < 84 ? 0.171 - (a - 64) * 0.00205 : a < 104 ? 0.13 - (a - 84) * 0.0045 : Math.max(0.034, 0.04 - (a - 104) * 0.0022); }; // 髮際線
  for (let j = 0; j <= n; j++) for (let i = 0; i <= 16; i++) { const a = (j / n) * 360 - 180, y = 0.267 + (line(a) - 0.267) * (i / 16), q = scalp(a, y, (0.006 + 0.006 * smoothstep(0.22, 0.262, y)) * smoothstep(1.02, 0.86, i / 16)); CP.push(q.x, q.y, q.z); CU.push((j / n) * 10, i / 16); if (j < n && i < 16) { const e = j * 17 + i; CI.push(e, e + 1, e + 17, e + 17, e + 1, e + 18); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(CP, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(CU, 2)); cg.setIndex(CI); P.add('head', M.hair, weldNormals(cg));
  const lock = (pts, w, o = {}) => P.add('head', M.hair, wire(pts, 1, 1, { sides: 9, seg: 24, flat: 0.28, ...o, ease: o.ease || ((t) => w * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.5)) * Math.pow(1 - t, 0.55) + 0.0006) }));
  const RND = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1;
  for (let i = 0; i < 46; i++) { const a = -172 + i * 7.6 + RND(i + 7) * 3, l = line(a), k = Math.abs(RND(i)) * 0.0035, pts = []; for (let q = 0; q <= 6; q++) { const t = q / 6, y = l + (0.262 - l) * Math.pow(t, 0.72), b = a * (1 - t * 0.12) + (Math.abs(a) < 90 ? Math.sign(a) * t * 12 : 0); pts.push(scalp(b, y, 0.006 + k + Math.sin(t * Math.PI) * 0.008 + t * 0.004)); } pts.push(new THREE.Vector3(Math.sin(a / 57.3) * 0.016, 0.279, -0.066)); const w = 0.0125 + Math.abs(RND(i + 3)) * 0.008; lock(pts, w, { flat: 0.24, sides: 9, ease: (t) => w * (0.5 + 0.5 * Math.sin(Math.min(1, t * 2) * Math.PI * 0.5)) * (1 - t * 0.55) }); } // 梳往髮髻
  for (const s of [-1, 1]) {
    // 幾縷散髮：額前兩根、鬢邊一束，其餘全往後束
    for (const [x0, x1, x2, len, w, z] of [[0.02, 0.046, 0.062, 0.1, 0.0052, 0.02], [0.03, 0.06, 0.074, 0.15, 0.006, 0.014]]) lock([scalp(s * x0 * 900, 0.216, 0.008), onFace(s * (x0 + x1) * 0.55, 0.202, z), new THREE.Vector3(s * x1, 0.2 - len * 0.42, faceZ(Math.min(0.06, x1), 0.196 - len * 0.42) + z), new THREE.Vector3(s * x2, 0.204 - len, faceZ(Math.min(0.062, x2), Math.max(0.05, 0.2 - len)) + z * 0.6 + 0.004)], w);
    for (const [a, l, w, o] of [[80, 0.15, 0.011, 0.007], [90, 0.19, 0.012, 0.009], [99, 0.15, 0.012, 0.01]]) lock([scalp(s * a, 0.18, 0.006), scalp(s * a, 0.15, o), scalp(s * (a + 3), 0.1, o + 0.006), new THREE.Vector3(s * 0.083, 0.17 - l * 0.75, 0.012), new THREE.Vector3(s * (0.084 + w), 0.18 - l, 0.006)], w);
  }
  for (let i = 0; i < 9; i++) { const a = 122 + i * 14.5; lock([scalp(a, 0.1, 0.007), scalp(a, 0.05, 0.01), scalp(a, 0.03, 0.014), new THREE.Vector3(Math.sin((a * Math.PI) / 180) * 0.055, -0.03 - Math.abs(RND(i)) * 0.03, -0.07)], 0.021); } // 後頸
  // ── 額帶：白布殘邊、黑底金雲紋
  { const n = 72, B = [[-0.0145, 0.0102], [-0.0125, 0.0128], [0.0125, 0.0142], [0.0145, 0.0112]], PP = [], UU = [], II = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 360 - 180, y0 = 0.193 - 0.011 * Math.cos(a / 57.3) * -1 - 0.008; B.forEach(([dy, o], j) => { const wob = Math.sin(a * 0.31) * 0.0012, q = scalp(a, y0 + dy + wob, o + 0.006 * smoothstep(35, 75, Math.abs(a))); PP.push(q.x, q.y, q.z); UU.push((i / n) * 3, [0, 0.07, 0.93, 1][j]); if (i < n && j < 3) { const e = i * 4 + j; II.push(e, e + 4, e + 1, e + 1, e + 4, e + 5); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UU, 2)); g.setIndex(II); const t = canvasTex(1024, 96, paintBand); t.wrapS = THREE.RepeatWrapping; M.band = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: 2, alphaTest: 0.5 }); P.add('head', M.band, weldNormals(g)); }
  // ── 紅布束髮與金飾
  const K = [[0.06, 0.029, 0.029], [0.03, 0.034, 0.033], [0.0, 0.04, 0.039], [-0.016, 0.046, 0.045]], W = (g) => at(g, 0, 0.283, -0.072, -36), flute = (g) => deformRed(g);
  P.add('head', M.red, W(flute(loft(K, 30, 0, 360, false)))); P.add('head', M.gold, W(edge(K, -0.006, 0.0036)), W(edge(K, 0.046, 0.003)));
  for (const s of [-1, 0, 1]) P.add('head', M.red, W(wire([[s * 0.02, 0.05, 0.02], [s * 0.034, 0.078, 0.022 - Math.abs(s) * 0.01], [s * 0.056, 0.098 - Math.abs(s) * 0.012, 0.008]], 0.014, 0.001, { flat: 0.35, out: new THREE.Vector3(0, 0.3, 1) })));
  P.add('head', M.gold, W(at(ball(0.014, 12, 9), 0, 0.016, 0.04, 0, 0, 0, 1, 1.2, 0.6)), ...[-1, 1].flatMap((s) => [W(wire([[s * 0.006, 0.012, 0.042], [s * 0.022, 0.03, 0.036], [s * 0.034, 0.052, 0.018]], 0.0055, 0.0008, { flat: 0.6, out: Z })), W(wire([[s * 0.006, 0.008, 0.042], [s * 0.026, 0.008, 0.034], [s * 0.042, 0.02, 0.012]], 0.0045, 0.0008, { flat: 0.6, out: Z }))]), W(wire([[0, 0.022, 0.042], [0, 0.05, 0.042], [0, 0.07, 0.034]], 0.0055, 0.0006, { flat: 0.6, out: Z })));
  P.add('head', M.hair, W(at(ball(0.034, 12, 10), 0, 0.05, 0, 0, 0, 0, 1, 0.8, 1)));
  // 馬尾根部：先往上炸開再往後倒
  for (let i = 0; i < 16; i++) { const a = i * 0.393 + RND(i) * 0.3, r = 0.016, l = 0.1 + Math.abs(RND(i + 4)) * 0.06; P.add('head', M.hair, wire([[Math.cos(a) * r, 0.318, -0.104 + Math.sin(a) * r], [Math.cos(a) * r * 2.3, 0.33 + l * 0.34, -0.14 + Math.sin(a) * r * 1.6], [Math.cos(a) * r * 3.3, 0.326 + l * 0.3, -0.175 + Math.sin(a) * r * 2 - l * 0.35], [Math.cos(a) * r * 3.9, 0.3 - l * 0.3, -0.2 + Math.sin(a) * r * 1.6 - l * 0.6]], 1, 1, { sides: 7, seg: 16, flat: 0.45, ease: (t) => 0.0135 * (0.7 + 0.5 * Math.sin(t * 3)) * (1 - t * 0.86) })); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, a = s * (62 + i * 9), y = 0.215 - i * 0.004; P.add('head', M.hair, wire([scalp(a, y, 0.008), scalp(a * 1.06, y + 0.012, 0.022 + Math.abs(RND(i)) * 0.012), scalp(a * 1.14, y + 0.004, 0.05 + Math.abs(RND(i + 2)) * 0.03)], 0.0026, 0.0003, { sides: 4, seg: 9 })); } // 毛躁碎髮
}
const deformRed = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), d = 1 + Math.sin(a * 9 + p.getY(i) * 60) * 0.045; p.setX(i, p.getX(i) * d); p.setZ(i, p.getZ(i) * d); } return weldNormals(g); };
function paintBand(g, w, h) {
  g.fillStyle = '#cfc8bd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 3 ? '90,78,66' : '120,24,20'},${0.05 + (i % 5) * 0.03})`; g.beginPath(); g.arc((i * 137.5) % w, (i * 57.3) % h, 2 + (i % 7) * 2, 0, 7); g.fill(); }
  g.fillStyle = '#17131a'; g.fillRect(0, h * 0.24, w, h * 0.52); g.strokeStyle = '#c9973f'; g.lineWidth = 4; g.strokeRect(-9, h * 0.24, w + 18, h * 0.52); g.lineWidth = 5; for (let x = 0; x < 16; x++) { const X = x * 64 + 32, Y = h / 2; g.beginPath(); for (let k = 0; k <= 22; k++) { const t = k / 22, a = t * 8.5, r = 17 * (1 - t * 0.8); g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r * 0.85); } g.stroke(); g.beginPath(); g.moveTo(X + 17, Y); g.quadraticCurveTo(X + 32, Y - 22, X + 47, Y); g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const x = (i * 211.7) % w, d = 4 + (i * 7.3) % 11; g.beginPath(); g.moveTo(x - 9, i % 2 ? 0 : h); g.lineTo(x + 2, i % 2 ? d : h - d); g.lineTo(x + 12, i % 2 ? 0 : h); g.fill(); } g.globalCompositeOperation = 'source-over';
}
function paintEye(g, w, h, red) {
  const R = 46, l0 = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5); l0.addColorStop(0, red ? '#4a0808' : '#e4ddd6'); l0.addColorStop(1, red ? '#1a0304' : '#b88a80'); g.fillStyle = l0; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2 + 3); let l = g.createRadialGradient(0, 0, 8, 0, 0, R); (red ? [[0, '#ffd0a0'], [0.3, '#ff3a20'], [0.75, '#c00d0d'], [1, 'rgba(50,0,0,0)']] : [[0, '#8a6a4a'], [0.5, '#5c4230'], [0.85, '#2c1d16'], [0.96, '#140c0a'], [1, 'rgba(20,12,10,0)']]).forEach((c) => l.addColorStop(...c)); g.fillStyle = l; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  for (let i = 0; i < 70; i++) { const a = i * 0.0898; g.strokeStyle = i % 2 ? (red ? 'rgba(255,170,90,.3)' : 'rgba(190,150,110,.25)') : 'rgba(20,4,2,.35)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); g.stroke(); }
  g.fillStyle = '#050203'; g.beginPath(); g.arc(0, 0, red ? 11 : 17, 0, 7); g.fill(); if (!red) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-12, -12, 6, 0, 7); g.fill(); } g.restore();
  l = g.createLinearGradient(0, h * 0.3, 0, h * 0.5); l.addColorStop(0, 'rgba(20,6,8,.8)'); l.addColorStop(1, 'rgba(20,6,8,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
}
function paintFace(g, w, h) {
  const X = (x) => w * (0.5 + x / 0.2), Y = (y) => h - ((y + 0.01) / 0.29) * h, dab = (x, y, rx, ry, c, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.scale(rx, ry); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, `rgba(${c})`); l.addColorStop(1, `rgba(${c.split(',').slice(0, 3)},0)`); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.fillStyle = '#d9a683'; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    dab(s * 0.08, 0.09, 170, 400, '190,112,92,.38'); dab(s * 0.045, 0.098, 110, 70, '170,84,70,.26'); dab(s * EX, EY + 0.0065, 128, 60, '120,56,52,.5'); dab(s * (EX + 0.012), EY + 0.004, 70, 40, '110,44,44,.4'); dab(s * EX, EY - 0.012, 90, 26, '206,120,104,.35'); dab(s * 0.013, 0.132, 34, 46, '150,76,62,.34'); dab(s * 0.0125, 0.0935, 26, 22, '150,64,52,.45'); dab(s * 0.0062, 0.0895, 15, 9, '70,20,20,.75');
    dab(s * 0.03, 0.134, 130, 40, '70,30,30,.5'); dab(s * 0.05, 0.078, 90, 120, '96,54,46,.34'); // 眼窩與面頰的陰影
  }
  dab(0, 0.045, 120, 34, '160,84,68,.32'); dab(0, 0.0, 420, 70, '130,66,58,.6'); dab(0, 0.18, 240, 90, '255,214,180,.4'); dab(0, 0.112, 16, 110, '255,222,196,.5'); dab(0, 0.0965, 18, 16, '255,230,210,.55');
  // 唇
  const L = (y, k) => [-0.0205, -0.012, -0.0035, 0, 0.0035, 0.012, 0.0205].map((x, i) => [X(x), Y(y + k[i])]), path = (a) => { g.moveTo(...a[0]); for (let i = 1; i < a.length - 1; i++) g.quadraticCurveTo(...a[i], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2); g.lineTo(...a.at(-1)); };
  g.fillStyle = '#9a5148'; g.beginPath(); path(L(0.0682, [0, 0.0048, 0.0072, 0.0058, 0.0072, 0.0048, 0])); path(L(0.0682, [0, -0.006, -0.0088, -0.0092, -0.0088, -0.006, 0]).reverse()); g.fill(); dab(0, 0.0632, 46, 13, '240,150,138,.6');
  g.strokeStyle = '#4f1a1e'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); path(L(0.0682, [0.0006, -0.0002, 0.0004, -0.0006, 0.0004, -0.0002, 0.0006])); g.stroke();
  // 左眼血污：眼周暗紅、向外噴濺、沿臉頰流下
  const q = (i) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); }; for (const [x, y, a, b, c] of [[EX, EY, 92, 60, '60,2,4,.95'], [EX + 0.008, EY + 0.008, 130, 74, '112,8,8,.8'], [EX + 0.014, EY - 0.01, 120, 90, '120,10,10,.62'], [EX + 0.02, EY - 0.03, 80, 120, '110,8,8,.4']]) dab(x, y, a, b, c);
  for (let i = 0; i < 9; i++) { const x = EX - 0.012 + (i / 8) * 0.034 + q(i) * 0.004, y0 = EY + 0.002, L1 = 0.018 + q(i + 7) * 0.05; g.strokeStyle = `rgba(${96 + q(i) * 50 | 0},4,6,${0.55 + q(i + 1) * 0.4})`; g.lineCap = 'round'; for (let k = 0; k < 16; k++) { const t = k / 16, px = x + Math.sin(t * 5 + i * 2) * 0.0012 + t * 0.004; g.lineWidth = (2.5 + q(i + 5) * 6) * (1 - t * 0.6) + (k === 15 ? 2 : 0); g.beginPath(); g.moveTo(X(px), Y(y0 - L1 * t)); g.lineTo(X(px + 0.0003), Y(y0 - L1 * (t + 0.07))); g.stroke(); } }
  for (let i = 0; i < 90; i++) { const a = q(i) * 6.28, d = 0.014 + q(i + 11) ** 2 * 0.05; g.fillStyle = `rgba(${90 + q(i) * 60 | 0},4,6,.8)`; g.beginPath(); g.ellipse(X(EX + 0.006 + Math.cos(a) * d), Y(EY + Math.sin(a) * d * 0.9), 1 + q(i + 2) * 5, 1 + q(i + 4) * 3, a, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,34,30,${q(i) * 0.18})`; g.beginPath(); g.arc(X((q(i + 20) - 0.5) * 0.14), Y(0.03 + q(i + 40) * 0.16), 3 + q(i) * 16, 0, 7); g.fill(); }
}
