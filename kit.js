/* Rally výbava: voľby, prednastavenia a geometria. Rozmery doplnkov sú návrh, nie hotové výrobky. */
const TYRES = {
  std: { n: '185/70 R14', r: .3073, w: .185, rim: .1778, t: 0 },
  at: { n: '215/75 R15 AT', r: .3518, w: .215, rim: .1905, t: 1 },
  mt: { n: '235/75 R15 MT', r: .3668, w: .235, rim: .1905, t: 2 }
};
const SLOTS = [
  ['tyre', 'Pneumatiky', { std: 'Sériové 185/70 R14', at: 'Terénne 215/75 R15', mt: 'Blatové 235/75 R15' }],
  ['rim', 'Disky', { std: 'Sériové', oval: 'Oválne otvory', steel: 'Plechové', bead: 'Beadlock' }],
  ['susp', 'Podvozok', { 0: 'Sériový', 40: '+40 mm', 70: '+70 mm', 100: '+100 mm' }],
  ['flare', 'Lemy blatníkov', { no: 'Bez lemov', slim: 'Úzke', wide: 'Široké s nitmi' }],
  ['skid', 'Kryt motora', { no: 'Bez krytu', alu: 'Hliník 6 mm', steel: 'Oceľ 4 mm' }],
  ['bump', 'Nárazníky', { eu: 'Sériové', us: 'Hranaté', steel: 'Oceľové s navijakom' }],
  ['bull', 'Predný rám', { no: 'Bez rámu', hoop: 'Oblúk', full: 'Veľký rám' }],
  ['lamps', 'Prídavné svetlá', { no: 'Bez svetiel', y3: '3 jantárové', w4: '4 veľké biele' }],
  ['rack', 'Strešný nosič', { no: 'Bez nosiča', basket: 'Kôš', flat: 'Plochý' }],
  ['rlight', 'Svetlá na streche', { no: 'Bez svetiel', led: 'LED rampa', r4: '4 okrúhle' }],
  ['seats', 'Sedadlá', { std: 'Sériové', bucket: 'Škrupinové s pásmi' }],
  ['spoil', 'Zadný spojler', { no: 'Bez spojlera', lip: 'Gumová hrana' }],
  ['livery', 'Polep', { no: 'Bez polepu', stripes: 'Púštne pruhy' }]
];
const TOGS = { sliders: 'Ochrana prahov', rguard: 'Kryt nádrže a prevodovky', flaps: 'Zásterky', hooks: 'Vyprošťovacie oká', snork: 'Šnorchel', vents: 'Vetranie kapoty', strip: 'Bočné lišty', cage: 'Bezpečnostný rám', nav: 'Navigácia a roadbook', xtank: 'Prídavná nádrž', ext: 'Hasiaci prístroj' };
const LOAD = { spare: 'Rezerva', cans: 'Kanistre', plates: 'Vyprošťovacie platne', box: 'Box na náradie', shovel: 'Lopata' };
const KITS = {
  dakar: ['Dakar', '#cbb285', { tyre: 'mt', rim: 'bead', susp: '70', flare: 'wide', skid: 'alu', bump: 'steel', bull: 'hoop', lamps: 'w4', rack: 'basket', rlight: 'led', seats: 'bucket', spoil: 'lip', livery: 'stripes', num: '24', rimc: '#ecebe5', on: ['sliders', 'rguard', 'flaps', 'hooks', 'snork', 'vents', 'cage', 'nav', 'xtank', 'ext', 'spare', 'cans', 'plates', 'shovel'] }, .025],
  stock: ['Sériové', '#b3161b', { tyre: 'std', rim: 'std', susp: '0', flare: 'no', skid: 'no', bump: 'eu', bull: 'no', lamps: 'no', rack: 'no', rlight: 'no', seats: 'std', spoil: 'no', livery: 'no', num: '', rimc: '#c3c6c9', on: ['strip'] }, 0]
};

const wheelGeo = (...a) => { const w = wheelParts(...a); return [...w.tyre, ...w.rim, ...(w.ring || []), ...w.nuts, ...w.cap]; };
function wheelParts(ty, style, k, s, at) {
  const R = Math.min(ty.rim * k, ty.r - .055), RO = ty.r - (ty.t ? .009 : 0), h = ty.w / 2;
  const pl = (l, flip = 1) => l.flat(3).map(q => { if (flip && s < 0) q.rotateY(PI); return q.translate(...at); });
  const tp = [[R + .003, -h * .71], [R + .018, -h * .83], [lerp(R, RO, .5), -h], [RO - .025, -h * .92], [RO - .006, -h * .79], [RO, -h * .6], [RO, h * .6], [RO - .006, h * .79], [RO - .025, h * .92], [lerp(R, RO, .5), h], [R + .018, h * .83], [R + .003, h * .71]];
  const rub = [lathe(tp, [0, 0, 0], 'z', 56)];
  const blk = (w, d, l, z, r, a, tw = 0) => rub.push(new T.BoxGeometry(l, d, w).rotateY(tw).translate(0, r, z).rotateZ(a));
  if (!ty.t) [-.036, -.012, .012, .036].forEach(v => rub.push(ring(RO - .0015, .0032, [0, 0, v], 'z', 56)));
  else { const n = ty.t === 1 ? 46 : 32, st = 2 * PI / n, D_ = .02, l = RO * st * (ty.t === 1 ? .66 : .56);
    for (let i = 0; i < n; i++) { const a = i * st;
      if (ty.t === 1) { [-.46, -.15, .15, .46].forEach((z, j) => blk(h * .27, D_, l, z * h, RO, a + (j % 2) * st / 2, .25 * (j < 2 ? 1 : -1))); }
      else { [-.27, .27].forEach((z, j) => blk(h * .46, D_, l, z * h, RO, a + j * st / 2, .45 * (j ? -1 : 1))); }
      for (const q of [-1, 1]) { const b = new T.BoxGeometry(l * (ty.t === 2 && i % 2 ? .75 : 1), .05, h * .34).rotateX(q * .62).translate(0, RO - .012, q * h * .80); rub.push(b.rotateZ(a + (q > 0 ? st / 2 : 0))); } } }
  const barrel = () => lathe([[R + .01, h * .78], [R - .004, h * .8], [R - .012, h * .65], [R - .02, .02], [R - .02, -h * .6], [R + .01, -h * .76]], [0, 0, 0], 'z', 56);
  const disc = (holes, z = .022, d = .014) => { const q = new T.Shape().absarc(0, 0, R - .008, 0, 2 * PI); holes.forEach(p => q.holes.push(p)); return new T.ExtrudeGeometry(q, { depth: d, curveSegments: 48, bevelEnabled: true, bevelSize: .003, bevelThickness: .004, bevelSegments: 2 }).translate(0, 0, z); };
  const oval = (a, r0, r1, w0, w1) => { const p = new T.Path(), pts = [[r0, -w0], [r0 + .012, -w0 - .004], [r1 - .02, -w1], [r1 - .005, -w1 * .7], [r1, 0], [r1 - .005, w1 * .7], [r1 - .02, w1], [r0 + .012, w0 + .004], [r0, w0]]; pts.reverse().forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a))); return p; };
  const N = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI));
  /* bočnica: rebrá a vystúpené písmo s rozmerom */
  [[.30, .93], [.72, .965]].forEach(([t, q]) => [-1, 1].forEach(d => rub.push(ring(lerp(R, RO, t), .0022, [0, 0, d * h * q], 'z', 56))));
  const ts = lathe([[lerp(R, RO, .34), h * .945 + .0016], [lerp(R, RO, .5), h + .0016], [lerp(R, RO, .70), h * .965 + .0016]], [0, 0, 0], 'z', 72);
  { const q = ts.attributes.position, u = []; for (let i = 0; i < q.count; i++) u.push(.5 + q.getX(i) / RO / 2, .5 + q.getY(i) / RO / 2); ts.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); }
  let m = [barrel(), rod([0, 0, .005], [0, 0, .040], .060, .052, 32), rod([R - .03, 0, .03], [R - .045, 0, .062], .0035, .003, 8)], extra = null;
  if (style === 'std') m.push(disc(N(8, a => oval(a, R * .47, R * .835, .013, .034)), .020, .012), N(8, a => { const q = new T.Shape(); [[.050, -.021], [R - .040, -.0135], [R - .020, -.020], [R - .020, .020], [R - .040, .0135], [.050, .021]].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...p)); return new T.ExtrudeGeometry(q, { depth: .010, bevelEnabled: true, bevelSize: .003, bevelThickness: .004, bevelSegments: 2 }).rotateZ(a + PI / 8).translate(0, 0, .036); }), ring(R - .012, .006, [0, 0, h * .66], 'z', 56));
  if (style === 'oval') m.push(disc(N(9, a => oval(a, R * .50, R * .84, .014, .026))), ring(R * .90, .006, [0, 0, .042], 'z', 48));
  if (style === 'steel') m.push(disc(N(8, a => new T.Path().absarc(Math.cos(a) * R * .68, Math.sin(a) * R * .68, R * .13, 0, 2 * PI, true))), rod([0, 0, .03], [0, 0, .052], R * .42, R * .36, 36));
  if (style === 'bead') { m.push(disc(N(6, a => oval(a, R * .42, R * .80, .022, .046)), .03)); extra = ['alu', lathe([[R - .022, h * .80], [R - .022, h * .80 + .012], [R + .012, h * .80 + .012], [R + .012, h * .80], [R - .022, h * .80]], [0, 0, 0], 'z', 48), 'black', N(24, a => rod([Math.cos(a) * (R - .005), Math.sin(a) * (R - .005), h * .80 + .012], [Math.cos(a) * (R - .005), Math.sin(a) * (R - .005), h * .80 + .019], .0055, .0055, 6))]; }
  const nuts = N(4, a => [rod([Math.cos(a + .4) * .043, Math.sin(a + .4) * .043, .038], [Math.cos(a + .4) * .043, Math.sin(a + .4) * .043, .058], .0095, .0095, 6), ball(.0085, [Math.cos(a + .4) * .043, Math.sin(a + .4) * .043, .058], [1, 1, .6])]);
  if (s < 0) { ts.rotateY(PI); } ts.translate(...at); ts.hasUV = 1;
  return { tyre: ['rubber', ...pl([rub], 0), 'ttxt', ts], rim: ['rim', ...pl([m])], ring: extra && extra.map(e => typeof e === 'string' ? e : pl([e])).flat(), nuts: ['steel', ...pl([nuts])], cap: ['black', ...pl([rod([0, 0, .040], [0, 0, .058], .031, .027, 28), rod([0, 0, .058], [0, 0, .060], .020, .019, 24)])] };
}

function buildKit({ sec, add, both, kit, par, TY, RO, YW, zF, zR }) {
  const has = k => kit.on.includes(k), ground = YW - RO, G = 'rally';
  const lampF = (x, y, z, r, beam, d = .07) => ['black', rod([x - d * .4, y - r, z], [x - d * .4, y - r - .035, z], .008), ...lampU([x, y, z], r, 0, beam === 'beamy' ? 'lampy' : 'lampg', d)];
  const bpF = [[1.60, -.815], [1.78, -.80], [1.935, -.735], [2.0, -.55], [2.03, 0], [2.0, .55], [1.935, .735], [1.78, .80], [1.60, .815]], bpR = [[-1.80, -.83], [-1.99, -.815], [-2.10, -.76], [-2.15, -.55], [-2.17, 0], [-2.15, .55], [-2.10, .76], [-1.99, .815], [-1.80, .83]].reverse();
  const pr = (o0, o1, y0, y1, b = .018) => [[o0, y0], [o1 - b, y0], [o1, y0 + b], [o1, y1 - b], [o1 - b, y1], [o0, y1]];

  sec('k_bump', [kit.bump], () => {
    if (kit.bump === 'us') {
      const seg = (p, s, a, b) => { const c = new T.CatmullRomCurve3(p.map(q => new T.Vector3(q[0], 0, q[1])), false, 'centripetal').getPoints(240); return c.filter(q => q.z * s > a && q.z * s < b).map(q => [q.x, q.z]); };
      add('kbf', G, 'Predný nárazník hranatý', 'Vysunutý nárazník amerického typu ako na tvojej fotke.', [1.0, -.15, 0], ['black', sweep(bpF, pr(-.06, .035, .365, .525)), sweep(bpF, pr(-.06, .045, .505, .53, .008)), 'white', box(.008, .15, .30, [2.078, .44, 0], 0, .003), 'amber', [-1, 1].map(s => sweep(seg(bpF, s, .575, .735), pr(.02, .041, .40, .485, .004)))]);
      add('kbr', G, 'Zadný nárazník hranatý', 'Zodpovedá prednému, s krytmi koncov.', [-1.05, -.15, 0], ['black', sweep(bpR, pr(-.06, .035, .375, .53)), sweep(bpR, pr(-.06, .045, .51, .535, .008))]);
      both((s, k) => add('kmark' + k, G, 'Bočné obrysové svetlá ' + (s < 0 ? 'ľavé' : 'pravé'), 'Okrúhle svetlá na blatníkoch, vpredu jantárové, vzadu červené.', [0, 0, s * 1.0], [['amber', 1.725, .46], ['red', -1.80, .64]].flatMap(([m, x, y]) => { const z = side(x, y); return [m, rod([x, y, s * (z - .01)], [x, y, s * (z + .014)], .043, .038, 28), 'black', ring(.043, .005, [x, y, s * (z + .004)], 'z', 28)]; })));
    }
    if (kit.bump === 'steel') {
      const pl = (p, m) => sweep(p, m);
      add('kbf', G, 'Predný oceľový nárazník', 'Skrátený lomený profil, ktorý nechá voľné kolesá a zväčší nábehový uhol.', [1.0, -.1, 0], ['black', pl([[1.79, -.78], [1.93, -.66], [2.03, -.40], [2.05, 0], [2.03, .40], [1.93, .66], [1.79, .78]], pr(-.07, .0, .375, .525, .02)), box(.012, .13, .52, [2.045, .44, 0], 0, .004), [-1, 1].map(s => box(.22, .07, .012, [1.90, .43, s * .36], 0, .003)), 'amber', [-1, 1].map(s => rod([1.985, .45, s * .56], [2.012, .45, s * .565], .032, .03, 24)), 'steel', [-1, 1].flatMap(s => [.40, .48].map(y => rod([2.05, y, s * .235], [2.058, y, s * .235], .009, .009, 6)))]);
      add('winch', G, 'Navijak', 'Elektrický navijak v nárazníku s otvorom na lano. Predstavuje bežný typ s ťahom okolo 3 t.', [1.35, .05, 0], ['black', rod([1.96, .445, -.20], [1.96, .445, -.10], .045), rod([1.96, .445, .10], [1.96, .445, .20], .045), 'gold', rod([1.96, .445, -.10], [1.96, .445, .10], .036), range(-.09, .09, 14).map(z => ring(.037, .005, [1.96, .445, z], 'z', 20)), 'alu', box(.02, .06, .17, [2.06, .445, 0], 0, .012), 'red', ring(.022, .007, [2.085, .425, 0], 'z', 20)]);
      add('kbr', G, 'Zadný oceľový nárazník', 'Skrátený profil s odchodovým uhlom väčším než pri sériovom nárazníku.', [-1.05, -.1, 0], ['black', pl([[-1.95, .79], [-2.07, .72], [-2.12, .45], [-2.13, 0], [-2.12, -.45], [-2.07, -.72], [-1.95, -.79]], pr(-.07, 0, .39, .52, .02)), 'red', [-1, 1].map(s => box(.008, .03, .12, [-2.128, .455, s * .42], [0, s * .1, 0], .003))]);
    }
  });

  sec('k_front', [kit.bull, kit.lamps, kit.bump], () => {
    const y0 = .52, x0 = kit.bump === 'eu' ? 2.0 : 2.01;
    if (kit.bull !== 'no') add('bull', G, kit.bull === 'hoop' ? 'Predný ochranný oblúk' : 'Predný ochranný rám', 'Rúrkový rám priskrutkovaný k nárazníku, nesie prídavné svetlá.', [.9, .35, 0], ['black',
      kit.bull === 'hoop' ? tube([[x0 - .03, y0, -.57], [x0, y0 + .10, -.49], [x0 + .005, y0 + .215, -.33], [x0 + .01, y0 + .245, -.12], [x0 + .01, y0 + .245, .12], [x0 + .005, y0 + .215, .33], [x0, y0 + .10, .49], [x0 - .03, y0, .57]], .0165, 90)
        : [tube([[x0 + .02, .33, -.44], [x0 + .055, .42, -.45], [x0 + .055, .72, -.43], [x0 + .05, .80, -.34], [x0 + .05, .815, 0], [x0 + .05, .80, .34], [x0 + .055, .72, .43], [x0 + .055, .42, .45], [x0 + .02, .33, .44]], .021, 120), rod([x0 + .055, .67, -.435], [x0 + .055, .67, .435], .016), [-.2, .2].map(z => rod([x0 + .055, .53, z], [x0 + .052, .808, z], .014)), [-1, 1].map(s => tube([[x0 + .055, .69, s * .43], [x0, .69, s * .60], [x0 - .13, .67, s * .74], [x0 - .15, .52, s * .755]], .016, 40))],
      box(.03, .012, .95, [x0 - .02, y0 + .012, 0], 0, .003)]);
    const x = x0 + (kit.bull === 'full' ? .115 : .045);
    if (kit.lamps === 'y3') add('auxl', G, 'Tri jantárové svetlá', 'Okrúhle diaľkové svetlá za ochranným oblúkom.', [1.15, .45, 0], [-.245, 0, .245].flatMap(z => lampF(x, y0 + .115, z, .082, 'beamy')));
    if (kit.lamps === 'w4') add('auxl', G, 'Štyri diaľkové svetlá', 'Veľké rally svetlá, vonkajší pár svieti do strán.', [1.15, .45, 0], [-.36, -.125, .125, .36].flatMap((z, i) => lampF(x - (i % 3 ? 0 : .015), y0 + .12, z, .098, i % 3 ? 'beamw' : 'beamy')));
  });

  sec('k_under', [kit.skid, has('rguard'), has('sliders'), has('hooks'), kit.bump], () => {
    if (kit.skid !== 'no') { const al = kit.skid === 'alu', m = al ? 'alu' : 'steel', th = al ? .006 : .004, o = [[1.835, .315], [1.755, .178], [1.67, .150], [.80, .150], [.70, .180]], inn = o.map(([a, b], i) => [a - (i < 2 ? th : 0), b + th]).reverse();
      add('skid', G, 'Kryt motora a prevodky riadenia', (al ? 'Hliníkový plech 6 mm' : 'Oceľový plech 4 mm') + ', výpočtom z modelu približne ' + (al ? '15' : '28') + ' kg. Chráni olejovú vaňu, chladič a riadenie.', [.15, -.55, 0], [m, exZ([...o, ...inn], -.37, .37, .0), [-1, 1].map(s => box(.86, .035, th, [1.235, .167, s * .37], [s * .3, 0, 0], .002)), range(-.24, .24, 3).map(z => box(.80, .010, .022, [1.235, .147, z], 0, .004)), 'black', range(.90, 1.55, 5).flatMap(x => [-.16, 0, .16].map(z => box(.075, .003, .05, [x, .1492, z], 0, .001))), 'steel', [.83, 1.62].flatMap(x => [-.33, -.11, .11, .33].map(z => rod([x, .144, z], [x, .151, z], .012, .012, 6)))]); }
    if (has('rguard')) add('rguard', G, 'Kryt nádrže a prevodovky', 'Hliníkový plech pod zadnou časťou.', [-.2, -.5, 0], ['alu', exZ([[-.98, .175], [-1.08, .148], [-1.72, .148], [-1.98, .28], [-1.98, .286], [-1.72, .154], [-1.08, .154], [-.98, .181]], -.40, .19, 0), range(-.30, .10, 2).map(z => box(.60, .010, .022, [-1.40, .146, z], 0, .004)), 'steel', [-1.12, -1.68].flatMap(x => [-.36, .15].map(z => rod([x, .142, z], [x, .15, z], .012, .012, 6)))]);
    if (has('sliders')) both((s, k) => add('slider' + k, G, 'Ochrana prahu ' + (s < 0 ? 'ľavá' : 'pravá'), 'Oceľová rúra pozdĺž prahu, ochráni bok pri dosadnutí na kameň.', [0, -.35, s * .8], ['black', tube([[.72, .215, s * .70], [.66, .185, s * .815], [.55, .18, s * .845], [-.55, .18, s * .845], [-.68, .185, s * .815], [-.74, .215, s * .70]], .024, 90), [-.4, 0, .4].map(x => rod([x, .185, s * .83], [x, .225, s * .66], .016)), 'alu', box(.9, .006, .06, [0, .206, s * .835], 0, .002)]));
    if (has('hooks')) add('hooks', G, 'Vyprošťovacie oká', 'Dve oká vpredu a dve vzadu, viditeľne červené.', [.2, -.4, 0], ['red', [-1, 1].flatMap(s => [ring(.032, .009, [1.985, .335, s * .36], 'z', 24), box(.09, .035, .016, [1.92, .345, s * .36], 0, .004), ring(.032, .009, [-2.10, .355, s * .36], 'z', 24), box(.09, .035, .016, [-2.04, .365, s * .36], 0, .004)])]);
  });

  sec('k_arch', [kit.flare, ASC, par.flare, kit.tyre, par.ride, has('flaps')], () => {
    if (kit.flare !== 'no') { const w = kit.flare === 'wide' ? .062 : .026, h = kit.flare === 'wide' ? .062 : .035;
      both((s, k) => [['F', ARCHF, 1.2, 'Predný'], ['R', ARCHR, -1.2, 'Zadný']].forEach(([q, A, cx, n]) => {
        const a = arch(A, cx, -.004), b = arch(A, cx, h), pos = [], quad = (...v) => { [0, 1, 2, 0, 2, 3].forEach(i => pos.push(...v[i])); }, f = (p, o) => [p[0], p[1], s * (Math.max(side(p[0], p[1]), 0) + o)];
        for (let i = 0; i < a.length - 1; i++) { const m = (i, t) => { const p = [lerp(a[i][0], b[i][0], t), lerp(a[i][1], b[i][1], t)]; return p; }, prof_ = [[0, -.02], [0, w * .92], [.12, w], [.55, w * .82], [.92, .012], [1, .002]]; for (let j = 0; j < prof_.length - 1; j++) quad(f(m(i, prof_[j][0]), prof_[j][1]), f(m(i + 1, prof_[j][0]), prof_[j][1]), f(m(i + 1, prof_[j + 1][0]), prof_[j + 1][1]), f(m(i, prof_[j + 1][0]), prof_[j + 1][1])); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        add('flare' + q + k, G, n + ' lem blatníka ' + (s < 0 ? 'ľavý' : 'pravý'), 'Rozširuje blatník nad širšou pneumatikou. Podbeh je v modeli zväčšený podľa obutia.', [cx > 0 ? .2 : -.2, .05, s * 1.15], ['black', g, ...(kit.flare === 'wide' ? ['steel', range(2, 38, 9).map(i => { const p = b[Math.round(i)], c = a[Math.round(i)], m = [lerp(c[0], p[0], .86), lerp(c[1], p[1], .86)], z = side(...m); return rod([...m, s * (z + .012)], [...m, s * (z + .028)], .009, .006, 10); })] : [])]);
      })); }
    if (has('flaps')) both((s, k) => add('flap' + k, G, 'Zásterky ' + (s < 0 ? 'vľavo' : 'vpravo'), 'Gumové zásterky za kolesami chránia karosériu pred kameňmi.', [-.1, -.3, s * .7], ['red', [[1.2, .13], [-1.2, .15]].map(([cx, up]) => { const y1 = .27, y0 = Math.max(YW - RO + .09, .02), x = cx - .37 * ASC - .02; return box(.006, y1 - y0, .25, [x, (y1 + y0) / 2, s * .70], [0, 0, 0], .002); })]));
  });

  const RT = z => top_(-.4, z), by = 1.362;
  sec('k_roof', [kit.rack, kit.rlight, kit.on.filter(k => LOAD[k]), kit.tyre, kit.rim], () => {
    const xa = .03, xb = -1.03, zz = .56, R = kit.rack !== 'no';
    if (R) { const loop = (y, dx = 0, dz = 0, r = .012, fy = 0) => { const p = [[xa + dx, y + fy, -zz - dz + .08], [xa + dx, y + fy, zz + dz - .08], [xa + dx - .08, y, zz + dz], [xb - dx + .08, y, zz + dz], [xb - dx, y, zz + dz - .08], [xb - dx, y, -zz - dz + .08], [xb - dx + .08, y, -zz - dz], [xa + dx - .08, y, -zz - dz]]; return tube(p, r, 120, true); };
      const g = ['black', loop(by), range(xb + .06, xa - .06, 8).map(x => rod([x, by, -zz], [x, by, zz], .007)), [-.28, 0, .28].map(z => rod([xb, by - .008, z], [xa, by - .008, z], .007))];
      if (kit.rack === 'basket') g.push(loop(by + .105, .02, .02, .011), range(xb + .08, xa - .08, 9).flatMap(x => [-1, 1].map(s => rod([x, by, s * zz], [x, by + .105, s * (zz + .02)], .005))), range(-zz + .1, zz - .1, 8).flatMap(z => [rod([xa, by, z], [xa + .02, by + .105, z], .005), rod([xb, by, z], [xb - .02, by + .105, z], .005)]), [-1, 1].map(s => rod([xb + .05, by + .052, s * (zz + .01)], [xa - .05, by + .052, s * (zz + .01)], .004)));
      [-.13, -.88].forEach(x => { g.push(box(.05, .022, 1.10, [x, by - .026, 0], 0, .008)); [-1, 1].forEach(s => { const z = .555, y = top_(x, z); g.push(rod([x, y - .004, s * z], [x, by - .02, s * z], .022, .015, 14), box(.09, .014, .05, [x, y + .004, s * (z + .005)], [s * .5, 0, 0], .005)); }); });
      add('rrack', G, kit.rack === 'basket' ? 'Strešný kôš' : 'Plochý strešný nosič', 'Rúrkový nosič na štyroch pätkách.', [0, .95, 0], g); }
    const ly = R ? by + .05 : top_(-.06, 0) + .045, lx = R ? xa + .055 : -.03;
    if (kit.rlight === 'led') add('rlight', G, 'LED rampa', 'Svetelná rampa nad čelným sklom.', [.35, 1.1, 0], ['black', box(.065, .075, 1.02, [lx, ly, 0], 0, .012), range(-.46, .46, 22).map(z => box(.02, .078, .006, [lx - .035, ly, z], 0, .002)), [-1, 1].map(s => rod([lx, ly, s * .515], [lx - .02, ly - .06, s * .515], .01)), 'beamw', box(.006, .05, .97, [lx + .034, ly, 0], 0, .002), 'chrome', range(-.44, .44, 19).map(z => box(.003, .05, .003, [lx + .038, ly, z], 0, .001))]);
    if (kit.rlight === 'r4') add('rlight', G, 'Štyri strešné svetlá', 'Okrúhle diaľkové svetlá nad čelným sklom.', [.35, 1.1, 0], [-.39, -.13, .13, .39].flatMap(z => lampF(lx + .03, ly + .045, z, .082, 'beamw')));
    if (!R) return; const f = by + .012;
    if (has('spare')) { const at = [-.375, f + TY.w / 2, -.165]; add('rspare', G, 'Rezerva na streche', 'Plnohodnotné koleso rovnakého rozmeru, ' + TY.n + '.', [0, 1.35, 0], [...wheelGeo(TY, kit.rim, 1, 1, [0, 0, 0]).map(q => typeof q === 'string' ? q : q.rotateX(-PI / 2).translate(...at)), 'orange', box(.75, .004, .04, [at[0], f + TY.w + .012, at[2]], 0, .001)], { c: at }); }
    if (has('cans')) add('cans', G, 'Kanistre', 'Dva kanistre po 20 l.', [.1, 1.3, .35], [[-.20, .385], [-.60, .385]].flatMap(([x, z]) => ['olive', box(.345, .165, .47 * .72, [x, f + .083, z], 0, .025), box(.25, .012, .20, [x, f + .168, z], 0, .005), 'black', rod([x + .10, f + .09, z - .17], [x + .10, f + .09, z - .20], .024), 'steel', box(.36, .006, .03, [x, f + .172, z + .06], 0, .001)]));
    if (has('plates')) add('plates', G, 'Vyprošťovacie platne', 'Dvojica platní na vyslobodenie z piesku, upevnená na boku koša.', [0, 1.15, .8], ['orange', [0, .024].map(o => { const q = new T.Shape([[-.52, -.13], [.52, -.13], [.55, -.09], [.55, .09], [.52, .13], [-.52, .13], [-.55, .09], [-.55, -.09]].map(p => new T.Vector2(...p))); range(-.44, .44, 10).forEach(x => [-.06, .06].forEach(y => q.holes.push(new T.Path().absarc(x, y, .022, 0, 2 * PI, true)))); return new T.ExtrudeGeometry(q, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, curveSegments: 6 }).translate(-.5, f + .07, zz + .045 + o); })]);
    if (has('box')) add('tbox', G, 'Box na náradie', 'Hliníkový box v zadnej časti nosiča.', [-.35, 1.3, 0], ['alu', box(.24, .19, .72, [-.90, f + .096, -.10], 0, .012), box(.25, .03, .73, [-.90, f + .185, -.10], 0, .008), 'black', [-.32, .12].map(z => box(.012, .04, .03, [-1.022, f + .165, z], 0, .004))]);
    if (has('shovel')) add('shovel', G, 'Lopata', 'Upevnená na ľavom boku nosiča.', [0, 1.15, -.8], ['wood', rod([-.95, f + .06, -zz - .045], [-.25, f + .06, -zz - .045], .015), 'steel', box(.26, .19, .012, [-.10, f + .06, -zz - .045], 0, .005), rod([-.28, f + .06, -zz - .045], [-.20, f + .06, -zz - .045], .02, .03)]);
  });

  sec('k_body', [has('snork'), has('vents'), has('strip'), kit.spoil, kit.livery, kit.num ? 1 : 0, par.flare], () => {
    if (has('snork')) add('snork', G, 'Šnorchel', 'Nasáva vzduch nad strechou, kde je menej prachu. Vedený po ľavom stĺpiku, na strane vzduchového filtra.', [.25, .6, -.9], ['black', tube([[.86, .70, -(side(.86, .70) + .005)], [.74, .765, -(side(.74, .765) + .035)], [.53, .855, -(side(.53, .85) + .035)], [.36, .945, -(side(.36, .945) + .04)], [.10, 1.145, -(side(.10, 1.145) + .04)], [.02, 1.22, -(side(.02, 1.21) + .045)], [.01, 1.32, -(side(.02, 1.21) + .045)]], .031, 90), box(.13, .10, .10, [.035, 1.36, -(side(.02, 1.21) + .045)], 0, .03), 'steel', range(-.03, .03, 4).map(y => box(.004, .006, .075, [.101, 1.36 + y, -(side(.02, 1.21) + .045)], 0, .001))]);
    if (has('vents')) add('vents', G, 'Vetranie kapoty', 'Prieduchy odvádzajú horúci vzduch od chladiča a motora.', [.6, 1.2, 0], ['black', [-1, 1].map(s => panel(SURF.top, [[1.06, s * .12], [1.36, s * .12], [1.36, s * .33], [1.06, s * .33]], { off: .003, t: .006 })), 'steel', [-1, 1].flatMap(s => range(1.09, 1.33, 6).map(x => box(.032, .004, .18, [x, top_(x, .225) + .013, s * .225], [0, 0, -.42], .001)))], { hinge: 'hood' });
    if (has('strip')) both((s, k) => add('strip' + k, 'trim', 'Bočná lišta ' + (s < 0 ? 'ľavá' : 'pravá'), 'Ochranná lišta v najširšom mieste karosérie.', [0, 0, s * 1.35], ['black', panel(SURF.side(s), [[-.63, .517], [.45, .517], [.45, .54], [-.63, .54]], { off: .008, t: .008 })], { hinge: 'door' + k }));
    /* úzka lišta pokračuje po blatníkoch až k nárazníkom */
    if (has('strip')) both((s, k) => { const af = arch(ARCHF, 1.2), ar = arch(ARCHR, -1.2), at = (A, d) => A.filter(p => Math.abs(p[1] - .528) < .05).reduce((q, p) => d * p[0] > d * q ? p[0] : q, -9 * d), seg = (a, b) => panel(SURF.side(s), [[a, .519], [b, .519], [b, .538], [a, .538]], { off: .007, t: .007 }); add('stripb' + k, 'trim', 'Lišta na blatníkoch ' + (s < 0 ? 'ľavá' : 'pravá'), 'Úzka čierna lišta medzi podbehmi, dverami a nárazníkom.', [0, 0, s * 1.2], ['black', seg(-1.915, at(ar, -1) - .012), seg(at(ar, 1) + .012, -.70), seg(.53, at(af, -1) - .012), seg(at(af, 1) + .012, 1.703)]); });
    if (kit.spoil === 'lip') add('lip', G, 'Gumová hrana na zadnom skle', 'Nízky spojler na spodnej hrane skla.', [-.75, 1.05, 0], ['black', sweep([.665, .60, .42, .22, 0, -.22, -.42, -.60, -.665].map(z => [tail(z, .9) + .022, z]), [[-.05, .905], [.02, .902], [.095, .938], [.10, .948], [.03, .926], [-.05, .922]])], { hinge: 'hatch' });
    if (kit.livery === 'stripes') both((s, k) => { const S = SURF.side(s), edge = L => { const p = L.map(q => D(...q)); return y => { for (let i = 0; i < p.length - 1; i++) if (y <= p[i][1] && y >= p[i + 1][1]) return lerp(p[i][0], p[i + 1][0], (p[i][1] - y) / (p[i][1] - p[i + 1][1])); return p[p.length - 1][0]; }; }, fe = edge([[1562, 302], [1590, 330], [1610, 400], [1622, 480]]), re = edge([[928, 92], [941, 200], [952, 300], [947, 370], [958, 470]]);
      const band = (a, b) => ['s1', 's2', 's3'].flatMap((m, i) => { const Y = (x, o) => belt(x) - .018 - i * .024 - .03 * sm((.6 - x) / 2.2) - o, X = (e, o) => { if (typeof e !== 'function') return e; let x = 0; for (let k = 0; k < 12; k++) x = e(Y(x, o)); return x; }, r = [0, .021].map(o => range(X(a, o), X(b, o), 26).map(x => [x, Y(x, o)])); return [m, panel(S, [...r[0], ...r[1].reverse()], { off: .0025, t: 0, L: .06 })]; });
      add('sF' + k, G, 'Pruhy na prednom blatníku ' + (s < 0 ? 'vľavo' : 'vpravo'), 'Samolepiaci polep.', [.35, .05, s * .84], band(y => fe(y) + .007, 1.70)); add('sD' + k, G, 'Pruhy na dverách ' + (s < 0 ? 'vľavo' : 'vpravo'), 'Samolepiaci polep.', [0, .05, s * 1.19], band(y => re(y), y => fe(y)), { hinge: 'door' + k }); add('sR' + k, G, 'Pruhy na bočnici ' + (s < 0 ? 'vľavo' : 'vpravo'), 'Samolepiaci polep.', [-.4, .05, s * .84], band(-1.945, y => re(y) - .006)); });
    if (kit.num) { both((s, k) => { const c = [-.10, .515], r = .165; add('num' + k, G, 'Štartové číslo ' + (s < 0 ? 'vľavo' : 'vpravo'), 'Číslo zmeníš v karte Výbava.', [0, .05, s * 1.21], ['num', panel(SURF.side(s), range(0, 2 * PI, 40).slice(0, 40).map(a => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]), { off: .004, t: 0, uv: p => [.5 + (p.x - c[0]) / 2 / r * s, .5 + (p.y - c[1]) / 2 / r] })], { hinge: 'door' + k }); });
      add('numH', G, 'Štartové číslo na kapote', 'Číslo zmeníš v karte Výbava.', [.5, 1.06, 0], ['num', panel(SURF.top, range(0, 2 * PI, 40).slice(0, 40).map(a => [.82 + Math.cos(a) * .165, Math.sin(a) * .165]), { off: .004, t: 0, uv: p => [.5 - p.z / .33, .5 - (p.x - .82) / .33] })], { hinge: 'hood' }); }
  });

  sec('k_in', [kit.seats, kit.on.filter(k => ['cage', 'nav', 'xtank', 'ext'].includes(k))], () => {
    if (kit.seats === 'bucket') [[-.37, 'L', 'vodiča'], [.37, 'R', 'spolujazdca']].forEach(([z, k, n]) => add('seat' + k, 'inter', 'Škrupinové sedadlo ' + n, 'Sedadlo s bočným vedením a šesťbodovými pásmi.', [-.1, .55, z * .35], ['fabric', box(.44, .07, .33, [-.32, .345, z], [0, 0, .16], .03), box(.07, .70, .33, [-.625, .70, z], [0, 0, .28], .03), 'black', [-1, 1].map(s => [box(.46, .15, .035, [-.33, .38, z + s * .195], [0, 0, .16], .017), box(.17, .52, .035, [-.585, .63, z + s * .20], [0, 0, .28], .017), box(.13, .17, .03, [-.69, 1.02, z + s * .15], [0, 0, .28], .015)]), box(.03, .80, .40, [-.665, .70, z], [0, 0, .28], .015), box(.46, .05, .30, [-.33, .27, z], 0, .01), 'red', [-1, 1].map(s => [tube([[-.66, .95, z + s * .07], [-.60, .86, z + s * .075], [-.53, .62, z + s * .07], [-.47, .45, z + s * .025]], .011, 30), tube([[-.45, .37, z + s * .17], [-.43, .43, z + s * .10], [-.45, .45, z + s * .02]], .011, 20)]), 'steel', rod([-.47, .45, z], [-.455, .455, z], .024)]));
    if (has('cage')) add('cage', 'inter', 'Bezpečnostný rám', 'Hlavný oblúk za sedadlami, bočné rúry, vzpery a kríž vo dverách. Schéma, nie homologovaná konštrukcia.', [0, .85, 0], ['cage', tube([[-.76, .24, -.60], [-.76, .80, -.63], [-.75, 1.07, -.545], [-.74, 1.145, -.42], [-.74, 1.155, 0], [-.74, 1.145, .42], [-.75, 1.07, .545], [-.76, .80, .63], [-.76, .24, .60]], .021, 120), [-1, 1].map(s => [tube([[-.74, 1.13, s * .47], [-.35, 1.16, s * .50], [-.07, 1.125, s * .515], [.18, .985, s * .56], [.40, .80, s * .625], [.45, .55, s * .64], [.45, .24, s * .62]], .020, 90), rod([-.74, 1.10, s * .50], [-1.45, .60, s * .44], .019), rod([-.76, .72, s * .645], [.45, .34, s * .645], .018), rod([-.76, .34, s * .645], [.45, .66, s * .645], .018)]), rod([-.07, 1.13, -.51], [-.07, 1.13, .51], .019), rod([-.76, .32, -.60], [-.745, 1.12, .49], .019), rod([-.76, .78, -.62], [-.76, .78, .62], .019)]);
    if (has('nav')) add('nav', 'inter', 'Navigácia a roadbook', 'Čítačka roadbooku, tripmaster a displej GPS pred spolujazdcom.', [.15, .9, .2], ['black', box(.05, .15, .25, [.215, .87, .40], [0, 0, -.25], .012), box(.04, .07, .12, [.20, .855, .18], [0, 0, -.25], .01), box(.04, .09, .14, [.20, .86, .02], [0, 0, -.25], .01), [.40, .18, .02].map(z => rod([.23, .85, z], [.27, .79, z], .01)), 'white', box(.004, .11, .19, [.189, .877, .40], [0, 0, -.25], .002), 'beamy', box(.004, .035, .09, [.179, .861, .18], [0, 0, -.25], .002), 'beamb', box(.004, .065, .11, [.179, .866, .02], [0, 0, -.25], .002), 'red', [-1, 1].map(s => rod([.205, .87, .40 + s * .125], [.205, .87, .40 + s * .14], .014))]);
    if (has('xtank')) add('xtank', 'inter', 'Prídavná palivová nádrž', 'Hliníková nádrž za sedadlami. Rozmer v modeli zodpovedá objemu približne 80 l.', [-.4, .7, 0], ['alu', box(.32, .32, .80, [-1.12, .73, 0], 0, .02), [-.2, .2].map(z => box(.325, .325, .02, [-1.12, .73, z], 0, .004)), 'black', rod([-1.12, .89, .28], [-1.12, .915, .28], .035), 'orange', [-.32, .32].map(z => box(.335, .335, .03, [-1.12, .73, z], 0, .004))]);
    if (has('ext')) add('ext', 'inter', 'Hasiaci prístroj', 'V dosahu posádky pred sedadlom spolujazdca.', [.1, .5, .3], ['red', rod([.06, .285, .22], [.06, .285, .50], .05, .05, 28), ball(.05, [.06, .285, .50], [1, 1, .6]), ball(.05, [.06, .285, .22], [1, 1, .6]), 'black', rod([.06, .285, .19], [.06, .285, .16], .016), box(.03, .012, .09, [.06, .305, .14], 0, .004), 'steel', [.29, .43].map(z => ring(.052, .004, [.06, .285, z], 'z', 28))]);
  });
}
/* rozmery odvodené z modelu */
/* jazdné vlastnosti zostavy. Hmotnosti a priľnavosť na piesku sú odhad, nie merané údaje */
const GRIP = { std: [.60, 1.0, 'cestné'], at: [.72, .72, 'terénne'], mt: [.80, .78, 'blatové'] };
const KG = { tyre: { at: 20, mt: 28 }, rim: { steel: 10, bead: 16 }, flare: { slim: 2, wide: 4 }, skid: { alu: 9, steel: 16 }, bump: { us: 6, steel: 38 }, bull: { hoop: 9, full: 16 }, lamps: { y3: 4, w4: 7 }, rack: { basket: 18, flat: 22 }, rlight: { led: 3, r4: 5 }, seats: { bucket: -6 }, on: { sliders: 22, rguard: 10, flaps: 2, hooks: 3, snork: 3, strip: 1, cage: 38, nav: 3, xtank: 35, ext: 4, spare: 24, cans: 36, plates: 8, box: 18, shovel: 2 } };
function dyn(kit) {
  let m = 1080 + 80, top = 0; for (const k in KG) if (k === 'on') kit.on.forEach(q => { const w = KG.on[q] || 0; m += w; if (LOAD[q] && kit.rack !== 'no') top += w; }); else { const w = KG[k][kit[k]] || 0; m += w; if (k === 'rack' || k === 'rlight') top += w; }
  const [mu, roll, n] = GRIP[kit.tyre]; return { m, mu, roll, n, cg: .25 + (top * 1.35 + (+kit.susp / 1000) * m) / m };
}
function specs(par, kit) {
  const TY = TYRES[kit.tyre], yw = .307 + par.ride, g = yw - TY.r, sk = kit.skid !== 'no', d = (cx, px, py) => { const a = Math.abs(px - cx), b = py - yw, l = Math.hypot(a, b); return (Math.asin(Math.min(1, TY.r / l)) + Math.asin(b / l)) * 180 / PI; };
  const P = sk ? [[1.755, .178], [1.835, .315]] : [[1.752, .19]], Q = [kit.bump === 'eu' ? [-2.155, .385] : kit.bump === 'us' ? [-2.2, .375] : [-2.13, .39], [-1.98, .28]];
  if (kit.bump !== 'steel') P.push([2.03, .36]); else P.push([2.05, .375]);
  const top = kit.rack === 'no' ? (kit.rlight === 'no' ? 1.27 : 1.40) : kit.on.includes('spare') ? 1.374 + TY.w + .014 : kit.rack === 'basket' ? 1.48 : 1.374;
  return { g, clear: (sk ? .144 : .178) - g, app: Math.min(...P.map(p => d(1.2, ...p))), dep: Math.min(...Q.map(p => d(-1.2, ...p))), h: top - g, dia: TY.r * 2 };
}
