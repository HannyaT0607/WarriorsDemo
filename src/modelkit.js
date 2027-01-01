// 程序化建模工具：不用外部模型，用截面放樣拼出盔甲與肢體。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 模型細節倍率：1＝鑑賞級、0.5＝遊戲用。所有曲面分段都乘上它
let _pl, DET = 1; export const setDetail = (d) => { DET = d; _pl = null; };
const dq = (n, lo) => Math.max(lo, Math.round(n * DET));

// rings: [[y, rx, rz, dx=0, dz=0], ...] 由上往下；a0/a1 控制只做一段弧（甲片）
export function loft(rings, seg = 14, a0 = 0, a1 = 360, cap = true) {
  const P = [], U = [], I = [], full = a1 - a0 >= 360, n = rings.length;
  rings.forEach((r, i) => {
    for (let s = 0; s <= seg; s++) {
      const a = ((a0 + ((a1 - a0) * s) / seg) * Math.PI) / 180;
      P.push(Math.sin(a) * r[1] + (r[3] || 0), r[0], Math.cos(a) * r[2] + (r[4] || 0)); U.push(s / seg, 1 - i / (n - 1));
    }
  });
  const w = seg + 1;
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const a = i * w + s, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); }
  if (cap && full) for (const e of [0, n - 1]) {
    const r = rings[e], c = P.length / 3; P.push(r[3] || 0, r[0], r[4] || 0); U.push(0.5, 0.5);
    for (let s = 0; s < seg; s++) { const a = e * w + s; e ? I.push(a, c, a + 1) : I.push(a, a + 1, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeVertexNormals();
  if (full) { const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * w, b = a + seg; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, dq(a, 6), dq(b, 4));
export const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
export const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
export const ring = (R, r, s = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, DET < 0.8 ? 4 : 6, dq(s, 8), arc);
export function at(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const d = Math.PI / 180;
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * d, ry * d, rz * d)), new THREE.Vector3(sx, sy, sz)));
}
export function merge(list) {
  return mergeGeometries(list.map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
}
// 依「骨頭 × 材質」合併，減少 draw call
export class Parts {
  constructor() { this.m = new Map(); }
  add(bone, mat, ...g) { if (!this.m.has(bone)) this.m.set(bone, new Map()); const k = this.m.get(bone); if (!k.has(mat)) k.set(mat, []); k.get(mat).push(...g); return this; }
  build(b) { for (const [bn, k] of this.m) for (const [mat, l] of k) { const m = new THREE.Mesh(merge(l), mat); m.castShadow = !mat.userData.fine; m.receiveShadow = true; b[bn].add(m); } }
}
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
// 邊緣光：只留一點天光勾邊，避免塑膠感
export function rim(mat, color = '#ffb27a', power = 3, gain = 0.9) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.rimC = { value: new THREE.Color(color).lerp(new THREE.Color('#d8c8b0'), 0.6).multiplyScalar(gain * 0.28) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat rimF=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),${power.toFixed(1)});totalEmissiveRadiance+=rimC*rimF*(.35+.65*saturate(normal.y+.35));`);
  };
  mat.customProgramCacheKey = () => 'rim' + power;
  return mat;
}

// ─────────────── 精細化工具
const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function deform(g, fn) { const a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); fn(v, i); a.setXYZ(i, v.x, v.y, v.z); } return weldNormals(g); }
export function weldNormals(g) { // 重算法線並縫合 UV 接縫
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const key = (i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), e = m.get(k); e ? e.push(i) : m.set(k, [i]); }
  for (const l of m.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / d, y / d, z / d); }
  return g;
}
// 截面表 rings 上的任意點：a 角度、y 高度、off 向外偏移
export function surf(rings, a, y, off = 0) {
  let i = 0; while (i < rings.length - 2 && y < rings[i + 1][0]) i++; const A = rings[i], B = rings[i + 1], t = Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0] || 1))), m = (k) => lerp(A[k] || 0, B[k] || 0, t), r = (a * Math.PI) / 180;
  const rx = m(1), rz = m(2), nx = Math.sin(r) / rx, nz = Math.cos(r) / rz, l = Math.hypot(nx, nz) || 1;
  return new THREE.Vector3(Math.sin(r) * rx + m(3) + (nx / l) * off, y, Math.cos(r) * rz + m(4) + (nz / l) * off);
}
// 漸細管線：金飾、眉睫、髮束、獸角共用。flat<1 壓扁，up 決定壓扁方向（指向表面外側）
export function wire(pts, r0, r1 = r0, o = {}) {
  let { seg = pts.length * 3, sides = 6 } = o; seg = dq(seg, Math.min(seg, 4)); sides = dq(sides, 4); const { flat = 1, out, ease = (t) => lerp(r0, r1, t), closed = false } = o, c = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed), P = [], U = [], I = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; c.getPoint(t, q); c.getTangent(t, T); out ? N.copy(typeof out === 'function' ? out(q, t) : out) : N.set(q.x, 0, q.z); if (N.lengthSq() < 1e-8) N.set(0, 0, 1); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); const r = ease(t);
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r * flat; P.push(q.x + B.x * x + N.x * y, q.y + B.y * x + N.y * y, q.z + B.z * x + N.z * y); U.push(k / sides, t); if (i < seg && k < sides) { const e = i * (sides + 1) + k; I.push(e, e + 1, e + sides + 1, e + 1, e + sides + 2, e + sides + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return weldNormals(g);
}
// 捲雲紋：在截面表的表面上畫螺旋。(a,y) 起點、R 半徑、turns 圈數、dir 方向、phi 起始角
export function scroll(rings, a, y, R, o = {}) {
  const { turns = 1.6, dir = 1, phi = 0, r = 0.0042, off = 0.002, tail = 0, n = 22 } = o, pts = [], per = (yy) => { const s = surf(rings, a, yy); return (180 / Math.PI) / Math.max(0.03, Math.hypot(s.x, s.z)); };
  if (tail) for (let i = 0; i < 6; i++) { const t = 1 - i / 6, th = phi, x = Math.cos(th) * R - Math.sin(th) * dir * -tail * t, z = Math.sin(th) * R + Math.cos(th) * dir * -tail * t + Math.sin(t * 3) * tail * 0.12; pts.push(surf(rings, a + x * per(y + z), y + z, off)); }
  for (let i = 0; i <= n; i++) { const t = i / n, th = phi + dir * t * turns * Math.PI * 2, q = R * (1 - t * 0.86), x = Math.cos(th) * q, z = Math.sin(th) * q; pts.push(surf(rings, a + x * per(y + z), y + z, off)); }
  return wire(pts, r * 0.7, r * 1.25, { flat: 0.75, seg: pts.length * 2, sides: 5 });
}
export const edge = (rings, y, r, a0 = 0, a1 = 360, off = 0, flat = 1) => { const n = dq(28, 12), p = []; for (let i = 0; i <= n; i++) p.push(surf(rings, a0 + ((a1 - a0) * i) / n, y, off)); return wire(p, r, r, { flat, seg: 48, sides: 6, out: new THREE.Vector3(0, 1, 0) }); };
// 取 rings 的一段，向外加厚成甲片（內外兩層＋上下緣）
export function shell(rings, y0, y1, off, th, a0 = 0, a1 = 360, seg = 22, flare = 0) {
  seg = dq(seg, 10); const row = [], n = dq(7, 3); for (let i = 0; i <= n; i++) row.push(lerp(y0, y1, i / n)); const loop = [...row.map((y, i) => [y, off + th + flare * (i / n) ** 2]), ...[...row].reverse().map((y, i) => [y, off + flare * ((n - i) / n) ** 2])]; loop.push(loop[0]);
  const P = [], U = [], I = []; loop.forEach(([y, o], i) => { for (let s = 0; s <= seg; s++) { const p = surf(rings, a0 + ((a1 - a0) * s) / seg, y, o); P.push(p.x, p.y, p.z); U.push(s / seg, 1 - i / (loop.length - 1)); if (i < loop.length - 1 && s < seg) { const a = i * (seg + 1) + s; I.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 逐片札甲：回傳 { plate, cord, stud }，每片都是有倒角的實體甲葉
const plateGeo = () => _pl || (_pl = (() => { const s = new THREE.Shape(); s.moveTo(-0.42, 0.5); s.lineTo(0.42, 0.5); s.lineTo(0.42, -0.3); s.quadraticCurveTo(0.4, -0.5, 0, -0.56); s.quadraticCurveTo(-0.4, -0.5, -0.42, -0.3); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: DET < 0.8 ? 1 : 2, curveSegments: DET < 0.8 ? 1 : 4 }).translate(0, 0, -0.03); })());
export function lames(rings, y0, y1, rows, w, a0, a1, off = 0.004, tilt = 7) {
  const out = { plate: [], cord: [], stud: [] }, h = (y0 - y1) / rows, m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  for (let r = 0; r < rows; r++) {
    const y = y0 - h * (r + 0.5), mid = surf(rings, (a0 + a1) / 2, y), arc = (Math.hypot(surf(rings, a0, y).x, surf(rings, a0, y).z) + Math.hypot(mid.x, mid.z)) / 2, n = Math.max(2, Math.round((((a1 - a0) * Math.PI) / 180) * arc / w)), da = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const a = a0 + da * (i + 0.5 + (r % 2 ? 0.0 : 0)), p = surf(rings, a, y, off + (r % 2) * 0.0008), u = surf(rings, a, y + h * 0.4, off), d = surf(rings, a, y - h * 0.4, off), l = surf(rings, a - da / 2, y, off), q = surf(rings, a + da / 2, y, off), W = l.distanceTo(q);
      X.subVectors(q, l).normalize(); Y.subVectors(u, d).normalize(); Z.crossVectors(X, Y).normalize(); Y.applyAxisAngle(X, (tilt * Math.PI) / 180); Z.crossVectors(X, Y);
      m.makeBasis(X.clone().multiplyScalar(W * 1.02), Y.clone().multiplyScalar(h * 1.22), Z.clone().multiplyScalar(0.045)); m.setPosition(p); out.plate.push(plateGeo().clone().applyMatrix4(m));
      const c = p.clone().addScaledVector(Y, h * 0.2).addScaledVector(Z, 0.0062); m.makeBasis(X, Y, Z).setPosition(c); out.cord.push(new THREE.BoxGeometry(W * 0.2, h * 0.36, 0.003).applyMatrix4(m));
      m.setPosition(p.clone().addScaledVector(Y, -h * 0.26).addScaledVector(Z, 0.0055)); out.stud.push((DET < 0.8 ? new THREE.OctahedronGeometry(W * 0.09) : new THREE.SphereGeometry(W * 0.085, 6, 4)).applyMatrix4(m));
    }
  }
  return out;
}
// 吞口獸首：肩甲、腰扣、戟座共用，朝 +Z，約 1 單位大
export function beast() {
  const g = [], w = (p, a, b, o) => g.push(wire(p, a, b, { sides: 7, ...o })), F = new THREE.Vector3(0, 0, 1);
  g.push(at(ball(0.46, 18, 14), 0, 0, 0, 0, 0, 0, 1.02, 0.92, 0.66), at(ball(0.24, 14, 10), 0, -0.12, 0.3, 0, 0, 0, 1.15, 0.72, 0.95), at(ball(0.11, 10, 8), 0, -0.03, 0.49, 0, 0, 0, 1.25, 0.8, 0.8));
  for (const s of [-1, 1]) {
    g.push(at(ball(0.07, 8, 6), s * 0.12, -0.06, 0.48), at(cone(0.045, 0.2, 6), s * 0.17, -0.34, 0.36, 172, 0, s * 6), at(cone(0.03, 0.12, 6), s * 0.08, -0.31, 0.42, 175));
    w([[s * 0.05, 0.13, 0.36], [s * 0.18, 0.2, 0.36], [s * 0.36, 0.33, 0.24], [s * 0.52, 0.52, 0.06]], 0.085, 0.012); w([[s * 0.1, -0.2, 0.4], [s * 0.27, -0.18, 0.32], [s * 0.42, -0.02, 0.2], [s * 0.52, 0.12, 0.06]], 0.04, 0.05);
    w([[s * 0.16, 0.34, 0.2], [s * 0.26, 0.56, 0.16], [s * 0.42, 0.72, 0.02], [s * 0.4, 0.92, -0.16]], 0.075, 0.01);
    for (let i = 0; i < 4; i++) { const a = -0.5 + i * 0.42; w([[s * Math.cos(a) * 0.4, Math.sin(a) * 0.38, 0.12], [s * Math.cos(a) * 0.56, Math.sin(a) * 0.52, 0.12], [s * Math.cos(a + 0.25) * 0.7, Math.sin(a + 0.25) * 0.62, 0.04], [s * Math.cos(a + 0.55) * 0.66, Math.sin(a + 0.55) * 0.66, -0.02]], 0.07, 0.012, { flat: 0.7, out: F }); }
  }
  return merge(g);
}
export const beastEyes = () => merge([-1, 1].map((s) => at(ball(0.062, 8, 6), s * 0.19, 0.075, 0.345)));
// 蒙皮：每個部件附一個 (v)=>[boneA,boneB,weightB]
export class Skin {
  constructor(rig) { this.rig = rig; this.m = new Map(); this.names = rig.sk.bones; }
  add(mat, geo, wf) { if (!this.m.has(mat)) this.m.set(mat, []); const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [a, b, w] = wf(v); si[i * 4] = this.names.indexOf(a); si[i * 4 + 1] = this.names.indexOf(b); sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; } for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); this.m.get(mat).push(g); return this; }
  // 沿肢體局部座標（原點在上端關節、-Y 延伸）建模，再放到綁定位置
  limb(mat, geo, A, B, len, bl = 0.055) { const o = this.rig.b[A].position; geo.translate(o.x, o.y, o.z); return this.add(mat, geo, (v) => [A, B, smoothstep(o.y - len + bl, o.y - len - bl, v.y)]); }
  build() { const r = this.rig; r.restPose(); const bones = this.names.map((n) => r.b[n]), inv = bones.map((b) => b.matrixWorld.clone().invert()), sk = new THREE.Skeleton(bones, inv); for (const [mat, l] of this.m) { const m = new THREE.SkinnedMesh(mergeGeometries(l), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; r.body.add(m); m.updateMatrixWorld(true); m.bind(sk, m.matrixWorld); } }
}
// 有刃面的刀身：back/edge(t) 為前後緣 x，y0→y1；中脊厚、刃口薄
export function blade(y0, y1, back, edgeF, th = 0.012, n = 28) {
  n = dq(n, 12);
  const P = [], I = [], U = []; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(y0, y1, t), b = back(t), e = edgeF(t), m = b + (e - b) * 0.42, k = th * (1 - t * t * 0.75), c = [[b, 0], [b + (m - b) * 0.25, k * 0.85], [m, k], [e, 0], [m, -k], [b + (m - b) * 0.25, -k * 0.85], [b, 0]]; for (let j = 0; j < 6; j++) for (const q of [c[j], c[j + 1]]) { P.push(q[1], y, q[0]); U.push(q[0] * 6, t * 4); } if (i < n) for (let j = 0; j < 6; j++) { const a = i * 12 + j * 2; I.push(a, a + 12, a + 1, a + 1, a + 12, a + 13); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
