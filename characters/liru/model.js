// 李儒的外觀：董卓系深紫金邊儒袍，左肩滑落、胸口大敞、袖褲破洞；鴉羽領、斜背藥瓶帶。
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, ring, at, merge, Parts, Skin, canvasTex, setDetail, rim, deform, weldNormals, surf, wire, edge, shell, smoothstep } from '../../src/modelkit.js';
import { rag, fist, claw } from '../../src/bodykit.js';
import { paintMaterials, hairTex, weaveOver, paintTex } from '../../src/look.js';
import { flaskGeo, glassMat, liquidMat } from '../../src/shots.js';
import { Cloth } from '../../src/cloth.js';
import { setHeadDetail } from '../../src/headkit.js';
import { buildHead, H } from './head.js';
import { brews } from './brews.js';
const N = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── 貼圖：回紋金邊
function fret(g, x, y, w, h, vertical) { // 沿長邊重複的回紋帶
  g.save(); g.translate(x, y); if (vertical) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; } g.fillStyle = '#1d0f26'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a4716'; g.lineWidth = h * 0.15; const draw = () => { g.beginPath(); g.moveTo(0, h * 0.07); g.lineTo(w, h * 0.07); g.moveTo(0, h * 0.93); g.lineTo(w, h * 0.93); const q = h * 1.15; for (let X = q * 0.15; X < w; X += q) { const u = h / 10; g.moveTo(X, u * 7.6); g.lineTo(X, u * 2.4); g.lineTo(X + u * 7.4, u * 2.4); g.lineTo(X + u * 7.4, u * 7.6); g.lineTo(X + u * 2.6, u * 7.6); g.lineTo(X + u * 2.6, u * 4.9); g.lineTo(X + u * 5, u * 4.9); } g.stroke(); }; draw(); g.strokeStyle = '#d9a648'; g.lineWidth = h * 0.085; draw(); g.restore();
}
const hem = (o = {}) => (g, w, h) => { const b = o.b || w * 0.085; if (o.left !== 0) fret(g, 0, 0, b, h, true); if (o.right !== 0) fret(g, w - b, 0, b, h, true); if (o.foot) fret(g, 0, h * o.foot, w, b * 1.15); if (o.mid) { g.strokeStyle = 'rgba(214,164,72,.85)'; g.lineWidth = w * 0.018; for (let i = 0; i < 5; i++) { const y = h * (0.14 + i * 0.15), s = w * 0.15; g.beginPath(); g.moveTo(w / 2, y - s); g.lineTo(w / 2 + s, y); g.lineTo(w / 2, y + s); g.lineTo(w / 2 - s, y); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(w / 2, y - s * 0.45); g.lineTo(w / 2 + s * 0.45, y); g.lineTo(w / 2, y + s * 0.45); g.lineTo(w / 2 - s * 0.45, y); g.closePath(); g.stroke(); } } };
function paintRobe(g, w, h) { // u：從左前襟繞到右前襟；v：上緣→腰。金襟、破洞、撕裂的上緣
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5a2f78'); l.addColorStop(1, '#3a1c52'); g.fillStyle = l; g.fillRect(0, 0, w, h); weaveOver(g, w, h, 1, 3);
  for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${i % 3 ? '16,6,22' : '120,140,60'},${N(i) * 0.16})`; g.beginPath(); g.ellipse(N(i * 3) * w, N(i * 7) * h, 8 + N(i) * 46, 8 + N(i * 2) * 40, 0, 0, 7); g.fill(); }
  const b = w * 0.032; fret(g, 0, 0, b, h, true); fret(g, w - b, 0, b, h, true); g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, k) => { g.beginPath(); for (let i = 0; i < 13; i++) { const a = i * 0.483, q = r * (0.45 + N(k * 11 + i) * 0.75); g.lineTo(x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 1.5); } g.fill(); }; for (let i = 0; i < 11; i++) hole((0.08 + N(i * 19 + 4) * 0.84) * w, (0.2 + N(i * 23 + 2) * 0.65) * h, w * (0.006 + N(i * 5) * 0.022), i); hole(w * 0.13, h * 0.66, w * 0.032, 31); hole(w * 0.88, h * 0.5, w * 0.03, 47);
  for (let i = 0; i < 46; i++) { const x = (i / 46) * w, d = h * 0.07 * N(i * 7) * (x < w * 0.4 ? 1.6 : 0.5); g.beginPath(); g.moveTo(x - 9, -1); g.lineTo(x + 4, d); g.lineTo(x + 18, -1); g.fill(); } g.globalCompositeOperation = 'source-over';
}
function paintBody(g, w, h) { // 裸露的上身：u 0.5 為正面；v 上＝頸根。鎖骨、胸骨、肋骨、腹溝
  const H2 = (i) => N(i + 77), dab = (x, y, rx, ry, c, a, r = 0) => { g.save(); g.translate(x * w, y * h); g.rotate(r); g.scale(rx * w, ry * h); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }, D = '74,40,46', L = '246,222,196'; g.fillStyle = '#c9a78b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) dab(H2(i), H2(i + 9), 0.02, 0.02, i % 2 ? D : L, 0.07);
  for (const s of [-1, 1]) { dab(0.5 + s * 0.085, 0.115, 0.09, 0.014, L, 0.8, s * -0.12); dab(0.5 + s * 0.085, 0.15, 0.1, 0.02, D, 0.75, s * -0.12); dab(0.5 + s * 0.07, 0.36, 0.06, 0.014, D, 0.75, s * 0.12); dab(0.5 + s * 0.07, 0.27, 0.05, 0.07, L, 0.35); dab(0.5 + s * 0.082, 0.315, 0.008, 0.01, '120,62,60', 0.9); for (let i = 0; i < 4; i++) { dab(0.5 + s * (0.075 + i * 0.008), 0.44 + i * 0.05, 0.05, 0.011, D, 0.55, s * 0.4); dab(0.5 + s * (0.075 + i * 0.008), 0.465 + i * 0.05, 0.05, 0.009, L, 0.35, s * 0.4); } dab(0.5 + s * 0.026, 0.62, 0.018, 0.12, L, 0.3); dab(0.5 + s * 0.05, 0.62, 0.014, 0.14, D, 0.5); }
  dab(0.5, 0.1, 0.02, 0.025, D, 0.8); dab(0.5, 0.3, 0.009, 0.14, D, 0.7); dab(0.5, 0.58, 0.007, 0.16, D, 0.65); for (const y of [0.53, 0.61, 0.69]) dab(0.5, y, 0.05, 0.008, D, 0.5); dab(0.5, 0.76, 0.008, 0.016, '50,24,26', 0.9);
  g.strokeStyle = 'rgba(92,44,104,.6)'; g.lineCap = 'round'; for (const [x, y, a] of [[0.56, 0.2, 1.3], [0.6, 0.16, 1.7], [0.44, 0.24, 2]]) { let X = x * w, Y = y * h, A = a; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); for (let i = 0; i < 9; i++) { A += (H2(i + X) - 0.5) * 1.3; X += Math.cos(A) * w * 0.011; Y += Math.sin(A) * h * 0.026; g.lineTo(X, Y); } g.stroke(); } // 紫筋
  for (let i = 0; i < 14; i++) dab(0.4 + H2(i * 3) * 0.24, 0.15 + H2(i * 5) * 0.6, 0.006 + H2(i) * 0.012, 0.008 + H2(i) * 0.014, '96,128,44', 0.35);
}
function materials() {
  const P = (o, r) => rim(new THREE.MeshStandardMaterial(o), ...(r || [])), tx = (base, dark, o) => rag(base, dark, o);
  return {
    robe: P({ map: canvasTex(2048, 1024, paintRobe), alphaTest: 0.5, roughness: 0.84, side: 2 }), lining: P({ color: '#4a1a3a', roughness: 0.9, side: 2 }),
    sleeve: P({ map: tx('#4c2668', 'rgba(20,6,30,.75)', { w: 1024, h: 512, tear: 0.42, strips: 15, holes: 9, bl: 1, seed: 33, sides: 0, draw: (g, w, h) => { fret(g, 0, h * 0.4, w, h * 0.13); } }), alphaTest: 0.5, roughness: 0.85, side: 2 }),
    pants: P({ map: tx('#33293c', 'rgba(14,8,18,.6)', { w: 512, h: 1024, tear: 0.1, strips: 7, holes: 16, bl: 1, seed: 52, sides: 0 }), alphaTest: 0.5, roughness: 0.9, side: 2 }),
    gold: P({ color: '#c08a3a', metalness: 1, roughness: 0.38, side: 2 }), leather: P({ color: '#3a251c', roughness: 0.6, side: 2 }), wrap: P({ color: '#9a8c74', roughness: 0.95, side: 2 }), red: P({ color: '#5c1428', roughness: 0.8, side: 2 }),
    hat: P({ color: '#2b1838', map: paintTex('cloth'), roughness: 0.7, side: 2 }), body: P({ map: canvasTex(1024, 1024, paintBody), roughness: 0.58 }), skin: P({ color: '#c9a78b', roughness: 0.56, side: 2 }), face: P({ roughness: 0.55 }), stain: P({ color: '#5d5a4a', roughness: 0.5 }), nail: new THREE.MeshStandardMaterial({ color: '#2c2433', roughness: 0.3 }),
    lash: new THREE.MeshStandardMaterial({ color: '#0e080c', roughness: 0.7, side: 2 }), hair: P({ map: hairTex('#0f0a12', '#34263e', '#8a739a'), roughness: 0.6, side: 2 }), tail: P({ map: hairTex('#0f0a12', '#30233a', '#7c668c', true), alphaTest: 0.45, roughness: 0.85, side: 2 }),
    feather: P({ map: hairTex('#0a0810', '#2a2040', '#6a5c98'), roughness: 0.5, side: 2 }), vial: new THREE.MeshStandardMaterial({ color: '#8fe03a', emissive: '#8fe03a', emissiveIntensity: 0.7 }),
  };
}

export function buildModel(rig, scene, detail = 1) {
  setDetail(detail); setHeadDetail(detail * 1.25); const M = paintMaterials(materials()); for (const n of ['gold', 'lash', 'nail', 'vial', 'feather']) M[n].userData.fine = true;
  const parts = new Parts(), b = rig.b, k = rig.sk, dt = Math.max(0.5, detail), HEAD = 1.07;
  const BUILD = { chest: [0.86, 0.84], waist: [0.82, 0.82], pelvis: [0.84, 0.86], ua: [0.78, 0.78], sp: [0.84, 0.84], fa: [0.82, 0.82], th: [0.82, 0.83], sh: [0.84, 0.85], ft: [0.9, 0.96] }, fat = (n) => BUILD[n] || BUILD[n.slice(0, 2)] || [1, 1], slim = (n, g) => { const [x, z] = fat(n); return x === 1 ? g : g.scale(x, 1, z); };
  const P = { add: (n, m, ...g) => parts.add(n, m, ...g.map((q) => slim(n, q))) }, K = new Skin(rig), limb0 = K.limb.bind(K); K.limb = (m, g, A, ...o) => limb0(m, slim(A, g), A, ...o);
  const fold = (amp, f1, f2, lo = -9, hi = 9) => (v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), m = smoothstep(lo, lo + 0.08, v.y) * smoothstep(hi, hi - 0.05, v.y), d = 1 + (Math.sin(v.y * f1 + a * 2) * 0.55 + Math.sin(v.y * f2 - a * 3 + 1.7) * 0.45 + Math.sin(a * 5 + v.y * 21) * 0.25) * amp * m / Math.max(r, 0.03); v.x *= d; v.z *= d; };
  const dense = (R, n) => { n = Math.max(8, Math.round(n * detail)); const o = []; for (let i = 0; i <= n; i++) { const y = R[0][0] + (R.at(-1)[0] - R[0][0]) * (i / n); let j = 0; while (j < R.length - 2 && y < R[j + 1][0]) j++; const t = (y - R[j][0]) / (R[j + 1][0] - R[j][0]), m = (c) => (R[j][c] || 0) * (1 - t) + (R[j + 1][c] || 0) * t; o.push([y, m(1), m(2), m(3), m(4)]); } return o; }, seg = (n) => Math.max(10, Math.round(n * dt));

  // ═════════ 皮膚：清瘦的四肢與裸露的胸膛
  const SA = [[0.06, 0.045, 0.048], [0.02, 0.06, 0.06], [-0.06, 0.056, 0.058], [-0.16, 0.047, 0.05], [-0.28, 0.04, 0.043], [-0.34, 0.043, 0.045], [-0.42, 0.042, 0.042], [-0.54, 0.031, 0.033], [-0.6, 0.027, 0.031]], SL = [[0.07, 0.085, 0.095], [-0.05, 0.1, 0.105], [-0.2, 0.086, 0.092], [-0.36, 0.064, 0.068], [-0.45, 0.056, 0.064, 0, 0.004], [-0.54, 0.054, 0.062, 0, -0.008], [-0.64, 0.052, 0.06, 0, -0.014], [-0.8, 0.036, 0.042, 0, -0.004], [-0.9, 0.036, 0.042]];
  const SV = [[0.055, 0.05, 0.054], [0.02, 0.074, 0.074], [-0.08, 0.078, 0.08], [-0.2, 0.078, 0.082], [-0.3, 0.076, 0.08], [-0.37, 0.082, 0.088], [-0.42, 0.088, 0.096]], PL = [[0.07, 0.09, 0.1], [-0.05, 0.112, 0.118], [-0.2, 0.108, 0.114], [-0.36, 0.1, 0.106], [-0.46, 0.094, 0.1], [-0.58, 0.082, 0.088, 0, -0.008], [-0.72, 0.068, 0.074, 0, -0.01]];
  for (const S of ['L', 'R']) { K.limb(M.skin, loft(dense(SA, 30), seg(20)), 'ua' + S, 'fa' + S, k.ua); K.limb(M.skin, loft(dense(SL, 30), seg(20)), 'th' + S, 'sh' + S, k.th, 0.08); K.limb(M.pants, deform(loft(dense(PL, 44), seg(30), 0, 360, false), fold(0.0045, 24, 52, -0.7, 0.02)), 'th' + S, 'sh' + S, k.th, 0.08); }
  const SRR = [[-0.1, 0.07, 0.072], [-0.18, 0.08, 0.084], [-0.3, 0.074, 0.08], [-0.4, 0.086, 0.094], [-0.5, 0.098, 0.106]]; // 左袖：滑到上臂中段、袖口撕爛
  K.limb(M.sleeve, deform(loft(dense(SRR, 34), seg(34), 0, 360, false), fold(0.008, 44, 77, -0.5, -0.08)), 'uaL', 'faL', k.ua); K.limb(M.sleeve, deform(loft(dense(SV, 40), seg(30), 0, 360, false), fold(0.0075, 44, 77, -0.44, 0.03)), 'uaR', 'faR', k.ua);
  const cy = k.hipY + k.waist + k.chest, TOR = [[0.3, 0.064, 0.062, 0, -0.006], [0.262, 0.115, 0.078, 0, -0.004], [0.235, 0.165, 0.1], [0.18, 0.19, 0.12, 0, 0.004], [0.1, 0.183, 0.132, 0, 0.008], [0.0, 0.16, 0.118, 0, 0.002], [-0.1, 0.146, 0.106], [-0.2, 0.152, 0.112], [-0.3, 0.165, 0.126], [-0.42, 0.08, 0.09]];
  const tw = (v) => (v.y > cy - 0.05 ? ['waist', 'chest', smoothstep(cy - 0.05, cy + 0.06, v.y)] : ['pelvis', 'waist', smoothstep(cy - 0.3, cy - 0.12, v.y)]), up = (R) => R.map(([y, ...r]) => [y + cy, ...r]);
  K.add(M.body, slim('chest', deform(loft(dense(up(TOR), 46), seg(48), -180, 180), (v) => { const y = v.y - cy, a = Math.abs(v.x); if (v.z > 0) v.z += 0.012 * Math.exp(-((a - 0.075) ** 2) / 0.004 - ((y - 0.13) ** 2) / 0.003) + 0.006 * Math.exp(-((a - 0.07) ** 2) / 0.004 - ((y - 0.222) ** 2) / 0.0002) - 0.007 * Math.exp(-(a ** 2) / 0.0004 - ((y - 0.1) ** 2) / 0.02); })), tw);
  const ny = cy + k.neck; K.add(M.skin, loft([[ny + 0.06, 0.038, 0.044, 0, -0.014], [ny + 0.02, 0.039, 0.045, 0, -0.014], [ny - 0.03, 0.042, 0.049, 0, -0.01], [ny - 0.1, 0.064, 0.06, 0, -0.006]], 22, 0, 360, false), (v) => ['chest', 'head', smoothstep(ny - 0.06, ny + 0.03, v.y)]);
  for (const s of [-1, 1]) K.add(M.skin, wire([[s * 0.048, ny + 0.03, -0.012], [s * 0.034, ny - 0.03, 0.022], [s * 0.01, ny - 0.085, 0.048]], 0.008, 0.005), (v) => ['chest', 'head', smoothstep(ny - 0.06, ny + 0.03, v.y)]); // 頸筋

  // ═════════ 儒袍：右肩覆著、左肩滑落，前襟敞到腰
  const RO = TOR.map(([y, x, z, a, c]) => [y, x + 0.016, z + 0.018, a || 0, c || 0]), open = (y) => 7 + 44 * smoothstep(-0.16, 0.26, y), top = (a) => { const A = ((a % 360) + 360) % 360, L = Math.exp(-(((A - 78) / 50) ** 2)); return 0.272 - 0.19 * L; }; // A 78 度附近是他的左肩
  const pt = (u, v) => { const yt = top(u * 360), y = yt + (-0.3 - yt) * v, op = open(y), a = op + 4 + u * (352 - 2 * op), ph = u * 6.283, f = (Math.sin(ph * 9 + v * 3) * 0.5 + Math.sin(ph * 17 - v * 5) * 0.3 + Math.sin(v * 21 + ph * 4) * 0.3) * 0.006 * smoothstep(0, 0.2, v) + 0.012 * Math.exp(-((v / 0.06) ** 2)), p = surf(RO, a, y, f); return p; };
  { const n = Math.round(110 * dt), m = Math.round(36 * dt), X = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = pt(i / n, j / m); X.push(p.x, p.y + cy, p.z); U.push(i / n, 1 - j / m); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); K.add(M.robe, slim('chest', weldNormals(g)), tw);
    const line = (f, r, o) => { const q = []; for (let i = 0; i <= 40; i++) { const p = f(i / 40); p.y += cy; q.push(p); } K.add(M.gold, slim('chest', wire(q, r, r, { seg: 60, sides: 6, flat: 0.6, ...o })), tw); }; line((t) => pt(0.0, 0.03 + t * 0.95), 0.0052); line((t) => pt(1.0, 0.03 + t * 0.95), 0.0052); line((t) => pt(0.034, 0.05 + t * 0.93), 0.003); line((t) => pt(0.966, 0.05 + t * 0.93), 0.003); }
  // ═════════ 鴉羽領：右肩到背後層層疊羽
  const plume = (bn, p, d, L, w) => { const e = p.clone().addScaledVector(d, L), m = p.clone().lerp(e, 0.5).addScaledVector(V(0, 1, 0), L * 0.16); P.add(bn, M.feather, wire([p, m, e], 1, 1, { flat: 0.16, sides: 5, seg: 9, out: V(d.x * 0.3, 1, d.z * 0.3), ease: (t) => w * Math.sin(Math.min(1, 0.14 + t * 0.9) * Math.PI) ** 0.7 + 0.0008 })); };
  for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const a = 168 + i * 10.2 + (r % 2) * 5 + N(i + r * 9) * 4, s = surf(RO, a, 0.268 - r * 0.022, 0.012 + r * 0.006), R = a / 57.3, d = V(Math.sin(R) * (0.75 + r * 0.14), -0.12 - r * 0.3 - N(i * 3 + r) * 0.2, Math.cos(R) * (0.75 + r * 0.14)).normalize(); plume('chest', s, d, 0.085 + N(i * 7 + r) * 0.06 + r * 0.012, 0.017 + N(i + r) * 0.006); }
  for (let i = 0; i < 9; i++) plume('spR', V(-0.03 - N(i) * 0.03, 0.062 - (i % 3) * 0.02, -0.085 + i * 0.021), V(-0.9, -0.35 - N(i * 5) * 0.4, (i - 4) * 0.12).normalize(), 0.13 + N(i * 3) * 0.05, 0.021);

  // ═════════ 寬腰封、丹爐扣、斜背藥瓶帶
  const BE = [[0.24, 0.166, 0.126], [0.16, 0.17, 0.132], [0.08, 0.18, 0.144], [-0.02, 0.194, 0.16], [-0.06, 0.2, 0.166]], BF = (v) => { const a = Math.atan2(v.x, v.z); v.y += Math.sin(a * 2 + 1) * 0.008; };
  P.add('pelvis', M.lining, deform(shell(BE, 0.2, 0.05, 0.004, 0.01, 0, 360, 60), BF)); P.add('pelvis', M.leather, deform(shell(BE, 0.145, 0.095, 0.014, 0.008, 0, 360, 56), BF)); P.add('pelvis', M.gold, ...[[0.2, 0.0052, 0.014], [0.05, 0.0052, 0.016], [0.145, 0.0034, 0.022], [0.095, 0.0034, 0.022]].map(([y, r, o]) => deform(edge(BE, y, r, 0, 360, o), BF)));
  const BK = (g) => at(g, 0.01, 0.118, 0.172, -4); P.add('pelvis', M.gold, BK(at(loft([[0.03, 0.036, 0.016], [0.018, 0.044, 0.02], [-0.012, 0.042, 0.02], [-0.034, 0.024, 0.014], [-0.04, 0.004, 0.004]], 18), 0, 0, 0)), BK(at(ring(0.039, 0.0048, 22), 0, 0.031, 0, 90, 0, 0, 1, 0.46, 1)), ...[-1, 1].flatMap((s) => [BK(at(ring(0.011, 0.0036, 14), s * 0.032, 0.046, 0)), BK(wire([[s * 0.022, -0.024, 0.008], [s * 0.031, -0.045, 0.014], [s * 0.026, -0.062, 0.012]], 0.0055, 0.0035)), BK(wire([[s * 0.044, 0.006, 0.006], [s * 0.078, 0.024, -0.004], [s * 0.104, 0.004, -0.026], [s * 0.13, 0.022, -0.056]], 0.0068, 0.0018, { flat: 0.6 }))])); P.add('pelvis', M.vial, BK(at(ball(0.011, 10, 8), 0, 0.002, 0.018, 0, 0, 0, 1, 1, 0.5)));
  const strap = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return surf(RO, -128 + t * 196, 0.262 - t * 0.28, 0.012); }); P.add('chest', M.leather, wire(strap, 0.0165, 0.0165, { flat: 0.24, seg: 44, sides: 8 })); // 右肩→左腰
  const keys = Object.keys(brews).filter((q) => q !== 'n'), vm = keys.map((q) => liquidMat(brews[q].color)); keys.forEach((q, i) => { const t = 0.5 + i * 0.1, p = surf(RO, -128 + t * 196, 0.262 - t * 0.28, 0.032), a = -128 + t * 196, put = (g) => at(g, p.x, p.y, p.z, 0, a, 16); vm[i].userData.fine = true; P.add('chest', vm[i], put(loft([[0.01, 0.0095, 0.0095], [-0.026, 0.0105, 0.0105], [-0.034, 0.004, 0.004]], 10))); P.add('chest', M.gold, put(at(cyl(0.0115, 0.0115, 0.008, 10), 0, 0.014, 0)), put(at(ring(0.0125, 0.003, 12), 0, -0.01, 0, 90))); P.add('chest', M.leather, put(at(cyl(0.006, 0.008, 0.014, 8), 0, 0.024, 0))); });
  // 腰側掛瓶與藥囊
  const g0 = flaskGeo(0.62), hang = (g, x, y, z, rz) => at(g.clone(), x, y, z, 180, 0, rz), gl = glassMat(); for (const [x, z, q, rz] of [[0.172, 0.05, 1, 8], [0.18, -0.03, 4, -6]]) { P.add('pelvis', vm[q], hang(g0.liquid, x, 0.045, z, rz)); P.add('pelvis', gl, hang(g0.glass, x, 0.045, z, rz)); P.add('pelvis', M.gold, hang(g0.trim, x, 0.045, z, rz)); } P.add('pelvis', M.leather, at(deform(ball(0.05, 14, 10), (v) => { v.y *= 1.1; if (v.y > 0.02) { v.x *= 0.7; v.z *= 0.7; } }), -0.178, 0.0, 0.05), at(ring(0.03, 0.006, 16), -0.178, 0.034, 0.05, 90));

  for (const S of ['L', 'R']) { // 綁腿與破雲履
    P.add('sh' + S, M.wrap, ...Array.from({ length: 7 }, (_, i) => shell([[0, 0.056, 0.064, 0, -0.012], [-0.14, 0.055, 0.063, 0, -0.012], [-0.28, 0.046, 0.052, 0, -0.006], [-0.44, 0.042, 0.05]], -0.19 - i * 0.032, -0.228 - i * 0.032, 0.002 + (i % 2) * 0.003, 0.004, 0, 360, 26)));
    const BO = (v) => { const t = smoothstep(0.05, 0.2, v.z); v.y += t * t * 0.034 * smoothstep(0.14, 0.2, v.z); v.x *= 1 - t * 0.38; }; P.add('ft' + S, M.lining, deform(loft(dense([[0.05, 0.046, 0.054, 0, 0.002], [0.01, 0.048, 0.064, 0, 0.008], [-0.03, 0.05, 0.11, 0, 0.044], [-0.074, 0.05, 0.132, 0, 0.062]], 14), 28), BO)); P.add('ft' + S, M.leather, deform(loft([[-0.07, 0.055, 0.14, 0, 0.064], [-0.09, 0.054, 0.139, 0, 0.064]], 28), BO)); P.add('ft' + S, M.gold, deform(edge([[0.05, 0.046, 0.054, 0, 0.002], [0.01, 0.048, 0.064, 0, 0.008]], 0.046, 0.0045, 0, 360, 0.002), BO), wire([[0, -0.035, 0.172], [0, 0.0, 0.198], [0, 0.03, 0.188], [0, 0.03, 0.168]], 0.009, 0.004));
  }
  // ═════════ 手與前臂：左前臂纏布、指尖染毒；右袖外翻
  P.add('haR', M.skin, fist(-1)); claw(P, M, rig, { tip: M.stain, nailLen: 1.9 }); P.add('haL', M.skin, at(ball(0.0255, 14, 10), 0.008, 0.052, 0, 0, 0, 0, 0.95, 1.2, 1.05)); P.add('faL', M.skin, loft([[-0.235, 0.038, 0.04], [-0.29, 0.034, 0.037], [-0.325, 0.031, 0.034]], 16));
  const FA = [[0, 0.05, 0.054], [-0.1, 0.05, 0.052], [-0.28, 0.037, 0.04]]; P.add('faL', M.wrap, ...Array.from({ length: 6 }, (_, i) => deform(shell(FA, -0.125 - i * 0.025, -0.155 - i * 0.025, 0.002 + (i % 2) * 0.0025, 0.003, 0, 360, 24), (v) => { v.y += v.x * 0.16; })), wire([[0.03, -0.27, 0.03], [0.05, -0.31, 0.035], [0.045, -0.37, 0.03]], 0.008, 0.004, { flat: 0.3 })); P.add('faL', M.gold, at(ring(0.043, 0.0055, 24), 0, -0.116, 0, 90)); P.add('haR', M.gold, at(ring(0.034, 0.007, 20), -0.012, 0.056, 0, 90));

  buildHead(P, M);
  // ═════════ 燒瓶（武器骨）
  const G = flaskGeo(1.05), hand = new THREE.Group(), lq = new THREE.Mesh(G.liquid, vm[0]), gs = new THREE.Mesh(G.glass, gl), tr = new THREE.Mesh(G.trim, M.gold); gs.renderOrder = 2; lq.castShadow = true; hand.add(lq, gs, tr); hand.position.y = 0.01; b.weapon.add(hand);
  parts.build(b); K.build(); b.head.scale.setScalar(HEAD);

  // ═════════ 布料
  const cl = (base, dark, o) => rim(new THREE.MeshStandardMaterial({ map: rag(base, dark, o), alphaTest: 0.5, roughness: 0.84, side: 2, defines: { STANDARD: '', PAINTED: '0.26' } }), '#b08aff', 3, 0.25), DK = 'rgba(18,6,26,.7)';
  const BACK = cl('#4a2466', DK, { w: 1024, h: 1536, tear: 0.34, strips: 9, holes: 20, bl: 1, seed: 4, draw: hem({ b: 70, foot: 0.62 }) }), SIDE = cl('#4f286c', DK, { tear: 0.36, strips: 5, holes: 9, bl: 1, seed: 12, draw: hem({ right: 0 }) }), SIDE2 = cl('#43205c', DK, { tear: 0.4, strips: 5, holes: 10, bl: 1, seed: 19, draw: hem({ left: 0 }) }), MID = cl('#2a1638', DK, { tear: 0.14, strips: 3, holes: 3, bl: 1, seed: 26, draw: hem({ b: 46, mid: 1 }) }), INN = cl('#5e1838', DK, { tear: 0.34, strips: 5, holes: 8, bl: 1, seed: 29 }), SLV = cl('#4c2668', DK, { w: 768, h: 768, tear: 0.44, strips: 7, holes: 8, bl: 1, seed: 41, draw: hem({ b: 44, right: 0, foot: 0.42 }) }), RIB = cl('#7a5a24', DK, { w: 128, h: 512, tear: 0.1, strips: 2, holes: 1, bl: 0, seed: 7 });
  const C = (o) => new Cloth(scene, o), pel = b.pelvis, hy = (y) => H.fitY(y);
  const T = [
    C({ cols: 11, rows: 14, len: 1.0, pins: [[0.17, 0.06, -0.06], [-0.17, 0.06, -0.06]], back: 0.11, width: (r) => 1.15 + r * 1.0, bone: pel, mat: BACK, behind: 0.02, pad: 0.03 }),
    C({ cols: 9, rows: 11, len: 0.84, pins: [[0.165, 0.05, -0.05], [-0.165, 0.05, -0.05]], back: 0.1, width: (r) => 1.1 + r * 0.7, bone: pel, mat: INN, behind: 0.02, pad: 0.01 }),
    C({ cols: 3, rows: 10, len: 0.66, pins: [[-0.05, 0.05, 0.168], [0.05, 0.05, 0.168]], back: -0.012, width: () => 1, bone: pel, mat: MID, wind: 0.3, pad: 0.045 }),
    C({ cols: 5, rows: 12, len: 0.92, pins: [[0.05, 0.055, 0.166], [0.168, 0.055, 0.07]], width: (r) => 1.1 + r * 0.7, bone: pel, mat: SIDE, wind: 0.5, pad: 0.03 }), C({ cols: 5, rows: 12, len: 0.8, pins: [[-0.168, 0.055, 0.07], [-0.05, 0.055, 0.166]], width: (r) => 1.1 + r * 0.7, bone: pel, mat: SIDE2, wind: 0.5, pad: 0.03 }),
    C({ cols: 5, rows: 11, len: 0.86, pins: [[0.172, 0.05, 0.07], [0.166, 0.05, -0.07]], width: (r) => 1.1 + r * 0.7, bone: pel, mat: SIDE2, wind: 0.6, pad: 0.03 }), C({ cols: 5, rows: 11, len: 0.9, pins: [[-0.166, 0.05, -0.07], [-0.172, 0.05, 0.07]], width: (r) => 1.1 + r * 0.7, bone: pel, mat: SIDE, wind: 0.6, pad: 0.03 }),
    // 右手廣袖：沿前臂垂下
    C({ cols: 6, rows: 9, len: 0.44, pins: [[-0.02, 0.0, -0.05], [-0.01, -0.25, -0.02]], width: (r) => 1.05 + r * 0.55, bone: b.faR, mat: SLV, wind: 0.7, pad: 0.02 }), C({ cols: 5, rows: 8, len: 0.36, pins: [[0.02, -0.02, 0.04], [0.01, -0.24, 0.03]], width: (r) => 1.05 + r * 0.5, bone: b.faR, mat: SLV, wind: 0.7, pad: 0.02 }),
    C({ cols: 4, rows: 7, len: 0.26, pins: [[0.02, 0.02, -0.07], [0.02, -0.14, -0.06]], width: (r) => 1.1 + r * 0.5, bone: b.faL, mat: SLV, wind: 0.8, pad: 0.02 }),
    // 冠纓
    ...[-1, 1].map((s) => C({ cols: 2, rows: 9, len: 0.34 + (s > 0 ? 0.08 : 0), pins: [[s * 0.052 - 0.008, hy(0.262), -0.03], [s * 0.052 + 0.008, hy(0.262), -0.022]], width: () => 1, bone: b.head, mat: RIB, wind: 1.2, grav: 8 })),
    // 披散的長髮
    ...Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = (100 + t * 160) / 57.3, x = Math.sin(a) * 0.066, z = -0.014 + Math.cos(a) * 0.082, c = Math.cos(a) * 0.019, e = -Math.sin(a) * 0.019; return C({ cols: 3, rows: 11, len: 0.34 + N(i + 3) * 0.26, pins: [[x - c, hy(0.1), z - e], [x + c, hy(0.1), z + e]], width: (r) => 1.2 + Math.sin(Math.pow(r, 0.7) * 2.9) * 0.7 - r * 0.5, bone: b.head, mat: M.tail, grav: 7 + N(i) * 4, wind: 1.1 + N(i + 7) * 1.2, pad: -0.02 }); }),
  ];
  const boneOf = (q) => Object.keys(b).find((n) => b[n] === q); for (const c of T) { const [x, z] = fat(boneOf(c.bone)); if (x !== 1) { c.pins = c.pins.map((q) => [q[0] * x, q[1], q[2] * z]); c.back *= z; c.topW = Math.hypot(...[0, 1, 2].map((i) => c.pins[1][i] - c.pins[0][i])); } }
  const balls = [['chest', 0, 0.12, -0.01, 0.21], ['chest', 0.11, 0.2, -0.02, 0.13], ['chest', -0.11, 0.2, -0.02, 0.15], ['pelvis', 0, 0, 0, 0.2], ['thL', 0.02, -0.1, 0, 0.15], ['thR', -0.02, -0.1, 0, 0.15], ['thL', 0.02, -0.25, 0, 0.145], ['thR', -0.02, -0.25, 0, 0.145], ['thL', 0.01, -0.38, 0, 0.13], ['thR', -0.01, -0.38, 0, 0.13], ['shL', 0, -0.08, 0, 0.105], ['shR', 0, -0.08, 0, 0.105], ['shL', 0, -0.28, 0, 0.085], ['shR', 0, -0.28, 0, 0.085]]
    .map(([n, x, y, z, r]) => ({ bone: b[n], l: V(x * fat(n)[0], y, z), v: V(0, 0, 0), r: r * fat(n)[0], x: 0, y: 0, z: 0 }));
  setDetail(1); let cur = '';
  return {
    meshes: T.map((c) => c.mesh), base: [0, 0.04, 0], tip: [0, 0.26, 0],
    setFlask(key, vis, lv, lm) { hand.visible = vis; lq.visible = lv > 0; if (key !== cur) { cur = key; lq.material = lm[key]; } hand.scale.setScalar(1 + Math.max(0, lv - 1) * 0.16); },
    update(d) { for (const s of balls) { s.v.copy(s.l).applyMatrix4(s.bone.matrixWorld); s.x = s.v.x; s.y = s.v.y; s.z = s.v.z; } for (const c of T) c.update(d, balls); }, reset() { T.forEach((c) => (c.init = false)); },
  };
}
