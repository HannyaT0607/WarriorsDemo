// 藥劑表。hit：瓶子炸開的當下；burst：視覺與後續效果。R 是已含濃度加成的半徑，lv 是濃度 1–3。
// 想改某種藥的表現，只改這裡；想加新藥，新增一筆再用 infuse: [影格, '新藥'] 灌注。
const fx = (S, id, opts, x, z, o = {}) => S.g.vfx.spawn({ id, opts, ...o }, null, { x, y: o.y || 0, z }, 0);
export const FX = { // 會用到的特效庫款式（載入時預先建立）
  boom: { n: 3, id: 'fire-explosion', opts: { size: 1, density: 0.35 } }, burn: { id: 'burning-ground', opts: { density: 0.4 } }, venom: { id: 'venom-pool', opts: { density: 0.35, color: '#9fd84a' } },
  ice: { n: 6, id: 'ice-shatter', opts: { density: 0.5 } }, frost: { id: 'frost-field', opts: { density: 0.3 } }, bolt: { id: 'thunder-strike', opts: { color: '#c9a2ff', density: 0.4 } }, wave: { id: 'shockwave', opts: { density: 0.3, color: '#b06cff' } },
};
const play = (S, k, x, z, o) => fx(S, FX[k].id, FX[k].opts, x, z, o);
export const brews = {
  n: { // 普攻用的無名藥：小範圍紫煙爆
    name: '無名', color: '#a45cff', hit: { r: 1.55, dmg: 22, react: 'flinch', kb: 2, stop: 1 },
    burst(S, x, z, R) { S.flash(x, 0.7, z, '#c48cff', 0.8); S.cloud(x, 0.35, z, ['#8a45d8', '#5a2a94', '#2e1746'], 9, R * 0.8, { m: 0.55, up: 1.3 }); S.stains.add(x, z, R * 0.8, '#3a1c58', 1.6, 0.4, 0.5); },
  },
  fire: { // 焚：大爆炸＋持續燃燒的地面，擊飛並點燃
    name: '焚', color: '#ff6a1e', sfx: 'fire', hit: { r: 2.7, dmg: 52, react: 'blow', kb: 7, up: 6.5, stop: 5, status: 'burn', dur: 3 },
    burst(S, x, z, R, lv, m) {
      S.flash(x, 0.9, z, '#ffb060', 1.6); play(S, 'boom', x, z, { scale: R * 0.36, life: 0.62 }); play(S, 'burn', x, z, { scale: R * 0.72, life: 2.2 + lv * 0.5 }); S.cloud(x, 0.5, z, ['#ffa030', '#f0560e', '#c02c08', '#4a2c20'], 22, R * 0.95, { add: 0.45, m: 0.95, up: 2.6 }); S.stains.add(x, z, R * 1.1, '#3a2414', 5, 0.1, 0.62); S.g.cam.shake(0.3 + lv * 0.08);
      S.zone({ x, z, r: R * 0.95, life: 2.2 + lv * 0.5, every: 0.4, m, hit: { dmg: 7, react: 'flinch', kb: 0.3, status: 'burn', dur: 2, quiet: 1 }, tick: (S, q) => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = Math.random() * q.r; S.puff({ x: x + Math.cos(a) * r, y: 0.4, z: z + Math.sin(a) * r, vy: 1.8, s: 0.35, grow: 0.7, m: 0.8, c: i ? '#3a2820' : '#ff7a24', al: 0.5, add: i ? 0 : 0.8, dr: 0.6 }); } } });
    },
  },
  venom: { // 鴆：毒霧長駐，暈眩＋中毒，毒死的會再傳染
    name: '鴆', color: '#8fe03a', sfx: 'gas', hit: { r: 2.9, dmg: 24, react: 'stun', kb: 0.4, stop: 3, status: 'venom', dur: 5, },
    burst(S, x, z, R, lv, m) {
      S.flash(x, 0.7, z, '#c8ff70', 1); play(S, 'venom', x, z, { scale: R * 0.8, life: 3.4 + lv * 0.6 }); S.cloud(x, 0.5, z, ['#8fd03a', '#4f8a24', '#274a1c', '#5a3a78'], 20, R, { m: 1.7, al: 0.6, up: 1, dr: 2.4 }); S.stains.add(x, z, R * 1.1, '#3f6a1c', 4.4, 0.9, 0.8);
      S.zone({ x, z, r: R, life: 3.4 + lv * 0.6, every: 0.45, m, hit: { dmg: 4, react: 'stun', dur: 1, kb: 0, status: 'venom', quiet: 1 }, tick: (S, q) => { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * q.r; S.puff({ x: x + Math.cos(a) * r, y: 0.35, z: z + Math.sin(a) * r, vy: 0.55, s: 0.5, grow: 0.5, m: 1.3, c: ['#86c838', '#4c8426', '#5c3c7c', '#9adf4a'][i], al: 0.42, dr: 0.8 }); } } });
    },
  },
  frost: { // 凝：瞬間冰封，冰解時碎裂再受一次傷
    name: '凝', color: '#7fdcff', sfx: 'ice', hit: { r: 3, dmg: 30, react: 'stun', dur: 2.4, kb: 0, stop: 6, status: 'ice' },
    burst(S, x, z, R, lv, m) {
      const T = 1.9 + lv * 0.3; S.flash(x, 0.6, z, '#d8f6ff', 1.4); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, r = i ? R * 0.55 : 0; play(S, 'ice', x + Math.cos(a) * r, z + Math.sin(a) * r, { scale: R * (i ? 0.75 : 1.15), life: 1.3 }); } play(S, 'frost', x, z, { scale: R * 0.8, life: T }); S.cloud(x, 0.25, z, ['#dff6ff', '#9fdcf0', '#6fb4d8'], 14, R, { m: 1.1, al: 0.45, up: 0.5 }); S.stains.add(x, z, R * 1.15, '#a8dcf0', T + 0.5, 0.5, 0.75);
      S.after(T, () => { S.g.audio.play('ice'); S.strike({ r: R * 1.1, dmg: 34 + lv * 10, react: 'blow', kb: 4, up: 5, stop: 4 }, x, z, 0, m); S.cloud(x, 0.6, z, ['#e8faff', '#8fd0ec'], 12, R, { m: 0.6, al: 0.6, up: 2 }); S.g.particles.shard(x, 0.6, z, 14, 6); });
    },
  },
  bolt: { // 霆：落雷＋向周圍連鎖電弧
    name: '霆', color: '#c9a2ff', sfx: 'thunder', hit: { r: 2.1, dmg: 46, react: 'launch', kb: 1.4, up: 9.5, stop: 6 },
    burst(S, x, z, R, lv, m) {
      S.flash(x, 1.2, z, '#e6d4ff', 1.9); play(S, 'bolt', x, z, { scale: 1.1 + lv * 0.15, life: 0.9 }); S.bolts.add([x, 11, z], [x, 0.1, z], '#d8bcff', 0.28); S.cloud(x, 0.3, z, ['#6a4aa8', '#2c2048'], 8, R, { m: 0.6 }); S.stains.add(x, z, R, '#1a1024', 3, 0.2, 0.8); S.g.cam.shake(0.4);
      for (let i = 0; i < 2; i++) S.after(0.08 + i * 0.05, () => S.chain(x, z, 4 + lv * 2, i ? '#9fc4ff' : '#d3b0ff', { dmg: 20, react: i ? 'stun' : 'flinch', dur: 1.4, kb: 1 }, m));
    },
  },
  soul: { // 噬：黑洞把人吸成一團再炸開
    name: '噬', color: '#d026ff', sfx: 'dark', hit: { r: 2.2, dmg: 16, react: 'flinch', kb: -2, stop: 3 },
    burst(S, x, z, R, lv, m) {
      const T = 1.2 + lv * 0.25, W = 4.6 + lv * 0.9; S.hole(x, z, 0.62 + lv * 0.14, T); S.stains.add(x, z, W * 0.7, '#24082e', T + 1.4, 0.9, 0.8);
      S.zone({ x, z, r: W, life: T, every: 0.12, m, hit: { dmg: 3, react: 'juggle', kb: -5.5, up: 2.6, quiet: 1 }, tick: (S, q) => { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = W * (0.5 + Math.random() * 0.5); S.puff({ x: x + Math.cos(a) * r, y: 0.3 + Math.random() * 1.8, z: z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.6 - Math.sin(a) * 2.4, vz: -Math.sin(a) * r * 2.6 + Math.cos(a) * 2.4, s: 0.34, grow: -0.5, m: 0.42, c: i % 2 ? '#a02ad8' : '#1c0826', al: 0.75, add: i % 2 ? 0.7 : 0, dr: 0 }); } },
        end: (S) => { S.g.audio.play('boom'); S.flash(x, 1.2, z, '#f0b0ff', 2.6); play(S, 'wave', x, z, { scale: 1.1 + lv * 0.2, life: 0.9 }); S.cloud(x, 1, z, ['#c030f0', '#6a1a90', '#1a0822'], 20, W * 0.7, { m: 0.9, add: 0.25, up: 1.8 }); S.strike({ r: W * 0.8, dmg: 62 + lv * 16, react: 'blow', kb: 10, up: 7, stop: 8 }, x, z, 0, m); S.g.cam.shake(0.6); } });
    },
  },
};
