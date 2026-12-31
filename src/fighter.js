// 角色狀態機：移動、連段、取消、判定事件。招式內容全部來自 characters/*/moves.js。
import * as THREE from 'three';
import { Rig, compileClip, sampleClip, writePose, basePose, PN } from './rig.js';

const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), near = (a, b) => a + 360 * Math.round((b - a) / 360);
const smooth = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
export const ARENA = 58;

export class Fighter {
  constructor(char, game) {
    this.char = char; this.game = game; this.rig = new Rig(); this.model = char.buildModel(this.rig, game.scene); game.scene.add(this.rig.root);
    this.pos = this.rig.root.position; this.yaw = 0; this.vel = new THREE.Vector3(); this.y = 0; this.vy = 0; this.grounded = true;
    this.pose = basePose(); this.snap = basePose(); this.raw = basePose(); this.bt = 1; this.bd = 0.1;
    this.state = 'idle'; this.move = null; this.t = 0; this.runT = 0; this.phase = 0; this.n = 0; this.idleT = 0;
    this.hp = char.stats.hp; this.musou = char.stats.musou; this.stk = { x: 0, z: 0 }; this.air = 0; this.last = '';
    for (const id in char.moves) { const m = char.moves[id]; m.id = id; m.clip = compileClip(m.keys); m.hits ||= []; m.fx ||= []; m.tune = { speed: 1, range: 1, dmg: 1, stop: 1, kb: 1, up: 1 }; }
  }
  blend(d) { this.snap.set(this.pose); this.bt = 0; this.bd = d; }
  start(id, turn = true) {
    const m = this.char.moves[id], g = this.game;
    this.blend(m.loop && this.move === m ? 0.001 : m.air ? 0.07 : 0.085); this.move = m; this.state = 'move'; this.t = 0; this.mash = 0; this.fired = new Set(); this.live = new Map(); this.runT = 0;
    if (turn && this.stick && !m.loop) this.yaw = Math.atan2(this.stick.x, this.stick.z);
    this.vel.set(0, 0, 0); if (m.freeze) g.freeze = m.total / 60; if (m.air) { this.vy = m.dive ? 4.5 : Math.max(this.vy, 3.2); this.air++; }
    this.last = id; g.hud?.move(m); g.lab?.onMove(m);
  }
  end(s = 'idle') { this.blend(0.12); this.state = s; this.move = null; this.n = 0; }
  jump() { this.blend(0.08); this.state = 'air'; this.move = null; this.n = 0; this.grounded = false; this.vy = this.char.stats.jump; this.air = 0; this.game.audio.play('jump'); this.game.particles.dust(this.pos, 4, 1); }
  dodge() {
    this.blend(0.05); this.state = 'dodge'; this.move = null; this.n = 0; this.t = 0;
    const s = this.stick; this.dodgeYaw = s ? Math.atan2(s.x, s.z) : this.yaw + Math.PI; if (s) this.yaw = this.dodgeYaw; this.dodgeBack = !s;
    this.game.audio.play('dodge'); this.game.particles.dust(this.pos, 6, 1.4);
  }
  // 指令解讀：依目前狀態決定可以接什麼
  command() {
    const I = this.game.input, S = this.char.strings, m = this.move, sp = this.state;
    if (sp === 'dodge' && this.t < 0.26) return;
    if (m?.invincible) return;
    const free = !m, can = (f) => free || this.t >= f;
    if (this.grounded) {
      if (I.peek('musou') && can(m?.dodge ?? 0)) { I.take('musou'); if (this.musou >= 60 || this.game.opt.infMusou) return this.start(S.musou[0]); this.game.hud.toast('無雙量表不足'); }
      const q = I.peek('C1', 'C2', 'C3', 'C4', 'C5', 'C6');
      if (q && can(m?.chain ?? 0)) { I.take(q.a); this.n = 0; return this.start(q.a); }
      if (I.peek('dodge') && can(m?.dodge ?? 0)) { I.take('dodge'); return this.dodge(); }
      if (I.peek('jump') && can(m?.jump ?? m?.chain ?? 0)) { I.take('jump'); return this.jump(); }
      const c = I.peek('charge', 'attack');
      if (c && can(m?.chain ?? 0)) {
        if (c.a === 'charge') {
          const k = m ? this.n : 0; if (m && (!this.isNormal(m) || k >= S.charge.length)) { if (this.t < m.total - 6) return; }
          I.take('charge'); const id = S.charge[m && this.isNormal(m) ? k : 0]; this.n = 0; return this.start(id);
        }
        if (free && this.runT > 0.85) { I.take('attack'); this.n = 0; return this.start(S.dash); }
        if (m && (!this.isNormal(m) || this.n >= S.normal.length) && this.t < m.total - 6) return;
        I.take('attack'); this.n = m && this.isNormal(m) && this.n < S.normal.length ? this.n + 1 : 1; return this.start(S.normal[this.n - 1]);
      }
    } else if (free) {
      const a = I.take('attack', 'charge'); if (a === 'charge') return this.start(S.airCharge); if (a && this.air < 2) return this.start(S.air);
    }
  }
  isNormal(m) { return this.char.strings.normal.includes(m.id); }

  update(dt) {
    const g = this.game, I = g.input, stick = (this.stick = I.stick(g.cam.yaw, this.stk));
    this.command();
    const m = this.move, st = this.char.stats; let vx = 0, vz = 0;
    if (m) this.updateMove(dt, m);
    else if (this.state === 'dodge') {
      this.t += dt; const k = this.t / 0.42, sp = 11.5 * Math.max(0, 1 - k * 0.85); vx = Math.sin(this.dodgeYaw) * sp; vz = Math.cos(this.dodgeYaw) * sp;
      if (k >= 1) this.end();
    } else if (this.grounded) {
      const guard = I.held.guard;
      if (stick && guard) { vx = stick.x * 2.8; vz = stick.z * 2.8; this.phase += dt * 1.5; if (this.state !== 'guard') { this.blend(0.1); this.state = 'guard'; } }
      else if (guard) { if (this.state !== 'guard') { this.blend(0.1); this.state = 'guard'; } }
      else if (stick) {
        if (this.state !== 'run') { this.blend(0.14); this.state = 'run'; this.phase = 0.1; }
        const want = Math.atan2(stick.x, stick.z), d = wrap(want - this.yaw); this.yaw += d * (1 - Math.exp(-dt * 14)); this.lean = lerp(this.lean || 0, d, 1 - Math.exp(-dt * 10));
        this.runT += dt; const sp = st.run * Math.min(1, 0.55 + this.runT * 2.4); vx = Math.sin(this.yaw) * sp; vz = Math.cos(this.yaw) * sp;
        const p0 = this.phase; this.phase = (p0 + (dt * sp) / 3.15) % 1;
        if (((p0 * 2) | 0) !== ((this.phase * 2) | 0)) { g.audio.play('step'); if (this.runT > 0.3) g.particles.dust(this.pos, 1, 0.6); }
      } else if (this.state !== 'idle') { this.blend(0.16); this.state = 'idle'; this.runT = 0; }
      if (!stick) this.runT = 0;
    } else {
      if (stick) { const want = Math.atan2(stick.x, stick.z); this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-dt * 6)); this.vel.x = lerp(this.vel.x, stick.x * 6.4, dt * 6); this.vel.z = lerp(this.vel.z, stick.z * 6.4, dt * 6); }
      vx = this.vel.x; vz = this.vel.z;
    }
    if (this.grounded && !m) { this.vel.x = vx; this.vel.z = vz; }
    this.pos.x += vx * dt; this.pos.z += vz * dt;
    // 垂直
    if (!this.grounded) {
      const dive = this.move?.dive;
      this.vy -= (dive ? (this.t > 10 ? 95 : 16) : 23) * dt; this.y += this.vy * dt;
      if (dive && this.t < 10 && this.y < 1.4) this.y = 1.4;
      if (this.y <= 0) {
        this.y = 0; this.vy = 0; this.grounded = true; this.air = 0; g.particles.dust(this.pos, 5, 1.2);
        if (dive) this.t = this.move.landAt - 0.01; else { this.end(); g.audio.play('step'); }
      }
    }
    this.pos.y = this.y;
    const r = Math.hypot(this.pos.x, this.pos.z); if (r > ARENA) { this.pos.x *= ARENA / r; this.pos.z *= ARENA / r; }
    g.world.collide(this.pos, 0.45);
    // 姿勢
    this.idleT += dt; this.samplePose(this.raw); this.bt = Math.min(1, this.bt + dt / this.bd);
    const k = smooth(this.bt), p = this.pose, a = this.snap, b = this.raw;
    if (k < 1) {
      a[32] = near(a[32], b[32]);
      // 刀身方向有兩種等價表示，取較近者避免武器亂繞
      const y1 = near(a[25], b[25]), p1 = near(a[26], b[26]), y2 = near(a[25] + 180, b[25]), p2 = near(180 - a[26], b[26]);
      if (Math.abs(y1 - b[25]) + Math.abs(p1 - b[26]) <= Math.abs(y2 - b[25]) + Math.abs(p2 - b[26])) { a[25] = y1; a[26] = p1; } else { a[25] = y2; a[26] = p2; }
      for (let i = 0; i < PN; i++) p[i] = a[i] + (b[i] - a[i]) * k;
    } else p.set(b);
    this.rig.root.rotation.y = this.yaw; this.rig.apply(p, dt); this.model.update(dt);
    // 量表自然回復
    if (!(this.move?.invincible)) this.musou = Math.min(st.musou, this.musou + dt * 4);
    if (g.opt.infMusou) this.musou = st.musou;
  }

  updateMove(dt, m) {
    const g = this.game, u = m.tune, t0 = this.t; let t = t0 + dt * 60 * u.speed;
    if (m.dive && !this.grounded) t = Math.min(t, m.landAt - 0.5);
    // C3 式的連打延長
    if (m.mash && t0 < m.mash.to && t >= m.mash.to && this.mash < m.mash.max && g.input.take('charge')) { this.mash++; t = m.mash.from + 0.01; this.t = t; for (const k of [...this.fired]) if (typeof k === 'string' && +k.split('@')[1] >= m.mash.from) this.fired.delete(k); this.live.clear(); return; }
    this.t = t; const cross = (f) => f <= t && !this.fired.has(f);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    for (const [a, b, d] of m.move || []) { const k = Math.max(0, Math.min(t, b) - Math.max(t0, a)) / (b - a); this.pos.x += s * d * k; this.pos.z += c * d * k; }
    if (m.steer && this.stick) { this.pos.x += this.stick.x * m.steer * dt; this.pos.z += this.stick.z * m.steer * dt; this.yaw += wrap(Math.atan2(this.stick.x, this.stick.z) - this.yaw) * (1 - Math.exp(-dt * 7)); }
    else if (this.stick && !m.invincible && t < (m.hits[0]?.f[0] ?? 10)) this.yaw += wrap(Math.atan2(this.stick.x, this.stick.z) - this.yaw) * (1 - Math.exp(-dt * 5));
    if (m.air && !m.dive) { this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; }
    const once = (key, f, fn) => { if (f <= t && !this.fired.has(key)) { this.fired.add(key); fn(); } };
    m.fx.forEach((e, i) => once(`fx${i}@${e.f}`, e.f, () => g.vfx.spawn(e, this)));
    (m.sfx || []).forEach(([f, n], i) => once(`s${i}@${f}`, f, () => g.audio.play(n)));
    (m.cam || []).forEach(([f, k], i) => once(`c${i}@${f}`, f, () => g.cam.shake(k)));
    if (m.impact) once(`i@${m.impact}`, m.impact, () => g.impact());
    m.hits.forEach((h, i) => {
      if (t < h.f[0] || t0 >= h.f[1]) return;
      let L = this.live.get(i);
      const beat = h.every ? Math.floor((Math.min(t, h.f[1]) - h.f[0]) / h.every) : 0;
      if (!L || L.beat !== beat) { L = { beat, ids: new Set(), x: L?.x ?? this.pos.x, z: L?.z ?? this.pos.z, yaw: L?.yaw ?? this.yaw }; this.live.set(i, L); g.lab?.onHitbox(h, L, this, m); }
      const o = h.world ? L : { x: this.pos.x, z: this.pos.z, yaw: this.yaw };
      const n = g.crowd.strike(h, u, o, this.y, L.ids, h.fly ? ((t - h.f[0]) / 60) * h.fly : 0);
      if (n) { g.onHit(n, h, u, m); }
    });
    if (m.loop) this.musou = Math.max(0, this.musou - (g.opt.infMusou ? 0 : dt * 62));
    if (t >= m.total) {
      const S = this.char.strings.musou;
      if (m.id === S[0]) return this.start(S[1], false);
      if (m.loop) return this.start(g.input.held.musou && this.musou > 0 ? S[1] : S[2], false);
      if (!this.grounded) { this.blend(0.1); this.state = 'air'; this.move = null; } else this.end();
    } else if (m.loop && !g.input.held.musou && t > 30 && t0 <= 44 && t >= 44) this.start(this.char.strings.musou[2], false);
  }

  samplePose(o) {
    const T = this.idleT, S = Math.sin;
    if (this.move) return sampleClip(this.move.clip, this.t, o);
    if (this.state === 'run') return runPose(o, this.phase, this.lean || 0);
    if (this.state === 'dodge') {
      const k = Math.min(1, this.t / 0.42), a = S(k * Math.PI);
      return writePose(o, this.dodgeBack
        ? { hip: [0, -0.18 - a * 0.14, 0.05], hr: [-8, -30, 0], sp: [14, -16, 0], hd: [-10, 44, 0], g: [-0.34, 1.05, 0.02], w: [-60, -12], fl: [0.18, a * 0.22, 0.42, 8, -10], fr: [-0.24, 0, -0.3, -46, 30], lh: null, lp: [0.42, 1.2, 0.3], ry: 0, up: a * 0.12 }
        : { hip: [0, -0.26 - a * 0.16, 0.1], hr: [30, -18, 0], sp: [22, -14, 0], hd: [-34, 26, 0], g: [-0.46, 0.96, -0.2], w: [-160, -4], fl: [0.18, a * 0.1, 0.5, 6, 0], fr: [-0.2, 0.08, -0.52, -20, 60], lh: null, lp: [0.4, 0.98, 0.3], ry: 0, up: 0 });
    }
    if (this.state === 'guard') { const a = this.stick ? S(this.phase * TAU) : 0; return writePose(o, { hip: [0, -0.16, 0], hr: [4, -14, 0], sp: [8, -6, 0], hd: [-8, 18, 0], g: [-0.24, 1.32, 0.34], w: [82, 26], lh: 0.5, fl: [0.2, Math.max(0, a) * 0.08, 0.24, 8, 0], fr: [-0.22, Math.max(0, -a) * 0.08, -0.22, -40, 0], lp: [0.3, 1.3, 0.3], ry: 0, up: 0 }); }
    if (this.state === 'air') { const v = Math.max(-1, Math.min(1, this.vy / 7)); return writePose(o, { hip: [0, 0, 0], hr: [6 - v * 6, -16, 0], sp: [8 - v * 14, -10, 0], hd: [-8, 22, 0], g: [-0.46, 1.16, -0.04], w: [-120, -16 - v * 12], fl: [0.14, 0.34 + v * 0.1, 0.2, 6, 20 + v * 24], fr: [-0.16, 0.2 - v * 0.08, -0.24 + v * 0.06, -10, 60], lh: null, lp: [0.56, 1.26 - v * 0.14, 0.04], ry: 0, up: 0 }); }
    const b = S(T * 1.9); // idle
    return writePose(o, { hip: [S(T * 0.95) * 0.012, -0.075 + b * 0.008, 0], hr: [4, -28 + S(T * 0.95) * 1.5, 0], sp: [6 + b * 1.6, -12, 0], hd: [-6 - b, 38, 0], fl: [0.17, 0, 0.3, 8, 0], fr: [-0.22, 0, -0.27, -48, 0], g: [-0.3, 1.08 + b * 0.012, 0.06], w: [28, -14 + b * 1.2], lh: 0.42, lp: [0.42, 1.1, 0.2], ry: 0, up: 0 });
  }
}

function runPose(o, ph, lean) {
  const S = Math.sin, foot = (p) => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.36) { const k = p / 0.36; return [0, lerp(0.44, -0.5, k), k * k * 44 - 8 * (1 - k)]; }
    const k = (p - 0.36) / 0.64, e = smooth(k); return [S(Math.pow(k, 0.8) * Math.PI) * 0.4, lerp(-0.5, 0.44, e), lerp(58, -12, e)];
  };
  const L = foot(ph), R = foot(ph + 0.5), a = ph * TAU, tw = Math.cos(a), bob = Math.cos(a * 2 - 1.2);
  const ln = Math.max(-1, Math.min(1, lean)) * 10;
  return writePose(o, {
    hip: [0, -0.1 + bob * 0.035, 0.04], hr: [16, -tw * 10, -ln * 0.5], sp: [10, tw * 20 - 6, -ln], hd: [-20, -tw * 9 + 6, ln * 0.5],
    fl: [0.1, L[0], L[1], 4, L[2]], fr: [-0.1, R[0], R[1], -4, R[2]],
    g: [-0.46, 1.02 + bob * 0.03, -0.1 - tw * 0.07], w: [-150 - tw * 4, -13 + bob * 2], lh: null, lp: [0.36, 1.13 - Math.abs(tw) * 0.04, 0.1 - tw * 0.36], ry: 0, up: 0,
  });
}
