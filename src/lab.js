// 動作實驗室：影格資料、判定顯示、慢動作／逐格、即時調參與匯出。
import * as THREE from 'three';
const SL = [['speed', '動作速度', 0.4, 2], ['range', '判定範圍', 0.5, 2], ['dmg', '傷害', 0, 3], ['stop', '頓幀', 0, 3], ['kb', '擊退', 0, 3], ['up', '浮空', 0, 2]];
export class Lab {
  constructor(game) {
    this.g = game; this.el = document.getElementById('lab'); this.boxes = []; this.sel = null; this.follow = true; const M = game.char.moves;
    this.el.innerHTML = `<h2>動作實驗室</h2><div class="r" style="margin-top:8px"><button data-a="pause">暫停 P</button><button data-a="step">逐格 O</button>${[1, 0.5, 0.25, 0.1].map((v) => `<button data-v="${v}" class="${v === 1 ? 'on' : ''}">${v}×</button>`).join('')}</div>
    <h3>招式（點擊直接施放）</h3><div class="g">${Object.keys(M).map((k) => `<button data-m="${k}">${k}</button>`).join('')}</div>
    <h3 id="lN"></h3><div class="tl" id="lT"></div><div class="leg"><span><b style="background:#e5484d"></b>攻擊判定</span><span><b style="background:#4aa564"></b>可接招</span><span><b style="background:#3f86d8"></b>可閃避</span></div><dl id="lD"></dl>
    <h3>即時調參</h3>${SL.map(([k, n, a, b]) => `<label class="s">${n}<input type="range" data-s="${k}" min="${a}" max="${b}" step="0.05"><output></output></label>`).join('')}
    <div class="r" style="margin-top:8px"><button data-a="reset">還原此招</button><button data-a="export">匯出調參 JSON</button></div>
    <h3>場地</h3><div class="r"><label><input type="checkbox" data-o="boxes">顯示判定</label><label><input type="checkbox" data-o="immortal">雜兵不死</label><label><input type="checkbox" data-o="infMusou">無限無雙</label><label><input type="checkbox" data-o="repeat">重複施放</label></div>
    <label class="s" style="margin-top:6px">雜兵數<input type="range" data-n min="0" max="300" step="10"><output></output></label>`;
    const q = (s) => this.el.querySelector(s), all = (s) => [...this.el.querySelectorAll(s)]; this.q = q; this.all = all;
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.m) { this.select(d.m); this.play(d.m); } if (d.v) { game.opt.speed = +d.v; all('[data-v]').forEach((x) => x.classList.toggle('on', x === b)); }
      if (d.a === 'pause') this.pause(); if (d.a === 'step') this.stepOne(); if (d.a === 'reset') { const t = M[this.sel]?.tune || {}; for (const k in t) t[k] = 1; this.select(this.sel); }
      if (d.a === 'export') this.export(); b.blur();
    });
    this.el.addEventListener('input', (e) => { const d = e.target.dataset; if (d.s) { if (this.sel) M[this.sel].tune[d.s] = +e.target.value; e.target.nextElementSibling.textContent = (+e.target.value).toFixed(2); this.stats(); } if (d.o) { game.opt[d.o] = e.target.checked; } if ('n' in d) { game.setTroops(+e.target.value); e.target.nextElementSibling.textContent = e.target.value; } });
    this.mat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.32, depthWrite: false, side: 2 }); this.line = new THREE.LineBasicMaterial({ color: '#ffd0b0' }); this.select(Object.keys(M)[0]);
  }
  toggle() { this.el.hidden = !this.el.hidden; if (!this.el.hidden) { document.exitPointerLock?.(); const n = this.q('[data-n]'); n.value = this.g.crowd.count; n.nextElementSibling.textContent = this.g.crowd.count; } }
  pause() { this.g.opt.paused = !this.g.opt.paused; this.q('[data-a=pause]').classList.toggle('on', this.g.opt.paused); }
  stepOne() { if (!this.g.opt.paused) this.pause(); this.g.stepReq = 1; }
  play(id) { const f = this.g.fighter, m = f.char.moves[id]; this.rep = id; if (m.air) { f.y = Math.max(f.y, 1.8); f.grounded = false; f.air = 0; } else { f.y = 0; f.grounded = true; } f.n = f.char.strings.normal.indexOf(id) + 1; f.start(id); }
  select(id) { this.sel = id; if (!id) { this.q('#lN').textContent = '這個角色還沒有招式'; return; } const m = this.g.char.moves[id]; this.all('[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === id)); this.q('#lN').textContent = `${id}　${m.name}（${m.input}）`; for (const [k] of SL) { const i = this.q(`[data-s=${k}]`); i.value = m.tune[k]; i.nextElementSibling.textContent = m.tune[k].toFixed(2); } this.stats(); }
  stats() {
    if (!this.sel) return;
    const m = this.g.char.moves[this.sel], u = m.tune, P = (v) => (100 * v) / m.total, h = m.view, a = h.length ? h[0].f[0] : 0, z = h.length ? Math.max(...h.map((x) => x.f[1])) : 0;
    this.q('#lT').innerHTML = h.map((x) => `<i style="left:${P(x.f[0])}%;width:${P(x.f[1] - x.f[0])}%"></i>`).join('') + (m.chain < m.total ? `<i class="ch" style="left:${P(m.chain)}%;right:0"></i>` : '') + (m.dodge < m.total ? `<i class="dg" style="left:${P(m.dodge)}%;right:0"></i>` : '') + '<u></u>';
    const fr = (v) => Math.round(v / u.speed), n = h.reduce((s, x) => s + (x.every ? Math.ceil((x.f[1] - x.f[0]) / x.every) : 1), 0), dm = h.reduce((s, x) => s + x.dmg * (x.every ? Math.ceil((x.f[1] - x.f[0]) / x.every) : 1), 0) * u.dmg;
    this.q('#lD').innerHTML = [['發生', fr(a)], ['持續', fr(z - a)], ['收招', fr(m.total - z)], ['全體', fr(m.total)], ['段數', n], ['總傷害', Math.round(dm)], ['取消', m.chain < m.total ? fr(m.chain) : '無'], ['反應', { flinch: '硬直', blow: '擊飛', launch: '浮空', stun: '暈眩', juggle: '追擊' }[h.at(-1)?.react] || '無']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  export() {
    const o = {}, M = this.g.char.moves; for (const k in M) { const u = M[k].tune; if (Object.values(u).some((v) => v !== 1)) o[k] = { ...u }; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ character: this.g.char.id, tune: o }, null, 2)], { type: 'application/json' })); a.download = `${this.g.char.id}-tune.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
    this.g.hud.toast(Object.keys(o).length ? `已匯出 ${Object.keys(o).length} 招的調整` : '目前沒有調整過的招式');
  }
  onMove(m) { if (!this.el.hidden) this.select(m.id); }
  onHitbox(h, L, f, m) {
    if (!this.g.opt.boxes) return; const r = m.tune.range; let g;
    if (h.shape === 'box') g = new THREE.PlaneGeometry(h.wid * r, h.len * r).rotateX(-Math.PI / 2).translate(0, 0, (h.len * r) / 2);
    else { const a = h.shape === 'circle' ? Math.PI * 2 : (h.arc * Math.PI) / 180; g = new THREE.CircleGeometry(h.r * r, 48, -Math.PI / 2 - a / 2, a).rotateX(-Math.PI / 2); }
    const o = new THREE.Group(); o.add(new THREE.Mesh(g, this.mat), new THREE.LineSegments(new THREE.EdgesGeometry(g), this.line)); o.renderOrder = 9; this.g.scene.add(o); this.boxes.push({ o, h, L, f, m, beat: L.beat });
  }
  ringAt(x, z, r) { const g = new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), o = new THREE.Mesh(g, this.mat); o.position.set(x, 0.06, z); o.renderOrder = 9; this.g.scene.add(o); setTimeout(() => { this.g.scene.remove(o); g.dispose(); }, 180); }
  update() {
    const f = this.g.fighter; if (!this.el.hidden && f.move) { const u = this.q('#lT u'); if (u && f.move.id === this.sel) u.style.left = Math.min(100, (100 * f.t) / f.move.total) + '%'; }
    if (this.g.opt.repeat && this.rep && !f.move && f.grounded && f.idleT > (this.nx || 0)) { this.nx = f.idleT + 0.5; if (f.state === 'idle') this.play(this.rep); }
    this.boxes = this.boxes.filter((b) => {
      const { h, L } = b, live = f.move === b.m && f.t < h.f[1] && f.live.get(b.m.hits.indexOf(h)) === L; if (!live) { this.g.scene.remove(b.o); b.o.traverse((x) => x.geometry?.dispose()); return false; }
      const o = h.world ? L : { x: f.pos.x, z: f.pos.z, yaw: f.yaw }, d = (h.z || 0) + (h.fly ? ((f.t - h.f[0]) / 60) * h.fly : 0); b.o.position.set(o.x + Math.sin(o.yaw) * d, 0.06, o.z + Math.cos(o.yaw) * d); b.o.rotation.y = o.yaw; return true;
    });
  }
}
