import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import createImpact from '../vendor/vfx/effects/screen/impact-frame.js';
import createSmear from '../vendor/vfx/effects/area/weapon-smear.js';
import { roster } from '../characters/index.js';
import { World } from './world.js';
import { Crowd } from './crowd.js';
import { Fighter } from './fighter.js';
import { MusouCam } from './camera.js';
import { Input } from './input.js';
import { VFX } from './vfx.js';
import { Particles } from './particles.js';
import { Audio } from './audio.js';
import { HUD } from './hud.js';
import { Lab } from './lab.js';
import { Voice } from './voice.js';
import { Shots } from './shots.js';

const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);

const g = (window.game = {
  scene, camera, renderer, detail: +(Q.get('detail') || 0.55), char: roster[Q.get('char')] || roster.xuange, freeze: 0, stop: 0, stepReq: 0, started: false,
  opt: { speed: 1, paused: false, boxes: false, immortal: false, infMusou: false, repeat: false },
  impact() { if ($('oF').checked) impactReq = true; },
  onHit(n, h, u, m) {
    if (h.stop) g.stop = Math.max(g.stop, (h.stop * u.stop) / 60); g.audio.hit(n, h.dmg > 33 || h.stop >= 5); g.hud.addHits(n); g.cam.shake(Math.min(0.3, 0.05 + n * 0.012));
    const f = g.fighter; if (!m.invincible) f.musou = Math.min(g.char.stats.musou, f.musou + Math.min(9, n * 1.1));
    if (h.quiet) return; if (g.char.brews) { const L = g.crowd.lastHit; for (let i = 0; i < Math.min(5, L.length); i++) { const e = L[i]; g.particles.hit(e.x, e.y + 1.1 * e.s, e.z, 0, 0, 4); } const o = L.find((e) => e.officer); if (o) g.hud.boss(o); return; } // 藥劑命中只噴火星，不出刀光
    const L = g.crowd.lastHit; for (let i = 0; i < Math.min(m.invincible ? 1 : 2, L.length); i++) { const e = L[(Math.random() * L.length) | 0]; g.vfx.hit(e.x, e.y + 1.1 * e.s, e.z, Math.random() * 6.28, h.dmg > 38 ? 0.62 : 0.42); }
    const o = L.find((e) => e.officer); if (o) g.hud.boss(o);
  },
  onKO(e) { g.hud.addKO(e); },
});
let impactReq = false;
document.fonts?.load('900 40px Musou'); document.fonts?.load('40px MusouBrush');
try { await Promise.race([document.fonts.load('900 40px Musou', '戰魂玄兵破鬼'), new Promise((r) => setTimeout(r, 2500))]); } catch { /* 用系統字體 */ }

g.audio = new Audio(); g.input = new Input(canvas); g.world = new World(scene, renderer); g.particles = new Particles(scene); g.vfx = new VFX(g);
g.cam = new MusouCam(camera, g.world.col); g.fighter = new Fighter(g.char, g); g.crowd = new Crowd(g); g.hud = new HUD(g); g.lab = new Lab(g); g.voice = new Voice(g); g.shots = new Shots(g);
const f = g.fighter;
// 刀光：直接綁在武器骨頭上
const smears = ['weapon', 'weapon2'].filter((n) => f.rig.b[n]).map((n) => { const s = createSmear({ color: g.char.trailColor || '#3fa8ff', size: 1, speed: 1.3 }); scene.add(s.group); s.group.traverse((o) => (o.frustumCulled = false)); s.attachWeapon(f.rig.b[n], { base: f.model.base, tip: f.model.tip }); return s; }); let smearOn = true;
// 衝擊幀：只在觸發的瞬間切到後製管線，平時零成本
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); const impact = createImpact({ sequence: [{ pose: 'silhouette', mode: 'inverted', durationMs: 50, intensity: 1 }, { pose: 'burst', mode: 'inverted', durationMs: 50, intensity: 1 }, { pose: 'detonate', mode: 'inverted', durationMs: 50, intensity: 1 }, { pose: 'shock', mode: 'monochrome', durationMs: 50, intensity: 1 }] }); composer.addPass(impact); composer.addPass(new OutputPass());
const mask = new THREE.WebGLRenderTarget(4, 4), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: 2, fog: false }); f.model.meshes.forEach((m) => m.layers.enable(1)); f.rig.root.traverse((m) => m.layers.enable(1)); impact.setSubjectMask(mask.texture);
function drawMask() { // 主角剪影
  const bg = scene.background, sh = renderer.shadowMap.autoUpdate, c = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), L = camera.layers.mask; scene.overrideMaterial = white; renderer.shadowMap.autoUpdate = false; camera.layers.set(1); renderer.setClearColor(0, 1); renderer.setRenderTarget(mask); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.setClearColor(c, al); camera.layers.mask = L; scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = sh; scene.background = bg;
}

let quality = +(Q.get('q') || 1.25), auto = !Q.has('q'), dyn = 1;
function resize() { const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio * Math.min(1, quality), quality) * dyn; renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); mask.setSize(Math.round(w * r), Math.round(h * r)); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const v = new THREE.Vector3();
function step(real) {
  const o = g.opt; let dt = real * o.speed; if (o.paused) { dt = g.stepReq ? 1 / 60 : 0; g.stepReq = 0; }
  if (g.view) { g.input.queue.length = 0; f.frozen = true; } else f.frozen = false; g.input.tick(o.paused ? 0 : real * Math.max(0.3, o.speed)); if (impactReq) { impactReq = false; v.set(f.pos.x, f.y + 1.2, f.pos.z).project(camera); impact.trigger({ x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5 }); }
  let sim = dt; if (g.stop > 0) { g.stop -= dt; sim = dt * 0.06; }
  if (sim > 0) {
    f.update(sim); const frozen = g.freeze > 0; if (frozen) g.freeze -= dt; $('vig').classList.toggle('freeze', frozen);
    g.crowd.update(frozen ? 0 : sim); g.particles.update(frozen ? sim * 0.1 : sim); g.shots.update(frozen ? sim * 0.1 : sim); g.vfx.update(g.stop > 0 ? dt * 0.35 : dt);
    const m = f.move, on = !!m && (m.trail ? f.t >= m.trail[0] && f.t <= m.trail[1] : false); for (const s of smears) { if (on !== smearOn) on ? s.reset() : s.stop(); s.update(sim, camera); } smearOn = on;
    impact.update(dt); g.lab.update();
  }
  g.world.update(dt, f.pos); if (g.view) g.cam.gallery(real, g.input, f); else { g.cam.update(real, g.input, f); g.crowd.write(); } g.hud.update(dt); g.voice.update(dt);
}
let odd = 0; renderer.shadowMap.autoUpdate = false; // 陰影隔格更新
function draw() { renderer.shadowMap.needsUpdate = g.view || (odd ^= 1) === 1; if (impact.active) { drawMask(); composer.render(0); } else renderer.render(scene, camera); }
g.step = step; g.draw = draw;

g.input.onPress = (a) => {
  if (a === 'lab' && g.started) g.lab.toggle(); if (!g.started) return;
  if (a === 'fewer' || a === 'more') g.setTroops(g.crowd.count + (a === 'more' ? 10 : -10), true); if (a === 'view') setView(!g.view); if (a === 'camReset') g.cam.reset(f.yaw); if (a === 'reset') { g.crowd.resetAll(); g.shots.reset(); f.load = null; g.hud.brew(null); f.pos.set(0, 0, 0); f.musou = g.char.stats.musou; } if (a === 'hud') $('hud').hidden = !$('hud').hidden; if (a === 'pause') g.lab.pause(); if (a === 'step') g.lab.stepOne();
};

function setView(v) { g.view = v; $('hud').style.visibility = v ? 'hidden' : ''; $('vig').hidden = v; g.crowd.setVisible(!v); if (v) { f.move && f.end(); g.cam.openGallery(f); } }
g.setView = setView;
// ── 載入：建立特效池並預編譯 shader
const prog = (p, t) => { $('goB').style.transform = `scaleX(${p})`; if (t) $('goT').textContent = t; };
// 小兵數量：標題滑桿、遊戲中 [ ]、動作實驗室三處共用，會記住上次的選擇
g.setTroops = (n, say) => { n = Math.max(0, Math.min(300, Math.round(n))); g.crowd.setCount(n); $('oN').value = n; $('oNo').textContent = n; try { localStorage.setItem('troops', n); } catch { /* 隱私模式 */ } if (say) g.hud.toast(`小兵數量　${n}`); };
{ let n = Q.get('n'); if (n === null) try { n = localStorage.getItem('troops'); } catch { /* 隱私模式 */ } n = n === null || n === '' || isNaN(+n) ? 90 : +n; g.crowd.setCount(n); $('oN').value = n; $('oNo').textContent = n; }
f.update(1 / 60); g.crowd.update(0); g.world.update(0, f.pos); g.cam.update(0.016, g.input, f); draw();
await g.vfx.preload(g.char, (p) => prog(p * 0.5, '載入特效'));
if (!Q.has('nowarm')) { await g.vfx.warm(renderer, camera, (p) => prog(0.5 + p * 0.45, '預熱著色器')); impact.trigger({ x: 0.5, y: 0.5 }); drawMask(); composer.render(0); impact.reset(); }
portrait(); prog(1, '出陣'); $('go').disabled = false;

function portrait() { // 頭像直接拍模型
  const w = 512, rt = new THREE.WebGLRenderTarget(w, w, { samples: 4, colorSpace: THREE.SRGBColorSpace }), c = new THREE.PerspectiveCamera(24, 1, 0.05, 20), ry = f.rig.root.rotation.y; for (let i = 0; i < 40; i++) f.update(1 / 60);
  const hd = f.rig.b.head, p = new THREE.Vector3(0, 0.13, 0).applyMatrix4(hd.matrixWorld), q = hd.getWorldQuaternion(new THREE.Quaternion()), d = new THREE.Vector3(0.42, 0.04, 1).normalize().applyQuaternion(q); c.position.copy(p).addScaledVector(d, 1.25); c.lookAt(p.x, p.y - 0.03, p.z);
  const fog = scene.fog; scene.fog = null; const keep = new Set([f.rig.root, ...f.model.meshes]), hide = scene.children.filter((o) => o.visible && !o.isLight && !keep.has(o)); hide.forEach((m) => (m.visible = false)); const L = new THREE.DirectionalLight('#fff0dc', 1.6); L.position.copy(c.position); L.target = hd; scene.add(L);
  renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, c); const b = new Uint8Array(w * w * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, w, b); renderer.setRenderTarget(null); scene.remove(L); hide.forEach((m) => (m.visible = true)); scene.fog = fog; f.rig.root.rotation.y = ry; rt.dispose();
  const x = $('face').getContext('2d'), im = x.createImageData(w, w); for (let y = 0; y < w; y++) im.data.set(b.subarray((w - 1 - y) * w * 4, (w - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); document.querySelector('#cut canvas').getContext('2d').drawImage($('face'), 0, 0);
}

// ── 標題畫面與選項
$('roster').innerHTML = '角色 ' + Object.values(roster).map((c) => `<a href="?char=${c.id}"${c === g.char ? ' aria-current="true"' : ''}>${c.name}</a>`).join('');
if (matchMedia('(prefers-reduced-motion:reduce)').matches) $('oF').checked = false;
$('oN').oninput = (e) => g.setTroops(+e.target.value); $('oS').oninput = (e) => (g.input.sens = +e.target.value); $('oV').oninput = (e) => g.audio.setVol(+e.target.value); $('oQ').onchange = (e) => { auto = e.target.value === 'auto'; quality = auto ? 1.25 : +e.target.value; dyn = 1; resize(); };
g.start = () => { g.audio.init(); g.audio.play('gong'); const first = !g.begun; g.begun = true; g.started = g.input.enabled = true; $('title').hidden = true; $('hud').hidden = false; canvas.focus(); g.input.lock(canvas); if (first) g.voice.say('start'); };
$('go').onclick = () => g.start();
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && g.started && g.lab.el.hidden) { g.input.enabled = g.started = false; g.input.held = {}; $('title').hidden = false; $('goT').textContent = '繼續'; } });

// ── 主迴圈
// 自動解析度：連續掉幀就降、穩定有餘裕才慢慢升，避免來回跳
const pace = { ms: 16, bad: 0, good: 0, cool: 0 };
function adapt(ms) {
  if (!auto || document.hidden || ms > 250) return; pace.ms += (ms - pace.ms) * 0.06; pace.cool -= ms; if (pace.cool > 0) return;
  if (pace.ms > 19.5) { pace.good = 0; if ((pace.bad += ms) > 700 && dyn > 0.55) { dyn = Math.max(0.55, dyn * (pace.ms > 28 ? 0.8 : 0.9)); pace.bad = 0; pace.cool = 1500; resize(); } }
  else { pace.bad = 0; if (pace.ms < 17.4 && (pace.good += ms) > 12000 && dyn < 1) { dyn = Math.min(1, dyn * 1.06); pace.good = 0; pace.cool = 3000; resize(); } }
}
g.perf = () => ({ fps: Math.round(1000 / pace.ms), scale: +dyn.toFixed(2) });
let last = performance.now(), intro = 0, fpsT = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); adapt(now - last); last = now; if ((fpsT += dt) > 0.5) { fpsT = 0; const show = Q.has('fps') || !g.lab.el.hidden, e = $('fps'); e.hidden = !show; if (show) e.textContent = `${Math.round(1000 / pace.ms)} FPS　解析度 ${Math.round(dyn * 100)}%`; } if (g.manual) return;
  if (!g.started) { intro += dt; g.world.update(dt, f.pos); f.update(dt); g.crowd.update(dt); g.particles.update(dt); g.shots.update(dt); g.cam.yaw += dt * 0.08; g.cam.update(dt, g.input, f); g.crowd.write(); draw(); return; }
  step(dt); draw();
}
if (!Q.has('manual')) requestAnimationFrame(loop); else g.manual = true;
g.ready = true;
