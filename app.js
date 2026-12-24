{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = (v, d = 0) => (Math.abs(v) < 1e-9 ? 0 : v).toLocaleString('sk-SK', { maximumFractionDigits: d });
const say = t => { const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => m.classList.remove('on'), 2600); };
const stage = $('stage'), PAINTS = [['Červená', '#b3161b'], ['Žltá', '#e8b50e'], ['Oranžová', '#d9560f'], ['Zelená', '#2f6b3a'], ['Modrá', '#1d4e89'], ['Hnedá', '#5a3a26'], ['Strieborná', '#a9adb0'], ['Biela', '#ecebe5'], ['Piesková', '#cbb285'], ['Čierna', '#17181a']];
/* farba, kovovosť, drsnosť */
const MATS = { paint: ['#b3161b', .15, .28], black: ['#1b1c1e', .1, .55], rubber: ['#161616', 0, .9], glass: ['#6d8a8c', 0, .04], chrome: ['#d8dadc', 1, .15], alu: ['#b4b8bb', .75, .42], steel: ['#83888d', .8, .4], iron: ['#5b5f64', .55, .6], under: ['#26282b', .1, .8], rust: ['#8a5f45', .5, .65], gold: ['#c39a4a', .8, .35], red: ['#c4161c', .1, .3], amber: ['#ee8a14', .1, .3], lens: ['#e9eff2', .2, .15], white: ['#eeeeea', 0, .5], cream: ['#d9d3c4', 0, .7], fabric: ['#2f3033', 0, .95], vinyl: ['#2b2320', .05, .6], carpet: ['#3a2d26', 0, 1], dial: ['#0c0d0e', .2, .25], rim: ['#c3c6c9', .8, .3], spring: ['#d8a520', .3, .4] };
Object.assign(MATS, { lampr: ['#e6eaec', 1, .16], lampg: ['#eaf0f2', 0, .06], lampy: ['#f0a21c', 0, .08], hglass: ['#2b3937', 0, .03], dred: ['#7d0b10', .1, .28], pan: ['#55564f', .25, .72], exh: ['#6b6157', .6, .55], seam: ['#0b0b0c', 0, .9], bodyin: ['#b3161b', 0, .5], tan: ['#b98f58', 0, .62], brown: ['#46291f', 0, .58], brownd: ['#3a211a', 0, .55], grey: ['#55585b', .2, .5], lead: ['#6f7276', 0, .5], tankw: ['#d9c582', 0, .45], fluid: ['#5fa8cf', 0, .2], ttxt: ['#ffffff', 0, .9], orange: ['#e0641c', 0, .5], olive: ['#5d6340', .1, .6], wood: ['#a9763f', 0, .7], cage: ['#d9d9d4', .2, .4], s1: ['#7a1f14', 0, .5], s2: ['#d2491b', 0, .5], s3: ['#f0a11e', 0, .5], num: ['#ffffff', 0, .45], beamw: ['#f4f6f8', .1, .12], beamy: ['#f2a51f', .1, .15], beamb: ['#5fb0e8', 0, .3] });
const kitOf = k => { const [, paint, kit, track] = KITS[k]; return { paint, kit: JSON.parse(JSON.stringify(kit)), par: { ride: -kit.susp / 1000, track, flare: 0, rim: 1 } }; };
const DUST = { dakar: .55, stock: 0 };
const DEF = () => ({ ...kitOf('dakar'), dust: DUST.dakar, ed: {}, add: [] });
const V = { mode: 'solid', ex: 0, exg: 'all', open: {}, hidG: {}, xG: { body: 1, glass: 1, trim: 1, inter: 1, chassis: 1, rally: 1 }, lit: false, env: 'sand', solo: true, xs: .45, cut: '', cutv: 0, flip: 1, run: false, dims: false, inside: false, sel: null, giz: 'translate', theta: 0 };
let S = DEF(), hist = [], fut = [], parts = [], byId = {}, base = [];
try { const s = JSON.parse(localStorage.getItem('p924')); if (s && s.par && s.ed) S = s.kit ? Object.assign(DEF(), s) : { ...DEF(), ed: s.ed, add: s.add || [] }; } catch (e) {}
const save = () => { try { localStorage.setItem('p924', JSON.stringify(S)); } catch (e) {} };

function start() {
const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
ren.setPixelRatio(Math.min(devicePixelRatio, 2)); stage.prepend(ren.domElement); ren.domElement.tabIndex = 0; ren.domElement.setAttribute('aria-label', '3D model auta');
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
const UN = { uG: { value: 0 }, uDust: { value: 0 }, uLit: { value: 0 } };
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .03, 120);
const ENV = {};
/* štúdiové prostredie pre odlesky */
{ const e = new THREE.Scene(), L = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.34, .34, .35), side: 1 })));
  const f = new THREE.Mesh(new THREE.CircleGeometry(20, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.16, .155, .15) })); f.position.y = -3; e.add(f);
  L('#fff', 5, 12, 4, [0, 9, 0]); L('#fff', 2.6, 14, 2.2, [0, 4, 10]); L('#fff', 2.2, 14, 2.2, [0, 4, -10]); L('#fff', 2.4, 4, 5, [12, 3, 3]); L('#fff', 1.6, 4, 5, [-12, 4, -3]);
  const g = new THREE.PMREMGenerator(ren); ENV.studio = g.fromScene(e, .025).texture;
  /* púštne svetlo pre odlesky: obloha, horizont, piesok a slnko */
  const d = new THREE.Scene(), sp = new THREE.SphereGeometry(20, 32, 24), q = sp.attributes.position, c = [], A = h => new THREE.Color(h).convertSRGBToLinear(), up = A('#4f8ac0').multiplyScalar(.80), hz = A('#f3e2c2').multiplyScalar(1.25), sa = A('#a87843').multiplyScalar(.62); for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 20, k = y > 0 ? hz.clone().lerp(up, Math.min(1, Math.pow(y, .7) * 1.55)) : hz.clone().multiplyScalar(.55).lerp(sa, Math.min(1, -y * 7)); c.push(k.r, k.g, k.b); }
  sp.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); d.add(new THREE.Mesh(sp, new THREE.MeshBasicMaterial({ vertexColors: true, side: 1 }))); const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 27, 21), side: 2 })); m.position.set(7, 14, 9); m.lookAt(0, 0, 0); d.add(m);
  ENV.sand = g.fromScene(d, .01).texture; scene.environment = ENV.studio; }
const sun = new THREE.DirectionalLight('#fff4e2', 1.7); sun.position.set(3.4, 7, 4.4); scene.add(sun); scene.add(sun.target); /* svetlo odrazené od piesku, aby podvozok nebol čierny */ scene.add(new THREE.HemisphereLight('#000000', '#ffdcae', .55)); sun.castShadow = true; { const c = sun.shadow, m = innerWidth < 860 ? 1536 : 2048; c.mapSize.set(m, m); c.bias = -.0006; c.normalBias = .012; c.radius = 3; }
const shFit = () => { const k = 3.0 + 1.9 * V.ex, c = sun.shadow.camera; c.left = c.bottom = -k; c.right = c.top = k; c.near = .5; c.far = 18; c.updateProjectionMatrix(); ren.shadowMap.needsUpdate = true; };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .36 })); floor.receiveShadow = true; scene.add(floor);
const root = new THREE.Group(); scene.add(root);
/* mäkký tieň */
const sh = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(30, 32, 196, 64, 22); x.fill(); x.fill(); const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false })); m.position.y = -.004; scene.add(m); return m; })();

/* púšť: rovina pod autom, duny ďalej, farba sa stráca v opare */
const desert = new THREE.Group(); scene.add(desert); {
  const C = h => new THREE.Color(h).convertSRGBToLinear(), g = new THREE.PlaneGeometry(150, 150, 170, 170).rotateX(-Math.PI / 2), q = g.attributes.position, c = [], sa = C('#c8a06a'), sd = C('#a97a47'), hz = C('#ecd9b8');
  const H = (x, z) => { const d = Math.hypot(x, z), k = sm((d - 17) / 24); return k * (2.1 * Math.abs(Math.sin(x * .11 + Math.sin(z * .07) * 1.6)) + 1.5 * Math.sin(z * .13 + x * .05) + .8) + .018 * Math.sin(x * 3.1 + z * 1.3 + Math.sin(z * .9)) * sm((d - 2.6) / 3) - .004; };
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = H(x, z), s = clamp(.5 + (H(x + .6, z + .5) - y) * .9, 0, 1), d = Math.hypot(x, z); q.setY(i, y); const k = sa.clone().lerp(sd, s).lerp(hz, sm((d - 16) / 52)); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); { const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.onBeforeCompile = sh => { sh.uniforms.uLit = UN.uLit; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 wP;uniform float uLit;float r2(vec2 q){return fract(sin(dot(mod(q,289.),vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=wP.xz;float d=distance(wP,cameraPosition),px=length(fwidth(p)),f1=1.-smoothstep(.02,.09,px),f2=1.-smoothstep(.003,.016,px);float ph=p.x*15.+p.y*5.5+2.4*sin(p.y*.9+sin(p.x*.6))+2.2*n2(p*1.4);float w=.35+.65*n2(p*.45+7.);float rp=cos(ph)*.55+cos(ph*2.+.6)*.18;
diffuseColor.rgb*=1.+rp*.17*w*f1+(n2(p*.7)-.5)*.10+(n2(p*5.)-.5)*.06*f1+(n2(p*150.)-.5)*.16*f2+(n2(p*420.)-.5)*.12*(1.-smoothstep(.0008,.005,px));float pb=step(.968,r2(floor(p*26.)))*f1;vec2 q=fract(p*26.)-.5;diffuseColor.rgb*=1.-.28*pb*smoothstep(.30,.12,length(q));if(uLit>0.&&p.x>1.6){float a=p.x-1.9,w=.34+.17*a;float L=exp(-pow((p.y-.56)/w,2.))+exp(-pow((p.y+.56)/w,2.));diffuseColor.rgb*=1.+uLit*L*.60*smoothstep(.2,1.8,a)*exp(-a*.10)*vec3(1.05,.95,.70);}}`); }; desert.add(new THREE.Mesh(g, m)); }
  const S_ = new THREE.SphereGeometry(74, 32, 24), v = S_.attributes.position, e = [], up_ = C('#7fa9c4'); for (let i = 0; i < v.count; i++) { const k = hz.clone().lerp(up_, sm(v.getY(i) / 74 * 1.5)); e.push(k.r, k.g, k.b); } S_.setAttribute('color', new THREE.Float32BufferAttribute(e, 3));
  desert.add(new THREE.Mesh(S_, new THREE.MeshBasicMaterial({ vertexColors: true, side: 1, toneMapped: false, depthWrite: false })));
}
const groundY = () => { desert.position.y = SP.g; sh.position.y = SP.g + .004; floor.position.y = SP.g + .006; UN.uG.value = SP.g; dimUI(); };
const orb = new THREE.OrbitControls(cam, ren.domElement); orb.enableDamping = true; orb.dampingFactor = .12;
const tc = new THREE.TransformControls(cam, ren.domElement); tc.setSize(.85); scene.add(tc);
const dim = new THREE.Group(); dim.visible = false; scene.add(dim);
let dirty = true; const inval = () => dirty = true; orb.addEventListener('change', inval); tc.addEventListener('change', inval);

/* materiály */
/* spoločné uniformy sú definované vyššie */
/* zatienenie okolia: auto sa prevedie do mriežky 4 cm a pre každú bunku sa zmeria, koľko oblohy vidí. Podbehy, motor a interiér tak stmavnú prirodzene */
const AOD = { o: [-2.4, -.16, -1.02], n: [120, 45, 51], h: .04 }; Object.assign(UN, { uAO: { value: null }, uAOk: { value: 0 } });
function bakeAO() {
  if (!ren.capabilities.isWebGL2 || !THREE.Data3DTexture) return; const [X, Y, Z] = AOD.n, [ox, oy, oz] = AOD.o, h = AOD.h, occ = new Uint8Array(X * Y * Z);
  const put = (x, y, z) => { const i = (x - ox) / h | 0, j = (y - oy) / h | 0, k = (z - oz) / h | 0; if (i >= 0 && j >= 0 && k >= 0 && i < X && j < Y && k < Z) occ[i + X * (j + Y * k)] = 1; };
  for (const p of base) { if (p.g === 'glass' || /^(hood|hatch|lamp|rwiper|sF|sD|sR|num|numH|cage)/.test(p.id)) continue; const [cx, cy, cz] = p.c; for (const q of p.geo) { if (/^h?glass$|ttxt/.test(q.m)) continue; const a = q.geo.attributes.position.array; for (let t = 0; t < a.length; t += 9) { const x0 = a[t], y0 = a[t + 1], z0 = a[t + 2], ux = a[t + 3] - x0, uy = a[t + 4] - y0, uz = a[t + 5] - z0, vx = a[t + 6] - x0, vy = a[t + 7] - y0, vz = a[t + 8] - z0, m = Math.max(Math.abs(ux) + Math.abs(uy) + Math.abs(uz), Math.abs(vx) + Math.abs(vy) + Math.abs(vz)), n = Math.min(60, Math.ceil(m / .035)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) put(cx + x0 + (ux * i + vx * j) / n, cy + y0 + (uy * i + vy * j) / n, cz + z0 + (uz * i + vz * j) / n); } } }
  const dir = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) { const l = Math.abs(a) + Math.abs(b) + Math.abs(c); if (l === 1 || l === 3) dir.push([a, b, c, Math.round(13 / Math.sqrt(l)), b < 0 ? .55 : b > 0 ? 1.25 : 1]); }
  const W = dir.reduce((q, d) => q + d[4], 0), out = new Float32Array(occ.length).fill(1); const gy = Math.max(0, (SP.g - oy) / h | 0);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { let v = 0; for (const [a, b, c, n, w] of dir) { let x = i, y = j, z = k, r = 1; for (let s = 1; s <= n; s++) { x += a; y += b; z += c; if (x < 0 || y < gy || z < 0 || x >= X || y >= Y || z >= Z) break; if (occ[x + X * (y + Y * z)]) { r = s / n * .55; break; } } v += r * w; } out[i + X * (j + Y * k)] = v / W; }
  const T8 = new Uint8Array(occ.length), at = (i, j, k) => out[clamp(i, 0, X - 1) + X * (clamp(j, 0, Y - 1) + Y * clamp(k, 0, Z - 1))]; for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) T8[i + X * (j + Y * k)] = 255 * (at(i, j, k) * 2 + at(i - 1, j, k) + at(i + 1, j, k) + at(i, j - 1, k) + at(i, j + 1, k) + at(i, j, k - 1) + at(i, j, k + 1)) / 8;
  UN.uAO.value?.dispose(); const t = new THREE.Data3DTexture(T8, X, Y, Z); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; UN.uAO.value = t; aoK(); inval();
}
const aoK = () => { UN.uAOk.value = UN.uAO.value && V.mode === 'solid' ? Math.max(0, 1 - V.ex * 3) : 0; };
const AO_GL = () => ren.capabilities.isWebGL2 && !!THREE.Data3DTexture;
/* povrchy: jemný reliéf (koža, textil, guma, odliatok) a prach, ktorý sa drží dole a na vodorovných plochách */
const GRAIN = { tan: [420, 0.16], brown: [520, 0.16], brownd: [520, 0.16], vinyl: [420, 0.16], fabric: [900, 0.77], carpet: [700, 1.68], rubber: [260, 0.16], black: [650, 0.112], alu: [380, 0.09], iron: [240, 0.256], rust: [160, 0.32], under: [220, 0.288], pan: [260, 0.22], exh: [180, 0.22], grey: [420, 0.06], bodyin: [300, 0.03], steel: [500, 0.038], cream: [600, 0.16], wood: [120, 0.192], olive: [300, 0.08] };
/* opotrebenie: [stmavnutie, kolísanie lesku] */
const WEAR = { tan: ['.13', '.14'], brown: ['.12', '.12'], brownd: ['.12', '.12'], vinyl: ['.2', '.4'], carpet: ['.34', '.1'], fabric: ['.25', '.1'], black: ['.18', '.30'], alu: ['.24', '.32'], iron: ['.30', '.25'], exh: ['.45', '.3'], rust: ['.35', '.2'], pan: ['.28', '.2'], under: ['.2', '.2'], bodyin: ['.12', '.2'], steel: ['.18', '.25'], rubber: ['.16', '.12'] };
const CLEAN = /^(glass|lens|beam|lamp|dial|white|seam|fluid|tankw|cream|tan|brown|carpet|fabric|cage|grey|lead)/;
function surface(r, m) {
  if (/^h?glass$/.test(m)) { r.envMapIntensity = 1.25; r.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', `#include <output_fragment>
{vec3 sp=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*(gl_FrontFacing?1.6:.35);sp*=min(1.,.42/max(.001,max(sp.r,max(sp.g,sp.b))));float k=clamp(max(sp.r,max(sp.g,sp.b)),0.,1.),a=diffuseColor.a+k*(1.-diffuseColor.a);gl_FragColor=vec4((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*diffuseColor.a/a+sp/a*mix(1.,a,.5),a);}`); }; r.customProgramCacheKey = () => 'glass'; return; }
  const g = GRAIN[m], dirt = !CLEAN.test(m), lens = /^(red|dred|amber|lens|lampg|lampy)$/.test(m), ao = AO_GL() && !/^(lamp|beam)/.test(m);
  r.onBeforeCompile = sh => { Object.assign(sh.uniforms, UN);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cp;varying vec3 vCP;varying vec3 vWN;varying vec3 vON;').replace('#include <project_vertex>', '#include <project_vertex>\nvCP=cp.xyz*3.;vON=objectNormal;vWN=mat3(modelMatrix)*objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCP;varying vec3 vWN;varying vec3 vON;uniform float uG,uDust;${ao ? `uniform highp sampler3D uAO;uniform float uAOk;float aoAt(vec3 p){return texture(uAO,(p-vec3(${AOD.o}))/vec3(${AOD.n.map(q => (q * AOD.h).toFixed(3))})).r;}` : ''}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gDust=0.,gWear=0.;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (WEAR[m] ? `{float w=n3(vCP*7.)*.55+n3(vCP*24.)*.3+n3(vCP*71.)*.15;diffuseColor.rgb*=1.-${WEAR[m][0]}*(1.-smoothstep(.25,.75,w));gWear=(w-.5)*${WEAR[m][1]};}` : '') + (lens ? '{float q=vCP.z*1050.+vCP.x*700.;float k=1.-smoothstep(.5,2.,fwidth(q));diffuseColor.rgb*=1.-.20*k*(.5+.5*sin(q));}' : '') + (dirt ? 'if(uDust>0.){float n=n3(vCP*6.)*.6+n3(vCP*19.)*.4;float low=1.-smoothstep(.02,.62,vCP.y-uG+(n-.5)*.55);float up=smoothstep(.35,1.,normalize(vWN).y);gDust=clamp(uDust*(low*1.15+up*(.18+.35*n)+.10*n),0.,.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.31,.165)*(.85+.3*n),gDust);}' : ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor+gWear,.05,1.),.95,gDust);metalnessFactor*=1.-gDust;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-min(1.,gDust*1.6);\n#endif')
      .replace('#include <aomap_fragment>', ao ? `if(uAOk>0.){vec3 on=normalize(vON)*sign(dot(vNormal,vViewPosition)+1e-5);float o=.6*aoAt(vCP+on*.055)+.4*aoAt(vCP+on*.12);o=mix(1.,mix(.30,1.,smoothstep(.08,.54,o)),uAOk);reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=mix(o,1.,.15);
#ifdef USE_CLEARCOAT
clearcoatSpecular*=mix(o,1.,.5);
#endif
reflectedLight.directDiffuse*=mix(o,1.,.65);reflectedLight.directSpecular*=mix(o,1.,.4);}` : '')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (g ? `{vec3 q=vCP*${g[0].toFixed(1)};float w=max(length(dFdx(q)),length(dFdy(q)));float k=1.-smoothstep(.35,1.1,w);if(k>0.){float h=n3(q)*${(g[1] / g[0]).toFixed(6)}*k;vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-gr);}}` : '')); };
  r.customProgramCacheKey = () => 's' + (WEAR[m] || '') + (g ? g.join() : '') + dirt + lens;
}
const cache = new Map(), col = h => new THREE.Color(h).convertSRGBToLinear();
function ghost(hex, k) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, clipping: true, uniforms: { c: { value: new THREE.Color(hex) }, k: { value: k } },
    vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 n,v;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 c;uniform float k;varying vec3 n,v;void main(){\n#include <clipping_planes_fragment>\nfloat f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,(.05+.75*pow(f,2.6))*k);}' });
}
let tT = {};
function tyreTex() { const t = TYRES[S.kit.tyre].n; if (tT.t === t) return tT.x; const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.translate(512, 512); x.fillStyle = S.kit.tyre === 'std' ? '#4a4a4a' : '#8d8d89'; x.textAlign = 'center'; x.textBaseline = 'middle'; const R = 512 * .785, W = (s, a, z) => { x.font = `700 ${z}px Arial,sans-serif`; let w = [...s].map(q => x.measureText(q).width * 1.12), b = a - w.reduce((p, q) => p + q, 0) / R / 2; [...s].forEach((q, i) => { b += w[i] / R / 2; x.save(); x.rotate(b); x.translate(0, -R); x.fillText(q, 0, 0); x.restore(); b += w[i] / R / 2; }); };
  W(t, 0, 46); W(t, Math.PI, 46); W('RADIAL TUBELESS', Math.PI / 2, 26); W(S.kit.tyre === 'std' ? 'M+S' : 'ALL TERRAIN', -Math.PI / 2, 30); const T_ = new THREE.CanvasTexture(c); T_.encoding = THREE.sRGBEncoding; T_.anisotropy = 4; tT = { t, x: T_ }; return T_; }
let nT = {};
function numTex() { const t = S.kit.num; if (nT.t === t) return nT.x; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 256, 256); x.lineWidth = 9; x.strokeStyle = '#141414'; x.beginPath(); x.arc(128, 128, 117, 0, 7); x.stroke(); x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${[0, 170, 142, 104][t.length] || 100}px Arial,sans-serif`; x.fillText(t, 128, 138); const T_ = new THREE.CanvasTexture(c); T_.encoding = THREE.sRGBEncoding; T_.anisotropy = 4; nT = { t, x: T_ }; return T_; }
function mat(m, o) {
  const key = m + JSON.stringify(o) + (m === 'num' ? S.kit.num : m === 'ttxt' ? S.kit.tyre : '') + (/^(beam|lamp)/.test(m) && V.lit); let r = cache.get(key); if (r) return r;
  if (cache.size > 400) { cache.forEach(x => x.dispose()); cache.clear(); }
  if (o.ghost) r = ghost(o.sel ? '#4da0ff' : o.ghost, o.sel ? 1.5 : o.k);
  else if (o.wire) r = new THREE.MeshBasicMaterial({ color: col(o.sel ? '#2f7dff' : o.c), wireframe: true, transparent: true, opacity: o.sel ? .8 : .22, depthWrite: false });
  else { const d = MATS[m] || MATS.alu, g = /^h?glass$/.test(m) && o.op === undefined; r = new THREE.MeshPhysicalMaterial({ color: col(o.c || d[0]), metalness: o.tint ? .25 : d[1], roughness: o.tint ? .5 : d[2], side: 2, envMapIntensity: .9 });
    if (m === 'num') { r.color.set('#fff'); r.map = numTex(); }
    if (/^beam/.test(m) && (V.lit || m === 'beamb')) { r.emissive = col(d[0]); r.emissiveIntensity = m === 'beamb' ? .5 : 2.2; }
    if (/^lamp/.test(m)) { r.envMapIntensity = m === 'lampr' ? 1.3 : 1.7; if (V.lit) { r.emissive = col(m === 'lampy' ? '#ffb02e' : '#ffe9c4'); r.emissiveIntensity = m === 'lampr' ? .50 : .62; } }
    if (m === 'paint') { r.envMapIntensity = .85; r.clearcoat = 1; r.clearcoatRoughness = .045; r.metalness = .30; r.roughness = .42; }
    if (m === 'bodyin' && !o.c?.x) { r.color.multiplyScalar(.72); r.envMapIntensity = .5; }
    surface(r, m); if (m === 'ttxt') { r.map = tyreTex(); r.transparent = true; r.depthWrite = false; r.color.set('#fff'); }
    const op = o.op ?? (g ? (m === 'hglass' ? .50 : .30) : m === 'fluid' ? .75 : m === 'lampg' ? (V.lit ? .42 : .20) : m === 'lampy' ? (V.lit ? .85 : .66) : 1); if (op < 1) { r.transparent = true; r.opacity = op; r.depthWrite = false; }
    if (o.sel) { r.emissive = col('#1c6dff'); r.emissiveIntensity = .55; } }
  cache.set(key, r); return r;
}
const GC = Object.fromEntries(GROUPS.map(g => [g[0], g[2]])); GC.user = '#e58ad0';
const GN = [...GROUPS, ['user', 'Vlastné diely', GC.user]];

/* uzol dielu: rozklad > pánt > úprava > animácia > sieť */
function mount(p) {
  const rig = new THREE.Group(), hp = new THREE.Group(), hb = new THREE.Group(), us = new THREE.Group(), an = new THREE.Group();
  if (!p.c) { const b = new THREE.Box3(); p.geo.forEach(q => { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox); }); p.c = b.getCenter(new THREE.Vector3()).toArray(); }
  if (!p.centred) { p.geo.forEach(q => { let a = q.geo.attributes.position; if (/^lamp[LR]$/.test(p.id)) { const h = HINGES.lamps, g = q.geo.clone().translate(-h.p[0], -h.p[1], 0).rotateZ(h.m).translate(h.p[0], h.p[1], 0); a = g.attributes.position; } const c = new Int16Array(a.count * 4); for (let i = 0; i < a.count; i++) { c[i * 4] = clamp(a.array[i * 3] / 3, -1, 1) * 32767; c[i * 4 + 1] = clamp(a.array[i * 3 + 1] / 3, -1, 1) * 32767; c[i * 4 + 2] = clamp(a.array[i * 3 + 2] / 3, -1, 1) * 32767; } q.geo.setAttribute('cp', new THREE.BufferAttribute(c, 4, true)); }); p.geo.forEach(q => q.geo.translate(-p.c[0], -p.c[1], -p.c[2])); p.centred = 1; }
  p.meshes = p.geo.map(q => { const m = new THREE.Mesh(q.geo); m.userData = { p, m: q.m }; an.add(m); return m; });
  us.add(an); hb.add(us); hp.add(hb); rig.add(hp); root.add(rig); us.rotation.order = 'XYZ';
  if (p.hinge) { const h = HINGES[p.hinge]; hp.position.set(...h.p); hb.position.set(...h.p).negate(); }
  Object.assign(p, { rig, hp, us, an }); byId[p.id] = p; return p;
}
let SP = specs(S.par, S.kit);
function primitive(k) { return k === 'box' ? box(.3, .3, .3, [0,0,0], 0, .015) : k === 'cyl' ? rod([0,-.15,0], [0,.15,0], .1, .1, 40) : k === 'ball' ? ball(.15, [0,0,0]) : k === 'cone' ? rod([0,-.15,0], [0,.15,0], .12, .001, 40) : ring(.15, .035, [0,0,0]); }
function rebuild() {
  root.clear(); tc.detach(); byId = {}; base = buildCar(S.par, S.kit); parts = []; SP = specs(S.par, S.kit); groundY();
  base.forEach(p => parts.push(mount(p))); syncAdded(); apply(); clearTimeout(rebuild.t); if (rebuild.n) rebuild.t = setTimeout(bakeAO, 30); else { rebuild.n = 1; bakeAO(); }
}
function syncAdded() {
  const want = new Set(S.add.map(a => a.id));
  parts = parts.filter(p => { if (p.g !== 'user' || want.has(p.id)) return true; root.remove(p.rig); delete byId[p.id]; return false; });
  for (const a of S.add) if (!byId[a.id]) {
    const src = a.from && base.find(p => p.id === a.from);
    parts.push(mount(src ? { id: a.id, g: 'user', name: a.name, info: 'Kópia dielu. ' + src.info, ex: src.ex, geo: src.geo, c: src.c, centred: 1 } : { id: a.id, g: 'user', name: a.name, info: 'Vlastné teleso. Rozmer nastavíš mierkou.', ex: [0, .3, 0], geo: [{ m: 'alu', geo: (() => { const g = merge([primitive(a.kind)]), n = g.attributes.position.count, c = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 4 + k] = (g.attributes.position.array[i * 3 + k] + (k === 1 ? .9 : 0)) / 3 * 32767; g.setAttribute('cp', new THREE.BufferAttribute(c, 4, true)); return g; })() }], c: [0, .9, 0], centred: 1 }));
  }
}
const E = id => S.ed[id] || {}, shown = p => { const e = E(p.id); return !e.del && !e.hid && !V.hidG[p.g] && (!V.iso || V.iso.has(p.id)) && !(V.exg !== 'all' && V.solo && V.ex > 0 && p.g !== V.exg); };
const LIFT = .55, LV = p => p.g !== 'rally' ? p.g : /^(rrack|rlight|rspare|cans|plates|tbox|shovel|snork|vents|num|s[FDR][LR]|flare)/.test(p.id) ? 'body' : p.id === 'lip' ? 'glass' : 'rally';
function pose() {
  let lift = 0;
  for (const p of parts) {
    const on = V.exg === 'all' || V.exg === p.g || (p.g === 'user'), k = on ? V.ex : 0, one = V.exg !== 'all';
    p.rig.position.set(p.ex[0] * k, (p.ex[1] + (one ? 0 : (LEVEL[LV(p)] || 0) * 1.05) + (V.exg === 'all' ? LIFT : 0)) * k, p.ex[2] * k);
    if (p.hinge) p.hp.rotation[HINGES[p.hinge].a] = HINGES[p.hinge].m * (V.open[p.hinge] || 0);
  }
  if ((V.ex > 0) !== pose.g) { pose.g = V.ex > 0; if (parts.length && parts[0].meshes[0].material) { look(); tree(); } }
  if ((V.ex < .01) !== pose.f) { pose.f = V.ex < .01; if (byId && parts.length && parts[0].meshes[0].material) look(); }
  sh.material.opacity = (V.mode === 'xray' ? .25 : .42) * (1 - .75 * V.ex); shFit(); aoK(); glow(); inval();
}
function look() {
  const x = V.mode === 'xray';
  for (const p of parts) {
    const e = E(p.id), sel = V.sel === p.id; p.rig.visible = shown(p);
    for (const m of p.meshes) {
      const k = m.userData.m, c = e.col || (/^(paint|bodyin)$/.test(k) ? S.paint : k === 'rim' ? S.kit.rimc : undefined); let o;
      if (V.mode === 'wire') o = { wire: 1, c: GC[p.g], sel };
      else if (x && (V.xG[p.g] || p.shell)) o = { ghost: p.g === 'glass' ? '#cfeeff' : V.xG[p.g] ? '#8fc4ff' : GC[p.g], k: (p.g === 'inter' || p.g === 'chassis' ? .55 : p.shell && !V.xG[p.g] ? .75 : 1) * V.xs * 1.6, sel };
      else if (x) o = { c: e.col || (k === 'rubber' ? '#23282e' : /^(crank|piston|rod|cam|valves)/.test(p.id) ? '#ffe0a8' : GC[p.g]), tint: 1, sel, op: e.op };
      else o = { c, op: e.op, sel };
      m.material = mat(k, o); m.renderOrder = o.ghost ? 2 : m.material.transparent ? 1 : 0; m.userData.ghost = !!o.ghost; m.castShadow = V.mode === 'solid' && !m.material.transparent; m.receiveShadow = V.mode === 'solid' && !/^h?glass$/.test(k);
      m.visible = !(o.ghost && k === 'seam');
    }
  }
  glow(); aoK(); UN.uDust.value = V.mode === 'solid' ? S.dust || 0 : 0; const sand = V.env === 'sand' && V.mode === 'solid' && !V.cut && V.ex < .01; desert.visible = sand; stage.classList.toggle('s', sand); sh.visible = V.mode !== 'wire'; floor.visible = V.mode === 'solid'; scene.environment = sand ? ENV.sand : ENV.studio; sun.intensity = sand ? 2.1 : 1.5; ren.shadowMap.needsUpdate = true;
  stage.classList.toggle('x', x); inval();
}
function apply() {
  for (const p of parts) { const e = E(p.id), q = e.p || [0,0,0], r = e.r || [0,0,0], s = e.s || [1,1,1]; p.us.position.set(p.c[0] + q[0], p.c[1] + q[1], p.c[2] + q[2]); p.us.rotation.set(...r); p.us.scale.set(...s); }
  pose(); look(); attach(); tree(); editUI(); kitUI(); paintUI(); $('undo').disabled = !hist.length; $('redo').disabled = !fut.length;
}
/* história */
const sigOf = () => JSON.stringify([S.par, { ...S.kit, rimc: 0, num: !!S.kit.num }]); let parSig = sigOf();
const commit = (f, quiet) => { hist.push(JSON.stringify(S)); if (hist.length > 80) hist.shift(); fut = []; f(); after(quiet); };
function after() { save(); if (sigOf() !== parSig) { parSig = sigOf(); rebuild(); } else { syncAdded(); apply(); } if (V.sel && !byId[V.sel]) select(null); }
$('undo').onclick = () => { if (!hist.length) return; fut.push(JSON.stringify(S)); S = JSON.parse(hist.pop()); after(); };
$('redo').onclick = () => { if (!fut.length) return; hist.push(JSON.stringify(S)); S = JSON.parse(fut.pop()); after(); };
const edit = (id, o) => commit(() => { S.ed[id] = { ...E(id), ...o }; });

/* výber */
function attach() { const p = byId[V.sel]; if (p && V.tab === 'edit' && shown(p) && V.giz) { tc.attach(p.us); tc.setMode(V.giz); } else tc.detach(); }
function select(id) { V.sel = id; const p = byId[id]; $('tag').textContent = p ? p.name + (V.tab === 'edit' ? '' : ' – upraviť') : ''; look(); attach(); tree(); editUI(); }
$('tag').onclick = () => tab('edit');
const ray = new THREE.Raycaster(); let dn;
ren.domElement.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, e.isPrimary]; });
ren.domElement.addEventListener('pointerup', e => {
  if (DR.on || !dn || !e.isPrimary || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6 || tc.dragging || tc.axis) return;
  const r = ren.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  let h = ray.intersectObjects(parts.filter(p => p.rig.visible).flatMap(p => p.meshes), false);
  if (plane) h = h.filter(q => plane.distanceToPoint(q.point) >= 0);
  const s = h.find(q => !q.object.userData.ghost) || h[0]; select(s ? (s.object.userData.p.id === V.sel ? null : s.object.userData.p.id) : null);
});
tc.addEventListener('dragging-changed', e => {
  orb.enabled = !e.value; const p = byId[V.sel]; if (e.value || !p) return; const u = p.us;
  edit(p.id, { p: [u.position.x - p.c[0], u.position.y - p.c[1], u.position.z - p.c[2]], r: [u.rotation.x, u.rotation.y, u.rotation.z], s: u.scale.toArray() });
});

/* žiara okolo rozsvietených svetiel a osvetlený piesok pred autom */
const GLT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(.10, 'rgba(255,255,255,.34)'); g.addColorStop(.28, 'rgba(255,255,255,.13)'); g.addColorStop(.6, 'rgba(255,255,255,.035)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glw = new THREE.Group(); scene.add(glw); const glm = {}; for (const [k, c] of [['w', '#ffe6bb'], ['y', '#ffab2a']]) glm[k] = new THREE.SpriteMaterial({ map: GLT, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
function spots(p) { if (p.sp) return p.sp; p.sp = []; const L = p.geo.some(q => /^lamp[gy]$/.test(q.m)); for (const q of p.geo) { if (!(L ? /^lamp[gy]$/ : /^beamw$/).test(q.m)) continue; const a = q.geo.attributes.position.array, v = []; for (let i = 0; i < a.length; i += 3) v.push([a[i + 2], a[i + 1], a[i]]); v.sort((m, n) => m[0] - n[0]); let g = [v[0]]; const end = () => { const lo = k => Math.min(...g.map(e => e[k])), hi = k => Math.max(...g.map(e => e[k])), w = hi(0) - lo(0), h = hi(1) - lo(1), n = w > h * 3 ? 5 : 1; for (let i = 0; i < n; i++) p.sp.push({ c: new THREE.Vector3(hi(2) + .01, (hi(1) + lo(1)) / 2, lerp(lo(0), hi(0), (i + .5) / n)), r: n > 1 ? .11 : h / 2, y: q.m === 'lampy' }); }; for (let i = 1; i < v.length; i++) { if (v[i][0] - v[i - 1][0] > .03 && L) { end(); g = []; } g.push(v[i]); } end(); } return p.sp; }
/* žiara je viditeľná len spredu, pri pohľade zozadu zmizne */
const gA = new THREE.Vector3(), gB = new THREE.Vector3();
function gFace(r, sc, cam) { gA.setFromMatrixPosition(this.matrixWorld); gB.setFromMatrixPosition(cam.matrixWorld).sub(gA).normalize(); gA.setFromMatrixColumn(this.parent.matrixWorld, 0).normalize(); this.scale.setScalar(Math.max(1e-4, this.userData.s * sm((gB.dot(gA) - .02) / .45))); this.updateMatrix(); this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
function glow() {
  const on = V.lit && V.mode === 'solid' && V.ex < .01; UN.uLit.value = on ? 1 : 0; if (!on) { glw.clear(); return; } glw.clear(); root.updateMatrixWorld(true);
  for (const p of parts) if (/^(lampL|lampR|auxl|rlight)$/.test(p.id) && p.rig.visible) { const k = /^lamp/.test(p.id) ? sm(((V.open.lamps || 0) - .55) / .4) : 1; if (k <= 0) continue; for (const q of spots(p)) { const e = new THREE.Sprite(glm[q.y ? 'y' : 'w']); e.position.copy(q.c).applyMatrix4(p.an.matrixWorld); e.userData.s = q.r * 8.5 * k; e.scale.setScalar(e.userData.s); e.onBeforeRender = gFace; e.renderOrder = 5; glw.add(e); } }
}

/* kamera */
const VIEWS = { q: ['Tri štvrtiny', [.72, .30, .66]], s: ['Z boku', [0, .04, 1]], f: ['Spredu', [1, .06, 0]], r: ['Zozadu', [-1, .12, .001]], rq: ['Zozadu šikmo', [-.75, .36, -.62]], t: ['Zhora', [.001, 1, .0]], u: ['Zospodu', [.35, -.75, .5]], drv: ['Miesto vodiča', 1], pas: ['Spolujazdec', 1], back: ['Zo zadných sedadiel', 1], eng: ['Motor', 1] };
/* obrys viditeľných dielov pri danom rozložení a vzdialenosť, z ktorej sa celý zmestí do záberu */
const offs = (p, k) => { const one = V.exg !== 'all', q = !one || V.exg === p.g || p.g === 'user' ? k : 0; return [p.ex[0] * q, (p.ex[1] + (one ? 0 : (LEVEL[LV(p)] || 0) * 1.05 + LIFT)) * q, p.ex[2] * q]; };
function boxes(k) { const o = []; for (const p of parts) { const e = E(p.id); if (e.del || e.hid || V.hidG[p.g] || (V.iso && !V.iso.has(p.id)) || (V.exg !== 'all' && V.solo && k > 0 && p.g !== V.exg)) continue; if (!p.bb) { p.bb = new THREE.Box3(); p.geo.forEach(q => { q.geo.computeBoundingBox(); p.bb.union(q.geo.boundingBox); }); } const f = offs(p, k), u = e.p || [0, 0, 0], c = i => p.c[i] + f[i] + u[i]; o.push(new THREE.Box3(new THREE.Vector3(p.bb.min.x + c(0), p.bb.min.y + c(1), p.bb.min.z + c(2)), new THREE.Vector3(p.bb.max.x + c(0), p.bb.max.y + c(1), p.bb.max.z + c(2)))); } return o; }
function frameFit(k, dir) { const B = boxes(k), u = new THREE.Box3(); B.forEach(b => u.union(b)); if (u.isEmpty()) return { t: new THREE.Vector3(0, .56, 0), d: 6 };
  const t = u.getCenter(new THREE.Vector3()), f = dir.clone().normalize(), rt = new THREE.Vector3(0, 1, 0).cross(f); if (rt.length() < .01) rt.set(0, 0, -1); rt.normalize(); const up = f.clone().cross(rt), tv = Math.tan(15 * Math.PI / 180) * .86, th = Math.tan(15 * Math.PI / 180) * cam.aspect * .93, v = new THREE.Vector3(); let d = .6;
  for (const b of B) for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(t); const z = v.dot(f); d = Math.max(d, z + Math.abs(v.dot(rt)) / th, z + Math.abs(v.dot(up)) / tv); } return { t, d }; }
let tw = null;
function fly(pos, tgt, fov) { const a = { p: cam.position.clone(), t: orb.target.clone(), f: cam.fov }; tw = { a, b: { p: new THREE.Vector3(...pos), t: new THREE.Vector3(...tgt), f: fov }, t: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0 }; }
function view(k, now) {
  const v = VIEWS[k]; V.view = k; V.inside = ['drv', 'pas', 'back'].includes(k); stage.classList.toggle('in', V.inside); orb.enableZoom = orb.enablePan = !V.inside; orb.rotateSpeed = V.inside ? -.45 : .9;
  orb.minDistance = V.inside ? .01 : .25; orb.maxDistance = 20;
  if (V.inside) { if (opT.hood ?? V.open.hood) { opT.hood = 0; opensUI(); } if (V.ex) { V.ex = 0; exUI(); pose(); } const e = k === 'drv' ? [-.40, 1.03, -.37] : k === 'pas' ? [-.40, 1.03, .37] : [-.80, 1.04, 0]; fly(e, [e[0] + .08, e[1] - .017, e[2]], k === 'back' ? 74 : 72); }
  else if (k === 'eng') { V.open.hood = 1; V.open.lamps = 0; opensUI(); pose(); fly([2.9, 1.75, -1.15], [1.2, .55, 0], 34); }
  else { const d = new THREE.Vector3(...v[1]).normalize(), F = frameFit(V.ex, d); V.d0 = null; fly(F.t.clone().addScaledVector(d, F.d).toArray(), F.t.toArray(), 30); }
  if (now) tw.t = 1; [...$('views').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
}
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button class="b" data-k="${k}">${v[0]}</button>`).join('');
$('views').onclick = e => e.target.dataset.k && view(e.target.dataset.k); $('home').onclick = () => view('q');

/* otváranie */
const OP = { doorL: 'Ľavé dvere', doorR: 'Pravé dvere', hood: 'Kapota', hatch: 'Zadné sklo', lamps: 'Svetlá' }, opT = {};
const opensUI = () => $('opens').innerHTML = Object.entries(OP).map(([k, n]) => `<button class="b" data-k="${k}" aria-pressed="${!!(opT[k] ?? V.open[k])}">${n}</button>`).join('') + '<button class="b" data-k="all">Otvoriť všetko</button>';
$('opens').onclick = e => { const k = e.target.dataset.k; if (!k) return; const all = Object.keys(OP), g = all.every(q => opT[q] ?? V.open[q]); (k === 'all' ? all : [k]).forEach(q => opT[q] = k === 'all' ? (g ? 0 : 1) : (opT[q] ?? V.open[q]) ? 0 : 1); opensUI(); if (k === 'all') $('opens').lastChild.textContent = g ? 'Otvoriť všetko' : 'Zavrieť všetko'; };
opensUI();
/* lak */
const paintUI = () => { $('paints').innerHTML = PAINTS.map(([n, c]) => `<button class="sw" style="background:${c}" data-c="${c}" aria-label="${n}" aria-pressed="${c === S.paint}"></button>`).join('') + `<input type="color" id="pc" aria-label="Vlastná farba laku" value="${esc(S.paint)}">`; dustUI(); $('pc').onchange = e => commit(() => S.paint = e.target.value); };
$('paints').onclick = e => e.target.dataset.c && commit(() => S.paint = e.target.dataset.c);
const dustUI = () => { $('dust').value = S.dust || 0; $('dusto').textContent = num((S.dust || 0) * 100) + ' %'; };
$('dust').oninput = e => { UN.uDust.value = +e.target.value; $('dusto').textContent = num(e.target.value * 100) + ' %'; inval(); }; $('dust').onchange = e => { const v = +e.target.value; commit(() => S.dust = v); };
/* röntgen a rez */
$('xs').oninput = e => { V.xs = +e.target.value; $('xso').textContent = num(V.xs * 100) + ' %'; if (V.mode === 'xray') look(); }; $('xso').textContent = '45 %';
let plane = null; const CUTS = { '': 'Bez rezu', x: 'Priečny', z: 'Pozdĺžny', y: 'Vodorovný' };
function cutUI() {
  $('cuts').innerHTML = Object.entries(CUTS).map(([k, n]) => `<button class="b" data-k="${k}" aria-pressed="${V.cut === k}">${n}</button>`).join('') + '<button class="b" data-k="flip">Druhá strana</button>';
  const R = { x: 2.3, y: .68, z: .95 }[V.cut] || 1, c = V.cut === 'y' ? .64 : 0, v = c + V.cutv * R; $('cut').disabled = !V.cut; $('cuto').textContent = V.cut ? num(v * 1000) + ' mm' : '';
  if (V.cut) { const n = new THREE.Vector3(); n[V.cut] = -V.flip; plane = new THREE.Plane(n, -n[V.cut] * v); ren.clippingPlanes = [plane]; } else { plane = null; ren.clippingPlanes = []; } if (parts.length) look(); ren.shadowMap.needsUpdate = true; inval();
}
$('cuts').onclick = e => { const k = e.target.dataset.k; if (k === undefined) return; if (k === 'flip') V.flip *= -1; else { V.cut = k; V.flip = 1; if (k) view({ x: 'q', z: 's', y: 't' }[k]); } cutUI(); }; $('cut').oninput = e => { V.cutv = +e.target.value; cutUI(); }; cutUI();
/* režim */
$('modes').onclick = e => { const m = e.target.dataset.m; if (!m) return; V.mode = m; [...$('modes').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); pose(); look(); tree(); };

/* rozklad */
let exT = null;
function exUI() { $('ex').value = V.ex; $('exo').textContent = num(V.ex * 100) + ' %'; $('exgo').textContent = V.ex > .5 ? 'Zložiť' : 'Rozložiť'; }
/* kamera sa hýbe, len keď by diely inak vypadli zo záberu; po zložení sa vráti */
function setEx(v) {
  const was = V.ex; V.ex = v;
  if (!V.inside && !tw) { const d = cam.position.clone().sub(orb.target), D = d.length(), g = frameFit(v, d); if (!was && v) V.d0 = { D, t: orb.target.clone() }; const o = V.d0 || { D, t: orb.target.clone() }, k = sm(Math.min(1, v * 3)), T_ = V.exg !== 'all' && V.solo && v ? g.t : o.t.clone().lerp(g.t, k); orb.target.lerp(T_, v ? .35 : 1); if (Math.abs(v - was) > .2 || !v) orb.target.copy(T_); cam.position.copy(orb.target).addScaledVector(d.normalize(), V.exg !== 'all' && V.solo && v ? lerp(o.D, frameFit(1, d).d, k) : Math.max(o.D, g.d * 1.02)); }
  exUI(); pose(); }
const leave = () => { if (V.inside) view('q', 1); };
$('ex').oninput = e => { leave(); exT = null; setEx(+e.target.value); }; $('exgo').onclick = () => { leave(); exT = V.ex > .5 ? 0 : 1; };
const exgUI = () => $('exg').innerHTML = [['all', 'Celé auto'], ...GROUPS].map(g => `<button class="b" data-k="${g[0]}" aria-pressed="${V.exg === g[0]}">${g[1]}</button>`).join('');
$('exg').onclick = e => { const k = e.target.dataset.k; if (!k) return; const v = V.ex; setEx(0); V.exg = k; exgUI(); if (v) { setEx(.001); exT = v; } };
$('solo').onclick = e => { const v = V.ex; setEx(0); V.solo = !V.solo; e.target.setAttribute('aria-pressed', V.solo); if (v) { setEx(.001); exT = v; } }; exgUI();
$('run').onclick = e => { V.run = !V.run; e.target.setAttribute('aria-pressed', V.run); if (V.run && V.mode === 'solid') say('Pohyb piestov vidno v röntgene.'); };
/* kóty */
function dimUI() {
  dim.children.forEach(o => { o.geometry?.dispose?.(); o.material.map?.dispose(); o.material.dispose(); }); dim.clear(); const g = SP.g, mm = v => num(Math.round(v * 1000)) + ' mm', L = (a, b, off, t) => { const A = V3(a), B = V3(b), o = V3(off), g = new THREE.BufferGeometry().setFromPoints([A, A.clone().add(o), B, B.clone().add(o), A.clone().addScaledVector(o, .9), B.clone().addScaledVector(o, .9)]);
    dim.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col('#2f7dff') })));
    const c = document.createElement('canvas'); c.width = 320; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#1f66e0'; x.beginPath(); x.roundRect(4, 4, 312, 72, 20); x.fill(); x.fillStyle = '#fff'; x.font = '600 44px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 160, 43);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { encoding: THREE.sRGBEncoding }), depthTest: false, sizeAttenuation: false, toneMapped: false })); s.position.copy(A).add(B).multiplyScalar(.5).addScaledVector(o, .9); s.renderOrder = 9; dim.add(s); };
  const b = new THREE.Box3(); for (const p of base) if (p.g === 'body' || p.g === 'trim' || p.g === 'rally') p.geo.forEach(q => { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox.clone().translate(V3(p.centred ? p.c : [0, 0, 0]))); });
  const x0 = b.min.x, x1 = b.max.x; dimSize(); if (!isFinite(x0)) return;
  L([-1.2, g, .85], [1.2, g, .85], [0, -.18, 0], '2 400 mm'); L([x0, g, .85], [x1, g, .85], [0, -.68, 0], S.kit.bump === 'eu' && S.kit.bull === 'no' ? '4 213 mm' : mm(x1 - x0)); L([x0 - .02, g, .6], [x0 - .02, g + SP.h, .6], [-.3, 0, 0], mm(SP.h)); L([x1, g, -.8425], [x1, g, .8425], [.4, 0, 0], '1 685 mm'); dimSize(); }
const dimSize = () => dim.children.forEach(q => q.isSprite && q.scale.set(4, 1, 1).multiplyScalar(24 / (stage.clientHeight || 700) * .536));
$('dims').onclick = e => { V.dims = !V.dims; if (V.dims) { view('s'); tw.b.p.sub(tw.b.t).multiplyScalar(1.28).add(tw.b.t); } dim.visible = V.dims; e.target.setAttribute('aria-pressed', V.dims); if (V.dims && V.ex) { exT = 0; } inval(); };

/* zoznam dielov */
const openG = new Set(['engine']);
function tree() {
  if (V.tab !== 'parts') return; const q = $('q').value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ok = p => !E(p.id).del && (!q || p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
  $('tree').innerHTML = GN.map(([g, n, c]) => { const l = parts.filter(p => p.g === g && ok(p)); return l.length ? `<details data-g="${g}" ${q || openG.has(g) ? 'open' : ''}><summary><i style="background:${c}"></i><span>${n}<small>${l.length}</small></span><button class="t" data-x="${g}" aria-pressed="${!V.xG[g]}" title="V röntgene plné alebo priehľadné">${V.xG[g] ? 'Priehľadné' : 'Plné'}</button><button class="t" data-h="${g}" aria-pressed="${!V.hidG[g]}">${V.hidG[g] ? 'Skryté' : 'Viditeľné'}</button></summary>${l.map(p => `<div class="it ${V.sel === p.id ? 'sel' : ''}"><button data-s="${esc(p.id)}">${esc(p.name)}</button><button class="t" data-e="${esc(p.id)}" aria-pressed="${shown(p)}">${shown(p) ? 'Viditeľné' : 'Skryté'}</button></div>`).join('')}</details>` : ''; }).join('') || '<p class="note">Žiadny diel nezodpovedá hľadaniu.</p>';
}
$('q').oninput = tree;
$('tree').addEventListener('click', e => { const d = e.target.dataset; if (d.x || d.h) e.preventDefault();
  if (d.x) { V.xG[d.x] = V.xG[d.x] ? 0 : 1; if (V.mode !== 'xray') document.querySelector('[data-m=xray]').click(); look(); tree(); }
  else if (d.h) { V.hidG[d.h] = !V.hidG[d.h]; V.iso = null; look(); tree(); }
  else if (d.s) select(d.s); else if (d.e) { if (V.iso) { V.iso = null; look(); tree(); } else if (V.hidG[byId[d.e].g]) { V.hidG[byId[d.e].g] = false; look(); tree(); } else edit(d.e, { hid: !E(d.e).hid }); } });
$('tree').addEventListener('toggle', e => { const g = e.target.dataset?.g; if (g && !$('q').value) openG[e.target.open ? 'add' : 'delete'](g); }, true);
const only = l => { V.iso = null; GN.forEach(g => V.hidG[g[0]] = l ? !l.includes(g[0]) : false); look(); tree(); };
$('showall').onclick = () => { only(null); if (Object.values(S.ed).some(e => e.hid)) commit(() => Object.values(S.ed).forEach(e => delete e.hid)); };
$('mech').onclick = () => only(['engine', 'drive', 'susp', 'wheels', 'sys']); $('onlyeng').onclick = () => { only(['engine']); V.open.hood = 0; fly([2.6, 1.0, -1.5], [1.2, .48, 0], 30); };

/* výbava */
let kitSec = 0;
function kitUI() {
  if (V.tab !== 'kit') return; const K = S.kit, b = (k, v, n, on) => `<button class="b" data-${k}="${v}" aria-pressed="${!!on}">${n}</button>`, el = $('kit'), sc = [...el.querySelectorAll('.h')].map(q => q.scrollLeft);
  el.innerHTML = `<div class="chips h">${Object.entries(KITS).map(([k, v]) => `<button class="b ${JSON.stringify([v[2], v[1]]) === JSON.stringify([K, S.paint]) ? 'main' : ''}" data-preset="${k}">${v[0]}</button>`).join('')}${b('v', 'lit', 'Rozsvietiť', V.lit)}${b('v', 'env', 'Púšť', V.env === 'sand')}</div>
  <dl><div><dt>Pod motorom</dt><dd>${num(SP.clear * 1000)} mm</dd></div><div><dt>Nábehový uhol</dt><dd>${num(SP.app)}°</dd></div><div><dt>Odchodový uhol</dt><dd>${num(SP.dep)}°</dd></div><div><dt>Výška</dt><dd>${num(SP.h * 1000)} mm</dd></div></dl>
  ${SLOTS.map(([k, n, o]) => `<h2>${n}</h2><div class="chips h">${Object.entries(o).map(([v, t]) => b('slot', k + ':' + v, t, k === 'susp' ? Math.abs(S.par.ride * 1000 + +v) < 1 : K[k] === v)).join('')}</div>${k === 'rim' ? `<div class="chips h" style="margin-top:7px">${[['Bronzová', '#a07c48'], ['Biela', '#ecebe5'], ['Strieborná', '#c3c6c9'], ['Čierna', '#232426'], ['Zlatá', '#c79a2e'], ['Červená', '#a5231c']].map(([t, c]) => `<button class="sw" style="background:${c}" data-rimc="${c}" aria-label="Disky: ${t}" aria-pressed="${K.rimc === c}"></button>`).join('')}</div>` : ''}${k === 'rack' && K.rack !== 'no' ? `<h2>Náklad na streche</h2><div class="chips h">${Object.entries(LOAD).map(([v, t]) => b('tog', v, t, K.on.includes(v))).join('')}</div>` : ''}`).join('')}
  <h2>Ďalšie doplnky</h2><div class="chips">${Object.entries(TOGS).map(([v, t]) => b('tog', v, t, K.on.includes(v))).join('')}</div>
  <h2>Štartové číslo</h2><label class="row" style="grid-template-columns:minmax(0,1fr) 6em"><span>Najviac 3 znaky, prázdne pole číslo skryje</span><input id="numt" type="text" maxlength="3" inputmode="numeric" value="${esc(K.num)}"></label>
  <p class="note" style="margin-top:12px">Uhly a svetlá výška sú vypočítané z modelu pri nezaťaženom aute. Doplnky majú návrhové rozmery, pred výrobou ich treba zamerať na aute.</p>`;
  el.querySelectorAll('.h').forEach((q, i) => q.scrollLeft = sc[i] || 0);
  $('numt').onchange = e => commit(() => S.kit.num = e.target.value.trim().slice(0, 3));
}
$('kit').addEventListener('click', e => { const d = e.target.dataset, go = f => commit(f);
  if (d.preset) { go(() => Object.assign(S, kitOf(d.preset), { dust: DUST[d.preset] })); say('Zostava ' + KITS[d.preset][0] + ' je na aute.'); }
  if (d.slot) { const [k, v] = d.slot.split(':'); go(() => { S.kit[k] = v; if (k === 'susp') S.par.ride = -v / 1000; }); }
  if (d.tog) go(() => { const o = S.kit.on; S.kit.on = o.includes(d.tog) ? o.filter(x => x !== d.tog) : [...o, d.tog]; });
  if (d.rimc) go(() => S.kit.rimc = d.rimc);
  if (d.v === 'lit') { V.lit = !V.lit; opT.lamps = V.lit ? 1 : 0; opensUI(); look(); kitUI(); }
  if (d.v === 'env') { V.env = V.env === 'sand' ? '' : 'sand'; look(); kitUI(); } });

/* editor */
const PARS = [['ride', 'Zdvih podvozku', -.04, .12, .005, v => (v > 0 ? '+' : '') + num(v * 1000 + 0) + ' mm', -1], ['track', 'Rozchod kolies', -.01, .06, .005, v => (v > 0 ? '+' : '') + num(v * 2000) + ' mm', 1], ['flare', 'Rozšírenie blatníkov', 0, .07, .005, v => (v ? '+' : '') + num(v * 1000) + ' mm', 1], ['rim', 'Priemer diskov', .9, 1.35, .0714, v => num(TYRES[S.kit.tyre].rim * 2 / .0254 * v, 1) + '"', 1]];
const F3 = (id, l, a) => `<div class="xyz"><span>${l}</span>${a.map((v, i) => `<input type="number" inputmode="decimal" id="${id}${i}" aria-label="${l} ${'XYZ'[i]}" value="${v}" step="${id === 'fp' ? 10 : 5}">`).join('')}</div>`;
function editUI() {
  if (V.tab !== 'edit') return; const p = byId[V.sel], el = $('edit');
  if (!p) { el.innerHTML = `<p id="nm">Vyber diel</p><p class="note">Ťukni na diel v modeli alebo ho nájdi v zozname Diely. Nižšie upravíš celé auto.</p><h2>Parametre auta</h2>${PARS.map(([k, n, a, b, s, f, d]) => `<label class="row"><span>${n}</span><input type="range" id="par-${k}" min="${a}" max="${b}" step="${s}" value="${S.par[k] * d}"><output>${f(S.par[k] * d)}</output></label>`).join('')}<h2>Pridať teleso</h2><div class="chips">${[['box', 'Kváder'], ['cyl', 'Valec'], ['ball', 'Guľa'], ['cone', 'Kužeľ'], ['tor', 'Prstenec']].map(([k, n]) => `<button class="b" data-add="${k}">${n}</button>`).join('')}</div>`;
    PARS.forEach(([k, , , , , f, d]) => { const i = $('par-' + k); i.oninput = () => i.nextElementSibling.textContent = f(+i.value); i.onchange = () => { say('Prepočítavam model…'); setTimeout(() => commit(() => S.par[k] = +i.value * d), 40); }; }); return; }
  const e = E(p.id), r2 = a => a.map(v => Math.round(v * 10) / 10), c0 = e.col || (p.geo.some(q => q.m === 'paint') ? S.paint : MATS[p.geo[0].m][0]);
  el.innerHTML = `<p id="nm">${esc(p.name)}</p><p class="note">${esc(p.info)}</p>
  <div class="chips">${[['translate', 'Posun'], ['rotate', 'Otočenie'], ['scale', 'Mierka'], ['', 'Bez úchopov']].map(([k, n]) => `<button class="b" data-giz="${k}" aria-pressed="${V.giz === k}">${n}</button>`).join('')}</div>
  <div class="xyz"><span></span><b>X dopredu</b><b>Y hore</b><b>Z vpravo</b></div>${F3('fp', 'Posun mm', r2((e.p || [0,0,0]).map(v => v * 1000)))}${F3('fr', 'Uhol °', r2((e.r || [0,0,0]).map(v => v * 180 / Math.PI)))}${F3('fs', 'Mierka %', r2((e.s || [1,1,1]).map(v => v * 100)))}
  <h2>Vzhľad</h2><div class="chips"><input type="color" id="ec" aria-label="Farba dielu" value="${c0}"><button class="b" data-a="nocol" ${e.col ? '' : 'disabled'}>Pôvodná farba</button></div>
  <label class="row"><span>Krytie</span><input type="range" id="eo" min=".05" max="1" step=".05" value="${e.op ?? 1}"><output>${num((e.op ?? 1) * 100)} %</output></label>
  <div class="chips"><button class="b" data-a="iso">${V.iso ? 'Zobraziť ostatné' : 'Len tento diel'}</button><button class="b" data-a="hide">Skryť</button><button class="b" data-a="dup">Kopírovať</button><button class="b" data-a="zero">Vrátiť úpravy</button><button class="b" data-a="del">Odstrániť</button><button class="b" data-a="none">Zrušiť výber</button></div>`;
  const rd = (id, k, z) => { const v = [0, 1, 2].map(i => parseFloat($(id + i).value)); if (v.every(isFinite)) edit(p.id, { [k]: v.map(z) }); };
  for (let i = 0; i < 3; i++) { $('fp' + i).onchange = () => rd('fp', 'p', v => v / 1000); $('fr' + i).onchange = () => rd('fr', 'r', v => v * Math.PI / 180); $('fs' + i).onchange = () => rd('fs', 's', v => Math.max(v, 1) / 100); }
  $('ec').onchange = x => edit(p.id, { col: x.target.value }); $('eo').oninput = x => x.target.nextElementSibling.textContent = num(x.target.value * 100) + ' %';
  $('eo').onchange = x => { const v = +x.target.value; edit(p.id, { op: v < 1 ? v : undefined }); };
}
const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
$('edit').addEventListener('click', ev => {
  const d = ev.target.dataset, p = byId[V.sel];
  if (d.add) { const id = uid(); commit(() => { S.add.push({ id, kind: d.add, name: ev.target.textContent + ' ' + (S.add.length + 1) }); S.ed[id] = { p: [0, .75, 0] }; }); select(id); return; }
  if (d.giz !== undefined) { V.giz = d.giz; attach(); editUI(); inval(); return; }
  if (!p || !d.a) return;
  if (d.a === 'nocol') edit(p.id, { col: undefined });
  if (d.a === 'iso') { V.iso = V.iso ? null : new Set([p.id]); look(); attach(); editUI(); }
  if (d.a === 'hide') { edit(p.id, { hid: true }); select(null); say('Diel je skrytý. Vrátiš ho v zozname Diely.'); }
  if (d.a === 'zero') commit(() => { delete S.ed[p.id]; });
  if (d.a === 'del') { const u = p.g === 'user'; commit(() => { if (u) { S.add = S.add.filter(a => a.id !== p.id); delete S.ed[p.id]; } else S.ed[p.id] = { ...E(p.id), del: true }; }); select(null); say('Diel je odstránený. Tlačidlom Späť ho vrátiš.'); }
  if (d.a === 'dup') { const id = uid(), a = S.add.find(q => q.id === p.id), e = E(p.id), q = e.p || [0,0,0]; commit(() => { S.add.push({ id, name: p.name + ' – kópia', ...(a ? { kind: a.kind, from: a.from } : { from: p.id }) }); S.ed[id] = { ...e, p: [q[0], q[1] + .35, q[2]] }; }); select(id); }
  if (d.a === 'none') { V.iso = null; select(null); }
});

/* súbory */
let dl = null; if (window.claude?.use) claude.use('downloads').then(d => { dl = d; if (!d) nodl(); }, nodl); else nodl();
function nodl() { $('dlnote').hidden = false; document.querySelectorAll('[data-x=json],[data-x=glb],[data-x=stl],[data-x=png]').forEach(b => { if (b.closest('#s-file')) b.disabled = true; }); }
function solid() { const g = new THREE.Group(), M = {}; root.updateMatrixWorld(true); for (const p of parts) if (shown(p)) for (const m of p.meshes) { const e = E(p.id), k = m.userData.m, d = MATS[k], c = e.col || (/^(paint|bodyin)$/.test(k) ? S.paint : k === 'rim' ? S.kit.rimc : d[0]), op = e.op ?? (/^h?glass$/.test(k) ? .3 : 1), key = k + c + op; M[key] ||= Object.assign(new THREE.MeshStandardMaterial({ color: col(c), metalness: d[1], roughness: d[2], side: 2, transparent: op < 1, opacity: op }), { name: k }); if (k === 'num') M[key].map = numTex(); if (k === 'ttxt') { M[key].map = tyreTex(); M[key].transparent = true; } const q = new THREE.Mesh((() => { const g = m.geometry.clone(); g.deleteAttribute('cp'); return g.applyMatrix4(m.matrixWorld); })(), M[key]); q.name = p.id + '_' + k; g.add(q); } return g; }
/* GLB sa balí do ZIP bez kompresie, lebo samotné .glb sa zo stránky stiahnuť nedá */
function zip(name, d) { let c = ~0; const T8 = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); for (let i = 0; i < d.length; i++) c = T8[(c ^ d[i]) & 255] ^ (c >>> 8); c = ~c >>> 0;
  const n = new TextEncoder().encode(name), H = (len, f) => { const b = new DataView(new ArrayBuffer(len)); f.forEach(([o, v, w]) => w === 2 ? b.setUint16(o, v, true) : b.setUint32(o, v, true)); return b.buffer; }, L = d.length, N = n.length;
  return new Blob([H(30, [[0, 0x04034b50], [4, 20, 2], [12, 0x5d96, 2], [14, c], [18, L], [22, L], [26, N, 2]]), n, d, H(46, [[0, 0x02014b50], [4, 20, 2], [6, 20, 2], [14, 0x5d96, 2], [16, c], [20, L], [24, L], [28, N, 2]]), n, H(22, [[0, 0x06054b50], [8, 1, 2], [10, 1, 2], [12, 46 + N], [16, 30 + N + L]])], { type: 'application/zip' }); }
async function put_(name, data) { try { await dl.save({ filename: name, data }); say('Súbor ' + name + ' je pripravený.'); } catch (e) { say('Súbor sa neuložil: ' + (e?.message || 'zrušené')); } }
$('s-file').addEventListener('click', async e => {
  const x = e.target.dataset.x; if (!x || !dl) return;
  if (x === 'json') put_('porsche-924-projekt.json', new Blob([JSON.stringify({ app: 'p924', v: 1, ...S }, null, 1)], { type: 'application/json' }));
  if (x === 'png') { ren.render(scene, cam); ren.domElement.toBlob(b => put_('porsche-924.png', b), 'image/png'); }
  if (x === 'glb') { say('Pripravujem GLB…'); setTimeout(() => new THREE.GLTFExporter().parse(solid(), b => put_('porsche-924-glb.zip', zip('porsche-924.glb', new Uint8Array(b))), () => say('Export GLB zlyhal.'), { binary: true }), 50); }
  if (x === 'stl') { say('Pripravujem STL…'); setTimeout(() => { const g = solid(); g.scale.setScalar(1000); g.rotation.x = Math.PI / 2; g.updateMatrixWorld(true); put_('porsche-924.stl', new Blob([new THREE.STLExporter().parse(g, { binary: true })], { type: 'model/stl' })); }, 50); }
});
$('openp').onclick = () => $('pf').click();
$('pf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 1e6) { say('Súbor je príliš veľký. Projekt môže mať najviac 1 MB.'); return; } try { const o = JSON.parse(await f.text()); if (o.app !== 'p924') throw 0; const d = DEF(), par = {}, n3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), hex = c => /^#[0-9a-f]{6}$/i.test(c); for (const [k, , a, b, , , q] of PARS) { const v = +o.par?.[k]; par[k] = Number.isFinite(v) ? clamp(v * q, a, b) * q : d.par[k]; } const ed = {}; for (const [k, v] of Object.entries(o.ed || {}).slice(0, 2000)) { const r = {}; for (const a of 'prs') if (n3(v[a])) r[a] = v[a]; if (hex(v.col)) r.col = v.col; if (v.op > 0 && v.op < 1) r.op = v.op; if (v.hid) r.hid = true; if (v.del) r.del = true; ed[k] = r; }
    const kt = kitOf('stock').kit, ik = o.kit || {}; SLOTS.forEach(([k, , q]) => { if (Object.keys(q).includes(String(ik[k]))) kt[k] = String(ik[k]); }); if (hex(ik.rimc)) kt.rimc = ik.rimc; kt.num = String(ik.num || '').slice(0, 3); if (Array.isArray(ik.on)) kt.on = Object.keys({ ...TOGS, ...LOAD }).filter(k => ik.on.includes(k));
    commit(() => S = { kit: kt, dust: clamp(+o.dust || 0, 0, 1), paint: hex(o.paint) ? o.paint : d.paint, par, ed, add: (o.add || []).filter(a => a && /^u\w{1,40}$/.test(a.id)).slice(0, 200).map(a => ({ id: a.id, kind: a.kind, from: a.from, name: String(a.name).slice(0, 80) })) }); say('Projekt je otvorený.'); } catch (x) { say('Tento súbor nie je projekt editora.'); } };
$('reset').onclick = () => { commit(() => S = DEF()); V.iso = null; only(null); select(null); say('Zostava Dakar bez vlastných úprav. Tlačidlom Späť sa vrátiš k úpravám.'); };

/* karty */
function tab(t, keep) { const same = V.tab === t && !keep && innerWidth < 860; $('sheet').classList.toggle('off', same && !$('sheet').classList.contains('off')); V.tab = t; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); document.querySelectorAll('#sheet section').forEach(s => s.classList.toggle('on', s.id === 's-' + t)); if (!same) $('sheet').scrollTop = 0; tree(); editUI(); kitUI(); attach(); const p = byId[V.sel]; if (p) $('tag').textContent = p.name + (t === 'edit' ? '' : ' – upraviť'); inval(); }
document.querySelector('nav').onclick = e => e.target.dataset.t && tab(e.target.dataset.t);
addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName) || document.body.classList.contains('driving')) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click(); } if (e.key === 'Escape') select(null); });

/* jazda */
const DR = makeDrive({ V, scene, cam, ren, sun, ENV, UN, stage, desert, root, shown, part: i => byId[i], parts: () => parts, S: () => S, sp: () => SP, hz: () => .686 + S.par.track,
  glows: () => glw.children.map(c => { const e = c.clone(); e.onBeforeRender = gFace; return e; }), lit: () => V.lit, hide: h => { glw.visible = !h; for (const o of [desert, floor, sh, dim, tc]) o.visible = !h && o.visible; orb.enabled = !h; },
  back: () => { if (V.sel) attach(); dim.visible = V.dims; pose(); look(); view('q', 1); setTimeout(() => DR.on || view('q', 1), 120); } });
$('godrive').onclick = () => { for (const k in opT) { V.open[k] = opT[k]; delete opT[k]; } if (V.exg !== 'all') { V.exg = 'all'; exgUI(); } V.ex = 0; exT = null; V.iso = null; if (V.cut) { V.cut = ''; cutUI(); } if (V.mode !== 'solid') document.querySelector('[data-m=solid]').click(); if (V.run) $('run').click(); if (V.inside) V.inside = false; select(null); tc.detach(); tw = null; exUI(); for (const p of parts) if (p.anim) p.anim(p.an, 0); pose(); look(); DR.start(); };

/* slučka */
const ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const a0 = cam.aspect; ren.setSize(w, h, false); dimSize(); cam.aspect = w / h; cam.updateProjectionMatrix(); if (DR.on) DR.sizes(); else if (!V.inside && first) view('q', 1); first = false; dirty = true; frame(performance.now(), 1); }); let first = true;
let last = 0;
function frame(t, once) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (DR.on) { if (!once) DR.step(dt); ren.render(scene, cam); if (!once) requestAnimationFrame(frame); return; }
  if (tw) { tw.t = Math.min(1, tw.t + dt / .7); const k = sm(tw.t), { a, b } = tw; cam.position.lerpVectors(a.p, b.p, k); orb.target.lerpVectors(a.t, b.t, k); cam.fov = lerp(a.f, b.f, k); cam.updateProjectionMatrix(); if (tw.t >= 1) tw = null; dirty = true; }
  for (const k in opT) { const v = V.open[k] || 0, g = opT[k], d = clamp(g - v, -dt * 1.8, dt * 1.8); V.open[k] = v + d; if (Math.abs(g - V.open[k]) < 1e-4) { V.open[k] = g; delete opT[k]; } pose(); }
  if (exT !== null) { const d = clamp(exT - V.ex, -dt * .65, dt * .65); setEx(Math.abs(exT - V.ex) < 1e-3 ? exT : V.ex + d); if (V.ex === exT) exT = null; }
  if (V.run) { V.theta += dt * 5; for (const p of parts) if (p.anim) p.anim(p.an, V.theta); ren.shadowMap.needsUpdate = true; dirty = true; }
  orb.update(); if (dirty) { dirty = false; ren.render(scene, cam); }
  if (!once) requestAnimationFrame(frame);
}
V.tab = 'kit'; rebuild(); $('load').remove(); ro.observe(stage); requestAnimationFrame(frame);
window.P924 = { V, get S() { return S; }, view, tab, select, setEx, look, pose, cam, orb, only, cutUI, inval, commit, DR, KITS, kitOf, desert, get parts() { return parts; }, zip, solid, ren, scene };
}
if (!window.THREE || !THREE.OrbitControls) $('loadt').textContent = '3D knižnicu sa nepodarilo načítať. Skontroluj pripojenie a stránku obnov.';
else { $('loadt').textContent = 'Skladám model z viac ako sto dielov…'; setTimeout(() => { try { start(); } catch (e) { console.error(e); const l = $('loadt'); if (l) l.textContent = 'Model sa nepodarilo zobraziť. Prehliadač možno nepodporuje WebGL.'; } }, 60); }
}
