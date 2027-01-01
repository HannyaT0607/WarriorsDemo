// 身體零件庫：破布貼圖、血污、握拳手、可動五指手。各角色共用
import * as THREE from 'three';
import { loft, ball, at, merge, canvasTex, deform, wire, smoothstep } from './modelkit.js';
import { weaveOver } from './look.js';
const N = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function blood(g, w, h, n, seed, dir = 0.9) { // 潑濺＋拖痕
  for (let i = 0; i < n; i++) { const x = N(i + seed) * w, y = N(i * 3 + seed) * h, r = (0.02 + N(i * 7 + seed) * 0.07) * w, l = g.createRadialGradient(0, 0, 0, 0, 0, r), c = 70 + N(i) * 50 | 0; l.addColorStop(0, `rgba(${c},6,12,.9)`); l.addColorStop(0.6, `rgba(${c},6,12,.6)`); l.addColorStop(1, `rgba(${c},6,12,0)`); g.save(); g.translate(x, y); g.rotate(dir + N(i * 5) * 0.5); g.scale(1, 1.6 + N(i * 11) * 2.4); g.fillStyle = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${c},4,10,.8)`; g.beginPath(); g.arc(x + (N(i * 13 + k) - 0.5) * r * 4, y + (N(i * 17 + k) - 0.5) * r * 5, 1 + N(k + i) * r * 0.11, 0, 7); g.fill(); } }
}
export function rag(base, dark, o = {}) { // 破布：直向皺褶、髒污、血、撕裂的下襬與破洞
  const { w = 512, h = 1024, tear = 0.22, holes = 8, bl = 7, seed = 1, sides = 0.05, strips = 9, draw } = o;
  return canvasTex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = N(i + seed) * w, W = 4 + N(i * 3) * w * 0.05, l = g.createLinearGradient(x - W, 0, x + W, 0), k = i % 2; l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, k ? 'rgba(20,8,2,.28)' : 'rgba(255,226,150,.16)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - W, N(i) * h * 0.4, W * 2, h); }
    for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(40,20,10,${N(i) * 0.13})`; g.beginPath(); g.ellipse(N(i * 5) * w, N(i * 9) * h, 4 + N(i) * 40, 4 + N(i * 2) * 60, 0, 0, 7); g.fill(); }
    draw?.(g, w, h); weaveOver(g, w, h, 0.9); const l = g.createLinearGradient(0, h * 0.45, 0, h); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, dark); g.fillStyle = l; g.fillRect(0, 0, w, h); blood(g, w, h, bl, seed + 5); blood(g, w, h * 1.0, Math.round(bl * 0.6), seed + 40, -0.6);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-2, h + 2); const n = strips; for (let i = 0; i <= n; i++) { const x = (i / n) * w, d = h * tear * (0.25 + N(i * 7 + seed) * 0.9); g.lineTo(x - w / n * 0.16, h - d * 0.15 * N(i)); for (let k = 1; k < 6; k++) g.lineTo(x - (w / n) * 0.14 * (1 - k / 6) + (N(i * 31 + k) - 0.5) * 9, h - (d * k) / 6); g.lineTo(x, h - d); for (let k = 5; k > 0; k--) g.lineTo(x + (w / n) * 0.16 * (1 - k / 6) + (N(i * 37 + k) - 0.5) * 9, h - (d * k) / 6); } g.lineTo(w + 2, h + 2); g.fill();
    for (let i = 0; i < n * 3; i++) { const x = N(i * 3 + seed) * w, d = h * 0.03 * N(i + 2); g.beginPath(); g.moveTo(x - 10, h + 1); g.lineTo(x, h - d); g.lineTo(x + 10, h + 1); g.fill(); }
    for (let i = 0; i < holes; i++) { const x = (0.1 + N(i * 19 + seed) * 0.8) * w, y = h * (0.5 + N(i * 23 + seed) * 0.4), r = w * (0.008 + N(i) * 0.03); g.beginPath(); for (let k = 0; k < 11; k++) { const a = k * 0.571, q = r * (0.5 + N(i * 11 + k)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 2.2); } g.fill(); }
    if (sides) for (let i = 0; i < 26; i++) { const y = h * (0.2 + N(i * 29 + seed) * 0.8), d = w * sides * N(i * 41) * (0.4 + y / h), e = i % 2; g.beginPath(); g.moveTo(e ? 0 : w, y - 16); g.lineTo(e ? d : w - d, y + 6); g.lineTo(e ? 0 : w, y + 22); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  });
}
// 右手：握拳包住沿 Z 軸的柄
export function fist(s) {
  const g = [], R = 0.024; g.push(at(deform(ball(0.04, 14, 12), (v) => { v.x *= 0.52; }), s * 0.034, 0.012, 0, 0, 0, s * 10, 1, 1.15, 1.02), at(ball(0.027, 10, 8), s * 0.018, 0.042, 0, 0, 0, 0, 1, 1.3, 1.1));
  for (let i = 0; i < 4; i++) { const z = -0.031 + i * 0.0205, l = [0.82, 0.96, 1, 0.92][i], pts = []; for (let k = 0; k <= 6; k++) { const a = 0.35 - (k / 6) * 3.9 * l, r = R + 0.0105 + (k === 2 || k === 4 ? 0.0024 : 0); pts.push([s * Math.cos(a) * r, Math.sin(a) * r - 0.002, z + (k / 6) * 0.002]); } g.push(wire(pts, 0.0115, 0.0088, { sides: 8, seg: 16, out: (p) => V(p.x, p.y, 0) })); }
  g.push(wire([[s * 0.03, 0.03, 0.03], [s * 0.02, 0.034, 0.045], [s * -0.006, 0.031, 0.043], [s * -0.027, 0.014, 0.034]], 0.0138, 0.0098, { sides: 8, out: (p) => V(p.x, p.y, 0) })); return merge(g);
}
// 左手：可動五指。掌心朝 -X，手指沿 -Y
export function claw(P, M, rig, { tip = M.skin, nailLen = 1 } = {}) { // tip：末節材質（染色的指尖）
  const palm = deform(loft(Array.from({ length: 19 }, (_, i) => { const t = i / 18, y = 0.06 - t * 0.106; return [y, 0.0205 - t * 0.006 - 0.009 * smoothstep(0.86, 1, t), 0.025 + 0.017 * smoothstep(0.1, 0.6, t) - 0.006 * smoothstep(0.88, 1, t), 0.0115 + 0.01 * smoothstep(0, 0.7, t)]; }), 32), (v) => { const back = smoothstep(0.02, 0.032, v.x), low = smoothstep(0.012, -0.03, v.y); v.x += back * low * 0.0026 * Math.cos((v.z - 0.0005) * 300) + (1 - back) * 0.005 * Math.exp(-(v.z ** 2) / 0.0003) * (1 - low); }); // 手背指節與掌心凹陷
  P.add('haL', M.skin, palm, at(ball(0.0185, 12, 9), 0.012, 0.014, 0.027, 0, 0, 0, 0.95, 1.45, 0.9)); // 掌與拇指丘
  const R = [[0.0128, 0.0112, 0.0102], [0.0104, 0.0094, 0.0083], [0.0108, 0.0097, 0.0085], [0.0104, 0.0093, 0.0082], [0.0092, 0.0082, 0.0073]];
  rig.fl.forEach((f, i) => ['a', 'b', 'c'].forEach((c, j) => {
    const L = f.len[j], r = R[i][j], q = j < 2 ? R[i][j + 1] : r * 0.72; P.add(`f${i}${c}`, j === 2 ? tip : M.skin, at(ball(r * 0.93, 14, 10), 0, 0, 0), loft([[0.003, r * 0.97, r * 0.97], [-L * 0.16, r * 1.0, r * 1.02], [-L * 0.5, (r + q) * 0.475, (r + q) * 0.485], [-L * 0.88, q * 1.02, q * 1.03], [-L - 0.001, q * 0.97, q * 0.97]], 10)); if (j === 2) P.add(`f${i}c`, tip, at(ball(q, 9, 7), 0, -L, 0, 0, 0, 0, 0.9, 1, 1)); if (j === 2) P.add(`f${i}c`, M.nail, at(deform(ball(0.0062, 9, 7), (v) => { v.x *= 0.28; }), q * 0.85, -L - 0.001, 0, 0, 0, -12, 1, 1.55 * nailLen, 1.0));
  }));
}

