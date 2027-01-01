// 投擲物與藥劑系統：燒瓶飛行 → 碰撞爆炸 → 區域殘留。角色在 brews.js 定義藥劑，招式用 throws 丟、infuse 灌注。
import * as THREE from 'three';
import { loft, ball, merge, at, ring } from './modelkit.js';
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, _c = new THREE.Color(), _v = new THREE.Vector3();

// 圓底燒瓶：瓶頸沿 +Y 的反向，瓶口在原點附近、瓶身在 +Y
export const flaskGeo = (s = 1) => ({
  glass: merge([loft([[-0.055, 0.0165, 0.0165], [-0.048, 0.021, 0.021], [-0.04, 0.0145, 0.0145], [0.045, 0.014, 0.014], [0.066, 0.022, 0.022], [0.086, 0.05, 0.05], [0.112, 0.073, 0.073], [0.146, 0.083, 0.083], [0.18, 0.074, 0.074], [0.206, 0.05, 0.05], [0.22, 0.018, 0.018], [0.222, 0.001, 0.001]].reverse(), 18, 0, 360, false)]).scale(s, s, s),
  liquid: loft([[0.214, 0.004, 0.004], [0.202, 0.046, 0.046], [0.178, 0.068, 0.068], [0.146, 0.076, 0.076], [0.118, 0.069, 0.069], [0.117, 0.002, 0.002]], 16, 0, 360, false).scale(s, s, s),
  trim: merge([at(ring(0.0175, 0.0045, 14), 0, -0.05, 0, 90), at(ring(0.0165, 0.0035, 14), 0, 0.048, 0, 90), at(loft([[0.02, 0.014, 0.014], [-0.02, 0.011, 0.011]], 8), 0, -0.062, 0)]).scale(s, s, s),
});
export const glassMat = () => new THREE.MeshStandardMaterial({ color: '#b9dccf', transparent: true, opacity: 0.52, roughness: 0.1, metalness: 0.1, depthWrite: false });
export const liquidMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.75, roughness: 0.4, side: 2 });

class Puffs { // 彩色煙、火團、閃光。add=1 為發光
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0 })); const g = new THREE.InstancedBufferGeometry(), A = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = A('a'); this.b = A('b'); this.e = A('e'); this.g = g;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 a,b,e;varying vec2 u;varying vec4 c;varying vec2 k;varying float wy;varying float nz;void main(){c=b;k=e.xy;float s=sin(e.z),o=cos(e.z);u=position.xy;vec2 r=vec2(u.x*o-u.y*s,u.x*s+u.y*o);vec4 p=viewMatrix*vec4(a.xyz,1.);p.xy+=r*a.w;wy=(r.x*viewMatrix[1][0]+r.y*viewMatrix[1][1])*a.w+a.y;nz=smoothstep(.8,3.4,-p.z);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 u;varying vec4 c;varying vec2 k;varying float wy;varying float nz;float h(vec2 p){p=fract(p*vec2(123.3,456.2));p+=dot(p,p+45.3);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float q=n(u*2.1+k.y*17.)*.65+n(u*4.7-k.y*9.)*.35,r=length(u);float d=smoothstep(1.,.25,r+(q-.5)*.9)*smoothstep(-.02,.45,wy);vec3 l=c.rgb*mix(.5,1.35,smoothstep(-.9,.9,u.y*.7+(q-.5)*1.6));l=mix(l,c.rgb*(.55+.75*d)+vec3(.16)*d*d*d,k.x);float a=d*c.a*nz;gl_FragColor=vec4(l*a,a*(1.-k.x));}' }));
    m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  }
  add(o) { const p = this.d[this.i]; this.i = (this.i + 1) % this.n; Object.assign(p, { vx: 0, vy: 0, vz: 0, grow: 0, g: 0, dr: 2, al: 0.6, add: 0, sd: Math.random(), rot: rnd(0, 6), vr: rnd(-0.8, 0.8) }, o); p.l = o.m; _c.set(o.c).convertLinearToSRGB(); p.r = _c.r; p.gg = _c.g; p.bb = _c.b; }
  update(dt) {
    const A = this.a.array, B = this.b.array, E = this.e.array; let n = 0;
    for (const p of this.d) { if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; const f = Math.exp(-p.dr * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; p.s += p.grow * dt; p.rot += p.vr * dt; const t = p.l / p.m, k = n++ * 4; A[k] = p.x; A[k + 1] = p.y; A[k + 2] = p.z; A[k + 3] = p.s; B[k] = p.r; B[k + 1] = p.gg; B[k + 2] = p.bb; B[k + 3] = p.al * Math.min(1, t * 2.2) * Math.min(1, (1 - t) * 12 + 0.25); E[k] = p.add; E[k + 1] = p.sd; E[k + 2] = p.rot; }
    this.g.instanceCount = n; if (n) for (const a of [this.a, this.b, this.e]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
class Stains { // 地面藥漬：焦痕、毒沼、霜面
  constructor(scene, n = 14) {
    this.d = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0; const g = (this.g = new THREE.InstancedBufferGeometry()), A = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(k, a); return a; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.a = A('a'); this.b = A('b'); this.e = A('e'); this.t = { value: 0 };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.t }, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'attribute vec4 a,b,e;varying vec2 u;varying vec4 c;varying vec4 k;void main(){u=position.xz;c=b;k=e;gl_Position=projectionMatrix*viewMatrix*vec4(a.x+u.x*a.w,a.y,a.z+u.y*a.w,1.);}',
      fragmentShader: 'varying vec2 u;varying vec4 c;varying vec4 k;uniform float t;float h(vec2 p){p=fract(p*vec2(123.3,456.2));p+=dot(p,p+45.3);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float q=n(u*3.+k.x*31.)*.6+n(u*8.+k.x*7.)*.4,r=length(u);float d=smoothstep(.98,.72,r+(q-.5)*.55);float e=smoothstep(.55,.9,r+(q-.5)*.5)*d;float b=smoothstep(.72,.8,n(u*6.+vec2(t*.4,-t*.25)));vec3 l=c.rgb*(.35+q*.7)+c.rgb*(e*.9+b*.8)*k.y;gl_FragColor=vec4(l,d*c.a);}' }));
    m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }
  add(x, z, r, c, m, glow = 0.6, al = 0.75) { _c.set(c).convertLinearToSRGB(); this.d[this.i] = { x, z, r, m, l: m, c: [_c.r, _c.g, _c.b], glow, al, sd: Math.random(), y: 0.03 + this.i * 0.0015 }; this.i = (this.i + 1) % this.d.length; }
  update(dt) { this.t.value += dt; let n = 0; for (const p of this.d) { if (p.l <= 0) continue; p.l -= dt; const k = n++ * 4, o = Math.min(1, (p.m - p.l) * 9); this.a.array.set([p.x, p.y, p.z, p.r * (0.55 + 0.45 * o)], k); this.b.array.set([...p.c, p.al * Math.max(0, Math.min(1, p.l * 1.6))], k); this.e.array.set([p.sd, p.glow, 0, 0], k); } this.g.instanceCount = n; for (const a of [this.a, this.b, this.e]) a.needsUpdate = true; }
}
class Bolts { // 連鎖電弧：折線光帶
  constructor(scene, n = 12) { this.p = Array.from({ length: n }, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 2 * 3), 3)); const I = []; for (let i = 0; i < 12; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); return { m, l: 0 }; }); this.i = 0; }
  add(a, b, c, w = 0.09) { const q = this.p[this.i]; this.i = (this.i + 1) % this.p.length; q.a = a; q.b = b; q.w = w; q.l = q.M = 0.2; q.m.material.color.set(c); q.m.visible = true; }
  update(dt, cam) { for (const q of this.p) { if (q.l <= 0) continue; q.l -= dt; if (q.l <= 0) { q.m.visible = false; continue; } const P = q.m.geometry.attributes.position, { a, b } = q, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(cam.position.x - a[0], cam.position.y - a[1], cam.position.z - a[2])).normalize(); for (let i = 0; i < 13; i++) { const t = i / 12, j = Math.sin(t * Math.PI) ** 0.5 * L * 0.09, ox = rnd(-j, j), oy = rnd(-j, j), oz = rnd(-j, j), w = q.w * (0.4 + Math.random()) * (1 - t * 0.5); for (const s of [0, 1]) { const k = s ? w : -w; P.setXYZ(i * 2 + s, a[0] + (b[0] - a[0]) * t + ox + _v.x * k, a[1] + (b[1] - a[1]) * t + oy + _v.y * k, a[2] + (b[2] - a[2]) * t + oz + _v.z * k); } } P.needsUpdate = true; q.m.material.opacity = q.l / q.M; } }
}

export class Shots {
  V = THREE.Vector3;
  constructor(game) {
    this.g = game; this.B = game.char.brews || {}; this.on = !!game.char.brews; this.fly = []; this.zones = []; this.q = []; if (!this.on) return;
    this.puffs = new Puffs(game.scene); this.stains = new Stains(game.scene); this.bolts = new Bolts(game.scene); const G = flaskGeo(1.15), gm = glassMat(); this.lm = {}; for (const k in this.B) this.lm[k] = liquidMat(this.B[k].color);
    this.pool = Array.from({ length: 22 }, () => { const o = new THREE.Group(), l = new THREE.Mesh(G.liquid, gm); o.add(l, new THREE.Mesh(G.glass, gm)); o.visible = false; game.scene.add(o); return { o, l, busy: false }; });
    // 噬：黑洞核心
    this.holes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(n,v));vec3 c=mix(vec3(.01,0.,.02),vec3(.62,.2,1.),pow(f,2.5))+vec3(1.,.75,1.)*pow(f,9.);gl_FragColor=vec4(c,mix(.97,.0,smoothstep(.86,1.,f)));}' })); m.visible = false; m.renderOrder = 5; game.scene.add(m); return { m, l: 0 }; });
  }
  after(t, fn) { this.q.push({ t, fn }); }
  puff(o) { this.puffs.add(o); }
  // 一團爆開的彩色煙火：n 數量、R 半徑、c 顏色組
  cloud(x, y, z, c, n, R, o = {}) { c = [].concat(c); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(0.5, 1) * R * (o.v ?? 2.4); this.puff({ x: x + Math.cos(a) * R * 0.15, y: y + rnd(0, 0.3), z: z + Math.sin(a) * R * 0.15, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(0.2, 1.4) * (o.up ?? 1), s: rnd(0.3, 0.55) * R * (o.s ?? 1), grow: R * (o.grow ?? 0.45), m: rnd(0.5, 1) * (o.m ?? 0.8), c: c[i % c.length], al: o.al ?? 0.7, add: o.add ?? 0, dr: o.dr ?? 3.4 }); } }
  flash(x, y, z, c, s) { this.puff({ x, y, z, s: s * 0.75, grow: s * 1.6, m: 0.15, c, al: 0.7, add: 1, dr: 0 }); const L = this.g.vfx.light; L.color.set(c); L.position.set(x, 1.6, z); L.intensity = 16; }
  // 自動修正落點：前方 ±40 度內最近的敵人
  aim(f, d, side = 0) { const yaw = f.yaw + (side * Math.PI) / 180; let best = 1e9, D = d; for (const e of this.g.crowd.u) { if (e.st === 6 || e.st === 7) continue; const dx = e.x - f.pos.x, dz = e.z - f.pos.z, r = Math.hypot(dx, dz); if (r < 1.2 || r > d * 1.55) continue; const o = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw))); if (o > 0.7) continue; const q = Math.abs(r - d) + o * 4; if (q < best) { best = q; D = r; } } return [f.pos.x + Math.sin(yaw) * D, f.pos.z + Math.cos(yaw) * D]; }
  throw(t, f, m) { // t：招式 throws 的一筆
    let k = t.brew || 'n', lv = 1; if (k === 'load') { if (!f.load) return; k = f.load.k; lv = f.load.lv; f.load = null; this.g.hud.brew(null); } if (k === 'any') { const K = Object.keys(this.B).filter((x) => x !== 'n'); k = K[(Math.random() * K.length) | 0]; }
    const s = this.pool.find((x) => !x.busy); if (!s) return; const from = f.rig.b[t.from === 'L' ? 'haL' : 'weapon'].getWorldPosition(new THREE.Vector3()), [tx, tz] = t.free ? [f.pos.x + Math.sin(f.yaw + (t.side * Math.PI) / 180) * t.d, f.pos.z + Math.cos(f.yaw + (t.side * Math.PI) / 180) * t.d] : this.aim(f, t.d, t.side), T = t.T || 0.34, G = t.g || 26;
    Object.assign(s, { busy: true, k, lv, t: 0, m, T, tr: 0, x: from.x, y: from.y, z: from.z, vx: (tx - from.x) / T, vz: (tz - from.z) / T, vy: (0.12 - from.y) / T + (G * T) / 2, G, yaw: f.yaw, rx: rnd(0, 6), w: rnd(10, 20), roll: t.roll }); s.l.material = this.lm[k]; s.o.scale.setScalar((t.size || 1) * (1 + (lv - 1) * 0.3)); s.o.visible = true; this.fly.push(s); this.g.audio.play('toss'); if (t.hide !== 0) f.handT = t.hide || 0.34;
  }
  burst(x, z, y, k, lv, m, yaw) {
    const b = this.B[k], R = b.hit.r * (1 + (lv - 1) * 0.28), g = this.g; this.strike({ ...b.hit, r: R, dmg: b.hit.dmg * (1 + (lv - 1) * 0.35) }, x, z, yaw, m); g.audio.play('glass'); if (b.sfx) g.audio.play(b.sfx);
    for (let i = 0; i < 6; i++) g.particles.sp.add({ x, y: y + 0.2, z, vx: rnd(-5, 5), vy: rnd(1, 6), vz: rnd(-5, 5), s: rnd(0.05, 0.12), m: rnd(0.2, 0.4), g: 16, dr: 2 }); b.burst?.(this, x, z, R, lv, m, yaw);
  }
  strike(h, x, z, yaw, m, ids = new Set()) { const g = this.g, u = m?.tune || { range: 1, dmg: 1, stop: 1, kb: 1, up: 1 }; h = { shape: 'circle', react: 'flinch', dmg: 10, kb: 1, stop: 0, ...h }; if (h.shape === 'circle') h = { ...h, z: 0 }; const n = g.crowd.strike(h, u, { x, z, yaw: yaw || 0 }, 0, ids, 0); if (n) g.onHit(n, h, u, m || {}); if (g.opt.boxes) g.lab.ringAt(x, z, h.r * u.range); return n; }
  plague(x, z) { this.cloud(x, 0.5, z, ['#7fbf3a', '#3f6a22'], 9, 1.3, { m: 0.9, al: 0.55 }); this.after(0.25, () => this.strike({ r: 1.9, dmg: 4, react: 'none', status: 'venom', dur: 3, quiet: 1 }, x, z)); } // 毒發身亡者會傳染
  // 連鎖電弧：從 (x,z) 跳向最近的敵人
  chain(x, z, n, c, h, m, y = 1.1) { const seen = new Set(); let p = [x, y, z]; const hop = (k) => { if (k <= 0) return; let b = null, d = 6.5 * 6.5; for (const e of this.g.crowd.u) { if (seen.has(e.i) || e.st === 6 || e.st === 7) continue; const q = (e.x - p[0]) ** 2 + (e.z - p[2]) ** 2; if (q < d) { d = q; b = e; } } if (!b) return; seen.add(b.i); const t = [b.x, b.y + 1.05 * b.s, b.z]; this.bolts.add(p, t, c); this.flash(...t, c, 0.35); this.strike({ r: 1.0, ...h }, b.x, b.z, 0, m); p = t; this.after(0.06, () => hop(k - 1)); }; hop(n); }
  zone(o) { this.zones.push({ t: 0, n: 0, ...o }); }
  hole(x, z, r, life) { const h = this.holes.find((q) => q.l <= 0) || this.holes[0]; Object.assign(h, { x, z, r, l: life, M: life }); h.m.visible = true; }
  reset() { for (const s of this.fly) { s.busy = false; s.o.visible = false; } this.fly = []; this.zones = []; this.q = []; }
  update(dt) {
    if (!this.on) return; const g = this.g, f = g.fighter;
    for (const q of this.q) q.t -= dt; const due = this.q.filter((q) => q.t <= 0); if (due.length) { this.q = this.q.filter((q) => q.t > 0); due.forEach((q) => q.fn()); }
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const s = this.fly[i]; s.t += dt; s.vy -= s.G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.o.position.set(s.x, s.y, s.z); s.o.rotation.set(s.rx + s.t * s.w, s.yaw, 0); if ((s.tr -= dt) <= 0) { s.tr = 0.022; this.puff({ x: s.x, y: s.y, z: s.z, s: 0.1, grow: 0.25, m: 0.26, c: this.B[s.k].color, al: 0.5, add: 0.7, dr: 1 }); }
      let hit = s.y <= 0.12; if (!hit && s.t > 0.06) for (const e of g.crowd.u) { if (e.st === 6 || e.st === 7) continue; const dx = e.x - s.x, dz = e.z - s.z; if (dx * dx + dz * dz < 0.2 * e.s && s.y > e.y && s.y < e.y + 1.75 * e.s) { hit = true; break; } }
      if (hit) { s.busy = false; s.o.visible = false; this.fly.splice(i, 1); this.burst(s.x, s.z, Math.max(0.1, s.y), s.k, s.lv, s.m, s.yaw); }
    }
    for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; z.t += dt; while (z.t >= (z.n + 1) * z.every && z.n * z.every < z.life) { z.n++; if (z.hit) this.strike({ ...z.hit, r: z.r }, z.x, z.z, 0, z.m); z.tick?.(this, z); } if (z.t >= z.life) { this.zones.splice(i, 1); z.end?.(this, z); } }
    for (const h of this.holes) if (h.l > 0) { h.l -= dt; const t = 1 - h.l / h.M, k = Math.min(1, t * 5) * (h.l < 0.12 ? h.l / 0.12 : 1); h.m.position.set(h.x, 1.25, h.z); h.m.scale.setScalar(h.r * k * (1 + Math.sin(t * 50) * 0.05) + 0.001); if (h.l <= 0) h.m.visible = false; }
    f.handT = Math.max(0, (f.handT || 0) - dt); f.model.setFlask?.(f.load ? f.load.k : f.brewing || 'n', f.handT <= 0 && !f.hideFlask, f.load?.lv || 0, this.lm);
    this.puffs.update(dt); this.stains.update(dt); this.bolts.update(dt, g.camera);
  }
}
