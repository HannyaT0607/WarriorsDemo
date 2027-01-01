// 畫風層：前幾代無雙的質感＝「明暗畫在模型上」＋霧面材質＋偏褐的戰場色調。
// 1) 載入時把環境遮蔽烘進頂點（aOcc），執行時零成本  2) 全域改寫標準材質的收尾，統一調色
import * as THREE from 'three';
const C = THREE.ShaderChunk, add = (k, s) => { C[k] += '\n' + s; };
add('uv_pars_vertex', '#define LOOKV\nattribute vec2 aOcc;varying vec2 vOcc;');
add('begin_vertex', '#ifdef LOOKV\nvOcc=aOcc;\n#endif');
add('uv_pars_fragment', '#define LOOKF\nvarying vec2 vOcc;');
// 凹處壓暗並偏暖褐，像手繪貼圖的陰影；凹處同時失去光澤
add('color_fragment', '#if defined(LOOKF)&&defined(STANDARD)\nfloat occ=clamp(vOcc.x,0.,1.),edg=clamp(vOcc.y,0.,1.);\n#ifdef SOFTOCC\nocc*=SOFTOCC;\n#endif\ndiffuseColor.rgb*=mix(vec3(1.06),vec3(.25,.185,.16),occ);\n#ifdef EDGE\ndiffuseColor.rgb*=1.+edg*float(EDGE);\n#endif\n#endif');
// 角色的受光以貼圖為主：把部分固有色直接當作自發光，打光只負責輔助
add('emissivemap_fragment', '#ifdef PAINTED\ntotalEmissiveRadiance+=diffuseColor.rgb*float(PAINTED);\n#endif');
add('roughnessmap_fragment', '#if defined(LOOKF)\nroughnessFactor=mix(max(roughnessFactor,.34),1.,occ*.7);\n#endif');
add('aomap_fragment', '#if defined(LOOKF)&&defined(STANDARD)\nreflectedLight.indirectDiffuse*=1.-occ*.35;reflectedLight.indirectSpecular*=1.-occ*.85;reflectedLight.directSpecular*=1.-occ*.6;\n#endif');
// 調色：略降彩度、S 曲線、暗部帶褐、亮部帶一點日光黃
add('fog_fragment', '#ifdef STANDARD\n{vec3 c=clamp(gl_FragColor.rgb,0.,1.);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.9);c=mix(c,c*c*(3.-2.*c),.42);c+=vec3(.026,.018,.01)*(1.-l)*(1.-l);c*=mix(vec3(1.),vec3(1.03,1.,.95),l);gl_FragColor.rgb=c;}\n#endif');

// ── 環境遮蔽烘焙：從多個方向拍深度圖，逐頂點比對被擋住多少
const dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float z;void main(){vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float z;void main(){gl_FragColor=vec4(z,0.,0.,1.);}' });
export function bake(renderer, meshes, o = {}) {

  const { dirs = 36, size = 384, range = 0.16, bias = 0.006, gain = 1.5, floor = false } = o, S = new THREE.Scene(), bx = new THREE.Box3(), L = [];
  for (const m of meshes) { if (!m.geometry?.attributes.normal || m.isInstancedMesh) continue; m.updateWorldMatrix(true, false); const c = new THREE.Mesh(m.geometry, dm); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.frustumCulled = false; S.add(c); m.geometry.computeBoundingBox(); bx.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); L.push(m); }
  if (!L.length) return;
  const ctr = bx.getCenter(new THREE.Vector3()), R = bx.getSize(new THREE.Vector3()).length() / 2 + 0.02, cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.01, R * 4), rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType, magFilter: 1003, minFilter: 1003 }), px = new Float32Array(size * size * 4);
  if (floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(R * 4, R * 4).rotateX(-Math.PI / 2), dm); S.add(f); }
  const V = new THREE.Vector3(), NM = new THREE.Matrix3(), data = L.map((m) => { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, c = p.count, P = new Float32Array(c * 3), Q = new Float32Array(c * 3); NM.getNormalMatrix(m.matrixWorld); for (let i = 0; i < c; i++) { V.fromBufferAttribute(n, i).applyMatrix3(NM).normalize().toArray(Q, i * 3); V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); } return { c, P, Q, O: new Float32Array(c), W: new Float32Array(c) }; });
  const cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(rt);
  const sky = new THREE.Color(1e4, 1e4, 1e4); S.background = null;
  for (let k = 0; k < dirs; k++) {
    const y = 1 - ((k + 0.5) / dirs) * (floor ? 1.05 : 1.75), q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, dx = Math.cos(a) * q, dy = y, dz = Math.sin(a) * q;
    cam.position.set(ctr.x + dx * R * 2, ctr.y + dy * R * 2, ctr.z + dz * R * 2); cam.up.set(0, Math.abs(dy) > 0.95 ? 0 : 1, Math.abs(dy) > 0.95 ? 1 : 0); cam.lookAt(ctr); cam.updateMatrixWorld(); renderer.setClearColor(sky, 1); renderer.clear(); renderer.render(S, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    const e = cam.matrixWorldInverse.elements, h = size / 2, wy = 0.55 + 0.45 * dy;
    for (const d of data) for (let i = 0, j = 0; i < d.c; i++, j += 3) {
      const nl = d.Q[j] * dx + d.Q[j + 1] * dy + d.Q[j + 2] * dz; if (nl < 0.08) continue;
      const b = bias * (1.2 + 1.2 * (1 - nl)), X = d.P[j] + d.Q[j] * b, Y = d.P[j + 1] + d.Q[j + 1] * b, Z = d.P[j + 2] + d.Q[j + 2] * b;
      const u = ((e[0] * X + e[4] * Y + e[8] * Z + e[12]) / R + 1) * h, v = ((e[1] * X + e[5] * Y + e[9] * Z + e[13]) / R + 1) * h, z = -(e[2] * X + e[6] * Y + e[10] * Z + e[14]); if (u < 0 || v < 0 || u >= size || v >= size) continue;
      const s = px[((v | 0) * size + (u | 0)) * 4], t = z - s, w = nl * wy; d.W[i] += w; if (s > 0.02 && s < R * 4 && t > b) d.O[i] += w * (t < range ? 1 : range / t);
    }
  }
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = au; rt.dispose();
  data.forEach((d, n) => { const a = new Float32Array(d.c * 2), E = o.edge ? edges(d, L[n].geometry.index) : null; for (let i = 0; i < d.c; i++) { a[i * 2 + 1] = E ? E[i] : 0; a[i * 2] = Math.min(1, Math.max(0, (d.W[i] ? d.O[i] / d.W[i] : 0.6) - 0.06) * gain); } L[n].geometry.setAttribute('aOcc', new THREE.BufferAttribute(a, 2)); });
}
// 凸稜程度：鄰點平均落在切面下方多少 → 畫成磨亮的邊緣
function edges({ c, P, Q }, index) {
  const id = new Uint32Array(c), m = new Map(), f = (v) => Math.round(v * 4000); let u = 0;
  for (let i = 0; i < c; i++) { const j = i * 3, k = (f(P[j]) + 20000) * 1099511 + (f(P[j + 1]) + 20000) * 40009 + f(P[j + 2]); let q = m.get(k); if (q === undefined) m.set(k, (q = u++)); id[i] = q; }
  const N = new Float32Array(u * 3), S = new Float32Array(u), W = new Float32Array(u), R = new Uint32Array(u); for (let i = 0; i < c; i++) { R[id[i]] = i; for (let a = 0; a < 3; a++) N[id[i] * 3 + a] += Q[i * 3 + a]; }
  for (let i = 0; i < u; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let a = 0; a < 3; a++) N[i * 3 + a] /= l; }
  const go = (a, b) => { const A = id[a], B = id[b]; if (A === B) return; const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = Math.hypot(x, y, z); S[A] -= x * N[A * 3] + y * N[A * 3 + 1] + z * N[A * 3 + 2]; W[A] += l; S[B] += x * N[B * 3] + y * N[B * 3 + 1] + z * N[B * 3 + 2]; W[B] += l; };
  const n = index ? index.count : c, I = (k) => (index ? index.getX(k) : k); for (let k = 0; k < n; k += 3) { go(I(k), I(k + 1)); go(I(k + 1), I(k + 2)); go(I(k + 2), I(k)); }
  const out = new Float32Array(c); for (let i = 0; i < c; i++) out[i] = Math.min(1, Math.max(0, S[id[i]] / (W[id[i]] || 1) - 0.07) * 2.2); return out;
}

// ── 手繪貼圖：逐像素畫。布有絨面顆粒與銳利褶痕，金屬有畫上去的反光帶，金飾用色階直接上色
const memo = {}, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const noise = (sd) => { const g = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const v = Math.sin(i * 12.9898 + sd * 78.233) * 43758.5453; g[i] = v - Math.floor(v); } return (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), G = (p, q) => g[((((q % py) + py) % py) * 256 + (((p % px) + px) % px)) & 65535], p = G(i, j), q = G(i + 1, j), r = G(i, j + 1), t = G(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; }; };
function clouds(w) { // 織錦暗紋：雲紋團花
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineCap = 'round'; const q = w / 4;
  for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) { const X = x * q + (y & 1 ? q / 2 : 0), Y = y * q; for (const s of [-1, 1]) { g.lineWidth = w / 110; g.beginPath(); for (let k = 0; k <= 26; k++) { const t = k / 26, a = t * 8.6 * s + (s < 0 ? Math.PI : 0), r = q * 0.25 * (1 - t * 0.85); g.lineTo(X + s * q * 0.2 + Math.cos(a) * r, Y + Math.sin(a) * r); } g.stroke(); g.lineWidth = w / 160; g.beginPath(); g.moveTo(X + s * q * 0.06, Y + q * 0.2); g.quadraticCurveTo(X + s * q * 0.3, Y + q * 0.5, X + s * q * 0.46, Y + q * 0.18); g.stroke(); } }
  const d = g.getImageData(0, 0, w, w).data, o = new Float32Array(w * w); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o;
}
const RAMP = [[0, 30, 14, 5], [0.25, 92, 50, 14], [0.5, 176, 116, 38], [0.75, 236, 190, 92], [1, 255, 244, 196]];
export function paintTex(kind) {
  return (memo[kind] ||= (() => {
    const w = 512, c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), im = g.createImageData(w, w), d = im.data, A = noise(1), B = noise(2), F = noise(3), pat = kind === 'cloth' || kind === 'lacquer' ? clouds(w) : null;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / w, lo = A(u * 4, v * 4, 4, 4), md = B(u * 14, v * 14, 14, 14), hi = F(u * 64, v * 64, 64, 64), fn = A(u * 200, v * 120, 200, 120); let L, r, k, b;
      if (kind === 'cloth') { const f = Math.abs(Math.sin(Math.PI * (u * 7 + (lo - 0.5) * 0.9 + (B(u * 3, v * 2 + 9, 3, 2) - 0.5) * 0.9))); L = 0.36 + 0.42 * Math.pow(f, 0.6) + (md - 0.5) * 0.14 + (hi - 0.5) * 0.1 + (fn - 0.5) * 0.26 * (0.4 + f) + sm(0.9, 1, f) * 0.14 + pat[y * w + x] * 0.2 * (0.35 + f); L -= sm(0.55, 1, v) * 0.16; r = L * 1.02; k = L; b = L * 0.97; }
      else if (kind === 'gold') { const t = Math.min(1, Math.max(0, 0.5 + (lo - 0.5) * 0.3 + (md - 0.5) * 0.32 + (hi - 0.5) * 0.34 + (fn - 0.5) * 0.3 + Math.sin(v * 12.566 + (md - 0.5)) * 0.2)); let i = 0; while (i < 3 && t > RAMP[i + 1][0]) i++; const q = (t - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0]); [r, k, b] = [1, 2, 3].map((n) => (RAMP[i][n] + (RAMP[i + 1][n] - RAMP[i][n]) * q) / 255); }
      else if (kind === 'stone') { L = 0.74 + (lo - 0.5) * 0.3 + (md - 0.5) * 0.16 + (hi - 0.5) * 0.14 + (fn - 0.5) * 0.1; r = L * 1.02; k = L; b = L * 0.95; }
      else if (kind === 'leather') { L = 0.52 + (md - 0.5) * 0.5 + (hi - 0.5) * 0.42 + (fn - 0.5) * 0.2; r = L * 1.04; k = L * 0.97; b = L * 0.88; }
      else { const band = 0.5 + 0.5 * Math.sin(v * 12.566 - 0.9 + (lo - 0.5) * 2.4), st = kind === 'steel' ? 0.16 : 1; L = 0.36 + 0.36 * band * band + (md - 0.5) * 0.34 * st + (hi - 0.5) * 0.24 * st + (fn - 0.5) * 0.16; if (pat) L += pat[y * w + x] * 0.2; if (kind === 'steel') L = L * 0.7 + 0.34; const ru = sm(0.66, 0.85, md * 0.6 + hi * 0.4) * 0.5 * st; r = L * (1 + ru * 0.25); k = L * (1 - ru * 0.25); b = L * (1 - ru * 0.5); }
      const i = (y * w + x) * 4; d[i] = r * 255; d[i + 1] = k * 255; d[i + 2] = b * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); g.globalAlpha = 0.5; if (kind !== 'cloth' && kind !== 'leather' && kind !== 'stone') for (let i = 0; i < 520; i++) { const q = (n) => { const e = Math.sin(i * 12.9 + n * 78.2) * 43758.5; return e - Math.floor(e); }, a = q(1) * 6.28, l = 4 + q(2) * 30, x = q(3) * w, y = q(4) * w; g.strokeStyle = i % 3 ? 'rgba(18,12,10,.7)' : 'rgba(255,248,230,.85)'; g.lineWidth = 0.5 + q(5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  })());
}
// 把織紋疊進角色自己畫的布料貼圖
export function weaveOver(g, w, h, a = 0.85, n = 1) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a; const im = paintTex('cloth').image; for (let y = 0; y < h; y += w / n) for (let x = 0; x < w; x += w / n) g.drawImage(im, x, y, w / n, w / n); g.restore(); }
// 髮絲貼圖：[暗底, 中間, 亮絲]，沿髮長有兩道畫上去的光澤帶
export function hairTex(a, b, c, tips) {
  const w = 256, h = 512, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), q = (n) => { const e = Math.sin(n * 127.1) * 43758.5; return e - Math.floor(e); }; g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const x = q(i) * w, l = g.createLinearGradient(0, 0, 0, h), z = q(i + 7), hot = z > 0.62; l.addColorStop(0, a); for (const [p, e] of [[0.24 + q(i + 2) * 0.1, 0.13], [0.66 + q(i + 3) * 0.1, 0.1]]) { l.addColorStop(Math.max(0, p - e), a); l.addColorStop(p, hot ? c : b); l.addColorStop(Math.min(1, p + e), a); } l.addColorStop(1, a); g.strokeStyle = l; g.globalAlpha = 0.35 + z * 0.6; g.lineWidth = 0.8 + q(i + 5) * 2.4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 2, h); g.stroke(); }
  g.globalAlpha = 0.7; for (let i = 0; i < 90; i++) { const x = q(i + 900) * w; g.strokeStyle = '#040203'; g.lineWidth = 0.8 + q(i) * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 2, h); g.stroke(); } g.globalAlpha = 1;
  if (tips) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const x = (i / 25) * w, e = h * (0.2 + q(i * 7) * 0.62), W = 4 + q(i) * 13; g.beginPath(); g.moveTo(x - W, h); g.lineTo(x + (q(i + 2) - 0.5) * 12, h - e); g.lineTo(x + W, h); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// 套用：[貼圖, 顏色倍率, 邊緣提亮, 固有色自發光, 凹陷柔化]
const SPEC = { cloth: ['cloth', 1.75, 0.5, 0.26], red: ['cloth', 1.75, 0.5, 0.26], dark: ['metal', 1.9, 1.5, 0.2], gold: ['gold', 0, 0.9, 0.24], bone: ['gold', 0, 0.9, 0.24, 0.5], steel: ['steel', 1.1, 1.2, 0.2, 0.6], edge: [null, 1, 1, 0.22, 0.6], lacquer: ['lacquer', 2, 1.6, 0.22], plate: ['metal', 1.9, 1.6, 0.22], iron: [null, 1, 1.5, 0.26], leather: ['leather', 1.9, 1, 0.2], yellow: [null, 1, 0.5, 0.26], hair: [null, 1, 0, 0.3, 0.4], tail: [null, 1, 0, 0.3, 0.4], skin: [null, 1, 0, 0.34, 0.75], face: [null, 1, 0, 0.42, 0.55], body: [null, 1, 0, 0.34, 0.7], robe: [null, 1, 0.6, 0.28], lining: ['cloth', 1.6, 0.4, 0.22], feather: [null, 1, 0.9, 0.2, 0.6], pants: [null, 1, 0.4, 0.24], wrap: ['cloth', 1.3, 0.5, 0.22], fang: [null, 1, 0.5, 0.2, 0.4] };
export function paintMaterials(M) {
  for (const k in M) {
    const m = M[k]; if (!m?.isMeshStandardMaterial) continue; const [t, mul, ed, em, soft] = SPEC[k] || [null, 1, 0.5, 0.22]; if (m.isMeshPhysicalMaterial) m.clearcoat = 0;
    if (t && !m.map) { m.map = paintTex(t); if (mul) { m.color.multiplyScalar(mul); for (const q of 'rgb') m.color[q] = Math.min(1, m.color[q]); } else m.color.set('#fff'); }
    m.metalness = ['gold', 'bone'].includes(k) ? 0.3 : m.metalness * 0.55; m.roughness = Math.min(1, m.roughness * 1.18 + 0.05); m.roughnessMap = null; if (m.bumpMap) m.bumpScale *= 1.3;
    m.defines = { ...m.defines, PAINTED: em.toFixed(2), ...(ed && { EDGE: ed.toFixed(2) }), ...(soft && { SOFTOCC: soft.toFixed(2) }) };
  }
  return M;
}
