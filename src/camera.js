// 無雙視角：角色背後偏高、滑鼠自由旋轉、不鎖定目標。
import * as THREE from 'three';
export class MusouCam {
  constructor(cam, cols = []) { this.cols = cols; this.c = cam; this.yaw = 0; this.pitch = 0.3; this.dist = 6.2; this.zoom = 6.2; this.t = new THREE.Vector3(0, 1.5, 0); this.s = 0; this.time = 0; this.fov = 52; this.kick = 0; this.home = null; this.cine = 0; }
  shake(k) { this.s = Math.min(1.1, Math.max(this.s, k)); }
  reset(yaw) { this.home = yaw; }
  // 角色鑑賞：可以貼近看細節，越近焦點越往臉部移
  gallery(dt, input, f) {
    const h = input.held; this.vy -= input.dx * 0.005 + ((h.camR || h.right ? 1 : 0) - (h.camL || h.left ? 1 : 0)) * dt * 1.8 - (this.spin ? dt * 0.35 : 0); if (input.dx) this.spin = false; this.vp = Math.min(1.2, Math.max(-0.5, this.vp + input.dy * 0.004)); input.dx = input.dy = 0;
    this.vz = Math.min(5, Math.max(0.55, this.vz * (1 + input.wheel * 0.12))); input.wheel = 0; this.vh = Math.min(2, Math.max(0.1, this.vh + ((h.up ? 1 : 0) - (h.down ? 1 : 0)) * dt * 0.9));
    const c = this.c, y = this.vy, p = this.vp, d = this.vz; if (c.fov !== 34) { c.fov = 34; c.updateProjectionMatrix(); } c.position.set(f.pos.x + Math.sin(y) * Math.cos(p) * d, Math.max(0.06, this.vh + Math.sin(p) * d), f.pos.z + Math.cos(y) * Math.cos(p) * d); c.lookAt(f.pos.x, this.vh, f.pos.z); c.updateMatrixWorld();
  }
  openGallery(f) { this.vy = f.yaw + 0.5; this.vp = 0.06; this.vz = 4; this.vh = 1.12; this.spin = true; }
  update(dt, input, f) {
    const h = input.held, s = 0.0023 * input.sens; this.time += dt;
    this.yaw -= input.dx * s + ((h.camR ? 1 : 0) - (h.camL ? 1 : 0)) * dt * 2.4; this.pitch += input.dy * s * (input.invert ? -1 : 1) + ((h.camD ? 1 : 0) - (h.camU ? 1 : 0)) * dt * 1.4;
    if (input.dx || input.dy) this.home = null; input.dx = input.dy = 0;
    this.pitch = Math.min(1.15, Math.max(-0.12, this.pitch)); this.zoom = Math.min(11, Math.max(3.4, this.zoom + input.wheel * 0.5)); input.wheel = 0;
    if (this.home !== null) { const d = Math.atan2(Math.sin(this.home - this.yaw), Math.cos(this.home - this.yaw)); this.yaw += d * (1 - Math.exp(-dt * 12)); this.pitch += (0.3 - this.pitch) * (1 - Math.exp(-dt * 12)); if (Math.abs(d) < 0.01) this.home = null; }
    // 奔跑橫移時鏡頭微微跟隨，貼近系列手感
    if (f.state === 'run' && f.stick && this.home === null) { const d = Math.sin(f.yaw - this.yaw); if (Math.cos(f.yaw - this.yaw) > -0.3) this.yaw += d * dt * 0.55; }
    const cine = f.move?.freeze ? 1 : 0; this.cine += (cine - this.cine) * (1 - Math.exp(-dt * 9));
    const mus = f.move?.invincible && !cine ? 1.6 : 0; this.dist += (this.zoom + mus - this.dist) * (1 - Math.exp(-dt * 5));
    const k = 1 - Math.exp(-dt * 13), hy = 1.55 + f.y * 0.55; this.t.x += (f.pos.x - this.t.x) * k; this.t.z += (f.pos.z - this.t.z) * k; this.t.y += (hy - this.t.y) * (1 - Math.exp(-dt * 8));
    const c = this.cine, p = this.pitch * (1 - c) + 0.06 * c, y = this.yaw + c * Math.atan2(Math.sin(f.yaw + Math.PI + 0.45 - this.yaw), Math.cos(f.yaw + Math.PI + 0.45 - this.yaw)); let d = this.dist * (1 - c) + 3.1 * c;
    // 撞到城牆或石柱時把鏡頭往前推，避免穿模
    const blocked = (q) => { const x = this.t.x - Math.sin(y) * Math.cos(p) * q, z = this.t.z - Math.cos(y) * Math.cos(p) * q; return Math.hypot(x, z) > 57 || this.cols.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.25); };
    while (d > 2 && blocked(d)) d -= 0.2;
    this.d = this.d === undefined || d < this.d ? d : this.d + (d - this.d) * (1 - Math.exp(-dt * 6)); d = this.d;
    this.s *= Math.exp(-dt * 7); const a = this.s * 0.22, T = this.time * 47;
    const ox = (Math.sin(T) + Math.sin(T * 1.7)) * a * 0.5, oy = (Math.cos(T * 1.3) + Math.sin(T * 2.1)) * a * 0.5;
    this.c.position.set(this.t.x - Math.sin(y) * Math.cos(p) * d, Math.max(0.35, this.t.y + Math.sin(p) * d + 0.25), this.t.z - Math.cos(y) * Math.cos(p) * d);
    this.c.lookAt(this.t.x, this.t.y + 0.1 + c * 0.15, this.t.z); this.c.translateX(ox); this.c.translateY(oy);
    const fov = this.fov - c * 10 + this.s * 4; if (Math.abs(fov - this.c.fov) > 0.02) { this.c.fov = fov; this.c.updateProjectionMatrix(); }
    this.c.updateMatrixWorld();
  }
}
