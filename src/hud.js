const $ = (i) => document.getElementById(i);
export class HUD {
  constructor(game) {
    this.g = game; const c = game.char; this.el = $('hud'); $('cTitle').textContent = c.title; $('cName').textContent = c.name; $('cType').textContent = c.type; $('tName').textContent = `${c.title}・${c.name}`; $('tDesc').textContent = c.desc;
    const S = c.strings, rows = [...S.charge, S.dash, S.air, S.airCharge, S.musou?.[1]].filter(Boolean);
    $('moves').tBodies[0].innerHTML = rows.map((id) => { const m = c.moves[id]; return `<tr><td>${m.input}</td><td>${m.name}</td><td>${m.note || ''}</td></tr>`; }).join('');
    this.brew(null); this.map = $('map').getContext('2d'); this.ko = 0; this.hits = 0; this.hitT = 0; this.mvT = 0; this.mt = 0; this.chain = [];
  }
  pop(e) { const b = e.querySelector('b'); b.getAnimations().forEach((a) => a.cancel()); b.animate([{ transform: 'scale(1.35)', color: '#ffd777' }, { transform: 'none' }], { duration: 140 }); }
  addHits(n) { this.hits += n; this.hitT = 2.2; $('hitN').textContent = this.hits; $('hits').classList.add('on'); this.pop($('hits')); }
  addKO(e) {
    this.ko++; $('koN').textContent = this.ko; this.pop($('ko')); if (this.ko === 100 || this.ko === 500) this.g.voice?.say('ko' + this.ko);
    if (e.officer) { this.banner('敵將　擊破'); this.g.voice?.say('officer'); } else if (this.ko % 100 === 0) this.banner(`${this.ko >= 1000 ? '一騎當千' : ['', '百', '二百', '三百', '四百', '五百', '六百', '七百', '八百', '九百'][this.ko / 100] + '人斬'}`);
  }
  banner(t) { const b = $('banner'); b.textContent = t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); this.g.audio.play('gong'); }
  toast(t) { const b = $('toast'); b.textContent = t; b.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => b.classList.remove('on'), 1100); }
  move(m) {
    if (this.lastM === m && m.loop) return; this.lastM = m; const S = this.g.char.strings; if (m.id === S.normal[0] || !S.normal.includes(m.id) && !S.charge.includes(m.id)) this.chain = []; if (S.charge.includes(m.id) && !S.normal.includes(this.prev)) this.chain = [];
    this.prev = m.id; this.chain.push(m.id); $('chain').innerHTML = this.chain.map((x) => `<i class="${x[0] === 'N' ? '' : 'c'}">${x}</i>`).join(''); $('mvN').textContent = m.name; $('mvI').textContent = m.input; $('mv').classList.add('on'); this.mvT = 1.6;
  }
  brew(L) { const e = $('brew'), B = this.g.char.brews; if (!B) return; e.hidden = false; e.classList.toggle('on', !!L); e.style.setProperty('--c', L ? B[L.k].color : '#6a6058'); e.innerHTML = `<i></i><span>${L ? '灌注　' + B[L.k].name : '空瓶'}</span>` + [1, 2, 3].map((n) => `<b class="${L && L.lv >= n ? 'on' : ''}"></b>`).join(''); }
  boss(e) { this.b = e; this.bT = 4; $('bossN').textContent = e.name; $('boss').classList.add('on'); }
  update(dt) {
    const f = this.g.fighter, st = this.g.char.stats;
    if (this.hitT > 0 && (this.hitT -= dt) <= 0) { $('hits').classList.remove('on'); this.hits = 0; }
    if (this.mvT > 0 && !f.move && (this.mvT -= dt) <= 0) { $('mv').classList.remove('on'); this.chain = []; this.prev = this.lastM = null; }
    if (this.b) { $('bossH').style.transform = `scaleX(${Math.max(0, this.b.hp / this.b.max)})`; if ((this.bT -= dt) <= 0) { $('boss').classList.remove('on'); this.b = null; } }
    $('hp').style.transform = `scaleX(${f.hp / st.hp})`; $('mu').style.transform = `scaleX(${f.musou / st.musou})`; $('muBar').classList.toggle('full', f.musou >= st.musou - 0.5);
    if ((this.mt -= dt) <= 0) { this.mt = 0.06; this.drawMap(f); }
  }
  drawMap(f) {
    const g = this.map, W = 320, R = 34, k = W / 2 / R; g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(160, 160, 158, 0, 7); g.clip(); g.translate(160, 160); g.rotate(this.g.cam.yaw + Math.PI); g.scale(1, 1);
    const X = (x) => (x - f.pos.x) * k, Z = (z) => (z - f.pos.z) * k; // 地圖上方＝鏡頭前方
    g.strokeStyle = 'rgba(227,176,75,.55)'; g.lineWidth = 3; for (const r of [20, 60]) { g.beginPath(); g.arc(X(0), Z(0), r * k, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(179,171,163,.55)'; for (const [x, z, r] of this.g.world.col) { g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); }
    for (const e of this.g.crowd.u) { if (e.st === 6) continue; g.fillStyle = e.officer ? '#ffd24a' : '#ff5a4a'; const s = e.officer ? 12 : 5; g.fillRect(X(e.x) - s / 2, Z(e.z) - s / 2, s, s); }
    g.rotate(-f.yaw); g.fillStyle = '#7fe0ff'; g.strokeStyle = '#0a1226'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 15); g.lineTo(10, -10); g.lineTo(0, -4); g.lineTo(-10, -10); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
