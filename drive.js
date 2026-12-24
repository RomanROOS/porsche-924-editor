/* Jazda po púšti. Auto sa zlúči do niekoľkých sietí podľa materiálu, aby sa stíhalo vykresľovať aj na telefóne.
   Pohyb: dvojstopový model so šmykom na piesku, nadvihnutie, klopenie a kolísanie počíta štvorica pružín s tlmičmi. */
const SANDH = { /* výška terénu; rovnaký vzorec beží aj vo vertex shaderi */
  js(x, z) {
    const s = sm((Math.hypot(x, z) - 14) / 55), S = Math.sin;
    let h = 2.5 * S(x * .055 + 1.3 * S(z * .023)) + 1.3 * S(z * .085 + 1.1 * S(x * .031)) + .30 * S(x * .31 + z * .17) * S(z * .27 - x * .11);
    const q = Math.max(0, S(x * .041 + 2) * S(z * .037 + 1)); h += 5.5 * q * q * q;
    return h * s + .035 * S(x * 1.1) * S(z * .9 + x * .2);
  },
  gl: `float H(vec2 p){float s=smoothstep(14.,69.,length(p));float h=2.5*sin(p.x*.055+1.3*sin(p.y*.023))+1.3*sin(p.y*.085+1.1*sin(p.x*.031))+.30*sin(p.x*.31+p.y*.17)*sin(p.y*.27-p.x*.11);float q=max(0.,sin(p.x*.041+2.)*sin(p.y*.037+1.));h+=5.5*q*q*q;return h*s+.035*sin(p.x*1.1)*sin(p.y*.9+p.x*.2);}`
};

/* zvuk motora: štvorvalec zapaľuje dvakrát za otáčku. Všetko vzniká v prehliadači, bez nahrávok */
function engineSound() {
  let A = null, n = {}, on = true; try { on = localStorage.getItem('p924snd') !== '0'; } catch (e) {}
  const make = () => { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; A = new X(); const out = A.createGain(); out.gain.value = 0; const cp = A.createDynamicsCompressor(); out.connect(cp); cp.connect(A.destination);
    const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1; const sh = A.createWaveShaper(), cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; cv[i] = Math.tanh(2.6 * x + .35) - .33; } sh.curve = cv; const eg = A.createGain(); eg.gain.value = .5; sh.connect(lp); lp.connect(eg); eg.connect(out);
    const os = [[.5, .34, 'triangle'], [1, .52, 'sawtooth'], [1.5, .13, 'triangle'], [2, .20, 'sawtooth'], [4, .06, 'square']].map(([k, g, t]) => { const o = A.createOscillator(), q = A.createGain(); o.type = t; q.gain.value = g; o.connect(q); q.connect(sh); o.start(); return [o, k]; });
    const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ns = (type, f, q) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(out); s.start(); return [F, g]; };
    n = { out, lp, eg, os, intake: ns('bandpass', 420, .8), sand: ns('lowpass', 600, .3), wind: ns('highpass', 1800, .2) }; };
  return { get on() { return on; }, start() { if (!A) make(); if (A) { A.resume(); n.out.gain.setTargetAtTime(on ? .55 : 0, A.currentTime, .15); } }, stop() { if (A) { n.out.gain.setTargetAtTime(0, A.currentTime, .05); setTimeout(() => { if (A && n.idle) A.suspend(); }, 300); n.idle = true; } }, wake() { n.idle = false; },
    toggle() { on = !on; try { localStorage.setItem('p924snd', on ? '1' : '0'); } catch (e) {} if (on) this.start(); else if (A) n.out.gain.setTargetAtTime(0, A.currentTime, .05); return on; },
    set(rpm, thr, v, slip, inside) { if (!A || A.state !== 'running') return; const t = A.currentTime, f = rpm / 30; n.os.forEach(([o, k]) => o.frequency.setTargetAtTime(f * k, t, .03)); n.lp.frequency.setTargetAtTime((260 + rpm * .20 + thr * 1500) * (inside ? .62 : 1), t, .05); n.eg.gain.setTargetAtTime(.26 + thr * .34 + rpm / 22000, t, .06); n.intake[0].frequency.setTargetAtTime(200 + rpm * .13, t, .05); n.intake[1].gain.setTargetAtTime(thr * .10 + .01, t, .06); n.sand[1].gain.setTargetAtTime(Math.min(.32, v * .012 + slip * .22), t, .08); n.wind[1].gain.setTargetAtTime(Math.min(.10, v * v * .00009), t, .1); } };
}
function makeDrive(C) {
  const { V, scene, cam, ren, sun, ENV, UN, stage } = C, H = SANDH.js, $ = i => document.getElementById(i);
  const D = { on: false, view: 0 }, W3 = new THREE.Group(), car = new THREE.Group(); W3.visible = false; W3.add(car); scene.add(W3); car.rotation.order = 'YZX';
  const inp = { gas: 0, brk: 0, steer: 0, kg: 0, kb: 0, kl: 0, kr: 0 };
  const snd = engineSound(), nd = {}; let bodyG, corners, sw, st, keep;

  /* ---- zem ---- */
  const L = c => new THREE.Color(c).convertSRGBToLinear();
  const gu = { sun: { value: new THREE.Vector3(3.4, 7, 4.4).normalize() }, a: { value: L('#cda56d') }, b: { value: L('#a47442') }, hz: { value: L('#ecd9b8') }, sm: { value: null }, sx: { value: new THREE.Matrix4() }, son: { value: 0 }, ts: { value: 1 / 1024 }, lit: UN.uLit, cl: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const ground = (() => {
    const R = 76, A = 120, pos = [0, 0, 0], ix = [], r = []; for (let i = 0; i < R; i++) r.push(.5 * i + .5 + 420 * Math.pow(i / (R - 1), 5));
    r.forEach(q => { for (let j = 0; j < A; j++) pos.push(Math.cos(j / A * 2 * PI) * q, 0, Math.sin(j / A * 2 * PI) * q); });
    for (let j = 0; j < A; j++) { const k = (j + 1) % A; ix.push(0, 1 + k, 1 + j); for (let i = 0; i < R - 1; i++) { const a = 1 + i * A + j, b = 1 + i * A + k, c = a + A, d = b + A; ix.push(a, b, c, b, d, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: gu,
      vertexShader: `precision highp float;varying vec3 w;${SANDH.gl}void main(){vec4 q=modelMatrix*vec4(position,1.);q.y=H(q.xz);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `precision highp float;varying vec3 w;uniform vec3 sun,a,b,hz;uniform sampler2D sm;uniform mat4 sx;uniform float son,ts,lit;uniform vec4 cl;
#include <packing>
${SANDH.gl}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);i=mod(i,289.);
#define R(q) fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453)
return mix(mix(R(i),R(i+vec2(1,0)),f.x),mix(R(i+vec2(0,1)),R(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=w.xz;float d=distance(w,cameraPosition),e=.22+d*.004;
vec3 n=normalize(vec3(H(p-vec2(e,0))-H(p+vec2(e,0)),2.*e,H(p-vec2(0,e))-H(p+vec2(0,e))));
float f1=1.-smoothstep(8.,45.,d),f2=1.-smoothstep(2.,14.,d);
float rp=cos(p.x*9.+p.y*3.5+2.2*sin(p.y*.7+sin(p.x*.4))+1.5*n2(p*1.3));n.x+=rp*.16*f1*(.4+.6*n2(p*.35));n.z+=rp*.06*f1;n=normalize(n);
float l=max(dot(n,sun),0.);vec3 c=mix(b*.55,a*1.12,smoothstep(.25,.97,l));
c*=.90+.16*n2(p*.21)+.10*(n2(p*38.)-.5)*f2+.10*(n2(p*11.)-.5)*f1;
if(son>.5){vec4 q=sx*vec4(w,1.);if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99&&q.z<1.){float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-.0015,unpackRGBAToDepth(texture2D(sm,q.xy+vec2(float(i),float(j))*ts*1.3)));c*=mix(.40,1.,s/9.);}}
if(lit>0.){vec2 r=p-cl.xy;float a=r.x*cl.z-r.y*cl.w-1.9,b=r.x*cl.w+r.y*cl.z;if(a>0.){float w=.36+.17*a;float L=exp(-pow((b-.56)/w,2.))+exp(-pow((b+.56)/w,2.));c*=1.+L*.60*smoothstep(.2,1.8,a)*exp(-a*.08)*vec3(1.05,.95,.70);}}
c=mix(c,hz,smoothstep(25.,330.,d));gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}` })); m.frustumCulled = false; W3.add(m); return m; })();
  const sky = C.desert.children[1].clone(); sky.scale.setScalar(5.4); W3.add(sky);

  /* ---- kamene ---- */
  const N = 150, rockG = (() => { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const k = .80 + .32 * Math.abs(Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.3 + v.z * 2.9)); q.setXYZ(i, v.x * k, v.y * k * .72, v.z * k); } g.computeVertexNormals(); return g; })();
  const rocks = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: L('#8f6a47'), roughness: .95, flatShading: true }), N); rocks.frustumCulled = false; W3.add(rocks);
  let cell = '', list = []; const rnd = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  function placeRocks(x, z) {
    const S = 21, ci = Math.round(x / S), cj = Math.round(z / S), key = ci + ',' + cj; if (key === cell) return; cell = key; list = []; const o = new THREE.Object3D();
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const a = ci + i, b = cj + j; if (rnd(a, b, 1) > .80 || list.length >= N) continue; const px = (a + rnd(a, b, 2) - .5) * S, pz = (b + rnd(a, b, 3) - .5) * S; if (Math.hypot(px, pz) < 16) continue; const q = rnd(a, b, 4), r = q > .84 ? .7 + (q - .84) * 5 : .08 + q * .28; list.push({ x: px, z: pz, r }); o.position.set(px, H(px, pz) + r * .12, pz); o.rotation.set(rnd(a, b, 5) * .5, rnd(a, b, 6) * 6.3, 0); o.scale.setScalar(r); o.updateMatrix(); rocks.setMatrixAt(list.length - 1, o.matrix); }
    rocks.count = list.length; rocks.instanceMatrix.needsUpdate = true;
  }

  /* ---- prach a stopy ---- */
  const PN = 170, P = { i: 0, p: new Float32Array(PN * 3), v: new Float32Array(PN * 3), a: new Float32Array(PN * 2) };
  const dust = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.p, 3)); g.setAttribute('life', new THREE.BufferAttribute(P.a, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: L('#dcbd8c') }, k: { value: 600 } }, vertexShader: 'attribute vec2 life;varying float a;uniform float k;void main(){float t=life.x;a=t<=0.?0.:life.y*min(1.,(1.-t)*7.)*t;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;a*=smoothstep(1.6,5.,-q.z);gl_PointSize=t<=0.?0.:min(260.,k*(.35+1.9*(1.-t))/max(.5,-q.z));}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float o=a*smoothstep(1.,.1,r);if(o<.004)discard;gl_FragColor=vec4(c,o);\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 6; W3.add(m); return m; })();
  const TN = 420, tr = [0, 1].map(() => { const g = new THREE.BufferGeometry(), p = new Float32Array(TN * 6), ix = []; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: L('#5e4023'), transparent: true, opacity: .33, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.frustumCulled = false; m.renderOrder = 1; W3.add(m); return { p, m }; });
  let tl = null;
  function track(force) {
    const fx = Math.cos(st.yaw), fz = -Math.sin(st.yaw), rx = -fz, rz = fx; if (!force && tl && Math.hypot(st.x - tl[0], st.z - tl[1]) < .3) return; const jump = force || !tl; tl = [st.x, st.z];
    tr.forEach((t, i) => { const s = i ? 1 : -1, air = st.con[2 + i] < .02, cx = st.x - fx * 1.2 + rx * s * C.hz(), cz = st.z - fz * 1.2 + rz * s * C.hz(), hw = air ? 0 : .085; const q = [cx - rx * hw, cz - rz * hw, cx + rx * hw, cz + rz * hw], y = air ? -.3 : .022;
      if (jump) for (let k = 0; k < TN; k++) t.p.set([q[0], H(q[0], q[1]) + y, q[1], q[2], H(q[2], q[3]) + y, q[3]], k * 6); else { t.p.copyWithin(0, 6); t.p.set([q[0], H(q[0], q[1]) + y, q[1], q[2], H(q[2], q[3]) + y, q[3]], (TN - 1) * 6); } t.m.geometry.attributes.position.needsUpdate = true; });
  }
  function puff(x, y, z, vx, vz, k) { const i = P.i = (P.i + 1) % PN, r = Math.random; P.p.set([x + (r() - .5) * .3, y + .08, z + (r() - .5) * .3], i * 3); P.v.set([vx + (r() - .5) * 1.4, .5 + r() * 1.1, vz + (r() - .5) * 1.4], i * 3); P.a.set([1, k], i * 2); }

  /* ---- zlúčenie auta ---- */
  function build() {
    const B = {}, root = C.root; root.updateMatrixWorld(true); const hoodOff = !C.shown(C.part('hood')), hub = {}, HX = { FL: [1.2, -1], FR: [1.2, 1], RL: [-1.2, -1], RR: [-1.2, 1] };
    for (const k in HX) { const w = C.part('wheel' + k); hub[k] = w ? w.c : [HX[k][0], .307, HX[k][1] * .7]; }
    for (const p of C.parts()) { if (!C.shown(p)) continue; if (!hoodOff && (p.g === 'engine' || p.g === 'drive' || (p.g === 'sys' && p.id !== 'exhaust'))) continue;
      const w = p.g === 'wheels' && /(FL|FR|RL|RR)$/.exec(p.id), b = w ? w[0] : p.id === 'swheel' ? 'sw' : /^nd[FST]$/.test(p.id) ? p.id : 'body';
      for (const m of p.meshes) if (m.visible) { const k = b + m.material.uuid; (B[k] ||= { b, mat: m.material, cast: /^(paint|black|rubber|rim|orange|olive|alu|cage)$/.test(m.userData.m), l: [] }).l.push(m); } }
    bodyG = new THREE.Group(); car.add(bodyG); corners = {}; for (const k in HX) { const o = new THREE.Group(), y = new THREE.Group(), s = new THREE.Group(); o.add(y); y.add(s); o.position.set(...hub[k]); bodyG.add(o); corners[k] = { o, y, s, c: hub[k] }; }
    const pv = [.055, .735, -.38]; sw = new THREE.Group(); sw.position.set(...pv); sw.rotation.z = -.40; const swi = new THREE.Group(); sw.add(swi); bodyG.add(sw); const inv = new THREE.Matrix4().makeRotationZ(.40).multiply(new THREE.Matrix4().makeTranslation(-pv[0], -pv[1], -pv[2])); sw.in = swi;
    if (C.lit()) for (const e of C.glows()) bodyG.add(e);
    for (const [k] of NEEDLE) { const q = C.part(k), s = new THREE.Group(); s.position.set(...q.c); bodyG.add(s); nd[k] = { s, c: q.c }; }
    for (const k in B) { const { b, mat, l, cast } = B[k]; let n = 0; l.forEach(m => n += m.geometry.attributes.position.count); const P_ = new Float32Array(n * 3), N_ = new Float32Array(n * 3), Q = new Int16Array(n * 4), uv = l[0].geometry.attributes.uv && new Float32Array(n * 2); let o = 0; const M = new THREE.Matrix4(), nm = new THREE.Matrix3();
      for (const m of l) { const g = m.geometry.attributes, a = g.position.array, c = g.normal.array, N0 = g.position.count; M.copy(m.matrixWorld); if (b === 'sw') M.premultiply(inv); else if (b !== 'body') M.premultiply(new THREE.Matrix4().makeTranslation(...(corners[b] || nd[b]).c.map(q => -q))); nm.getNormalMatrix(M); const e = M.elements, f = nm.elements;
        for (let i = 0; i < N0; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], u = c[i * 3], v = c[i * 3 + 1], w = c[i * 3 + 2], t = (o + i) * 3; P_[t] = e[0] * x + e[4] * y + e[8] * z + e[12]; P_[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P_[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N_[t] = f[0] * u + f[3] * v + f[6] * w; N_[t + 1] = f[1] * u + f[4] * v + f[7] * w; N_[t + 2] = f[2] * u + f[5] * v + f[8] * w; }
        if (g.cp) Q.set(g.cp.array, o * 4); if (uv && g.uv) uv.set(g.uv.array, o * 2); o += N0; }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P_, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N_, 3)); G.setAttribute('cp', new THREE.BufferAttribute(Q, 4, true)); if (uv) G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(G, mat); m.castShadow = cast && !mat.transparent; m.receiveShadow = !mat.transparent; m.renderOrder = mat.transparent ? 2 : 0; m.frustumCulled = false; (b === 'body' ? bodyG : b === 'sw' ? swi : (corners[b] || nd[b]).s).add(m); }
  }

  /* ---- fyzika ---- */
  const G_ = 9.81, SAG = .0766; let M = 1250, K = 40000, CD = 2700, NW = 6130, dy = dyn(C.S().kit);
  /* tuhosť pružín sa prispôsobí hmotnosti, aby auto stálo v nastavenej výške */
  function setup() { dy = dyn(C.S().kit); M = dy.m; K = M * G_ / 4 / SAG; CD = 2700 * M / 1250 * (1 + +C.S().kit.susp / 500); NW = M * G_ / 2; $('dinfo').textContent = `Pneumatiky ${dy.n}, asi ${(Math.round(M / 10) * 10).toLocaleString('sk-SK')} kg`; }
  /* automatické radenie: najvyššia rýchlosť jednotlivých stupňov v m/s pri 6 000 ot./min */
  const TOP = [12.5, 21, 30, 41, 54]; let gear = 0, rpm = 900, shift = 0;
  function engine(dt) { const v = Math.abs(st.u) + (st.slip || 0) * 5, thr = D.g || 0, up = 2900 + thr * 2500, r = 6000 * v / TOP[gear]; shift = Math.max(0, shift - dt); if (!shift) { if (r > up && gear < 4 && !st.rev) { gear++; shift = .35; } else if (gear && 6000 * v / TOP[gear - 1] < up * .72) { gear--; shift = .25; } } if (st.rev) gear = 0;
    const t = clamp(Math.max(900 + (st.rev ? D.b : thr) * 1300 * (v < 3 ? 1 : 0), 6000 * v / TOP[gear]), 850, 6400); rpm = lerp(rpm, t, Math.min(1, dt * 9)); D.rpm = rpm; D.gearN = gear + 1; snd.set(rpm, shift > .1 ? .1 : st.rev ? D.b * .7 : thr, Math.abs(st.u), st.slip || 0, D.view === 1);
    if (nd.ndS) { nd.ndS.s.rotation.x = clamp(Math.abs(st.u) * 3.6 / 240, 0, 1) * 4.6; nd.ndT.s.rotation.x = clamp(rpm / 8000, 0, 1) * 4.6; } }
  const CX = [1.2, 1.2, -1.2, -1.2], CZ = [-.71, .71, -.71, .71];
  function place(x, z, yaw) { const g = C.sp().g; st = { x, z, yaw, u: 0, w: 0, r: 0, Y: 0, vy: 0, ph: 0, vph: 0, ro: 0, vro: 0, sp: 0, spin: 0, d: 0, con: [1, 1, 1, 1], off: [0, 0, 0, 0], dist: 0, air: 0 };
    const h = [0, 1, 2, 3].map(i => ghost(i)[2]); st.Y = (h[0] + h[1] + h[2] + h[3]) / 4 - g; st.ph = Math.atan((h[0] + h[1] - h[2] - h[3]) / 2 / 2.4); st.ro = -Math.atan((h[1] + h[3] - h[0] - h[2]) / 2 / 1.42); cell = ''; camP = null; P.a.fill(0); track(true); }
  function ghost(i) { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), x = st.x + CX[i] * c + CZ[i] * s, z = st.z - CX[i] * s + CZ[i] * c; return [x, z, H(x, z)]; }
  function sub(dt, gas, brk, steer) {
    const g = C.sp().g; let Fz = 0, Mp = 0, Mr = 0;
    for (let i = 0; i < 4; i++) { const h = ghost(i)[2], bot = st.Y + g + CX[i] * Math.sin(st.ph) - CZ[i] * Math.sin(st.ro), pen = h - bot, vb = st.vy + CX[i] * st.vph - CZ[i] * st.vro, dh = (h - (st['h' + i] ?? h)) / dt; st['h' + i] = h; const comp = SAG + pen; let f = 0; if (comp > 0) { f = K * comp + (comp > .19 ? (comp - .19) * 260000 : 0) - CD * (vb - clamp(dh, -6, 6)); f = Math.max(0, f); } st.con[i] = Math.min(1.6, f / (M * G_ / 4)); st.off[i] = clamp(pen, -.11, .085); Fz += f; Mp += f * CX[i]; Mr -= f * CZ[i]; }
    const load = Math.min(1.3, Fz / (M * G_)), lf = Math.min(1.4, (st.con[0] + st.con[1]) / 2), lr = Math.min(1.4, (st.con[2] + st.con[3]) / 2);
    const c = Math.cos(st.yaw), s = Math.sin(st.yaw), e = .8, gx = (H(st.x + c * e, st.z - s * e) - H(st.x - c * e, st.z + s * e)) / 2 / e, gz = (H(st.x + s * e, st.z + c * e) - H(st.x - s * e, st.z - c * e)) / 2 / e;
    const av = Math.abs(st.u), dlt = steer * .56 / (1 + (av / 13) ** 2 * .55); st.d = dlt;
    /* pozdĺžne sily: hnaná zadná náprava, brzda, odpor piesku, sklon svahu */
    let Fd = 0, rev = false; if (gas > 0) { if (st.u < -.4) Fd = 7500 * gas; else Fd = gas * Math.min(5600, 92000 / Math.max(st.u, 1)); }
    if (brk > 0) { if (st.u > .35) Fd -= NW * 2 * dy.mu * .94 * brk; else if (gas < .05) { rev = true; Fd -= st.u > -7 ? 3600 * brk : 0; } }
    const Fmr = NW * dy.mu * .88 * lr, drive = clamp(Fd, -Fmr * 2.1, Fmr * 1.45), slip = Math.abs(Fd) > Fmr * 1.05 && gas > 0 ? Math.min(1, (Math.abs(Fd) - Fmr) / 2500) : 0;
    let ax = drive * (gas > 0 ? lr : load) / M - st.u * av * .00068 * 1.1 - Math.sign(st.u) * Math.min(av * 3, .80 * dy.roll) * load - G_ * gx / Math.hypot(1, gx) * load;
    if (av < .25 && gas < .03 && brk < .03 && Math.abs(gx) < .16) ax = -st.u * 6;
    /* bočné sily */
    const uu = Math.max(av, 2.2), sg = st.u < 0 ? -1 : 1, af = Math.atan2(st.w + 1.2 * st.r, uu) - dlt * sg, ar = Math.atan2(st.w - 1.2 * st.r, uu), F = (a, m) => -m * Math.tanh(42000 * a / Math.max(m, 1)), Fyf = F(af, NW * dy.mu * .93 * lf), Fyr = F(ar, NW * dy.mu * .93 * lr * (1 - .42 * slip) * (1 - .25 * Math.min(1, brk * av / 8)));
    const kin = 1 - sm((av - 1.2) / 2.6), rk = st.u * Math.tan(dlt) / 2.4;
    const ay = (Fyf * Math.cos(dlt) + Fyr) / M - G_ * gz / Math.hypot(1, gz) * load * (av > 1 ? 1 : 0);
    st.u += (ax - Fyf * Math.sin(dlt) / M * .6 + st.w * st.r) * dt; st.w += (ay - st.u * st.r) * dt; st.r += 1.2 * (Fyf - Fyr) / 1750 * dt;
    st.r = lerp(st.r, rk, kin * Math.min(1, dt * 30)); st.w *= 1 - kin * Math.min(1, dt * 14);
    st.yaw -= st.r * dt; const c2 = Math.cos(st.yaw), s2 = Math.sin(st.yaw), dx = (st.u * c2 + st.w * s2) * dt, dz = (-st.u * s2 + st.w * c2) * dt; st.x += dx; st.z += dz; st.dist += Math.hypot(dx, dz);
    /* zvislý pohyb, klopenie, kolísanie */
    st.vy += (Fz / M - G_) * dt; st.Y += st.vy * dt; st.vph += (Mp + clamp(drive, -9000, 6000) * .42 * load) / 1900 * dt; st.vro += (Mr - (Fyf + Fyr) * dy.cg) / 620 * dt; st.vph *= 1 - .6 * dt; st.vro *= 1 - 1.2 * dt; st.ph = clamp(st.ph + st.vph * dt, -.7, .7); st.ro = clamp(st.ro + st.vro * dt, -.6, .6);
    const mh = H(st.x, st.z) - g - .13; if (st.Y < mh) { st.Y = mh; if (st.vy < 0) st.vy *= -.1; }
    st.spin += (st.u + slip * 9 * (1 - Math.min(1, av / 22))) / C.sp().dia * 2 * dt; st.roll = (st.roll || 0) + st.u / C.sp().dia * 2 * dt; st.slip = slip; st.rev = rev || st.u < -.4; st.ay = ay; st.load = load;
  }
  function hitRocks() { for (const q of list) if (q.r > .5) for (const o of [1.15, -1.15]) { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), px = st.x + c * o, pz = st.z - s * o, dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz), m = q.r * .85 + .82; if (d < m && d > .01) { const nx = dx / d, nz = dz / d; st.x += nx * (m - d); st.z += nz * (m - d); let vx = st.u * c + st.w * s, vz = -st.u * s + st.w * c; const vn = vx * nx + vz * nz; if (vn < 0) { vx -= 1.25 * vn * nx; vz -= 1.25 * vn * nz; st.u = vx * c - vz * s; st.w = vx * s + vz * c; st.r += (o > 0 ? 1 : -1) * (nx * s + nz * c) * -vn * .15; st.vy += Math.min(1.2, -vn * .08); } } } }

  /* ---- krok ---- */
  let camP = null, camY = 0, look = 0, fps = 60, pr = 1, slow = 0;
  function sizes() { ren.setPixelRatio(pr); ren.setSize(stage.clientWidth, stage.clientHeight, false); dust.material.uniforms.k.value = stage.clientHeight * pr * .9; }
  D.step = dt => {
    const tg = Math.max(inp.gas, inp.kg), tb = Math.max(inp.brk, inp.kb); D.g = lerp(D.g || 0, tg, Math.min(1, dt * 9)); D.b = lerp(D.b || 0, tb, Math.min(1, dt * 12));
    if (inp.kl || inp.kr) wheelTo(clamp(D.sa + (inp.kr - inp.kl) * dt * 330, -150, 150)); else if (!D.grab) wheelTo(D.sa * Math.max(0, 1 - dt * (5 + Math.min(6, Math.abs(st.u) * .4))));
    { const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n && dt > 0; i++) sub(dt / n, D.g < .02 ? 0 : D.g, D.b < .02 ? 0 : D.b, D.sa / 150); } hitRocks(); placeRocks(st.x, st.z);
    car.position.set(st.x, st.Y, st.z); car.rotation.set(st.ro, st.yaw, st.ph);
    ['FL', 'FR', 'RL', 'RR'].forEach((k, i) => { const q = corners[k]; q.o.position.y = q.c[1] + st.off[i]; q.y.rotation.y = i < 2 ? -st.d : 0; q.s.rotation.z = -(i < 2 ? st.roll : st.spin); }); sw.in.rotation.x = D.sa / 150 * 7.2;
    gu.cl.value.set(st.x, st.z, Math.cos(st.yaw), Math.sin(st.yaw)); engine(dt); ground.position.set(st.x, 0, st.z); sky.position.set(st.x, st.Y, st.z); track();
    /* prach */
    const c = Math.cos(st.yaw), s = Math.sin(st.yaw), pw = Math.min(1, Math.abs(st.u) / 16) * .55 + (st.slip || 0) * .6 + Math.min(.6, Math.abs(st.w) * .12); D.e = (D.e || 0) + dt * Math.min(1.1, pw) * 75; while (D.e > 1) { D.e--; const i = Math.random() < .5 ? 2 : 3; if (st.con[i] > .05) { const q = ghost(i); puff(q[0] - c * .3, q[2], q[1] + s * .3, (st.u * c + st.w * s) * .22 - c * (st.slip || 0) * 3, (-st.u * s + st.w * c) * .22 + s * (st.slip || 0) * 3, Math.min(.42, .13 + pw * .3)); } }
    for (let i = 0; i < PN; i++) if (P.a[i * 2] > 0) { P.a[i * 2] -= dt * .62; for (let k = 0; k < 3; k++) { P.p[i * 3 + k] += P.v[i * 3 + k] * dt; P.v[i * 3 + k] *= 1 - dt * (k === 1 ? .9 : 1.3); } } dust.geometry.attributes.position.needsUpdate = dust.geometry.attributes.life.needsUpdate = true;
    /* kamera */
    if (!D.drag) look *= Math.max(0, 1 - dt * 2.2); const asp = cam.aspect;
    if (D.view === 1) { car.updateMatrixWorld(); const e = new THREE.Vector3(-.42, 1.035, -.37).applyMatrix4(car.matrixWorld), a = -.055, y = look; const t = new THREE.Vector3(-.42 + Math.cos(y), 1.035 + a, -.37 - Math.sin(y)).applyMatrix4(car.matrixWorld); cam.position.copy(e); cam.up.set(0, 1, 0).applyQuaternion(car.quaternion).lerp(new THREE.Vector3(0, 1, 0), .4).normalize(); cam.lookAt(t); cam.fov = asp < 1 ? 80 : 62; }
    else { const vd = Math.abs(st.u) > 3 ? Math.atan2(st.w, st.u) * .45 : 0, ty = st.yaw - (st.u > 0 ? vd : 0); let df = Math.atan2(Math.sin(ty - camY), Math.cos(ty - camY)); if (!camP) { camY = ty; df = 0; camP = new THREE.Vector3(0, H(st.x, st.z) - C.sp().g, 0); } camY += df * Math.min(1, dt * 3.4); const y = camY + look, R = (asp < 1 ? 7.6 : 6.3) + Math.min(1.8, Math.abs(st.u) * .05); camP.y = lerp(camP.y, st.Y, Math.min(1, dt * 7)); const x = st.x - Math.cos(y) * R, z = st.z + Math.sin(y) * R; cam.up.set(0, 1, 0); cam.position.set(x, Math.max(camP.y + 2.35, H(x, z) + .7), z); cam.lookAt(st.x + Math.cos(y) * 1.6, camP.y + (asp < 1 ? .55 : .75), st.z - Math.sin(y) * 1.6); cam.fov = (asp < 1 ? 56 : 44) + Math.min(12, Math.abs(st.u) * .36); }
    /* na výšku sa obraz z kabíny posunie nahor, aby prístroje neležali pod pedálmi */
    { const w = stage.clientWidth, h = stage.clientHeight; if (D.view) cam.setViewOffset(w, h, 0, h * (asp < 1 ? .17 : .06), w, h); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); }
    cam.near = D.view ? .06 : .6; cam.updateProjectionMatrix();
    /* tieň sa hýbe s autom */
    sun.position.set(st.x + 3.4, st.Y + 7, st.z + 4.4); sun.target.position.set(st.x, st.Y + .4, st.z); sun.target.updateMatrixWorld(); ren.shadowMap.needsUpdate = true;
    if (sun.shadow.map) { gu.sm.value = sun.shadow.map.texture; gu.sx.value = sun.shadow.matrix; /* odkaz, nie kópia: matica a mapa tieňa sú vždy z toho istého snímku */ gu.son.value = 1; gu.ts.value = 1 / sun.shadow.mapSize.x; }
    UN.uDust.value = Math.min(1, (C.S().dust || 0) + Math.min(.3, st.dist / 6000));
    const kmh = Math.round(Math.abs(st.u) * 3.6); if (kmh !== D.k) { D.k = kmh; $('kmh').textContent = kmh; } const gr = st.rev ? 'Spiatočka' : Math.abs(st.u) < .4 ? 'km/h' : `km/h, ${gear + 1}. stupeň`; if (gr !== D.gr) { D.gr = gr; $('gear').textContent = gr; }
    /* keď telefón nestíha, zníži sa rozlíšenie */
    if (dt > 0 && dt < .05) fps = lerp(fps, 1 / dt, .03); else if (dt >= .05) fps = lerp(fps, 18, .03); slow = fps < 33 ? slow + dt : 0; if (slow > 1.5 && pr > .8) { pr = Math.max(.8, pr * .8); sizes(); slow = 0; fps = 45; }
  };

  /* ---- ovládanie ---- */
  D.sa = 0; const wh = $('dwheel'); function wheelTo(a) { D.sa = Math.abs(a) < .05 ? 0 : a; wh.style.transform = `rotate(${D.sa.toFixed(1)}deg)`; wh.setAttribute('aria-valuenow', Math.round(D.sa / 1.5)); }
  { let id = null, la = 0; const ang = e => { const r = wh.parentNode.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < 14 ? null : Math.atan2(y, x) * 180 / PI; };
    const z = wh.parentNode; z.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; z.setPointerCapture(id); la = ang(e); D.grab = true; e.preventDefault(); });
    z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e); if (a === null) return; if (la !== null) { let d = a - la; d = ((d + 540) % 360) - 180; wheelTo(clamp(D.sa + d, -150, 150)); } la = a; });
    const up = e => { if (e.pointerId === id) { id = null; D.grab = false; } }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); D.rel = () => { id = null; D.grab = false; }; }
  for (const [i, k] of [['dgas', 'gas'], ['dbrk', 'brk']]) { const b = $(i), s = v => { inp[k] = v; b.classList.toggle('on', !!v); }; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); s(1); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => s(0)); }
  const KEY = { ArrowUp: 'kg', w: 'kg', ArrowDown: 'kb', s: 'kb', ' ': 'kb', ArrowLeft: 'kl', a: 'kl', ArrowRight: 'kr', d: 'kr' }, key = (e, v) => { if (!D.on) return; const k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { inp[k] = v; e.preventDefault(); } else if (v && e.key === 'Escape') D.stop(); };
  addEventListener('keydown', e => key(e, 1)); addEventListener('keyup', e => key(e, 0));
  const rel = () => { for (const k in inp) inp[k] = 0; ['dgas', 'dbrk'].forEach(i => $(i).classList.remove('on')); D.rel(); }; addEventListener('blur', rel); document.addEventListener('visibilitychange', rel);
  { let id = null, x0 = 0; const c = ren.domElement; c.addEventListener('pointerdown', e => { if (D.on && id === null) { id = e.pointerId; x0 = e.clientX; D.drag = true; } }); c.addEventListener('pointermove', e => { if (D.on && e.pointerId === id) { look = clamp(look - (e.clientX - x0) * .007, -PI, PI); x0 = e.clientX; } }); const u = e => { if (e.pointerId === id) { id = null; D.drag = false; } }; c.addEventListener('pointerup', u); c.addEventListener('pointercancel', u); }
  $('drive').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('drive').addEventListener('contextmenu', e => e.preventDefault());
  const tap = (i, f) => $(i).addEventListener('pointerup', f); tap('dexit', () => D.stop()); tap('dcam', () => { D.view ^= 1; document.body.classList.toggle('cabin', !!D.view); look = 0; camP = null; $('dcam').textContent = D.view ? 'Zvonka' : 'Z kabíny'; }); tap('dres', () => { rel(); wheelTo(0); place(0, 0, .5); });
  const sb = () => { $('dsnd').textContent = snd.on ? 'Stíšiť' : 'So zvukom'; $('dsnd').setAttribute('aria-pressed', snd.on); }; sb(); tap('dsnd', () => { snd.toggle(); sb(); });
  document.addEventListener('visibilitychange', () => { if (!D.on) return; if (document.hidden) snd.stop(); else { snd.wake(); snd.start(); } });
  for (const i of ['dexit', 'dcam', 'dres', 'dsnd']) $(i).addEventListener('click', e => e.detail === 0 && $(i).dispatchEvent(new Event('pointerup')));

  D.start = () => {
    if (D.on) return; keep = { near: cam.near, far: cam.far, fov: cam.fov, p: cam.position.clone(), up: cam.up.clone(), pr: ren.getPixelRatio(), env: scene.environment }; build(); setup(); snd.wake(); snd.start(); gear = 0; rpm = 900; D.on = true; document.body.classList.toggle('cabin', !!D.view); rel(); wheelTo(0); D.g = D.b = 0; look = 0; slow = 0; fps = 60; D.k = null; D.gr = null;
    C.root.visible = false; C.hide(true); W3.visible = true; C.parts().forEach(p => p.meshes.forEach(m => { if (/^h?glass$/.test(m.userData.m)) m.material.side = 0; })); scene.environment = ENV.sand; sun.intensity = 2.1; cam.near = .06; cam.far = 700; const c = sun.shadow.camera; c.left = c.bottom = -3.3; c.right = c.top = 3.3; c.far = 18; c.updateProjectionMatrix();
    document.body.classList.add('driving'); pr = Math.min(devicePixelRatio, innerWidth < 860 ? 1.6 : 2); place(0, 0, .5); placeRocks(0, 0); requestAnimationFrame(sizes);
  };
  D.stop = () => {
    if (!D.on) return; D.on = false; snd.stop(); if (cam.view) cam.clearViewOffset(); document.body.classList.remove('cabin'); rel(); bodyG.traverse(m => m.geometry && m.geometry.dispose()); car.clear(); W3.visible = false; C.root.visible = true; C.hide(false); C.parts().forEach(p => p.meshes.forEach(m => { if (/^h?glass$/.test(m.userData.m)) { m.material.side = 2; m.material.needsUpdate = true; } })); Object.assign(cam, { near: keep.near, far: keep.far, fov: keep.fov }); cam.up.copy(keep.up); cam.position.copy(keep.p); cam.updateProjectionMatrix(); sun.position.set(3.4, 7, 4.4); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); ren.setPixelRatio(keep.pr); document.body.classList.remove('driving'); C.back();
  };
  Object.defineProperty(D, 'st', { get: () => st }); D.inp = inp; D.sizes = sizes; D.wheelTo = wheelTo; return D;
}
