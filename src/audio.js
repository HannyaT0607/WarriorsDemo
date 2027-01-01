// 打擊聲的四層：刀刃切入的瞬音、厚實的低頻衝擊、陶土碎裂、零星碎片。全部是噪音與低頻，沒有會「唱歌」的音高。
export function hitWave(sr, seed, heavy) {
  let q = seed * 7919 + 13; const R = () => ((q = (q * 16807) % 2147483647) / 2147483647) * 2 - 1, N = Math.floor(sr * (heavy ? 0.42 : 0.26)), o = new Float32Array(N), E = Math.exp;
  const v = 1 + R() * 0.12, grains = Array.from({ length: heavy ? 9 : 5 }, () => [0.018 + Math.abs(R()) * (heavy ? 0.2 : 0.11), 0.25 + Math.abs(R()) * 0.5, 900 + Math.abs(R()) * 1500]);
  let ph = 0, l1 = 0, l2 = 0, h1 = 0, b1 = 0, b2 = 0, g1 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / sr, w = R(); ph += (6.2832 * (heavy ? 58 + 130 * E(-t * 30) : 88 + 170 * E(-t * 42)) * v) / sr;
    const thump = Math.sin(ph) * E(-t * (heavy ? 11 : 21)) * (heavy ? 0.8 : 0.5);
    const k = 1 - E((-6.2832 * (heavy ? 1500 : 2100) * (0.35 + 0.65 * E(-t * 26))) / sr); l1 += k * (w - l1); l2 += k * (l1 - l2); const body = l2 * E(-t * (heavy ? 19 : 32)) * 4.2; // 碎裂
    h1 += 0.55 * (w - h1); const snap = (w - h1) * E(-t * 300) * 1.3; // 瞬音
    b1 += 0.42 * (w - b1); b2 += 0.16 * (b1 - b2); const cut = (b1 - b2) * E(-t * 48) * 1.7; // 刃過
    let gr = 0; for (const [s, a, f] of grains) if (t > s && t < s + 0.03) { const e = E(-(t - s) * 210) * a; gr += e; } g1 += 0.24 * (w - g1); const chips = g1 * gr * 0.75;
    o[i] = Math.tanh((thump + body + snap + cut + chips) * 1.25) * Math.min(1, t * 2500) * Math.min(1, (N - i) / (sr * 0.02));
  }
  let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); for (let i = 0; i < N; i++) o[i] *= 0.92 / m; return o;
}

// 全程 WebAudio 合成，無音檔。
export class Audio {
  constructor() { this.vol = 0.6; this.last = {}; }
  init() { if (this.c) return this.c.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (this.c = new C()); this.out = c.createGain(); this.out.gain.value = this.vol; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 6; this.out.connect(k).connect(c.destination); const b = (this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.hits = { light: [0, 1, 2, 3, 4].map((i) => this.buf(hitWave(c.sampleRate, i, false))), heavy: [0, 1, 2].map((i) => this.buf(hitWave(c.sampleRate, i + 9, true))) }; this.hi = 0; }
  buf(w) { const b = this.c.createBuffer(1, w.length, this.c.sampleRate); b.getChannelData(0).set(w); return b; }
  // 命中：預先合成好的打擊聲輪流播放，音高微調避免機關槍感；人數越多越厚實
  hit(n, heavy) {
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime; if (t - (this.last.hit || 0) < 0.045) return; this.last.hit = t;
    const one = (l, v, r, d = 0) => { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = l[this.hi++ % l.length]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(this.out); s.start(t + d); };
    one(heavy ? this.hits.heavy : this.hits.light, heavy ? 0.95 : 0.7, 0.94 + Math.random() * 0.12); if (n > 5) one(this.hits.light, 0.32, 0.86 + Math.random() * 0.1, 0.022); if (n > 14) one(this.hits.light, 0.24, 1.05, 0.05);
  }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  noise(t, d, f0, f1, q, g, type = 'bandpass') { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + d * 0.25); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(a).connect(this.out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02); }
  tone(t, d, f0, f1, g, type = 'sine') { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(this.out); o.start(t); o.stop(t + d + 0.02); }
  play(n, p = 1) {
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime; if (t - (this.last[n] || 0) < 0.035) return; this.last[n] = t; const r = 0.92 + Math.random() * 0.16;
    if (n === 'swing') this.noise(t, 0.2, 700 * r, 2600 * r, 1.4, 0.5);
    else if (n === 'heavy') { this.noise(t, 0.32, 380 * r, 1900 * r, 1.1, 0.85); this.tone(t, 0.25, 190, 70, 0.22); }
    else if (n === 'toss') this.noise(t, 0.16, 600 * r, 1700 * r, 1.6, 0.3);
    else if (n === 'glass') { this.noise(t, 0.05, 5200 * r, 7800, 0.8, 0.5, 'highpass'); [0.02, 0.05, 0.085, 0.13].forEach((d, i) => this.noise(t + d, 0.05, (4200 + i * 900) * r, 6400, 9, 0.35)); this.tone(t, 0.16, 150, 60, 0.4); }
    else if (n === 'fire') { this.tone(t, 0.45, 110, 34, 0.8); this.noise(t, 0.7, 1400, 180, 0.5, 0.75, 'lowpass'); }
    else if (n === 'gas') this.noise(t, 0.9, 3200, 900, 0.7, 0.34);
    else if (n === 'ice') { [0, 0.03, 0.07, 0.12, 0.18].forEach((d, i) => this.noise(t + d, 0.06, (3000 + i * 1100) * r, 5200, 12, 0.5)); this.noise(t, 0.3, 2400, 500, 0.8, 0.4); }
    else if (n === 'dark') { this.tone(t, 1.0, 44, 130, 0.9); this.noise(t, 1.0, 160, 1100, 1.2, 0.5); }
    else if (n === 'fizz') { this.noise(t, 0.5, 2600, 700, 1.5, 0.28); this.tone(t, 0.25, 210, 90, 0.2, 'triangle'); }
    else if (n === 'boom') { this.tone(t, 0.7, 120, 28, 1.1); this.noise(t, 0.6, 900, 70, 0.5, 0.9, 'lowpass'); }
    else if (n === 'thunder') { this.noise(t, 0.35, 5200, 240, 0.4, 1.0, 'lowpass'); this.tone(t, 0.4, 90, 32, 0.8); }
    else if (n === 'charge') { this.tone(t, 0.3, 260, 780, 0.1, 'triangle'); this.noise(t, 0.3, 900, 4200, 3, 0.16); }
    else if (n === 'musou') { this.tone(t, 1.3, 70, 30, 1.2); this.noise(t, 1.1, 300, 5200, 0.7, 0.65); [392, 587, 784].forEach((f, i) => this.tone(t + i * 0.05, 1.2, f, f * 1.005, 0.1, 'sawtooth')); }
    else if (n === 'step') this.noise(t, 0.06, 420 * r, 160, 0.9, 0.22);
    else if (n === 'jump') this.noise(t, 0.16, 500, 1300, 1, 0.25);
    else if (n === 'dodge') this.noise(t, 0.2, 1500, 480, 1, 0.4);
    else if (n === 'gong') [146, 219, 311, 437].forEach((f, i) => this.tone(t, 2.4 - i * 0.4, f, f * 0.985, 0.24 / (i + 1)));
  }
}
