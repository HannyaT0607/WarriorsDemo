// 鍵鼠輸入：事件進 buffer，讓連段手感寬鬆（無雙系列的預輸入）。
const MAP = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge',
  KeyF: 'musou', KeyL: 'musou', KeyJ: 'attack', KeyK: 'charge', KeyQ: 'guard', KeyC: 'camReset', KeyR: 'reset', KeyH: 'hud', Tab: 'lab', KeyP: 'pause', KeyV: 'view', KeyO: 'step', BracketLeft: 'fewer', BracketRight: 'more',
  ArrowLeft: 'camL', ArrowRight: 'camR', ArrowUp: 'camU', ArrowDown: 'camD',
  Digit1: 'C1', Digit2: 'C2', Digit3: 'C3', Digit4: 'C4', Digit5: 'C5', Digit6: 'C6',
};
export class Input {
  constructor(el) {
    this.held = {}; this.queue = []; this.dx = this.dy = this.wheel = 0; this.enabled = false; this.sens = 1; this.invert = false; this.onPress = () => {};
    addEventListener('keydown', (e) => {
      const a = MAP[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.code !== 'Tab') return;
      if (this.enabled || a === 'lab') e.preventDefault();
      if (!e.repeat) this.press(a); this.held[a] = true;
    });
    addEventListener('keyup', (e) => { const a = MAP[e.code]; if (a) this.held[a] = false; });
    addEventListener('blur', () => { this.held = {}; });
    el.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (!document.pointerLockElement) this.lock(el);
      const a = ['attack', 'camReset', 'charge'][e.button]; if (a) { e.preventDefault(); this.press(a); }
    });
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    addEventListener('mousemove', (e) => { if (this.enabled && document.pointerLockElement) { this.dx += Math.max(-200, Math.min(200, e.movementX)); this.dy += Math.max(-200, Math.min(200, e.movementY)); } });
    el.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
  }
  lock(el) { try { const p = el.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* 內嵌環境可能不允許 */ } }
  press(a) { this.onPress(a); if (this.enabled) { this.queue.push({ a, t: 0.34 }); if (this.queue.length > 4) this.queue.shift(); } }
  tick(dt) { for (const q of this.queue) q.t -= dt; this.queue = this.queue.filter((q) => q.t > 0); }
  peek(...a) { return this.queue.find((q) => a.includes(q.a)); }
  take(...a) { const i = this.queue.findIndex((q) => a.includes(q.a)); return i < 0 ? null : this.queue.splice(i, 1)[0].a; }
  stick(camYaw, out) { // 螢幕方向 → 世界方向
    const h = this.held, f = (h.up ? 1 : 0) - (h.down ? 1 : 0), r = (h.right ? 1 : 0) - (h.left ? 1 : 0);
    if (!f && !r) return null;
    const s = Math.sin(camYaw), c = Math.cos(camYaw), l = Math.hypot(f, r);
    out.x = (s * f - c * r) / l; out.z = (c * f + s * r) / l; return out;
  }
}
