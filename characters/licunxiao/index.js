// 李存孝 ── 目前只有模型與站姿；招式等動作草稿到位後填進 moves（格式同 xuange/moves.js）
import { buildModel } from './model.js';
import skeleton from './skeleton.js';
import stance from './stance.js';
export default {
  id: 'licunxiao', name: '李存孝', title: '飛虎將', seal: '孝', weapon: '獸首勾刃斧', type: '力',
  desc: '模型與站姿預覽，招式尚未設定。可移動、跳躍、閃避，按 V 進入角色鑑賞。',
  stats: { hp: 1100, musou: 300, run: 7.4, jump: 8.6 },
  strings: { normal: [], charge: [] }, trailColor: '#ff4a2a',
  skeleton, stance, moves: {}, lines: {}, buildModel,
};
