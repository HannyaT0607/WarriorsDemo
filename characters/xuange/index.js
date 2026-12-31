import { moves } from './moves.js';
import { buildModel } from './model.js';
import skeleton from './skeleton.js';
import stance from './stance.js';
import lines from './lines.js';
export default {
  id: 'xuange', name: '玄戈', title: '破軍星君', seal: '玄', weapon: '星戟「斗柄」', type: '技',
  desc: '傳統 N／C 技型的示範武將。六段普攻、六種蓄力，外加衝刺、空中與無雙亂舞。',
  stats: { hp: 1000, musou: 300, run: 7.6, jump: 8.8 },
  strings: { normal: ['N1', 'N2', 'N3', 'N4', 'N5', 'N6'], charge: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'], dash: 'DA', air: 'JA', airCharge: 'JC', musou: ['MS', 'ML', 'MF'] },
  trailColor: '#3fa8ff', skeleton, stance, moves, lines, buildModel,
};
