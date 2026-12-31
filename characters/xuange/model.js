// 玄戈的外觀。骨頭座標：四肢沿 -Y 延伸、+Z 為肘／膝外側；軀幹 +Z 為正面。
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, ring, at, Parts, canvasTex, rim } from '../../src/modelkit.js';
import { Cloth } from '../../src/cloth.js';

const std = (o, r) => rim(new THREE.MeshStandardMaterial(o), ...(r || []));

export function buildModel(rig, scene) {
  // ── 材質
  const lames = canvasTex(256, 256, (g, w, h) => { // 札甲紋
    g.fillStyle = '#1a2440'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
      const X = x * 16 + (y % 2 ? 8 : 0), Y = y * 32, l = g.createLinearGradient(0, Y, 0, Y + 32);
      l.addColorStop(0, '#0b1020'); l.addColorStop(0.3, '#2b3b66'); l.addColorStop(0.85, '#3d5288'); l.addColorStop(1, '#070a14');
      g.fillStyle = l; g.fillRect(X + 1, Y + 1, 14, 31); g.fillStyle = '#c33a2c'; g.fillRect(X + 6, Y + 6, 4, 6);
    }
    for (let y = 0; y < 8; y++) { g.fillStyle = '#c99a45'; g.fillRect(0, y * 32, w, 2); }
  }, [2, 1.4]);
  const brocade = (bg, fg, edge) => canvasTex(256, 512, (g, w, h) => { // 織錦：雲雷紋＋金邊
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 3; g.globalAlpha = 0.5;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 5; x++) { const X = x * 56 + (y % 2 ? 28 : 0), Y = y * 60 + 20; g.beginPath(); for (let k = 0; k < 11; k++) { const r = 22 - k * 2, a = (k * Math.PI) / 2; g.lineTo(X + Math.cos(a + 0.785) * r, Y + Math.sin(a + 0.785) * r); } g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = edge; g.lineWidth = 16; g.strokeRect(6, -20, w - 12, h + 10); g.lineWidth = 3; g.strokeRect(24, -20, w - 48, h - 8);
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(0,0,0,.35)'); l.addColorStop(0.4, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(10,0,30,.45)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  });
  const M = {
    lame: std({ map: lames, metalness: 0.55, roughness: 0.42, side: 2 }),
    dark: std({ color: '#1c2542', metalness: 0.6, roughness: 0.35, side: 2 }),
    gold: std({ color: '#e0a83e', metalness: 0.95, roughness: 0.3, side: 2 }, ['#ffd08a', 2.5, 0.7]),
    red: std({ color: '#a81d22', roughness: 0.75, side: 2 }),
    under: std({ color: '#23202e', roughness: 0.9 }),
    leather: std({ color: '#4a2c22', roughness: 0.7 }),
    skin: std({ color: '#e2ab86', roughness: 0.62 }, ['#ff9d70', 3, 0.5]),
    hair: std({ color: '#14121c', roughness: 0.42, metalness: 0.1, side: 2 }, ['#8fa8ff', 3, 0.7]),
    steel: std({ color: '#cfd9ea', metalness: 1, roughness: 0.2, side: 2 }, ['#9fe0ff', 2, 0.8]),
    glow: new THREE.MeshBasicMaterial({ color: '#7fe9ff' }),
  };
  M.face = std({ map: canvasTex(512, 512, face), roughness: 0.6 }, ['#ff9d70', 3, 0.5]);
  const P = new Parts();

  // ── 軀幹
  P.add('pelvis', M.under, loft([[0.12, 0.15, 0.11], [0.02, 0.17, 0.125], [-0.1, 0.165, 0.125], [-0.17, 0.09, 0.09]], 14));
  P.add('pelvis', M.leather, loft([[0.115, 0.172, 0.135], [0.04, 0.18, 0.142]], 18, 0, 360, false));
  P.add('pelvis', M.gold, at(cyl(0.062, 0.062, 0.03, 8), 0, 0.075, 0.145, 90), at(ring(0.062, 0.012, 16), 0, 0.075, 0.158), at(box(0.05, 0.05, 0.02), 0, 0.075, 0.165, 0, 0, 45));
  for (const s of [-1, 1]) P.add('pelvis', M.gold, at(ball(0.026, 8, 6), s * 0.12, 0.075, 0.115), at(ball(0.026, 8, 6), s * 0.17, 0.075, 0.03));
  P.add('waist', M.lame, loft([[0.17, 0.17, 0.125], [0.08, 0.155, 0.118], [-0.02, 0.165, 0.128]], 16));
  P.add('chest', M.lame, loft([[0.3, 0.075, 0.075], [0.27, 0.17, 0.11], [0.2, 0.215, 0.14, 0, 0.005], [0.1, 0.2, 0.155, 0, 0.012], [0, 0.175, 0.13]], 20));
  // 胸甲：左右護心鏡＋中脊
  for (const s of [-1, 1]) {
    P.add('chest', M.dark, at(ball(0.1, 14, 10), s * 0.085, 0.13, 0.095, 0, s * 18, 0, 1, 0.95, 0.72));
    P.add('chest', M.gold, at(ring(0.062, 0.009, 20), s * 0.098, 0.135, 0.164, -8, s * 20), at(ball(0.028, 8, 6), s * 0.1, 0.135, 0.162));
    P.add('chest', M.gold, at(box(0.03, 0.34, 0.012), s * 0.115, 0.17, -0.142, 6, 0, s * 8));
    P.add('chest', M.gold, at(box(0.034, 0.12, 0.02), s * 0.13, 0.27, 0.06, -48, 0, s * -10));
  }
  P.add('chest', M.gold, at(box(0.02, 0.26, 0.02), 0, 0.12, 0.165, -4), loft([[0.315, 0.082, 0.082], [0.285, 0.1, 0.096]], 16, 0, 360, false));
  P.add('chest', M.red, loft([[0.36, 0.088, 0.088, 0, -0.005], [0.33, 0.1, 0.1], [0.28, 0.125, 0.11]], 16, 0, 360, false)); // 領巾
  P.add('chest', M.skin, loft([[0.4, 0.05, 0.053], [0.26, 0.055, 0.058]], 10));
  P.add('chest', M.dark, at(ball(0.13, 14, 9), 0, 0.14, -0.05, 0, 0, 0, 1.35, 1.15, 0.85));

  // ── 頭
  const head = loft([[0.262, 0.012, 0.014, 0, -0.012], [0.255, 0.05, 0.055, 0, -0.01], [0.225, 0.08, 0.092, 0, -0.006], [0.17, 0.09, 0.106], [0.115, 0.087, 0.104, 0, 0.002], [0.075, 0.08, 0.096, 0, 0.006], [0.035, 0.066, 0.082, 0, 0.014], [0.008, 0.042, 0.052, 0, 0.034], [-0.004, 0.012, 0.016, 0, 0.045]], 26);
  { const a = head.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); if (z > 0.06) { const c = Math.exp(-x * x / 0.00016); z += c * 0.022 * Math.exp(-Math.pow((y - 0.088) / 0.017, 2)) + c * 0.012 * Math.exp(-Math.pow((y - 0.115) / 0.022, 2)); z -= 0.006 * Math.exp(-Math.pow((y - 0.128) / 0.014, 2)) * Math.exp(-Math.pow((Math.abs(x) - 0.034) / 0.02, 2)); } a.setZ(i, z); } head.computeVertexNormals(); head.rotateY(0); }
  // UV：讓正臉落在貼圖中央
  { const u = head.attributes.uv, a = head.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, a.getZ(i) > -0.02 ? 0.5 + a.getX(i) / 0.22 : 0.02, a.getY(i) / 0.26); }
  P.add('head', M.face, head);
  for (const s of [-1, 1]) P.add('head', M.skin, at(ball(0.022, 8, 6), s * 0.09, 0.105, -0.004, 0, 0, 0, 0.5, 1.2, 0.8));
  P.add('head', M.hair, loft([[0.285, 0.02, 0.02, 0, -0.02], [0.272, 0.066, 0.07, 0, -0.018], [0.235, 0.096, 0.108, 0, -0.012], [0.19, 0.103, 0.114, 0, -0.012]], 22));
  P.add('head', M.hair, loft([[0.2, 0.102, 0.114, 0, -0.012], [0.12, 0.102, 0.112, 0, -0.014], [0.04, 0.088, 0.1, 0, -0.018], [-0.02, 0.06, 0.07, 0, -0.03]], 18, 72, 288, false));
  // 鬢髮與瀏海
  for (const s of [-1, 1]) {
    P.add('head', M.hair, at(cone(0.02, 0.21, 5), s * 0.088, 0.1, 0.052, 172, 0, s * 5, 1, 1, 0.6));
    for (const [x, l, r] of [[0.022, 0.085, 14], [0.05, 0.1, 24], [0.074, 0.12, 20]]) P.add('head', M.hair, at(cone(0.021, l, 5), s * x, 0.2 - l * 0.32, 0.098 - x * 0.35, 188, 0, s * -r, 1, 1, 0.5));
  }
  // 額冠：青銅面紋＋北斗飾
  P.add('head', M.gold, loft([[0.225, 0.108, 0.122, 0, -0.012], [0.2, 0.111, 0.126, 0, -0.012]], 26, 0, 360, false));
  P.add('head', M.gold, at(new THREE.OctahedronGeometry(0.03), 0, 0.235, 0.112, -12, 0, 0, 0.7, 1.7, 0.4));
  for (const s of [-1, 1]) P.add('head', M.gold, at(cone(0.016, 0.12, 4), s * 0.045, 0.262, 0.1, -14, 0, s * -32, 1, 1, 0.4), at(cone(0.013, 0.09, 4), s * 0.076, 0.245, 0.076, -10, 0, s * -52, 1, 1, 0.4));
  P.add('head', M.glow, at(new THREE.OctahedronGeometry(0.011), 0, 0.232, 0.126));
  P.add('head', M.hair, at(ball(0.05, 10, 8), 0, 0.3, -0.055, 0, 0, 0, 1, 1.05, 1));
  P.add('head', M.gold, at(cyl(0.034, 0.05, 0.075, 8), 0, 0.325, -0.06, -14), at(cyl(0.006, 0.006, 0.2, 6), 0, 0.325, -0.06, 0, 0, 90));

  // ── 手臂
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    P.add('ua' + S, M.red, loft([[0.05, 0.05, 0.05], [0, 0.072, 0.07], [-0.12, 0.068, 0.066], [-0.24, 0.07, 0.068], [-0.31, 0.05, 0.05]], 12));
    // 肩甲三層
    for (let i = 0; i < 3; i++) {
      const y = 0.045 - i * 0.062, r = 0.108 + i * 0.012;
      P.add('ua' + S, i % 2 ? M.lame : M.dark, at(loft([[0.075, r * 0.35, r * 0.4], [0.05, r * 0.8, r * 0.82], [0, r * 1.05, r * 1.05], [-0.045, r * 1.16, r * 1.14]], 14, -115, 115, false), s * 0.015, y, 0, 0, s * 90));
      P.add('ua' + S, M.gold, at(loft([[-0.04, r * 1.17, r * 1.15], [-0.054, r * 1.2, r * 1.18]], 14, -115, 115, false), s * 0.015, y, 0, 0, s * 90));
    }
    P.add('ua' + S, M.gold, at(cone(0.022, 0.1, 5), s * 0.115, 0.09, 0, 0, 0, s * -42), at(ball(0.03, 8, 6), s * 0.112, 0.055, 0));
    P.add('fa' + S, M.under, loft([[0.03, 0.045, 0.045], [-0.03, 0.054, 0.054], [-0.15, 0.047, 0.047], [-0.28, 0.034, 0.036]], 12));
    P.add('fa' + S, M.dark, loft([[-0.045, 0.062, 0.062], [-0.14, 0.06, 0.06], [-0.255, 0.045, 0.047]], 12));
    P.add('fa' + S, M.gold, loft([[-0.035, 0.066, 0.066], [-0.055, 0.066, 0.066]], 12, 0, 360, false), loft([[-0.24, 0.05, 0.052], [-0.262, 0.049, 0.051]], 12, 0, 360, false), at(box(0.018, 0.16, 0.012), 0, -0.15, 0.06, 4));
    P.add('ha' + S, M.leather, at(ball(0.045, 10, 8), 0, 0.0, 0, 0, 0, 0, 0.85, 1.05, 1.15));
    P.add('ha' + S, M.skin, at(box(0.05, 0.03, 0.09), 0, -0.032, 0));
  }
  // ── 腿
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    P.add('th' + S, M.under, loft([[0.06, 0.08, 0.085], [-0.04, 0.098, 0.102], [-0.2, 0.09, 0.094], [-0.36, 0.068, 0.072], [-0.47, 0.055, 0.058]], 14));
    // 甩裙甲：跟著大腿走
    for (let i = 0; i < 4; i++) {
      const y = 0.055 - i * 0.082, r = 0.122 + i * 0.011;
      P.add('th' + S, i % 2 ? M.dark : M.lame, at(loft([[0.045, r * 0.96, r * 0.98], [-0.045, r * 1.05, r * 1.06]], 14, s > 0 ? -28 : -150, s > 0 ? 150 : 28, false), 0, y, 0));
      P.add('th' + S, M.gold, at(loft([[-0.04, r * 1.058, r * 1.068], [-0.052, r * 1.066, r * 1.076]], 14, s > 0 ? -28 : -150, s > 0 ? 150 : 28, false), 0, y, 0));
    }
    P.add('sh' + S, M.under, loft([[0.02, 0.056, 0.058], [-0.06, 0.06, 0.066, 0, -0.012], [-0.17, 0.057, 0.066, 0, -0.018], [-0.34, 0.038, 0.042], [-0.45, 0.04, 0.045]], 12));
    P.add('sh' + S, M.dark, loft([[0.015, 0.064, 0.066, 0, 0.006], [-0.1, 0.068, 0.07, 0, 0.004], [-0.25, 0.06, 0.06, 0, 0.004], [-0.4, 0.056, 0.058, 0, 0.006]], 14, -110, 110, false));
    P.add('sh' + S, M.gold, at(ball(0.052, 10, 8), 0, 0.005, 0.04, 0, 0, 0, 1, 1.15, 0.7), at(cone(0.018, 0.09, 4), 0, 0.065, 0.066, 10), at(box(0.016, 0.3, 0.012), 0, -0.21, 0.07, -2), loft([[-0.385, 0.059, 0.062, 0, 0.006], [-0.41, 0.06, 0.064, 0, 0.006]], 14, 0, 360, false));
    P.add('ft' + S, M.leather, at(loft([[0.06, 0.048, 0.055], [0.01, 0.052, 0.075, 0, 0.012], [-0.05, 0.056, 0.13, 0, 0.055], [-0.088, 0.058, 0.142, 0, 0.06]], 14), 0, 0, 0));
    P.add('ft' + S, M.gold, at(cone(0.034, 0.1, 6), 0, -0.05, 0.205, 74, 0, 0, 1.2, 1, 0.7));
  }

  // ── 武器「斗柄」：長戟頭＋側出的戈援
  const shape = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p); return new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.011, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.003); };
  const toEdge = (g) => g.rotateY(-Math.PI / 2); // shape 的 +X → +Z（刃口）
  P.add('weapon', M.dark, cyl(0.017, 0.017, 1.95, 8).translate(0, 0.12, 0));
  for (const y of [-0.62, -0.3, 0.28, 0.72]) P.add('weapon', M.gold, cyl(0.022, 0.022, 0.05, 8).translate(0, y, 0));
  P.add('weapon', M.red, cyl(0.0205, 0.0205, 0.42, 8).translate(0, 0, 0));
  P.add('weapon', M.gold, at(cone(0.03, 0.17, 6), 0, -0.93, 0, 180), cyl(0.03, 0.022, 0.09, 8).translate(0, -0.83, 0));
  P.add('weapon', M.gold, cyl(0.036, 0.024, 0.16, 8).translate(0, 1.08, 0), at(ball(0.045, 10, 8), 0, 1.17, 0, 0, 0, 0, 0.8, 1, 1));
  P.add('weapon', M.steel, toEdge(shape([[-0.028, 1.17], [0.05, 1.17], [0.16, 1.32, 0.13, 1.56], [0.105, 1.7, -0.03, 1.86], [0.0, 1.6, -0.035, 1.42], [-0.055, 1.3, -0.028, 1.17]])));
  P.add('weapon', M.steel, toEdge(shape([[0.03, 1.2], [0.1, 1.24, 0.27, 1.17], [0.17, 1.13, 0.03, 1.11]])), toEdge(shape([[-0.03, 1.22], [-0.1, 1.27, -0.17, 1.38], [-0.13, 1.2, -0.03, 1.12]])));
  P.add('weapon', M.glow, toEdge(shape([[0.02, 1.24], [0.075, 1.36, 0.06, 1.54], [0.045, 1.4, 0.008, 1.25]]).scale(1, 1, 1.6)));
  P.build(rig.b);
  // 刀刃長度加乘（無雙武器要誇張）
  rig.b.weapon.scale.setScalar(1.12);

  // ── 布料
  const cape = std({ map: brocade('#8f1420', '#e8a24a', '#d99a3a'), roughness: 0.7, side: 2 }, ['#ff8a5a', 3, 0.5]);
  const robe = std({ map: brocade('#26305c', '#7fa0e8', '#d9a441'), roughness: 0.75, side: 2 });
  const rib = std({ color: '#c8242a', roughness: 0.6, side: 2 });
  const b = rig.b, cloths = [
    new Cloth(scene, { cols: 8, rows: 11, len: 1.12, pins: [[0.24, 0.24, -0.07], [-0.24, 0.24, -0.07]], back: 0.1, width: (r) => 1 + r * 1.1, bone: b.chest, mat: cape }),
    new Cloth(scene, { cols: 5, rows: 7, len: 0.7, pins: [[0.17, 0.05, -0.1], [-0.17, 0.05, -0.1]], back: 0.06, width: (r) => 1 + r * 0.7, bone: b.pelvis, mat: robe }),
    new Cloth(scene, { cols: 3, rows: 7, len: 0.62, pins: [[-0.075, 0.05, 0.15], [0.075, 0.05, 0.15]], width: (r) => 1 + r * 0.35, bone: b.pelvis, mat: robe, wind: 0.4 }),
    new Cloth(scene, { cols: 3, rows: 10, len: 0.72, pins: [[0.028, 0.33, -0.085], [-0.028, 0.33, -0.085]], width: (r) => 1.5 + Math.sin(r * 2.8) * 1.3 - r * 1.2, bone: b.head, mat: M.hair, grav: 11 }),
    new Cloth(scene, { cols: 2, rows: 9, len: 0.8, pins: [[0.03, 0.2, -0.125], [0.05, 0.215, -0.12]], width: () => 1.8, bone: b.head, mat: rib, grav: 5, wind: 1.6 }),
    new Cloth(scene, { cols: 2, rows: 9, len: 0.7, pins: [[-0.05, 0.215, -0.12], [-0.03, 0.2, -0.125]], width: () => 1.8, bone: b.head, mat: rib, grav: 5, wind: 1.6 }),
    new Cloth(scene, { cols: 2, rows: 6, len: 0.34, pins: [[0, 1.12, -0.03], [0, 1.12, 0.03]], width: (r) => 1 + r, bone: b.weapon, mat: rib, grav: 9 }),
  ];
  const balls = [['chest', 0, 0.12, -0.02, 0.22], ['pelvis', 0, 0, 0, 0.2], ['thL', 0, -0.15, 0, 0.155], ['thR', 0, -0.15, 0, 0.155], ['thL', 0, -0.36, 0, 0.11], ['thR', 0, -0.36, 0, 0.11], ['shL', 0, -0.2, 0, 0.09], ['shR', 0, -0.2, 0, 0.09], ['head', 0, 0.12, 0, 0.13]]
    .map(([n, x, y, z, r]) => ({ bone: b[n], l: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), r, x: 0, y: 0, z: 0 }));
  return {
    meshes: cloths.map((c) => c.mesh), // 布料在世界座標，另外列出供剪影使用
    base: [0, 1.0, 0], tip: [0, 1.84, 0.02], // 刀光取樣點（武器局部座標）
    update(dt) { for (const s of balls) { s.v.copy(s.l).applyMatrix4(s.bone.matrixWorld); s.x = s.v.x; s.y = s.v.y; s.z = s.v.z; } for (const c of cloths) c.update(dt, balls); },
    reset() { cloths.forEach((c) => (c.init = false)); },
  };
}

function face(g, w, h) {
  const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0.08, '#b87a5a'); l.addColorStop(0.35, '#e8b490'); l.addColorStop(0.65, '#e8b490'); l.addColorStop(0.92, '#b87a5a');
  g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#14121c'; g.fillRect(0, 0, w * 0.06, h);
  const Y = (y) => h - (y / 0.26) * h, X = (x) => w * (0.5 + x / 0.22);
  for (const s of [-1, 1]) {
    g.save(); g.translate(X(s * 0.036), Y(0.122)); g.scale(s, 1);
    g.fillStyle = 'rgba(120,50,40,.45)'; g.beginPath(); g.ellipse(2, -4, 50, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#f4efe8'; g.beginPath(); g.moveTo(-36, 8); g.quadraticCurveTo(-4, -20, 42, -10); g.quadraticCurveTo(12, 16, -36, 8); g.fill();
    g.fillStyle = '#2a5fa8'; g.beginPath(); g.arc(4, -3, 11.5, 0, 7); g.fill(); g.fillStyle = '#06080f'; g.beginPath(); g.arc(4, -3, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -7, 3, 0, 7); g.fill();
    g.strokeStyle = '#160d10'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-38, 8); g.quadraticCurveTo(-4, -24, 48, -14); g.stroke();
    g.strokeStyle = '#b5302a'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, -8); g.lineTo(62, -24); g.stroke();
    g.fillStyle = '#17131a'; g.beginPath(); g.moveTo(-40, -30); g.quadraticCurveTo(0, -52, 64, -62); g.quadraticCurveTo(10, -36, -38, -18); g.fill();
    g.restore();
  }
  g.strokeStyle = 'rgba(130,60,45,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(-0.012), Y(0.078)); g.quadraticCurveTo(X(0), Y(0.071), X(0.012), Y(0.078)); g.stroke();
  g.fillStyle = '#a85548'; g.beginPath(); g.moveTo(X(-0.024), Y(0.052)); g.quadraticCurveTo(X(0), Y(0.062), X(0.024), Y(0.052)); g.quadraticCurveTo(X(0), Y(0.04), X(-0.024), Y(0.052)); g.fill();
  g.strokeStyle = '#5a231e'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(-0.027), Y(0.0515)); g.quadraticCurveTo(X(0), Y(0.054), X(0.027), Y(0.0515)); g.stroke();
}
