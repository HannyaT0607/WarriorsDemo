// 台詞系統：字幕＋無雙切入。只處理時機、冷卻與優先度，內容在角色的 lines.js。
const TOP = new Set(['MS', 'MF', 'officer', 'ko100', 'ko500', 'start']);
export class Voice {
  constructor(game) { this.g = game; this.L = game.char.lines || {}; this.cd = 0; this.el = document.getElementById('say'); this.cut = document.getElementById('cut'); this.still = 0; }
  say(k) {
    const l = this.L[k]; if (!l || !this.g.started) return; const top = TOP.has(k); if ((this.cd > 0 && !top) || Math.random() > (this.L.chance?.[k] ?? 1)) return;
    const t = Array.isArray(l) ? l[(Math.random() * l.length) | 0] : l; this.cd = 3.5;
    if (k === this.g.char.strings.musou?.[0]) { this.cut.querySelector('p').textContent = t; this.cut.classList.remove('on'); void this.cut.offsetWidth; this.cut.classList.add('on'); this.el.classList.remove('on'); return; }
    this.el.innerHTML = '<b></b><span></span>'; this.el.firstChild.textContent = this.g.char.name; this.el.lastChild.textContent = t; this.el.classList.add('on'); this.t = 2.8;
  }
  update(dt) { this.cd -= dt; if (this.t > 0 && (this.t -= dt) <= 0) this.el.classList.remove('on'); this.still = this.g.fighter.state === 'idle' ? this.still + dt : 0; if (this.still > 14) { this.still = 0; this.say('idle'); } }
}
