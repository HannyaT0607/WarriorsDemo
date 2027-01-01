// 玄戈的外觀（畫風基準）。骨頭局部座標：四肢沿 -Y 延伸、軀幹 +Z 為正面、+X 為角色左手邊。
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, ring, at, merge, Parts, Skin, canvasTex, setDetail, rim, deform, weldNormals, surf, wire, scroll, edge, shell, lames, beast, beastEyes, blade, smoothstep } from '../../src/modelkit.js';
import { paintMaterials, hairTex, weaveOver } from '../../src/look.js';
import { Cloth } from '../../src/cloth.js';
import { buildHead, fitY, setHeadDetail } from './head.js';

const N = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function materials() {
  const grey = (w, h, d, rep) => { const t = canvasTex(w, h, d, rep); t.colorSpace = THREE.NoColorSpace; return t; };
  const worn = grey(512, 512, (g, w, h) => { g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = N(i) * 90 + 90; g.strokeStyle = `rgba(${v},${v},${v},.35)`; g.lineWidth = N(i + 9) * 1.6; const x = N(i * 3) * w, y = N(i * 7) * h, a = N(i * 11) * 6.3, l = N(i * 13) * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40,40,40,${N(i) * 0.3})`; g.beginPath(); g.arc(N(i * 5) * w, N(i * 17) * h, N(i * 19) * 5, 0, 7); g.fill(); } }, [2, 2]);
  const weave = grey(128, 128, (g, w, h) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = (x + y) % 2 ? 150 + (x % 2) * 30 : 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 4, y * 4, 4, 4); } }, [9, 9]);
  const grain = grey(256, 256, (g, w, h) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = N(i) * 120 + 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.ellipse(N(i * 3) * w, N(i * 7) * h, 1 + N(i) * 4, 1 + N(i + 1) * 3, N(i) * 3, 0, 7); g.fill(); } }, [3, 3]);
  const strand = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#15131f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const v = N(i), x = N(i * 3) * w; g.strokeStyle = v > 0.72 ? 'rgba(96,98,140,.4)' : v > 0.4 ? 'rgba(44,42,66,.55)' : 'rgba(4,3,10,.7)'; g.lineWidth = 0.6 + N(i + 5) * 1.8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.6, x + 2, h); g.stroke(); } }, [1, 1]);
  const strandB = strand.clone(); strandB.colorSpace = THREE.NoColorSpace; strandB.needsUpdate = true;
  const P = (o, r) => rim(new THREE.MeshPhysicalMaterial(o), ...(r || [])), S = (o, r) => rim(new THREE.MeshStandardMaterial(o), ...(r || []));
  return {
    lacquer: P({ color: '#141b36', metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.22, bumpMap: worn, bumpScale: 0.35, side: 2 }, ['#8ea8ff', 3, 0.5]),
    plate: P({ color: '#22305c', metalness: 0.55, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.28, side: 2 }, ['#9db4ff', 3, 0.4]),
    gold: S({ color: '#dca144', metalness: 1, roughness: 0.27, roughnessMap: worn, bumpMap: worn, bumpScale: 0.25, side: 2 }, ['#ffd9a0', 2.5, 0.5]),
    steel: S({ color: '#d5deee', metalness: 1, roughness: 0.2, bumpMap: worn, bumpScale: 0.15, side: 2 }, ['#bfe6ff', 3, 0.25]),
    red: S({ color: '#a3161f', roughness: 0.72, bumpMap: weave, bumpScale: 0.5, side: 2 }, ['#ff7a5a', 3, 0.45]),
    cloth: S({ color: '#1b1c33', roughness: 0.85, bumpMap: weave, bumpScale: 0.6, side: 2 }, ['#8a90d8', 3, 0.35]),
    leather: S({ color: '#3d231c', roughness: 0.55, bumpMap: grain, bumpScale: 0.9, side: 2 }),
    skin: S({ color: '#ecb994', roughness: 0.52, side: 2 }, ['#ff9d70', 3, 0.42]), face: S({ roughness: 0.5 }, ['#ff9d70', 3, 0.42]),
    lash: new THREE.MeshStandardMaterial({ color: '#0d0a12', roughness: 0.6, side: 2 }),
    hair: S({ map: hairTex('#0e101c', '#333c5e', '#8ba0c8'), roughness: 0.55, side: 2 }, ['#8fa2ff', 4, 0.3]),
    glow: new THREE.MeshBasicMaterial({ color: '#8ff0ff' }), weave,
  };
}

// 握持中的手：手掌＋四指＋拇指包住沿 Z 軸通過原點的柄
function hand(s) {
  const g = [], R = 0.024; g.push(at(deform(ball(0.04, 14, 12), (v) => { v.x = v.x * 0.52; }), s * 0.034, 0.012, 0, 0, 0, s * 10, 1, 1.15, 1.02), at(ball(0.026, 10, 8), s * 0.018, 0.04, 0, 0, 0, 0, 1, 1.2, 1.05));
  for (let i = 0; i < 4; i++) { const z = -0.031 + i * 0.0205, l = [0.82, 0.96, 1, 0.92][i], pts = []; for (let k = 0; k <= 6; k++) { const a = 0.35 - (k / 6) * 3.9 * l, r = R + 0.0105 + (k === 2 || k === 4 ? 0.0022 : 0); pts.push([s * Math.cos(a) * r, Math.sin(a) * r - 0.002, z + (k / 6) * 0.002]); } g.push(wire(pts, 0.0112, 0.0085, { sides: 8, seg: 16, out: (p) => V(p.x, p.y, 0) })); }
  g.push(wire([[s * 0.03, 0.03, 0.03], [s * 0.02, 0.034, 0.045], [s * -0.006, 0.031, 0.043], [s * -0.027, 0.014, 0.034]], 0.0135, 0.0095, { sides: 8, out: (p) => V(p.x, p.y, 0) })); return merge(g);
}

export function buildModel(rig, scene, detail = 1) {
  setDetail(detail); setHeadDetail(detail * 1.25);
  const M = paintMaterials(materials()); for (const n of ['gold', 'glow', 'lash', 'leather']) M[n].userData.fine = true; // 細小金飾不投影，省一半三角形
  const parts = new Parts(), b = rig.b, k = rig.sk;
  // ── 體型校正：各部位的粗細倍率 [左右, 前後]，要壯要瘦只改這張表
  const BUILD = { chest: [0.87, 0.87], waist: [0.84, 0.86], pelvis: [0.86, 0.87], ua: [0.8, 0.82], fa: [0.86, 0.86], th: [0.83, 0.84], sh: [0.87, 0.88], ft: [0.92, 0.95] }, HEAD = 1.06;
  const fat = (n) => BUILD[n] || BUILD[n.slice(0, 2)] || [1, 1], slim = (n, g, ox = 0) => { const [x, z] = fat(n); if (x === 1 && z === 1) return g; g.translate(-ox, 0, 0); g.scale(x, 1, z); return g.translate(ox, 0, 0); };
  const P = { add: (n, m, ...g) => parts.add(n, m, ...g.map((q) => slim(n, q))) }, K = new Skin(rig), limb = K.limb.bind(K); K.limb = (m, g, A, ...o) => limb(m, slim(A, g), A, ...o);

  // ═════════ 蒙皮：衣袖、褲、內襯（關節平滑變形）
  const fold = (amp, f1, f2) => (v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), d = 1 + (Math.sin(v.y * f1 + a * 2) * 0.5 + Math.sin(v.y * f2 - a * 3 + 1.7) * 0.5) * amp / Math.max(r, 0.03); v.x *= d; v.z *= d; };
  const dense = (rings, n) => { n = Math.max(8, Math.round(n * detail)); const o = []; for (let i = 0; i <= n; i++) { const y = rings[0][0] + (rings.at(-1)[0] - rings[0][0]) * (i / n), a = surf(rings, 90, y), c = surf(rings, 0, y); let j = 0; while (j < rings.length - 2 && y < rings[j + 1][0]) j++; const t = (y - rings[j][0]) / (rings[j + 1][0] - rings[j][0]), dx = (rings[j][3] || 0) * (1 - t) + (rings[j + 1][3] || 0) * t, dz = (rings[j][4] || 0) * (1 - t) + (rings[j + 1][4] || 0) * t; o.push([y, a.x - dx, c.z - dz, dx, dz]); } return o; };
  const ARM = [[0.055, 0.04, 0.045], [0.02, 0.062, 0.062], [-0.08, 0.062, 0.064], [-0.2, 0.054, 0.056], [-0.29, 0.052, 0.054], [-0.35, 0.053, 0.055], [-0.42, 0.05, 0.05], [-0.56, 0.038, 0.04], [-0.605, 0.031, 0.034]];
  const LEG = [[0.07, 0.085, 0.095], [-0.03, 0.105, 0.11], [-0.18, 0.103, 0.107], [-0.33, 0.098, 0.102], [-0.42, 0.098, 0.098, 0, 0.004], [-0.5, 0.082, 0.08, 0, 0.002], [-0.58, 0.064, 0.07, 0, -0.01], [-0.72, 0.05, 0.056, 0, -0.012], [-0.9, 0.042, 0.047]];
  for (const S of ['L', 'R']) {
    K.limb(M.red, deform(loft(dense(ARM, 44), Math.round(28 * Math.max(0.5, detail))), fold(0.0026, 38, 71)), 'ua' + S, 'fa' + S, k.ua);
    K.limb(M.cloth, deform(loft(dense(LEG, 54), Math.round(30 * Math.max(0.5, detail))), fold(0.0036, 34, 58)), 'th' + S, 'sh' + S, k.th, 0.07);
  }
  const cy = k.hipY + k.waist + k.chest, TOR = [[cy + 0.3, 0.068, 0.066, 0, -0.004], [cy + 0.28, 0.095, 0.08, 0, -0.004], [cy + 0.25, 0.15, 0.1], [cy + 0.18, 0.195, 0.125, 0, 0.004], [cy + 0.08, 0.185, 0.135, 0, 0.008], [cy - 0.04, 0.158, 0.118], [cy - 0.13, 0.15, 0.112], [cy - 0.25, 0.165, 0.122], [cy - 0.36, 0.16, 0.125], [cy - 0.42, 0.08, 0.09]];
  K.add(M.cloth, slim('chest', loft(dense(TOR, 40), Math.round(30 * Math.max(0.5, detail)))), (v) => (v.y > cy - 0.05 ? ['waist', 'chest', smoothstep(cy - 0.05, cy + 0.06, v.y)] : ['pelvis', 'waist', smoothstep(cy - 0.3, cy - 0.12, v.y)]));
  const ny = cy + k.neck; K.add(M.skin, loft([[ny + 0.06, 0.04, 0.046, 0, -0.014], [ny + 0.02, 0.041, 0.047, 0, -0.014], [ny - 0.03, 0.049, 0.053, 0, -0.01], [ny - 0.09, 0.062, 0.062, 0, -0.006]], 22, 0, 360, false), (v) => ['chest', 'head', smoothstep(ny - 0.06, ny + 0.03, v.y)]);

  // ═════════ 胸甲
  const CH = [[0.292, 0.1, 0.088], [0.262, 0.158, 0.113], [0.22, 0.196, 0.132, 0, 0.004], [0.15, 0.206, 0.15, 0, 0.01], [0.07, 0.196, 0.152, 0, 0.012], [0, 0.176, 0.138, 0, 0.006], [-0.055, 0.166, 0.128]];
  const pec = (g) => deform(g, (v) => { if (v.z > 0) { const a = Math.abs(v.x); v.z += 0.026 * Math.exp(-((a - 0.082) ** 2) / 0.0038 - ((v.y - 0.135) ** 2) / 0.0052) - 0.012 * Math.exp(-(a ** 2) / 0.0005 - ((v.y - 0.12) ** 2) / 0.008) + 0.008 * Math.exp(-(a ** 2) / 0.0002 - ((v.y - 0.02) ** 2) / 0.004); } else v.z -= 0.014 * Math.exp(-((Math.abs(v.x) - 0.09) ** 2) / 0.004 - ((v.y - 0.17) ** 2) / 0.006); });
  P.add('chest', M.lacquer, pec(shell(CH, 0.262, -0.035, 0.004, 0.012, 0, 360, 72)));
  P.add('chest', M.gold, edge(CH, -0.036, 0.0075, 0, 360, 0.013), edge(CH, -0.05, 0.004, 0, 360, 0.012));
  const Cf = CH.map(([y, x, z, , d]) => [y, x + 0.018, z + 0.018 + 0.024 * Math.exp(-((y - 0.135) ** 2) / 0.006), 0, d || 0]);
  for (const s of [-1, 1]) {
    // 護心鏡
    const C = V(s * 0.086, 0.142, 0.196), q = [0, s * 22, 0]; const disc = [[0, 0.056, 0.056], [0, 0.05, 0.05]];
    P.add('chest', M.steel, at(deform(ball(0.05, 26, 16), (v) => { v.z *= 0.36; }), C.x, C.y, C.z - 0.006, -6, q[1])); P.add('chest', M.gold, at(ring(0.052, 0.0062, 40), C.x, C.y, C.z - 0.006, -6, q[1]), at(ring(0.063, 0.0032, 40), C.x, C.y, C.z - 0.009, -6, q[1]));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, o = V(Math.cos(a) * 0.0575, Math.sin(a) * 0.0575, 0).applyEuler(new THREE.Euler(-0.1, (q[1] * Math.PI) / 180, 0)); P.add('chest', M.gold, at(ball(0.0035, 6, 5), C.x + o.x, C.y + o.y, C.z - 0.006 + o.z)); }
    // 捲雲金飾
    P.add('chest', M.gold, scroll(Cf, s * 9, 0.222, 0.02, { dir: s, tail: 0.05, phi: s > 0 ? 0 : Math.PI, r: 0.0034 }), scroll(Cf, s * 30, 0.055, 0.021, { dir: -s, tail: 0.05, phi: s > 0 ? Math.PI : 0, r: 0.0034 }), scroll(Cf, s * 12, 0.032, 0.016, { dir: s, tail: 0.035, phi: s > 0 ? 0 : Math.PI, r: 0.003 }), scroll(Cf, s * 66, 0.12, 0.022, { dir: s, tail: 0.05, phi: 1.6, r: 0.0034 }));
    // 肩帶
    P.add('chest', M.leather, wire([[s * 0.12, 0.19, 0.142], [s * 0.128, 0.255, 0.108], [s * 0.128, 0.288, 0.02], [s * 0.128, 0.258, -0.09], [s * 0.12, 0.18, -0.142]], 0.019, 0.019, { flat: 0.24, seg: 30 })); P.add('chest', M.gold, at(box(0.046, 0.032, 0.01), s * 0.121, 0.205, 0.143, -28), at(ball(0.0055, 8, 6), s * 0.121, 0.205, 0.151));
    P.add('chest', M.gold, scroll(CH.map((r) => [r[0], r[1] + 0.02, r[2] + 0.03, 0, r[4] || 0]), 180 - s * 32, 0.17, 0.034, { dir: -s, tail: 0.06, phi: 0, r: 0.0042 }));
    // 披風扣
    P.add('chest', M.gold, at(cyl(0.03, 0.034, 0.014, 20), s * 0.158, 0.268, 0.066, 62, 0, s * -28), at(ring(0.022, 0.0035, 20), s * 0.161, 0.274, 0.074, -28, s * 28)); P.add('chest', M.glow, at(ball(0.009, 10, 8), s * 0.161, 0.275, 0.075));
  }
  P.add('chest', M.gold, wire([[0.158, 0.262, 0.076], [0.09, 0.222, 0.152], [0, 0.206, 0.172], [-0.09, 0.222, 0.152], [-0.158, 0.262, 0.076]], 0.0042, 0.0042, { seg: 60, sides: 6 }));
  for (let i = 1; i < 12; i++) { const t = i / 12, x = 0.158 - 0.316 * t, d = 1 - (x / 0.158) ** 2; P.add('chest', M.gold, at(ring(0.0082, 0.0022, 10), x, 0.262 - d * 0.058, 0.076 + d * 0.1, 0, i % 2 ? 80 : 10)); }
  P.add('chest', M.gold, at(deform(ball(0.026, 18, 14), (v) => { v.z *= 0.5; }), 0, 0.2, 0.178, 0, 0, 0, 1, 1.2, 1)); P.add('chest', M.glow, at(ball(0.012, 12, 9), 0, 0.2, 0.186, 0, 0, 0, 1, 1.3, 0.7));
  // 護項與領巾
  const GO = [[0.345, 0.112, 0.108, 0, -0.016], [0.315, 0.1, 0.095, 0, -0.01], [0.285, 0.115, 0.1, 0, -0.002], [0.26, 0.15, 0.115]]; P.add('chest', M.lacquer, shell(GO, 0.342, 0.265, 0, 0.007, 58, 302, 44)); P.add('chest', M.gold, edge(GO, 0.343, 0.0052, 58, 302, 0.004), edge(GO, 0.268, 0.004, 58, 302, 0.008), ...[58, 302].map((q) => wire([0.343, 0.32, 0.295, 0.268].map((y) => surf(GO, q, y, 0.004)), 0.005, 0.005)));
  for (const s of [-1, 1]) P.add('chest', M.gold, scroll(GO, s * 86, 0.308, 0.016, { dir: s, tail: 0.03, off: 0.009, r: 0.003 }));
  for (let i = 0; i < 3; i++) { const y = 0.308 - i * 0.022, r = 0.068 + i * 0.014; P.add('chest', M.red, deform(ring(r, 0.017 - i * 0.001, 44).rotateX(Math.PI / 2), (v) => { const a = Math.atan2(v.x, v.z); v.y += Math.sin(a * 3 + i * 2) * 0.005 - Math.max(0, Math.cos(a)) * (0.012 + i * 0.012); v.z += Math.max(0, Math.cos(a)) * 0.012 * i; v.y += y; })); }

  // ═════════ 腰：札甲、束帶、獸面扣
  const WA = [[0.15, 0.168, 0.125], [0.06, 0.158, 0.119], [-0.04, 0.166, 0.127], [-0.1, 0.176, 0.136]], put = (bone, l) => { P.add(bone, M.plate, ...l.plate); P.add(bone, M.red, ...l.cord); P.add(bone, M.gold, ...l.stud); };
  put('waist', lames(WA, 0.13, -0.03, 4, 0.036, -180, 180, 0.012, 5));
  const BE = [[0.16, 0.176, 0.138], [0.1, 0.176, 0.138], [0.04, 0.184, 0.146], [-0.02, 0.19, 0.152]];
  P.add('pelvis', M.leather, shell(BE, 0.115, 0.045, 0.004, 0.008, 0, 360, 48)); P.add('pelvis', M.gold, edge(BE, 0.116, 0.005, 0, 360, 0.01), edge(BE, 0.045, 0.005, 0, 360, 0.01));
  for (let i = 0; i < 14; i++) { const a = 26 + i * (308 / 13), p = surf(BE, a, 0.08, 0.014); P.add('pelvis', M.gold, at(box(0.03, 0.04, 0.007), p.x, p.y, p.z, 0, a), at(ball(0.0065, 8, 6), p.x + Math.sin(a / 57.3) * 0.005, p.y, p.z + Math.cos(a / 57.3) * 0.005)); }
  P.add('pelvis', M.gold, at(beast(), 0, 0.082, 0.168, -4, 0, 0, 0.082)); P.add('pelvis', M.glow, at(beastEyes(), 0, 0.082, 0.168, -4, 0, 0, 0.082));
  P.add('pelvis', M.red, deform(loft([[0.05, 0.186, 0.148], [0.02, 0.194, 0.158], [-0.012, 0.192, 0.154]], 48, 0, 360, false), (v) => { v.y += Math.sin(Math.atan2(v.x, v.z) * 7) * 0.004; }));
  for (const s of [-1, 1]) { P.add('pelvis', M.red, at(ball(0.022, 12, 9), s * 0.12, 0.02, 0.128, 0, 0, s * 30, 1.3, 0.9, 0.8)); P.add('pelvis', M.gold, wire([[s * 0.13, 0.045, 0.135], [s * 0.15, -0.02, 0.135], [s * 0.185, -0.03, 0.09], [s * 0.196, 0.04, 0.04]], 0.0035, 0.0035)); } // 腰側金鍊
  P.add('pelvis', M.steel, at(ring(0.024, 0.006, 26), 0.176, -0.055, 0.112, 0, 55)); P.add('pelvis', M.red, at(cyl(0.004, 0.011, 0.1, 8), 0.178, -0.13, 0.114)); // 玉佩

  // ═════════ 肩：吞口獸＋五層甲葉
  const beastG = beast();
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const SH = [[0.1, 0.05, 0.058], [0.075, 0.088, 0.094], [0.03, 0.11, 0.115], [-0.03, 0.118, 0.122], [-0.12, 0.12, 0.124], [-0.21, 0.112, 0.116]], a0 = s > 0 ? -34 : -214, a1 = s > 0 ? 214 : 34;
    P.add('ua' + S, M.lacquer, shell(SH, 0.098, 0.0, 0, 0.009, a0, a1, 40, 0.012)); P.add('ua' + S, M.gold, edge(SH, 0.0, 0.0062, a0, a1, 0.018));
    for (let i = 0; i < 4; i++) { const y = 0.004 - i * 0.047; P.add('ua' + S, i % 2 ? M.lacquer : M.plate, shell(SH, y, y - 0.055, 0.004, 0.006, a0 + i * 5, a1 - i * 5, 34, 0.017)); P.add('ua' + S, M.gold, edge(SH, y - 0.054, 0.0036, a0 + i * 5, a1 - i * 5, 0.026)); for (let j = 0; j < 7; j++) { const a = a0 + 28 + j * ((a1 - a0 - 56) / 6), p = surf(SH, a, y - 0.03, 0.017); P.add('ua' + S, M.red, at(box(0.007, 0.018, 0.004), p.x, p.y, p.z, 0, a)); } }
    P.add('ua' + S, M.gold, at(beastG.clone(), s * 0.112, 0.06, 0.004, -24, s * 90, 0, 0.128)); P.add('ua' + S, M.glow, at(beastEyes(), s * 0.112, 0.06, 0.004, -24, s * 90, 0, 0.128));
    for (const f of [-1, 1]) P.add('ua' + S, M.gold, scroll(SH, s * 90 + f * 62, 0.045, 0.02, { dir: f, tail: 0.035, off: 0.014, r: 0.0034 }));
    // ── 臂甲
    const o = s * 90, FA = [[-0.03, 0.066, 0.068], [-0.09, 0.062, 0.064], [-0.18, 0.054, 0.056], [-0.27, 0.044, 0.047]];
    P.add('fa' + S, M.lacquer, shell(FA, -0.045, -0.262, 0.002, 0.007, o - 128, o + 128, 36)); P.add('fa' + S, M.gold, edge(FA, -0.045, 0.0052, o - 128, o + 128, 0.008), edge(FA, -0.262, 0.0046, o - 128, o + 128, 0.008), wire([0, 1, 2, 3, 4].map((i) => surf(FA, o, -0.06 - i * 0.047, 0.011)), 0.0042, 0.003, { flat: 0.8 }));
    for (const f of [-1, 1]) P.add('fa' + S, M.gold, scroll(FA, o + f * 36, -0.095, 0.021, { dir: f, tail: 0.04, phi: f > 0 ? 0 : Math.PI, off: 0.009, r: 0.0032 }), scroll(FA, o + f * 32, -0.175, 0.017, { dir: -f, tail: 0.04, phi: f > 0 ? 0 : Math.PI, off: 0.009, r: 0.003 }));
    for (const y of [-0.1, -0.16, -0.22]) P.add('fa' + S, M.leather, edge(FA, y, 0.0075, o + 126, o + 234, 0.003, 0.5));
    P.add('fa' + S, M.gold, at(merge([at(deform(ball(0.05, 16, 12), (v) => { v.z *= 0.62; }), 0, -0.022, 0.024), at(ring(0.048, 0.005, 26), 0, -0.022, 0.022), at(cone(0.016, 0.06, 8), 0, -0.01, 0.062, 72)]), 0, 0, 0, 0, s * 125)); P.add('fa' + S, M.red, edge(FA, -0.283, 0.012, 0, 360, -0.002));
    // ── 手：半指手套
    P.add('ha' + S, M.leather, hand(s)); P.add('ha' + S, M.lacquer, at(deform(ball(0.03, 14, 10), (v) => { v.x *= 0.35; }), s * 0.052, 0.012, 0, 0, 0, s * 8, 1, 1.05, 1.15)); P.add('ha' + S, M.gold, at(ring(0.02, 0.0028, 20), s * 0.06, 0.012, 0, 0, 90), wire([[s * 0.05, -0.012, -0.034], [s * 0.056, -0.014, 0], [s * 0.05, -0.012, 0.034]], 0.0048, 0.0048));

    // ═════════ 腿裙：跟著大腿的札甲片
    const TA = [[0.09, 0.118, 0.13], [0, 0.134, 0.142], [-0.12, 0.146, 0.152], [-0.26, 0.156, 0.162]], t0 = s > 0 ? -22 : -148, t1 = s > 0 ? 148 : 22;
    P.add('th' + S, M.cloth, shell(TA, 0.075, -0.215, -0.004, 0.003, t0, t1, 30)); put('th' + S, lames(TA, 0.07, -0.2, 6, 0.036, t0 + 2, t1 - 2, 0.006, 7));
    P.add('th' + S, M.gold, edge(TA, -0.212, 0.0062, t0, t1, 0.008), wire([0, 1, 2, 3, 4].map((i) => surf(TA, t0, 0.075 - i * 0.072, 0.006)), 0.005, 0.005), wire([0, 1, 2, 3, 4].map((i) => surf(TA, t1, 0.075 - i * 0.072, 0.006)), 0.005, 0.005));
    P.add('th' + S, M.red, deform(loft([[-0.2, 0.15, 0.156], [-0.235, 0.156, 0.162], [-0.262, 0.162, 0.168]], 44, t0, t1, false), (v) => { const a = Math.atan2(v.x, v.z), d = 1 + Math.sin(a * 22) * 0.022; v.x *= d; v.z *= d; }));
    // ── 脛甲與戰靴
    const GR = [[0.03, 0.074, 0.08, 0, 0.004], [-0.05, 0.07, 0.076, 0, -0.002], [-0.16, 0.066, 0.074, 0, -0.008], [-0.3, 0.054, 0.06, 0, -0.004], [-0.42, 0.054, 0.06, 0, 0]];
    P.add('sh' + S, M.leather, loft(dense([[-0.06, 0.066, 0.074, 0, -0.01], [-0.17, 0.063, 0.074, 0, -0.016], [-0.32, 0.048, 0.054, 0, -0.004], [-0.43, 0.047, 0.055]], 16), 24));
    P.add('sh' + S, M.lacquer, shell(GR, -0.02, -0.395, 0.004, 0.007, -104, 104, 40)); P.add('sh' + S, M.gold, edge(GR, -0.02, 0.0055, -104, 104, 0.01), edge(GR, -0.395, 0.0052, -104, 104, 0.01), wire(Array.from({ length: 8 }, (_, i) => surf(GR, 0, -0.05 - i * 0.048, 0.013)), 0.0055, 0.0035));
    for (const f of [-1, 1]) P.add('sh' + S, M.gold, wire(Array.from({ length: 6 }, (_, i) => surf(GR, f * 104, -0.02 - i * 0.075, 0.008)), 0.004, 0.004), scroll(GR, f * 36, -0.1, 0.026, { dir: f, tail: 0.055, phi: f > 0 ? 0 : Math.PI, off: 0.011, r: 0.0036 }), scroll(GR, f * 34, -0.21, 0.021, { dir: -f, tail: 0.05, phi: f > 0 ? 0 : Math.PI, off: 0.011, r: 0.0034 }), scroll(GR, f * 32, -0.31, 0.017, { dir: f, tail: 0.04, phi: f > 0 ? 0 : Math.PI, off: 0.011, r: 0.003 }));
    P.add('sh' + S, M.lacquer, at(deform(ball(0.066, 22, 16), (v) => { v.z = v.z * 0.62; }), 0, 0.006, 0.046, 0, 0, 0, 1, 1.12, 1)); P.add('sh' + S, M.gold, at(beastG.clone(), 0, 0.006, 0.078, -6, 0, 0, 0.072), at(ring(0.066, 0.0042, 32), 0, 0.006, 0.045, 0, 0, 0, 1, 1.12, 1));
    for (const y of [-0.12, -0.24, -0.34]) P.add('sh' + S, M.leather, edge(GR, y, 0.009, 98, 262, 0.004, 0.5));
    const BO = (v) => { const t = smoothstep(0.06, 0.2, v.z); v.y += t * t * 0.028; v.x *= 1 - t * 0.35; };
    P.add('ft' + S, M.leather, deform(loft(dense([[0.075, 0.05, 0.058, 0, 0.002], [0.02, 0.05, 0.066, 0, 0.008], [-0.02, 0.051, 0.095, 0, 0.035], [-0.05, 0.052, 0.124, 0, 0.058], [-0.072, 0.05, 0.128, 0, 0.06]], 16), 30), BO)); P.add('ft' + S, M.cloth, deform(loft([[-0.068, 0.056, 0.136, 0, 0.062], [-0.09, 0.055, 0.135, 0, 0.062]], 30), BO));
    P.add('ft' + S, M.gold, wire([[0, 0.012, 0.078], [0, -0.008, 0.125], [0, -0.026, 0.165], [0, -0.022, 0.2], [0, 0.012, 0.218], [0, 0.022, 0.2]], 0.006, 0.0075, { out: V(0, 1, 0) }), deform(edge([[-0.05, 0.056, 0.136, 0, 0.062], [-0.09, 0.056, 0.136, 0, 0.062]], -0.066, 0.0042), BO));
    for (const f of [-1, 1]) P.add('ft' + S, M.lacquer, at(deform(ball(0.03, 12, 10), (v) => { v.x *= 0.3; }), f * 0.05, 0.004, 0.0)); P.add('ft' + S, M.gold, at(ring(0.02, 0.003, 18), 0.056, 0.004, 0, 0, 90), at(ring(0.02, 0.003, 18), -0.056, 0.004, 0, 0, 90));
  }
  buildHead(P, M);
  buildWeapon(P, M, beastG);
  parts.build(b); K.build(); b.weapon.scale.setScalar(1.1); b.head.scale.setScalar(HEAD);

  // ═════════ 布料
  const emb = (d, w = 1024, h = 1536) => canvasTex(w, h, (g, a, b) => { d(g, a, b); weaveOver(g, a, b, 0.75, 2); });
  const cape = rim(new THREE.MeshStandardMaterial({ map: emb(paintCape), bumpMap: M.weave, bumpScale: 0.4, roughness: 0.68, side: 2 }), '#ff8a5a', 3, 0.4), robe = rim(new THREE.MeshStandardMaterial({ map: emb((g, w, h) => paintRobe(g, w, h, '#1d2650', '#6f8fdc'), 512, 768), bumpMap: M.weave, bumpScale: 0.4, roughness: 0.72, side: 2 }), '#8fa4ff', 3, 0.35), rib = rim(new THREE.MeshStandardMaterial({ map: emb((g, w, h) => { g.fillStyle = '#b81a24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8b458'; g.lineWidth = 8; g.strokeRect(5, -10, w - 10, h + 4); for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(w / 2, 40 + i * 70, 9, 0, 7); g.stroke(); } }, 64, 512), roughness: 0.55, side: 2 }), '#ff8a5a', 3, 0.4);
  const boneOf = (q) => Object.keys(b).find((n) => b[n] === q), T = [
    new Cloth(scene, { cols: 13, rows: 17, len: 1.17, pins: [[0.215, 0.268, 0.0], [-0.215, 0.268, 0.0]], back: 0.155, width: (r) => 1.25 + r * 1.75, bone: b.chest, mat: cape, pad: 0.075, behind: 0.02 }),
    new Cloth(scene, { cols: 7, rows: 9, len: 0.7, pins: [[0.185, 0.03, -0.06], [-0.185, 0.03, -0.06]], back: 0.105, width: (r) => 1.08 + r * 0.45, bone: b.pelvis, mat: robe, behind: 0.0 }),
    new Cloth(scene, { cols: 5, rows: 10, len: 0.74, pins: [[-0.082, 0.045, 0.157], [0.082, 0.045, 0.157]], back: -0.014, width: (r) => 1.02 + r * 0.3, bone: b.pelvis, mat: robe, wind: 0.4 }),
    // 長髮：馬尾三股
    ...[[0, 1, 0.86], [0.024, 1.6, 0.74], [-0.024, 1.6, 0.78]].map(([x, w, l]) => new Cloth(scene, { cols: 4, rows: 12, len: l, pins: [[x + 0.022, fitY(0.294) - Math.abs(x) * 0.4, -0.097 + Math.abs(x) * 0.5], [x - 0.022, fitY(0.294) - Math.abs(x) * 0.4, -0.097 + Math.abs(x) * 0.5]], back: 0.008, width: (r) => 1.1 + Math.sin(Math.pow(r, 0.7) * 2.9) * 0.9 * w - r * 1.05, bone: b.head, mat: M.hair, grav: 10 })),
    new Cloth(scene, { cols: 2, rows: 11, len: 0.86, pins: [[0.03, fitY(0.2), -0.122], [0.05, fitY(0.212), -0.115]], width: () => 1.7, bone: b.head, mat: rib, grav: 5, wind: 1.6 }),
    new Cloth(scene, { cols: 2, rows: 11, len: 0.76, pins: [[-0.05, fitY(0.212), -0.115], [-0.03, fitY(0.2), -0.122]], width: () => 1.7, bone: b.head, mat: rib, grav: 5, wind: 1.6 }),
    new Cloth(scene, { cols: 2, rows: 8, len: 0.52, pins: [[0.105, 0.01, 0.145], [0.135, 0.01, 0.135]], width: (r) => 1.3 + r * 0.4, bone: b.pelvis, mat: rib, wind: 0.7 }),
    ...[0, 1, 2].map((i) => new Cloth(scene, { cols: 2, rows: 7, len: 0.3 + i * 0.035, pins: [[(i - 1) * 0.014, 1.03, -0.02], [(i - 1) * 0.014, 1.03, 0.02]], width: (r) => 1 + r * 0.9, bone: b.weapon, mat: rib, grav: 9 })),
  ];
  for (const c of T) { const [x, z] = fat(boneOf(c.bone)); if (x !== 1) { c.pins = c.pins.map((q) => [q[0] * x, q[1], q[2] * z]); c.back *= z; c.topW = Math.hypot(...[0, 1, 2].map((i) => c.pins[1][i] - c.pins[0][i])); } }
  const balls = [['chest', 0, 0.12, -0.01, 0.225], ['chest', 0.12, 0.2, -0.02, 0.15], ['chest', -0.12, 0.2, -0.02, 0.15], ['pelvis', 0, 0, 0, 0.205], ['thL', 0.02, -0.1, 0, 0.19], ['thR', -0.02, -0.1, 0, 0.19], ['thL', 0.02, -0.22, 0, 0.185], ['thR', -0.02, -0.22, 0, 0.185], ['thL', 0, -0.33, 0, 0.125], ['thR', 0, -0.33, 0, 0.125], ['shL', 0, -0.08, 0, 0.1], ['shR', 0, -0.08, 0, 0.1], ['shL', 0, -0.28, 0, 0.085], ['shR', 0, -0.28, 0, 0.085], ['head', 0, 0.13, -0.01, 0.118], ['uaL', 0, -0.04, 0, 0.13], ['uaR', 0, -0.04, 0, 0.13]]
    .map(([n, x, y, z, r]) => ({ bone: b[n], l: V(x * fat(n)[0], y, z), v: V(0, 0, 0), r: r * fat(n)[0], x: 0, y: 0, z: 0 }));
  setDetail(1);
  return {
    meshes: T.map((c) => c.mesh), // 布料在世界座標，另外列出供剪影使用
    base: [0, 1.06, 0], tip: [0, 1.98, 0.02], // 刀光取樣點（武器局部座標）
    update(dt) { for (const s of balls) { s.v.copy(s.l).applyMatrix4(s.bone.matrixWorld); s.x = s.v.x; s.y = s.v.y; s.z = s.v.z; } for (const c of T) c.update(dt, balls); },
    reset() { T.forEach((c) => (c.init = false)); },
  };
}

// ── 星戟「斗柄」：吞口獸座、主刃、側月牙、戈援、七星
function buildWeapon(P, M, beastG) {
  const W = 'weapon', y = (r0, r1, y0, h, n = 14) => cyl(r0, r1, h, n).translate(0, y0 + h / 2, 0), X = V(1, 0, 0);
  P.add(W, M.lacquer, y(0.0165, 0.0165, -0.86, 1.86)); P.add(W, M.leather, y(0.0188, 0.0188, -0.24, 0.5));
  P.add(W, M.red, wire(Array.from({ length: 90 }, (_, i) => [Math.cos(i * 0.7) * 0.0188, -0.24 + i * 0.00555, Math.sin(i * 0.7) * 0.0188]), 0.0025, 0.0025, { sides: 4, seg: 360 }));
  for (const q of [-0.62, -0.26, 0.27, 0.6, 0.86]) P.add(W, M.gold, y(0.0225, 0.0225, q, 0.034), at(ring(0.022, 0.0045, 18), 0, q, 0, 90), at(ring(0.022, 0.0045, 18), 0, q + 0.034, 0, 90));
  P.add(W, M.gold, wire(Array.from({ length: 40 }, (_, i) => [Math.cos(i * 0.5) * 0.0195, 0.64 + i * 0.0053, Math.sin(i * 0.5) * 0.0195]), 0.0032, 0.0032, { sides: 5, seg: 160 })); // 盤龍
  P.add(W, M.gold, y(0.024, 0.017, -0.92, 0.07), at(cone(0.024, 0.14, 8), 0, -0.985, 0, 180), at(ball(0.027, 14, 10), 0, -0.905, 0));
  P.add(W, M.gold, y(0.03, 0.021, 0.95, 0.12), y(0.036, 0.03, 1.07, 0.035), at(ring(0.034, 0.006, 24), 0, 1.07, 0, 90), at(beastG.clone(), 0.006, 1.115, 0.026, 0, 0, 0, 0.1), at(beastG.clone(), 0, 1.115, -0.02, 0, 180, 0, 0.082)); P.add(W, M.glow, at(beastEyes(), 0.006, 1.115, 0.026, 0, 0, 0, 0.1));
  // 主刃
  const bk = (t) => -0.034 - 0.028 * Math.sin(t * 2.6) + 0.055 * t * t * t, ed = (t) => 0.046 + 0.098 * Math.sin(Math.pow(t, 0.8) * 2.75) * (1 - t * 0.35) - 0.118 * Math.pow(t, 5) - 0.018 * t;
  P.add(W, M.steel, blade(1.14, 1.96, bk, (t) => Math.max(bk(t), ed(t)), 0.0125, 36));
  P.add(W, M.gold, wire(Array.from({ length: 14 }, (_, i) => { const t = (i / 13) * 0.72; return [0, 1.15 + t * 0.82, bk(t)]; }), 0.0085, 0.003, { out: X, sides: 7 })); // 刀背金鑲
  for (const s of [-1, 1]) {
    P.add(W, M.gold, wire([[s * 0.013, 1.16, 0.05], [s * 0.0135, 1.22, 0.075], [s * 0.0125, 1.3, 0.06], [s * 0.0125, 1.34, 0.03], [s * 0.0125, 1.3, 0.016], [s * 0.0125, 1.27, 0.034]], 0.0055, 0.0032, { out: V(s, 0, 0), flat: 0.6 }), wire([[s * 0.013, 1.18, 0.0], [s * 0.0125, 1.28, -0.012], [s * 0.012, 1.4, -0.006], [s * 0.0115, 1.47, 0.016], [s * 0.0115, 1.44, 0.03]], 0.005, 0.0025, { out: V(s, 0, 0), flat: 0.6 }));
    [[1.4, 0.034], [1.46, 0.05], [1.52, 0.046], [1.58, 0.056], [1.655, 0.042], [1.72, 0.05], [1.79, 0.034]].forEach(([q, z], i, l) => { P.add(W, M.glow, at(ball(0.0075, 8, 6), s * 0.0105, q, z, 0, 0, 0, 0.6, 1, 1)); if (i) P.add(W, M.glow, wire([[s * 0.0108, ...l[i - 1]], [s * 0.0108, q, z]], 0.0013, 0.0013, { sides: 4, out: V(s, 0, 0) })); }); // 七星
  }
  // 戈援（前）與月牙（後）
  const side = (dir, len, up, root) => { const g = blade(0, 1, (t) => -root * (1 - t) ** 0.8 * 0.9, (t) => root * (1 - t) ** 0.7, 0.01, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getY(i), z = a.getZ(i); a.setXYZ(i, a.getX(i), 1.115 + z * 0.9 + up * t * t, dir * (0.03 + t * len)); } g.computeVertexNormals(); return g; };
  P.add(W, M.steel, side(1, 0.27, -0.055, 0.036), side(-1, 0.19, 0.13, 0.042));
}

// ── 織繡
function clouds(g, n, w, h, col, seed) { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = N(i + seed) * w, y = N(i * 3 + seed) * h, r = 16 + N(i * 7) * 26, s = N(i) > 0.5 ? 1 : -1; g.lineWidth = 3.4; g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * 11 * s, q = r * (1 - t * 0.88); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); g.beginPath(); g.moveTo(x + r, y); g.bezierCurveTo(x + r * 1.2, y + r * 1.5, x + s * r * 3, y + r * 0.7, x + s * r * 4, y + r * 1.5); g.stroke(); } }
function paintCape(g, w, h) {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#7a0f1a'); l.addColorStop(0.55, '#96131d'); l.addColorStop(1, '#3a0a22'); g.fillStyle = l; g.fillRect(0, 0, w, h); clouds(g, 60, w, h, 'rgba(50,4,18,.55)', 3); clouds(g, 26, w, h * 0.5 + h * 0.5, 'rgba(224,150,70,.2)', 11);
  // 北斗七星
  const st = [[0.24, 0.3], [0.36, 0.25], [0.47, 0.32], [0.55, 0.43], [0.52, 0.6], [0.74, 0.65], [0.78, 0.47]].map(([x, y]) => [x * w, y * h * 0.86 + 40]); g.strokeStyle = '#f0bd62'; g.lineWidth = 7; g.beginPath(); st.slice(0, 4).forEach((p) => g.lineTo(...p)); [4, 5, 6, 3].forEach((i) => g.lineTo(...st[i])); g.stroke();
  st.forEach(([x, y], i) => { const r = i === 3 ? 34 : 44; const q = g.createRadialGradient(x, y, 0, x, y, r * 2); q.addColorStop(0, 'rgba(255,226,150,.65)'); q.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill(); g.fillStyle = '#ffe6ae'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283, R = k % 2 ? r * 0.26 : k % 4 ? r * 0.62 : r; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); g.strokeStyle = '#d99a3a'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.stroke(); });
  // 海水江崖下緣＋金邊
  for (let r = 0; r < 5; r++) for (let i = -1; i < 9; i++) { const x = (i + (r % 2) * 0.5) * (w / 8), y = h - 60 - r * 46 + 40; for (let k = 4; k > 0; k--) { g.fillStyle = ['', '#e8b256', '#1d2856', '#d2953c', '#141b3e'][k]; g.beginPath(); g.arc(x + w / 16, y + 30, k * 18, Math.PI, 0); g.fill(); } }
  g.strokeStyle = '#d99c3e'; g.lineWidth = 34; g.strokeRect(12, -60, w - 24, h + 46); g.strokeStyle = '#6b2f12'; g.lineWidth = 5; g.strokeRect(34, -60, w - 68, h + 24); g.strokeStyle = '#f5cf86'; g.lineWidth = 5; g.strokeRect(52, -60, w - 104, h + 6); g.strokeStyle = 'rgba(90,40,10,.8)'; g.lineWidth = 4; for (let y = 0; y < h; y += 34) for (const x of [13, w - 13]) g.strokeRect(x - 8, y, 16, 18);
}
function paintRobe(g, w, h, bg, fg) {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#10152f'); l.addColorStop(0.5, bg); l.addColorStop(1, '#0d1130'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalAlpha = 0.5; clouds(g, 26, w, h, fg, 21); g.globalAlpha = 1;
  g.save(); g.translate(w / 2, h * 0.6); g.strokeStyle = '#e2ab50'; g.lineWidth = 7; for (const r of [84, 68]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.lineWidth = 5; for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(22, 38, 0, 62); g.quadraticCurveTo(-22, 38, 0, 14); g.stroke(); } g.restore();
  g.strokeStyle = '#d99c3e'; g.lineWidth = 26; g.strokeRect(9, -40, w - 18, h + 30); g.strokeStyle = '#f5cf86'; g.lineWidth = 4; g.strokeRect(34, -40, w - 68, h + 6);
}
