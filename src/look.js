// 畫風層：前幾代無雙的質感＝「明暗畫在模型上」＋霧面材質＋偏褐的戰場色調。
// 1) 載入時把環境遮蔽烘進頂點（aOcc），執行時零成本  2) 全域改寫標準材質的收尾，統一調色
import * as THREE from 'three';
const C = THREE.ShaderChunk, add = (k, s) => { C[k] += '\n' + s; };
add('uv_pars_vertex', '#define LOOKV\nattribute float aOcc;varying float vOcc;');
add('begin_vertex', '#ifdef LOOKV\nvOcc=aOcc;\n#endif');
add('uv_pars_fragment', '#define LOOKF\nvarying float vOcc;');
// 凹處壓暗並偏暖褐，像手繪貼圖的陰影；凹處同時失去光澤
add('color_fragment', '#if defined(LOOKF)&&defined(STANDARD)\nfloat occ=clamp(vOcc,0.,1.);\n#ifdef SOFTOCC\nocc*=SOFTOCC;\n#endif\ndiffuseColor.rgb*=mix(vec3(1.06),vec3(.25,.185,.16),occ);\n#endif');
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
  data.forEach((d, n) => { const a = new Float32Array(d.c); for (let i = 0; i < d.c; i++) a[i] = Math.min(1, Math.max(0, (d.W[i] ? d.O[i] / d.W[i] : 0.6) - 0.06) * gain); L[n].geometry.setAttribute('aOcc', new THREE.BufferAttribute(a, 1)); });
}

// ── 手繪感底圖：灰階，乘上材質顏色使用。每種只產生一次，所有角色共用
const H = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }, memo = {};
export function paintTex(kind) {
  return (memo[kind] ||= (() => {
    const w = 512, c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.fillStyle = { metal: '#b4afa8', steel: '#c9c7c2', cloth: '#c2bcb4', leather: '#aaa39c' }[kind]; g.fillRect(0, 0, w, w);
    const blot = (n, r, d, l, a) => { for (let i = 0; i < n; i++) { const x = H(i * 3 + n) * w, y = H(i * 7 + n) * w, q = r * (0.3 + H(i * 5)); for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { if (x + ox + q < 0 || x + ox - q > w || y + oy + q < 0 || y + oy - q > w) continue; const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q), s = H(i * 11) > 0.5 ? l : d; k.addColorStop(0, `rgba(${s},${a * (0.4 + H(i))})`); k.addColorStop(1, `rgba(${s},0)`); g.fillStyle = k; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } } };
    if (kind === 'steel') blot(60, 110, '90,84,80', '255,252,244', 0.22);
    if (kind === 'metal') { blot(90, 90, '52,40,32', '235,228,214', 0.42); blot(260, 22, '60,38,22', '250,244,230', 0.4); for (let i = 0; i < 900; i++) { const a = H(i * 13) * 6.3, l = 4 + H(i * 17) * 34, x = H(i * 19) * w, y = H(i * 23) * w; g.strokeStyle = i % 3 ? `rgba(40,32,28,${H(i) * 0.5})` : `rgba(255,250,238,${H(i) * 0.6})`; g.lineWidth = 0.5 + H(i + 1) * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
    if (kind === 'cloth') { for (let i = 0; i < 46; i++) { const x = H(i * 3) * w, q = 7 + H(i * 5) * 30, l = g.createLinearGradient(x - q, 0, x + q, 0), s = i % 2 ? '40,26,22' : '255,246,228'; l.addColorStop(0, `rgba(${s},0)`); l.addColorStop(0.5, `rgba(${s},${i % 2 ? 0.34 : 0.24})`); l.addColorStop(1, `rgba(${s},0)`); g.fillStyle = l; g.fillRect(x - q, 0, q * 2, w); } blot(120, 50, '58,40,26', '240,230,212', 0.24); for (let y = 0; y < w; y += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + H(y) * 0.1})`; g.fillRect(0, y, w, 1); g.fillRect(y, 0, 1, w); } }
    if (kind === 'leather') { blot(160, 60, '40,26,18', '230,210,186', 0.34); blot(900, 9, '30,18,12', '220,200,178', 0.4); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  })());
}
// 沒有專屬貼圖的材質補上手繪底圖，並壓掉塑膠感
const KIND = { cloth: 'cloth', red: 'cloth', dark: 'metal', gold: 'metal', steel: 'steel', bone: 'metal', lacquer: 'metal', plate: 'metal', leather: 'leather' };
const SOFT = { hair: '.4', tail: '.4', skin: '.7', face: '.75', bone: '.45', fang: '.4', steel: '.6', edge: '.6' };
export function paintMaterials(M) {
  for (const k in M) { const m = M[k]; if (!m?.isMeshStandardMaterial) continue; if (!m.map && KIND[k]) { m.map = paintTex(KIND[k]); m.color.multiplyScalar(1.7); m.color.r = Math.min(1, m.color.r); m.color.g = Math.min(1, m.color.g); m.color.b = Math.min(1, m.color.b); } if (m.isMeshPhysicalMaterial) m.clearcoat = 0; m.metalness *= 0.78; if (SOFT[k]) m.defines = { ...m.defines, SOFTOCC: SOFT[k] }; m.roughness = Math.min(1, m.roughness * 1.18 + 0.05); }
  return M;
}
