// 木人：最小角色範本。示範「骨架與技能組完全獨立」── 矮壯比例、長臂、雙刀、三節尾巴。
// 複製這個檔案就能開始做新角色；內容變多時再像 xuange 一樣拆檔。
import * as THREE from 'three';
import { loft, ball, box, cyl, at, blade, Parts, Skin, rim } from '../../src/modelkit.js';
import { runFeet } from '../../src/stance.js';
const S = Math.sin, TAU = Math.PI * 2;

const skeleton = {
  hipY: 0.72, hipW: 0.13, waist: 0.1, chest: 0.15, neck: 0.3, shoulder: [0.27, 0.16, 0], ua: 0.32, fa: 0.4, th: 0.32, sh: 0.34,
  offhand: true, // 左手也有武器，姿勢多一個 w2 欄位
  extra: [ // 附加骨會自動變成姿勢欄位，可在 keys 裡直接寫 tail1: [pitch, yaw, roll]
    { name: 'tail1', parent: 'pelvis', at: [0, 0.02, -0.14], rot: [58, 0, 0], sway: { amp: [5, 14, 0], speed: 2.2 } },
    { name: 'tail2', parent: 'tail1', at: [0, -0.26, 0], rot: [18, 0, 0], sway: { amp: [5, 18, 0], speed: 2.2, phase: -0.8 } },
    { name: 'tail3', parent: 'tail2', at: [0, -0.24, 0], rot: [18, 0, 0], sway: { amp: [5, 22, 0], speed: 2.2, phase: -1.6 } },
  ],
};
const stance = {
  base: { hip: [0, -0.1, 0], hr: [16, 0, 0], sp: [18, 0, 0], hd: [-28, 0, 0], fl: [0.24, 0, 0.12, 22, 0], fr: [-0.24, 0, -0.1, -22, 0], g: [-0.46, 0.8, 0.3], w: [-24, 30], w2: [24, 30], lh: null, lp: [0.46, 0.8, 0.3], ry: 0, up: 0 },
  idle: (t) => ({ hip: [0, -0.1 + S(t * 2.6) * 0.014, 0], w: [-24, 30 + S(t * 2.6) * 4], w2: [24, 30 - S(t * 2.6) * 4] }),
  run(ph) { const a = Math.cos(ph * TAU); return { ...runFeet(ph, 0.36, 0.26, 0.15), hip: [0, -0.12, 0.05], hr: [34, -a * 10, 0], sp: [16, a * 16, 0], hd: [-46, 0, 0], g: [-0.44, 0.78, 0.1 - a * 0.12], w: [-38, 24], lp: [0.44, 0.78, 0.1 + a * 0.12], w2: [38, 24], tail1: [-34, 0, 0] }; },
};
const cut = (n, name, a, b, react, x = {}) => ({ name, input: '□×' + n, total: 28, chain: 14, dodge: 12, trail: [3, 14], sfx: [[3, 'swing']], keys: [{ t: 0, ...a }, { t: 4, ...a }, { t: 10, ...b }, { t: 14, ...b }, { t: 28, base: true }], move: [[3, 10, 0.7]], hits: [{ f: [5, 11], shape: 'arc', r: 2.6, arc: 170, dmg: 20, react, kb: 2, up: 4, stop: 2 }], ...x });
const R0 = { sp: [16, -40, 0], g: [-0.6, 1.0, -0.1], w: [-120, 20], lp: [0.4, 0.8, 0.2], w2: [30, 20] }, R1 = { sp: [18, 36, 0], g: [0.12, 0.86, 0.52], w: [80, -8], lp: [0.56, 0.8, -0.1], w2: [120, 16] };
const L0 = { ...R1, lp: [0.6, 1.0, -0.1], w2: [120, 20] }, L1 = { sp: [18, -36, 0], lp: [-0.12, 0.86, 0.52], w2: [-80, -8], g: [-0.56, 0.8, -0.1], w: [-120, 16] };
const moves = {
  N1: cut(1, '右劈', R0, R1, 'flinch'), N2: cut(2, '左劈', L0, L1, 'flinch'),
  N3: cut(3, '剪刀斬', { sp: [-6, 0, 0], g: [-0.6, 1.1, 0], w: [-100, 30], lp: [0.6, 1.1, 0], w2: [100, 30] }, { sp: [26, 0, 0], g: [0.14, 0.8, 0.5], w: [50, -14], lp: [-0.14, 0.88, 0.5], w2: [-50, -14] }, 'blow', { total: 36, chain: 26 }),
  C1: { name: '陀螺', input: '△', note: '雙刀迴旋掃飛', total: 54, chain: 40, dodge: 34, trail: [4, 36], sfx: [[4, 'swing'], [16, 'swing'], [28, 'heavy']],
    keys: [{ t: 0, hip: [0, -0.18, 0], g: [-0.68, 0.86, 0], w: [-90, 0], lp: [0.68, 0.86, 0], w2: [90, 0], ry: 0 }, { t: 6, ry: -30 }, { t: 34, ry: 1080, tail1: [-40, 0, 0] }, { t: 54, base: true }],
    move: [[6, 34, 2.4]], hits: [{ f: [6, 28], every: 7, shape: 'arc', r: 2.8, arc: 360, dmg: 12, react: 'flinch', kb: -0.8, stop: 1 }, { f: [29, 34], shape: 'arc', r: 3.2, arc: 360, dmg: 44, react: 'blow', kb: 9, up: 5, stop: 5 }], fx: [{ f: 28, id: 'shockwave', opts: { size: 1.3, speed: 1.6 } }], cam: [[29, 0.3]] },
  C2: { name: '躍地擊', input: '□△', note: '跳起砸地浮空', total: 52, chain: 36, dodge: 32, trail: [8, 24], sfx: [[20, 'boom']],
    keys: [{ t: 0, hip: [0, -0.24, 0], up: 0 }, { t: 6, hip: [0, -0.26, 0] }, { t: 14, hip: [0, 0, 0], sp: [-20, 0, 0], g: [-0.24, 1.6, 0], w: [-6, 130], lp: [0.24, 1.6, 0], w2: [6, 130], up: 1.1, fl: [0.2, 0.2, 0, 20, 40], fr: [-0.2, 0.2, 0, -20, 40] }, { t: 20, hip: [0, -0.24, 0], sp: [40, 0, 0], g: [-0.26, 0.6, 0.6], w: [-6, -10], lp: [0.26, 0.6, 0.6], w2: [6, -10], up: 0, fl: [0.26, 0, 0.12, 22, 0], fr: [-0.26, 0, -0.1, -22, 0] }, { t: 32, up: 0 }, { t: 52, base: true }],
    move: [[6, 20, 1.6]], hits: [{ f: [20, 25], shape: 'circle', r: 3.6, z: 1, dmg: 38, react: 'launch', kb: 1, up: 10, stop: 6 }], fx: [{ f: 20, id: 'shockwave', opts: { size: 1.3, speed: 1.6 }, at: [0, 0, 1] }], cam: [[20, 0.4]] },
};
function buildModel(rig) {
  const m = (color, o) => rim(new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: 2, ...o }), '#ffb27a', 3, 0.4), wood = m('#a8733f'), dark = m('#5a3820'), iron = m('#c5cede', { metalness: 1, roughness: 0.25 }), P = new Parts(), K = new Skin(rig), k = rig.sk;
  for (const s of ['L', 'R']) { K.limb(wood, loft([[0.06, 0.05, 0.05], [0, 0.085, 0.085], [-0.2, 0.066, 0.066], [-0.32, 0.076, 0.076], [-0.5, 0.082, 0.082], [-0.7, 0.05, 0.05]], 14), 'ua' + s, 'fa' + s, k.ua); K.limb(dark, loft([[0.06, 0.1, 0.1], [-0.14, 0.105, 0.105], [-0.32, 0.082, 0.082], [-0.5, 0.08, 0.08], [-0.66, 0.056, 0.056]], 14), 'th' + s, 'sh' + s, k.th); P.add('ha' + s, dark, ball(0.062)); P.add('ft' + s, wood, at(box(0.13, 0.09, 0.27), 0, -0.045, 0.05)); }
  P.add('pelvis', dark, at(ball(0.2), 0, 0.02, 0, 0, 0, 0, 1, 0.8, 0.8)); P.add('chest', wood, at(ball(0.27, 18, 14), 0, 0.05, 0, 0, 0, 0, 1, 0.95, 0.8)); P.add('waist', dark, at(cyl(0.17, 0.17, 0.2), 0, 0.02, 0)); P.add('head', wood, at(ball(0.16, 18, 14), 0, 0.12, 0, 0, 0, 0, 0.9, 1, 0.95)); P.add('head', dark, at(box(0.2, 0.03, 0.05), 0, 0.14, 0.14));
  for (const w of ['weapon', 'weapon2']) { P.add(w, dark, cyl(0.02, 0.02, 0.24)); P.add(w, iron, blade(0.12, 0.98, (t) => -0.03 + t * t * 0.03, (t) => 0.05 + S(t * 2.6) * 0.06 - t ** 5 * 0.08)); }
  [[0.075, 0.062, 0.26], [0.062, 0.048, 0.24], [0.048, 0.012, 0.3]].forEach(([a, b, l], i) => P.add('tail' + (i + 1), i % 2 ? dark : wood, loft([[0.03, a * 0.7, a * 0.7], [0, a, a], [-l, b, b]], 12)));
  P.build(rig.b); K.build(); return { meshes: [], base: [0, 0.2, 0], tip: [0, 0.98, 0.02], update() {}, reset() {} };
}
export default { id: 'muren', name: '木人', title: '範本', seal: '木', weapon: '雙刀', type: '力', desc: '新角色範本：獨立骨架、雙刀、附加尾骨、三段普攻與兩招蓄力。', stats: { hp: 1000, musou: 300, run: 6.6, jump: 8.2 }, strings: { normal: ['N1', 'N2', 'N3'], charge: ['C1', 'C2'] }, trailColor: '#ffb050', skeleton, stance, moves, lines: { start: ['……（敲木頭聲）'] }, buildModel };
