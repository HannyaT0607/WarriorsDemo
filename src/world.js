// 場景：黃沙古戰場。陰天日光、塵霧、遠方仍有殘留的異界浮島。
import * as THREE from 'three';
import { loft, box, ball, cone, cyl, ring, at, merge, canvasTex, wire, beast, deform, setDetail } from './modelkit.js';
import { bake } from './look.js';
import * as WP from './worldpaint.js';
const PT = (k) => (PT[k] ||= WP[k]()), PA = (o, em = '0.16', ed = '0.8') => new THREE.MeshStandardMaterial({ roughness: 0.95, defines: { STANDARD: '', PAINTED: em, EDGE: ed }, ...o });
import { colossus } from './crowd.js';
let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rnd = (a, b) => a + R() * (b - a);
// 雜訊預先算成貼圖，畫面上只查表（原本每像素要跑五層運算，是掉幀主因之一）
const NOISE = `uniform sampler2D nT;float fbm(vec2 p){return texture2D(nT,p/8.).r;}float fbm2(vec2 p){return texture2D(nT,p/8.).g;}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
function noiseTex(n = 512) {
  const mk = (sd) => { const L = []; for (let o = 0, c = 8; o < 5; o++, c *= 2) { const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) { const x = Math.sin(i * 127.1 + sd * 311.7 + o * 74.7) * 43758.5453; g[i] = x - Math.floor(x); } L.push([c, g]); } return (u, v) => { let r = 0, a = 0.5; for (const [c, g] of L) { const x = u * c, y = v * c, i = x | 0, j = y | 0; let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const i1 = (i + 1) % c, j1 = (j + 1) % c, p = g[j * c + i], q = g[j * c + i1], w = g[j1 * c + i], z = g[j1 * c + i1]; r += a * (p + (q - p) * f + (w - p) * h + (p - q - w + z) * f * h); a *= 0.5; } return r; }; };
  const A = mk(1), B = mk(2), d = new Uint16Array(n * n * 4), H = THREE.DataUtils.toHalfFloat; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = H(A(x / n, y / n)); d[k + 1] = H(B(x / n, y / n)); d[k + 3] = H(1); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.col = []; this.time = { value: 0 }; this.nT = { value: noiseTex() }; setDetail(0.6);
    scene.fog = new THREE.Fog('#b9a98c', 24, 190);
    this.sky(); this.env(renderer); this.lights(); this.ground(); this.props(); this.relics(); this.islands(); this.grass(); this.air(); setDetail(1); this.bake(renderer);
  }
  sky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: this.time, nT: this.nT }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform float t;${NOISE}
      void main(){vec3 n=normalize(d);float h=n.y;
      vec3 c=mix(vec3(.80,.73,.60),vec3(.63,.66,.67),smoothstep(.0,.2,h));c=mix(c,vec3(.38,.47,.57),smoothstep(.14,.6,h));c=mix(c,vec3(.27,.32,.41),smoothstep(.5,1.,h));
      vec3 ax=normalize(vec3(.18,.5,1.));float ca=dot(n,ax);vec3 u=normalize(cross(ax,vec3(0,1,0))),v=cross(u,ax);vec2 q=vec2(dot(n,u),dot(n,v))/max(ca,.05);float r=length(q),a=atan(q.y,q.x),front=smoothstep(.05,.4,ca)*smoothstep(1.5,.3,r);
      vec2 p=n.xz/(abs(h)+.16);float w1=fbm(p*.55+vec2(t*.006,0.)),w2=fbm2(p*1.5+vec2(t*.01,3.));float sw=a+2.6*log(r+.08)+t*.02;float cl=fbm(vec2(cos(sw),sin(sw))*(r*1.8+.5));
      float cloud=mix(w1*.72+w2*.28,cl*.8+w2*.2,front*.75);float m=smoothstep(.40,.66,cloud),sh=smoothstep(.46,.8,cloud+w2*.12);
      vec3 cc=mix(vec3(.90,.85,.75),vec3(.47,.46,.47),sh);cc=mix(cc,vec3(.80,.73,.60),smoothstep(.22,.0,h)*.8);c=mix(c,cc,m*.88);
      float sun=max(0.,dot(n,normalize(vec3(-.62,.5,.42))));c+=vec3(.42,.34,.2)*pow(sun,14.)*.6+vec3(.5,.45,.3)*pow(sun,120.)*.5;
      c+=front*vec3(.30,.22,.16)*exp(-r*r*9.)*.7;c=mix(c,vec3(.70,.63,.51),smoothstep(0.02,-.12,h));gl_FragColor=vec4(c,1.);}` });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -10; this.scene.add(this.skyMesh);
  }
  env(renderer) {
    const s = new THREE.Scene(), b = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#6f6d69'); b('#fff0d4', 5, -8, 6, 5, 6, 5); b('#aebccb', 1.5, 7, 6, -7, 9, 6); b('#e6e6e2', 1.7, 0, 9, 0, 12, 12); b('#d8c6a4', 1.1, 0, 0.8, 10, 20, 1.6); b('#4d3d2c', 1, 0, -5, 0, 24, 24);
    const p = new THREE.PMREMGenerator(renderer); this.scene.environment = p.fromScene(s, 0.03).texture; this.scene.environmentIntensity = 0.72; p.dispose();
  }
  lights() {
    this.scene.add(new THREE.HemisphereLight('#c3ccd4', '#7d6850', 1.15));
    const s = (this.sun = new THREE.DirectionalLight('#fff0d2', 3.35)); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 70 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; this.scene.add(s, s.target); this.sunDir = new THREE.Vector3(-0.62, 0.72, 0.42).normalize();
  }
  ground() {
    const T = PT('dirt'); T.repeat.set(20, 20);
    const m = new THREE.MeshStandardMaterial({ map: T, roughness: 1, defines: { STANDARD: '', PAINTED: '0.14' } });
    m.onBeforeCompile = (s) => {
      s.uniforms.t = this.time; s.uniforms.nT = this.nT; s.uniforms.sT = { value: PT('slab') }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP;uniform float t;uniform sampler2D sT;${NOISE}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 w=wP.xz;float n=fbm(w*.07),n2=fbm(w*.31+4.);diffuseColor.rgb*=mix(vec3(.62,.56,.48),vec3(1.24,1.14,1.),n*1.6-.25+n2*.3);float ash=smoothstep(.52,.72,fbm2(w*.045+3.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.66,.44),ash*.75);
        float rr=length(w),pave=smoothstep(.03,-.03,rr-20.+(n2-.5)*7.);vec2 g=vec2(rr/1.5,(atan(w.y,w.x)/6.2832+.5)*floor(3.+floor(rr/1.5)*5.));float id=h2(floor(g));vec2 f=abs(fract(g)-.5);vec2 px=vec2(.035,.035*(3.+floor(rr/1.5)*5.)/(6.2832*max(rr,.6)));float gap=max(smoothstep(.5-px.x*1.2,.5-px.x*.2,f.x),smoothstep(.5-px.y*1.6-.004,.5-px.y*.3,f.y));
        float n3=fbm2(w*1.7);vec3 st=vec3(.20,.19,.165)*(.66+id*.5)*(.55+n2*.55+n3*.45);float lit=smoothstep(.40,.485,f.x)*step(fract(g.x),.5)+smoothstep(.36,.47,f.y)*step(fract(g.y),.5)*.7;float a0=id*6.28;vec3 tx=texture2D(sT,mat2(cos(a0),sin(a0),-sin(a0),cos(a0))*w*.21+id*3.).rgb;st*=(tx*2.5+.3);st*=1.+lit*.5*(1.-gap);st=mix(st,vec3(.075,.055,.036),gap*.95);float chip=smoothstep(.56,.66,fbm2(w*.9));st*=1.-chip*.32;pave*=step(.2,fract(id*7.7)+n*.5)*(1.-smoothstep(.50,.64,fbm2(w*.16+7.))*.85);diffuseColor.rgb=mix(diffuseColor.rgb,st,pave*.88);
        float ringA=smoothstep(.12,.04,abs(rr-6.3))+smoothstep(.12,.04,abs(rr-14.7));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.22,.12),ringA*.5*step(.35,n2));
        float cr=abs(fbm(w*.13+9.)-.5);float crack=smoothstep(.011,.002,cr)*smoothstep(24.,40.,rr);diffuseColor.rgb*=1.-smoothstep(.03,.0,cr)*smoothstep(22.,38.,rr)*.55;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.-crack*.6;');
    };
    const geo = new THREE.CircleGeometry(66, 96); geo.rotateX(-Math.PI / 2); const g = new THREE.Mesh(geo, m); g.receiveShadow = true; this.scene.add(g);
    const rock = (this.rock = PA({ map: PT('rock'), color: '#b8aa94', flatShading: true }, '0.06')); rock.userData.uv = 0.09; rock.userData.round = true;
    rock.onBeforeCompile = (s) => { s.uniforms.nT = this.nT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;varying vec3 wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP;varying vec3 wN;${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
float nn=fbm(wP.xz*.22+wP.y*.13);float band=fract(wP.y*.32+nn*1.6+fbm2(wP.xz*.05)*2.);float str=smoothstep(0.,.12,band)*smoothstep(1.,.7,band);diffuseColor.rgb*=mix(vec3(.58,.54,.5),vec3(1.14,1.06,.94),str*.65+nn*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.25,.15),smoothstep(.5,.9,wN.y)*.7);`); };
    const e = loft([[0, 66, 66], [-3, 67, 67], [-9, 61, 61], [-20, 46, 46], [-34, 22, 22], [-46, 4, 4]], 60, 0, 360, false), p = e.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -1) { const k = 1 + Math.sin(i * 12.9) * 0.05 + Math.sin(i * 3.7) * 0.05; p.setXYZ(i, p.getX(i) * k, p.getY(i) + Math.sin(i * 7.1) * 1.6, p.getZ(i) * k); } this.scene.add(new THREE.Mesh(e, rock));
  }
  dragon(out, x, z, s) { // 盤柱青銅龍
    const p = [], n = 46, A = (t) => s * (t * 15.5 + 1); for (let i = 0; i <= n; i++) { const t = i / n, r = 0.86 + Math.sin(t * 24) * 0.05 + (t > 0.93 ? (t - 0.93) * 7 : 0); p.push([Math.cos(A(t)) * r, 1.7 + t * 5.4 + Math.sin(t * 13) * 0.14, Math.sin(A(t)) * r]); }
    const rad = (t) => 0.05 + 0.17 * Math.sin(Math.min(1, t * 1.9) * Math.PI * 0.5) * (t > 0.9 ? 1 - (t - 0.9) * 3 : 1), g = [wire(p, 1, 1, { seg: 150, sides: 9, ease: rad })];
    for (let i = 3; i < n - 2; i++) { const t = i / n, a = A(t), r = 0.86 + rad(t) * 0.8; g.push(at(cone(0.06, 0.24, 4), Math.cos(a) * r, p[i][1] + rad(t) * 0.75, Math.sin(a) * r, 0, (-a * 180) / Math.PI, -38, 1, 1, 0.4)); }
    const e = p[n], b = Math.atan2(e[0], e[2]) * 57.3; g.push(at(beast(), e[0] * 1.12, e[1] + 0.06, e[2] * 1.12, 12, b + s * 40, 0, 0.62)); for (const q of [0.28, 0.62]) { const k = Math.round(q * n), a = A(q); for (let c = -1; c < 2; c++) g.push(wire([[p[k][0], p[k][1] - 0.1, p[k][2]], [Math.cos(a) * 1.1, p[k][1] - 0.32, Math.sin(a) * 1.1], [Math.cos(a + c * 0.16) * 1.02, p[k][1] - 0.56, Math.sin(a + c * 0.16) * 1.02]], 0.07, 0.015)); }
    for (const q of g) out.push(at(q, x, 0, z));
  }
  relics() {
    const M = this.M, clay = PA({ map: PT('slab'), color: '#c9a878' }), C = []; clay.userData.uv = 0.22; clay.userData.round = true;
    // 守關巨俑：兩尊半埋、一尊傾倒
    const giant = (x, z, ry, s, y, rx = 0, rz = 0) => C.push(at(colossus(), x, y, z, rx, ry, rz, s)); giant(17, 46, 196, 7.2, 4.6); giant(-11, 48, 168, 7.2, 3.4); giant(-38, 30, 60, 6.4, 1.2, -76, 14); this.add(C, clay); this.col.push([17, 46, 2.6], [-11, 48, 2.6], [-36, 28, 4]);
    const wd = [], dk = [], br = [], rd = [], sk = [];
    // 殘破戰車
    for (const [x, z, a, t] of [[21, 9, 40, 0], [-22, -14, 210, 1], [-9, 30, 120, 0], [30, -20, 300, 1]]) { const P = (g) => at(g, x, 0, z, t ? 14 : 0, a, t ? 20 : 4); for (const s of [-1, 1]) { if (t && s > 0) { wd.push(at(ring(0.8, 0.07, 22), x + 2.2, 0.08, z + 1, 90)); continue; } wd.push(P(at(ring(0.8, 0.075, 24), s * 1.1, 0.8, 0, 0, 90))); for (let k = 0; k < 9; k++) wd.push(P(at(cyl(0.022, 0.03, 1.5, 5), s * 1.1, 0.8, 0, k * 20, 0, 0))); br.push(P(at(cyl(0.12, 0.12, 0.34, 10), s * 1.14, 0.8, 0, 0, 0, 90))); } wd.push(P(at(cyl(0.05, 0.05, 2.4, 7), 0, 0.8, 0, 0, 0, 90)), P(at(box(1.7, 0.1, 1.3), 0, 0.98, 0)), P(at(cyl(0.05, 0.06, 3.4, 7), 0, 0.82, 2, 84))); for (const s of [-1, 1]) { rd.push(P(at(box(0.07, 0.62, 1.25), s * 0.84, 1.32, 0))); br.push(P(at(cyl(0.035, 0.035, 1.35, 6), s * 0.84, 1.65, 0, 90))); } rd.push(P(at(box(1.7, 0.72, 0.07), 0, 1.36, 0.62))); br.push(P(at(cyl(0.035, 0.035, 1.76, 6), 0, 1.74, 0.62, 0, 0, 90))); this.col.push([x, z, 1.5]); }
    // 建鼓
    for (const [x, z, a] of [[9.5, 27.5, 200], [-15.5, 21.5, 145], [27, -4, 280], [-8, -27, 20]]) { const P = (g) => at(g, x, 0, z, 0, a); rd.push(P(at(loft([[0.55, 0.72, 0.72], [0.3, 0.86, 0.86], [0, 0.92, 0.92], [-0.3, 0.86, 0.86], [-0.55, 0.72, 0.72]], 22), 0, 2.1, 0, 90))); for (const s of [-1, 1]) { sk.push(P(at(cyl(0.73, 0.73, 0.05, 22), 0, 2.1, s * 0.56, 90))); br.push(P(at(ring(0.735, 0.045, 24), 0, 2.1, s * 0.53))); for (let k = 0; k < 14; k++) br.push(P(at(ball(0.035, 5, 4), Math.cos(k * 0.449) * 0.77, 2.1 + Math.sin(k * 0.449) * 0.77, s * 0.46))); wd.push(P(at(cyl(0.07, 0.09, 3.6, 7), s * 1.02, 1.7, 0, 0, 0, s * 5)), P(at(box(0.16, 0.16, 1.5), s * 1.12, 0.1, 0))); } wd.push(P(at(cyl(0.06, 0.06, 2.3, 7), 0, 3.3, 0, 0, 0, 90))); this.col.push([x, z, 1.2]); }
    // 枯樹
    const tree = (x, z, h, sd) => { const go = (p, d, l, r, n) => { const q = [p]; let c = p.clone(), e = d.clone(); for (let i = 0; i < 3; i++) { e.x += Math.sin(sd + n * 3.1 + i * 2.7 + p.x) * 0.24; e.z += Math.cos(sd * 1.7 + n + i * 1.9 + p.z) * 0.24; e.y += 0.05; e.normalize(); c = c.clone().addScaledVector(e, l / 3); q.push(c); } dk.push(wire(q, r, r * 0.55, { sides: 6, seg: 7 })); if (n > 0) for (let k = 0; k < (n > 2 ? 3 : 2); k++) { const a = sd + k * 2.3 + n * 1.3, f = e.clone().multiplyScalar(0.75).add(new THREE.Vector3(Math.cos(a) * 0.75, 0.12, Math.sin(a) * 0.75)).normalize(); go(q[k ? 2 : 3], f, l * 0.72, r * 0.55, n - 1); } }; go(new THREE.Vector3(x, -0.1, z), new THREE.Vector3(0.1, 1, 0), h, h * 0.075, 4); this.col.push([x, z, 0.5]); };
    tree(-30, 14, 3.4, 1); tree(33, 22, 3.8, 4); tree(16, -36, 3.2, 7); tree(-24, -34, 3.6, 2.2); tree(46, 6, 4, 5.1);
    this.add(wd, M.dark); this.add(rd, M.wood); this.add(br, M.bronze); this.add(sk, PA({ map: PT('slab'), color: '#f0cfa0' })); this.add(dk, PA({ map: PT('wood'), color: '#665440' }));
  }
  crackTex() { return this._ck ||= (() => { const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() > 0.5 ? 210 : 70},${R() > 0.5 ? 210 : 70},70,.12)`; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(2, 22), 0, 7); g.fill(); } g.strokeStyle = '#222'; for (let i = 0; i < 16; i++) { let x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6); g.lineWidth = rnd(1, 3.4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); } }, [2, 2]); t.colorSpace = THREE.NoColorSpace; return t; })(); }
  air() { // 飄灰、火星與低空薄霧：全在 shader 內運動
    const n = 420, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([rnd(0, 44), rnd(0, 13), rnd(0, 44), R()], i * 4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
    this.pc = { value: new THREE.Vector3() }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.time, c: this.pc }, vertexShader: 'attribute vec4 a;uniform float t;uniform vec3 c;varying float k;varying float f;void main(){k=a.w;vec3 p=a.xyz+vec3(sin(t*.5+a.w*40.)*.8+t*.7,k<.35?t*(.5+a.w):-t*(.25+a.w*.3),cos(t*.4+a.w*30.)*.8-t*.35);p.xz=mod(p.xz-c.xz+22.,44.)-22.+c.xz;p.y=mod(p.y,13.);vec4 v=viewMatrix*vec4(p,1.);f=smoothstep(24.,12.,-v.z)*smoothstep(.6,2.,-v.z);gl_PointSize=(k<.35?26.:38.)*(.5+a.w)/max(1.,-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float k;varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;float o=smoothstep(1.,.2,d);gl_FragColor=k<.35?vec4(.86,.76,.56,o*f*.35):vec4(.62,.54,.4,o*f*.45);}' })); m.frustumCulled = false; this.scene.add(m);
    const q = 22, o = []; for (let i = 0; i < q; i++) { const b = (i / q) * 6.283, r = rnd(42, 62); o.push(Math.sin(b) * r, rnd(0.6, 2), Math.cos(b) * r, rnd(9, 16)); } const mg = new THREE.InstancedBufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.3, 0, 1, -0.3, 0, 1, 0.3, 0, -1, 0.3, 0], 3)); mg.setIndex([0, 1, 2, 0, 2, 3]); mg.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(o), 4));
    const f = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.time, nT: this.nT }, vertexShader: 'attribute vec4 o;varying vec3 u;void main(){u=vec3(position.x,position.y/.3,o.x);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*o.w+vec3(0.,position.y*o.w,0.),1.);}', fragmentShader: `varying vec3 u;uniform float t;${NOISE}void main(){float n=fbm(vec2(u.x*1.4+u.z+t*.05,u.y*.8));float a=smoothstep(1.,.2,length(u.xy))*smoothstep(.25,.75,n);gl_FragColor=vec4(.80,.73,.60,a*.5);}` })); f.frustumCulled = false; this.scene.add(f);
  }
  bake(renderer) { const L = this.solid.filter((m) => m.castShadow); bake(renderer, L, { dirs: 22, size: 1024, range: 1.1, bias: 0.16, gain: 0.8, floor: true, edge: true }); }
  grass() { // 枯草叢：交叉面片，一個 draw call
    const t = canvasTex(256, 128, (g, w, h) => { for (let i = 0; i < 90; i++) { const x = 20 + R() * (w - 40), l = h * rnd(0.35, 0.95), b = rnd(-26, 26); g.strokeStyle = ['#6f6a38', '#8a7c46', '#a3935a', '#56572f'][(R() * 4) | 0]; g.lineWidth = rnd(1.5, 3.6); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * 0.2, h - l * 0.6, x + b, h - l); g.stroke(); } });
    const q = new THREE.PlaneGeometry(1, 0.5).translate(0, 0.24, 0), geo = merge([q.clone(), q.clone().rotateY(Math.PI / 2)]), nm = geo.attributes.normal; for (let i = 0; i < nm.count; i++) nm.setXYZ(i, 0, 1, 0);
    const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: 2, roughness: 1 }); mat.onBeforeCompile = (s) => { s.uniforms.t = this.time; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(t*1.7+instanceMatrix[3].x+instanceMatrix[3].z)*.09*uv.y;'); };
    const n = 1500, m = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); let cx = 0, cz = 0; for (let i = 0; i < n; i++) { if (i % 14 === 0) { const a = rnd(0, 6.283), r = 21 + Math.sqrt(R()) * 40; cx = Math.sin(a) * r; cz = Math.cos(a) * r; } const k = rnd(0.5, 1.25), x = cx + rnd(-2, 2), z = cz + rnd(-2, 2), e = Math.hypot(x, z) < 19 || Math.hypot(x, z) > 64 ? 0.001 : k; M.compose(new THREE.Vector3(x, -0.02, z), Q.setFromAxisAngle(up, rnd(0, 3)), new THREE.Vector3(e, e * rnd(0.7, 1.3), e)); m.setMatrixAt(i, M); m.setColorAt(i, c.setScalar(rnd(0.7, 1.15))); } m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
  }
  add(geos, mat, shadow = true) { const g = merge(geos); if (mat.userData.uv) WP.boxUV(g, mat.userData.uv, mat.userData.round); const m = new THREE.Mesh(g, mat); (this.solid ||= []).push(m); m.castShadow = shadow; m.receiveShadow = true; this.scene.add(m); return m; }
  roof(w, d, y, h, ov = 1.1) { // 中式屋頂：起翹的四坡
    const n = 10, P = [], I = [], c = (u, k) => { const s = 1 - k, W = (w / 2) * (k * 0.62 + (1 - k) * 1) + ov * s * s, D = (d / 2) * (k * 0.02 + (1 - k)) + ov * s * s; const lift = Math.pow(Math.abs(u * 2 - 1), 4) * 0.55 * s * s; return [W, D, y + h * (k * k * 0.55 + k * 0.45) + lift]; };
    for (let f = 0; f < 4; f++) { const b = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= 5; j++) { const u = i / n, [W, D, Y] = c(u, j / 5), v = u * 2 - 1; const q = f === 0 ? [v * W, D] : f === 1 ? [W, -v * D] : f === 2 ? [-v * W, -D] : [-W, v * D]; P.push(q[0], Y, q[1]); if (i < n && j < 5) { const a = b + i * 6 + j; I.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  gate(x, z, ry, S) { // 殘破城樓
    const M = this.M, G = (g) => at(g, x, 0, z, 0, ry), w = [], r = [], wood = [], gold = [];
    w.push(G(at(box(7, 8, 6), -6.2, 4, 0)), G(at(box(7, 8, 6), 6.2, 4, 0)), G(at(box(6, 2.4, 6), 0, 6.8, 0)));
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) if (S || R() > 0.25) w.push(G(at(box(0.9, 0.9, 0.5), -9.2 + i * 1.53, 8.4, s * 2.75)));
    for (const px of [-5.4, -1.9, 1.9, 5.4]) for (const s of [-1, 1]) wood.push(G(at(cyl(0.22, 0.24, 4.2, 10), px, 10, s * 1.9)));
    wood.push(G(at(box(12, 0.4, 0.3), 0, 11.9, 1.9)), G(at(box(12, 0.4, 0.3), 0, 11.9, -1.9)), G(at(box(10.4, 3.1, 3.2), 0, 9.8, 0)));
    r.push(G(this.roof(13, 5.8, 12, 1.9, 1.5)), G(this.roof(8.6, 4.4, 15.4, 2.2, 1.2))); wood.push(G(at(box(7, 1.9, 3), 0, 14.4, 0)));
    gold.push(G(at(box(8, 0.35, 0.35), 0, 17.7, 0)), G(at(box(3.2, 1.3, 0.14), 0, 10.4, 2.35)));
    // 瓦壟、脊獸、門扇、燈籠、匾額
    for (const [W, D, y, h, ov] of [[13, 5.8, 12, 1.9, 1.5], [8.6, 4.4, 15.4, 2.2, 1.2]]) for (const f of [-1, 1]) for (let i = 1; i < 20; i++) { const u = i / 20, v = u * 2 - 1, q = []; for (let j = 0; j <= 3; j++) { const k = j / 3, s = 1 - k; q.push([v * ((W / 2) * (k * 0.62 + s) + ov * s * s), y + h * (k * k * 0.55 + k * 0.45) + Math.abs(v) ** 4 * 0.55 * s * s + 0.05, f * ((D / 2) * (k * 0.02 + s) + ov * s * s)]); } r.push(G(wire(q, 0.075, 0.075, { sides: 5, seg: 5, out: new THREE.Vector3(0, 1, 0) }))); }
    for (const e of [-1, 1]) { gold.push(G(at(beast(), e * 4.1, 18.1, 0, 0, e * 90, 0, 0.8))); wood.push(G(at(box(2.7, 5.2, 0.22), e * 3.1, 2.6, 2.4 + (e > 0 ? 0.9 : 0.3), 0, e * (e > 0 ? 62 : 28), e > 0 ? 5 : 0))); for (let k = 0; k < 12; k++) gold.push(G(at(at(ball(0.11, 6, 5), (k % 4) * 0.55 - 0.82, 1.4 + ((k / 4) | 0) * 1.2, 0.14), e * 3.1, 0, 2.4 + (e > 0 ? 0.9 : 0.3), 0, e * (e > 0 ? 62 : 28), e > 0 ? 5 : 0))); wood.push(G(at(loft([[0.55, 0.2, 0.2], [0.4, 0.42, 0.42], [0, 0.5, 0.5], [-0.4, 0.42, 0.42], [-0.55, 0.2, 0.2]], 12), e * 4.4, 10.6, 3.6)), G(at(cyl(0.02, 0.02, 1, 4), e * 4.4, 11.5, 3.6))); }
    if (S) { const t = canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#241a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a441'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f0c566'; g.font = '900 128px Musou,"Noto Serif TC",serif'; g.textAlign = 'center'; g.fillText('破軍關', w / 2, 146); }), m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); const a = (ry * Math.PI) / 180; m.position.set(x + Math.sin(a) * 2.45, 10.4, z + Math.cos(a) * 2.45); m.rotation.y = a; this.scene.add(m); }
    this.add(w, M.wall); this.add(r, M.tile); this.add(wood, M.wood); this.add(gold, M.bronze);
    const s = Math.sin(ry * Math.PI / 180), c = Math.cos(ry * Math.PI / 180); for (const k of [-9, -6.2, -3.6, 3.6, 6.2, 9]) this.col.push([x + c * k, z - s * k, 3.2]);
  }
  props() {
    const M = (this.M = { wall: PA({ map: PT('brick') }), tile: PA({ map: PT('tile'), color: '#8e9696', side: 2, flatShading: true }, '0.14'), wood: PA({ map: PT('wood'), color: '#8a4030' }), bronze: PA({ map: PT('bronze'), roughness: 0.6, metalness: 0.25, side: 2 }, '0.18', '1.3'), dark: PA({ map: PT('wood'), color: '#7d6244' }), stone: PA({ map: PT('slab'), color: '#d9ccb2' }) });
    M.wall.userData.uv = 0.26; M.tile.userData.uv = 0.34; M.wood.userData.uv = 0.42; M.bronze.userData.uv = 0.5; M.dark.userData.uv = 0.7; M.stone.userData.uv = 0.3; for (const k of ['bronze', 'stone', 'dark']) M[k].userData.round = true;
    this.gate(4, 57, 183, 1); this.gate(-55, -10, 80, 0); this.gate(44, -36, -52, 0);
    // 斷牆：一段段高低崩落，缺口下有碎石
    const w = [], rub = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + 0.05, r = 60; if (Math.abs(Math.sin((a - 0.07) / 2)) < 0.2) continue; const gone = R() < 0.3, H = rnd(3.2, 6.4), deg = (a * 180) / Math.PI, P = (x, y, z, g) => at(at(g, x, y, z), Math.sin(a) * r, 0, Math.cos(a) * r, 0, deg, 0);
      for (let k = 0; k < 5; k++) { const h = gone ? rnd(0.2, 1.1) : H * (0.72 + 0.28 * Math.sin(k * 1.9 + i * 2.3)) - (R() < 0.25 ? 1.3 : 0), x = (k - 2) * 1.8; w.push(P(x, h / 2 - 0.1, 0, box(1.84, h, 2.3 + (k % 2) * 0.14))); if (!gone && R() > 0.45) w.push(P(x, h + 0.25, 0.8, box(0.9, 0.8, 0.5))); }
      if (gone || R() > 0.6) for (let k = 0; k < 7; k++) rub.push(P(rnd(-4, 4), rnd(0, 0.35), rnd(-3.6, 0.5), at(box(rnd(0.4, 1.1), rnd(0.3, 0.6), rnd(0.4, 0.8)), 0, 0, 0, rnd(-30, 30), rnd(0, 180), rnd(-30, 30)))); }
    this.add([...w, ...rub], M.wall);
    // 蟠龍石柱（完整／折斷）
    const st = [], br = []; this.fires = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, r = 25, x = Math.sin(a) * r, z = Math.cos(a) * r, h = i % 3 === 1 ? rnd(2, 3.4) : 8.5; st.push(at(cyl(1.1, 1.3, 0.7, 8), x, 0.35, z), at(cyl(0.62, 0.72, h, 12), x, h / 2 + 0.6, z)); if (h > 8) { st.push(at(box(2.2, 0.6, 2.2), x, h + 0.8, z)); this.dragon(br, x, z, i % 2 ? 1 : -1); st.push(at(cyl(0.98, 0.7, 0.5, 12), x, h + 0.3, z), at(cyl(0.86, 1.05, 0.35, 12), x, 0.85, z)); br.push(at(ring(0.71, 0.06, 20), x, 1.25, z, 90), at(ring(0.68, 0.06, 20), x, h - 0.1, z, 90)); } else st.push(at(cyl(0.6, 0.66, 4, 12), x + rnd(-2.4, 2.4), 0.6, z + 2.6, 90, rnd(0, 180), 0)); this.col.push([x, z, 1.25]); }
    // 青銅鼎＋火焰
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, r = i % 2 ? 17.5 : 34, x = Math.sin(a) * r, z = Math.cos(a) * r; br.push(at(loft([[1.75, 0.98, 0.98], [1.62, 0.9, 0.9], [1.2, 0.94, 0.94], [0.8, 0.74, 0.74], [0.62, 0.3, 0.3]], 16, 0, 360, false), x, 0, z), at(ring(0.95, 0.07, 20), x, 1.72, z, 90)); for (let k = 0; k < 3; k++) { const q = k * 2.094; br.push(at(cyl(0.12, 0.09, 1, 7), x + Math.cos(q) * 0.55, 0.45, z + Math.sin(q) * 0.55)); } for (const s of [-1, 1]) br.push(at(ring(0.24, 0.06, 12, Math.PI), x + s * 0.88, 1.75, z, 0, 90)); this.col.push([x, z, 1.05]); this.fires.push([x, 1.7, z, 1.5]); }
    this.add(st, M.stone); this.add(br, M.bronze);
    // 戰旗
    const glyph = ['戰', '魂', '玄', '兵', '破', '鬼'], n = 26, poles = [];
    const bt = canvasTex(1536, 512, (g, W, H) => { glyph.forEach((c, i) => { const x = i * 256; g.fillStyle = ['#7a2018', '#2a3340', '#8a6428', '#5e1c18', '#2c4038', '#40302a'][i]; g.fillRect(x, 0, 256, H); g.strokeStyle = '#e0b060'; g.lineWidth = 12; g.strokeRect(x + 12, 12, 232, H - 24); g.fillStyle = '#f1d9a8'; g.font = '900 176px "Noto Serif TC","Musou","PMingLiU",serif'; g.textAlign = 'center'; g.fillText(c, x + 128, 230); g.beginPath(); g.arc(x + 128, 380, 52, 0, 7); g.lineWidth = 9; g.stroke(); g.beginPath(); g.moveTo(x + 128, 330); g.lineTo(x + 128, 430); g.moveTo(x + 78, 380); g.lineTo(x + 178, 380); g.stroke(); }); });
    this.bannerTex = bt; const bg = new THREE.PlaneGeometry(1.3, 2.9, 6, 12).translate(0.68, -1.45, 0), bm = new THREE.MeshStandardMaterial({ map: bt, side: 2, roughness: 0.85 });
    bm.onBeforeCompile = (s) => { s.uniforms.t = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;attribute float ix;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+ix)/6.,uv.y);').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat q=uv.x;transformed.z+=sin(q*4.-t*4.+ix*2.+position.y*1.2)*.2*q;transformed.x-=q*q*.1*(1.+sin(t*2.+ix));'); };
    const b = new THREE.InstancedMesh(bg, bm, n), ix = new Float32Array(n), mt = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(-0.05, 0.05), r = i % 2 ? rnd(28, 32) : rnd(44, 50), x = Math.sin(a) * r, z = Math.cos(a) * r, h = rnd(5, 6.2); poles.push(at(cyl(0.05, 0.07, h, 6), x, h / 2, z), at(cyl(0.035, 0.035, 1.45, 5), x + Math.cos(a + 1.2) * 0.68, h - 0.25, z - Math.sin(a + 1.2) * 0.68, 0, ((a + 1.2) * 180) / Math.PI, 90)); mt.makeRotationY(a + 1.2).setPosition(x, h - 0.28, z); b.setMatrixAt(i, mt); ix[i] = i % 6; }
    bg.setAttribute('ix', new THREE.InstancedBufferAttribute(ix, 1)); b.castShadow = true; b.frustumCulled = false; this.scene.add(b);
    // 插地殘兵器與碎石
    for (let i = 0; i < 90; i++) { const a = rnd(0, 6.28), r = rnd(22, 56), x = Math.sin(a) * r, z = Math.cos(a) * r; poles.push(at(cyl(0.022, 0.022, 1.7, 5), x, 0.65, z, rnd(-26, 26), 0, rnd(-26, 26))); } this.add(poles, M.dark);
    const rk = []; for (let i = 0; i < 150; i++) { const a = rnd(0, 6.28), r = 24 + Math.sqrt(R()) * 40, s = rnd(0.12, 0.62) * (r > 52 ? 2.4 : 1); rk.push(at(new THREE.DodecahedronGeometry(s), Math.sin(a) * r, s * 0.25, Math.cos(a) * r, rnd(0, 90), rnd(0, 90), 0, 1, 0.7, 1)); } this.add(rk, this.rock);
    // 火焰（單一 draw call）
    const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 2.6, 0, -1, 2.6, 0], 3)); fg.setIndex([0, 1, 2, 0, 2, 3]); fg.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(this.fires.flat()), 4));
    const f = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.time, nT: this.nT }, vertexShader: 'attribute vec4 o;varying vec2 u;varying float s;void main(){u=vec2(position.x,position.y/2.6);s=o.x*3.+o.z;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*o.w*.8+vec3(0.,position.y*o.w*.72,0.),1.);}', fragmentShader: `varying vec2 u;varying float s;uniform float t;${NOISE}void main(){float n=fbm(vec2(u.x*1.8+s,u.y*2.6-t*2.));float w=.66*pow(max(0.,1.-u.y),.75)*smoothstep(-.12,.22,u.y)+.05;float d=w-abs(u.x+(n-.5)*.9*u.y)-(n*.55)*u.y;float a=smoothstep(0.,.3,d)*smoothstep(0.,.06,u.y);vec3 c=mix(vec3(.9,.16,.04),vec3(1.,.8,.34),smoothstep(.1,.55,d));gl_FragColor=vec4(c*1.25,a);}` })); f.frustumCulled = false; this.scene.add(f);
  }
  islands() {
    const rk = [], w = [], t = [], wd = [], tr = [];
    const isle = (sz, i) => { const r = []; for (let k = 0; k <= 11; k++) { const q = k / 11, f = k === 0 ? 0.93 : k < 2 ? 1.02 : Math.pow(1 - q, 0.72) * (1 + 0.12 * Math.sin(k * 2.4 + i)); r.push([-q * q * sz * 1.25 - q * sz * 0.25, sz * f + 0.02, sz * f * 0.8 + 0.02]); } const m = deform(loft(r, 34), (v) => { const a = Math.atan2(v.x, v.z), d = -v.y / sz, n = 1 + 0.13 * Math.sin(a * 3 + i) + 0.09 * Math.sin(a * 7 + i * 2 + d * 5) + 0.07 * Math.sin(a * 13 + d * 14); v.x *= n; v.z *= n; if (d > 0.25) v.y -= sz * 0.16 * Math.max(0, Math.sin(a * 5 + i * 1.7)) * d; }); const o = [m]; for (let k = 0; k < 4; k++) { const a = i + k * 1.7, l = sz * rnd(0.4, 0.95); o.push(at(cone(sz * rnd(0.12, 0.22), l, 7), Math.sin(a) * sz * 0.45, -sz * 0.35 - l / 2, Math.cos(a) * sz * 0.36, 180)); } return o; };
    for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.28 + rnd(-0.1, 0.1), r = rnd(92, 150), s = rnd(6, 16), x = Math.sin(a) * r, z = Math.cos(a) * r, y = rnd(-6, 42); for (const g of isle(s, i)) rk.push(at(g, x, y, z)); const k = s / 9, ry = rnd(0, 90); if (i % 2 === 0) { w.push(at(box(7, 5, 5), x, y + 2.3 * k, z, 0, ry, 0, k)); t.push(at(this.roof(8, 6, 0, 2.4, 1.4), x, y + 4.8 * k, z, 0, ry, 0, k), at(this.roof(5, 4, 0, 2.2, 1.1), x, y + 9 * k, z, 0, ry, 0, k)); wd.push(at(box(4, 2.4, 3), x, y + 7.9 * k, z, 0, ry, 0, k)); } else for (let c = 0; c < 4; c++) w.push(at(cyl(0.5, 0.6, rnd(2, 6), 8), x + (c - 1.5) * 2.4 * k, y + 1.5 * k, z + Math.sin(c * 3) * 2, rnd(-8, 8), 0, rnd(-8, 8), k)); }
    // 遠方斷裂長城與山影
    for (const [r, hh, c, hz, sd, lo, hi, n] of [[262, 118, '#9aa09e', '#c9bea4', 2, 0.1, 0.96, 3], [232, 84, '#868679', '#c3b597', 5, 0.08, 0.9, 4], [206, 54, '#716a57', '#bba985', 9, 0.06, 0.86, 5]]) { const t = WP.ridge(sd, c, hz, lo, hi); t.repeat.set(n, 1); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false })); m.position.y = hh / 2 - 12; m.renderOrder = -9 + n; m.frustumCulled = false; this.scene.add(m); }
    this.add(rk, this.rock, false); this.add(w, this.M.wall, false); this.add(t, this.M.tile, false); this.add(wd, this.M.wood, false);
    // 斷裂的巨型渾天儀
    const g = [ring(34, 1.1, 90, 4.9), ring(30, 0.8, 80, 5.6).rotateX(1.1), ring(26, 0.7, 70, 4.2).rotateY(1.2)]; for (let i = 0; i < 40; i++) { const a = (i / 40) * 4.9; g.push(at(box(0.5, 2.8, 0.7), Math.cos(a) * 34, Math.sin(a) * 34, 0, 0, 0, (a * 180) / Math.PI + 90)); }
    this.astro = this.add(g, new THREE.MeshStandardMaterial({ color: '#8d7c58', metalness: 0.4, roughness: 0.7, fog: true }), false); this.astro.position.set(-46, 34, 118); this.astro.rotation.set(0.25, 0.4, 0.3);
  }
  collide(p, r) { for (const [x, z, R] of this.col) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > 1e-4) { p.x = x + (dx / d) * m; p.z = z + (dz / d) * m; } } }
  update(dt, p) {
    this.time.value += dt; this.pc.value.set(p.x, 0, p.z); this.astro.rotation.z += dt * 0.012;
    const s = this.sun, k = 40 / 2048, x = Math.round(p.x / k) * k, z = Math.round(p.z / k) * k; s.target.position.set(x, 0, z); s.position.copy(this.sunDir).multiplyScalar(38).add(s.target.position);
  }
}
