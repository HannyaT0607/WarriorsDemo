// 程序化建模工具：不用外部模型，用截面放樣拼出盔甲與肢體。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
export const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
export const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
export const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
export const ring = (R, r, s = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, 6, s, arc);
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
  build(b) { for (const [bn, k] of this.m) for (const [mat, l] of k) { const m = new THREE.Mesh(merge(l), mat); m.castShadow = m.receiveShadow = true; b[bn].add(m); } }
}
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
// 邊緣光：讓角色在紫暗背景裡跳出來（蛇魔式的強輪廓）
export function rim(mat, color = '#ffb27a', power = 3, gain = 0.9) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.rimC = { value: new THREE.Color(color).multiplyScalar(gain) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat rimF=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),${power.toFixed(1)});totalEmissiveRadiance+=rimC*rimF*(.35+.65*saturate(normal.y+.35));`);
  };
  mat.customProgramCacheKey = () => 'rim' + power;
  return mat;
}
