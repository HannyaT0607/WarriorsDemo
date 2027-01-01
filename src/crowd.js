// 雜兵大軍。不會攻擊，只會圍上來當沙包。InstancedMesh + 每單位獨立物理。
import * as THREE from 'three';
import { at, merge } from './modelkit.js';
import { bake } from './look.js';
import { soldier, officerKit, shadowProxy, atlas, ELBOW, KNEE } from './troops.js';
const G = 24, TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), rnd = (a, b) => a + Math.random() * (b - a);
export const ST = { WALK: 0, FLINCH: 1, AIR: 2, DOWN: 3, RISE: 4, STUN: 5, DEAD: 6, SPAWN: 7 };

// 巨俑沿用士兵造型；UV 改平面展開給石紋用
export const colossus = () => { const g = soldier(1), m = merge([g.torso, at(g.armL, 0.235, 0.5, 0, -30, 0, 6), at(g.armR, -0.235, 0.5, 0, -88, 0, -4), at(g.legL, 0.095, -0.08, 0), at(g.legR, -0.095, -0.08, 0)]), p = m.attributes.position, u = m.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.9 + p.getZ(i) * 0.6, p.getY(i) * 0.9); return m; };
function bakeSoldier(renderer, g) { // 擺成站姿後烘焙明暗
  const root = new THREE.Group(), add = (k, x, y, rx = 0) => { const m = new THREE.Mesh(g[k]); m.position.set(x, y, 0); m.rotation.x = rx; root.add(m); return m; }, o = { dirs: 30, size: 256, range: 0.14, bias: 0.008, gain: 1.25, edge: true };
  const t = add('torso', 0, 0), l = [add('legL', 0.095, -0.08, -0.2), add('legR', -0.095, -0.08, 0.2)], a = [add('armL', 0.235, 0.5, -0.2), add('armR', -0.235, 0.5, -0.2)], a2 = [add('armL2', 0.235, 0.5, -0.2), add('armR2', -0.235, 0.5, -0.2)];
  root.updateMatrixWorld(true); bake(renderer, [t, ...l, ...a], o); bake(renderer, a2, o);
}

const TINT = { no: [1, 1, 1], ice: [0.75, 1.35, 1.9], venom: [0.72, 1.3, 0.5], burn: [1.5, 0.85, 0.55] };
export class Crowd {
  constructor(game, max = 420) {
    this.game = game; this.max = max; this.count = 0; this.u = []; const gn = soldier(1), gf = soldier(0), kit = officerKit(); bakeSoldier(game.renderer, gn); bakeSoldier(game.renderer, gf); bake(game.renderer, [new THREE.Mesh(kit)], { dirs: 24, size: 256, range: 0.14, edge: true });
    const mat = new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.82, metalness: 0.08, side: 2, defines: { STANDARD: '', PAINTED: '0.2', EDGE: '0.9' } });
    this.cine = { value: 0 }; this.hero = { value: new THREE.Vector3(0, 0, -6) };
    // 擋在鏡頭與主角之間、或貼臉的雜兵以網點淡出，保持主角永遠看得見
    const FADE = 'float ht=vViewPosition.z/-heroV.z;float cor=1.-smoothstep(.55+cineV*1.1,1.15+cineV*1.3,length(-vViewPosition.xy-heroV.xy*ht));float fd=max(cor*smoothstep(.93,.8,ht),1.-smoothstep(1.4,2.8,vViewPosition.z));float dth=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));if(fd*mix(.9,1.02,cineV)>dth)discard;';
    mat.onBeforeCompile = (s) => { s.uniforms.heroV = this.hero; s.uniforms.cineV = this.cine;
      // bend：(彎曲角, 關節高度)，讓手肘與膝蓋真的會彎
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 bend;').replace('#include <uv_vertex>', '#include <uv_vertex>\nif(bend.y<-5.&&uv.x<.25&&uv.y>.75){vMapUv+=bend.x>1.5?vec2(.75,-.75):bend.x>.5?vec2(.5,-.75):vec2(0.);}').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat ba=bend.x*smoothstep(bend.y+.05,bend.y-.05,position.y),bc=cos(ba),bs=sin(ba);objectNormal.yz=vec2(objectNormal.y*bc-objectNormal.z*bs,objectNormal.y*bs+objectNormal.z*bc);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec2 o=transformed.yz-vec2(bend.y,0.);transformed.yz=vec2(o.x*bc-o.y*bs+bend.y,o.x*bs+o.y*bc);}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 heroV;uniform float cineV;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FADE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rf=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),3.);totalEmissiveRadiance+=vec3(.42,.38,.3)*rf*.22;\n#ifdef USE_INSTANCING_COLOR\ntotalEmissiveRadiance+=max(vColor.rgb-vec3(1.),0.)*.5;\n#endif'); };
    const mk = (geo, m = mat, n = max, col = true) => { const x = new THREE.InstancedMesh(geo, m, n); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; x.castShadow = false; x.receiveShadow = col; if (m === mat) geo.setAttribute('bend', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); if (col) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); game.scene.add(x); return x; };
    // 近景／遠景兩級；陰影用一個簡化替身投射，不畫進主畫面
    this.lod = [gn, gf].map((q) => Object.fromEntries(['torso', 'armL', 'armR', 'legL', 'legR', 'armL2', 'armR2'].map((k) => [k, mk(q[k])])));
    this.crest = mk(kit, mat, 8);
    this.shadow = mk(shadowProxy(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), max, false); this.shadow.castShadow = true;
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 1.5); this.far = 8.5;
    this.blob = mk(new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=position.xz/.42;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float d=1.-length(q);gl_FragColor=vec4(.09,.065,.035,smoothstep(0.,.75,d)*.55);}' }), max, false);
    this.blob.renderOrder = -1; this.meshes = [...this.lod.flatMap((l) => Object.values(l)), this.crest, this.shadow, this.blob];
    this.R = new Float32Array(9); this.grid = new Map(); this.shapeN = 0;
  }
  setCount(n) {
    n = Math.min(this.max, n);
    while (this.u.length < n) { const officer = this.u.length < 3; const e = { i: this.u.length, officer, s: officer ? 1.22 : rnd(0.94, 1.05), hue: rnd(0.86, 1.1), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, st: 0, t: 0, tilt: 0, spin: 0, ph: Math.random() * TAU, sp: 0, flash: 0, hp: 1, ang: 0, rad: 0, max: officer ? 1400 : 74, name: ['敵將 · 白起之影', '敵將 · 蒙恬之影', '敵將 · 王翦之影'][this.u.length] }; this.u.push(e); this.place(e, true); }
    this.u.length = n; this.count = n;
  }
  place(e, first) {
    const f = this.game.fighter, a = Math.random() * TAU, px = f?.pos.x || 0, pz = f?.pos.z || 0;
    const r = e.officer ? rnd(6, 9) : first ? 3.4 + Math.sqrt(Math.random()) * 22 : rnd(13, 27);
    let x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r; const l = Math.hypot(x, z); if (l > 56) { x *= 50 / l; z *= 50 / l; }
    Object.assign(e, { x, z, y: 0, vx: 0, vy: 0, vz: 0, hp: e.max, st: first ? ST.WALK : ST.SPAWN, t: 0, tilt: 0, spin: 0, sp: 0, flash: 0, yaw: Math.random() * TAU, ang: Math.random() * TAU, rad: e.officer ? rnd(3, 5) : 2.4 + Math.sqrt(Math.random()) * 13, dead: false, stun: 0, sta: null });
    if (!first && Math.random() < 0.3) this.game.particles.dust(e, 3, 1);
  }
  resetAll() { this.u.forEach((e) => this.place(e, true)); }

  // 判定：h=招式 hits 資料、u=即時調參、o=原點、ids=本段已命中名單。回傳命中數
  strike(h, u, o, oy, ids, fly) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), ox = o.x + s * ((h.z || 0) + fly), oz = o.z + c * ((h.z || 0) + fly), rg = u.range, hit = [], game = this.game;
    const r = (h.r || 0) * rg, len = (h.len || 0) * rg, wid = ((h.wid || 0) * rg) / 2, half = ((h.arc || 360) * Math.PI) / 360;
    for (const e of this.u) {
      if (e.st === ST.DEAD || e.st === ST.SPAWN || ids.has(e.i) || (e.st === ST.DOWN && h.react === 'flinch' && !e.officer)) continue;
      const dx = e.x - ox, dz = e.z - oz, lx = c * dx - s * dz, lz = s * dx + c * dz, pad = 0.3 * e.s;
      if (Math.abs(e.y - (h.world ? 0 : oy)) > 3.4) continue;
      let ok;
      if (h.shape === 'box') ok = lz > -0.4 && lz < len + pad && Math.abs(lx) < wid + pad;
      else { const d = Math.hypot(lx, lz); ok = d < r + pad && (h.shape === 'circle' || half >= Math.PI || d < 0.7 || Math.abs(Math.atan2(lx, lz)) < half); }
      if (!ok) continue; ids.add(e.i); hit.push(e);
    }
    for (const e of hit) {
      const dmg = h.dmg * u.dmg * rnd(0.9, 1.1); if (!(game.opt.immortal)) e.hp -= dmg; e.flash = h.quiet ? 0.35 : 1; if (h.status) this.afflict(e, h.status, h.dur);
      let dx, dz; if (h.shape === 'box' && h.kb > 0) { dx = s + (e.x - o.x) * 0.08; dz = c + (e.z - o.z) * 0.08; } else { dx = e.x - o.x; dz = e.z - o.z; }
      const l = Math.hypot(dx, dz) || 1, kb = h.kb * u.kb * rnd(0.8, 1.2) * (e.officer ? 0.75 : 1); dx /= l; dz /= l;
      const dead = e.hp <= 0, up = (h.up || 0) * u.up * rnd(0.88, 1.12) * (e.officer ? 0.92 : 1); let re = h.react;
      if (e.st === ST.AIR && re !== 'blow' && re !== 'launch') re = 'juggle';
      e.vx = dx * kb; e.vz = dz * kb; e.face = Math.atan2(-dx, -dz); e.t = 0;
      if (re === 'launch') { e.st = ST.AIR; e.vy = up; e.spin = rnd(-4, -1.5); }
      else if (re === 'blow') { e.st = ST.AIR; e.vy = up || 4; e.spin = -rnd(5, 11); }
      else if (re === 'juggle') { const air = e.st === ST.AIR; e.st = ST.AIR; e.vy = up || (air ? 4.4 : 5); e.spin = rnd(-5, -2); }
      else if (re === 'stun') { e.st = ST.STUN; e.stun = h.dur || 2.6; }
      else if (re === 'none') { if (e.st === ST.STUN || e.st === ST.WALK) e.vx = e.vz = 0; }
      else e.st = ST.FLINCH;
      if (dead && !e.dead) { e.dead = true; if (e.st !== ST.AIR) { e.st = ST.AIR; e.vy = rnd(3, 4.6); e.vx = dx * Math.max(kb, 4); e.vz = dz * Math.max(kb, 4); e.spin = -rnd(4, 8); } game.onKO(e); }
      if (e.y < 0.02 && e.st === ST.AIR) e.y = 0.03;
      game.particles.hit(e.x, e.y + 1.05 * e.s, e.z, dx, dz, e.officer ? 9 : 5);
    }
    this.lastHit = hit; return hit.length;
  }

  // 異常狀態：burn 燃燒、venom 中毒（持續傷害，倒下時傳染）、ice 冰封
  afflict(e, k, dur = 3) { if (k === 'ice' && e.officer) dur *= 0.4; e.sta = k; e.staT = dur; e.tick = 0.5; }
  ail(e, dt) {
    e.staT -= dt; if (e.staT <= 0) { e.sta = null; return; } if (e.sta === 'ice') return; if ((e.tick -= dt) > 0) return; e.tick = 0.5; const S = this.game.shots, v = e.sta === 'venom';
    if (S.on) S.puff({ x: e.x + rnd(-0.2, 0.2), y: e.y + rnd(0.7, 1.5) * e.s, z: e.z + rnd(-0.2, 0.2), vy: 0.9, s: 0.16, grow: 0.4, m: 0.6, c: v ? '#7fbf3a' : '#ff7a2a', al: 0.55, add: v ? 0 : 0.8 });
    if (!this.game.opt.immortal) e.hp -= v ? 9 : 7; if (e.hp <= 0 && !e.dead) { e.dead = true; e.st = ST.AIR; e.vy = 2.6; e.vx = e.vz = 0; e.spin = -3; e.y = Math.max(e.y, 0.03); e.face = e.yaw; e.sta = null; this.game.onKO(e); if (v && S.on) S.plague(e.x, e.z); }
  }
  update(dt) {
    const f = this.game.fighter, px = f.pos.x, pz = f.pos.z, U = this.u, grid = this.grid; grid.clear();
    for (const e of U) { const k = ((e.x + 80) | 0) * 1000 + ((e.z + 80) | 0); const b = grid.get(k); b ? b.push(e) : grid.set(k, [e]); }
    for (const e of U) {
      e.t += dt; e.flash = Math.max(0, e.flash - dt * 7); if (e.sta) this.ail(e, dt); const drag = Math.exp(-dt * (e.st === ST.AIR ? 0.5 : 6));
      switch (e.st) {
        case ST.WALK: {
          const tx = px + Math.sin(e.ang) * e.rad, tz = pz + Math.cos(e.ang) * e.rad, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz), want = d > (e.sp > 0.2 ? 0.5 : 2.2) ? (d > 9 ? 4.2 : 1.9) : 0;
          e.sp += (want - e.sp) * Math.min(1, dt * 5); const face = want ? Math.atan2(dx, dz) : Math.atan2(px - e.x, pz - e.z); e.yaw += wrap(face - e.yaw) * Math.min(1, dt * 6);
          e.x += Math.sin(e.yaw) * e.sp * dt; e.z += Math.cos(e.yaw) * e.sp * dt; e.ph += dt * (e.sp * 2.6 + 0.6); e.tilt *= Math.exp(-dt * 10);
          if (Math.random() < dt * 0.12) e.ang += rnd(-0.7, 0.7); break;
        }
        case ST.FLINCH: e.x += e.vx * dt * 2; e.z += e.vz * dt * 2; e.vx *= drag; e.vz *= drag; e.yaw += wrap(e.face - e.yaw) * Math.min(1, dt * 14); e.tilt = -0.42 * Math.sin(Math.min(1, e.t / 0.42) * Math.PI); if (e.t > 0.5) { e.st = ST.WALK; e.sp = 0; } break;
        case ST.STUN: e.x += e.vx * dt * 2; e.z += e.vz * dt * 2; e.vx *= drag; e.vz *= drag; if (e.sta === 'ice') e.tilt *= Math.exp(-dt * 9); else { e.tilt = 0.18 + Math.sin(e.t * 6) * 0.08; e.yaw += Math.sin(e.t * 3) * dt * 0.7; } if (e.t > e.stun) e.st = ST.WALK; break;
        case ST.AIR:
          e.vy -= 21 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vx *= drag; e.vz *= drag; e.yaw += wrap(e.face - e.yaw) * Math.min(1, dt * 14); e.tilt += e.spin * dt;
          if (e.y <= 0 && e.vy < 0) { e.y = 0; if (e.vy < -7 && !e.bounced) { e.vy *= -0.32; e.bounced = true; e.spin *= 0.3; this.game.particles.dust(e, 2, 0.9); } else { e.st = ST.DOWN; e.t = 0; e.bounced = false; e.tilt = wrap(e.tilt); e.end = e.tilt > 0.4 ? Math.PI / 2 : -Math.PI / 2; if (Math.random() < 0.4) this.game.particles.dust(e, 1, 0.8); } }
          break;
        case ST.DOWN: e.x += e.vx * dt; e.z += e.vz * dt; e.vx *= drag; e.vz *= drag; e.tilt += (e.end - e.tilt) * Math.min(1, dt * 14);
          if (e.dead) { if (e.t > (e.officer ? 1.3 : 0.7)) { this.game.particles.dust(e, e.officer ? 8 : 3, 1.1); if (e.officer) this.game.audio.play('boom'); e.st = ST.DEAD; e.t = -rnd(0.6, 2.4) - (e.officer ? 3 : 0); } } else if (e.t > 0.9) { e.st = ST.RISE; e.t = 0; } break;
        case ST.RISE: e.tilt = e.end * (1 - Math.min(1, e.t / 0.6)) ** 2; if (e.t > 0.6) { e.st = ST.WALK; e.sp = 0; } break;
        case ST.DEAD: if (e.t > 0) this.place(e); break;
        case ST.SPAWN: e.y = -1.9 * (1 - Math.min(1, e.t / 1.1)); if (e.t > 1.1) { e.y = 0; e.st = ST.WALK; } break;
      }
      // 彼此推擠＋被玩家擠開
      if (e.st !== ST.AIR && e.st !== ST.DEAD && e.st !== ST.DOWN) {
        const gx = (e.x + 80) | 0, gz = (e.z + 80) | 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const b = grid.get((gx + i) * 1000 + gz + j); if (b) for (const o of b) if (o.i > e.i && o.st !== ST.AIR && o.st !== ST.DEAD) { const dx = o.x - e.x, dz = o.z - e.z, d2 = dx * dx + dz * dz; if (d2 < 0.62 && d2 > 1e-5) { const d = Math.sqrt(d2), p = ((0.787 - d) / d) * 0.22; e.x -= dx * p; e.z -= dz * p; o.x += dx * p; o.z += dz * p; } } }
        const dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz) || 1e-3; if (d < 0.8 && f.y < 1.2) { const p = (0.8 - d) / d; e.x += dx * p; e.z += dz * p; }
      }
      const r = Math.hypot(e.x, e.z); if (r > 60) { e.x *= 60 / r; e.z *= 60 / r; }
    }
    this.write();
  }

  setVisible(v) { for (const m of this.meshes) m.visible = v; }
  write() {
    const R = this.R, n = this.u.length, S = Math.sin, C = Math.cos, bl = this.blob.instanceMatrix.array, cam = this.game.camera, f = this.game.fighter, cp = cam.position;
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const cnt = [0, 0]; let nc = 0, ns = 0, nb = 0; const c2 = [0, 0];
    for (let i = 0; i < n; i++) {
      const e = this.u[i]; if (e.st === ST.DEAD) continue; const s = e.s, dx = e.x - f.pos.x, dz = e.z - f.pos.z, sh = dx * dx + dz * dz < 380;
      this.sph.center.set(e.x, e.y + 1, e.z); const vis = this.fr.intersectsSphere(this.sph); if (!vis && !sh) continue;
      const cy = C(e.yaw), sy = S(e.yaw), ct = C(e.tilt), st = S(e.tilt); // R = Ry(yaw)*Rx(tilt)
      R[0] = cy; R[1] = 0; R[2] = -sy; R[3] = sy * st; R[4] = ct; R[5] = cy * st; R[6] = sy * ct; R[7] = -st; R[8] = cy * ct;
      const lie = Math.min(1, Math.abs(st)), wx = e.x, wy = e.y + (0.86 + (0.2 - 0.86) * lie * (ct > 0 ? 1 : 0.4)) * e.s, wz = e.z;
      if (sh && e.st !== ST.SPAWN) put(this.shadow, ns++, R, s, wx, wy, wz, 0, 0.06, 0, 0);
      if (!vis) continue;
      const o = nb++ * 16, bs = s * Math.max(0.3, 1 - e.y * 0.16) * (e.st === ST.SPAWN ? 0.6 : 1); bl[o] = bs; bl[o + 5] = 1; bl[o + 10] = bs; bl[o + 12] = e.x; bl[o + 13] = 0.025; bl[o + 14] = e.z; bl[o + 15] = 1;
      const w = Math.min(1, e.sp / 2), sw = S(e.ph), bob = e.st === ST.WALK ? Math.abs(sw) * 0.03 * Math.min(1, e.sp) : 0; const sh2 = e.i % 3 === 2 && !e.officer; let la, ra, ll, lr, al = 0.1, le = -0.3, re = -0.7, lk, rk; // le/re 手肘、lk/rk 膝蓋
      if (e.st === ST.AIR) { const k = e.t * 9; la = -1.7 + S(k) * 0.5; ra = -1.2 + C(k) * 0.4; ll = -0.5 + S(k * 0.8) * 0.4; lr = -0.1 + C(k * 0.9) * 0.4; al = 0.7; le = -0.7; re = -0.5; lk = 0.9; rk = 0.5; }
      else if (e.st === ST.DOWN) { la = -0.4; ra = -0.1; ll = -0.25; lr = 0.05; al = 0.7; le = re = -0.4; lk = 0.5; rk = 0.1; }
      else if (e.st === ST.FLINCH) { la = -0.7; ra = -0.3; ll = -0.45; lr = 0.1; al = 0.5; le = -0.9; lk = 0.5; rk = 0.35; }
      else if (e.st === ST.STUN) { la = 0.25; ra = 0.1; ll = -0.2; lr = 0.1; le = -0.2; re = -0.3; lk = 0.35; rk = 0.3; }
      else { const br = S(e.ph * 0.5 + e.i) * 0.03, i0 = 1 - w; la = (sh2 ? -0.35 : -0.5) * i0 - 0.12 * w + sw * 0.42 * w + br; ra = -0.16 + br - sw * 0.2 * w; le = (sh2 ? -1.05 : -0.95) * i0 - 0.75 * w; re = sh2 ? -0.95 : -0.62 - 0.1 * w; ll = -sw * 0.62 * w - 0.34 * i0 - 0.1 * w; lr = sw * 0.62 * w + 0.16 * i0 - 0.1 * w; lk = 0.42 * i0 + Math.max(0.08, C(e.ph) * -0.95) * w; rk = 0.26 * i0 + Math.max(0.08, C(e.ph) * 0.95) * w; }
      const D = Math.hypot(e.x - cp.x, e.z - cp.z), L = D < this.far || e.officer ? 0 : 1, M = this.lod[L], j = cnt[L]++;
      put(M.torso, j, R, s, wx, wy, wz, 0, 0.06 + bob, 0, 0); bend(M.torso, j, (e.i * 5 + (e.i >> 2)) % 3, -9);
      const ja = sh2 ? c2[L]++ : j - c2[L], AL = sh2 ? M.armL2 : M.armL, AR = sh2 ? M.armR2 : M.armR; put(AL, ja, R, s, wx, wy, wz, 0.235, 0.56 + bob, 0, la, al); put(AR, ja, R, s, wx, wy, wz, -0.235, 0.56 + bob, 0, ra, -al * 0.6);
      bend(AL, ja, le, ELBOW); bend(AR, ja, re, ELBOW); bend(M.legL, j, lk, KNEE); bend(M.legR, j, rk, KNEE);
      put(M.legL, j, R, s, wx, wy, wz, 0.095, -0.02, 0, ll); put(M.legR, j, R, s, wx, wy, wz, -0.095, -0.02, 0, lr);
      const fl = e.flash * 2.2, h = e.hue, Q = TINT[e.sta] || TINT.no, tn = ((e.i * 7) % 5) * 0.03 - 0.06, r = h * (e.officer ? 1.12 : 1 + tn) * Q[0] + fl, gg = h * (e.officer ? 0.92 : 1) * Q[1] + fl * 0.85, bb = h * (e.officer ? 0.82 : 1 - tn) * Q[2] + fl * 0.6;
      if (e.officer && nc < 8) { put(this.crest, nc, R, s, wx, wy, wz, 0, 0.06 + bob, 0, 0); col(this.crest, nc++, 1 + fl, 1 + fl, 1 + fl); }
      col(M.torso, j, r, gg, bb); col(AL, ja, r, gg, bb); col(AR, ja, r, gg, bb); col(M.legL, j, r, gg, bb); col(M.legR, j, r, gg, bb);
    }
    const done = (m, c) => { m.count = c; for (const a of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.bend]) if (a) { a.clearUpdateRanges(); if (c) { a.addUpdateRange(0, c * a.itemSize); a.needsUpdate = true; } } };
    for (let l = 0; l < 2; l++) for (const k in this.lod[l]) done(this.lod[l][k], k.endsWith('2') ? c2[l] : k.startsWith('arm') ? cnt[l] - c2[l] : cnt[l]);
    done(this.crest, nc); done(this.shadow, ns); done(this.blob, nb);
    this.cine.value = this.game.cam?.cine || 0; this.hero.value.set(f.pos.x, f.y + 1.1, f.pos.z).applyMatrix4(cam.matrixWorldInverse);
  }
}
function bend(m, i, a, y) { const b = m.geometry.attributes.bend.array; b[i * 2] = a; b[i * 2 + 1] = y; }
function col(m, i, r, g, b) { const a = m.instanceColor.array; i *= 3; a[i] = r; a[i + 1] = g; a[i + 2] = b; }
// 直接寫入矩陣：root * T(j) * Rz(b) * Rx(a)
function put(m, i, R, s, x, y, z, jx, jy, jz, a, b = 0) {
  const o = m.instanceMatrix.array, k = i * 16, c = Math.cos(a), n = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const m00 = cb, m10 = sb, m01 = -sb * c, m11 = cb * c, m21 = n, m02 = sb * n, m12 = -cb * n, m22 = c;
  o[k] = (R[0] * m00 + R[3] * m10) * s; o[k + 1] = (R[1] * m00 + R[4] * m10) * s; o[k + 2] = (R[2] * m00 + R[5] * m10) * s; o[k + 3] = 0;
  o[k + 4] = (R[0] * m01 + R[3] * m11 + R[6] * m21) * s; o[k + 5] = (R[1] * m01 + R[4] * m11 + R[7] * m21) * s; o[k + 6] = (R[2] * m01 + R[5] * m11 + R[8] * m21) * s; o[k + 7] = 0;
  o[k + 8] = (R[0] * m02 + R[3] * m12 + R[6] * m22) * s; o[k + 9] = (R[1] * m02 + R[4] * m12 + R[7] * m22) * s; o[k + 10] = (R[2] * m02 + R[5] * m12 + R[8] * m22) * s; o[k + 11] = 0;
  o[k + 12] = x + (R[0] * jx + R[3] * jy + R[6] * jz) * s; o[k + 13] = y + (R[1] * jx + R[4] * jy + R[7] * jz) * s; o[k + 14] = z + (R[2] * jx + R[5] * jy + R[8] * jz) * s; o[k + 15] = 1;
}
