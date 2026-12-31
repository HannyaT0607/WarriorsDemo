// 場景：漂浮在異界裂隙中的戰國古戰場。
import * as THREE from 'three';
import { loft, box, ball, cyl, ring, at, merge, canvasTex } from './modelkit.js';
let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rnd = (a, b) => a + R() * (b - a);
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.col = []; this.time = { value: 0 };
    scene.fog = new THREE.Fog('#7a4a62', 34, 150);
    this.sky(); this.env(renderer); this.lights(); this.ground(); this.props(); this.islands();
  }
  sky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: this.time }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform float t;${NOISE}
      void main(){vec3 n=normalize(d);float h=n.y;
      vec3 c=mix(vec3(.93,.52,.27),vec3(.62,.24,.36),smoothstep(-.02,.16,h));c=mix(c,vec3(.27,.13,.36),smoothstep(.1,.42,h));c=mix(c,vec3(.07,.05,.17),smoothstep(.35,.95,h));
      vec3 ax=normalize(vec3(.18,.46,1.));float ca=dot(n,ax);vec3 u=normalize(cross(ax,vec3(0,1,0))),v=cross(u,ax);vec2 q=vec2(dot(n,u),dot(n,v))/max(ca,.05);float r=length(q),a=atan(q.y,q.x);
      float sw=a*1.+3.2*log(r+.05)+t*.05;vec2 sp=vec2(cos(sw),sin(sw))*(r*2.4+.6);float cl=fbm(sp*1.5+t*.01);float front=smoothstep(.05,.3,ca);
      float w1=fbm(n.xz/(abs(h)*1.4+.22)*vec2(1.1,1.1)+vec2(t*.012,h*3.));float cloud=mix(w1,cl,front*smoothstep(1.7,.2,r));
      vec3 lit=mix(vec3(.34,.15,.36),vec3(1.,.6,.38),smoothstep(.5,.02,h));c=mix(c,lit,smoothstep(.44,.78,cloud)*.75);
      float eye=exp(-r*r*16.);float rim=exp(-pow((r-.2)*13.,2.));c=mix(c,vec3(.02,.01,.06),smoothstep(.19,.12,r)*front);c+=front*(vec3(1.,.72,.5)*rim*(.55+.7*cl)+vec3(.45,.3,.9)*exp(-r*3.2)*.55);
      float arc=smoothstep(.985,1.,sin(a*3.+cl*9.+t*.3))*exp(-r*2.5)*front;c+=vec3(.6,.7,1.)*arc*.35;
      vec2 sg=n.xz/(abs(h)+.25)*60.;float st=step(.9965,h2(floor(sg)))*smoothstep(.35,.8,h)*(1.-cloud);c+=st*.7;
      c=mix(c,vec3(.24,.12,.3),smoothstep(0.,-.35,h));gl_FragColor=vec4(c,1.);}` });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -10; this.scene.add(this.skyMesh);
  }
  env(renderer) {
    const s = new THREE.Scene(), b = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#3a2440'); b('#ffb070', 5, -8, 5, -6, 7, 5); b('#a98cff', 2.6, 7, 6, 7, 8, 6); b('#ffd9b0', 2, 0, 9, 0, 9, 9); b('#ff8a4a', 1.6, 0, 0.5, 10, 20, 1.4); b('#4a2a30', 1, 0, -6, 0, 20, 20);
    const p = new THREE.PMREMGenerator(renderer); this.scene.environment = p.fromScene(s, 0.03).texture; this.scene.environmentIntensity = 0.62; p.dispose();
  }
  lights() {
    this.scene.add(new THREE.HemisphereLight('#c7a9ff', '#7a4632', 1.25));
    const s = (this.sun = new THREE.DirectionalLight('#ffd0a0', 3.1)); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 70 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; this.scene.add(s, s.target); this.sunDir = new THREE.Vector3(-0.62, 0.72, 0.42).normalize();
  }
  ground() {
    const T = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#8b7468'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const x = rnd(0, w), y = rnd(0, h), s = rnd(1, 14); g.fillStyle = `rgba(${R() > 0.5 ? '178,150,128' : '74,56,58'},${rnd(0.03, 0.13)})`; g.beginPath(); g.ellipse(x, y, s, s * rnd(0.4, 1), rnd(0, 3), 0, 7); g.fill(); }
      for (let i = 0; i < 1500; i++) { const x = rnd(0, w), y = rnd(0, h), s = rnd(1, 3.4); g.fillStyle = 'rgba(40,28,34,.55)'; g.fillRect(x, y + 1.5, s, s); g.fillStyle = 'rgba(190,164,142,.7)'; g.fillRect(x, y, s, s * 0.7); }
    }, [22, 22]);
    const m = new THREE.MeshStandardMaterial({ map: T, roughness: 0.96 });
    m.onBeforeCompile = (s) => {
      s.uniforms.t = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP;uniform float t;${NOISE}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 w=wP.xz;float n=fbm(w*.07),n2=fbm(w*.31+4.);diffuseColor.rgb*=mix(vec3(.36,.32,.44),vec3(.92,.76,.66),n*1.5-.2+n2*.25);
        float rr=length(w),pave=smoothstep(.03,-.03,rr-20.+(n2-.5)*7.);vec2 g=vec2(rr/1.5,(atan(w.y,w.x)/6.2832+.5)*floor(3.+floor(rr/1.5)*5.));float id=h2(floor(g));vec2 f=abs(fract(g)-.5);vec2 px=vec2(.035,.035*(3.+floor(rr/1.5)*5.)/(6.2832*max(rr,.6)));float gap=max(smoothstep(.5-px.x*1.2,.5-px.x*.2,f.x),smoothstep(.5-px.y*1.6-.004,.5-px.y*.3,f.y));
        vec3 st=vec3(.185,.17,.215)*(.7+id*.6)*(.72+n2*.62);st=mix(st,vec3(.13,.1,.12),gap*.85);pave*=step(.2,fract(id*7.7)+n*.5);diffuseColor.rgb=mix(diffuseColor.rgb,st,pave*.88);
        float ringA=smoothstep(.12,.04,abs(rr-6.3))+smoothstep(.12,.04,abs(rr-14.7));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.33,.12),ringA*.7*step(.35,n2));
        float cr=abs(fbm(w*.13+9.)-.5);float crack=smoothstep(.011,.002,cr)*smoothstep(24.,40.,rr);diffuseColor.rgb*=1.-smoothstep(.03,.0,cr)*smoothstep(22.,38.,rr)*.55;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.62,.25,1.)*crack*(.8+.5*sin(t*1.4+w.x*.3));');
    };
    const geo = new THREE.CircleGeometry(66, 96); geo.rotateX(-Math.PI / 2); const g = new THREE.Mesh(geo, m); g.receiveShadow = true; this.scene.add(g);
    const rock = (this.rock = new THREE.MeshStandardMaterial({ color: '#6b5560', roughness: 1, flatShading: true }));
    const e = loft([[0, 66, 66], [-3, 67, 67], [-9, 61, 61], [-20, 46, 46], [-34, 22, 22], [-46, 4, 4]], 60, 0, 360, false), p = e.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -1) { const k = 1 + Math.sin(i * 12.9) * 0.05 + Math.sin(i * 3.7) * 0.05; p.setXYZ(i, p.getX(i) * k, p.getY(i) + Math.sin(i * 7.1) * 1.6, p.getZ(i) * k); } this.scene.add(new THREE.Mesh(e, rock));
  }
  add(geos, mat, shadow = true) { const m = new THREE.Mesh(merge(geos), mat); m.castShadow = shadow; m.receiveShadow = true; this.scene.add(m); return m; }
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
    this.add(w, M.wall); this.add(r, M.tile); this.add(wood, M.wood); this.add(gold, M.bronze);
    const s = Math.sin(ry * Math.PI / 180), c = Math.cos(ry * Math.PI / 180); for (const k of [-9, -6.2, -3.6, 3.6, 6.2, 9]) this.col.push([x + c * k, z - s * k, 3.2]);
  }
  props() {
    const brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5f525c'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = rnd(92, 134) | 0; g.fillStyle = `rgb(${v},${v - 14},${v - 6})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); g.fillStyle = 'rgba(255,220,190,.12)'; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 4); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(30,20,34,${rnd(0.05, 0.2)})`; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(2, 16), 0, 7); g.fill(); } }, [2.5, 2.5]);
    const M = (this.M = { wall: new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95 }), tile: new THREE.MeshStandardMaterial({ color: '#31485c', roughness: 0.55, metalness: 0.2, side: 2, flatShading: true }), wood: new THREE.MeshStandardMaterial({ color: '#7c2b27', roughness: 0.7 }), bronze: new THREE.MeshStandardMaterial({ color: '#6f8a6a', roughness: 0.48, metalness: 0.75, side: 2 }), dark: new THREE.MeshStandardMaterial({ color: '#4a3a34', roughness: 0.85 }), stone: new THREE.MeshStandardMaterial({ color: '#8d7e84', roughness: 0.95 }) });
    this.gate(4, 57, 183, 1); this.gate(-55, -10, 80, 0); this.gate(44, -36, -52, 0);
    // 斷牆
    const w = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + 0.05, r = 60; if (Math.abs(Math.sin((a - 0.07) / 2)) < 0.2 || R() < 0.36) continue; const h = rnd(1.4, 5.6), x = Math.sin(a) * r, z = Math.cos(a) * r; w.push(at(box(8.6, h, 2.2), x, h / 2 - 0.1, z, 0, (a * 180) / Math.PI, 0)); if (R() > 0.4) w.push(at(box(3.4, rnd(1, 2), 2), x + rnd(-1, 1), h + 0.4, z, 0, (a * 180) / Math.PI, 0)); } this.add(w, M.wall);
    // 蟠龍石柱（完整／折斷）
    const st = [], br = []; this.fires = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, r = 25, x = Math.sin(a) * r, z = Math.cos(a) * r, h = i % 3 === 1 ? rnd(2, 3.4) : 8.5; st.push(at(cyl(1.1, 1.3, 0.7, 8), x, 0.35, z), at(cyl(0.62, 0.72, h, 12), x, h / 2 + 0.6, z)); if (h > 8) { st.push(at(box(2.2, 0.6, 2.2), x, h + 0.8, z)); br.push(at(ring(0.75, 0.11, 18), x, 2.2, z, 90), at(ring(0.72, 0.08, 18), x, 6.6, z, 90)); for (let k = 0; k < 26; k++) { const q = k * 0.55; br.push(at(ball(0.17, 6, 5), x + Math.cos(q) * 0.76, 2.4 + k * 0.155, z + Math.sin(q) * 0.76)); } } else st.push(at(cyl(0.6, 0.66, 4, 12), x + rnd(-2.4, 2.4), 0.6, z + 2.6, 90, rnd(0, 180), 0)); this.col.push([x, z, 1.25]); }
    // 青銅鼎＋火焰
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, r = i % 2 ? 17.5 : 34, x = Math.sin(a) * r, z = Math.cos(a) * r; br.push(at(loft([[1.75, 0.98, 0.98], [1.62, 0.9, 0.9], [1.2, 0.94, 0.94], [0.8, 0.74, 0.74], [0.62, 0.3, 0.3]], 16, 0, 360, false), x, 0, z), at(ring(0.95, 0.07, 20), x, 1.72, z, 90)); for (let k = 0; k < 3; k++) { const q = k * 2.094; br.push(at(cyl(0.12, 0.09, 1, 7), x + Math.cos(q) * 0.55, 0.45, z + Math.sin(q) * 0.55)); } for (const s of [-1, 1]) br.push(at(ring(0.24, 0.06, 12, Math.PI), x + s * 0.88, 1.75, z, 0, 90)); this.col.push([x, z, 1.05]); this.fires.push([x, 1.7, z, 1.5]); }
    this.add(st, M.stone); this.add(br, M.bronze);
    // 戰旗
    const glyph = ['戰', '魂', '玄', '兵', '破', '鬼'], n = 26, poles = [];
    const bt = canvasTex(1536, 512, (g, W, H) => { glyph.forEach((c, i) => { const x = i * 256; g.fillStyle = ['#7d1a22', '#2c2450', '#8a5a1e', '#5a1530', '#233a58', '#3d1c4a'][i]; g.fillRect(x, 0, 256, H); g.strokeStyle = '#e0b060'; g.lineWidth = 12; g.strokeRect(x + 12, 12, 232, H - 24); g.fillStyle = '#f1d9a8'; g.font = '900 176px "Noto Serif TC","Musou","PMingLiU",serif'; g.textAlign = 'center'; g.fillText(c, x + 128, 230); g.beginPath(); g.arc(x + 128, 380, 52, 0, 7); g.lineWidth = 9; g.stroke(); g.beginPath(); g.moveTo(x + 128, 330); g.lineTo(x + 128, 430); g.moveTo(x + 78, 380); g.lineTo(x + 178, 380); g.stroke(); }); });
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
    const f = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.time }, vertexShader: 'attribute vec4 o;varying vec2 u;varying float s;void main(){u=vec2(position.x,position.y/2.6);s=o.x*3.+o.z;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*o.w*.8+vec3(0.,position.y*o.w*.72,0.),1.);}', fragmentShader: `varying vec2 u;varying float s;uniform float t;${NOISE}void main(){float n=fbm(vec2(u.x*1.8+s,u.y*2.6-t*2.));float w=(1.-u.y)*.85;float d=w-abs(u.x+(n-.5)*.9*u.y)-(n*.55)*u.y;float a=smoothstep(0.,.3,d)*smoothstep(0.,.06,u.y);vec3 c=mix(vec3(.9,.16,.04),vec3(1.,.8,.34),smoothstep(.1,.55,d));gl_FragColor=vec4(c*1.25,a);}` })); f.frustumCulled = false; this.scene.add(f);
  }
  islands() {
    const rk = [], w = [], t = [], wd = [];
    for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.28 + rnd(-0.1, 0.1), r = rnd(92, 150), s = rnd(5, 15), x = Math.sin(a) * r, z = Math.cos(a) * r, y = rnd(-8, 40), g = loft([[0, s, s * 0.8], [-s * 0.16, s * 1.04, s * 0.84], [-s * 0.6, s * 0.6, s * 0.5], [-s * 1.35, s * 0.14, s * 0.1]], 10), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (1 + Math.sin(k * 5.1 + i) * 0.13), p.getY(k), p.getZ(k) * (1 + Math.sin(k * 3.3) * 0.13)); rk.push(at(g, x, y, z)); if (i % 2 === 0) { const k = s / 9, ry = rnd(0, 90); w.push(at(box(7, 5, 5), x, y + 2.3 * k, z, 0, ry, 0, k)); t.push(at(this.roof(8, 6, 0, 2.4, 1.4), x, y + 4.8 * k, z, 0, ry, 0, k), at(this.roof(5, 4, 0, 2.2, 1.1), x, y + 9 * k, z, 0, ry, 0, k)); wd.push(at(box(4, 2.4, 3), x, y + 7.9 * k, z, 0, ry, 0, k)); } }
    this.add(rk, this.rock, false); this.add(w, this.M.wall, false); this.add(t, this.M.tile, false); this.add(wd, this.M.wood, false);
    // 斷裂的巨型渾天儀
    const g = [ring(34, 1.1, 90, 4.9), ring(30, 0.8, 80, 5.6).rotateX(1.1), ring(26, 0.7, 70, 4.2).rotateY(1.2)]; for (let i = 0; i < 40; i++) { const a = (i / 40) * 4.9; g.push(at(box(0.5, 2.8, 0.7), Math.cos(a) * 34, Math.sin(a) * 34, 0, 0, 0, (a * 180) / Math.PI + 90)); }
    this.astro = this.add(g, new THREE.MeshStandardMaterial({ color: '#a98a52', metalness: 0.85, roughness: 0.4, fog: true }), false); this.astro.position.set(-46, 34, 118); this.astro.rotation.set(0.25, 0.4, 0.3);
  }
  collide(p, r) { for (const [x, z, R] of this.col) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > 1e-4) { p.x = x + (dx / d) * m; p.z = z + (dz / d) * m; } } }
  update(dt, p) {
    this.time.value += dt; this.astro.rotation.z += dt * 0.012;
    const s = this.sun, k = 40 / 2048, x = Math.round(p.x / k) * k, z = Math.round(p.z / k) * k; s.target.position.set(x, 0, z); s.position.copy(this.sunDir).multiplyScalar(38).add(s.target.position);
  }
}
