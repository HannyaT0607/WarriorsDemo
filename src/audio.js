// 全程 WebAudio 合成，無音檔。
export class Audio {
  constructor() { this.vol = 0.6; this.last = {}; }
  init() { if (this.c) return this.c.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (this.c = new C()); this.out = c.createGain(); this.out.gain.value = this.vol; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 6; this.out.connect(k).connect(c.destination); const b = (this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  noise(t, d, f0, f1, q, g, type = 'bandpass') { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + d * 0.25); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(a).connect(this.out); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02); }
  tone(t, d, f0, f1, g, type = 'sine') { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(this.out); o.start(t); o.stop(t + d + 0.02); }
  play(n, p = 1) {
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime; if (t - (this.last[n] || 0) < 0.035) return; this.last[n] = t; const r = 0.92 + Math.random() * 0.16;
    if (n === 'swing') this.noise(t, 0.2, 700 * r, 2600 * r, 1.4, 0.5);
    else if (n === 'heavy') { this.noise(t, 0.32, 380 * r, 1900 * r, 1.1, 0.85); this.tone(t, 0.25, 190, 70, 0.22); }
    else if (n === 'hit') { const g = Math.min(1, 0.4 + p * 0.07); this.noise(t, 0.09, 3200 * r, 600, 0.8, 0.8 * g); this.tone(t, 0.13, 210 * r, 55, 0.75 * g); this.tone(t, 0.16, 2300 * r, 1500, 0.07 * g, 'triangle'); }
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
