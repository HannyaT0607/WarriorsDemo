// 角色狀態機：移動、連段、取消、判定事件。招式內容全部來自 characters/*/moves.js。
import { bake } from './look.js';
import * as THREE from 'three';
import { Rig, Skeleton, sampleClip } from './rig.js';
import { defaultStance } from './stance.js';

const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
const smooth = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
export const ARENA = 58;

export class Fighter {
  constructor(char, game) {
    this.char = char; this.game = game; const sk = (this.sk = new Skeleton(char.skeleton, char.stance.base)); this.stance = { ...defaultStance, ...char.stance }; this.rig = new Rig(sk); this.model = char.buildModel(this.rig, game.scene, game.detail); game.scene.add(this.rig.root);
    { const r = this.rig, body = [], wp = []; r.restPose(); r.root.updateMatrixWorld(true); r.root.traverse((m) => { if (!m.isMesh) return; let o = m, w = false; while ((o = o.parent)) if (o === r.b.weapon || (r.b.weapon2 && o === r.b.weapon2)) w = true; (w ? wp : body).push(m); }); bake(game.renderer, body, { range: 0.13, edge: true }); bake(game.renderer, wp, { range: 0.08, size: 512, edge: true }); }
    this.pos = this.rig.root.position; this.yaw = 0; this.vel = new THREE.Vector3(); this.y = 0; this.vy = 0; this.grounded = true;
    this.pose = sk.basePose(); this.snap = sk.basePose(); this.raw = sk.basePose(); this.idleT = 0; this.bt = 1; this.bd = 0.1;
    this.state = 'idle'; this.move = null; this.t = 0; this.runT = 0; this.phase = 0; this.n = 0; this.idleT = 0;
    this.hp = char.stats.hp; this.musou = char.stats.musou; this.stk = { x: 0, z: 0 }; this.air = 0; this.last = '';
    for (const id in char.moves) { const m = char.moves[id]; m.id = id; m.clip = sk.compile(m.keys); m.hits ||= []; m.fx ||= []; m.view = m.hits.concat((m.throws || []).map((t) => { const b = char.brews[t.brew === 'load' || t.brew === 'any' ? 'fire' : t.brew || 'n'].hit, f = t.f + Math.round((t.T || 0.34) * 60); return { ...b, f: [f, f + 3] }; })); m.tune = { speed: 1, range: 1, dmg: 1, stop: 1, kb: 1, up: 1 }; }
  }
  blend(d) { this.snap.set(this.pose); this.bt = 0; this.bd = d; }
  start(id, turn = true) {
    let m = this.char.moves[id]; const g = this.game; if (m.needLoad && !this.load) m = this.char.moves[(id = m.fail)]; // 沒灌注就改播失敗動作
    this.hideFlask = false; this.brewing = null; this.blend(m.loop && this.move === m ? 0.001 : m.air ? 0.07 : 0.085); this.move = m; this.state = 'move'; this.t = 0; this.mash = 0; this.fired = new Set(); this.live = new Map(); this.runT = 0;
    if (turn && this.stick && !m.loop) this.yaw = Math.atan2(this.stick.x, this.stick.z);
    this.vel.set(0, 0, 0); if (m.freeze) g.freeze = m.total / 60; if (m.air) { this.vy = m.dive ? 4.5 : Math.max(this.vy, 3.2); this.air++; }
    this.last = id; g.hud?.move(m); g.voice?.say(id); g.lab?.onMove(m);
  }
  end(s = 'idle') { this.hideFlask = false; this.brewing = null; this.blend(0.12); this.state = s; this.move = null; this.n = 0; }
  jump() { this.blend(0.08); this.state = 'air'; this.move = null; this.n = 0; this.grounded = false; this.vy = this.char.stats.jump; this.air = 0; this.game.audio.play('jump'); this.game.particles.dust(this.pos, 4, 1); }
  dodge() {
    this.hideFlask = false; this.brewing = null; this.blend(0.05); this.state = 'dodge'; this.move = null; this.n = 0; this.t = 0;
    const s = this.stick; this.dodgeYaw = s ? Math.atan2(s.x, s.z) : this.yaw + Math.PI; if (s) this.yaw = this.dodgeYaw; this.dodgeBack = !s;
    this.game.audio.play('dodge'); this.game.particles.dust(this.pos, 6, 1.4);
  }
  // 指令解讀：依目前狀態決定可以接什麼
  command() {
    const I = this.game.input, S = this.char.strings, m = this.move, sp = this.state;
    if (sp === 'dodge' && this.t < 0.26) return;
    if (m?.invincible) return;
    if (!S.normal.length && I.take('attack', 'charge', 'musou', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6')) return this.game.hud.toast('這個角色的招式還沒設定'); // 只有模型與站姿的角色
    const free = !m, can = (f) => free || this.t >= f;
    if (this.grounded) {
      if (S.musou && I.peek('musou') && can(m?.dodge ?? 0)) { I.take('musou'); if (this.musou >= 60 || this.game.opt.infMusou) return this.start(S.musou[0]); this.game.hud.toast('無雙量表不足'); }
      const q = I.peek('C1', 'C2', 'C3', 'C4', 'C5', 'C6');
      if (q && can(m?.chain ?? 0)) { I.take(q.a); const id = S.charge[+q.a[1] - 1]; if (id) { this.n = 0; return this.start(id); } }
      if (I.peek('dodge') && can(m?.dodge ?? 0)) { I.take('dodge'); return this.dodge(); }
      if (I.peek('jump') && can(m?.jump ?? m?.chain ?? 0)) { I.take('jump'); return this.jump(); }
      const c = I.peek('charge', 'attack');
      if (c && can(m?.chain ?? 0)) {
        if (c.a === 'charge') {
          const k = m ? this.n : 0; if (m && (!this.isNormal(m) || k >= S.charge.length)) { if (this.t < m.total - 6) return; }
          I.take('charge'); const id = S.charge[m && this.isNormal(m) ? k : 0]; this.n = 0; return this.start(id);
        }
        if (free && S.dash && this.runT > 0.85) { I.take('attack'); this.n = 0; return this.start(S.dash); }
        if (m && (!this.isNormal(m) || this.n >= S.normal.length) && this.t < m.total - 6) return;
        I.take('attack'); this.n = m && this.isNormal(m) && this.n < S.normal.length ? this.n + 1 : 1; return this.start(S.normal[this.n - 1]);
      }
    } else if (free) {
      const a = I.take('attack', 'charge'); if (a === 'charge' && S.airCharge) return this.start(S.airCharge); if (a && S.air && this.air < 2) return this.start(S.air);
    }
  }
  // 灌注：同屬性疊濃度（最多三層），不同屬性直接換掉
  infuse(k) { const L = this.load; this.load = L && L.k === k ? { k, lv: Math.min(3, L.lv + 1) } : { k, lv: 1 }; this.brewing = null; this.game.hud.brew(this.load); this.game.audio.play('charge'); }
  isNormal(m) { return this.char.strings.normal.includes(m.id); }

  update(dt) {
    const g = this.game, I = g.input, stick = (this.stick = this.frozen ? null : I.stick(g.cam.yaw, this.stk));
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
      this.sk.unwind(a, b);
      for (let i = 0; i < p.length; i++) p[i] = a[i] + (b[i] - a[i]) * k;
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
    (m.throws || []).forEach((e, i) => once(`t${i}@${e.f}`, e.f, () => g.shots.throw(e, this, m)));
    (m.on || []).forEach(([f, fn], i) => once(`o${i}@${f}`, f, () => fn(g.shots, this, m)));
    if (m.infuse) once(`inf@${m.infuse[0]}`, m.infuse[0], () => this.infuse(m.infuse[1]));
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
      if (S && m.id === S[0]) return this.start(S[1], false);
      if (m.loop) return this.start(g.input.held.musou && this.musou > 0 ? S[1] : S[2], false);
      if (!this.grounded) { this.blend(0.1); this.state = 'air'; this.move = null; } else this.end();
    } else if (m.loop && !g.input.held.musou && t > 30 && t0 <= 44 && t >= 44) this.start(this.char.strings.musou[2], false);
  }

  // 站姿全部問角色自己的 stance.js；ry、up 先歸零，沒寫的欄位沿用基準站姿
  samplePose(o) {
    if (this.move) return sampleClip(this.move.clip, this.t, o);
    const s = this.stance, T = this.idleT, sk = this.sk; sk.write(o, sk.base); let p;
    if (this.state === 'run') p = s.run(this.phase, this.lean || 0, T);
    else if (this.state === 'dodge') p = s.dodge(Math.min(1, this.t / 0.42), this.dodgeBack, T);
    else if (this.state === 'guard') p = s.guard(this.stick ? Math.sin(this.phase * TAU) : 0, T);
    else if (this.state === 'air') p = s.air(Math.max(-1, Math.min(1, this.vy / 7)), T);
    else p = s.idle(T);
    return sk.write(o, p);
  }
}
