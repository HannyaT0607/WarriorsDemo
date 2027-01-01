// 李存孝的外觀：黑鐵裂金甲、染血破黃披風、獸首勾刃斧。骨頭座標慣例同玄戈。
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, ring, at, merge, Parts, Skin, canvasTex, setDetail, rim, deform, weldNormals, surf, wire, scroll, edge, shell, smoothstep } from '../../src/modelkit.js';
import { paintMaterials, hairTex, paintTex, weaveOver } from '../../src/look.js';
import { Cloth } from '../../src/cloth.js';
import { buildHead, fitY, setHeadDetail } from './head.js';

const N = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ═════════ 貼圖
const grey = (w, h, d, rep) => { const t = canvasTex(w, h, d, rep); t.colorSpace = THREE.NoColorSpace; return t; };
function blood(g, w, h, n, seed, dir = 0.9) { // 潑濺＋拖痕
  for (let i = 0; i < n; i++) { const x = N(i + seed) * w, y = N(i * 3 + seed) * h, r = (0.02 + N(i * 7 + seed) * 0.07) * w, l = g.createRadialGradient(0, 0, 0, 0, 0, r), c = 70 + N(i) * 50 | 0; l.addColorStop(0, `rgba(${c},6,12,.9)`); l.addColorStop(0.6, `rgba(${c},6,12,.6)`); l.addColorStop(1, `rgba(${c},6,12,0)`); g.save(); g.translate(x, y); g.rotate(dir + N(i * 5) * 0.5); g.scale(1, 1.6 + N(i * 11) * 2.4); g.fillStyle = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${c},4,10,.8)`; g.beginPath(); g.arc(x + (N(i * 13 + k) - 0.5) * r * 4, y + (N(i * 17 + k) - 0.5) * r * 5, 1 + N(k + i) * r * 0.11, 0, 7); g.fill(); } }
}
function rag(base, dark, o = {}) { // 破布：直向皺褶、髒污、血、撕裂的下襬與破洞
  const { w = 512, h = 1024, tear = 0.22, holes = 8, bl = 7, seed = 1, sides = 0.05, strips = 9 } = o;
  return canvasTex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = N(i + seed) * w, W = 4 + N(i * 3) * w * 0.05, l = g.createLinearGradient(x - W, 0, x + W, 0), k = i % 2; l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, k ? 'rgba(20,8,2,.28)' : 'rgba(255,226,150,.16)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - W, N(i) * h * 0.4, W * 2, h); }
    for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(40,20,10,${N(i) * 0.13})`; g.beginPath(); g.ellipse(N(i * 5) * w, N(i * 9) * h, 4 + N(i) * 40, 4 + N(i * 2) * 60, 0, 0, 7); g.fill(); }
    weaveOver(g, w, h, 0.9); const l = g.createLinearGradient(0, h * 0.45, 0, h); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, dark); g.fillStyle = l; g.fillRect(0, 0, w, h); blood(g, w, h, bl, seed + 5); blood(g, w, h * 1.0, Math.round(bl * 0.6), seed + 40, -0.6);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-2, h + 2); const n = strips; for (let i = 0; i <= n; i++) { const x = (i / n) * w, d = h * tear * (0.25 + N(i * 7 + seed) * 0.9); g.lineTo(x - w / n * 0.16, h - d * 0.15 * N(i)); for (let k = 1; k < 6; k++) g.lineTo(x - (w / n) * 0.14 * (1 - k / 6) + (N(i * 31 + k) - 0.5) * 9, h - (d * k) / 6); g.lineTo(x, h - d); for (let k = 5; k > 0; k--) g.lineTo(x + (w / n) * 0.16 * (1 - k / 6) + (N(i * 37 + k) - 0.5) * 9, h - (d * k) / 6); } g.lineTo(w + 2, h + 2); g.fill();
    for (let i = 0; i < n * 3; i++) { const x = N(i * 3 + seed) * w, d = h * 0.03 * N(i + 2); g.beginPath(); g.moveTo(x - 10, h + 1); g.lineTo(x, h - d); g.lineTo(x + 10, h + 1); g.fill(); }
    for (let i = 0; i < holes; i++) { const x = (0.1 + N(i * 19 + seed) * 0.8) * w, y = h * (0.5 + N(i * 23 + seed) * 0.4), r = w * (0.008 + N(i) * 0.03); g.beginPath(); for (let k = 0; k < 11; k++) { const a = k * 0.571, q = r * (0.5 + N(i * 11 + k)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 2.2); } g.fill(); }
    if (sides) for (let i = 0; i < 26; i++) { const y = h * (0.2 + N(i * 29 + seed) * 0.8), d = w * sides * N(i * 41) * (0.4 + y / h), e = i % 2; g.beginPath(); g.moveTo(e ? 0 : w, y - 16); g.lineTo(e ? d : w - d, y + 6); g.lineTo(e ? 0 : w, y + 22); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  });
}
function materials() {
  const worn = grey(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { const v = N(i) * 130 + 60; g.strokeStyle = `rgba(${v},${v},${v},.4)`; g.lineWidth = N(i + 9) * 2; const x = N(i * 3) * w, y = N(i * 7) * h, a = N(i * 11) * 6.3, l = N(i * 13) * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(20,20,20,${N(i) * 0.4})`; g.beginPath(); g.arc(N(i * 5) * w, N(i * 17) * h, N(i * 19) * 6, 0, 7); g.fill(); } }, [2, 2]);
  const weave = grey(128, 128, (g) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = (x + y) % 2 ? 150 + (x % 2) * 30 : 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 4, y * 4, 4, 4); } }, [9, 9]);
  const grain = grey(256, 256, (g, w, h) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = N(i) * 120 + 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.ellipse(N(i * 3) * w, N(i * 7) * h, 1 + N(i) * 4, 1 + N(i + 1) * 3, N(i) * 3, 0, 7); g.fill(); } }, [3, 3]);
  // 裂金紋：暗鐵上蝕刻的金色裂線
  const crack = (bg, rep) => canvasTex(512, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, bg[0]); l.addColorStop(0.55, bg[1]); l.addColorStop(1, bg[0]); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '120,104,96' : '6,4,8'},${N(i) * 0.22})`; g.beginPath(); g.arc(N(i * 3) * w, N(i * 7) * h, N(i * 11) * 9, 0, 7); g.fill(); } const run = (x, y, a, L, W) => { const P = [[x, y]]; for (let k = 0; k < L; k++) { a += (N(x * 1.7 + k * 3.3 + y) - 0.5) * 1.5; x += Math.cos(a) * 19; y += Math.sin(a) * 19; P.push([x, y]); if (N(k * 9.1 + x) > 0.7 && L > 4) run(x, y, a + (N(k + y) > 0.5 ? 1 : -1), L - 4, W * 0.7); } for (const [c, q] of [['rgba(0,0,0,.7)', W + 5], ['#8f672c', W + 2.5], ['#f0c068', W * 0.8]]) { g.strokeStyle = c; g.lineWidth = q; g.lineJoin = 'bevel'; g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.stroke(); } }; for (let i = 0; i < 24; i++) run(N(i * 31 + 2) * w, N(i * 47 + 5) * h, N(i * 5) * 6.3, 13, 3.6); }, rep);
  const strand = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#100c0c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 460; i++) { const v = N(i), x = N(i * 3) * w; g.strokeStyle = v > 0.75 ? 'rgba(96,74,64,.36)' : v > 0.4 ? 'rgba(46,35,32,.55)' : 'rgba(4,2,4,.7)'; g.lineWidth = 0.6 + N(i + 5) * 1.8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.6, x + 2, h); g.stroke(); } });
  const tail = canvasTex(256, 1024, (g, w, h) => { g.drawImage(strand.image, 0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const x = (i / 25) * w, d = h * (0.2 + N(i * 7) * 0.62), W = 4 + N(i) * 13; g.beginPath(); g.moveTo(x - W, h); g.lineTo(x + (N(i + 2) - 0.5) * 12, h - d); g.lineTo(x + W, h); g.fill(); } g.globalCompositeOperation = 'source-over'; });
  const clothMap = paintTex('cloth').clone(); clothMap.repeat.set(2, 1); clothMap.needsUpdate = true;
  const P = (o, r) => rim(new THREE.MeshPhysicalMaterial(o), ...(r || [])), S = (o, r) => rim(new THREE.MeshStandardMaterial(o), ...(r || [])), warm = ['#ff9a5a', 3, 0.4];
  return {
    iron: P({ map: crack(['#2a2327', '#463b3f'], [2, 1]), metalness: 0.62, roughness: 0.46, clearcoat: 0.25, clearcoatRoughness: 0.4, bumpMap: worn, bumpScale: 0.9, side: 2 }, warm),
    dark: P({ color: '#4a3f42', metalness: 0.6, roughness: 0.45, clearcoat: 0.2, bumpMap: worn, bumpScale: 0.8, side: 2 }, warm),
    gold: S({ color: '#b98335', metalness: 1, roughness: 0.38, roughnessMap: worn, bumpMap: worn, bumpScale: 0.6, side: 2 }, ['#ffcf90', 2.5, 0.4]),
    bone: S({ color: '#8f6a35', metalness: 0.85, roughness: 0.42, bumpMap: worn, bumpScale: 1, side: 2 }, ['#ffcf90', 3, 0.35]),
    fang: S({ color: '#d8cbb0', roughness: 0.45, side: 2 }),
    red: S({ color: '#74121a', roughness: 0.78, bumpMap: weave, bumpScale: 0.5, side: 2 }, ['#ff6a4a', 3, 0.35]),
    cloth: S({ color: '#57494a', map: clothMap, roughness: 0.9, side: 2 }, ['#c08a70', 3, 0.28]),
    leather: S({ color: '#38241b', roughness: 0.6, bumpMap: grain, bumpScale: 1, side: 2 }),
    skin: S({ color: '#d9a683', roughness: 0.56, side: 2 }, ['#ff9060', 3, 0.35]), face: S({ roughness: 0.54 }, ['#ff9060', 3, 0.35]), nail: new THREE.MeshStandardMaterial({ color: '#a8796a', roughness: 0.35 }),
    lash: new THREE.MeshStandardMaterial({ color: '#0e0808', roughness: 0.7, side: 2 }),
    hair: S({ map: hairTex('#140c0a', '#4c352a', '#a67d62'), roughness: 0.6, side: 2 }, ['#ff9a70', 4, 0.28]), tail: S({ map: hairTex('#120b09', '#36251d', '#7a5844', true), alphaTest: 0.45, roughness: 0.85, side: 2 }, ['#ff9a70', 4, 0.16]),
    yellow: S({ map: canvasTex(1024, 512, paintShawl), alphaTest: 0.5, roughness: 0.84, side: 2 }, ['#ffc070', 3, 0.3]),
    eye: new THREE.MeshBasicMaterial({ color: '#ff3a1e' }), weave, worn,
  };
}
function paintShawl(g, w, h) { // u：繞頸一圈；v：上（頸）→下（襬）
  g.fillStyle = '#cf8a1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = N(i) * w, W = 6 + N(i * 3) * 34, l = g.createLinearGradient(x - W, 0, x + W, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, i % 2 ? 'rgba(50,22,4,.3)' : 'rgba(255,224,140,.22)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - W, 0, W * 2, h); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(54,28,10,${N(i) * 0.14})`; g.beginPath(); g.arc(N(i * 5) * w, N(i * 9) * h, 6 + N(i) * 40, 0, 7); g.fill(); } weaveOver(g, w, h, 1, 2); { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(50,20,6,.55)'); l.addColorStop(0.16, 'rgba(50,20,6,0)'); l.addColorStop(0.66, 'rgba(60,24,8,0)'); l.addColorStop(1, 'rgba(48,18,8,.72)'); g.fillStyle = l; g.fillRect(0, 0, w, h); } g.save(); g.translate(w * 0.62, h * 0.35); blood(g, w * 0.26, h * 0.6, 7, 3); g.restore();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 34; i++) { const x = (i / 34) * w, c = Math.abs(x / w - 0.5), d = h * (c < 0.07 ? 0.01 : 0.03 + N(i * 7) * 0.16), W = 8 + N(i) * 16; g.beginPath(); g.moveTo(x - W, h + 1); g.lineTo(x + N(i + 3) * 8, h - d); g.lineTo(x + W, h + 1); g.fill(); } g.globalCompositeOperation = 'source-over';
}

// 右手：握拳（同玄戈手型）
function fist(s) {
  const g = [], R = 0.024; g.push(at(deform(ball(0.04, 14, 12), (v) => { v.x *= 0.52; }), s * 0.034, 0.012, 0, 0, 0, s * 10, 1, 1.15, 1.02), at(ball(0.027, 10, 8), s * 0.018, 0.042, 0, 0, 0, 0, 1, 1.3, 1.1));
  for (let i = 0; i < 4; i++) { const z = -0.031 + i * 0.0205, l = [0.82, 0.96, 1, 0.92][i], pts = []; for (let k = 0; k <= 6; k++) { const a = 0.35 - (k / 6) * 3.9 * l, r = R + 0.0105 + (k === 2 || k === 4 ? 0.0024 : 0); pts.push([s * Math.cos(a) * r, Math.sin(a) * r - 0.002, z + (k / 6) * 0.002]); } g.push(wire(pts, 0.0115, 0.0088, { sides: 8, seg: 16, out: (p) => V(p.x, p.y, 0) })); }
  g.push(wire([[s * 0.03, 0.03, 0.03], [s * 0.02, 0.034, 0.045], [s * -0.006, 0.031, 0.043], [s * -0.027, 0.014, 0.034]], 0.0138, 0.0098, { sides: 8, out: (p) => V(p.x, p.y, 0) })); return merge(g);
}
// 左手：可動五指。掌心朝 -X，手指沿 -Y
function claw(P, M, rig) {
  const palm = deform(loft(Array.from({ length: 19 }, (_, i) => { const t = i / 18, y = 0.06 - t * 0.106; return [y, 0.0205 - t * 0.006 - 0.009 * smoothstep(0.86, 1, t), 0.025 + 0.017 * smoothstep(0.1, 0.6, t) - 0.006 * smoothstep(0.88, 1, t), 0.0115 + 0.01 * smoothstep(0, 0.7, t)]; }), 32), (v) => { const back = smoothstep(0.02, 0.032, v.x), low = smoothstep(0.012, -0.03, v.y); v.x += back * low * 0.0026 * Math.cos((v.z - 0.0005) * 300) + (1 - back) * 0.005 * Math.exp(-(v.z ** 2) / 0.0003) * (1 - low); }); // 手背指節與掌心凹陷
  P.add('haL', M.skin, palm, at(ball(0.0185, 12, 9), 0.012, 0.014, 0.027, 0, 0, 0, 0.95, 1.45, 0.9)); // 掌與拇指丘
  const R = [[0.0128, 0.0112, 0.0102], [0.0104, 0.0094, 0.0083], [0.0108, 0.0097, 0.0085], [0.0104, 0.0093, 0.0082], [0.0092, 0.0082, 0.0073]];
  rig.fl.forEach((f, i) => ['a', 'b', 'c'].forEach((c, j) => {
    const L = f.len[j], r = R[i][j], q = j < 2 ? R[i][j + 1] : r * 0.72; P.add(`f${i}${c}`, M.skin, at(ball(r * 0.93, 14, 10), 0, 0, 0), loft([[0.003, r * 0.97, r * 0.97], [-L * 0.16, r * 1.0, r * 1.02], [-L * 0.5, (r + q) * 0.475, (r + q) * 0.485], [-L * 0.88, q * 1.02, q * 1.03], [-L - 0.001, q * 0.97, q * 0.97]], 10)); if (j === 2) P.add(`f${i}c`, M.skin, at(ball(q, 9, 7), 0, -L, 0, 0, 0, 0, 0.9, 1, 1)); if (j === 2) P.add(`f${i}c`, M.nail, at(deform(ball(0.0062, 9, 7), (v) => { v.x *= 0.28; }), q * 0.85, -L - 0.001, 0, 0, 0, -12, 1, 1.55, 1.0));
  }));
}

export function buildModel(rig, scene, detail = 1) {
  setDetail(detail); setHeadDetail(detail * 1.25);
  const M = paintMaterials(materials()); for (const n of ['gold', 'lash', 'leather', 'nail', 'fang', 'eye']) M[n].userData.fine = true;
  const parts = new Parts(), b = rig.b, k = rig.sk, dt = Math.max(0.5, detail);
  const BUILD = { chest: [0.94, 0.92], waist: [0.9, 0.9], pelvis: [0.9, 0.9], ua: [0.88, 0.88], sp: [0.9, 0.9], fa: [0.9, 0.9], th: [0.9, 0.9], sh: [0.92, 0.92], ft: [0.96, 0.98] }, HEAD = 1.06;
  const fat = (n) => BUILD[n] || BUILD[n.slice(0, 2)] || [1, 1], slim = (n, g) => { const [x, z] = fat(n); return x === 1 ? g : g.scale(x, 1, z); };
  const P = { add: (n, m, ...g) => parts.add(n, m, ...g.map((q) => slim(n, q))) }, K = new Skin(rig), limb0 = K.limb.bind(K); K.limb = (m, g, A, ...o) => limb0(m, slim(A, g), A, ...o);
  const fold = (amp, f1, f2, lo = -9, hi = 9) => (v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), m = smoothstep(lo, lo + 0.08, v.y) * smoothstep(hi, hi - 0.05, v.y), d = 1 + (Math.sin(v.y * f1 + a * 2) * 0.55 + Math.sin(v.y * f2 - a * 3 + 1.7) * 0.45 + Math.sin(a * 5 + v.y * 21) * 0.25) * amp * m / Math.max(r, 0.03); v.x *= d; v.z *= d; };
  const dense = (R, n) => { n = Math.max(8, Math.round(n * detail)); const o = []; for (let i = 0; i <= n; i++) { const y = R[0][0] + (R.at(-1)[0] - R[0][0]) * (i / n); let j = 0; while (j < R.length - 2 && y < R[j + 1][0]) j++; const t = (y - R[j][0]) / (R[j + 1][0] - R[j][0]), m = (c) => (R[j][c] || 0) * (1 - t) + (R[j + 1][c] || 0) * t; o.push([y, m(1), m(2), m(3), m(4)]); } return o; };

  // ═════════ 蒙皮：蓬袖、燈籠褲
  const ARM = [[0.055, 0.04, 0.045], [0.02, 0.066, 0.066], [-0.08, 0.072, 0.074], [-0.2, 0.072, 0.075], [-0.29, 0.068, 0.072], [-0.345, 0.062, 0.064], [-0.42, 0.048, 0.049], [-0.56, 0.038, 0.04], [-0.6, 0.033, 0.036]];
  const LEG = [[0.07, 0.085, 0.095], [-0.03, 0.108, 0.113], [-0.18, 0.112, 0.118], [-0.33, 0.122, 0.128], [-0.43, 0.13, 0.135, 0, 0.004], [-0.52, 0.116, 0.12, 0, 0], [-0.585, 0.074, 0.078, 0, -0.008], [-0.72, 0.05, 0.056, 0, -0.012], [-0.9, 0.042, 0.047]];
  for (const S of ['L', 'R']) { K.limb(M.cloth, deform(loft(dense(ARM, 50), Math.round(30 * dt)), fold(0.0072, 44, 77, -0.4, 0.04)), 'ua' + S, 'fa' + S, k.ua); K.limb(M.cloth, deform(loft(dense(LEG, 60), Math.round(34 * dt)), fold(0.0105, 40, 66, -0.6, 0.02)), 'th' + S, 'sh' + S, k.th, 0.08); }
  const cy = k.hipY + k.waist + k.chest, TOR = [[cy + 0.3, 0.068, 0.066, 0, -0.004], [cy + 0.25, 0.15, 0.1], [cy + 0.18, 0.195, 0.125, 0, 0.004], [cy + 0.08, 0.185, 0.135, 0, 0.008], [cy - 0.04, 0.158, 0.118], [cy - 0.13, 0.15, 0.112], [cy - 0.25, 0.165, 0.122], [cy - 0.36, 0.16, 0.125], [cy - 0.42, 0.08, 0.09]];
  const tw = (v) => (v.y > cy - 0.05 ? ['waist', 'chest', smoothstep(cy - 0.05, cy + 0.06, v.y)] : ['pelvis', 'waist', smoothstep(cy - 0.3, cy - 0.12, v.y)]);
  K.add(M.cloth, slim('chest', loft(dense(TOR, 40), Math.round(30 * dt))), tw);
  const ny = cy + k.neck; K.add(M.skin, loft([[ny + 0.06, 0.044, 0.05, 0, -0.014], [ny + 0.02, 0.046, 0.051, 0, -0.014], [ny - 0.03, 0.051, 0.055, 0, -0.01], [ny - 0.1, 0.07, 0.068, 0, -0.006]], 22, 0, 360, false), (v) => ['chest', 'head', smoothstep(ny - 0.06, ny + 0.03, v.y)]);
  for (const s of [-1, 1]) P.add('chest', M.red, wire([[s * 0.062, 0.325, -0.01], [s * 0.058, 0.3, 0.052], [s * 0.012, 0.255, 0.105]], 0.012, 0.012, { flat: 0.45 })); // 內襟

  // ═════════ 胸腹甲：五層 V 形疊甲，裂金紋＋金緣
  const CH = [[0.292, 0.1, 0.088], [0.262, 0.158, 0.113], [0.22, 0.2, 0.134, 0, 0.004], [0.15, 0.21, 0.154, 0, 0.01], [0.07, 0.2, 0.154, 0, 0.012], [0, 0.18, 0.14, 0, 0.006], [-0.08, 0.168, 0.13], [-0.16, 0.17, 0.132]];
  const pec = (v) => { const a = Math.abs(v.x); if (v.z > 0) v.z += 0.03 * Math.exp(-((a - 0.084) ** 2) / 0.0042 - ((v.y - 0.14) ** 2) / 0.0052) - 0.012 * Math.exp(-(a ** 2) / 0.0004 - ((v.y - 0.13) ** 2) / 0.007); else v.z -= 0.014 * Math.exp(-((a - 0.09) ** 2) / 0.004 - ((v.y - 0.17) ** 2) / 0.006); };
  const tri = (a) => Math.abs(((a / 0.13) % 1) - 0.5) * 2; // 1＝尖端
  const vee = (amt, y0, y1) => (v) => { v.y -= smoothstep(y0, y1, v.y) * amt * (v.z > -0.03 ? tri(Math.abs(v.x)) : 0.3); };
  const rimV = (y, o, r, amt, dy) => { const p = []; for (let i = 0; i <= 120; i++) { const q = surf(CH, i * 3, y, o); vee(amt, y + 0.01, y)(q); pec(q); q.y += dy; p.push(q); } return wire(p, r, r, { seg: 130, sides: 6, out: V(0, 1, 0) }); };
  [[0.262, 0.085, 0.006, 0.028, 0.012], [0.11, 0.022, 0.003, 0.026, 0.009], [0.048, -0.038, 0.0, 0.026, 0.008], [-0.012, -0.095, -0.002, 0.024, 0.008]].forEach(([y0, y1, o, amt, th], i) => { const bn = i > 2 ? 'waist' : 'chest', dy = i > 2 ? k.chest : 0; P.add(bn, i % 2 ? M.dark : M.iron, deform(shell(CH, y0, y1, o, th, 0, 360, 110, 0.006), (v) => { vee(amt, y0 - (y0 - y1) * 0.35, y1)(v); pec(v); v.y += dy; })); P.add(bn, M.gold, rimV(y1, o + th + 0.006, 0.0046, amt, dy));  });
  P.add('chest', M.dark, at(deform(ball(0.13, 16, 11), () => {}), 0, 0.15, -0.055, 0, 0, 0, 1.35, 1.15, 0.85));

  // ═════════ 紅腰帶與圓扣
  const BE = [[0.19, 0.176, 0.138], [0.1, 0.18, 0.142], [0.02, 0.19, 0.152], [-0.04, 0.2, 0.16]], sash = (y0, y1, o) => deform(shell(BE, y0, y1, o, 0.01, 0, 360, 64), (v) => { const a = Math.atan2(v.x, v.z); v.y += Math.sin(a * 3 + y0 * 90) * 0.006; const d = 1 + Math.sin(v.y * 190 + a * 4) * 0.014; v.x *= d; v.z *= d; });
  P.add('pelvis', M.red, sash(0.135, 0.085, 0.006), sash(0.1, 0.048, 0.01)); P.add('pelvis', M.leather, shell(BE, 0.062, 0.022, 0.006, 0.008, 0, 360, 48)); P.add('pelvis', M.gold, edge(BE, 0.022, 0.0045, 0, 360, 0.014));
  P.add('pelvis', M.gold, at(ring(0.034, 0.0075, 28), 0, 0.094, 0.17), at(ring(0.019, 0.004, 22), 0, 0.094, 0.175), at(ball(0.011, 10, 8), 0, 0.094, 0.175), ...[0, 1, 2, 3, 4, 5].map((i) => at(cone(0.008, 0.024, 4), Math.sin(i * 1.047) * 0.044, 0.094 + Math.cos(i * 1.047) * 0.044, 0.168, 0, 0, -i * 60)));
  for (const s of [-1, 1]) P.add('pelvis', M.gold, wire([[s * 0.04, 0.094, 0.168], [s * 0.09, 0.118, 0.152], [s * 0.13, 0.1, 0.124], [s * 0.165, 0.122, 0.08]], 0.007, 0.002, { flat: 0.6 }));

  for (const [S, s] of [['L', 1], ['R', -1]]) {
    // ═════════ 肩甲：三層裂金甲
    const SH = [[0.085, 0.05, 0.062], [0.066, 0.086, 0.096], [0.025, 0.112, 0.118], [-0.03, 0.12, 0.125], [-0.12, 0.122, 0.126], [-0.22, 0.112, 0.118]], a0 = s > 0 ? -38 : -218, a1 = s > 0 ? 218 : 38, pt = (am) => (v) => { const a = Math.atan2(v.x * s, v.z); v.y -= am * Math.max(0, 1 - Math.abs(a - 1.571) / 0.9); };
    [[-0.02, -0.095, -0.006, 0.016], [-0.08, -0.165, -0.004, 0.02]].forEach(([y0, y1, o, fl], i) => { const f = (g) => deform(g, (v) => pt(0.03 * smoothstep(y0, y1, v.y))(v)); P.add('sp' + S, M.iron, f(shell(SH, y0, y1, o, 0.008, a0 + i * 9, a1 - i * 9, 40, fl))); P.add('sp' + S, M.gold, f(edge(SH, y1, 0.005, a0 + i * 9, a1 - i * 9, o + 0.006 + fl))); });
    // ═════════ 臂甲：裂金、上下寬金緣
    const o = s * 90, FA = [[-0.03, 0.068, 0.07], [-0.09, 0.064, 0.066], [-0.18, 0.055, 0.057], [-0.285, 0.045, 0.048]];
    P.add('fa' + S, M.iron, shell(FA, -0.05, -0.275, 0.002, 0.007, o - 150, o + 150, 40, 0.004)); for (const [y, r] of [[-0.05, 0.007], [-0.078, 0.0032], [-0.245, 0.0032], [-0.275, 0.0065]]) P.add('fa' + S, M.gold, edge(FA, y, r, o - 150, o + 150, 0.009));
    P.add('fa' + S, M.gold, wire([[0, -0.085], [14, -0.12], [-12, -0.155], [10, -0.19], [0, -0.235]].map(([a, y]) => surf(FA, o + a, y, 0.011)), 0.0042, 0.003, { flat: 0.7 }), at(deform(cone(0.03, 0.07, 6), (v) => { v.z *= 0.45; }), s * 0.064, -0.028, 0, 0, 90, 0)); P.add('fa' + S, M.leather, edge(FA, -0.292, 0.009, 0, 360, -0.002));
    // ═════════ 膝、脛、靴
    const GR = [[0.03, 0.078, 0.084, 0, 0.004], [-0.06, 0.07, 0.078, 0, -0.002], [-0.16, 0.066, 0.074, 0, -0.008], [-0.3, 0.054, 0.06, 0, -0.004], [-0.42, 0.055, 0.062, 0, 0]];
    P.add('sh' + S, M.leather, loft(dense([[-0.13, 0.064, 0.072, 0, -0.012], [-0.2, 0.06, 0.072, 0, -0.015], [-0.32, 0.048, 0.054, 0, -0.004], [-0.43, 0.048, 0.056]], 14), 24)); const gp = (g) => deform(g, (v) => { const a = Math.atan2(v.x, v.z); v.y += 0.05 * Math.max(0, Math.cos(a)) ** 5 * smoothstep(-0.16, -0.07, v.y); });
    P.add('sh' + S, M.iron, gp(shell(GR, -0.085, -0.395, 0.005, 0.008, -126, 126, 46))); P.add('sh' + S, M.gold, gp(edge(GR, -0.085, 0.0058, -126, 126, 0.012)), edge(GR, -0.395, 0.0055, -126, 126, 0.012), ...[-1, 1].map((f) => wire([0, 1, 2, 3, 4, 5].map((i) => surf(GR, f * (44 - i * 4 + (i % 2) * 9), -0.11 - i * 0.055, 0.014)), 0.0038, 0.0038, { flat: 0.7 })), wire([0, 1, 2, 3, 4, 5, 6].map((i) => surf(GR, 0, -0.06 - i * 0.055, 0.016)), 0.0055, 0.004));
    const kn = (g) => at(g, 0, -0.012, 0.062, -8); P.add('sh' + S, M.iron, kn(deform(ball(0.066, 20, 14), (v) => { const p = Math.max(0, 1 - Math.abs(v.x) / 0.05); v.z = v.z * 0.5 + p * 0.016; v.y *= 1.1 + p * 0.25; }))); P.add('sh' + S, M.gold, kn(wire([[-0.05, 0.03, 0.02], [0, 0.088, 0.034], [0.05, 0.03, 0.02], [0.046, -0.03, 0.022], [0, -0.085, 0.034], [-0.046, -0.03, 0.022]], 0.0055, 0.0055, { closed: true, seg: 40, out: V(0, 0, 1) })), kn(wire([[0, 0.06, 0.044], [0, 0, 0.052], [0, -0.06, 0.044]], 0.005, 0.003)));
    const BO = (v) => { const t = smoothstep(0.05, 0.2, v.z); v.y += t * t * 0.008; v.x *= 1 - t * 0.5; }; P.add('ft' + S, M.leather, deform(loft(dense([[0.075, 0.05, 0.058, 0, 0.002], [0.02, 0.05, 0.066, 0, 0.008], [-0.02, 0.052, 0.098, 0, 0.037], [-0.05, 0.053, 0.13, 0, 0.062], [-0.074, 0.051, 0.134, 0, 0.064]], 16), 30), BO), deform(loft([[-0.07, 0.057, 0.142, 0, 0.066], [-0.09, 0.056, 0.141, 0, 0.066]], 30), BO));
    const TO = [[0.03, 0.053, 0.07, 0, 0.01], [-0.02, 0.055, 0.102, 0, 0.037], [-0.052, 0.056, 0.136, 0, 0.062], [-0.066, 0.056, 0.138, 0, 0.064]]; for (const [y0, y1] of [[0.028, -0.014], [-0.008, -0.036], [-0.03, -0.062]]) { P.add('ft' + S, M.iron, deform(shell(TO, y0, y1, 0.002, 0.005, -96, 96, 26, 0.003), BO)); P.add('ft' + S, M.gold, deform(edge(TO, y1, 0.0036, -96, 96, 0.008), BO)); }
    // ═════════ 腿裙：大片裂金甲裙，前後開衩
    const TA = [[0.09, 0.122, 0.134], [0, 0.142, 0.15], [-0.14, 0.166, 0.172], [-0.3, 0.192, 0.198], [-0.42, 0.208, 0.214]], t0 = s > 0 ? -6 : -156, t1 = s > 0 ? 156 : 6;
    const cut = (v) => { const a = (Math.atan2(v.x, v.z) * 57.3) * s; v.y -= 0.05 * smoothstep(-0.2, -0.38, v.y) * smoothstep(70, 16, a); }; P.add('th' + S, M.iron, deform(shell(TA, 0.075, -0.37, 0.002, 0.008, t0, t1, 44), cut)); P.add('th' + S, M.gold, deform(edge(TA, -0.368, 0.007, t0, t1, 0.006), cut), deform(edge(TA, -0.335, 0.003, t0 + s * 4, t1 - s * 4, 0.011), cut), ...[t0, t1].map((q) => deform(wire([0, 1, 2, 3, 4, 5, 6, 7].map((i) => surf(TA, q, 0.075 - i * 0.0635, 0.006)), 0.006, 0.006), cut)));
    for (const [y0, y1] of [[0.085, -0.04], [-0.02, -0.14]]) { P.add('th' + S, M.dark, deform(shell(TA, y0, y1, 0.012, 0.007, t0 + s * 22, t1 - s * 22, 34, 0.006), (v) => { const a = Math.atan2(v.x, v.z); v.y -= 0.022 * Math.abs(Math.sin(a * 2.6)) * smoothstep(y0, y1, v.y); })); P.add('th' + S, M.gold, deform(edge(TA, y1, 0.0045, t0 + s * 22, t1 - s * 22, 0.02), (v) => { const a = Math.atan2(v.x, v.z); v.y -= 0.022 * Math.abs(Math.sin(a * 2.6)); })); }
  }
  // ═════════ 手
  P.add('haR', M.skin, fist(-1)); P.add('haR', M.leather, at(ring(0.033, 0.007, 20), -0.016, 0.052, 0, 90)); P.add('haL', M.leather, at(ring(0.032, 0.007, 20), 0.014, 0.06, 0, 90)); claw(P, M, rig);
  P.add('faL', M.skin, loft([[-0.235, 0.034, 0.036], [-0.29, 0.03, 0.033], [-0.325, 0.027, 0.03]], 16)); P.add('haL', M.skin, at(ball(0.0265, 14, 10), 0.008, 0.052, 0, 0, 0, 0, 0.95, 1.2, 1.05));

  // ═════════ 黃巾披肩：繞頸、覆雙肩、胸前打結（肩部隨手臂微動）
  { const n = Math.round(120 * dt), m = Math.round(30 * dt), X = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n) * 360 - 180, r = a / 57.2958, v = j / m, A = Math.abs(a), fr = Math.exp(-((A / 26) ** 2)), sd = Math.exp(-(((A - 88) / 42) ** 2)), bk = smoothstep(115, 180, A), e = Math.pow(v, 0.85);
      const nx = 0.088, nz = 0.082 + 0.06 * fr, ny0 = 0.345 - 0.135 * Math.exp(-((A / 34) ** 2)), hx = 0.365 - 0.06 * bk, hz = A < 90 ? 0.212 : 0.215, hy = 0.2 - 0.115 * fr - 0.05 * sd - 0.13 * bk; // 頸口成 V、襬罩過肩頭
      let x = Math.sin(r) * (nx + (hx - nx) * e), z = Math.cos(r) * (nz + (hz - nz) * e) - 0.006, y = ny0 + (hy - ny0) * Math.pow(v, 1.3 + 1.5 * sd) + Math.sin(v * Math.PI) * (0.02 + 0.03 * sd);
      const kx = x, ky = y - 0.1, ph = Math.atan2(kx, ky + 0.02), fw = A < 110 ? 1 : 1 - bk, f = ((Math.sin(ph * 17) * 0.55 + Math.sin(ph * 31 + 1) * 0.3) * fw + (Math.sin(r * 15 + v * 3) * 0.5 + Math.sin(r * 27) * 0.25) * (1 - fw) + Math.sin(v * 9 + r * 3) * 0.08) * 0.0135 * Math.min(1, v * 3 + 0.25), roll = 0.02 * Math.exp(-((v / 0.14) ** 2)); // 皺褶朝結收束
      x += Math.sin(r) * (f + roll); z += Math.cos(r) * (f + roll); y += f * 0.8; if (A < 24) z += 0.02 * (1 - A / 24) * v;
      const o = b.chest.position; X.push(x + o.x, y + o.y, z + o.z); U.push(i / n, 1 - v); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); K.add(M.yellow, weldNormals(g), (v) => ['chest', v.x > 0 ? 'spL' : 'spR', 0.85 * smoothstep(0.13, 0.27, Math.abs(v.x))]); }
  const knot = [wire([[-0.034, 0.1, 0.205], [-0.012, 0.118, 0.232], [0.014, 0.1, 0.24], [0.03, 0.078, 0.216]], 0.021, 0.019, { flat: 0.75, out: V(0, 0, 1) }), wire([[0.036, 0.112, 0.204], [0.012, 0.112, 0.236], [-0.016, 0.088, 0.236], [-0.026, 0.066, 0.212]], 0.019, 0.017, { flat: 0.75, out: V(0, 0, 1) })]; parts.add('chest', M.yellow, ...knot);

  buildHead(P, M); buildAxe(P, M);
  parts.build(b); K.build(); b.head.scale.setScalar(HEAD);

  // ═════════ 布料
  const R = (base, dark, o, glow = '#ffb060') => rim(new THREE.MeshStandardMaterial({ map: rag(base, dark, o), alphaTest: 0.5, roughness: 0.84, side: 2 }), glow, 3, 0.28);
  const YC = R('#cb861c', 'rgba(70,10,10,.6)', { w: 1024, h: 1536, tear: 0.3, strips: 10, holes: 15, bl: 9, seed: 2 }), YS = R('#cf8c22', 'rgba(90,14,12,.6)', { tear: 0.34, strips: 4, holes: 5, bl: 5, seed: 9 }), RS = R('#85141e', 'rgba(16,2,8,.7)', { tear: 0.34, strips: 4, holes: 5, bl: 2, seed: 15 }, '#ff6a4a'), RB = R('#6e121c', 'rgba(12,2,8,.75)', { w: 768, h: 1024, tear: 0.34, strips: 9, holes: 9, bl: 3, seed: 21 }, '#ff6a4a');
  const TB = new THREE.MeshStandardMaterial({ map: canvasTex(256, 768, (g, w, h) => { g.fillStyle = '#1d171a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const y = i * h / 7; g.fillStyle = i % 2 ? '#2c2427' : '#231c1f'; g.strokeStyle = '#b98a40'; g.lineWidth = 9; g.beginPath(); g.moveTo(6, y - 40); g.lineTo(6, y + 76); g.lineTo(w / 2, y + 138); g.lineTo(w - 6, y + 76); g.lineTo(w - 6, y - 40); g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, y + 20); g.lineTo(w / 2 - 34, y + 62); g.lineTo(w / 2, y + 104); g.lineTo(w / 2 + 34, y + 62); g.closePath(); g.stroke(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, h - 92); g.lineTo(w / 2, h - 2); g.lineTo(w, h - 92); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }), metalness: 0.5, roughness: 0.5, bumpMap: M.worn, bumpScale: 0.8, side: 2, alphaTest: 0.5 });
  const C = (o) => new Cloth(scene, o), pel = b.pelvis, hy = fitY(0.352);
  const T = [
    C({ cols: 13, rows: 18, len: 1.24, pins: [[0.25, 0.2, -0.075], [-0.25, 0.2, -0.075]], back: 0.125, width: (r) => 1.12 + r * 0.95, bone: b.chest, mat: YC, pad: 0.045, behind: -0.06, guide: pel, spread: 0.42 }),
    C({ cols: 9, rows: 11, len: 0.86, pins: [[0.19, 0.03, -0.05], [-0.19, 0.03, -0.05]], back: 0.12, width: (r) => 1.1 + r * 0.75, bone: pel, mat: RB, behind: 0.0, pad: 0.02 }),
    C({ cols: 3, rows: 9, len: 0.56, pins: [[-0.055, 0.035, 0.172], [0.055, 0.035, 0.172]], back: -0.012, width: () => 1, bone: pel, mat: TB, wind: 0.25, pad: 0.03 }), // 中央甲帶
    C({ cols: 4, rows: 11, len: 0.84, pins: [[0.03, 0.05, 0.174], [0.12, 0.05, 0.146]], width: (r) => 1.1 + r * 0.5, bone: pel, mat: YS, wind: 0.5, pad: 0.045 }), // 左前黃布
    C({ cols: 4, rows: 10, len: 0.76, pins: [[-0.13, 0.04, 0.138], [-0.035, 0.04, 0.17]], width: (r) => 1.1 + r * 0.5, bone: pel, mat: RS, wind: 0.5, pad: 0.015 }),
    C({ cols: 3, rows: 9, len: 0.72, pins: [[0.13, 0.06, 0.15], [0.19, 0.06, 0.09]], width: (r) => 1.1 + r * 0.6, bone: pel, mat: RS, wind: 0.6, pad: 0.07 }),
    C({ cols: 4, rows: 10, len: 0.82, pins: [[0.19, 0.03, 0.06], [0.19, 0.03, -0.08]], width: (r) => 1.1 + r * 0.6, bone: pel, mat: RS, wind: 0.6, pad: 0.02 }),
    C({ cols: 4, rows: 10, len: 0.82, pins: [[-0.19, 0.03, -0.08], [-0.19, 0.03, 0.06]], width: (r) => 1.1 + r * 0.6, bone: pel, mat: YS, wind: 0.6, pad: 0.06 }),
    // 垂在上臂的破布
    ...[[1, b.spL, YS, 0.46], [-1, b.spR, YS, 0.38]].map(([s, bone, mat, len]) => C({ cols: 5, rows: 8, len, pins: [[s * 0.125, 0.066, s * 0.125], [s * 0.125, 0.066, s * -0.125]], back: 0, width: (r) => 1.05 + r * 0.35, bone, mat, wind: 0.8, pad: 0.04 })),
    // 胸前結尾
    C({ cols: 3, rows: 7, len: 0.3, pins: [[-0.045, 0.075, 0.222], [-0.008, 0.07, 0.228]], width: (r) => 1.3 + r * 0.9, bone: b.chest, mat: YS, wind: 0.4, pad: 0.03 }), C({ cols: 3, rows: 7, len: 0.24, pins: [[0.006, 0.07, 0.228], [0.04, 0.078, 0.22]], width: (r) => 1.3 + r * 0.9, bone: b.chest, mat: YS, wind: 0.4, pad: 0.03 }),
    // 狂亂馬尾
    ...Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, q = 0.01 + 0.02 * Math.sqrt(i / 14), x = Math.cos(a) * q * 1.5, z = Math.sin(a) * q, c = Math.cos(a * 1.3) * 0.02, e = Math.sin(a * 1.3) * 0.02; return C({ cols: 3, rows: 12, len: 0.44 + N(i + 3) * 0.42, pins: [[x + c, hy - 0.035 - z * 0.5, -0.195 + z + e], [x - c, hy - 0.035 - z * 0.5, -0.195 + z - e]], width: (r) => 1 + Math.sin(Math.pow(r, 0.7) * 2.9) * 0.8 - r * 0.55, bone: b.head, mat: M.tail, grav: 5 + N(i) * 4, wind: 1.6 + N(i + 7) * 1.6 }); }),
  ];
  const boneOf = (q) => Object.keys(b).find((n) => b[n] === q); for (const c of T) { const [x, z] = fat(boneOf(c.bone)); if (x !== 1) { c.pins = c.pins.map((q) => [q[0] * x, q[1], q[2] * z]); c.back *= z; c.topW = Math.hypot(...[0, 1, 2].map((i) => c.pins[1][i] - c.pins[0][i])); } }
  const balls = [['chest', 0, 0.12, -0.01, 0.225], ['chest', 0.12, 0.2, -0.02, 0.15], ['chest', -0.12, 0.2, -0.02, 0.15], ['pelvis', 0, 0, 0, 0.2], ['thL', 0.02, -0.1, 0, 0.175], ['thR', -0.02, -0.1, 0, 0.175], ['thL', 0.02, -0.25, 0, 0.19], ['thR', -0.02, -0.25, 0, 0.19], ['thL', 0.01, -0.38, 0, 0.17], ['thR', -0.01, -0.38, 0, 0.17], ['shL', 0, -0.08, 0, 0.115], ['shR', 0, -0.08, 0, 0.115], ['shL', 0, -0.28, 0, 0.085], ['shR', 0, -0.28, 0, 0.085], ['head', 0, 0.13, -0.01, 0.122], ['uaL', 0, -0.03, 0, 0.128], ['uaR', 0, -0.03, 0, 0.128], ['uaL', 0, -0.17, 0, 0.11], ['uaR', 0, -0.17, 0, 0.11]]
    .map(([n, x, y, z, r]) => ({ bone: b[n], l: V(x * fat(n)[0], y, z), v: V(0, 0, 0), r: r * (n === 'weapon' ? 1 : fat(n)[0]), x: 0, y: 0, z: 0 }));
  setDetail(1);
  return { meshes: T.map((c) => c.mesh), base: [0, 0.75, 0.1], tip: [0, 1.0, 0.42], update(d) { for (const s of balls) { s.v.copy(s.l).applyMatrix4(s.bone.matrixWorld); s.x = s.v.x; s.y = s.v.y; s.z = s.v.z; } for (const c of T) c.update(d, balls); }, reset() { T.forEach((c) => (c.init = false)); } };
}

// ═════════ 獸首勾刃斧 ── 輪廓直接描自手繪草圖
// 草圖座標（像素）→ 武器座標：柄軸為 +Y（獸首→斧刃），刃側為 +Z；接環位於 y = HEADY
const HEADY = 0.6, SC = 0.00215, sk = ([px, py]) => { const x = px - 272, y = py - 300; return [(x * -0.785 + y * 0.62) * SC + HEADY, (x * 0.62 + y * 0.785) * SC]; };
function buildAxe(P, M) {
  const W = 'weapon', bm = rim(new THREE.MeshStandardMaterial({ map: canvasTex(1024, 256, paintBlade), metalness: 0.55, roughness: 0.36, bumpMap: M.worn, bumpScale: 0.7, side: 2, flatShading: true }), '#ffe0d0', 3, 0.3);
  const curve = (p) => new THREE.CatmullRomCurve3(p.map((q) => { const [y, z] = sk(q); return V(0, y, z); }), false, 'centripetal');
  // 一片刃：外緣 O(t) 為鋒、內緣 I(t) 可帶鋸齒；截面 鋒→斜面→刀身→內緣
  const slab = (O, I, th, n, teeth, both) => { const Q = [], U = [], X = [], co = curve(O), ci = curve(I), o = V(), i = V(), d = V(); for (let k = 0; k <= n; k++) { const t = k / n; co.getPointAt(t, o); ci.getPointAt(t, i); d.subVectors(i, o); let e = 1; if (teeth) { const f = (t - teeth[0]) / (teeth[1] - teeth[0]); if (f > 0 && f < 1) { const s = (Math.pow(f, 0.85) * teeth[2]) % 1; e += (teeth[3] * (1 - f * 0.72) * (s < 0.2 ? s / 0.2 : (1 - s) / 0.8)) / Math.max(0.02, d.length()); } } const q = (a) => V(0, o.y + d.y * a, o.z + d.z * a), T = th * Math.min(1, d.length() / 0.05) * (1 - 0.35 * t), S = [[0, 0], [Math.min(0.42, 0.03 / (d.length() + 0.001)), 1], [0.8, 1], [e, both ? 0 : 0.12], [0.8, -1], [Math.min(0.42, 0.03 / (d.length() + 0.001)), -1], [0, 0]]; for (let j = 0; j < 6; j++) for (const [a, x] of [S[j], S[j + 1]]) { const p = q(a); Q.push(x * T, p.y, p.z); U.push(t, 1 - Math.min(1, a)); } if (k < n) for (let j = 0; j < 6; j++) { const a = k * 12 + j * 2; X.push(a, a + 12, a + 1, a + 1, a + 12, a + 13); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); return g; };
  // 大勾刃：下叉尖 → 底弧 → 勾尖；內緣先走月牙下半，再沿鋸齒回到勾尖
  P.add(W, bm, slab([[78, 472], [118, 492], [190, 500], [290, 492], [370, 462], [440, 420], [500, 355], [532, 300], [543, 255]], [[80, 470], [130, 482], [196, 462], [214, 430], [258, 426], [330, 402], [420, 366], [486, 322], [541, 262]], 0.0135, 210, [0.33, 0.96, 9, 0.062], true));
  // 斧身：接環 → 上叉尖；右側與大勾刃相接，左側為月牙上半
  P.add(W, bm, slab([[250, 296], [236, 322], [196, 350], [150, 367], [104, 373], [76, 373]], [[276, 322], [262, 360], [224, 402], [196, 420], [150, 386], [84, 375]], 0.0148, 60, null, false), slab([[262, 352], [232, 372], [206, 398], [200, 440]], [[272, 400], [262, 424], [240, 436], [206, 456]], 0.0146, 24, null, false));
  // 接環、金鑲、柄
  const y = (r0, r1, y0, h, n = 14) => cyl(r0, r1, h, n).translate(0, y0 + h / 2, 0), L = -0.86;
  P.add(W, M.gold, y(0.029, 0.024, HEADY - 0.05, 0.06), at(ring(0.029, 0.006, 22), 0, HEADY + 0.01, 0, 90), at(ring(0.026, 0.005, 22), 0, HEADY - 0.05, 0, 90)); P.add(W, M.dark, at(box(0.03, 0.09, 0.05), 0, HEADY + 0.03, 0.006, -12));
  for (const s of [-1, 1]) { const w = (l, a, c) => wire(l.map((q) => { const [Y, Z] = sk(q); return V(s * 0.0155, Y, Z); }), a, c, { out: V(s, 0, 0), flat: 0.7, sides: 6 }); P.add(W, M.gold, w([[262, 318], [246, 352], [208, 380], [160, 378], [112, 376]], 0.008, 0.0025), w([[258, 340], [256, 378], [226, 412], [206, 442], [220, 462], [262, 458], [318, 440]], 0.0085, 0.0025), w([[226, 412], [214, 400], [222, 388], [236, 394], [232, 406]], 0.005, 0.003), w([[300, 446], [330, 444], [352, 428], [344, 416], [330, 422]], 0.0045, 0.0025)); P.add(W, M.eye, at(ball(0.0085, 8, 6), s * 0.0165, ...sk([228, 400]), 0, 0, 0, 0.6, 1, 1)); }
  const SHA = [[HEADY - 0.03, 0.0175, 0.0175], [0.2, 0.0185, 0.0185], [-0.3, 0.021, 0.021], [L + 0.1, 0.027, 0.027], [L, 0.033, 0.033]]; P.add(W, M.leather, loft(SHA, 14)); // 往獸首漸粗
  P.add(W, M.leather, wire(Array.from({ length: 120 }, (_, i) => { const q = HEADY - 0.08 - i * 0.0096, r = surf(SHA, 0, q).z + 0.0018; return [Math.cos(i * 0.62) * r, q, Math.sin(i * 0.62) * r]; }), 0.0036, 0.0042, { sides: 5, seg: 420 })); P.add(W, M.red, y(0.0235, 0.0235, HEADY - 0.13, 0.07), y(0.024, 0.024, -0.05, 0.05)); for (const q of [HEADY - 0.15, 0.06, -0.36, L + 0.1]) P.add(W, M.gold, at(ring(surf(SHA, 0, q).z + 0.003, 0.0058, 20), 0, q, 0, 90));
  // ── 獸首柄尾：張口獠牙、末端倒勾角（朝刃側）
  const B = (p, a, c, o) => wire(p.map(([x, u, z]) => [x, L - u, z]), a, c, { sides: 9, ...o }), X0 = V(1, 0, 0);
  P.add(W, M.bone, B([[0, -0.03, 0], [0, 0.03, -0.006], [0, 0.085, -0.014], [0, 0.15, -0.012], [0, 0.215, -0.006]], 1, 1, { out: X0, flat: 0.82, sides: 12, ease: (t) => 0.034 + 0.018 * Math.sin(t * 3.6) * (t < 0.8 ? 1 : 0.5) }), B([[0, 0.045, 0.036], [0, 0.085, 0.074], [0, 0.14, 0.094], [0, 0.195, 0.088]], 0.024, 0.015, { out: X0, flat: 0.85 }), at(ball(0.033, 12, 9), 0, L - 0.215, -0.004, 0, 0, 0, 0.9, 0.7, 0.95));
  P.add(W, M.bone, B([[0, 0.205, -0.028], [0, 0.268, -0.03], [0, 0.306, 0.012], [0, 0.292, 0.072]], 0.022, 0.002)); // 倒勾角
  for (const s of [-1, 1]) { P.add(W, M.bone, B([[s * 0.022, 0.12, -0.034], [s * 0.034, 0.085, -0.036], [s * 0.034, 0.045, -0.03]], 0.012, 0.007), B([[s * 0.03, 0.05, -0.03], [s * 0.05, 0.01, -0.052], [s * 0.056, -0.05, -0.062]], 0.014, 0.0015), B([[s * 0.034, 0.05, 0.01], [s * 0.05, 0.02, 0.024], [s * 0.056, -0.025, 0.026]], 0.011, 0.0015), B([[s * 0.03, 0.06, 0.018], [s * 0.034, 0.12, 0.02], [s * 0.026, 0.19, 0.016]], 0.009, 0.006)); P.add(W, M.eye, at(ball(0.0085, 9, 7), s * 0.039, L - 0.092, -0.014, 0, 0, 0, 0.7, 1.3, 1)); P.add(W, M.bone, at(ball(0.008, 8, 6), s * 0.016, L - 0.228, 0.004));
    for (let i = 0; i < 5; i++) { const u = 0.088 + i * 0.029, l = [0.03, 0.026, 0.022, 0.03, 0.036][i]; P.add(W, M.fang, at(cone(0.0075, l, 6), s * 0.021, L - u, 0.022 + l / 2, 90)); if (i < 4) P.add(W, M.fang, at(cone(0.0065, 0.024, 6), s * 0.014, L - u - 0.018, 0.078 + i * 0.003, -90)); } }
}
function paintBlade(g, w, h) { // u 沿刃身（0 叉尖 → 1 勾尖）、v=1 為鋒
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(0.2, '#d8d4d4'); l.addColorStop(0.27, '#8d878b'); l.addColorStop(0.75, '#5b545b'); l.addColorStop(1, '#c0baba'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = N(i); g.strokeStyle = v > 0.5 ? `rgba(230,226,220,${v * 0.2})` : `rgba(14,8,12,${0.1 + v * 0.4})`; g.lineWidth = N(i + 3) * 1.8; const x = N(i * 3) * w, y = N(i * 7) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (N(i * 5) - 0.5) * 60, y + (N(i * 9) - 0.5) * 40); g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = N(i * 13) * w, d = 4 + N(i) * 14; g.fillStyle = 'rgba(30,24,28,.9)'; g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x, d); g.lineTo(x + 7, 0); g.fill(); } g.save(); g.translate(w * 0.7, 0); blood(g, w * 0.3, h, 9, 31, 1.5); g.restore(); blood(g, w * 0.5, h * 0.4, 3, 7, 1.4);
}
