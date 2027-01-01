// 骨架：以「腳的落點 + 握把位置 + 刀身方向」描述姿勢，四肢由 two-bone IK 自動求解。
// 角色面向 +Z、上方 +Y，因此左手邊是 +X、右手邊是 -X。角度一律用「度」。
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const D = Math.PI / 180;
// ── 骨架規格：每個角色可以覆寫任何一項（單位：公尺）
export const HUMAN = {
  hipY: 0.98, hipW: 0.1, hipDrop: -0.05, // 骨盆高度、髖關節左右距離與下移
  waist: 0.1, chest: 0.16, neck: 0.33, neckZ: 0.01, // 往上各節長度
  shoulder: [0.225, 0.2, 0], ua: 0.3, fa: 0.34, // 肩位置、上臂、前臂（含手掌中心）
  th: 0.45, sh: 0.45, ankle: 0.09, // 大腿、小腿、腳踝離地
  offhand: false, // true：左手另有一把武器（骨頭 weapon2，用 w2 控制方向）
  fingers: false, // true：左手五指可動，姿勢多一個 fg 欄位
  extra: [], // 附加骨：{ name, parent, at:[x,y,z], rot:[p,y,r], sway:{ amp:[p,y,r], speed, phase } }
};
// 姿勢欄位與長度
const FIELDS = [
  ['hip', 3], // 骨盆位移 x,y,z（相對站姿）
  ['hr', 3], // 骨盆旋轉 pitch,yaw,roll
  ['sp', 3], // 脊椎旋轉（腰＋胸）
  ['hd', 3], // 頭部旋轉
  ['fl', 5], // 左腳 x,y,z,yaw,pitch（pitch 正值＝踮腳）
  ['fr', 5], // 右腳
  ['g', 3], // 右手握把位置
  ['w', 2], // 刀身方向 yaw,pitch（可超過 360 做迴旋）
  ['lh', 1], // 左手握在柄上的距離；填 null 代表左手放開
  ['lw', 1], // （內部）左手貼柄權重
  ['lp', 3], // 左手放開時的位置
  ['ry', 1], // 整個身體額外旋轉
  ['up', 1], // 整個身體離地高度
  ['pl', 3], // 左手放開時掌心朝向（例：[0,-1,0] 掌心向下；[0,0,0] 跟著前臂）
  ['wb', 1], // 左手腕彎曲角度，正值往掌心方向垂
];
const BONES = ['pelvis', 'waist', 'chest', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 'weapon', 'spL', 'spR']; // spL/spR：肩甲專用，只跟隨手臂一半，抬手時不會翻掉

// 一個角色一套 Skeleton：骨長、附加骨、姿勢欄位、基準站姿全部獨立
export class Skeleton {
  constructor(spec = {}, base) {
    Object.assign(this, HUMAN, spec); this.CH = {}; let n = 0;
    const add = (k, l) => { if (this.CH[k]) throw new Error('骨頭名稱與姿勢欄位重複：' + k); this.CH[k] = [n, l]; n += l; };
    for (const [k, l] of FIELDS) add(k, l); if (this.offhand) add('w2', 2); if (this.fingers) add('fg', 5); // fg：拇、食、中、無名、小指的彎曲 0 伸直～1 握拳
    for (const e of this.extra) add(e.name, 3);
    this.PN = n; this.bones = [...BONES, ...(this.offhand ? ['weapon2'] : []), ...this.extra.map((e) => e.name)]; this.base = base;
  }
  basePose() { return this.write(new Float32Array(this.PN), this.base); }
  write(out, p) {
    for (const k in p) {
      if (k === 't' || k === 'base') continue; const c = this.CH[k]; if (!c) throw new Error('未知的姿勢欄位：' + k);
      if (k === 'lh') { if (p.lh === null) out[this.CH.lw[0]] = 0; else { out[this.CH.lw[0]] = 1; out[c[0]] = p.lh; } }
      else if (c[1] === 1) out[c[0]] = p[k]; else for (let i = 0; i < p[k].length; i++) out[c[0] + i] = p[k][i];
    }
    return out;
  }
  // 關鍵影格 → 單調三次曲線（PCHIP）：流暢、不會過衝，兩個相同的 key 就是定格。
  compile(keys) {
    const T = [], P = [], cur = this.basePose(), PN = this.PN;
    for (const k of keys) { if (k.base) { const prev = cur.slice(); this.write(cur, this.base); this.unwind(cur, prev); } this.write(cur, k); T.push(k.t); P.push(cur.slice()); }
    const n = T.length, M = P.map(() => new Float32Array(PN));
    for (let c = 0; c < PN; c++) for (let i = 1; i < n - 1; i++) {
      const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (P[i][c] - P[i - 1][c]) / h0, d1 = (P[i + 1][c] - P[i][c]) / h1;
      if (d0 * d1 > 0) { const a = 2 * h1 + h0, b = h1 + 2 * h0; M[i][c] = (a + b) / (a / d0 + b / d1); }
    }
    return { T, P, M, n };
  }
  // 混接前把角度繞到最近的等價表示，避免武器與身體亂轉
  unwind(a, b) {
    const near = (x, y) => x + 360 * Math.round((y - x) / 360), C = this.CH; a[C.ry[0]] = near(a[C.ry[0]], b[C.ry[0]]);
    for (const k of ['w', 'w2']) if (C[k]) {
      const i = C[k][0], j = i + 1, y1 = near(a[i], b[i]), p1 = near(a[j], b[j]), y2 = near(a[i] + 180, b[i]), p2 = near(180 - a[j], b[j]);
      if (Math.abs(y1 - b[i]) + Math.abs(p1 - b[j]) <= Math.abs(y2 - b[i]) + Math.abs(p2 - b[j])) { a[i] = y1; a[j] = p1; } else { a[i] = y2; a[j] = p2; }
    }
  }
}
export function sampleClip(clip, t, out) {
  const { T, P, M, n } = clip;
  if (n === 1 || t <= T[0]) { out.set(P[0]); return out; }
  if (t >= T[n - 1]) { out.set(P[n - 1]); return out; }
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], s = (t - T[i]) / h, s2 = s * s, s3 = s2 * s;
  const a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * h, c = 3 * s2 - 2 * s3, d = (s3 - s2) * h;
  const p0 = P[i], p1 = P[i + 1], m0 = M[i], m1 = M[i + 1];
  for (let k = 0; k < out.length; k++) out[k] = a * p0[k] + b * m0[k] + c * p1[k] + d * m1[k];
  return out;
}

const _e = new THREE.Euler(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const X = V(), Y = V(), Z = V(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V();

function eul(q, p, i, s = 1) { return q.setFromEuler(_e.set(p[i] * D * s, p[i + 1] * D * s, p[i + 2] * D * s, 'YXZ')); }
function orient(o, up, front) { // +Y=up, +Z≈front
  Y.copy(up).normalize(); X.crossVectors(Y, front);
  if (X.lengthSq() < 1e-6) X.set(1, 0, 0).cross(Y);
  X.normalize(); Z.crossVectors(X, Y);
  o.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
}
function ik(root, target, l1, l2, pole, joint, end) {
  const dir = t1.subVectors(target, root); let d = dir.length() || 1e-4; dir.divideScalar(d);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.08), (l1 + l2) * 0.998);
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const p = t2.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  joint.copy(root).addScaledVector(dir, ca * l1).addScaledVector(p, sa * l1);
  end.copy(root).addScaledVector(dir, d);
}

export class Rig {
  constructor(sk) {
    this.sk = sk; this.time = 0;
    this.root = new THREE.Group(); // 世界座標與面向
    this.body = new THREE.Group(); // ry / up
    this.root.add(this.body);
    this.b = {};
    for (const n of sk.bones) { const g = new THREE.Group(); g.name = n; this.b[n] = g; this.body.add(g); }
    const wpn = () => ({ edge: new THREE.Vector3(0, -1, 0.2).normalize(), prev: V(), tip: V(), dir: V(), speed: 0, first: true });
    if (sk.fingers) this._makeFingers();
    this.wp = wpn(); this.wp2 = sk.offhand ? wpn() : null; this.dir = this.wp.dir; this.restPose();
  }
  // 綁定姿勢（手腳自然下垂），給蒙皮網格計算 inverse bind 用
  restPose() {
    const k = this.sk, b = this.b, set = (n, x, y, z) => { b[n].position.set(x, y, z); b[n].quaternion.identity(); };
    const cy = k.hipY + k.waist + k.chest; set('pelvis', 0, k.hipY, 0); set('waist', 0, k.hipY + k.waist, 0); set('chest', 0, cy, 0); set('head', 0, cy + k.neck, k.neckZ);
    for (const [S, s] of [['L', 1], ['R', -1]]) {
      const x = s * k.shoulder[0], y = cy + k.shoulder[1], z = k.shoulder[2]; set('ua' + S, x, y, z); set('sp' + S, x, y, z); set('fa' + S, x, y - k.ua, z); set('ha' + S, x, y - k.ua - k.fa, z);
      const h = k.hipY + k.hipDrop; set('th' + S, s * k.hipW, h, 0); set('sh' + S, s * k.hipW, h - k.th, 0); set('ft' + S, s * k.hipW, h - k.th - k.sh, 0);
    }
    set('weapon', 0, 0, 0); if (b.weapon2) set('weapon2', 0, 0, 0); this._extra(null, 0); this.root.updateMatrixWorld(true);
  }
  // 左手五指：掛在 haL 底下的階層骨，rig.b 內名稱 f0a..f4c（0 拇指、4 小指；a 近節、c 末節）
  _makeFingers() {
    const F = [[0.022, 0.016, 0.034, 0.042, 0.033, 0.027], [0.02, -0.038, 0.031, 0.043, 0.028, 0.022], [0.021, -0.041, 0.0105, 0.047, 0.031, 0.023], [0.021, -0.039, -0.0105, 0.043, 0.029, 0.022], [0.02, -0.034, -0.03, 0.035, 0.022, 0.019]];
    this.fl = F.map((f, i) => { const o = ['a', 'b', 'c'].map((c, j) => { const g = new THREE.Group(); g.name = `f${i}${c}`; this.b[g.name] = g; return g; }); this.b.haL.add(o[0]); o[0].position.set(f[0], f[1], f[2]); o[0].add(o[1]); o[1].position.y = -f[3]; o[1].add(o[2]); o[2].position.y = -f[4]; return { o, z: f[2], len: f.slice(3) }; });
  }
  _fingers(p) {
    const o = this.sk.CH.fg[0], lw = p[this.sk.CH.lw[0]];
    this.fl.forEach((f, i) => {
      const c = p[o + i] + (1 - p[o + i]) * lw, [a, b, e] = f.o;
      if (!i) { t1.set(-0.3 - 0.5 * c, -0.66 + 0.1 * c, 0.72 - 0.66 * c).normalize(); a.quaternion.setFromUnitVectors(t2.set(0, -1, 0), t1); b.rotation.z = -(0.12 + c * 0.75); e.rotation.z = -(0.1 + c * 0.9); return; }
      a.rotation.set(-f.z * 7 * (1 - c), 0, -(0.02 + c * 1.25)); b.rotation.z = -(0.08 + c * 1.65); e.rotation.z = -(0.06 + c * 1.05);
    });
  }
  _extra(p, dt) {
    this.time += dt; for (const e of this.sk.extra) {
      const o = this.b[e.name], P = this.b[e.parent], r = e.rot || [0, 0, 0], i = this.sk.CH[e.name][0], w = e.sway, s = w && p ? Math.sin(this.time * (w.speed || 2) + (w.phase || 0)) : 0, A = w?.amp || [0, 0, 0];
      _q.setFromEuler(_e.set((r[0] + (p ? p[i] : 0) + A[0] * s) * D, (r[1] + (p ? p[i + 1] : 0) + A[1] * s) * D, (r[2] + (p ? p[i + 2] : 0) + A[2] * s) * D, 'YXZ'));
      o.quaternion.copy(P.quaternion).multiply(_q); o.position.set(...e.at).applyQuaternion(P.quaternion).add(P.position);
    }
  }
  _aim(o, W, dt) { // 刀刃自動對準揮動方向
    const dir = W.dir, e = W.edge; t1.copy(o.position).addScaledVector(dir, 1.5); this.body.localToWorld(W.tip.copy(t1)).sub(this.root.position); if (W.first) { W.prev.copy(W.tip); W.first = false; }
    if (dt > 0) {
      const v = t2.subVectors(W.tip, W.prev); W.speed = v.length() / dt; this.body.getWorldQuaternion(_q).invert(); v.applyQuaternion(_q); v.addScaledVector(dir, -v.dot(dir));
      e.addScaledVector(dir, -e.dot(dir)); if (e.lengthSq() < 1e-4) e.set(0, -1, 0).addScaledVector(dir, dir.y); e.normalize();
      let k = 0; if (W.speed > 5) { v.normalize(); k = 38; } else if (Math.abs(dir.y) < 0.9) { v.set(0, -1, 0).addScaledVector(dir, dir.y).normalize(); k = 5; }
      if (k) e.applyAxisAngle(dir, Math.atan2(t3.crossVectors(e, v).dot(dir), e.dot(v)) * (1 - Math.exp(-dt * k)));
      W.prev.copy(W.tip);
    }
    orient(o, dir, e);
  }
  apply(p, dt) {
    const b = this.b, L = this.sk, C = L.CH;
    this.body.rotation.y = p[C.ry[0]] * D; this.body.position.y = p[C.up[0]];
    const pel = b.pelvis, wa = b.waist, ch = b.chest, hd = b.head;
    eul(pel.quaternion, p, 3);
    const px = p[0], pz = p[2]; let py = L.hipY + p[1];
    // 腳搆不到地時自動壓低重心，避免浮空
    const LM = (L.th + L.sh) * 0.99;
    for (const s of [0, 1]) {
      const o = s ? 17 : 12, hx = px + (s ? -L.hipW : L.hipW), dx = p[o] - hx, dz = p[o + 2] - pz, h2 = dx * dx + dz * dz;
      const ay = p[o + 1] + L.ankle + Math.sin(Math.max(0, p[o + 4]) * D) * 0.15;
      py = Math.min(py, ay - L.hipDrop + Math.sqrt(Math.max(0.05, LM * LM - h2)));
    }
    pel.position.set(px, py, pz);
    wa.position.set(0, L.waist, 0).applyQuaternion(pel.quaternion).add(pel.position);
    wa.quaternion.copy(pel.quaternion).multiply(eul(_q, p, 6, 0.45));
    ch.position.set(0, L.chest, 0).applyQuaternion(wa.quaternion).add(wa.position);
    ch.quaternion.copy(wa.quaternion).multiply(eul(_q, p, 6, 0.55));
    hd.position.set(0, L.neck, L.neckZ).applyQuaternion(ch.quaternion).add(ch.position);
    hd.quaternion.copy(ch.quaternion).multiply(eul(_q, p, 9));

    // ── 武器與右手
    const yaw = p[25] * D, pit = p[26] * D;
    const dir = this.dir.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
    const shR = t3.set(-L.shoulder[0], L.shoulder[1], L.shoulder[2]).applyQuaternion(ch.quaternion).add(ch.position).clone();
    const shL = t3.set(L.shoulder[0], L.shoulder[1], L.shoulder[2]).applyQuaternion(ch.quaternion).add(ch.position).clone();
    const hand = V(), elbow = V(), pole = V();
    pole.set(-0.75, -0.8, -0.55).applyQuaternion(ch.quaternion);
    ik(shR, t4.set(p[22], p[23], p[24]), L.ua, L.fa, pole, elbow, hand);
    this._limb(b.uaR, b.faR, b.haR, shR, elbow, hand, pole);
    const wp = b.weapon; wp.position.copy(hand);
    // ── 左手：貼柄時自動滑到搆得著的位置
    const R = (L.ua + L.fa) * 0.985; let s = p[27];
    const proj = t4.subVectors(shL, hand).dot(dir), h2 = t4.lengthSq() - proj * proj;
    if (h2 < R * R) { const m = Math.sqrt(R * R - h2); s = Math.min(Math.max(s, proj - m), proj + m); } else s = proj;
    if (Math.abs(s) < 0.14) s = s < 0 ? -0.14 : 0.14;
    const lt = t5.copy(hand).addScaledVector(dir, s).lerp(t4.set(p[29], p[30], p[31]), 1 - p[28]);
    pole.set(0.75, -0.8, -0.55).applyQuaternion(ch.quaternion);
    const handL = V(), elbowL = V();
    ik(shL, lt, L.ua, L.fa, pole, elbowL, handL);
    this._limb(b.uaL, b.faL, b.haL, shL, elbowL, handL, pole);

    // ── 肩甲骨：在胸口座標系內，朝手臂方向擺動一部分
    for (const [n, sh, u] of [['spL', shL, b.uaL], ['spR', shR, b.uaR]]) { const o = b[n]; o.position.copy(sh); t1.set(0, -1, 0).applyQuaternion(u.quaternion); t1.applyQuaternion(_q.copy(ch.quaternion).invert()); t2.set(0, -1, 0); _q.setFromUnitVectors(t2, t1); o.quaternion.identity().slerp(_q, 0.42).premultiply(ch.quaternion); }
    // ── 腿
    this._leg(p, 12, L.hipW, b.thL, b.shL, b.ftL, pel);
    this._leg(p, 17, -L.hipW, b.thR, b.shR, b.ftR, pel);

    // ── 武器朝向
    this.root.updateMatrixWorld(); this._aim(wp, this.wp, dt);
    if (this.wp2) { const i = C.w2[0], y = p[i] * D, q = p[i + 1] * D; this.wp2.dir.set(Math.sin(y) * Math.cos(q), Math.sin(q), Math.cos(y) * Math.cos(q)); b.weapon2.position.copy(handL); this._aim(b.weapon2, this.wp2, dt); }
    // 拳頭握向刀柄
    const fist = (h, f, d) => { t1.set(0, 1, 0).applyQuaternion(f.quaternion); orient(h, t1.addScaledVector(d, -t1.dot(d)), d); };
    fist(b.haR, b.faR, dir);
    // 左手：放開時依掌心方向與手腕角度，貼柄時握拳對齊刀柄，中間平滑過渡
    const lw = p[28], o = C.pl[0]; t4.set(p[o], p[o + 1], p[o + 2]);
    if (this.wp2) fist(b.haL, b.faL, this.wp2.dir);
    else if (t4.lengthSq() > 0.01) { Y.set(0, 1, 0).applyQuaternion(b.faL.quaternion); X.copy(t4).addScaledVector(Y, -t4.dot(Y)).normalize().negate(); Z.crossVectors(X, Y); b.haL.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); }
    else b.haL.quaternion.copy(b.faL.quaternion);
    if (p[C.wb[0]]) b.haL.quaternion.multiply(_q.setFromAxisAngle(t1.set(0, 0, 1), -p[C.wb[0]] * D));
    if (lw > 0.001) { const free = b.haL.quaternion.clone(); fist(b.haL, b.faL, dir); if (lw < 0.999) b.haL.quaternion.copy(free.slerp(b.haL.quaternion, lw)); }
    if (this.fl) this._fingers(p);
    this._extra(p, dt);
    this.root.updateMatrixWorld(true);
  }
  _limb(u, f, h, a, j, e, pole) {
    const s = u === this.b.uaL ? 1 : -1; u.position.copy(a); this._out(u, t3.subVectors(a, j), pole, s);
    f.position.copy(j); this._out(f, t3.subVectors(j, e), pole, s); h.position.copy(e);
  }
  // 手臂慣例：局部 ±X 為手臂外側（左 +、右 -），+Z 為前側；肘尖在外側偏後 35 度
  _out(o, up, pole, s) {
    Y.copy(up).normalize(); X.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize().multiplyScalar(s); Z.crossVectors(X, Y); const c = Math.cos(0.61), n = Math.sin(0.61) * s;
    t1.copy(X).multiplyScalar(c).addScaledVector(Z, n); Z.crossVectors(t1, Y); o.quaternion.setFromRotationMatrix(_m.makeBasis(t1, Y, Z));
  }
  _leg(p, o, hx, th, sh, ft, pel) {
    const L = this.sk;
    const hip = V().set(hx, L.hipDrop, 0).applyQuaternion(pel.quaternion).add(pel.position);
    const yaw = p[o + 3] * D, pit = p[o + 4] * D, j = V(), e = V();
    const tgt = V().set(p[o], p[o + 1] + L.ankle + Math.sin(Math.max(0, pit)) * 0.15, p[o + 2]);
    const pole = V().set(Math.sin(yaw) + hx * 1.5, 0.15, Math.cos(yaw));
    ik(hip, tgt, L.th, L.sh, pole, j, e);
    th.position.copy(hip); orient(th, t3.subVectors(hip, j), pole);
    sh.position.copy(j); orient(sh, t3.subVectors(j, e), pole);
    ft.position.copy(e); ft.quaternion.setFromEuler(_e.set(pit, yaw, 0, 'YXZ'));
  }
}
