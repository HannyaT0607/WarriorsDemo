// 預設站姿庫。角色的 stance.js 可以覆寫任何一個函式，沒覆寫就用這裡的。
// 每個函式回傳「姿勢片段」：只寫想改的欄位，其他沿用該角色的 base。
const S = Math.sin, TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, smooth = (x) => x * x * (3 - 2 * x);
// 跑步的腳步軌跡；stride 步幅、lift 抬腳高度
export function runFeet(ph, stride = 0.47, lift = 0.4, w = 0.1) {
  const foot = (p) => { p = ((p % 1) + 1) % 1; if (p < 0.36) { const k = p / 0.36; return [0, lerp(stride * 0.94, -stride * 1.06, k), k * k * 44 - 8 * (1 - k)]; } const k = (p - 0.36) / 0.64, e = smooth(k); return [S(Math.pow(k, 0.8) * Math.PI) * lift, lerp(-stride * 1.06, stride * 0.94, e), lerp(58, -12, e)]; };
  const L = foot(ph), R = foot(ph + 0.5); return { fl: [w, L[0], L[1], 4, L[2]], fr: [-w, R[0], R[1], -4, R[2]] };
}
export const defaultStance = {
  idle: (t) => ({ sp: [6 + S(t * 1.9) * 1.6, 0, 0] }),
  run(ph, lean) { const tw = Math.cos(ph * TAU), bob = Math.cos(ph * TAU * 2 - 1.2); return { hip: [0, -0.1 + bob * 0.035, 0.04], hr: [16, -tw * 10, 0], sp: [10, tw * 20 - 6, -lean * 10], hd: [-20, -tw * 9 + 6, 0], ...runFeet(ph) }; },
  dodge: (k) => ({ hip: [0, -0.26 - S(k * Math.PI) * 0.16, 0.1], hr: [30, 0, 0], sp: [22, 0, 0], hd: [-34, 0, 0], fl: [0.18, S(k * Math.PI) * 0.1, 0.5, 6, 0], fr: [-0.2, 0.08, -0.52, -20, 60] }),
  guard: (a) => ({ hip: [0, -0.16, 0], fl: [0.2, Math.max(0, a) * 0.08, 0.24, 8, 0], fr: [-0.22, Math.max(0, -a) * 0.08, -0.22, -40, 0] }),
  air: (v) => ({ hip: [0, 0, 0], sp: [8 - v * 14, 0, 0], fl: [0.14, 0.34 + v * 0.1, 0.2, 6, 20 + v * 24], fr: [-0.16, 0.2 - v * 0.08, -0.24, -10, 60] }),
};
