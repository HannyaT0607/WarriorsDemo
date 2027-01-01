// 頭部雕塑工具：用截面＋起伏函式雕出頭型，回傳貼面座標工具與臉部組裝函式。新角色只要傳參數。
// o：{ SEC, EX, EY, relief(x,y,G), lidU, lidL, PROP, WIDE }，省略就用預設骨相
import * as THREE from 'three';
import { paintFace, paintEye } from './facepaint.js';
import { ball, at, wire, weldNormals, canvasTex, smoothstep } from './modelkit.js';
let DT = 1; export const setHeadDetail = (d) => { DT = Math.max(0.5, d); };
export function sculpt(o = {}) {
// y, 半寬, 前緣 z, 後緣 z
const SEC = o.SEC || [[0.267, 0.002, -0.018, -0.022], [0.262, 0.026, 0.012, -0.05], [0.25, 0.046, 0.038, -0.074], [0.232, 0.061, 0.06, -0.092], [0.205, 0.0725, 0.0785, -0.105], [0.175, 0.0768, 0.0868, -0.108], [0.145, 0.077, 0.0885, -0.103], [0.12, 0.0757, 0.0872, -0.094], [0.095, 0.0728, 0.0862, -0.081], [0.07, 0.0658, 0.0852, -0.065], [0.048, 0.0535, 0.084, -0.05], [0.03, 0.0405, 0.082, -0.038], [0.014, 0.0262, 0.077, -0.022], [0.004, 0.0125, 0.07, 0.002], [-0.003, 0.0015, 0.054, 0.036]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function sec(y) { let i = 0; while (i < SEC.length - 2 && y < SEC[i + 1][0]) i++; const A = SEC[Math.max(0, i - 1)], B = SEC[i], C = SEC[i + 1], D = SEC[Math.min(SEC.length - 1, i + 2)], t = Math.min(1, Math.max(0, (y - B[0]) / (C[0] - B[0]))); return [1, 2, 3].map((k) => cr(A[k], B[k], C[k], D[k], t)); }
// 下頜以下的截面中心往前移，讓下巴底部圓順收口
const mid = (y, zf, zb) => Math.max(0, (zf + zb) / 2) * smoothstep(0.052, 0.004, y);
const G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const EX = o.EX ?? 0.0336, EY = o.EY ?? 0.1268; // 眼睛中心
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
  return z + (o.relief ? o.relief(x, y, G) : 0);
}
function faceZ(x, y) { const [rx, zf] = sec(y); const c = mid(y, zf, sec(y)[2]); return c + (zf - c) * Math.pow(Math.max(0, 1 - (x / rx) ** 2), 0.4) + relief(x, y) * smoothstep(-0.003, 0.022, y); }
const onFace = (x, y, o = 0) => new THREE.Vector3(x, y, faceZ(x, y) + o);
function scalp(a, y, off = 0) { const [rx, zf, zb] = sec(y), r = (a * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r), m = mid(y, zf, zb), zr = c > 0 ? zf - m : m - zb, p = new THREE.Vector3(s * rx, y, m + Math.sign(c) * Math.pow(Math.abs(c), 0.8) * zr), n = new THREE.Vector3(s / rx, 0, c / zr).normalize(); n.y = smoothstep(0.17, 0.262, y) * 1.6; n.normalize(); return p.addScaledVector(n, off); }

function skull() {
  const D = DT, rows = Math.round(150 * D), cols = Math.round(128 * D), P = [], U = [], I = [];
  for (let i = 0; i <= rows; i++) { const y = 0.267 - 0.27 * (i / rows); for (let j = 0; j <= cols; j++) { const t = (j / cols) * 2 - 1, a = 180 * (0.42 * t + 0.58 * t * t * t), q = scalp(a, y); if (Math.abs(a) < 88) q.z = faceZ(Math.max(-0.0999, Math.min(0.0999, q.x)), y) * 1; P.push(q.x, q.y, q.z); U.push(0.5 + q.x / 0.2, (y + 0.01) / 0.29); if (i < rows && j < cols) { const e = i * (cols + 1) + j; I.push(e, e + cols + 1, e + 1, e + 1, e + cols + 1, e + cols + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return weldNormals(g);
}
// 鳳眼：上下眼瞼曲線，u∈[-1,1]（-1 內眼角、1 外眼角）
const lidU = o.lidU || ((u) => 0.0056 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.1) / (u > 0.1 ? 0.9 : 1.1), 2.4)), 0.8) + 0.0032 * (u + 0.1)), lidL = o.lidL || ((u) => -0.0058 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.12) / (u > 0.12 ? 0.88 : 1.12), 2.2)), 0.8) * 0.82 + 0.0032 * (u + 0.1));
function eye(s) {
  const n = 22, m = 10, P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n) * 2 - 1, v = j / m, y = lidL(u) + (lidU(u) - lidL(u)) * v, x = u * 0.0188, bulge = 0.0042 * (1 - u * u * 0.8) * (0.72 + 0.28 * Math.sin(v * Math.PI)); P.push(s * (EX + x), EY + y, faceZ(EX, EY) + bulge - Math.abs(x) * 0.05 - x * 0.17); U.push(0.5 + x / 0.04, 0.5 + (y - 0.0021) / 0.04); if (i < n && j < m) { const e = i * (m + 1) + j; s > 0 ? I.push(e, e + m + 1, e + 1, e + 1, e + m + 1, e + m + 2) : I.push(e, e + 1, e + m + 1, e + 1, e + m + 2, e + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const lidPt = (s, u, f, o = 0.0044, dy = 0) => { const x = u * 0.0191, b = 0.0042 * (1 - Math.min(1, u * u) * 0.8); return new THREE.Vector3(s * (EX + x), EY + f(Math.max(-1, Math.min(1, u))) + dy, faceZ(EX, EY) + b - Math.abs(x) * 0.05 - x * 0.17 + o - 0.0032); };

// ── 五官比例校正：雕塑完成後，用一條平滑曲線重新分配垂直比例（調臉長、額高只動這裡）
//   [雕塑時的 y, 最終 y]。目標：眉→鼻底＝鼻底→下巴，頭高寬比約 1.5
const PROP = o.PROP || [[-0.12, -0.101], [-0.003, 0.0158], [0.03, 0.0378], [0.057, 0.0552], [0.0685, 0.0652], [0.0935, 0.0882], [0.1275, 0.1258], [0.15, 0.1468], [0.2, 0.1895], [0.267, 0.2475], [0.45, 0.4305]];
//   臉寬倍率：[雕塑時的 y, 倍率]，下半臉收窄讓輪廓成鵝蛋形
const WIDE = o.WIDE || [[-0.01, 0.9], [0.03, 0.9], [0.055, 0.88], [0.08, 0.875], [0.11, 0.91], [0.14, 0.935], [0.2, 0.94], [0.3, 0.95]];
const fitX = (y) => { if (y <= WIDE[0][0]) return WIDE[0][1]; for (let i = 1; i < WIDE.length; i++) if (y < WIDE[i][0]) return WIDE[i - 1][1] + (WIDE[i][1] - WIDE[i - 1][1]) * smoothstep(WIDE[i - 1][0], WIDE[i][0], y); return WIDE.at(-1)[1]; };
const slope = PROP.map((_, i) => { if (!i || i === PROP.length - 1) return 1; const a = (PROP[i][1] - PROP[i - 1][1]) / (PROP[i][0] - PROP[i - 1][0]), b = (PROP[i + 1][1] - PROP[i][1]) / (PROP[i + 1][0] - PROP[i][0]); return (2 * a * b) / (a + b); });
function fitY(y) {
  const n = PROP.length; if (y <= PROP[0][0]) return y + PROP[0][1] - PROP[0][0]; if (y >= PROP[n - 1][0]) return y + PROP[n - 1][1] - PROP[n - 1][0];
  let i = 0; while (y > PROP[i + 1][0]) i++; const [x0, y0] = PROP[i], [x1, y1] = PROP[i + 1], h = x1 - x0, t = (y - x0) / h, u = t * t, w = u * t;
  return (2 * w - 3 * u + 1) * y0 + (w - 2 * u + t) * h * slope[i] + (3 * u - 2 * w) * y1 + (w - u) * h * slope[i + 1];
}
function fit(g) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), d = (fitY(y + 1e-4) - fitY(y - 1e-4)) / 2e-4, sx = fitX(y), a = n.getX(i) / sx, b = n.getY(i) / d, c = n.getZ(i), l = Math.hypot(a, b, c) || 1; p.setX(i, p.getX(i) * sx); p.setY(i, fitY(y)); n.setXYZ(i, a / l, b / l, c / l); } return g; }


// 臉、眼、睫毛、耳。face：facepaint 參數；eyes：[右眼, 左眼] 的 paintEye 參數
function addFace(P, M, face, eyes) {
  const Z = new THREE.Vector3(0, 0, 1), us = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1]; M.face.map = canvasTex(1536, 1536, (g, w, h) => paintFace(g, w, h, { EX, EY, ...face })); P.add('head', M.face, skull());
  for (const s of [-1, 1]) {
    const e = eyes[s > 0 ? 1 : 0], m = (M['eye' + (s > 0 ? 'L' : 'R')] = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => paintEye(g, w, h, e)), roughness: 0.25, defines: { STANDARD: '', PAINTED: '0.45' } })); if (e.glow) { m.emissive.set(e.glow); m.emissiveMap = m.map; m.emissiveIntensity = 0.75; } P.add('head', m, eye(s));
    P.add('head', M.lash, wire([...us.map((u) => lidPt(s, u, lidU, 0.0046, 0.0004)), lidPt(s, 1.2, lidU, 0.0032, 0.0018)], 1, 1, { flat: 0.6, out: Z, sides: 6, seg: 26, ease: (t) => 0.0005 + 0.0015 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86) ** 0.8 * (t > 0.86 ? (1 - t) * 6 + 0.12 : 1) }));
    P.add('head', M.lash, wire(us.map((u) => lidPt(s, u, lidL, 0.0036, -0.0002)), 0.0002, 0.0006, { flat: 0.5, out: Z, sides: 4, seg: 18 }));
    P.add('head', M.skin, wire(us.map((u) => lidPt(s, u * 1.05, lidU, 0.0033, 0.0031)), 0.0009, 0.0009, { flat: 0.7, out: Z, sides: 8, seg: 28, ease: (t) => 0.0003 + 0.0018 * Math.sin(t * Math.PI) }));
    P.add('head', M.skin, wire([[s * 0.074, 0.095, 0.002], [s * 0.081, 0.108, -0.01], [s * 0.086, 0.132, -0.016], [s * 0.082, 0.146, -0.006], [s * 0.076, 0.138, 0.006], [s * 0.075, 0.116, 0.004]], 0.005, 0.004), at(ball(0.012, 8, 6), s * 0.076, 0.12, -0.004, 0, 0, 0, 0.5, 1.7, 1));
  }
}
return { EX, EY, G, faceZ, onFace, scalp, fitY, fitX, fit, addFace };
}
