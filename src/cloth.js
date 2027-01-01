// Verlet 布料：披風、戰袍下襬、髮束、飄帶共用。
import * as THREE from 'three';
const v = new THREE.Vector3();
export class Cloth {
  // o: { cols, rows, len, width(r)->寬度倍率, pins:[[x,y,z]..左→右 bone 局部座標], bone, mat, stiff, wind, grav }
  constructor(scene, o) {
    Object.assign(this, { drag: 0.965, grav: 13, wind: 1, back: 0, pad: 0, behind: null, guide: null, spread: 0.4 }, o);
    const { cols: C, rows: R } = this, n = C * R;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2), idx = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      uv[(r * C + c) * 2] = C > 1 ? c / (C - 1) : 0.5; uv[(r * C + c) * 2 + 1] = 1 - r / (R - 1);
      if (r < R - 1 && c < C - 1) { const a = r * C + c, b = a + 1, d = a + C, e = d + 1; idx.push(a, d, b, b, d, e); }
    }
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    scene.add(this.mesh);
    this.seg = this.len / (R - 1); this.acc = 0; this.t = Math.random() * 9; this.init = false;
    this.topW = Math.hypot(...[0, 1, 2].map((k) => this.pins[1][k] - this.pins[0][k]));
  }
  pin() {
    const { cols: C, p, bone, pins } = this;
    for (let c = 0; c < C; c++) {
      const s = C > 1 ? c / (C - 1) : 0, bow = Math.sin(s * Math.PI) * this.back;
      v.set(pins[0][0] + (pins[1][0] - pins[0][0]) * s, pins[0][1] + (pins[1][1] - pins[0][1]) * s, pins[0][2] + (pins[1][2] - pins[0][2]) * s - bow).applyMatrix4(bone.matrixWorld);
      p[c * 3] = v.x; p[c * 3 + 1] = v.y; p[c * 3 + 2] = v.z;
    }
  }
  reset() {
    this.pin(); const { cols: C, rows: R, p, q } = this;
    for (let i = C * 3; i < C * R * 3; i++) p[i] = p[i - C * 3] - (i % 3 === 1 ? this.seg : 0);
    if (this.guide) { // 駝背角色：沿著背往後鋪開再垂下，避免一生成就穿到身前
      const e = this.bone.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = e[8] / l, fz = e[10] / l;
      for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) { const i = (r * C + c) * 3, k = i - C * 3, t = r / R * this.len < 0.6 ? 0.85 : 0.15, w = (0.5 - c / (C - 1)) * this.topW * (this.width(r / (R - 1)) - this.width((r - 1) / (R - 1))); p[i] = p[k] - fx * this.seg * t + fz * w; p[i + 1] = p[k + 1] - this.seg * Math.sqrt(1 - t * t); p[i + 2] = p[k + 2] - fz * this.seg * t - fx * w; }
    }
    q.set(p); this.init = true;
  }
  update(dt, balls) {
    if (!this.init) this.reset();
    const p = this.p; if (Math.abs(p[0] - this.bone.matrixWorld.elements[12]) > 6) this.reset();
    this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 60;
    let did = 0;
    while (this.acc >= h) { this.acc -= h; this.step(h, balls); did = 1; }
    this.pin();
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  step(h, balls) {
    const { cols: C, rows: R, p, q, seg } = this, n = C * R; this.t += h; this.pin();
    let wx = Math.sin(this.t * 1.3) * 1.6 * this.wind, wz = -(1.2 + Math.sin(this.t * 2.1)) * 1.4 * this.wind;
    const e = this.bone.matrixWorld.elements, fl2 = Math.hypot(e[8], e[10]) || 1, fx = e[8] / fl2, fz = e[10] / fl2, side = this.behind !== null, gm = this.guide && this.guide.matrixWorld.elements; // guide：駝背角色的下半截改以骨盆為界
    if (side) { const w = (1.2 + Math.sin(this.t * 2.1)) * 1.4 * this.wind; wx = -fx * w + fz * wx * 0.5; wz = -fz * w - fx * wx * 0.5; } // 背後的布：風永遠往身後吹
    for (let i = C; i < n; i++) {
      const k = i * 3, r = (i / C) | 0, fl = Math.sin(this.t * 7 + r * 1.1 + (i % C)) * 1.5 * this.wind;
      for (let a = 0; a < 3; a++) {
        const x = p[k + a], acc = a === 1 ? -this.grav : a === 0 ? wx + fl : wz + fl * 0.6;
        let d = (x - q[k + a]) * this.drag; if (d > 0.35) d = 0.35; else if (d < -0.35) d = -0.35;
        q[k + a] = x; p[k + a] = x + d + acc * h * h;
      }
    }
    for (let it = 0; it < 3; it++) {
      for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) {
        const i = (r * C + c) * 3; this.link(i - C * 3, i, seg, r === 1);
        if (c) this.link(i - 3, i, (this.topW / (C - 1)) * this.width(r / (R - 1)), false);
      }
      for (let i = C; i < n; i++) {
        const k = i * 3;
        for (const b of balls) {
          const x = p[k] - b.x, y = p[k + 1] - b.y, z = p[k + 2] - b.z, d = x * x + y * y + z * z;
          const R0 = b.r + this.pad; if (d < R0 * R0 && d > 1e-6) { const s = R0 / Math.sqrt(d); p[k] = b.x + x * s; p[k + 1] = b.y + y * s; p[k + 2] = b.z + z * s; }
        }
        if (side) { const r = (i / C) | 0, gt = gm ? Math.min(1, r / R * this.len / 0.5) : 0, ox = gm ? e[12] + (gm[12] - e[12]) * gt : e[12], oz = gm ? e[14] + (gm[14] - e[14]) * gt : e[14];
          if (gm) { const sx = (p[k] - ox) * fz - (p[k + 2] - oz) * fx, want = (0.5 - (i % C) / (C - 1)) * this.topW * this.width(r / (R - 1)) * 0.9, m = (sx - want) * 0.07 + sx - Math.max(-this.spread, Math.min(this.spread, sx)); { p[k] -= fz * m; p[k + 2] += fx * m; q[k] -= fz * m * 0.8; q[k + 2] += fx * m * 0.8; } } // 維持攤開、不從肩側滑落
          const lim = this.behind + r / R * 0.12, d = (p[k] - ox) * fx + (p[k + 2] - oz) * fz - lim; if (d > 0) { p[k] -= fx * d; p[k + 2] -= fz * d; q[k] -= fx * d * 0.7; q[k + 2] -= fz * d * 0.7; } } // 不准翻到身前
        if (p[k + 1] < 0.03) { p[k + 1] = 0.03; q[k] += (p[k] - q[k]) * 0.5; q[k + 2] += (p[k + 2] - q[k + 2]) * 0.5; }
      }
    }
  }
  link(a, b, len, fixed) {
    const p = this.p, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-5;
    const s = (d - len) / d;
    if (fixed) { p[b] -= x * s; p[b + 1] -= y * s; p[b + 2] -= z * s; } else {
      const m = s * 0.5; p[a] += x * m; p[a + 1] += y * m; p[a + 2] += z * m; p[b] -= x * m; p[b + 1] -= y * m; p[b + 2] -= z * m;
    }
  }
}
