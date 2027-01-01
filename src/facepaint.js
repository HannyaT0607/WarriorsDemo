// 手繪臉部貼圖：五官的深淺全部畫在貼圖裡，任何打光下都看得清楚。
// 座標沿用頭部雕塑的 (x, y)（公尺），各角色只傳參數；特殊記號（血污、刺青）用 after 疊上去
export function paintFace(g, w, h, o) {
  const { EX, EY } = o, dr = o.frown ?? 0, H = (i) => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
  const X = (x) => w * (0.5 + x / 0.2), Y = (y) => h - ((y + 0.01) / 0.29) * h, K = w / 0.2, KY = h / 0.29;
  const dab = (x, y, rx, ry, c, a, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.scale(rx * K, ry * KY); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(0.5, `rgba(${c},${a * 0.52})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const stroke = (P, W, c) => { g.strokeStyle = c; g.lineWidth = W * K; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(P[0][0]), Y(P[0][1])); for (let i = 1; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; g.quadraticCurveTo(X(a[0]), Y(a[1]), X(i === P.length - 2 ? b[0] : (a[0] + b[0]) / 2), Y(i === P.length - 2 ? b[1] : (a[1] + b[1]) / 2)); } g.stroke(); };
  const soft = (P, W, c, a, n = 5) => { for (let i = n; i > 0; i--) stroke(P, (W * i) / n, `rgba(${c},${a / n})`); };
  const S = o.shade, D = o.deep, L = o.light, R = o.blush, k = o.hard ?? 1; // k：骨相硬度
  g.fillStyle = o.skin; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) dab((H(i) - 0.5) * 0.2, H(i + 50) * 0.27, 0.002 + H(i + 9) * 0.009, 0.002 + H(i + 4) * 0.008, H(i + 2) > 0.5 ? S : L, 0.05); // 皮膚斑駁
  for (let i = 0; i < 2200; i++) { const a = H(i + 300); g.fillStyle = a > 0.5 ? `rgba(${L},.07)` : `rgba(${D},.07)`; g.beginPath(); g.arc(H(i) * w, H(i + 60) * h, 0.6 + a * 1.5, 0, 7); g.fill(); } // 毛孔
  dab(0, 0.184, 0.055, 0.03, L, 0.42); for (const s of [-1, 1]) { dab(s * 0.032, 0.172, 0.026, 0.017, L, 0.3); dab(s * 0.062, 0.168, 0.02, 0.026, D, 0.34); } // 額丘、太陽穴
  dab(0, 0.05, 0.075, 0.03, o.jaw || S, 0.22); // 下半臉偏冷
 dab(0, 0.214, 0.12, 0.022, D, 0.75); // 額頭亮面、髮際陰影
  for (const s of [-1, 1]) {
    dab(s * 0.088, 0.12, 0.036, 0.11, D, 0.85); dab(s * 0.078, 0.07, 0.034, 0.06, D, 0.62 * k); // 側臉收窄
    dab(s * 0.052, 0.084, 0.03, 0.0115, D, 0.5 * k, s * 0.75); // 顴骨下斜影
    dab(s * 0.044, 0.1085, 0.02, 0.012, L, 0.5); dab(s * 0.046, 0.1, 0.022, 0.014, R, o.blushA ?? 0.25); // 顴骨亮面、腮
    // 眼窩：眉骨下最深，往外淡
    dab(s * EX, EY + 0.0085, 0.03, 0.013, D, 0.62); dab(s * (EX - 0.004), EY + 0.011, 0.022, 0.0085, D, 0.5 * k); dab(s * 0.0155, EY + 0.006, 0.0105, 0.016, D, 0.72 * k); dab(s * (EX + 0.0175), EY + 0.002, 0.014, 0.012, D, 0.4);
    if (o.shadow) dab(s * (EX + 0.008), EY + 0.0055, 0.0235, 0.0095, o.shadow, 0.7);
    dab(s * (EX + 0.003), EY + 0.0125, 0.014, 0.0034, L, 0.32); // 上眼皮亮面
    soft([[s * (EX - 0.0165), EY + 0.0025], [s * (EX - 0.008), EY + 0.0098], [s * (EX + 0.006), EY + 0.0108], [s * (EX + 0.021), EY + 0.005]], 0.0026, D, 0.85); // 眼褶
    soft([[s * (EX - 0.014), EY - 0.0085], [s * (EX - 0.002), EY - 0.0122], [s * (EX + 0.014), EY - 0.0088]], 0.005, S, 0.6); dab(s * EX, EY - 0.0155, 0.016, 0.004, L, 0.28); // 臥蠶
    if (o.rings) { soft([[s * (EX - 0.015), EY - 0.007], [s * (EX - 0.003), EY - 0.0155], [s * (EX + 0.014), EY - 0.0125]], 0.0095, o.shadow || D, o.rings); soft([[s * (EX - 0.013), EY - 0.013], [s * (EX - 0.001), EY - 0.0195], [s * (EX + 0.013), EY - 0.0165]], 0.0022, D, o.rings * 0.8); } // 黑眼圈與眼袋
    soft([[s * (EX - 0.0188), EY - 0.0012], [s * (EX - 0.0205), EY - 0.0034]], 0.0022, '120,46,44', 0.8, 3); // 淚阜
    soft([[s * (EX - 0.017), EY + 0.0008], [s * (EX - 0.006), EY + 0.0072], [s * (EX + 0.008), EY + 0.0078], [s * (EX + 0.0225), EY + 0.0036]], 0.0042, '22,10,12', 0.85); // 上睫影，眼神變深
    soft([[s * (EX + 0.019), EY + 0.003], [s * (EX + 0.027), EY + 0.0058]], 0.0016, '26,12,14', 0.8, 3); // 眼尾
    // 鼻側、鼻翼、鼻孔
    soft([[s * 0.0125, EY + 0.012], [s * 0.0098, EY - 0.006], [s * 0.0102, 0.106], [s * 0.0142, 0.0975]], 0.0088, D, 0.7 * (0.7 + 0.3 * k)); soft([[s * 0.0145, 0.1005], [s * 0.017, 0.0955], [s * 0.0135, 0.0905]], 0.0032, D, 0.8);
    dab(s * 0.0067, 0.0895, 0.0052, 0.0026, '38,12,10', 0.95); dab(s * 0.0105, 0.0965, 0.0034, 0.0032, L, 0.35);
    if (o.fold) soft([[s * 0.018, 0.096], [s * 0.025, 0.083], [s * 0.028, 0.07]], 0.0042, D, o.fold); // 法令
    soft([[s * 0.006, 0.0885], [s * 0.0046, 0.08]], 0.0032, S, 0.5);
    dab(s * 0.0235, 0.0672 - dr * 1.8, 0.006, 0.005, D, 0.5); // 嘴角
    // 眉：先鋪底再一根根畫
    const B = o.brow, at = (t) => { const q = t * (B.length - 1), i = Math.min(B.length - 2, q | 0), f = q - i; return [0, 1, 2].map((c) => B[i][c] + (B[i + 1][c] - B[i][c]) * f); };
    for (let i = 0; i < 46; i++) { const [x, y, t] = at(i / 45); dab(s * x, y, t * 1.15, t * 0.85, o.browC, 0.34); }
    for (let i = 0; i < 190; i++) { const f = H(i + 3), [x, y, t] = at(f), y0 = y + (H(i + 77) - 0.5) * t * 1.35, l = 0.0035 + H(i + 5) * 0.0042, a = 1.25 - f * 1.05; stroke([[s * x, y0], [s * (x + Math.cos(a) * l * 0.5), y0 + Math.sin(a) * l * 0.55], [s * (x + Math.cos(a * 0.7) * l), y0 + Math.sin(a * 0.7) * l * 0.8]], 0.0006 + H(i) * 0.0005, `rgba(${o.browC},${0.45 + H(i + 8) * 0.5})`); }
  }
  // 鼻樑與鼻頭
  soft([[0, EY + 0.018], [0, EY], [0, 0.1055]], 0.0046, L, 0.75); dab(0, 0.099, 0.0078, 0.0062, R, 0.3); dab(0, 0.0992, 0.0046, 0.004, L, 0.8); dab(0, 0.0875, 0.012, 0.0038, D, 0.75);
  // 唇
  const M = 0.0682, W = o.mouthW ?? 0.0215, lip = (up) => { g.beginPath(); g.moveTo(X(-W), Y(M - dr)); if (up) { g.quadraticCurveTo(X(-W * 0.5), Y(M + 0.0062), X(-W * 0.17), Y(M + 0.0072)); g.quadraticCurveTo(X(0), Y(M + 0.0052), X(W * 0.17), Y(M + 0.0072)); g.quadraticCurveTo(X(W * 0.5), Y(M + 0.0062), X(W), Y(M - dr)); } else g.bezierCurveTo(X(-W * 0.5), Y(M - 0.0125), X(W * 0.5), Y(M - 0.0125), X(W), Y(M - dr)); g.closePath(); };
  dab(0, 0.0675, 0.03, 0.016, S, 0.3); g.save(); g.filter = 'blur(2px)'; g.fillStyle = o.lip[0]; lip(1); g.fill(); g.fillStyle = o.lip[1]; lip(0); g.fill(); g.restore();
  for (let i = 0; i < 26; i++) { const x = (H(i + 90) - 0.5) * W * 1.5, u = H(i) > 0.45; soft([[x, M + (u ? 0.0005 : -0.0008)], [x * 1.04, M + (u ? 0.0045 : -0.0062)]], 0.0005, '40,10,14', 0.35, 2); } // 唇紋
  dab(0, 0.0762, 0.004, 0.0032, D, 0.3); dab(0.001, 0.0632, 0.0095, 0.0024, '255,214,196', 0.55); dab(0, 0.0735, 0.005, 0.0016, '255,206,186', 0.4);
  soft([[-W * 1.06, M + 0.0004 - dr * 1.3], [-W * 0.45, M - 0.0001], [0, M + 0.0006 + dr * 0.3], [W * 0.45, M - 0.0001], [W * 1.06, M + 0.0004 - dr * 1.3]], 0.0024, '36,8,10', 1.6);
  dab(0, 0.0535, 0.0155, 0.0055, D, 0.62); dab(0, 0.037, 0.0165, 0.0115, L, 0.5); dab(0, 0.006, 0.07, 0.018, D, 0.95); // 唇下、下巴、頷底
  if (o.stubble) { for (let i = 0; i < 2600; i++) { const a = (H(i) - 0.5) * 0.124, y = 0.008 + H(i + 31) * 0.078, d = Math.hypot(a / 0.062, (y - 0.04) / 0.045); if (d < 0.55 || d > 1.15 && y < 0.05 || (Math.abs(a) < 0.022 && y > 0.058 && y < 0.076)) continue; g.fillStyle = `rgba(${o.browC},${0.1 + H(i + 6) * 0.3 * o.stubble})`; g.fillRect(X(a), Y(y), 1.6, 2.6); } }
  o.after?.({ g, X, Y, dab, soft, stroke, H });
}
// 眼珠：上緣壓眼瞼影，虹膜下半亮
export function paintEye(g, w, h, { iris, r = 48, white = '#cfc5bb', glow }) {
  g.fillStyle = white; g.fillRect(0, 0, w, h); let l = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5); l.addColorStop(0, 'rgba(110,50,44,0)'); l.addColorStop(1, 'rgba(110,50,44,.8)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2 + 2); l = g.createLinearGradient(0, -r, 0, r); l.addColorStop(0, iris[0]); l.addColorStop(0.5, iris[1]); l.addColorStop(1, iris[2]); g.fillStyle = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = iris[0]; g.lineWidth = 7; g.stroke();
  for (let i = 0; i < 60; i++) { const a = i * 0.1047; g.strokeStyle = i % 2 ? 'rgba(255,240,210,.16)' : 'rgba(0,0,0,.3)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); g.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); g.stroke(); }
  g.fillStyle = '#060304'; g.beginPath(); g.arc(0, 0, glow ? r * 0.24 : r * 0.42, 0, 7); g.fill(); g.restore();
  l = g.createLinearGradient(0, h * 0.28, 0, h * 0.56); l.addColorStop(0, 'rgba(14,5,6,.95)'); l.addColorStop(1, 'rgba(14,5,6,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = glow ? 'rgba(255,220,180,.9)' : 'rgba(255,252,244,.95)'; g.beginPath(); g.ellipse(w / 2 - 14, h / 2 - 8, 6, 7, 0.3, 0, 7); g.fill();
}
