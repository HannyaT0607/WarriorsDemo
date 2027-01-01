// 高頻小特效（火花、陶片、塵土）自己做，單一 draw call 撐住百人同時命中。
import * as THREE from 'three';
const rnd = (a, b) => a + Math.random() * (b - a), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
class Sprites { // 沿速度方向拉長的面片
  constructor(scene, n, frag, blend) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0, m: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 0, k: 0, dr: 1 }));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('a', this.a); g.setAttribute('b', this.b);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, vertexShader: `attribute vec4 a,b;varying vec2 u;varying vec2 k;void main(){u=position.xy;k=vec2(a.w>0.?b.w:0.,fract(a.x*7.3+a.z));vec4 p=viewMatrix*vec4(a.xyz,1.);vec2 v=(viewMatrix*vec4(b.xyz,0.)).xy;float l=length(v);vec2 d=l>.001?v/l:vec2(0.,1.);float w=a.w*(l>.001?.16:1.);vec2 o=d*position.y*(a.w+l*.045)+vec2(d.y,-d.x)*position.x*w;p.xy+=o*step(.0001,a.w);gl_Position=projectionMatrix*p;}`, fragmentShader: `varying vec2 u;varying vec2 k;void main(){${frag}}` });
    const m = (this.mesh = new THREE.Mesh(g, this.mat)); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  }
  add(o) { Object.assign(this.d[this.i], { g: 0, dr: 1, grow: 0 }, o, { l: o.m }); this.i = (this.i + 1) % this.n; }
  update(dt) { const A = this.a.array, B = this.b.array; this.d.forEach((p, i) => { const k = i * 4; if (p.l <= 0) { A[k + 3] = 0; return; } p.l -= dt; p.vy -= p.g * dt; const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g && p.y < 0.03) { p.y = 0.03; p.vy *= -0.4; } p.s += p.grow * dt; const t = Math.max(0, p.l / p.m); A[k] = p.x; A[k + 1] = p.y; A[k + 2] = p.z; A[k + 3] = p.s; B[k] = p.grow ? 0 : p.vx; B[k + 1] = p.grow ? 0 : p.vy; B[k + 2] = p.grow ? 0 : p.vz; B[k + 3] = t; }); this.a.needsUpdate = this.b.needsUpdate = true; }
}
export class Particles {
  constructor(scene) {
    this.sp = new Sprites(scene, 700, 'float d=max(0.,1.-length(u));float c=pow(d,1.4)*k.x;vec3 h=mix(vec3(1.,.42,.1),vec3(1.,.93,.7),d*k.x);gl_FragColor=vec4(h,min(1.,c*2.4));', THREE.AdditiveBlending);
    this.du = new Sprites(scene, 220, 'float r=length(u);float n=sin(u.x*5.+k.y*30.)*sin(u.y*4.-k.y*17.)*.14;float d=smoothstep(1.,.15,r+n);gl_FragColor=vec4(mix(vec3(.50,.43,.33),vec3(.80,.72,.58),u.y*.4+.5),d*.34*k.x);', THREE.NormalBlending);
    const n = (this.N = 520); this.sh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.1), new THREE.MeshStandardMaterial({ color: '#5a5148', roughness: 0.9, flatShading: true }), n); this.sh.frustumCulled = false; this.sh.castShadow = true; this.sh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.sh);
    this.d = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0;
  }
  hit(x, y, z, dx, dz, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(3, 11); this.sp.add({ x, y, z, vx: dx * v * 0.7 + Math.cos(a) * v * 0.6, vy: rnd(-1, 6), vz: dz * v * 0.7 + Math.sin(a) * v * 0.6, s: rnd(0.08, 0.2), m: rnd(0.18, 0.45), g: 16, dr: 3 }); } this.shard(x, y, z, 1, 3); }
  dust(p, n, s) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.du.add({ x: p.x + Math.cos(a) * 0.2, y: 0.15, z: p.z + Math.sin(a) * 0.2, vx: Math.cos(a) * s * 1.6, vy: rnd(0.3, 1), vz: Math.sin(a) * s * 1.6, s: rnd(0.25, 0.45) * s, m: rnd(0.5, 0.9), dr: 3, grow: 1.1 * s }); } }
  shard(x, y, z, n, v) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(0.3, 1) * v; Object.assign(this.d[this.i], { l: rnd(0.7, 1.4), x: x + rnd(-0.3, 0.3), y: y + rnd(0, 0.3), z: z + rnd(-0.3, 0.3), vx: Math.cos(a) * r, vy: rnd(1.5, 4.5), vz: Math.sin(a) * r, s: rnd(0.4, 1.5), rx: rnd(0, 6), ry: rnd(0, 6), w: rnd(-12, 12) }); this.i = (this.i + 1) % this.N; } }
  shatter(x, y, z, n) { this.shard(x, y, z, n, 3.4); this.dust({ x, z }, 2, 1.1); }
  update(dt) {
    this.sp.update(dt); this.du.update(dt);
    this.d.forEach((p, i) => { if (p.l <= 0 && p.off) return; p.off = p.l <= 0; if (p.l > 0) { p.l -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.w * dt; p.ry += p.w * 0.7 * dt; if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.5; } _s.setScalar(p.s * Math.min(1, p.l * 3)); } else _s.setScalar(0); _m.compose(_p.set(p.x || 0, p.y || 0, p.z || 0), _q.setFromEuler(_e.set(p.rx || 0, p.ry || 0, 0)), _s); this.sh.setMatrixAt(i, _m); });
    this.sh.instanceMatrix.needsUpdate = true;
  }
}
