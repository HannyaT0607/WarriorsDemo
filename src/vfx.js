// 00GameDevs VFX Library 接入層：物件池、預熱、跟隨、快轉與截斷。
import * as THREE from 'three';
import { createVFX } from '../vendor/vfx/index.js';
// 函式庫部分「爆炸類」特效以中心為原點，需要抬高才會貼地（單位：size=1 時）
const LIFT = { shockwave: 1.02, 'thunder-strike': 1.02, 'energy-burst': 1.02, 'wind-vortex': 1.02 };
const TOP = 10;
export class VFX {
  constructor(game) { this.game = game; this.pool = new Map(); this.live = []; this.light = new THREE.PointLight('#8fc8ff', 0, 16, 1.6); this.light.position.y = 2; game.scene.add(this.light); }
  key(e) { return e.id + JSON.stringify(e.opts || {}); }
  async make(e) {
    const k = this.key(e); if (!this.pool.has(k)) this.pool.set(k, []);
    const fx = await createVFX(e.id, e.opts || {}), holder = new THREE.Group(); holder.add(fx.group); holder.visible = false;
    // 移除特效自帶燈光，避免燈光數量變動造成全場 shader 重編譯而卡頓
    const L = []; fx.group.traverse((o) => { if (o.isLight) L.push(o); if (o.isMesh || o.isPoints) o.frustumCulled = false; }); L.forEach((o) => { o.intensity = 0; o.visible = false; });
    // 折射材質會讓整個場景多畫一次，拿掉；刀光本體不受影響
    const T = []; fx.group.traverse((o) => { if ([].concat(o.material || []).some((m) => m.transmission > 0)) T.push(o); }); T.forEach((o) => o.removeFromParent());
    this.game.scene.add(holder); const s = { fx, holder, k, busy: false }; this.pool.get(k).push(s); return s;
  }
  async preload(char, onStep) {
    const list = [], seen = new Set(), add = (e, n) => { const k = this.key(e); if (!seen.has(k)) { seen.add(k); for (let i = 0; i < n; i++) list.push(e); } };
    add(HIT, 5); for (const id in char.moves) for (const e of char.moves[id].fx) { const same = char.moves[id].fx.filter((x) => this.key(x) === this.key(e)).length; add(e, Math.max(same, e.id === 'shockwave' ? 1 : same)); }
    for (const e of Object.values(char.fxPool || {})) add(e, e.n || 2); // 藥劑等招式表以外用到的特效
    let i = 0; for (const e of list) { try { await this.make(e); } catch (err) { console.warn('特效載入失敗', e.id, err); } onStep?.(++i / list.length, e.id); if (i % 3 === 0) await new Promise((r) => setTimeout(r)); }
  }
  // 每款特效實際畫一次，把 shader 編譯留在載入畫面
  async warm(renderer, cam, onStep) {
    const all = [...this.pool.values()].flat(); let i = 0; // 每一個實例都要畫過，GPU 緩衝才會先上傳
    for (const s of all) { s.holder.visible = true; s.holder.position.set(0, 0, 0); s.fx.setCameraPosition?.(cam.position); for (const t of [0.05, 0.2, 0.3]) s.fx.update(t, cam); renderer.compile(this.game.scene, cam); renderer.render(this.game.scene, cam); s.holder.visible = false; onStep?.(++i / all.length); await new Promise((r) => setTimeout(r)); }
  }
  get(e) {
    const l = this.pool.get(this.key(e)); if (!l?.length) { this.make(e).catch(() => {}); return null; }
    let s = l.find((x) => !x.busy); if (!s) { s = l.reduce((a, b) => (a.age > b.age ? a : b)); this.live.splice(this.live.indexOf(s), 1); }
    return s;
  }
  spawn(e, f, pos, yaw) {
    if (this.live.length >= TOP * 2) return; const s = this.get(e); if (!s) return;
    const y = yaw ?? f.yaw, [ax, ay, az] = e.at || [0, 0, 0], p = pos || f.pos, S = Math.sin(y), C = Math.cos(y);
    s.busy = true; s.age = 0; s.e = e; s.life = e.life || 99; s.f = e.follow ? f : null; s.off = [ax, ay + (LIFT[e.id] || 0) * (e.opts?.size || 1), az];
    s.holder.position.set(p.x + C * ax + S * az, (pos ? p.y : 0) + s.off[1], p.z - S * ax + C * az); s.holder.rotation.y = y + ((e.turn || 0) * Math.PI) / 180; s.holder.scale.setScalar(e.scale || 1); s.holder.visible = true;
    s.fx.reset(); if (e.skip) { let k = e.skip; while (k > 0) { s.fx.update(Math.min(k, 0.05), this.game.camera); k -= 0.05; } }
    this.live.push(s); if (e.id !== HIT.id) { this.light.color.set(e.opts?.color || e.opts?.colorPrimary || '#a9c4ff'); this.light.position.set(s.holder.position.x, 2, s.holder.position.z); this.light.intensity = 15; }
    return s;
  }
  hit(x, y, z, yaw, scale = 0.55) { this.spawn({ ...HIT, scale }, null, { x, y: y - 1.55 * scale, z }, yaw); }
  update(dt) {
    this.light.intensity *= Math.exp(-dt * 6); const cam = this.game.camera;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i]; s.age += dt;
      if (s.f) { const y = s.f.yaw, S = Math.sin(y), C = Math.cos(y), o = s.off; s.holder.position.set(s.f.pos.x + C * o[0] + S * o[2], o[1], s.f.pos.z - S * o[0] + C * o[2]); }
      s.fx.setCameraPosition?.(cam.position); s.fx.setCamera?.(cam); s.fx.update(dt, cam);
      const over = s.age - s.life; if (over > 0) s.holder.scale.setScalar(Math.max(0.001, (s.e.scale || 1) * (1 - over / 0.12)));
      if (s.fx.finished || over > 0.12) { s.busy = false; s.holder.visible = false; this.live.splice(i, 1); }
    }
  }
}
const HIT = { id: 'crimson-slash-hit', opts: { quality: 'low', density: 0.7, duration: 0.55, cutLength: 3.6 } };
