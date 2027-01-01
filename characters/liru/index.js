// 李儒 ── 毒士。以燒瓶投擲為主，C2–C6 灌注藥劑，C1 擲出灌注瓶。
import { moves } from './moves.js';
import { brews, FX } from './brews.js';
import { buildModel } from './model.js';
import skeleton from './skeleton.js';
import stance from './stance.js';
import lines from './lines.js';
export default {
  id: 'liru', name: '李儒', title: '鴆酒狂儒', seal: '儒', weapon: '煉藥燒瓶', type: '技',
  desc: 'C2–C6 出招時把藥灌進燒瓶，再用 C1 擲出引爆。同一種藥最多疊三層濃度；空瓶擲不出東西。',
  stats: { hp: 820, musou: 300, run: 7.2, jump: 8.6 },
  strings: { normal: ['N1', 'N2', 'N3', 'N4', 'N5', 'N6'], charge: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'], dash: 'DA', air: 'JA', airCharge: 'JC', musou: ['MS', 'ML', 'MF'] },
  trailColor: '#a060ff', skeleton, stance, moves, lines, brews, fxPool: FX, buildModel,
};
