/* Porsche 924 – parametrický model. Osi: x dopredu, y hore, z vpravo; metre; počiatok na zemi v strede rázvoru.
   Krivky karosérie sú odčítané z bočného výkresu (mriežka gx, gy) a kalibrované na rázvor 2400 mm. */
const T = THREE, PI = Math.PI;
const GX = g => g > 369.5 ? 1.2 + (g - 369.5) * .00913 : g < 120 ? -1.2 - (120 - g) * .00902 : (g - 244.75) * .00962;
const GY = g => (148.5 - g) * .0093;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* monotónna kubická interpolácia */
function pchip(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return v => {
    v = clamp(v, x[0], x[n - 1]); let i = 0; while (i < n - 2 && v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, a = t * t * t, b = t * t;
    return (2 * a - 3 * b + 1) * y[i] + (a - 2 * b + t) * h * m[i] + (3 * b - 2 * a) * y[i + 1] + (a - b) * h * m[i + 1];
  };
}
/* Gaussovo vyhladenie odčítaných kriviek: bez neho odlesky na laku robia vlny. sg(x) je šírka okna v metroch */
function silk(f, a, b, sg) {
  const h = .005, n = Math.round((b - a) / h), v = [];
  for (let i = 0; i <= n; i++) { const x = a + i * h, w = sg(x), k = Math.min(3 * w, x - a, b - x); if (k < 1e-4) { v.push(f(x)); continue; } let p = 0, q = 0; for (let j = -10; j <= 10; j++) { const o = j / 10 * k, g = Math.exp(-o * o / 2 / w / w); p += g * f(x + o); q += g; } v.push(p / q); }
  return x => { const t = clamp((x - a) / h, 0, n - 1e-6), i = Math.floor(t), u = t - i, A = v[Math.max(0, i - 1)], B = v[i], C = v[i + 1], E = v[Math.min(n, i + 2)]; return B + .5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - E + u * (3 * (B - C) + E - A))); };
}
const curve = a => pchip(a.map(([g, h]) => [GX(g), GY(h)]));
const centre = silk(pchip([[-1.9893,0.9128],[-1.879,0.9514],[-1.7687,0.9936],[-1.6583,1.036],[-1.548,1.0772],[-1.4377,1.1158],[-1.3274,1.1505],[-1.217,1.1798],[-1.1067,1.2025],[-0.9736,1.2291],[-0.8183,1.2509],[-0.6629,1.2661],[-0.5076,1.2723],[-0.3523,1.2672],[-0.1969,1.2485],[-0.0416,1.2136],[0.0915,1.1433],[0.1914,1.0925],[0.2913,1.0361],[0.3911,0.9761],[0.491,0.9143],[0.6241,0.8773],[0.7362,0.8668],[0.8483,0.8569],[0.9604,0.8465],[1.0725,0.8345],[1.1846,0.82],[1.2968,0.8019],[1.4089,0.7791],[1.521,0.7505],[1.6331,0.7153],[1.7452,0.6723],[1.8573,0.6204],[1.895,0.592],[1.918,0.546]]), -1.9893, 1.918, x => .010 + .050 * sm((x - .68) / .14) * sm((1.86 - x) / .1) + .035 * sm((.12 - x) / .2));
const SGL = x => .008 + .045 * sm((x - .55) / .15) + .03 * sm((-1.36 - x) / .1);
const cant = silk(curve([[31,54],[60,50.5],[100,46],[112,43.5],[122,33],[133,21.5],[150,19.5],[180,18],[220,18.6],[238,21.5],[262,38],[288,57],[300,57.6],[330,60.5],[370,65],[400,72],[425,79.5],[440,87],[448,92]]), GX(31), GX(448), SGL);
const belt = silk(curve([[25,59],[60,57],[112,57],[288,57],[300,57.6],[330,60.5],[370,65],[400,72],[425,79.5],[440,87],[448,92]]), GX(25), GX(448), SGL);
const width = silk(pchip([[-2.1,.775],[-1.95,.797],[-1.6,.829],[-1.2,.8425],[-.4,.8425],[.4,.84],[1.2,.829],[1.5,.814],[1.75,.793],[1.9,.768]]), -2.1, 1.9, () => .09);
const power = silk(pchip([[-2,3],[-1.1,3.4],[-.3,3.4],[.2,2.5],[.6,2.4],[1.3,2.8],[1.65,3.9],[1.9,4.4]]), -2, 1.9, () => .07);
let FLARE = 0;
function side(x, y) {
  const b = belt(x), u = clamp((y - (b - .22)) / .22, 0, 1);
  let w = width(x) - (y < .5 ? .6 * (.5 - y) ** 2 : 0) - lerp(.068, .034, sm((x - 1.25) / .45)) * u * u;
  if (y > b) w -= (y - b) * .39 + .0099 * (1 - Math.exp((b - y) / .05));
  /* vzadu: bok pod hranou takmer zvislý, nad hranou (776 mm, čiarkovaná línia na výkrese) sa plecko láme dovnútra */
  const k = sm((-.55 - x) / .6); if (k > 0) { const sp = (v, r) => v > 8 * r ? v : v < -8 * r ? 0 : r * Math.log(1 + Math.exp(v / r)); w = lerp(w, width(x) - (y < .5 ? .6 * (.5 - y) ** 2 : 0) - .70 * sp(y - .776, .013) + .31 * sp(y - .935, .03), k); }
  const e = Math.exp(-(((x - 1.2) / .43) ** 4)) + Math.exp(-(((x + 1.2) / .43) ** 4));
  return w + FLARE * e * sm((y - .1) / .3) * sm((b + .02 - y) / .22);
}
const zc = x => side(x, cant(x));
/* vpredu profil sleduje vyklenutie nosa, takže predná hrana je vodorovná po celej šírke */
const top_ = (x, z) => { const c = centre(x > 1.5 ? Math.min(1.918, x + .10 * Math.pow(Math.min(Math.abs(z), .76) / .76, 3) * sm((x - 1.54) / .28)) : x); return c - (c - cant(x)) * Math.pow(Math.min(Math.abs(z) / zc(x), 1.15), power(x)); };
/* bočné profily nosa a zadku, y -> x v osi auta */
const NB = pchip([[.17,1.731],[.242,1.741],[.256,1.754],[.33,1.843],[.44,1.895],[.545,1.918],[.7,1.918]]), TB = pchip([[.34,-1.975],[.42,-2.015],[.50,-2.042],[.555,-2.055],[.64,-2.066],[.738,-2.073],[.757,-2.082],[.772,-2.079],[.80,-2.061],[.85,-2.029],[.911,-1.989]]);
const nose = (z, y) => NB(y) - .10 * Math.pow(Math.abs(z) / .76, 3);
const tail = (z, y) => TB(y) + .105 * Math.pow(Math.abs(z) / .78, 2.7);
/* D: bod z výkresu 1977 (súradnice zväčšeného výrezu) -> metre */
const D = (dx, dy) => { const p = 322 + dx / 3.891, k = .006657; return [p > 844.5 ? 1.2 + (p - 844.5) * k * .954 : p < 484 ? -1.2 - (484 - p) * k * .941 : (p - 664.25) * k, (207 - dy / 3.891) / 156.7]; };
const smooth = (p, n = 40) => new T.SplineCurve(p.map(q => new T.Vector2(...q))).getPoints(n).map(v => [v.x, v.y]);
const ARCHF = smooth([[2247,640],[2236,565],[2215,500],[2170,440],[2110,408],[2030,397],[1960,402],[1900,425],[1865,470],[1846,555],[1840,640]].map(p => D(...p)));
const ARCHR = smooth([[838,640],[826,555],[800,480],[760,442],[700,424],[620,418],[540,425],[480,446],[445,490],[425,560],[417,640]].map(p => D(...p)));
let ASC = 1; const arch = (A, cx, add = 0) => A.map(([x, y]) => { const dx = x - cx, dy = y - .30, l = Math.hypot(dx, dy), k = ASC + add / l; return [cx + dx * k, .30 + dy * (dy > 0 ? 1 + (k - 1) * .75 : 1)]; });

/* plochy: (u,v) -> bod; vonkajší smer určuje orientáciu normály */
const SURF = {
  side: s => ({ f: (u, v) => [u, v, s * side(u, v)], o: [0, .15, s], nb: (n, u, v) => soft(n, u, s, cant(u) - v), eh: (u, v) => v < cant(u) - .003 }),
  top: { f: (u, v) => [u, top_(u, v), v], o: [0, 1, 0], nb: (n, u, v) => soft(n, u, v < 0 ? -1 : 1, zc(u) - Math.abs(v)), eh: (u, v) => Math.abs(v) < zc(u) - .003 },
  nose: { f: (u, v) => [nose(u, v), v, u], o: [1, 0, 0] },
  tail: { f: (u, v) => [tail(u, v), v, u], o: [-1, 0, 0] }
};
/* hrana medzi bokom a hornou plochou je oblá: normály oboch plôch sa v páse 6 cm zlejú do spoločnej */
let CRN = new Map();
function soft(n, x, s, d) {
  if (d > .06) return; const k = Math.round(x * 100); let c = CRN.get(k);
  if (!c) { const X = k / 100, y = cant(X), h = .002, z = zc(X), a = new T.Vector3(-(side(X + h, y) - side(X - h, y)) / 2 / h, -(side(X, y) - side(X, y - h)) / h, 1).normalize(), b = new T.Vector3(-(top_(X + h, z * .99) - top_(X - h, z * .99)) / 2 / h, 1, (top_(X, z - h) - top_(X, z)) / h).normalize(); CRN.set(k, c = a.add(b).normalize()); }
  const w = sm(1 - Math.max(0, d) / .06); n.set(lerp(n.x, c.x, w), lerp(n.y, c.y, w), lerp(n.z, c.z * s, w)).normalize();
}
/* zaoblený roh medzi bokom a čelom: priesečník oboch plôch pre danú výšku nahradí Bézierov oblúk dotýkajúci sa oboch */
function corner(F, dir, dA, dB) {
  const M = [], raw = y => { let r; let z = .74; for (let i = 0; i < 40; i++) z = lerp(z, side(F(z, y), y), .6);
    const xc = F(z, y), za = z - dA, xa = F(za, y), xb = xc - dir * dB, zb = side(xb, y), h = .002, ma = (F(za + h, y) - F(za - h, y)) / 2 / h, mb = (side(xb + h, y) - side(xb - h, y)) / 2 / h;
    const Z = (zb + mb * (xa - ma * za - xb)) / (1 - mb * ma), X = xa + ma * (Z - za); r = [xa, za, X, Z, xb, zb]; return r; };
  /* tabuľka po 5 mm s kubickou interpoláciou, aby normály rohu boli hladké */
  const node = i => M[i] ||= raw(.15 + i * .005), at = y => { const t = clamp((y - .15) / .005, 1, 170), i = Math.floor(t), u = t - i, [p, q, r, s] = [node(i - 1), node(i), node(i + 1), node(i + 2)], v = q.map((B, n) => B + .5 * u * (r[n] - p[n] + u * (2 * p[n] - 5 * B + 4 * r[n] - s[n] + u * (3 * (B - r[n]) + s[n] - p[n])))); return { A: [v[0], v[1]], C: [v[2], v[3]], B: [v[4], v[5]] }; };
  const pt = (t, y) => { const { A, B, C } = at(y), a = (1 - t) ** 2, c = 2 * t * (1 - t), b = t * t; return [a * A[0] + c * C[0] + b * B[0], a * A[1] + c * C[1] + b * B[1]]; };
  const top_0 = t => { let y = dir > 0 ? .56 : .87; for (let i = 0; i < 40; i++) { const p = pt(t, y); y = lerp(y, top_(p[0], p[1]), .6); } return y; }, top = tab(t => top_0(clamp(t, 0, 1)), 0, 1, 24);
  const face0 = z => { z = Math.abs(z); let y = dir > 0 ? .56 : .9; for (let i = 0; i < 30; i++) y = lerp(y, top_(F(z, y), z), .6); return y; }, face = tab(face0, -.74, .74, 148);
  const W = .09; return { at, pt, top, W, S: s => ({ f: (u, y) => { const p = pt(u / W, y); return [p[0], y, s * p[1]]; }, o: [dir, 0, s], nb: (n, u, y) => { const t = u / W, d = top(t) - y; if (d > .06) return; const p = pt(t, y), h = .002, X = p[0], Z = p[1], b = new T.Vector3(-(top_(X + h, Z) - top_(X - h, Z)) / 2 / h, 1, -s * (top_(X, Z) - top_(X, Z - h)) / h).normalize().add(n).normalize(); n.lerp(b, sm(1 - Math.max(0, d) / .06) * t).normalize(); } }), face };
}
function mkGeo(pos, nor) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
const densify = (p, L) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / L)); for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }); return o; };
/* preklopenie hrán a vyhladenie vnútorných bodov: rovnomerná sieť, žiadne ihlicovité trojuholníky */
function relax(tris) {
  const id = new Map(), P = [], ix = q => { const k = Math.round((q[0] + 4) * 1e6) * 1e7 + Math.round((q[1] + 4) * 1e6); let i = id.get(k); if (i === undefined) { id.set(k, i = P.length); P.push([q[0], q[1]]); } return i; };
  const v = []; for (const f of tris) { const a = ix(f[0]), b = ix(f[1]), c = ix(f[2]), k = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); if (k > 1e-10) v.push(a, b, c); else if (k < -1e-10) v.push(a, c, b); }
  const N = P.length, m = v.length, X = new Float64Array(N), Y = new Float64Array(N), op = new Int32Array(m).fill(-1), M = new Map(), nx = h => h % 3 === 2 ? h - 2 : h + 1, pv = h => h % 3 ? h - 1 : h + 2; P.forEach((p, i) => { X[i] = p[0]; Y[i] = p[1]; });
  for (let h = 0; h < m; h++) { const a = v[h], b = v[nx(h)], g = M.get(b * N + a); if (g !== undefined) { op[h] = g; op[g] = h; } else M.set(a * N + b, h); }
  const cr = (a, b, c) => (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]), dt = (a, b, c) => (X[b] - X[a]) * (X[c] - X[a]) + (Y[b] - Y[a]) * (Y[c] - Y[a]), ln = (h, g) => { op[h] = g; if (g >= 0) op[g] = h; };
  const flip = () => { for (let it = 0, n = 1; n && it < 10; it++) { n = 0; for (let h = 0; h < m; h++) { const g = op[h]; if (g < h) continue; const a = v[h], b = v[nx(h)], c = v[pv(h)], d = v[pv(g)]; if (cr(c, a, b) * dt(d, a, b) + dt(c, a, b) * cr(d, b, a) >= -1e-13 || cr(c, a, d) < 1e-11 || cr(c, d, b) < 1e-11) continue;
        const o1 = op[pv(h)], o2 = op[nx(g)], o3 = op[pv(g)], o4 = op[nx(h)], i = h - h % 3, j = g - g % 3; v[i] = c; v[i + 1] = a; v[i + 2] = d; v[j] = c; v[j + 1] = d; v[j + 2] = b; ln(i, o1); ln(i + 1, o2); ln(i + 2, j); ln(j + 1, o3); ln(j + 2, o4); n++; } } };
  flip();
  for (let r = 0; r < 3; r++) { const sx = new Float64Array(N), sy = new Float64Array(N), k = new Uint16Array(N), fix = new Uint8Array(N), at = new Int32Array(N); for (let h = 0; h < m; h++) { const a = v[h], b = v[nx(h)]; sx[a] += X[b]; sy[a] += Y[b]; k[a]++; at[a] = h; if (op[h] < 0) fix[a] = fix[b] = 1; }
    for (let q = 0; q < N; q++) if (!fix[q] && k[q]) { const ox = X[q], oy = Y[q]; X[q] = lerp(ox, sx[q] / k[q], .7); Y[q] = lerp(oy, sy[q] / k[q], .7); let h = at[q], n = 0, bad = false; do { if (cr(v[h], v[nx(h)], v[pv(h)]) < 1e-9) { bad = true; break; } h = op[pv(h)]; } while (h !== at[q] && h >= 0 && n++ < 60); if (bad) { X[q] = ox; Y[q] = oy; } } flip(); }
  const o = [], Q = P.map((_, i) => [X[i], Y[i]]); for (let h = 0; h < m; h += 3) o.push([Q[v[h]], Q[v[h + 1]], Q[v[h + 2]]]); return o;
}
/* tabuľka s kubickou interpoláciou pre funkcie, ktoré sa počítajú iteráciou */
const tab = (f, a, b, n) => { const h = (b - a) / n, v = Array.from({ length: n + 3 }, (_, i) => f(a + (i - 1) * h)); return x => { const t = clamp((x - a) / h, 0, n - 1e-7), i = Math.floor(t), u = t - i, A = v[i], B = v[i + 1], C = v[i + 2], E = v[Math.min(n + 2, i + 3)]; return B + .5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - E + u * (3 * (B - C) + E - A))); }; };
const area2 = p => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0);
/* zaoblenie rohov mnohouholníka oblúkom s polomerom r */
const rnd = (P, r, n = 6) => P.flatMap((b, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(r, u * .48, v * .48), p = [lerp(b[0], a[0], d / u), lerp(b[1], a[1], d / u)], q = [lerp(b[0], c[0], d / v), lerp(b[1], c[1], d / v)]; return range(0, 1, n).map(t => [(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); });
function panel(S, poly, { holes = [], off = 0, t = .018, L = .05, uv, hem = 0, eh = S.eh } = {}) {
  const P = (u, v) => {
    const h = 1e-3, a = S.f(u + h, v), b = S.f(u - h, v), c = S.f(u, v + h), d = S.f(u, v - h);
    const n = new T.Vector3(a[0]-b[0], a[1]-b[1], a[2]-b[2]).cross(new T.Vector3(c[0]-d[0], c[1]-d[1], c[2]-d[2])).normalize();
    if (n.x * S.o[0] + n.y * S.o[1] + n.z * S.o[2] < 0) n.negate();
    const p = new T.Vector3(...S.f(u, v)).addScaledVector(n, off); if (S.nb) S.nb(n, u, v); return { p, n };
  };
  const C = [poly, ...holes].map(c => densify(c, L)), V = C.map(c => c.map(q => new T.Vector2(...q)));
  const all = C.flat(); let tris = T.ShapeUtils.triangulateShape(V[0], V.slice(1)).map(f => f.map(i => all[i]));
  const LL = (L * 1.02) ** 2, d2 = (a, b) => (a[0]-b[0]) ** 2 + (a[1]-b[1]) ** 2, mid = (a, b) => [(a[0]+b[0]) / 2, (a[1]+b[1]) / 2];
  for (let it = 0; it < 7; it++) {
    let split = false; const out = [];
    for (let [a, b, c] of tris) {
      let e = [d2(a, b) > LL, d2(b, c) > LL, d2(c, a) > LL], n = e.filter(Boolean).length;
      if (!n) { out.push([a, b, c]); continue; } split = true;
      if (n === 3) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); out.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); continue; }
      while (!(n === 1 ? e[0] : e[0] && e[1])) { [a, b, c] = [b, c, a]; e = [e[1], e[2], e[0]]; }
      const x = mid(a, b); if (n === 1) out.push([a, x, c], [x, b, c]); else { const y = mid(b, c); out.push([x, b, y], [a, x, y], [a, y, c]); }
    }
    tris = out; if (!split) break;
  }
  if (tris.length > 12) tris = relax(tris);
  const pos = [], nor = [], uvs = [], cache = new Map(), G = q => { const k = q[0].toFixed(5) + ',' + q[1].toFixed(5); let r = cache.get(k); if (!r) cache.set(k, r = P(...q)); return r; };
  const tri = (a, b, c) => { const x = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); if (x.dot(a.n) < 0) [b, c] = [c, b]; for (const q of [a, b, c]) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); if (uv) uvs.push(...uv(q.p)); } };
  tris.forEach(f => tri(...f.map(G)));
  /* zahnutý lem: plech sa pri škáre stočí dovnútra, takže medzera má hĺbku a chytá svetlo */
  let hemN = 0; const E_ = new Map(), eg = (c, i, sg) => { const q = c[i], a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], g = G(q); if (!hem || (eh && !eh(...q))) return g; let dx = 0, dy = 0; for (const [p, r] of [[a, q], [q, b]]) { const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; dx += (r[1] - p[1]) / l; dy -= (r[0] - p[0]) / l; } const l = Math.hypot(dx, dy) || 1, h = 1e-3 * sg / l; const o = new T.Vector3(...S.f(q[0] + dx * h, q[1] + dy * h)).sub(new T.Vector3(...S.f(...q))); o.addScaledVector(g.n, -o.dot(g.n)).normalize(); return { p: g.p.clone().addScaledVector(o, hem).addScaledVector(g.n, -hem * 1.3), n: g.n.clone().multiplyScalar(.35).add(o).normalize(), m: { p: g.p.clone().addScaledVector(o, hem * .6).addScaledVector(g.n, -hem * .35), n: g.n.clone().add(o).normalize() } }; };
  const EG = C.map((c, k) => { const sg = (area2(c) > 0 ? 1 : -1) * (k ? -1 : 1); return c.map((q, i) => eg(c, i, sg)); });
  if (hem) C.forEach((c, k) => c.forEach((q, i) => { const j = (i + 1) % c.length, a = G(q), b = G(c[j]), A = EG[k][i], B = EG[k][j]; if (!A.m && !B.m) return; const row = [[a, b], [A.m || a, B.m || b], [A, B]]; for (let r = 0; r < 2; r++) { const [p0, p1] = row[r], [q0, q1] = row[r + 1]; for (const v of [p0, p1, q0, p1, q1, q0]) { pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); if (uv) uvs.push(0, 0); } hemN += 6; } }));
  const flange = m0 => C.forEach((c, k) => c.forEach((q, i) => { const cv = eh && !eh(...q) && !eh(...c[(i + 1) % c.length]); if (!!cv !== m0) return;
    const a = EG[k][i], b = EG[k][(i + 1) % c.length], a2 = a.p.clone().addScaledVector(a.n, -t), b2 = b.p.clone().addScaledVector(b.n, -t);
    const n = b.p.clone().sub(a.p).cross(a2.clone().sub(a.p)).normalize();
    for (const [v, m] of [[a.p, a.n], [b.p, b.n], [a2, a.n], [b.p, b.n], [b2, b.n], [a2, a.n]]) { pos.push(v.x, v.y, v.z); nor.push(...(cv ? m : n).toArray()); } if (cv) hemN += 6;
  }));
  if (t) { flange(true); flange(false); }
  const g = mkGeo(pos, nor); g.face = tris.length * 3 + hemN; if (uv) { g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.hasUV = 1; } g.rim = C.map(c => c.map(q => G(q).p.clone())); return g;
}
const trim = (g, r = .007) => g.rim.map(l => new T.TubeGeometry(new T.CatmullRomCurve3(l, true), l.length, r, 6, true));

/* základné telesá */
const V3 = a => new T.Vector3(...a);
function put(g, p = [0,0,0], r) { if (r) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r))); g.translate(...p); return g; }
function box(w, h, d, p, r, rad = .012) {
  const n = 5, g = new T.BoxGeometry(1, 1, 1, n, n, n), q = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2]; rad = Math.min(rad, ...H) * .999;
  for (let i = 0; i < q.count; i++) {
    const v = [q.getX(i), q.getY(i), q.getZ(i)], c = [], e = [];
    v.forEach((u, a) => { const k = Math.round((u + .5) * n), s = u < 0 ? -1 : 1; e[a] = k <= 2 ? -(2 - k) / 2 : (k - 3) / 2; c[a] = s * (H[a] - rad); });
    const l = Math.hypot(...e) || 1; q.setXYZ(i, ...c.map((x, a) => x + e[a] / l * rad)); N.setXYZ(i, ...e.map(x => x / l));
  }
  return put(g, p, r);
}
function rod(a, b, r, r2 = r, seg = 20, open = false) {
  a = V3(a); b = V3(b); const d = b.clone().sub(a), g = new T.CylinderGeometry(r2, r, d.length(), seg, 1, open);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); const m = a.add(b).multiplyScalar(.5); return g.translate(m.x, m.y, m.z);
}
const tube = (pts, r, seg = pts.length * 8, cl = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V3), cl, 'catmullrom', .35), seg, r, 10, cl);
const ball = (r, p, s = [1,1,1]) => new T.SphereGeometry(r, 20, 14).scale(...s).translate(...p);
const lathe = (pts, p, axis = 'z', seg = 48) => { const g = new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), seg); if (axis === 'z') g.rotateX(PI / 2); if (axis === 'x') g.rotateZ(-PI / 2); return g.translate(...p); };
const ring = (R, r, p, axis = 'z', seg = 40) => { const g = new T.TorusGeometry(R, r, 10, seg); if (axis === 'x') g.rotateY(PI / 2); if (axis === 'y') g.rotateX(PI / 2); return g.translate(...p); };
function spring(a, b, R, r, n) { const A = V3(a), B = V3(b), d = B.clone().sub(A), u = d.clone().normalize(), s = new T.Vector3(1, 0, 0).cross(u).normalize(), w = u.clone().cross(s), p = []; for (let i = 0; i <= n * 14; i++) { const t = i / n / 14, q = t * n * 2 * PI; p.push(A.clone().addScaledVector(d, t).addScaledVector(s, Math.cos(q) * R).addScaledVector(w, Math.sin(q) * R)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p), n * 18, r, 7); }
function gear(R, w, n, p, axis = 'x', hole = 0) {
  const s = new T.Shape(), h = Math.min(.007, R * .16); for (let i = 0; i < n * 4; i++) { const a = i / n / 4 * 2 * PI, q = (i % 4 < 2 ? R : R - h); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  if (hole) s.holes.push(new T.Path().absarc(0, 0, hole, 0, 2 * PI, true));
  const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -w / 2); if (axis === 'x') g.rotateY(PI / 2); return g.translate(...p);
}
/* profil (x,y) vytiahnutý po z ; profil (z,y) vytiahnutý po x */
const exZ = (pts, z0, z1, b = .006) => new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, z0 + b);
const exX = (pts, x0, x1) => new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(-q[0], q[1]))), { depth: x1 - x0, bevelEnabled: false }).rotateY(PI / 2).translate(x0, 0, 0);
function sweep(path, prof) {
  const P = new T.CatmullRomCurve3(path.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = 60, rows = [], pos = [];
  for (let i = 0; i <= n; i++) { const c = P.getPointAt(i / n), t = P.getTangentAt(i / n); rows.push((typeof prof === 'function' ? prof(c) : prof).map(([o, y]) => [c.x + t.z * o, y, c.z - t.x * o])); }
  const q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d); const m = rows[0].length;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) q(rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % m], rows[i][(j + 1) % m]);
  for (const r of [rows[0], rows[n].slice().reverse()]) for (let j = 1; j < m - 1; j++) pos.push(...r[0], ...r[j], ...r[j + 1]);
  return mkGeo(pos);
}
/* hladké normály s ostrou hranou nad daným uhlom */
function weld(g, deg = 38) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, n = p.length / 9, F = [], M = new Map(), K = i => Math.round(p[i] * 5e3) + '_' + Math.round(p[i + 1] * 5e3) + '_' + Math.round(p[i + 2] * 5e3);
  for (let i = 0; i < n; i++) { const o = i * 9, a = new T.Vector3(p[o], p[o + 1], p[o + 2]), b = new T.Vector3(p[o + 3], p[o + 4], p[o + 5]), c = new T.Vector3(p[o + 6], p[o + 7], p[o + 8]); F.push(b.sub(a).cross(c.sub(a))); for (let k = 0; k < 3; k++) { const q = K(o + k * 3); (M.get(q) || M.set(q, []).get(q)).push(i); } }
  const U = F.map(f => f.clone().normalize()), cs = Math.cos(deg * PI / 180), N = new Float32Array(p.length), v = new T.Vector3();
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { v.set(0, 0, 0); for (const j of M.get(K(i * 9 + k * 3))) if (U[i].dot(U[j]) > cs) v.add(F[j]); v.normalize(); N.set([v.x, v.y, v.z], i * 9 + k * 3); }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
}
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const arc = (cx, cy, r, a0, a1, n = 28) => range(a0, a1, n).map(a => [cx + r * Math.cos(a), cy + r * Math.sin(a)]);

function merge(list) {
  let n = 0; const L = list.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const p = new Float32Array(n * 3), m = new Float32Array(n * 3); let o = 0;
  for (const g of L) { p.set(g.attributes.position.array, o); m.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3));
  if (list[0].hasUV) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(L.flatMap(q => Array.from(q.attributes.uv.array))), 2)); return g;
}

const GROUPS = [
  ['body', 'Karoséria', '#7fb2e6'], ['glass', 'Sklá', '#bfe4f2'], ['trim', 'Svetlá a doplnky', '#c9b6f2'], ['inter', 'Interiér', '#d9a27c'],
  ['rally', 'Rally výbava', '#f2874b'], ['chassis', 'Podlaha a nosná časť', '#8c9bb0'], ['engine', 'Motor', '#ff6b3d'], ['drive', 'Pohon – transaxle', '#ffc83d'],
  ['susp', 'Nápravy, riadenie, brzdy', '#3ecbd6'], ['wheels', 'Kolesá', '#9aa3ad'], ['sys', 'Chladenie, palivo, výfuk', '#7bd66b']
];

const SEC = new Map();
/* params: ride (m), track (m), flare (m), rim (násobok) */
function buildCar(par, kit) {
  const TY = TYRES[kit.tyre], RO = TY.r, all = []; let parts = [];
  FLARE = par.flare; CRN = new Map(); ASC = Math.max(1, (RO + .034) / .352); const TR = par.track, RIDE = par.ride;
  /* časť auta sa prepočíta, len keď sa zmenia jej vstupy */
  const sec = (name, key, f) => { const k = name + JSON.stringify(key); let c = SEC.get(name); if (!c || c.k !== k) { parts = []; f(); SEC.set(name, c = { k, parts }); } all.push(...c.parts); };
  const add = (id, g, name, info, ex, geo, o = {}) => {
    const by = {}; geo.flat(Infinity).forEach(e => { if (typeof e === 'string') add.k = e; else if (add.k === 'paint' && e.face && e.attributes.position.count > e.face) { const cutG = (a, b) => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal']) q.setAttribute(n, new T.BufferAttribute(e.attributes[n].array.slice(a * 3, b * 3), 3)); return q; }; (by.paint ||= []).push(cutG(0, e.face)); (by.seam ||= []).push(cutG(e.face, e.attributes.position.count)); } else (by[add.k] ||= []).push(e); });
    parts.push({ id, g, name, info, ex, geo: Object.entries(by).map(([m, l]) => ({ m, geo: merge(l) })), ...o });
  };
  const both = f => { for (const s of [-1, 1]) f(s, s < 0 ? 'L' : 'R', s < 0 ? 'ľavý' : 'pravý', s < 0 ? 'ľavá' : 'pravá', s < 0 ? 'ľavé' : 'pravé'); };
  const M = pts => pts.map(([a, b]) => [GX(a), GY(b)]);
  const cantLine = (a, b, dy = 0, n = 20) => range(GX(a), GX(b), n).map(x => [x, cant(x) + dy]);
  const RA = .347, YA = .302;

  /* ---------- karoséria ---------- */
  sec('body', [par.flare, ASC], () => {
  const ZL = .445, cl = (a, b, dy = 0, n = 30) => range(a, b, n).map(x => [x, cant(x) + dy]);
  const RE = [[928,92],[941,200],[952,300],[947,370],[958,470],[980,550],[1007,617]].map(p => D(...p)), FE = [[1562,302],[1590,330],[1610,400],[1622,480],[1615,560],[1603,617]].map(p => D(...p));
  const CF = corner(nose, 1, .026, .050), CB = corner(tail, -1, .026, .040), HM = { hem: .0022 };
  const xTop = C => { let x = C === CF ? 1.79 : -1.94; for (let i = 0; i < 30; i++) x = C.at(cant(x)).B[0]; return x; }, xF = xTop(CF), xB = xTop(CB), arcTop = (C, a, b, n = 8) => range(a, b, n).map(t => C.pt(t, C.top(t)));
  const zhe = Math.min(.690, zc(1.80) - .026, CF.pt(0, CF.top(0))[1] - .006);
  const af = arch(ARCHF, 1.2), ar = arch(ARCHR, -1.2);
  const zh = x => Math.min(lerp(.668, .690, sm((x - 1.25) / .45)), zc(x) - .036, zhe + Math.max(0, 1.80 - x) * .5);
  const hoodRear = z => .572 - .13 * (z / .68) ** 2, wsBase = z => .545 - .135 * (z / .7) ** 2;
  /* oblá hrana nosa: horná plocha prechádza do čela Bézierovým oblúkom */
  const nd = z => .007 * (1 - sm((Math.abs(z) - .46) / (zhe - .002 - .46))) + .0004, nf = z => nose(z, CF.face(z));
  const NL = { f: (u, z) => { const t = u / .07, d = nd(z), x1 = nf(z), y1 = CF.face(z), xa = x1 - d, ya = top_(xa, z), m = (top_(xa + .001, z) - top_(xa - .001, z)) / .002, yb = y1 - d * .8, xb = nose(z, yb), a = (1 - t) ** 2, c = 2 * t * (1 - t), b = t * t; return [a * xa + c * xb + b * xb, a * ya + c * (ya + m * (xb - xa)) + b * yb, z]; }, o: [.6, .8, 0] };
  /* predná hrana kapoty leží tesne za svetlometmi (podľa fotiek) */
  const hf = z => 1.712 - .056 * (z / .64) ** 2;
  const hoodHalf = [...range(0, 1, 8).map(t => { const z = t * zh(.46); return [hoodRear(z) + .004, z]; }), ...range(.48, 1.640, 20).map(x => [x, zh(x) - .003]), ...range(zh(1.65) - .004, 0, 12).map(z => [hf(z) - .0035, z])];
  const mir = h => [...h, ...h.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  add('hood', 'body', 'Predná kapota', 'Otvára sa od nosa, pánty sú pri čelnom skle. Predná hrana leží tesne za svetlometmi, po stranách sú dve prelisy.', [.5, 1.0, 0], ['paint', panel(SURF.top, mir(hoodHalf), { hem: .0022, L: .06 }), [-1, 1].map(s => panel(SURF.top, [[1.62, s * .431], [.60, s * .50], [.60, s * .512], [1.62, s * .443]], { off: .0022, t: 0, L: .06 })), 'under', panel(SURF.top, mir(hoodHalf.map(([x, z]) => [lerp(1.08, x, .93), z * .92])), { off: -.022, t: .012, L: .12 }), [-1, 0, 1].map(q => rod([.62, .845, q * .34], [1.60, .682, q * .30], .014)), 'black', [-.17, .17].map(z => box(.018, .010, .022, [.66, top_(.66, z) + .004, z], 0, .004))], { hinge: 'hood' });
  const roofX = GX(134), wsTop = z => GX(243) - .03 * (z / .6) ** 2;
  const pil = x => zc(x) * .925;
  const roofHalf = [[roofX, 0], ...range(roofX, .415, 40).map(x => [x, zc(x)]), ...range(.40, wsTop(.55), 16).map(x => [x, pil(x)]), ...range(.5, 0, 6).map(z => [wsTop(z), z])];
  const rail = s => panel(SURF.side(s), [...cantLine(171.6, 289), ...cantLine(284.5, 171.6, -.021)]);
  add('roof', 'body', 'Strecha a stĺpiky A', 'Strešný panel s rámom čelného skla. Najvyšší bod auta je 1 270 mm nad zemou.', [0, .75, 0], ['paint', panel(SURF.top, mir(roofHalf), { L: .07 }), rail(-1), rail(1)]);
  /* výklopné svetlá: poloha a obrys vypočítané z dvoch fotiek a z bočného výkresu */
  const xl = z => nf(z) - .0125, zi = (x, o = 0) => .430 + .042 * (x - 1.69) / .16 + o, lidIn = o => { const xe = xl(.482) - o * .5, r = .044; return [...range(hf(.43) + .0045 + (o < 0 ? 0 : .001), xe - r, 5).map(x => [x, zi(x, o)]), ...range(0, 1, 8).slice(1).map(t => [(1 - t) ** 2 * (xe - r) + 2 * t * (1 - t) * xe + t * t * xl(zi(xe, o) + r) - t * t * o * .28, (1 - t) ** 2 * zi(xe - r, o) + 2 * t * (1 - t) * zi(xe, o) + t * t * (zi(xe, o) + r)])]; };
  add('nose', 'body', 'Predné čelo', 'Pevný panel medzi svetlometmi a čelo nad nárazníkom. Vzduch pre chladič vstupuje spodným otvorom.', [.75, -.1, 0], ['paint', panel(SURF.top, mir([...range(0, zi(1.69, -.005), 9).map(z => [hf(z) + .0045, z]), ...lidIn(-.005), ...range(zi(1.845, .050), zhe - .004, 6).map(z => [xl(z) + .0022, z]), ...range(zhe - .004, 0, 16).map(z => [nf(z) - nd(z), z])]), { hem: .0018, L: .035, eh: (x, z) => x < nf(z) - nd(z) - .006 || Math.abs(z) > zhe - .012 }), panel(NL, [[0, -zhe + .004], [.07, -zhe + .004], [.07, zhe - .004], [0, zhe - .004]], { t: 0, L: .032 }), panel(SURF.nose, [...range(-1, 1, 24).map(k => [k * CF.at(.205).A[1], .190 + .015 * k ** 4]), ...range(.205, CF.top(0), 14).slice(1, -1).map(y => [CF.at(y).A[1], y]), ...range(CF.pt(0, CF.top(0))[1], -CF.pt(0, CF.top(0))[1], 28).map(z => [z, CF.face(z) - (Math.abs(z) < zhe ? nd(z) * .8 : 0)]), ...range(CF.top(0), .205, 14).slice(1, -1).map(y => [-CF.at(y).A[1], y])], { eh: () => false, holes: [[[-.34, .215], [.34, .215], [.34, .33], [-.34, .33]]] }),
    'seam', panel(SURF.top, mir([...range(0, zh(1.65) - .012, 14).map(z => [hf(z) - .022, z]), ...range(zh(1.65) - .012, 0, 14).map(z => [hf(z) + .026, z])]), { off: -.014, t: 0, L: .06 }), 'black', panel(SURF.nose, [[-.345, .21], [.345, .21], [.345, .335], [-.345, .335]], { off: -.05 }), range(-.32, .32, 10).map(z => rod([nose(z, .215) - .01, .215, z], [nose(z, .33) - .01, .33, z], .004)), range(.24, .305, 2).map(y => tube(range(-.34, .34, 6).map(z => [nose(z, y) - .008, y, z]), .004))]);
  add('tail', 'body', 'Zadné čelo', 'Šikmá plocha pod sklom sa nad svetlami láme do zvislého čela. Tvar podľa bočného výkresu a fotiek.', [-.75, -.05, 0], ['paint', ...(() => { const YB = .757, Az = y => CB.at(y).A[1], o = { eh: () => false, L: .04 }, up = range(YB, CB.top(0), 9).slice(1, -1), lo = range(.37, YB, 26).slice(1, -1), e = CB.pt(0, CB.top(0))[1], mid = range(-Az(YB), Az(YB), 40).map(z => [z, YB]);
    return [panel(SURF.tail, [...range(-1, 1, 20).map(k => [k * Az(.37), .355 + .015 * k ** 4]), ...lo.map(y => [Az(y), y]), ...mid.slice().reverse(), ...lo.slice().reverse().map(y => [-Az(y), y])], o), panel(SURF.tail, [...mid, ...up.map(y => [Az(y), y]), ...range(e, -e, 30).map(z => [z, CB.face(z)]), ...up.slice().reverse().map(y => [-Az(y), y])], o)]; })(), 'seam', [-1, 1].map(s => panel(SURF.tail, [[s * .600, CB.face(.600) - .004], [s * .6028, CB.face(.603) - .004], [s * .6595, .748], [s * .6565, .748]], { off: .0008, t: 0, L: .03 }))]);
  both((s, k) => {
    const S = SURF.side(s);
    const lip = A => new T.TubeGeometry(new T.CatmullRomCurve3(A.map(([x, y]) => new T.Vector3(x, y, s * (side(x, y) - .004)))), 70, .006, 8);
    const fTop = [...range(.44, xF, 36).map(x => [x, zc(x)]), ...arcTop(CF, .99, 0), [nose(zhe, CF.face(zhe)), zhe], [1.80, zhe], ...range(1.78, .46, 28).map(x => [x, zh(x)])].map(([x, z]) => [x, s * z]);
    const front = [...range(cant(xF), .205, 14).slice(1).map(y => [CF.at(y).B[0], y]), ...af, [af[40][0] - .006, .25], [FE[5][0] + .007, .25], ...FE.slice().reverse().map(p => [p[0] + .007, p[1]])];
    add('fender' + k, 'body', 'Predný blatník ' + s_(s), 'Priskrutkovaný diel, dá sa demontovať samostatne.', [.35, .05, s * .8], ['paint', panel(S, [...cl(FE[0][0] + .03, xF, 0, 34), ...front], { hem: .0022, eh: (u, v) => v < cant(u) - .003 && u < CF.at(v).B[0] - .004 }), panel(SURF.top, fTop, { hem: .0022, eh: (x, z) => Math.abs(z) < zc(x) - .003 && x < xF && Math.abs(z) < Math.max(zhe + .004, zh(x) + .004) }), panel(CF.S(s), [...range(0, 1, 8).map(t => [t * CF.W, CF.top(t)]), ...range(cant(xF), .205, 14).slice(1).map(y => [CF.W, y]), ...range(CF.top(0), .205, 14).slice(1).reverse().map(y => [0, y])], { L: .03, eh: () => false }), lip(af)]);
    const q = [...cl(RE[0][0] - .006, xB, 0, 50), ...[...range(cant(xB), .757, 9), ...range(.757, .37, 26).slice(1)].slice(1).map(y => [CB.at(y).B[0], y]), [ar[40][0] - .012, .262], ...ar.slice().reverse(), [ar[0][0] + .006, .25], [RE[6][0] - .006, .25], ...RE.slice(1).reverse().map(p => [p[0] - .006, p[1]])];
    const qw = rnd(M([[133.2, 51.2], [136.6, 40], [145.5, 25.4], [168.6, 23.0], [170.6, 40], [171.6, 57.2], [153, 54.8]]), .055);
    const eA = CB.pt(0, CB.top(0)), strip = [...range(roofX - .004, xB, 40).map(x => [x, s * zc(x)]), ...arcTop(CB, .99, 0).map(([x, z]) => [x, s * z]), ...range(eA[0] + .006, roofX - .004, 40).map(x => [x, s * Math.min(zc(x) * .955, eA[1] - .001 + (x - eA[0]) * .4)])];
    add('quarter' + k, 'body', 'Zadná bočnica ' + (s < 0 ? 'ľavá' : 'pravá'), 'Zadný blatník so stĺpikom C a otvorom pre bočné okno.', [-.4, .05, s * .8], ['paint', panel(S, q, { holes: [qw], hem: .0022, L: .04, eh: (u, v) => v < cant(u) - .003 && u > CB.at(v).B[0] + .004 }), panel(SURF.top, strip), ...[[.37, .757, 26], [.757, 0, 9]].map(([a, b, n]) => { const T0 = range(0, 1, 8), hi = t => b || CB.top(t), l = range(a, hi(0), n).slice(1, -1), r = range(a, b || cant(xB), n).slice(1, -1); return panel(CB.S(s), [...T0.map(t => [t * CB.W, a]), ...r.map(y => [CB.W, y]), ...T0.slice().reverse().map(t => [t * CB.W, hi(t)]), ...l.slice().reverse().map(y => [0, y])], { L: .03, eh: () => false }); }), lip(ar)]);
    const dOut = [...cl(RE[0][0], GX(283), -.026), ...FE, ...RE.slice(1).reverse()];
    const dWin = rnd([...cl(-.63, GX(265), -.055, 22), D(1470, 286), D(990, 289)], .022, 4);
    const H = { hinge: 'door' + k };
    add('door' + k, 'body', 'Dvere ' + (s < 0 ? 'ľavé' : 'pravé'), 'Dlhé dvere s rámom okna, zavesené vpredu.', [0, .05, s * 1.15], ['paint', panel(S, dOut, { holes: [dWin], hem: .0022 }), 'black', trim(panel(S, dWin, { off: .001 }), .0075), panel(S, [[-.690, 1.135], [-.638, 1.128], [-.603, .866], [-.657, .866]], { off: .002, t: 0, L: .1 }), 'chrome', trim(panel(S, dWin, { off: .006 }), .0032)], H);
    add('dglass' + k, 'glass', 'Sklo dverí ' + (s < 0 ? 'ľavých' : 'pravých'), 'Spúšťacie okno dverí.', [0, .25, s * 1.42], ['glass', panel(S, dWin, { off: -.008, t: .004 })], H);
    { const x = GX(191), y = GY(71), z = side(x, y); add('handle' + k, 'trim', 'Kľučka ' + (s < 0 ? 'ľavá' : 'pravá'), 'Výklopná kľučka v čiernej miske so zámkom.', [0, .05, s * 1.6], ['black', panel(S, [[x - .115, y - .028], [x - .10, y - .034], [x + .075, y - .034], [x + .09, y - .02], [x + .09, y + .02], [x + .075, y + .032], [x - .10, y + .032], [x - .115, y + .024]], { off: .003, t: .006 }), box(.165, .020, .016, [x - .01, y + .006, s * (z + .016)], 0, .007), 'chrome', box(.13, .005, .005, [x - .01, y + .013, s * (z + .0225)], 0, .002), rod([x - .096, y, s * (z + .003)], [x - .096, y, s * (z + .011)], .009, .009, 18)], H); }
    const mz = side(.33, .86);
    add('mirror' + k, 'trim', 'Spätné zrkadlo ' + (s < 0 ? 'ľavé' : 'pravé'), 'Vonkajšie zrkadlo na dverách.', [.1, .1, s * 1.75], ['black', box(.09, .10, .175, [.31, .935, s * (mz + .14)], [0, s * .1, 0], .03), rod([.33, .87, s * (mz - .02)], [.32, .91, s * (mz + .08)], .016), 'chrome', box(.004, .078, .15, [.264, .935, s * (mz + .145)], [0, s * .1, 0], .002)], H);
    add('qglass' + k, 'glass', 'Zadné bočné sklo ' + (s < 0 ? 'ľavé' : 'pravé'), 'Pevné okno v zadnej bočnici.', [-.3, .25, s * 1.05], ['glass', panel(S, qw, { off: -.006, t: .004 }), 'black', panel(S, [[-.7345, 1.158], [-.7035, 1.150], [-.681, .99], [-.6655, .862], [-.7045, .856], [-.7135, 1.00]], { off: .002, t: 0, L: .05 }), trim(panel(S, qw, { off: .001 }), .008), 'chrome', trim(panel(S, qw, { off: .006 }), .0032)]);
    add('sill' + k, 'body', 'Prah ' + s_(s), 'Spodná lišta medzi blatníkmi.', [0, -.15, s * .75], ['paint', panel(S, [[RE[6][0], .305], [FE[5][0], .305], [FE[5][0], .247], [af[40][0] - .008, .247], [af[40][0] - .008, .185], [ar[0][0] + .008, .185], [ar[0][0] + .008, .247], [RE[6][0], .247]], { L: .13 }), 'black', panel(S, [[ar[0][0] + .01, .192], [af[40][0] - .01, .192], [af[40][0] - .01, .176], [ar[0][0] + .01, .176]], { off: .004, L: .13 })]);
    /* svetlomety */
    const xo = xl(zhe - .006), lid = [...range(zi(1.69, .001), zh(1.65) - .0055, 6).map(z => [hf(z) + .0045, z]), ...range(1.668, xo - .014, 10).map(x => [x, zh(x) - .0055]), [xo - .004, zhe - .0072], [xo + .0002, zhe - .014], ...range(zhe - .03, zi(1.845, .056), 6).map(z => [xl(z) + .0003, z]), ...lidIn(.0008).reverse()].map(([x, z]) => [x, s * z]);
    /* svetlomet je navrhnutý vo vyklopenej polohe podľa fotiek a pre zatvorený stav otočený späť okolo pántu */
    const HA = HINGES.lamps.m, HP = HINGES.lamps.p, toO = (x, y) => { const a = x - HP[0], b = y - HP[1]; return [HP[0] + a * Math.cos(HA) - b * Math.sin(HA), HP[1] + a * Math.sin(HA) + b * Math.cos(HA)]; }, toC = (x, y) => { const a = x - HP[0], b = y - HP[1]; return [HP[0] + a * Math.cos(HA) + b * Math.sin(HA), HP[1] - a * Math.sin(HA) + b * Math.cos(HA)]; };
    const under = (xo, z) => { let a = 1.64, b = 1.90; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (toO(m, top_(m, z))[0] < xo) a = m; else b = m; } return toO(a, top_(a, z))[1] - .006; };
    /* čierny panel cez celú šírku krytu: hore lícuje s jeho hranou, dole mizne za hranou nosa, na vonkajšej strane sa stáča dozadu */
    const edge = z => { const x = xl(z), e = toO(x, top_(x, z)); return [e[0] - .005, e[1] - .006]; }, foot = z => [xl(z) - .020, .530], M0 = .622, bp_ = [];
    const col = (z, back) => { const q = Math.max(z, M0), t = edge(q), f = foot(q), x = t[0] - back, y = under(x, z); return [[x, y], [f[0] - back, .530 + Math.min(.045, back * .4)], z]; }, Z0 = .482, Z1 = .650, bez = [col(.4715, .185), col(.474, .06), col(.477, .020), col(Z0, 0), null, col(Z1, 0), col(.664, .020), col(.676, .06), col(.680, .165)];
    for (let i = 0; i < bez.length - 1; i++) { if (!bez[i] || !bez[i + 1]) continue; const c = ([a, b, z], t) => [...toC(lerp(a[0], b[0], t), lerp(a[1], b[1], t)), s * z]; for (let k = 0; k < 4; k++) { const a = c(bez[i], k / 4), b = c(bez[i + 1], k / 4), d = c(bez[i], (k + 1) / 4), e = c(bez[i + 1], (k + 1) / 4); bp_.push(...a, ...b, ...d, ...b, ...e, ...d); } }
    const E1 = edge(M0), F1 = foot(M0), tl_ = Math.atan2(E1[0] - F1[0], E1[1] - F1[1]), BH = Math.hypot(E1[0] - F1[0], E1[1] - F1[1]), BR = .0765, lt = .081 / BH, lp = toC(lerp(E1[0], F1[0], lt) + .004, lerp(E1[1], F1[1], lt));
    /* stredné pole panela s okrúhlym otvorom pre svetlomet */
    { const at = (z, t) => { const [a, b] = col(z, 0); return [...toC(lerp(a[0], b[0], t), lerp(a[1], b[1], t)), s * z]; }, an = range(0, 63, 63).map(i => i / 64 * (2 * Math.PI));
      for (const [cz, ct] of [[Z0, 0], [Z1, 0], [Z0, 1], [Z1, 1]]) { const t = Math.atan2((ct - lt) * BH, cz - .566), w = (t + (2 * Math.PI)) % (2 * Math.PI); let b = 0; an.forEach((q, i) => { if (Math.abs(q - w) < Math.abs(an[b] - w)) b = i; }); an[b] = w; }
      const P = (f, u) => { const c = Math.cos(f), q = Math.sin(f), m = Math.min(c > 0 ? (Z1 - .566) / c : c < 0 ? (Z0 - .566) / c : 9, q > 0 ? (1 - lt) * BH / q : q < 0 ? -lt * BH / q : 9), r = lerp(Math.min(BR, m), m, u); if (!u) { const k = lt + q * r / BH; return [...toC(lerp(E1[0], F1[0], k), lerp(E1[1], F1[1], k)), s * (.566 + c * r)]; } return at(.566 + c * r, clamp(lt + q * r / BH, 0, 1)); };
      for (let i = 0; i < 64; i++) { const f = an[i], g = i === 63 ? an[0] + (2 * Math.PI) : an[i + 1], a = P(f, 0), b = P(g, 0), c = P(f, 1), d = P(g, 1); bp_.push(...a, ...b, ...c, ...b, ...d, ...c); } }
    /* čierne puzdro v karosérii, aby cez otvor nebolo vidno dovnútra */
    { const w = [], C = lid.reduce((a, q) => [a[0] + q[0] / lid.length, a[1] + q[1] / lid.length], [0, 0]), O = lid.map(([x, z]) => { const a = x - C[0], b = z - C[1], h = Math.hypot(a, b); return [x + a / h * .006, z + b / h * .001]; }), n = O.length;
      for (let i = 0; i < n; i++) { const [a, c] = O[i], [b, d] = O[(i + 1) % n], ya = top_(a, c) - .007, yb = top_(b, d) - .007, F = .415; w.push(a, ya, c, b, yb, d, a, F, c, b, yb, d, b, F, d, a, F, c, a, F, c, b, F, d, C[0], F, C[1]); }
      add('lampw' + k, 'trim', 'Puzdro svetlometu ' + s_(s), 'Čierna schránka pod krytom, do ktorej sa svetlomet sklopí.', [.25, .30, s * .20], ['black', weld(mkGeo(w), 40)]); }
    add('lamp' + k, 'trim', 'Výklopný svetlomet ' + s_(s), 'Kryt sa vyklopí do línie kapoty, pod ním je čierny panel s okrúhlym svetlometom. Podľa fotiek.', [.45, .55, s * .25], ['paint', panel(SURF.top, lid, { hem: .0018, L: .026 }), 'black', panel(SURF.top, lid, { off: -.0055, t: 0, L: .05 }), weld(mkGeo(bp_), 34), ...lampU([...lp, s * .566], .0755, HA + tl_, 'lampg', .062)], { hinge: 'lamps' });
    /* koncové svetlo: tri stĺpce v dvoch radoch, vonkajšia hrana je šikmá a prechádza na roh */
    const LY = [.556, .7455], LM = .650, zo = y => lerp(.7635, .738, (y - LY[0]) / (LY[1] - LY[0])), tq = (a, b, y0, y1, off, t, r = .006) => { const P = [[a, y0], [b ?? zo(y0), y0], [b ?? zo(y1), y1], [a, y1]].map(([z, y]) => [s * z, y]); return panel(SURF.tail, r ? rnd(P, r, 3) : P, { off, t, L: .03 }); };
    const cell = (a, b, y0, y1, k) => [k, tq(a, b === null ? null : b, y0, y1, .0135, .009)], c1 = [.292, .4345], c2 = [.4415, .5835], c3 = [.5905, null];
    const disc = (z, y, r, off) => panel(SURF.tail, range(0, 2 * PI, 30).slice(1).map(a => [s * z + r * Math.cos(a), y + r * Math.sin(a)]), { off, t: .002, L: .04 }), refl = (z, y, r) => [disc(z, y, r, .0150), trim(disc(z, y, r, .0148), .0013), trim(disc(z, y, r * .55, .0152), .0009)];
    add('tl' + k, 'trim', 'Koncové svetlo ' + (s < 0 ? 'ľavé' : 'pravé'), 'Zvonka dovnútra: hore smerovka, cúvacie a hmlové svetlo, dole obrysové a brzdové. Delenie podľa fotiek sériového auta.', [-1.0, .1, s * .2], ['black', tq(.284, null, .5505, .7510, .0065, .012, .008), panel(SURF.tail, [[.70, .5505], [.7715, .5505], [.7460, .7510], [.70, .7510]].map(([z, y]) => [s * z, y]), { off: .0062, t: .030, L: .03 }),
      ...cell(...c3, LM + .0035, LY[1] - .002, 'amber'), ...cell(...c2, LM + .0035, LY[1] - .002, 'lens'), ...cell(...c1, LM + .0035, LY[1] - .002, 'dred'), ...cell(...c3, LY[0] + .001, LM - .0035, 'dred'), ...cell(...c2, LY[0] + .001, LM - .0035, 'red'), ...cell(...c1, LY[0] + .001, LM - .0035, 'red'), 'dred', refl(.363, .604, .034), 'red', refl(.363, .698, .031), refl(.672, .604, .032), 'steel', [[.437, .553], [.437, .749], [.738, .553]].map(([z, y]) => rod([tail(z, y) - .006, y, s * z], [tail(z, y) - .010, y, s * z], .0032, .0032, 10))]);
  });
  add('wscreen', 'glass', 'Čelné sklo', 'Lepené vrstvené sklo so silným sklonom.', [.25, 1.15, 0], ['glass', panel(SURF.top, mir([...range(0, 1, 8).map(t => { const z = t * pil(.40); return [wsBase(z), z]; }), ...range(.39, wsTop(.55) + .01, 16).map(x => [x, pil(x) - .004]), ...range(.5, 0, 6).map(z => [wsTop(z) + .006, z])]), { off: -.003, t: .005 }), 'black', trim(panel(SURF.top, mir([...range(0, 1, 8).map(t => { const z = t * pil(.40); return [wsBase(z), z]; }), ...range(.39, wsTop(.55) + .01, 16).map(x => [x, pil(x) - .004]), ...range(.5, 0, 6).map(z => [wsTop(z) + .006, z])])), .009)]);
  /* zadná hrana skla kopíruje hornú hranu čela, tesnenie je úzke ako na aute */
  const hx = (z, o) => tail(z, CB.face(z)) + o, hz0 = CB.pt(0, CB.top(0))[1] - .012, hs = (o, zi) => [[roofX - .01 - o, 0], ...range(roofX - .01 - o, hx(hz0 - zi, .012 + o) + .03, 44).map(x => [x, Math.min(zc(x) * .95 - zi, hz0 - zi + (x - hx(hz0 - zi, .012 + o)) * .5)]), ...range(hz0 - zi - .012, 0, 14).map(z => [hx(z, .012 + o), z])];
  const hg = mir(hs(0, 0));
  add('hatch', 'glass', 'Výklopné zadné sklo', 'Veľké vypuklé sklo slúži zároveň ako piate dvere. Typický prvok 924.', [-.55, 1.0, 0], ['hglass', panel(SURF.top, hg, { off: .001, t: .005 }), 'black', trim(panel(SURF.top, hg), .0075), panel(SURF.top, hg, { off: .0025, t: 0, L: .07, holes: [mir(hs(.026, .020))] }), [-1, 1].map(s => box(.030, .012, .070, [hx(.50, .004), CB.face(.5) + .004, s * .50], [0, s * .20, .60], .004))], { hinge: 'hatch' });
  { const x = -1.165, y = .842, S = SURF.side(1), p = V3(S.f(x, y)), h = 1e-3, n = V3(S.f(x + h, y)).sub(V3(S.f(x - h, y))).cross(V3(S.f(x, y + h)).sub(V3(S.f(x, y - h)))).normalize(); if (n.z < 0) n.negate(); const at = (g, o) => g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n)).translate(p.x + n.x * o, p.y + n.y * o, p.z + n.z * o), cyl = (r, d, r2 = r) => new T.CylinderGeometry(r2, r, d, 40).rotateX(PI / 2);
    add('fcap', 'trim', 'Viečko palivovej nádrže', 'Čierne viečko so zámkom, na pravej bočnici za bočným oknom. Pri 924 nemá kryt.', [-.2, .15, 1.15], ['seam', at(new T.RingGeometry(.047, .0535, 48), .0012), 'black', at(cyl(.0475, .012, .045), .002), at(cyl(.030, .012, .027), .010), range(0, 2 * PI, 6).slice(1).map(a => at(box(.012, .030, .008, [0, .0335, 0], 0, .003).rotateZ(a), .010)), 'chrome', at(cyl(.0085, .004), .0175), 'black', at(plainBox(.0018, .009, .001, [0, 0, 0]), .0199)]); }
  { /* os stierača vychádza z krytu motorčeka, ktorý je pod sklom a drží na spodnom ráme */
    const Q = (x, z, h) => [x, top_(x, z) + h, z], L = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], pv = [-1.785, -.300], e = [-1.165, -.470], bl = t => L(L(pv, e, .28), e, t), end = tail(-.3, CB.face(-.3)) + .020;
    const box_ = rnd([[-1.735, pv[1] - .062], [-1.735, pv[1] + .062], [end, pv[1] + .108], [end, pv[1] - .108]], .022, 4), taper = (a, b, ha, hb, wa, wb) => { const A = Q(...a, ha), B = Q(...b, hb), d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], P = (C, w, h) => [C[0] + n[0] * w, C[1] + h, C[2] + n[1] * w], f = [P(A, wa, 0), P(A, wa * .7, .011), P(A, -wa * .7, .011), P(A, -wa, 0)], g = [P(B, wb, 0), P(B, wb * .7, .007), P(B, -wb * .7, .007), P(B, -wb, 0)], o = []; for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; o.push(...f[k], ...g[k], ...g[m], ...f[k], ...g[m], ...f[m]); } o.push(...f[0], ...f[1], ...f[2], ...f[0], ...f[2], ...f[3], ...g[0], ...g[2], ...g[1], ...g[0], ...g[3], ...g[2]); return weld(mkGeo(o), 30); };
    add('rwiper', 'trim', 'Zadný stierač', 'Os prechádza sklom z krytu motorčeka, ktorý je uchytený na spodnom ráme. Umiestnenie podľa fotiek.', [-.55, 1.25, -.1], ['black', panel(SURF.top, box_, { off: -.008, t: .046, L: .05 }), panel(SURF.top, box_, { off: -.054, t: 0, L: .05 }), 'rubber', rod(Q(...pv, -.010), Q(...pv, .008), .023, .019, 28), 'black', rod(Q(...pv, .006), Q(...pv, .022), .0145, .0125, 24), ball(.0125, Q(...pv, .022), [1, .55, 1]),
      taper(L(pv, e, -.012), L(pv, e, .20), .016, .018, .0125, .0070), taper(L(pv, e, .20), bl(.46), .018, .021, .0055, .0032), tube(range(0, 1, 14).map(t => Q(...bl(t), .0125)), .0042, 60), tube(range(.10, .90, 10).map(t => Q(...bl(t), .0195)), .0026, 40), [.10, .30, .62, .90].map(t => box(.012, .010, .008, Q(...bl(t), .016), 0, .002)), 'rubber', tube(range(0, 1, 14).map(t => Q(...bl(t), .0065)), .0024, 60)], { hinge: 'hatch' }); }
  add('bits', 'trim', 'Anténa, zámok a drobnosti', 'Anténa na ľavom blatníku, zámok zadného skla, gumové dorazy.', [-.2, .85, -.2], ['chrome', rod([.62, .815, -.705], [.62, .835, -.705], .011, .008, 16), rod([.62, .835, -.705], [.60, .90, -.705], .003, .0022, 8), rod([-2.012, .868, 0], [-2.027, .878, 0], .0165, .015, 28), 'black', rod([-2.025, .8767, 0], [-2.0285, .879, 0], .0075), rod([-2.008, .866, 0], [-2.0195, .8737, 0], .0205, .0195, 28)]);
  add('hseal', 'trim', 'Tesnenie zadného skla', 'Gumové tesnenie na hrane zadného čela, na ktoré dosadá sklo.', [-.6, .55, 0], ['rubber', tube(range(-1, 1, 40).map(k => { const z = k * (CB.pt(0, CB.top(0))[1] - .012), y = CB.face(z); return [tail(z, y) + .004, y - .006, z]; }), .0135, 120)]);
  add('plate', 'trim', 'Zadná tabuľka s číslom', 'Miesto pre evidenčné číslo medzi svetlami.', [-1.25, .1, 0], ['seam', panel(SURF.tail, rnd([[-.278, .5505], [.278, .5505], [.278, .7510], [-.278, .7510]], .008, 3), { off: .002, t: .008 }), 'black', box(.010, .128, .536, [-2.076, .640, 0], [0, 0, -.06], .004), 'white', box(.003, .110, .520, [-2.0815, .640, 0], [0, 0, -.06], .001), 'black', [-.17, .17].map(z => box(.020, .016, .062, [-2.083, .735, z], 0, .004)), 'lens', [-.17, .17].map(z => box(.012, .003, .046, [-2.083, .7265, z], 0, .001)), 'steel', [-.105, .105].map(z => rod([-2.082, .688, z], [-2.0845, .688, z], .0045, .0045, 12))]);
  add('cowl', 'trim', 'Stierače a mriežka', 'Prívod vzduchu do kabíny pod čelným sklom a dvojica stieračov.', [.35, .95, 0], ['black', panel(SURF.top, mir([...range(0, 1, 8).map(t => [wsBase(t * .66) - .010, t * .66]), ...range(1, 0, 8).map(t => [hoodRear(t * .66) + .035, t * .66])]), { off: -.012 }),
    tube(range(-.64, .64, 24).map(z => [wsBase(z) + .006, top_(wsBase(z) + .006, z) + .001, z]), .007, 90),
    [[-.47, -.40, .06], [.03, .10, .55]].map(([p, a, b]) => { const Y = (x, z, h) => [x, top_(x, z) + h, z], X = z => wsBase(z) - .030, m = (a + b) / 2, e = [wsBase(p) + .020, 0]; return [rod(Y(e[0], p, -.012), Y(e[0], p, .014), .011, .009, 16), tube([Y(e[0], p, .013), Y(lerp(e[0], X(m), .55), lerp(p, m, .5), .020), Y(X(m), m, .022)], .0045, 24), tube(range(a, b, 12).map(z => Y(X(z), z, .012)), .0042, 40), tube(range(a + .03, b - .03, 8).map(z => Y(X(z), z, .019)), .0026, 24)]; })]);

  });
  sec('bump', [kit.bump], () => { if (kit.bump !== 'eu') return;
  /* vypuklý profil so zaoblenými koncami, ktoré sa zatáčajú k blatníku */
  const cr = (y0, y1, c, d = .085) => { const h = (y1 - y0) / 2, m = (y0 + y1) / 2, o = [[-d, y0 + .014]]; for (let i = 0; i <= 14; i++) { const a = lerp(-PI / 2, PI / 2, i / 14), q = Math.abs(Math.sin(a)) ** .55 * Math.sign(Math.sin(a)); o.push([c * Math.cos(a) ** .55 - .012, m + h * q]); } o.push([-d, y1 - .014]); return o; };
  const bar = (path, prof, r = .035) => { const P = new T.CatmullRomCurve3(path.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal'), Ln = P.getLength(), U = [...range(0, 1, 7).map(q => (1 - Math.cos(q * PI / 2)) * r), ...range(r, Ln - r, 80).slice(1, -1), ...range(1, 0, 7).map(q => Ln - (1 - Math.cos(q * PI / 2)) * r)], pos = [];
    const rows = U.map(u => { const c = P.getPointAt(clamp(u / Ln, 0, 1)), t = P.getTangentAt(clamp(u / Ln, 0, 1)), e = Math.min(u, Ln - u), k = e < r ? Math.sqrt(Math.max(0, 1 - (1 - e / r) ** 2)) : 1, q = prof(c), m = (q[0][1] + q[q.length - 1][1]) / 2; return q.map(([o, y]) => { o = lerp(-.04, o, k); y = m + (y - m) * lerp(.35, 1, k); return [c.x + t.z * o, y, c.z - t.x * o]; }); });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[0].length - 1; j++) { const A = rows[i][j], B = rows[i + 1][j], C = rows[i + 1][j + 1], E = rows[i][j + 1]; pos.push(...A, ...B, ...C, ...A, ...C, ...E); } for (const [q, f] of [[rows[0], 0], [rows[rows.length - 1], 1]]) for (let j = 1; j < q.length - 1; j++) pos.push(...q[0], ...(f ? q[j] : q[j + 1]), ...(f ? q[j + 1] : q[j])); return weld(mkGeo(pos), 72); };
  const bp = h => [...h, ...h.slice(0, -1).reverse().map(([x, z]) => [x, -z])], FP = [[1.716, -.800], [1.80, -.784], [1.92, -.70], [2.0, -.45], [2.03, 0]], RP = [[-1.925, -.803], [-2.00, -.794], [-2.062, -.752], [-2.100, -.62], [-2.135, -.36], [-2.150, 0]], RS = [[-1.985, -.7965], ...RP.slice(2)];
  add('bumpF', 'trim', 'Predný nárazník', 'Nárazník vo farbe karosérie s hranatým výrezom pre smerovku a hmlové svetlo. Tvar podľa fotiek auta zo 70. rokov.', [1.0, -.15, 0], ['paint', bar(bp(FP), c => [[-.085, .392], [-.034, .388], [-.020, .391], [-.008, .400], [-.001, .416], [.004, .440], [.006, .470], [.005, .500], [.001, .520], [-.008, .533], [-.022, .540], [-.040, .542], [-.085, .546]].map(([o, y]) => [o, .534 - (.546 - y) * (.534 - lerp(.402, .340, sm((2.01 - c.x) / .26))) / .154]), .030), 'black', sweep(bp(FP), [[-.150, .520], [-.072, .520], [-.072, .5285], [-.150, .5285]]), 'steel', [-1, 1].map(s => [box(.14, .05, .05, [1.86, .455, s * .40], [0, s * .18, 0], .008)])]);
  add('plateF', 'trim', 'Predná tabuľka s číslom', 'Miesto pre evidenčné číslo v strede nárazníka.', [1.25, -.15, 0], ['black', box(.012, .128, .536, [2.074, .458, 0], 0, .004), 'white', box(.003, .110, .520, [2.0805, .458, 0], 0, .001), 'steel', [-.105, .105].map(z => rod([2.081, .496, z], [2.0835, .496, z], .0045, .0045, 12))]);
  /* zadný nárazník sa hore vysúva viac než dole; výška 384 – 522 mm podľa výkresu, bez gumových dorazov */
  const rp = [[-.085, .386], [-.040, .384], [-.030, .387], [-.0235, .396], [-.013, .440], [-.004, .496], [-.0025, .506], [-.006, .514], [-.014, .520], [-.030, .523], [-.085, .528]];
  add('bumpR', 'trim', 'Zadný nárazník', 'Hliníkový nárazník vo farbe karosérie s gumovou lištou. Končí na boku krátko za podbehom, škárou k bočnici.', [-1.05, -.15, 0], ['paint', bar(bp(RP).reverse(), () => rp, .010), 'rubber', bar(bp(RS).reverse(), () => cr(.449, .497, .021, .03), .016), 'steel', [-1, 1].map(s => box(.12, .05, .05, [-2.00, .45, s * .45], [0, -s * .15, 0], .008)), 'under', panel(SURF.tail, [[-.70, .385], [.70, .385], [.66, .345], [-.66, .345]], { off: -.012, t: .004, L: .12 })]);
  both((s, k) => {
    const pts = new T.CatmullRomCurve3(bp(FP).map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal').getPoints(400), cutp = (a, b) => pts.filter(p => p.z * s > a && p.z * s < b).map(p => [p.x, p.z]);
    add('padF' + k, 'trim', 'Predný gumový doraz ' + (s < 0 ? 'ľavý' : 'pravý'), 'Gumový blok vedľa tabuľky s číslom.', [1.15, -.15, s * .15], ['rubber', bar(cutp(.292, .372), () => cr(.396, .524, .050, .01), .022)]);
    /* bod na povrchu nárazníka: z určuje polohu, o vysunutie von */
    const at = (z, y, o) => { let q = pts[0], d = 9; for (const p of pts) { const e = Math.abs(p.z - s * z); if (e < d) { d = e; q = p; } } const i = pts.indexOf(q), t = pts[Math.min(400, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); return [q.x + t.z * o, y, q.z - t.x * o]; }, Z0 = .392, Z1 = .776, Y0 = .407, Y1 = .500;
    const lipP = densify(rnd([[Z0 - .008, Y0 - .004], [Z1 + .008, Y0 - .004], [Z1 + .008, Y1 + .004], [Z0 - .008, Y1 + .004]], .010, 5), .03).map(([z, y]) => at(z, y, .0065));
    const strip = (a, b, y0, y1, o0, o1) => sweep(cutp(a, b), [[-.01, y0], [o0, y0], [o1, y0 + .005], [o1, y1 - .005], [o0, y1], [-.01, y1]]);
    add('ind' + k, 'trim', 'Predná smerovka a hmlovka ' + (s < 0 ? 'ľavá' : 'pravá'), 'Zvonka oranžová smerovka, vedľa nej hmlové svetlo, obe v čiernom výreze nárazníka.', [1.2, -.1, s * .15], ['paint', tube(lipP, .0036, 160, true), 'black', strip(Z0 - .002, Z1 + .002, Y0 + .0005, Y1 - .0005, .0066, .0070), 'amber', strip(.622, .764, Y0 + .009, Y1 - .009, .0085, .0125), 'chrome', strip(.408, .600, Y0 + .009, Y1 - .009, .0075, .0085), 'lens', strip(.413, .595, Y0 + .013, Y1 - .013, .0090, .0120), 'black', strip(.606, .616, Y0 + .004, Y1 - .004, .0072, .0095), 'steel', [[.400, .455], [.770, .455]].map(([z, y]) => rod(at(z, y, .006), at(z, y, .0092), .0038, .0038, 10))]);
  });
  });
  sec('core', 0, () => {
  /* ---------- nosná časť ---------- */
  const tunnel = [[-.15, .19], ...arc(0, .30, .13, PI, 0, 12), [.15, .19], [.135, .19], ...arc(0, .30, .118, 0, PI, 12), [-.135, .19]];
  /* lisovaný plech: sieť s prelismi */
  const press = (x0, x1, z0, z1, h, nx, nz) => { const pos = [], P = (i, k) => { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, k / nz); return [x, h(x, z), z]; }; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); } return weld(mkGeo(pos), 60); };
  const bead = (v, c, w) => Math.exp(-(((v - c) / w) ** 4)), win = (x, a, b, f = .03) => sm((x - a) / f) * sm((b - x) / f);
  const fl = (x, z) => { const q = Math.abs(z); let r = 0; for (const c of [.30, .46, .53, .60]) r += bead(q, c, .014); return .203 - .013 * r * (win(x, -.78, -.28) + win(x, -.14, .44)) - .012 * bead(x, -.21, .035) * win(q, .17, .66) + .10 * sm((x - .47) / .16) + .05 * sm((-.80 - x) / .10); };
  const hat = (x0, x1, z, y, w = .040, h = .030) => exX([[z - w - .012, y], [z - w, y], [z - w + .006, y - h], [z + w - .006, y - h], [z + w, y], [z + w + .012, y], [z + w + .012, y + .003], [z - w - .012, y + .003]], x0, x1);
  add('floor', 'chassis', 'Podlaha so stredovým tunelom', 'Lisovaná podlaha s prelismi, pozdĺžnikmi a odtokovými zátkami. V tuneli je centrálna rúra pohonu a výfuk.', [0, 0, 0], ['under', exX(tunnel, -.95, .66), 'pan', [-1, 1].map(s => [press(-.90, .64, s * .145, s * .70, fl, 88, 44), hat(-.62, .58, s * .38, .200), box(1.55, .15, .09, [-.18, .262, s * .715], 0, .02), plainBox(1.42, .030, .004, [-.14, .178, s * .742]), range(-.70, .46, 14).map(x => rod([x, .180, s * .7445], [x, .180, s * .7475], .004, .004, 8)),
    [-.62, .46].map(x => [box(.11, .024, .07, [x, .184, s * .705], 0, .006), rod([x, .171, s * .705], [x, .166, s * .705], .020, .018, 20)]), box(.05, .035, .56, [-.86, .235, s * .42], 0, .008)]), 'rubber', [-1, 1].map(s => [[.34, .27], [.34, .57], [-.42, .265], [-.42, .57], [-.05, .565]].map(([x, z]) => [rod([x, .198, s * z], [x, .1885, s * z], .021, .019, 24), ring(.013, .002, [x, .188, s * z], 'y', 20)]))], { shell: 1 });
  add('firewall', 'chassis', 'Deliaca stena motora', 'Oddeľuje motorový priestor od kabíny.', [.3, .1, 0], ['bodyin', box(.014, .50, 1.36, [.655, .54, 0]), box(.20, .014, 1.34, [.57, .79, 0], [0, 0, -.12])], { shell: 1 });
  add('rearfloor', 'chassis', 'Podlaha batožinového priestoru', 'Nad prevodovkou; vzadu je vaňa rezervného kolesa.', [-.4, .1, 0], ['pan', press(-1.93, -1.07, -.50, .50, (x, z) => .551 - .012 * win(x, -1.88, -1.12) * range(-.42, .42, 7).reduce((q, c) => q + (Math.hypot((x + 1.70) / 1.05, z) < .33 ? 0 : bead(z, c, .014)), 0), 60, 90), 'under', box(.86, .006, 1.0, [-1.50, .559, 0]), box(.012, .36, 1.32, [-.93, .37, 0], [0, 0, .25]), box(.30, .012, 1.3, [-1.05, .54, 0]), [-1, 1].map(s => [box(.31, .008, .52, [-.945, .296, s * .415], [0, 0, .20], .003), box(.008, .29, .52, [-1.100, .405, s * .415], 0, .003), box(.44, .008, .27, [-1.755, .415, s * .632], 0, .003), box(.44, .15, .008, [-1.755, .485, s * .503], 0, .003)]), box(.008, .23, 1.40, [-1.962, .455, 0], 0, .003), lathe([[0, .438], [.10, .438], [.11, .446], [.17, .446], [.18, .438], [.255, .438], [.288, .450], [.298, .475], [.31, .55]], [-1.70, 0, 0], 'y', 56), box(.75, .08, .06, [-1.6, .40, -.42]), box(.75, .08, .06, [-1.6, .40, .42])], { shell: 1 });

  /* ---------- interiér ---------- */
  detailInterior({ add, both });

  /* ---------- motor – sklonený o 40° vpravo ---------- */
  const TI = 40 * PI / 180, CY = .355, cylX = [1.345, 1.247, 1.149, 1.051], up = [0, Math.cos(TI), Math.sin(TI)];
  const E = l => l.map(g => typeof g === 'string' ? g : Array.isArray(g) ? E(g) : g.applyMatrix4(new T.Matrix4().makeRotationX(TI)).translate(0, CY, 0));
  const bolts = (xs, y, zs, r = .007) => xs.flatMap(x => zs.map(z => rod([x, y, z], [x, y + .008, z], r, r, 6)));
  add('block', 'engine', 'Blok motora', 'Liatinový radový štvorvalec 1 984 cm³, vŕtanie 86,5 mm × zdvih 84,4 mm.', [.1, .0, 0], E(['iron', box(.44, .155, .17, [1.198, .135, 0], 0, .015), box(.44, .125, .235, [1.198, -.005, 0], 0, .02), range(1.02, 1.38, 6).map(x => box(.014, .12, .19, [x, .12, 0])), box(.02, .20, .26, [.985, .06, 0]), 'gold', [1.10, 1.20, 1.30].map(x => rod([x, .10, -.084], [x, .10, -.092], .02))]), { shell: 1 });
  add('pan', 'engine', 'Olejová vaňa', 'Náplň motorového oleja približne 5 l.', [.1, -.35, 0], ['alu', box(.40, .07, .22, [1.20, .265, -.02], [.15, 0, 0], .02), box(.17, .075, .20, [1.09, .215, -.03], 0, .02), 'steel', rod([1.005, .20, -.03], [.998, .20, -.03], .012, .012, 6)], { shell: 1 });
  add('head', 'engine', 'Hlava valcov', 'Zliatinová hlava s jedným vačkovým hriadeľom (OHC) a dvomi ventilmi na valec.', [.1, .32, .27], E(['alu', box(.43, .10, .175, [1.198, .268, 0], 0, .012), cylX.map(x => rod([x, .275, .085], [x, .262, .105], .022)), cylX.map(x => rod([x, .285, -.085], [x, .295, -.105], .022))]), { shell: 1 });
  detailEngine({ add, both, E, cylX });
  const crank = ['steel', range(1.0, 1.396, 4).map(x => rod([x - .014, 0, 0], [x + .014, 0, 0], .029)), cylX.flatMap((x, i) => { const d = i === 0 || i === 3 ? 1 : -1; return [rod([x - .017, d * .0422, 0], [x + .017, d * .0422, 0], .024), ...[-.026, .026].map(o => box(.016, .125, .062, [x + o, -d * .012, 0], 0, .012))]; }), rod([.94, 0, 0], [1.0, 0, 0], .025), rod([1.39, 0, 0], [1.45, 0, 0], .016), 'iron', rod([.925, 0, 0], [.948, 0, 0], .125, .125, 48), gear(.132, .012, 60, [.937, 0, 0])];
  add('crank', 'engine', 'Kľukový hriadeľ so zotrvačníkom', 'Päť hlavných ložísk. Roztoč ho prepínačom Beh motora.', [.1, -.15, -.45], E(crank), { c: [1.19, CY, 0], anim: (n, t) => n.rotation.x = t });
  const RR = .0422, LL = .144;
  cylX.forEach((x, i) => {
    const ph = i === 0 || i === 3 ? 0 : PI, pin = t => RR * Math.cos(t + ph) + Math.sqrt(LL * LL - (RR * Math.sin(t + ph)) ** 2), y0 = pin(0), W = h => [x, CY + up[1] * h, up[2] * h];
    const mv = (n, t) => { const d = pin(t) - y0; n.position.set(0, up[1] * d, up[2] * d); };
    add('piston' + (i + 1), 'engine', 'Piest ' + (i + 1), 'Priemer 86,5 mm, zdvih 84,4 mm. Poradie zapaľovania 1–3–4–2.', [.1, .18, .15], E(['alu', rod([x, y0 - .022, 0], [x, y0 + .034, 0], .0428, .0428, 36), 'steel', [.012, .02, .028].map(h => new T.TorusGeometry(.0428, .0011, 6, 36).rotateX(PI / 2).translate(x, y0 + h, 0)), rod([x, y0, -.036], [x, y0, .036], .011).rotateY(0)]), { c: W(y0), anim: mv });
    add('rod' + (i + 1), 'engine', 'Ojnica ' + (i + 1), 'Prenáša pohyb piesta na kľukový hriadeľ.', [.1, .05, -.05], E(['steel', box(.014, LL - .035, .022, [x, y0 - LL / 2, 0], 0, .005), rod([x - .012, y0, 0], [x + .012, y0, 0], .019), rod([x - .013, y0 - LL, 0], [x + .013, y0 - LL, 0], .036, .036, 28)]), { c: W(y0), anim: (n, t) => { mv(n, t); n.rotation.x = -(Math.asin(RR * Math.sin(t + ph) / LL)) + (0); } });
  });
  add('cam', 'engine', 'Vačkový hriadeľ', 'Otáča sa polovičnou rýchlosťou kľukového hriadeľa.', [.1, .42, .34], E(['steel', rod([.99, .325, 0], [1.43, .325, 0], .012), cylX.flatMap((x, i) => [-.02, .02].map((o, j) => { const a = i * PI / 2 + j * 1.9; return box(.014, .046, .030, [0, .008, 0], 0, .014).rotateX(a).translate(x + o, .325, 0); }))]), { c: [1.21, CY + up[1] * .325, up[2] * .325], anim: (n, t) => n.rotation.x = t / 2 });
  add('valves', 'engine', 'Ventily a pružiny', 'Osem ventilov, sací a výfukový pre každý valec.', [.1, .36, .30], E(cylX.flatMap(x => [-.02, .02].map(o => ['steel', rod([x + o, .222, 0], [x + o, .228, 0], .019, .012), rod([x + o, .226, 0], [x + o, .30, 0], .004), 'gold', spring([x + o, .262, 0], [x + o, .298, 0], .012, .0018, 5)]))));
  const cs = [1.435, 0, 0], ct = [1.435, .325, 0];
  add('belt', 'engine', 'Rozvodový remeň s kolesami', 'Ozubený remeň poháňa vačkový hriadeľ.', [.32, .1, .1], E(['steel', gear(.030, .022, 20, cs), gear(.058, .022, 40, ct), rod([1.424, .15, .045], [1.446, .15, .045], .024), 'rubber', new T.ExtrudeGeometry((() => { const s = new T.Shape(), a = .0865, o = (r1, r2) => [...arc(0, 0, r1, PI + a, 2 * PI - a, 12), ...arc(0, .325, r2, -a, PI + a, 20)]; o(.034, .062).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); const h = new T.Path(); o(.0305, .0585).forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](...p)); s.holes.push(h); return s; })(), { depth: .02, bevelEnabled: false }).rotateY(PI / 2).translate(1.425, 0, 0)]));
  add('bcover', 'engine', 'Kryt rozvodov', 'Chráni ozubený remeň pred nečistotami.', [.5, .15, .15], E(['black', exX([...arc(0, 0, .055, PI + .12, 2 * PI - .12, 12), ...arc(0, .325, .08, -.12, PI + .12, 20)], 1.45, 1.462)]), { shell: 1 });
  add('pulley', 'engine', 'Remenica a klinový remeň', 'Pohon alternátora a vodného čerpadla.', [.55, -.05, 0], E(['steel', lathe([[.02, 0], [.066, 0], [.056, .008], [.066, .016], [.02, .016]], [1.47, 0, 0], 'x'), 'rubber', tube([[1.478, -.061, 0], [1.478, -.03, .055], [1.478, .06, .03], [1.478, .135, -.13], [1.478, .10, -.185], [1.478, .05, -.17], [1.478, -.035, -.052]], .0055, 60, true)]));
  add('alternator', 'engine', 'Alternátor', 'Dobíja batériu, poháňa ho klinový remeň.', [.3, .15, -.35], E(['alu', rod([1.33, .09, -.165], [1.455, .09, -.165], .058, .058, 28), 'black', rod([1.31, .09, -.165], [1.332, .09, -.165], .048), 'steel', rod([1.455, .09, -.165], [1.485, .09, -.165], .034), range(0, 5.2, 5).map(a => box(.004, .05, .014, [1.4565, .09 + Math.cos(a) * .03, -.165 + Math.sin(a) * .03], [a, 0, 0], .002))]));
  add('exman', 'engine', 'Výfukové zvody', 'Liatinové zvody na pravej, spodnej strane motora.', [.1, .1, .62], ['rust', cylX.map(x => tube([[x, .495, .235], [x - .005, .47, .285], [x - .02, .415, .30], [1.12 + (x - 1.2) * .35, .35, .285]], .019, 20)), tube([[1.14, .36, .285], [1.08, .30, .27], [1.00, .24, .22]], .027, 20)]);
  add('starter', 'engine', 'Štartér', 'Zapadá do ozubeného venca zotrvačníka.', [-.05, -.2, -.35], ['black', rod([.975, .30, -.16], [1.13, .30, -.16], .036), rod([.99, .355, -.165], [1.07, .355, -.165], .02), 'alu', rod([.94, .30, -.16], [.975, .30, -.16], .034)]);

  /* ---------- pohon ---------- */
  const X0 = .72, X1 = -.88, SY = CY, RY = .315, onS = x => [x, lerp(SY, RY, (X0 - x) / (X0 - X1)), 0];
  add('clutchd', 'drive', 'Spojka', 'Jednokotúčová suchá spojka je hneď za motorom.', [-.05, .05, -.4], ['steel', rod([.895, CY, 0], [.921, CY, 0], .10, .118, 40), 'carpet', rod([.921, CY, 0], [.925, CY, 0], .113, .113, 40), 'gold', range(0, 4.7, 3).map(a => rod([.90, CY + Math.cos(a) * .045, Math.sin(a) * .045], [.93, CY + Math.cos(a) * .045, Math.sin(a) * .045], .011))], { c: [.91, CY, 0], anim: (n, t) => n.rotation.x = t });
  add('bell', 'drive', 'Skriňa spojky', 'Spája motor s centrálnou rúrou.', [-.05, .3, 0], ['alu', lathe([[.055, 0], [.075, .02], [.12, .11], [.15, .19], [.158, .255]], [X0 - .005, CY, 0], 'x'), lathe([[.15, 0], [.168, 0], [.168, .012], [.15, .012]], [.962, CY, 0], 'x')], { shell: 1 });
  add('ttube', 'drive', 'Centrálna rúra', 'Tuho spája motor s prevodovkou vzadu. Základ koncepcie transaxle a vyváženého rozloženia hmotnosti.', [0, .22, 0], ['alu', rod(onS(X0), onS(X1), .048, .048, 32, true), lathe([[.045, 0], [.078, 0], [.078, .014], [.045, .014]], onS(X0 - .014), 'x'), lathe([[.045, 0], [.088, 0], [.088, .014], [.045, .014]], onS(X1), 'x')], { shell: 1 });
  add('pshaft', 'drive', 'Hnací hriadeľ', 'Tenký oceľový hriadeľ v centrálnej rúre. Otáča sa rýchlosťou motora.', [0, .05, 0], ['steel', rod(onS(.90), onS(-1.0), .0115), 'gold', [.35, -.08, -.55].map(x => rod(onS(x + .012), onS(x - .012), .042, .042, 28)), 'steel', gear(.02, .03, 12, onS(-.985))], { c: onS(-.05), anim: (n, t) => n.rotation.x = t });
  add('gbox', 'drive', 'Skriňa prevodovky a diferenciálu', 'Prevodovka v jednom celku s rozvodovkou pri zadnej náprave.', [-.15, .3, 0], ['alu', lathe([[.085, 0], [.115, -.03], [.13, -.10]].map(([r, y]) => [r, y]), onS(X1), 'x'), box(.25, .24, .24, [-1.13, RY, 0], 0, .05), rod([-1.2, RY, -.165], [-1.2, RY, .165], .092, .092, 36), box(.34, .20, .19, [-1.40, RY + .005, 0], 0, .045), range(-1.52, -1.28, 5).map(x => box(.008, .215, .20, [x, RY + .005, 0], 0, .004)), box(.06, .17, .17, [-1.59, RY + .005, 0], 0, .03)], { shell: 1 });
  const gs = [[.050, .030], [.044, .036], [.038, .042], [.033, .047]];
  add('gears', 'drive', 'Ozubené kolesá prevodovky', 'Dva hriadele s kolesami jednotlivých stupňov. Schéma, počty zubov nie sú skutočné.', [-.15, -.2, 0], ['steel', rod([-1.0, RY + .038, 0], [-1.58, RY + .038, 0], .011), rod([-1.22, RY - .042, 0], [-1.58, RY - .042, 0], .013), 'gold', gs.map(([a, b], i) => [gear(b, .024, 16 + i * 2, [-1.33 - i * .062, RY + .038, 0]), gear(a, .024, 26 - i * 2, [-1.33 - i * .062, RY - .042, 0])])]);
  add('diff', 'drive', 'Diferenciál', 'Tanierové koleso a satelity rozdeľujú pohon na zadné kolesá.', [-.1, -.35, 0], ['steel', gear(.082, .018, 40, [-1.2, RY, .055], 'z', .04), rod([-1.2, RY, .045], [-1.2, RY, .03], .082, .06, 36), 'gold', rod([-1.2, RY - .035, 0], [-1.2, RY - .018, 0], .022, .016, 14), rod([-1.2, RY + .035, 0], [-1.2, RY + .018, 0], .022, .016, 14), rod([-1.2, RY, .036], [-1.2, RY, .018], .025, .017, 14), rod([-1.2, RY, -.036], [-1.2, RY, -.018], .025, .017, 14), 'steel', rod([-1.2, RY, -.05], [-1.2, RY, -.16], .017), rod([-1.2, RY, .06], [-1.2, RY, .16], .017)], { c: [-1.2, RY, 0], anim: (n, t) => n.rotation.z = -t / 4 });
  add('shiftrod', 'drive', 'Radiace tiahlo', 'Vedie od páky dozadu k prevodovke.', [0, .42, 0], ['steel', rod([.02, .455, 0], [-1.10, .425, .03], .007), rod([-1.10, .425, .03], [-1.24, .425, .03], .012), ball(.013, [.02, .455, 0])]);

  });
  sec('house', ASC, () => {
  /* podbeh: plášť presne podľa výrezu v blatníku, od vonkajšieho plechu po vnútornú stenu */
  const well = (s, A, cx, zi, y0) => { const a = arch(A, cx, .003), e = [[a[0][0], .235], ...a, [a[40][0], .235]], pos = []; for (let i = 0; i < e.length - 1; i++) for (let j = 0; j < 4; j++) { const P = (q, t) => [q[0], q[1], s * lerp(side(q[0], q[1]) - .005, zi, t)], p = P(e[i], j / 4), q = P(e[i + 1], j / 4), r = P(e[i], (j + 1) / 4), u = P(e[i + 1], (j + 1) / 4); pos.push(...p, ...q, ...r, ...q, ...u, ...r); }
    return [weld(mkGeo(pos)), panel({ f: (u, v) => [u, v, s * zi], o: [0, 0, s] }, [[a[0][0], y0], ...a.filter(q => q[1] > y0 + .01), [a[40][0], y0]], { t: 0, L: .12 })]; };
  both((s, k) => add('inner' + k, 'chassis', 'Vnútorný blatník a nosník ' + s_(s), 'Pozdĺžny nosník s domcom, do ktorého sa opiera vzpera MacPherson.', [.45, .1, s * .3], ['bodyin', box(1.15, .10, .07, [1.22, .40, s * .44], 0, .015), box(.77, .26, .010, [1.045, .56, s * .50]), box(.20, .13, .010, [1.52, .47, s * .50]), rod([1.162, .30 + .353 * (1 + (ASC - 1) * .75) + .012, s * .550], [1.16, .735, s * .545], .096, .085, 28, true), rod([1.16, .73, s * .545], [1.16, .742, s * .545], .09), new T.CylinderGeometry(.086, .098, .36, 28, 1, true, s > 0 ? PI / 2 : -PI / 2, PI).translate(1.161, .555, s * .546),
    /* vodorovný plech medzi vežou a blatníkom uzatvára motorový priestor */
    (() => { const pos = [], P = (x, t) => { const zo = Math.min(.668, zc(x) - .045) + .012, yo = top_(x, zo) - .030, yi = Math.min(yo - .012, .690); return [x, lerp(yi, yo, t * t), s * lerp(.498, zo, t)]; }; range(.66, 1.625, 26).forEach((x, i, X) => { if (i < 26) for (let j = 0; j < 6; j++) { const a = P(x, j / 6), b = P(X[i + 1], j / 6), c = P(x, (j + 1) / 6), d = P(X[i + 1], (j + 1) / 6); pos.push(...a, ...b, ...c, ...b, ...d, ...c); } }); return weld(mkGeo(pos)); })(), box(.78, .10, .008, [1.05, .650, s * .50]), range(.74, 1.50, 5).map(x => hex([x, top_(x, .645) - .032, s * .650], [0, 1, 0], .006, .005)),
    'under', well(s, ARCHF, 1.2, .507, .33)], { shell: 1 }));
  both((s, k) => add('house' + k, 'chassis', 'Zadný podbeh ' + s_(s), 'Vnútorný kryt zadného kolesa.', [-.35, .1, s * .3], ['under', well(s, ARCHR, -1.2, .505, .24)], { shell: 1 }));
  });
  sec('seats', [kit.seats], () => { if (kit.seats !== 'std') return;
  seatStd({ add });
  });
  /* ---------- nápravy ---------- */
  sec('susp', [par.ride, TR], () => {
  const RY = .315;
  both((s, k) => { const zi = s * .175, zo = s * (.60 + TR), yw = .307 + RIDE; add('half' + k, 'drive', 'Poloos ' + (s < 0 ? 'ľavá' : 'pravá'), 'Hriadeľ s dvomi homokinetickými kĺbmi.', [-.05, 0, s * .32], ['steel', rod([-1.2, RY, zi], [-1.2, yw, zo], .0135), rod([-1.2, RY, zi - s * .01], [-1.2, RY, zi + s * .03], .048, .048, 28), rod([-1.2, yw, zo - s * .03], [-1.2, yw, zo + s * .01], .048, .048, 28), 'rubber', [0, 1, 2].map(i => ring(.040 - i * .008, .007, [-1.2, RY, zi + s * (.04 + i * .013)])), [0, 1, 2].map(i => ring(.040 - i * .008, .007, [-1.2, yw, zo - s * (.04 + i * .013)]))], { c: [-1.2, (RY + yw) / 2, (zi + zo) / 2], anim: (n, t) => n.rotation.z = -t / 4 }); });

  const zF = .709 + TR, zR = .686 + TR, YW = .307 + RIDE;
  add('subframe', 'susp', 'Priečnik prednej nápravy', 'Nesie motor, ramená a prevodku riadenia.', [.1, -.4, 0], ['black', box(.11, .05, .82, [1.16, .235, 0], 0, .018), [-1, 1].map(s => [box(.10, .12, .07, [1.16, .30, s * .40], [s * .3, 0, 0], .02), rod([1.18, .26, s * .22], [1.19, .33, s * .19], .028)])]);
  add('rack', 'susp', 'Riadenie s tyčami', 'Hrebeňové riadenie bez posilňovača.', [.35, -.3, 0], ['alu', rod([1.05, .315, -.28], [1.05, .315, .28], .022), rod([1.05, .30, -.20], [1.03, .37, -.23], .024), 'rubber', [-1, 1].map(s => range(0, 5, 5).map(i => ring(.022 + (i % 2) * .004, .005, [1.05, .315, s * (.29 + i * .012)]))), 'steel', [-1, 1].map(s => [rod([1.05, .315, s * .34], [1.07, YW, s * (zF - .12)], .009), ball(.016, [1.07, YW, s * (zF - .12)])])]);
  add('column', 'susp', 'Stĺpik riadenia', 'Spája volant s prevodkou riadenia.', [.1, .4, -.3], ['steel', rod([.10, .725, -.38], [.62, .50, -.33], .014), rod([.62, .50, -.33], [1.03, .37, -.23], .010), ball(.02, [.62, .50, -.33]), 'black', rod([.16, .70, -.375], [.42, .585, -.35], .030), rod([.15, .705, -.375], [.15, .72, -.52], .007), rod([.15, .705, -.375], [.15, .72, -.23], .007)]);
  both((s, k) => {
    const st = [1.17, YW - .02, s * (zF - .115)], tp = [1.16, .725, s * .545];
    add('strut' + k, 'susp', 'Vzpera MacPherson ' + (s < 0 ? 'ľavá' : 'pravá'), 'Tlmič a vinutá pružina v jednom celku, hore opretá o domec.', [.12, .3, s * .45], ['black', rod(st, V3(st).lerp(V3(tp), .55).toArray(), .026), 'steel', rod(V3(st).lerp(V3(tp), .5).toArray(), tp, .011), 'spring', spring(V3(st).lerp(V3(tp), .40).toArray(), V3(st).lerp(V3(tp), .95).toArray(), .062, .0065, 6), 'black', rod(V3(st).lerp(V3(tp), .38).toArray(), V3(st).lerp(V3(tp), .405).toArray(), .078, .078, 28), rod(V3(st).lerp(V3(tp), .95).toArray(), tp, .07, .05, 28)]);
    add('arm' + k, 'susp', 'Spodné rameno ' + (s < 0 ? 'ľavé' : 'pravé'), 'Trojuholníkové rameno prednej nápravy.', [.1, -.25, s * .38], ['black', rod([1.10, .235, s * .36], [1.19, YW - .105, s * (zF - .09)], .018, .013), rod([1.36, .235, s * .38], [1.19, YW - .105, s * (zF - .09)], .016, .013), 'rubber', rod([1.08, .235, s * .36], [1.125, .235, s * .36], .022), rod([1.34, .235, s * .38], [1.385, .235, s * .38], .022), 'steel', ball(.02, [1.19, YW - .10, s * (zF - .088)])]);
    add('hubF' + k, 'susp', 'Predný kotúč a strmeň ' + s_(s), 'Vpredu sú kotúčové brzdy.', [.1, 0, s * .22], ['iron', lathe([[.03, -.006], [.128, -.006], [.128, .006], [.075, .006], [.072, .03], [.03, .03]].map(([r, y]) => [r, y * s]), [1.2, YW, s * (zF - .06)]), rod([1.2, YW, s * (zF - .13)], [1.2, YW, s * (zF - .01)], .028), 'gold', box(.075, .12, .062, [1.105, YW + .03, s * (zF - .062)], 0, .018), 'iron', box(.05, .19, .04, [1.18, YW - .01, s * (zF - .11)], 0, .015)]);
    add('drum' + k, 'susp', 'Zadný brzdový bubon ' + s_(s), 'Základná 924 má vzadu bubnové brzdy.', [-.1, 0, s * .22], ['iron', lathe([[.03, .02], [.112, .02], [.12, .01], [.12, -.045], [.112, -.05], [.03, -.05]].map(([r, y]) => [r, y * s]), [-1.2, YW, s * (zR - .045)]), range(-.03, .0, 3).map(z => ring(.12, .003, [-1.2, YW, s * (zR - .045) + s * z]))]);
    add('trail' + k, 'susp', 'Šikmé rameno zadnej nápravy ' + (s < 0 ? 'ľavé' : 'pravé'), 'Nezávislé zavesenie kolesa. Odpruženie zabezpečuje torzná tyč.', [-.05, -.32, s * .42], ['black', exZ([[-.80, .27], [-.80, .325], [-1.12, YW + .045], [-1.24, YW + .045], [-1.24, YW - .045], [-1.12, YW - .045]], 0, .022).translate(0, 0, s * .56 - .011), rod([-.86, .275, s * .34], [-1.17, YW - .03, s * (zR - .13)], .023, .03), 'rubber', rod([-.86, .275, s * .31], [-.86, .275, s * .365], .03), 'iron', rod([-1.2, YW, s * .56], [-1.2, YW, s * (zR - .10)], .05)]);
    add('damper' + k, 'susp', 'Zadný tlmič ' + s_(s), 'Teleskopický tlmič za nápravou.', [-.2, .25, s * .42], ['spring', rod([-1.29, YW - .04, s * .555], [-1.36, YW + .16, s * .53], .022), 'steel', rod([-1.36, YW + .16, s * .53], [-1.41, .60, s * .51], .009), 'black', rod([-1.37, YW + .19, s * .527], [-1.40, .58, s * .512], .027)]);
  });
  add('torsion', 'susp', 'Torzné tyče v priečnej rúre', 'Priečna rúra ukrýva dve torzné tyče, ktoré pružia zadnú nápravu.', [.1, -.42, 0], ['black', rod([-.80, .295, -.50], [-.80, .295, .50], .032, .032, 28), 'spring', rod([-.80, .295, -.59], [-.80, .295, .59], .013), 'rubber', [-1, 1].map(s => rod([-.80, .295, s * .50], [-.80, .295, s * .535], .042, .042, 28))]);
  both((s, k) => {
    add('dshield' + k, 'susp', 'Kryt kotúča ' + s_(s), 'Plechový štít chráni kotúč pred kameňmi a prachom.', [.08, 0, s * .16], ['grey', lathe([[.045, 0], [.100, 0], [.108, .005], [.140, .005], [.147, .012]].map(([r, y]) => [r, y * s]), [1.2, YW, s * (zF - .100)])]);
    add('hose' + k, 'susp', 'Brzdové hadice a skrutky ' + s_(s), 'Pružné hadice k brzdám, uloženia, čapy a skrutky náprav.', [.05, -.32, s * .30], ['rubber', tube([[1.105, YW + .07, s * (zF - .09)], [1.05, YW + .10, s * (zF - .16)], [1.02, .43, s * (.54)], [1.03, .47, s * .515]], .0055, 34), tube([[-1.13, YW + .02, s * .565], [-1.06, YW + .06, s * .53], [-.98, .40, s * .49], [-.95, .44, s * .47]], .0055, 34), rod([-1.20, .505, s * .555], [-1.20, .455, s * .555], .026, .016, 20), rod([1.19, YW - .080, s * (zF - .088)], [1.19, YW - .060, s * (zF - .088)], .022, .014, 20),
      'steel', rod([1.03, .465, s * .515], [1.03, .485, s * .512], .0085, .0085, 6), rod([-.95, .435, s * .47], [-.95, .455, s * .468], .0085, .0085, 6), box(.03, .004, .03, [1.03, .474, s * .510]), box(.03, .004, .03, [-.95, .445, s * .465]), [[1.07, .235, s * .36, -1], [1.395, .235, s * .38, 1]].map(([x, y, z, d]) => [rod([x, y, z], [x + d * .004, y, z], .020, .020, 20), hex([x, y, z], [d, 0, 0], .010, .012)]), hex([1.19, YW - .118, s * (zF - .088)], [0, -1, 0], .010, .010), [[1.13, .21, .30], [1.19, .21, .30], [1.13, .21, .38], [1.19, .21, .38]].map(([x, y, z]) => hex([x, y, s * z], [0, -1, 0], .009, .007)), [[-.86, .305], [-.86, .37]].map(([x, z]) => hex([x, .275, s * z], [0, 0, s], .012, .008)), [0, 1, 2].map(i => hex([-.80 + Math.cos(i * 2.09) * .034, .295 + Math.sin(i * 2.09) * .034, s * .537], [0, 0, s], .007, .006)), [[-1.29, YW - .04, .555], [-1.41, .60, .51]].map(([x, y, z]) => [rod([x, y, s * (z - .022)], [x, y, s * (z + .022)], .019, .019, 20), hex([x, y, s * (z + .022)], [0, 0, s], .010, .008)])]);
  });
  add('arbF', 'susp', 'Predný stabilizátor', 'Obmedzuje náklon v zákrutách.', [.4, -.42, 0], ['spring', tube([[1.22, .22, -.56], [1.42, .215, -.50], [1.47, .22, -.38], [1.47, .22, .38], [1.42, .215, .50], [1.22, .22, .56]], .0105, 80)]);

  });
  /* ---------- kolesá ---------- */
  const zF = .709 + TR, zR = .686 + TR, YW = .307 + RIDE;
  sec('wheels', [par.ride, TR, par.rim, kit.tyre, kit.rim], () => both((s, k) => {
    const an = (n, t) => n.rotation.z = -t / 4;
    for (const [id, n, x, z, e] of [['wheelF', 'Predné', 1.2, zF, .1], ['wheelR', 'Zadné', -1.2, zR, -.1]])
{
      const W = wheelParts(TY, kit.rim, par.rim, s, [x, YW, s * z]), o = { c: [x, YW, s * z], anim: an }, P = (n === 'Predné' ? 'predná ' : 'zadná ') + (s < 0 ? 'ľavá' : 'pravá'), Q = (n === 'Predné' ? 'predný ' : 'zadný ') + (s < 0 ? 'ľavý' : 'pravý'), O = (d) => [e, 0, s * d];
      add(id + k, 'wheels', 'Pneumatika ' + P, 'Rozmer ' + TY.n + ', vonkajší priemer ' + Math.round(RO * 2000) + ' mm. Obutie zmeníš v karte Výbava.', O(.45), W.tyre, o);
      add(id.replace('wheel', 'rim') + k, 'wheels', 'Disk ' + Q, 'Disk s ventilom. Typ a farbu zmeníš v karte Výbava.', O(.80), W.rim, o);
      if (W.ring) add(id.replace('wheel', 'ring') + k, 'wheels', 'Prítlačný kruh ' + Q, 'Skrutkami zovrie pätku pneumatiky, aby sa pri nízkom tlaku nevyzula.', O(1.0), W.ring, o);
      add(id.replace('wheel', 'nuts') + k, 'wheels', 'Matice kolesa ' + (n === 'Predné' ? 'predné ' : 'zadné ') + (s < 0 ? 'ľavé' : 'pravé'), 'Štyri matice kolesa.', O(1.12), W.nuts, o);
      add(id.replace('wheel', 'cap') + k, 'wheels', 'Stredová krytka ' + P, 'Čierna krytka náboja.', O(1.24), W.cap, o);
    }
  }));
  sec('sys', 0, () => {
  /* ---------- systémy ---------- */
  add('radiator', 'sys', 'Chladič s ventilátorom', 'Kvapalinové chladenie, náplň približne 7 l.', [.6, .1, 0], ['alu', box(.035, .30, .50, [1.76, .40, -.03], [0, 0, .1], .006), range(-.26, .20, 22).map(z => box(.042, .29, .004, [1.76, .40, z], [0, 0, .1], .001)), 'black', box(.05, .31, .035, [1.76, .40, -.30], [0, 0, .1], .01), box(.05, .31, .035, [1.76, .40, .24], [0, 0, .1], .01), ring(.13, .008, [1.70, .40, -.03], 'x'), rod([1.66, .40, -.03], [1.72, .40, -.03], .035), range(0, 5.1, 5).map(a => box(.008, .10, .035, [0, .075, 0], [0, .5, 0], .003).rotateX(a).translate(1.705, .40, -.03)), tube([[1.735, .52, .22], [1.65, .57, .24], [1.52, .58, .22], [1.43, .55, .19]], .019, 30), tube([[1.735, .28, -.28], [1.62, .27, -.24], [1.50, .33, -.14], [1.45, .37, -.06]], .019, 30)]);
  detailBay({ add, both });
  add('tank', 'sys', 'Palivová nádrž', 'Uložená vzadu pod batožinovým priestorom. Objem približne 62 l.', [-.55, -.25, 0], ['black', box(.23, .20, .78, [-1.80, .42, -.02], 0, .05), 'steel', tube([[-1.76, .47, .34], [-1.66, .60, .56], [-1.45, .76, .66], [-1.18, .835, .705]], .022, 40), rod([-1.19, .834, .700], [-1.165, .840, .738], .030)], { shell: 1 });
  add('fpump', 'sys', 'Palivové čerpadlo a vedenie', 'Elektrické čerpadlo tlačí palivo dopredu ku vstrekovaniu.', [-.3, -.4, -.15], ['steel', rod([-1.60, .27, .30], [-1.42, .27, .30], .024), 'gold', tube([[-1.42, .27, .30], [-1.0, .200, .262], [0, .188, .262], [.54, .196, .262], [.685, .34, .32], [.69, .60, .28], [.69, .62, -.28], [.95, .60, -.42], [1.42, .55, -.40]], .0045, 130)]);
  add('exhaust', 'sys', 'Výfuková sústava', 'Príruba za zvodmi, predný tlmič v tuneli, koncový tlmič vzadu vľavo. Koncovka vyčnieva pod ľavou stranou nárazníka.', [0, -.55, .1], ['exh', tube([[1.0, .24, .22], [.86, .185, .15], [.60, .165, .11], [0, .165, .10], [-.58, .165, .10], [-.78, .168, .01], [-.98, .172, -.14], [-1.20, .180, -.27], [-1.45, .195, -.33], [-1.64, .232, -.34]], .0215, 140), rod([.05, .167, .10], [-.33, .167, .105], .054, .054, 32), [[.05, 1, .10], [-.33, -1, .105]].map(([x, d, z]) => [rod([x, .167, z], [x + d * .045, .167, z], .054, .024, 32), ring(.055, .003, [x - d * .004, .167, z], 'x', 32)]),
    rod([-1.925, .240, -.36], [-1.635, .240, -.36], .078, .078, 40).applyMatrix4(new T.Matrix4().makeTranslation(0, 0, -.36 * -.35)).applyMatrix4(new T.Matrix4().makeScale(1, 1, 1.35)), [-1.925, -1.635].map(x => ring(.079, .0045, [0, 0, 0], 'x', 40).scale(1, 1, 1.35).translate(x, .240, -.316)), [-1.83, -1.73].map(x => ring(.078, .003, [0, 0, 0], 'x', 40).scale(1, 1, 1.35).translate(x, .240, -.316)), 'steel', rod([.905, .200, .172], [.893, .195, .166], .046, .046, 28), [0, 2.09, 4.19].map(a => hex([.905, .20 + Math.cos(a) * .035, .172 + Math.sin(a) * .035], [1, .2, 0], .007, .012)), [[.36, .165, .103], [-.44, .166, .108], [-1.42, .193, -.325]].map(([x, y, z]) => [rod([x - .014, y, z], [x + .014, y, z], .026, .026, 28), rod([x, y - .02, z - .018], [x, y - .034, z - .018], .005, .005, 8), rod([x, y - .02, z + .018], [x, y - .034, z + .018], .005, .005, 8)]),
    'chrome', new T.TubeGeometry(new T.CatmullRomCurve3([[-1.90, .240, -.375], [-1.99, .246, -.40], [-2.08, .250, -.412], [-2.160, .247, -.415]].map(V3)), 30, .0265, 32), ring(.0265, .0022, [0, 0, 0], 'x', 32).translate(-2.160, .247, -.415), 'seam', rod([-2.157, .247, -.415], [-2.14, .249, -.414], .0252, .0252, 28), 'rubber', [[-.44, .20, .108], [-1.60, .345, -.32], [-1.90, .345, -.32]].map(([x, y, z]) => ring(.018, .006, [x, y, z], 'x', 20)), 'steel', [[-1.60, .345, -.32], [-1.90, .345, -.32]].map(([x, y, z]) => [rod([x, y + .018, z], [x, y + .10, z], .004), rod([x, y - .02, z], [x, y - .04, z], .004)])]);
  add('spare', 'sys', 'Rezervné koleso', 'Uložené vo vani pod kobercom batožinového priestoru.', [-.5, .4, 0], wheelGeo(TYRES.std, 'std', 1, 1, [0, 0, 0]).map(function f(q) { return typeof q === 'string' ? q : Array.isArray(q) ? q.map(f) : q.rotateX(-PI / 2).scale(.86, .72, .86).translate(-1.70, .49, 0); }), { c: [-1.70, .49, 0] });
  { const p = parts.find(p => p.id === 'radiator'); p.geo.forEach(q => q.geo.translate(-.05, 0, 0)); }
  });
  buildKit({ sec, add, both, kit, par, TY, RO, YW, zF, zR });
  return all;
}
/* najvyšší bod auta a obrys sú kalibrované na výšku 1 270 mm */
function s_(s) { return s < 0 ? 'ľavý' : 'pravý'; }
const HINGES = { doorL: { p: [.445, .6, -.80], a: 'y', m: -1.08 }, doorR: { p: [.445, .6, .80], a: 'y', m: 1.08 }, hood: { p: [.50, .86, 0], a: 'z', m: .85 }, hatch: { p: [GX(134), 1.215, 0], a: 'z', m: -.80 }, lamps: { p: [1.640, .668, 0], a: 'z', m: .75 } };
/* pri rozklade sa skupiny posúvajú po poschodiach */
const LEVEL = { body: 1.0, glass: 1.15, trim: .95, rally: .5, inter: .62, chassis: .22, engine: 0, drive: 0, susp: -.05, wheels: 0, sys: 0 };
