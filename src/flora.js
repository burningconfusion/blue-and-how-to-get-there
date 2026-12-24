/* Everything that grows. Sixteen plants Near can sow, the trees, the undergrowth, and what they all do.

   1 tools for drawing leaves    2 the sixteen    3 trees    4 undergrowth
   5 where the wild things are   6 sowing and growing         7 what plants do

   Flowers are drawn larger than life, or they would be lost in the grass.
   Planted flowers have a yellow eye. Wild ones have a white one. That is how you can see where Near has been. */
(() => {
  const { sin, cos, abs, min, max, floor, hypot, exp, sqrt, PI } = Math, TAU = B.TAU, S = B.smooth, clamp = B.clamp, lerp = B.lerp, mix = B.mixc, C = B.rgb, noise = B.noise;
  const YELLOW = '#f2b632', PALE = '#f6faff';

  /* ---------- 1. tools for drawing leaves ---------- */
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const path = (n, f) => seq(n + 1).map(i => f(i / n));
  const col = c => typeof c === 'function' ? c : () => c;
  /* one triangle with a colour at each corner */
  let LO = 0;                                                                                       // 1 while drawing the far-off version of a flower
  const few = (n, m) => seq(LO ? m : n);
  const PETAL = .30;                                                                                // petals hold a little light of their own: blue flowers do, at dusk
  const tri = (g, a, b, c, ca, cb, cc, na, nb, nc) => { const k = [C(ca), C(cb || ca), C(cc || ca)], e = g.e; let i = 0; if (g.pv && e < PETAL) g.e = max(e, g.soft || PETAL); g.cf = () => k[i++ % 3]; g.tri(a, b, c, na, nb, nc); g.cf = null; g.e = e; };
  const two = (g, a, b, c, ca, cb, cc, na, nb, nc) => { tri(g, a, b, c, ca, cb, cc, na, nb, nc); tri(g, a, c, b, ca, cc, cb, na, nc, nb); };
  /* a flat strip along pts, seen from both sides. w and c may change along it (t 0..1) */
  const ribbon = (g, pts, w, c, side) => {
    if (LO) { if (pts.length < 3) return; pts = [pts[0], pts[pts.length >> 1], pts[pts.length - 1]]; }
    const n = pts.length - 1, a = pts[0], b = pts[n], W = typeof w === 'function' ? w : () => w, K = col(c);
    if (!side) { const dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz); side = l > .004 ? [dz / l, 0, -dx / l] : [1, 0, 0]; }
    const off = (p, r) => [p[0] + side[0] * r, p[1] + side[1] * r, p[2] + side[2] * r];
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, r = W(t), s = W(u), k = K(t), m = K(u), A = off(pts[i], -r), D = off(pts[i], r), E = off(pts[i + 1], s), F = off(pts[i + 1], -s); if (r > 0) two(g, A, D, E, k, k, m); if (s > 0) two(g, A, E, F, k, m, m); }
  };
  /* a strap leaf: out from the origin at angle a, up and then over */
  const strap = (g, a, out, up, droop, w, c, n = 3, at = [0, 0, 0]) => ribbon(g, path(n, t => [at[0] + sin(a) * out * t, at[1] + up * t - droop * t * t, at[2] + cos(a) * out * t]), t => w * (t > .98 ? 0 : t < .02 ? .55 : 1 - t * .35), c);
  /* a broad leaf with a fold down the middle: four triangles a side, or two if it is plain */
  const broad = (g, a, p, len, w, rise, c0, c1, fold = .12, tip = -.1) => {
    const s = sin(a), c = cos(a), at = (u, v, y) => [p[0] + s * v + c * u, p[1] + y, p[2] + c * v - s * u], O = at(0, 0, 0), m = at(0, len * .5, rise), L = at(-w, len * .42, rise + fold * len), R = at(w, len * .42, rise + fold * len), T = at(0, len, rise + tip * len);
    if (LO) { two(g, O, R, T, c0, c1, c1); two(g, O, T, L, c0, c1, c1); return; }
    two(g, O, R, m, c0, c1, c0); two(g, O, m, L, c0, c0, c1); two(g, m, R, T, c0, c1, c1); two(g, m, T, L, c0, c1, c1);
  };
  /* point +y along d, at p */
  const aim = (g, p, d, fn, roll = 0) => { const l = hypot(...d) || 1; g.push().move(...p).rotY(Math.atan2(d[0], d[2])).rotX(Math.acos(clamp(d[1] / l, -1, 1))).rotY(roll); fn(g); g.pop(); };
  /* n petals round the origin, facing +y. r long, w half as wide; rise: how far the tip lifts; tw: half width of the tip; mid: where it is widest */
  const petals = (g, n, r, w, o = {}) => {
    const { rise = .1, mid = .58, belly = rise * .3, tw = 0, c0 = '#ffffff', c1 = c0, back = true, turn = 0, r0 = 0 } = o, cm = o.cm || mix(c0, c1, .7), F = back ? two : tri;
    for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, s = sin(a), c = cos(a), at = (u, v, y) => [s * v + c * u, y, c * v - s * u], O = at(0, r0, 0); if (LO) { F(g, O, at(-w * 1.25, r * .88, rise), at(w * 1.25, r * .88, rise), c0, cm, c1); continue; } const Rr = at(w, r * mid, belly), L = at(-w, r * mid, belly);
      if (tw) { const A = at(tw, r, rise), Q = at(-tw, r, rise); F(g, O, A, Rr, c0, c1, cm); F(g, O, Q, A, c0, c1, c1); F(g, O, L, Q, c0, cm, c1); } else { const T = at(0, r, rise); F(g, O, T, Rr, c0, c1, cm); F(g, O, L, T, c0, cm, c1); } }
  };
  const stem = (g, pts, r, c, seg = 3) => { if (LO) { seg = 3; pts = pts.length > 3 ? [pts[0], pts[pts.length >> 1], pts[pts.length - 1]] : pts; } g.color(c); g.tube(pts, typeof r === 'number' ? t => r * (1 - t * .45) : r, seg); };
  const bend = (a, b, k = .3, n = 3) => path(n, t => { const u = t * t * (3 - 2 * t); return [lerp(a[0], b[0], t * (1 - k) + u * u * k), lerp(a[1], b[1], t), lerp(a[2], b[2], t * (1 - k) + u * u * k)]; });   // starts upright, then goes
  const bud = (g, r, len, c, c1) => { if (LO) { if (len > .06) two(g, [r * 1.3, 0, 0], [0, len, 0], [-r * 1.3, 0, 0], c, c1 || c, c); return; } for (const i of [0, 1, 2]) { const a = i / 3 * TAU, b = (i + 1) / 3 * TAU, p = [sin(a) * r, len * .4, cos(a) * r], q = [sin(b) * r, len * .4, cos(b) * r]; tri(g, [0, 0, 0], q, p, c, c, c); tri(g, p, q, [0, len, 0], c, c, c1 || c); } };
  /* a flat-bottomed cloud of leaves, the way a woodblock carver does a tree. o: seg, zig (spiky rim), lobe (scalloped rim), prof (height at t) */
  const pad = (g, x, y, z, rx, rz, h, o) => {
    const { seg = 14, zig = .16, seed = 1, turn = 0, mid = .58, droop = .1, top, rim, under } = o, prof = o.prof || (t => 1 - t * t), rings = o.rings || [mid, 1], TOP = C(top), RIM = C(rim), UN = C(under);
    const P = (i, t) => { i = (i + seg) % seg; const a = i / seg * TAU + turn, k = (1 + .24 * noise(cos(a) * 1.2 + seed * 3.7, sin(a) * 1.2 + seed * 1.9)) * (1 - (o.lobe ? (i % 3 ? 0 : zig) : (i & 1 ? zig : 0)) * S(.4, 1, t)), r = t * k; return [x + sin(a) * rx * r, y + h * (prof(t) + .10 * noise(a * 1.7 + seed, t * 3)) - droop * h * t * t * (o.lobe ? (i % 3 ? 1 : .2) : (i & 1 ? .3 : 1)), z + cos(a) * rz * r]; };
    const N = (i, t) => { const a = i / seg * TAU + turn, k = t * 1.05 * (o.steep || 1); return [sin(a) * k, 1.02 - t * .55, cos(a) * k]; }, K = t => mix(TOP, RIM, S(.25, 1, t)), O = [x, y + h * (prof(0) + .06), z], U = [x, y + h * (o.belly === undefined ? .22 : o.belly), z];
    for (let i = 0; i < seg; i++) { const r0 = rings[0]; tri(g, O, P(i, r0), P(i + 1, r0), TOP, K(r0), K(r0), [0, 1, 0], N(i, r0), N(i + 1, r0));
      for (let j = 0; j + 1 < rings.length; j++) { const a = rings[j], b = rings[j + 1], A = P(i, a), D = P(i, b), E = P(i + 1, b), F = P(i + 1, a), ka = K(a), kb = K(b); tri(g, A, D, E, ka, kb, kb, N(i, a), N(i, b), N(i + 1, b)); tri(g, A, E, F, ka, kb, ka, N(i, a), N(i + 1, b), N(i + 1, a)); }
      const A = P(i, 1), D = P(i + 1, 1); tri(g, U, D, A, UN, mix(UN, RIM, .35), mix(UN, RIM, .35));
      if (o.fall) { const k = o.fall * (.55 + .75 * abs(noise(i * 1.7 + seed, seed * 2.3))), Z = [lerp(A[0], D[0], .5 + .5 * noise(i * 3.1, seed)) * .94 + x * .06, min(A[1], D[1]) - k, (A[2] + D[2]) / 2 * .94 + z * .06], tip = o.tip || mix(TOP, RIM, .5), na = N(i + .5, 1); two(g, A, Z, D, RIM, tip, RIM, na, na, na); } }
  };
  const bough = (g, a, b, r, c, seg = 5, n = 3, hang = 0) => { g.color(c); g.tube(path(n, t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t * t * .45 + t * .55) - hang * sin(t * PI), lerp(a[2], b[2], t)]), t => r * (1 - t * .62), seg); };
  const along = (pts, t) => { const n = pts.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i; return [0, 1, 2].map(k => lerp(pts[i][k], pts[i + 1][k], f)); };
  /* the place on a trunk a bough to height y should leave from */
  const fork = (pts, y) => { for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const a = pts[i - 1], b = pts[i], f = clamp((y - a[1]) / (b[1] - a[1])); return [0, 1, 2].map(k => lerp(a[k], b[k], f)); } return pts[pts.length - 1]; };

  /* ---------- 2. the sixteen ----------
     Each is (g, eye, q): eye(r, y) puts the eye of the flower at the current origin, facing up; q is chance. Heights in metres. */
  const LEAF = '#2f6fb0', LEAF2 = '#5b9ad0', STEM = '#2b62a6', GREY = '#8fb2d8', DARK = '#142a66';
  const F = {
    /* mounds of small round five-petalled flowers on forked sprays */
    forgetmenot(g, eye, q) {
      g.sway((x, y) => y * 1.1); for (const i of seq(9)) broad(g, i * 2.4, [0, .02, 0], q.range(.22, .34), .055, .1, LEAF, LEAF2, .02);
      for (const i of seq(6)) { const a = i / 6 * TAU + q() * .5, o = q.range(.08, .3), h = q.range(.30, .50) - o * .25, T = [sin(a) * o, h, cos(a) * o]; stem(g, bend([0, .02, 0], T, .5, 2), .012, STEM);
        broad(g, a + 1, along([[0, 0, 0], T], .55), .15, .03, .05, LEAF, LEAF2, .02);
        for (const j of seq(i % 2 ? 2 : 3)) { const b = a + j * 2.2, r = .115, p = [T[0] + sin(b) * r, T[1] + .015 + j * .012, T[2] + cos(b) * r]; g.color('#a9ccf6'); tri(g, T, [p[0] + .008, p[1], p[2]], [p[0], p[1], p[2] + .008], STEM);
          aim(g, p, [sin(b) * .5, 1, cos(b) * .5], () => g.bloom(() => { petals(g, 5, .118, .056, { tw: .036, rise: .008, mid: .6, c0: '#b4caff', cm: '#5a8cf2', c1: '#4a7eec', back: false, turn: j }); eye(.032, .016); }), i); } }
    },
    /* one-sided nodding stem, narrow bells with the rims curled back */
    bluebell(g, eye, q) {
      g.sway((x, y) => y * .85); for (const i of few(6, 4)) strap(g, i * 1.05 + .4, q.range(.32, .5), q.range(.5, .72), q.range(.35, .55), .033, t => mix(LEAF, '#4a8ccc', t));
      const P = path(7, t => [0, .9 * sin(t * 1.75), .36 * t * t * t]); stem(g, P, .02, '#3a62b8', 4);
      for (const i of seq(8)) { if (LO && i % 2) continue; const t = .5 + i * .07, p = along(P, min(1, t)), s = i % 2 ? 1 : -1, L = 1.08 - i * .055, o = [p[0] + s * (.075 - i * .004), p[1] - .01, p[2] + .07];
        ribbon(g, [p, [o[0], o[1] + .02, o[2]], o], .006, '#3a62b8', [0, 1, 0]);
        aim(g, o, [s * -.16, 1, -.22], () => { g.color('#3355c4').lathe(LO ? [[.05 * L, -.12 * L], [0, 0]] : [[.042 * L, -.075 * L], [.036 * L, -.02], [0, 0]], LO ? 4 : 5); g.bloom(() => { g.color('#5574f0', PETAL).lathe(LO ? [[.07 * L, -.17 * L], [.045 * L, 0]] : [[.062 * L, -.16 * L], [.050 * L, -.09 * L], [.040 * L, 0]], LO ? 4 : 6);
          for (const k of few(6, 0)) { const a = (k + .5) / 6 * TAU, b = a - .5, c = a + .5, r = .061 * L, y = -.16 * L; two(g, [sin(b) * r, y, cos(b) * r], [sin(c) * r, y, cos(c) * r], [sin(a) * r * 1.75, y + .035, cos(a) * r * 1.75], '#5c7cf0', '#5c7cf0', '#a9c0ff'); }
          g.push().move(0, -.155 * L, 0).rotX(PI); eye(.022, .035); g.pop(); }); }); }
    },
    /* wiry branching stems; a scaly knob with a ring of toothed trumpets */
    cornflower(g, eye, q) {
      g.sway((x, y) => y * .75); const B0 = [0, .42, 0]; stem(g, [[0, 0, 0], [.01, .2, 0], B0], .02, GREY);
      for (const i of few(9, 4)) strap(g, i * 2.4, q.range(.16, .3), q.range(.2, .34), .12, .017, i % 2 ? GREY : '#6c99cc', 2, [0, i * .045, 0]);
      for (const i of seq(4)) { const a = i * 1.7 + .3, o = [.05, .22, .27, .2][i], h = [1.06, .9, .76, .62][i], T = [sin(a) * o, h, cos(a) * o]; stem(g, bend(B0, T, .5), .014, GREY); strap(g, a + 1.2, .17, .14, .1, .013, GREY, 2, along([B0, T], .4));
        aim(g, T, [sin(a) * .45, 1, cos(a) * .45], () => { g.color('#3f62a8').lathe([[.018, -.02], [.052, .03], [.034, .085]], 5, false);
          g.bloom(() => { g.push().move(0, .075, 0); for (const k of seq(8)) { const b = k / 8 * TAU, s = sin(b), c = cos(b), at = (u, v, y) => [s * v + c * u, y, c * v - s * u], y = .06 + (k % 2) * .035, O = at(0, .02, 0), l = at(-.078, .19, y), r = at(.078, .19, y), x = at(0, .185, y - .012); two(g, O, r, l, '#3a5be0', '#4a7bff', '#4a7bff'); if (LO) continue; two(g, l, x, at(-.046, .262, y + .02), '#4a7bff', '#4a7bff', '#7fa6ff'); two(g, x, r, at(.046, .262, y + .02), '#4a7bff', '#4a7bff', '#7fa6ff'); }
            for (const k of few(5, 0)) { const b = k / 5 * TAU + .3; two(g, [0, 0, 0], [sin(b) * .02 + .012, .08, cos(b) * .02], [sin(b) * .062, .085, cos(b) * .062], '#1c2a86', '#2a37a4', '#4a50d0'); } eye(.024, .06); g.pop(); }); }); }
    },
    /* tall spires, thick with florets, buds at the tip; cut leaves at the foot */
    delphinium(g, eye, q) {
      g.sway((x, y) => S(.2, 2.2, y) * .75);
      for (const i of seq(8)) { const a = i * .785, r = q.range(.3, .46), p = [sin(a) * r * .55, q.range(.16, .5), cos(a) * r * .55]; ribbon(g, [[0, .02, 0], p], .010, STEM); for (const k of [-1, 0, 1]) broad(g, a + k * .75, p, r * (k ? .62 : .8), .05, .02, LEAF, LEAF2, .03, -.16); }
      const spike = (x, z, h, n, lean) => { const top = [x + lean[0], h, z + lean[1]], P = [[x * .3, 0, z * .3], [x, h * .4, z], top]; stem(g, P, .026, STEM, 4);
        for (const i of seq(n)) { const t = i / (n - 1), a = i * 2.4, p = along(P, .40 + (1 - (1 - t) ** 1.25) * .6), r = lerp(.115, .012, t ** 1.2), k = lerp(1.18, .55, t), d = [sin(a), .12 + t * .5, cos(a)], o = [p[0] + sin(a) * r, p[1], p[2] + cos(a) * r];
          if (t > .72) { aim(g, o, [d[0], .9, d[2]], () => bud(g, .036 * k, .11 * k, '#5b7fe0', '#a4c4ff')); continue; }
          ribbon(g, [p, o], .006, STEM, [0, 1, 0]); aim(g, o, d, () => g.bloom(() => { petals(g, 5, .125 * k, .056 * k, { rise: .012, mid: .55, tw: .022 * k, c0: '#2c44cc', cm: i % 3 ? '#4a70f0' : '#6a8cf8', c1: i % 3 ? '#5f8aff' : '#8fabff', back: false, turn: a }); eye(.030 * k, .025); })); } };
      spike(0, 0, 2.1, 32, [.04, .06]); spike(.2, .1, 1.32, 14, [.1, .02]); if (!LO) spike(-.12, -.18, 1.05, 10, [-.07, -.05]);
    },
    /* a fountain of straps, bare scapes, a globe of small trumpets */
    agapanthus(g, eye, q) {
      g.sway((x, y) => y * .42); for (const i of few(13, 8)) strap(g, i * 2.4, q.range(.45, .8), q.range(.6, .95), q.range(.55, .9), .042, t => mix('#2a66ae', '#5fa0d8', t), 4);
      const head = (x, z, h, r, n) => { const T = [x, h, z]; stem(g, bend([x * .2, 0, z * .2], T, .3), .024, '#4a86c8', 4);
        if (LO) n = n * .7 | 0; for (const i of seq(n)) { const y = 1 - 1.55 * (i + .5) / n, a = i * 2.4, k = sqrt(max(0, 1 - y * y)), d = [sin(a) * k, y * .9 + .1, cos(a) * k], e = [x + d[0] * r * .62, h + d[1] * r * .62, z + d[2] * r * .62]; ribbon(g, [T, e], .006, '#4a86c8', abs(y) > .8 ? [1, 0, 0] : [0, 1, 0]);
          aim(g, e, d, () => { bud(g, .022, .085, '#4c78e0', '#7ea6f6'); g.bloom(() => { petals(g, 6, .098, .024, { rise: .125, mid: .7, belly: .085, c0: '#3a5ed6', cm: '#5f8cf4', c1: '#a4c4ff', turn: a, back: true }); g.push().move(0, .07, 0); eye(.020, .03); g.pop(); }); }); } };
      head(.06, .04, 1.55, .3, 20); head(-.2, .1, 1.18, .24, 13);
    },
    /* broad toothed leaves and heavy round heads of four-petalled florets. k is the soil: 0 pale .. 3 violet */
    hydrangea(g, eye, q, k = 1, lo = 0) {
      const [A, D, E] = [['#e4eefb', '#a9c4ec', '#ffffff'], ['#8cc0f6', '#3f7fdc', '#c4e0ff'], ['#4f74f0', '#2238b4', '#8ea8ff'], ['#7d8ff6', '#3a46c8', '#b4c2ff']][k];
      g.sway((x, y) => y * .28); const H = [[0, 1.2, .05, .36], [.52, .98, .2, .32], [-.45, 1.0, .26, .33], [.2, .9, -.5, .31], [-.38, .82, -.36, .29], [.08, .74, .62, .28]];
      for (const [x, y, z, r] of H) { stem(g, bend([x * .15, 0, z * .15], [x, y - r * .3, z], .5, 2), .024, '#2c4c8c'); }
      for (const i of seq(lo ? 9 : 15)) { const a = i * 2.4, r = q.range(.16, .5), y = q.range(.28, .8); broad(g, a, [sin(a) * r, y, cos(a) * r], .46, .17, .06, '#2a5ca4', '#4f8ecc', .03, -.2); }
      for (const [x, y, z, r] of H) { g.push().move(x, y, z); g.bloom(() => { g.color(D, PETAL * .6).push().scale(1, .84, 1).sphere(r * .86, lo ? 7 : 8, lo ? 4 : 5).pop(); const n = lo ? 11 : 26;
        for (const i of seq(n)) { const v = 1 - 1.5 * (i + .5) / n, a = i * 2.4 + x * 5, s = sqrt(max(0, 1 - v * v)), d = [sin(a) * s, v, cos(a) * s]; aim(g, [d[0] * r * .95, d[1] * r * .82, d[2] * r * .95], d, () => { petals(g, 4, lo ? .17 : .125, lo ? .09 : .066, { mid: .56, rise: -.012, belly: .008, tw: .03, c0: D, cm: i % 3 ? A : E, c1: i % 3 ? A : E, back: false }); if (i % 3 === 0) eye(.020, .014); }, a); } }); g.pop(); }
    },
    /* love-in-a-mist: a flower caught in its own fine green net, and horned seed balloons */
    nigella(g, eye, q) {
      g.sway((x, y) => y * .95); const net = (p, n, r, up, c, w = .0055) => { for (const i of seq(LO ? n >> 1 : n)) { const a = i * (LO ? 1.2 : 2.4) + p[1] * 9, k = r * q.range(.7, 1.1), m = [p[0] + sin(a) * k * .6, p[1] + up * .75, p[2] + cos(a) * k * .6]; ribbon(g, [p, m, [p[0] + sin(a + .25) * k, p[1] + up * 1.1, p[2] + cos(a + .25) * k]], t => t < 1 ? w : 0, c); if (i % 2 && !LO) ribbon(g, [m, [p[0] + sin(a - .5) * k, p[1] + up * .9, p[2] + cos(a - .5) * k]], t => t < 1 ? w : 0, c); } };
      const B0 = [0, .3, 0]; stem(g, [[0, 0, 0], B0], .015, STEM); net([0, .1, 0], 8, .22, .1, LEAF2); net([0, .24, 0], 8, .22, .12, LEAF2);
      const T = [[.03, .84, .02], [.24, .66, -.08], [-.19, .7, .15]]; for (const p of T) { stem(g, bend(B0, p, .4), .011, STEM); net(along([B0, p], .5), 6, .16, .09, LEAF2);
        aim(g, p, [p[0] * 1.2, 1, p[2] * 1.2], () => { net([0, -.01, 0], 14, .25, .045, '#8fc0e6', .0065); g.bloom(() => { petals(g, 5, .19, .088, { rise: .035, mid: .55, c0: '#a9c6f6', cm: '#5684ec', c1: '#3a62dc', turn: .6 }); g.push().move(0, .02, 0); petals(g, 5, .165, .078, { rise: .05, mid: .55, c0: '#a9c6f6', cm: '#7199f2', c1: '#4a74e6' }); if (!LO) petals(g, 5, .055, .012, { rise: .1, mid: .5, c0: DARK, c1: '#24409c', turn: .3 }); eye(.030, .03); g.pop(); }); }); }
      const p = [-.08, .56, -.24]; stem(g, bend(B0, p, .4), .011, STEM); aim(g, p, [-.2, 1, -.4], () => { net([0, 0, 0], 6, .17, .03, '#8fc0e6'); g.paint((x, y, z) => mix('#6f9cd6', '#b4d2f0', .5 + .5 * sin(Math.atan2(x + .08, z + .24) * 5))).lathe([[.02, 0], [.07, .05], [.075, .1], [.03, .155]], 8); for (const k of seq(5)) { const a = k / 5 * TAU; two(g, [sin(a) * .03 - .008, .15, cos(a) * .03], [sin(a) * .03 + .008, .15, cos(a) * .03], [sin(a) * .085, .22, cos(a) * .085], '#4a78c0'); } });
    },
    /* a flat rosette and upright trumpets too big for it */
    gentian(g, eye, q) {
      g.sway((x, y) => y * .4); for (const i of seq(11)) broad(g, i * 2.4, [0, .02 + (i % 3) * .02, 0], q.range(.17, .27), .05, .045, '#1f5492', '#4f8fcc', .03, -.04);
      for (const i of seq(6)) { const a = i * 2.4 + .6, o = i ? q.range(.12, .23) : 0, L = q.range(.9, 1.12), d = [sin(a) * o * 2.2, 1, cos(a) * o * 2.2], p = [sin(a) * o * .6, .05, cos(a) * o * .6];
        aim(g, p, d, () => { stem(g, [[0, 0, 0], [0, .1, 0]], .02, STEM); bud(g, .035, .24 * L, '#2a54a8', '#3c64c8'); g.bloom(() => { g.push().move(0, .08, 0); const h = .26 * L, R = .078, n = 5; g.paint((x, y) => mix('#6a94e0', '#2c46d4', S(.08, .3, y)), PETAL * .6).lathe([[.026, 0], [.05, h * .55], [R, h]], 5);
          g.push().move(0, h, 0); for (const k of seq(n)) { const b = (k + .5) / n * TAU, c = (k + 1.5) / n * TAU; tri(g, [0, -.09, 0], [sin(b) * R, 0, cos(b) * R], [sin(c) * R, 0, cos(c) * R], '#dcebff', '#2a48d8', '#2a48d8'); }
          petals(g, 5, .165, .05, { r0: .05, mid: .52, rise: .03, belly: .006, c0: '#1f38c8', cm: '#2c4ff0', c1: '#4a74ff' }); petals(g, 5, .098, .02, { r0: .05, mid: .75, rise: .03, c0: '#1f38c8', c1: '#a4c4ff', turn: PI / 5 }); g.push().move(0, -.06, 0); eye(.032, .03); g.pop(); g.pop(); g.pop(); }); }, a); }
    },
    /* Meconopsis: hairy rosette, tall stems, wide silk petals that never quite lie flat */
    poppy(g, eye, q) {
      g.sway((x, y) => y * .62); for (const i of seq(9)) broad(g, i * 2.4, [0, .03, 0], q.range(.36, .52), .085, .16, '#3a74b4', '#8ab6e0', .03, -.12);
      const T = [[.05, 1.2, .1, 1.1], [.27, .92, -.1, .95], [-.24, .8, .16, .85]]; for (const [x, y, z, k] of T) { const p = [x, y, z], a = Math.atan2(x, z); stem(g, bend([x * .1, 0, z * .1], p, .3), .02, '#5f92cc', 4); for (const j of [0, 1]) broad(g, a + 1.6 + j * 2.6, along([[0, 0, 0], p], .32 + j * .22), .22, .045, .07, '#3a74b4', '#8ab6e0', .02);
        aim(g, p, [sin(a) * .75, 1, cos(a) * .75], () => { bud(g, .03, .04, '#5f92cc'); g.bloom(() => { for (const j of seq(5)) { const b = j / 5 * TAU, s = sin(b), c = cos(b), R = .27 * k * (j % 2 ? 1 : .93), lift = j % 2 ? .045 : .02, at = (u, v, h) => [s * v + c * u, h + lift, c * v - s * u], O = at(0, 0, -.01), l = at(-.13 * k, R * .55, .035), r = at(.13 * k, R * .55, .035), A = at(-.10 * k, R * .95, .075), M = at(0, R * .92, .05), Z = at(.10 * k, R * 1.0, .06); two(g, O, r, M, '#b8ceff', '#4688f0', '#5896f6'); two(g, O, M, l, '#b8ceff', '#5896f6', '#4688f0'); two(g, r, Z, M, '#4688f0', '#8cb8ff', '#5896f6'); two(g, l, M, A, '#4688f0', '#5896f6', '#8cb8ff'); }
          for (const j of seq(9)) { const b = j * 2.4, r = .055 + .02 * (j % 3); g.push().move(sin(b) * r, .055, cos(b) * r); eye(.016, .03); g.pop(); } g.color('#d6e8fb'); g.push().move(0, .03, 0).cone(.026, .1, 5).pop(); }); }); }
      const p = [-.12, 1.0, -.22]; stem(g, [[-.01, 0, -.02], [-.08, .6, -.14], [-.12, .98, -.2], [-.13, 1.0, -.27]], .014, '#5f92cc'); g.push().move(-.13, 1.0, -.27); aim(g, [0, 0, 0], [0, -1, -.4], () => bud(g, .05, .15, '#4a80c0', '#8ab6e0')); g.pop();
    },
    /* grown up three canes with rings, the way it is done in pots in Edo: heart leaves, twisted buds, wide flutes with a white star */
    morningglory(g, eye, q, wild) {
      g.sway((x, y) => .1 + y * .05); const cane = '#9db9dc'; for (const i of seq(3)) { const a = i / 3 * TAU; g.color(cane).tube([[sin(a) * .36, 0, cos(a) * .36], [sin(a) * .06, 1.95, cos(a) * .06]], .017, 4); } if (!LO) for (const [y, r] of [[.55, .285], [1.15, .19]]) { g.push().move(0, y, 0).color(cane).torus(r, .011, 9, 3).pop(); }
      const V = path(26, t => { const a = t * TAU * 2.6, r = .37 - .3 * t; return [sin(a) * r, .04 + t * 1.92, cos(a) * r]; }); g.color(STEM).tube(LO ? V.filter((p, i) => i % 2 === 0) : V, .012, 3);
      const heart = (a, p, s) => { const c = cos(a), d = sin(a), at = (u, v, y) => [p[0] + d * v + c * u, p[1] + y, p[2] + c * v - d * u], O = at(0, 0, 0), T = at(0, .25 * s, -.13 * s); for (const k of [-1, 1]) { const A = at(k * .08 * s, -.055 * s, .02), Q = at(k * .12 * s, .05 * s, .01), m = at(0, .1 * s, -.02 * s); if (k > 0) { two(g, O, A, Q, '#22558f', '#3f7fbc', '#5796ce'); two(g, O, Q, m, '#22558f', '#5796ce', '#2f6cab'); two(g, m, Q, T, '#2f6cab', '#5796ce', '#5796ce'); } else { two(g, O, Q, A, '#22558f', '#5796ce', '#3f7fbc'); two(g, O, m, Q, '#22558f', '#2f6cab', '#5796ce'); two(g, m, T, Q, '#2f6cab', '#5796ce', '#5796ce'); } } };
      for (const i of few(13, 7)) { const p = along(V, .04 + i * (LO ? .134 : .072)), a = Math.atan2(p[0], p[2]) + (i % 2 ? .5 : -.4); heart(a, p, 1.15 - i * .035); }
      for (const i of seq(7)) { const p = along(V, .16 + i * .125), a = Math.atan2(p[0], p[2]) + (i % 2 ? -.3 : .25), d = [sin(a), .45, cos(a)], o = [p[0] + sin(a) * .11, p[1] + .05, p[2] + cos(a) * .11]; ribbon(g, [p, o], .007, STEM, [0, 1, 0]);
        aim(g, o, d, () => { bud(g, .022, .17, '#c8dcf6', '#3a56d8'); g.bloom(() => { const R = .19, h = .13, n = 10, B1 = i % 3 ? '#2f58ec' : '#4c84f8', B2 = i % 3 ? '#4a78ff' : '#7aa8ff', W = '#eef5ff'; g.color('#c4d8f6').lathe([[.016, 0], [.03, h * .6], [.05, h]], 5);
          for (const k of seq(n)) { const b = k / n * TAU, c = (k + 1) / n * TAU, P = (e, r, y, o = 1) => [sin(e) * r * o, y, cos(e) * r * o], ka = k % 2, A = P(b, .045, h), D = P(c, .045, h), M = P(b, .095, h + .03), N = P(c, .095, h + .03), G = P(b, R, h + .05, ka ? .95 : 1.06), E = P(c, R, h + .05, ka ? 1.06 : .95), sb = ka ? B1 : W, sc = ka ? W : B1, eb = ka ? B2 : '#a9c8ff', ec = ka ? '#a9c8ff' : B2;
            if (LO) { tri(g, [0, h - .02, 0], G, E, W, eb, ec); if (ka) tri(g, [0, h, 0], P(c, R, h + .05), P(b - .63, R, h + .05), '#a9c0ee', B1, B1); continue; } tri(g, [0, h - .05, 0], A, D, W); tri(g, A, M, N, W, sb, sc); tri(g, A, N, D, W, sc, W); tri(g, M, G, E, sb, eb, ec); tri(g, M, E, N, sb, ec, sc); tri(g, A, E, G, '#a9c0ee', B1, B1); tri(g, A, D, E, '#a9c0ee', '#a9c0ee', B1); }
          g.push().move(0, h - .035, 0); eye(.026, .035); g.pop(); }); }); }
    },
    /* bristly, blue-grey, hanging its stars; the black cone in the middle is how you know it */
    borage(g, eye, q) {
      g.sway((x, y) => y * .6); for (const i of seq(7)) broad(g, i * 2.4, [0, .03, 0], q.range(.34, .46), .12, .14, '#3f77b4', '#86b2dc', .03, -.18);
      const M = [0, .5, 0]; stem(g, [[0, 0, 0], M], .032, '#7fa6d6', 5); for (const i of seq(4)) { const a = i * 1.62 + .4, T = [sin(a) * .27, .84 + (i % 2) * .14, cos(a) * .27]; stem(g, bend(M, T, .4), .02, '#7fa6d6', 4); broad(g, a + .8, along([M, T], .45), .24, .06, .05, '#3f77b4', '#86b2dc', .03, -.15);
        for (const j of seq(3)) { const b = a + (j - 1) * 1.15, p = [T[0] + sin(b) * .14, T[1] + [.0, .07, -.05][j], T[2] + cos(b) * .14]; ribbon(g, [T, [(T[0] + p[0]) / 2, max(T[1], p[1]) + .05, (T[2] + p[2]) / 2], p], .009, '#a4b4e4', [0, 1, 0]);
          if (j === 2 && i % 2) { aim(g, p, [sin(b) * .4, -1, cos(b) * .4], () => bud(g, .034, .1, '#7f8fd0', '#b8c8f0')); continue; }
          aim(g, p, [sin(b), .22, cos(b)], () => { if (!LO) petals(g, 5, .115, .013, { rise: -.01, mid: .5, c0: '#5a72c0', c1: '#8ca4e0', turn: PI / 5 }); g.bloom(() => { petals(g, 5, .15, .048, { mid: .46, rise: .0, belly: .02, c0: '#d8e6ff', cm: '#3f6cf0', c1: '#5a86ff' }); g.push().move(0, .012, 0); eye(.036, .012); g.color('#0b1444').cone(.020, .10, 5).pop(); }); }); } }
    },
    /* second-year woad: a rosette, one stem, and a haze of tiny flowers. The plant that makes blue is not blue */
    woad(g, eye, q, wild) {
      const FL = wild ? '#e4effc' : YELLOW, F2 = wild ? '#c4daf4' : '#e0a01f', T = [0, .82, 0]; g.sway((x, y) => y * .5); for (const i of seq(10)) broad(g, i * 2.4, [0, .02, 0], q.range(.34, .5), .062, .17, '#2a62a8', '#6fa4d8', .03, -.16);
      stem(g, [[0, 0, 0], [.01, .4, 0], T], .026, '#5c8cc8', 5); for (const i of seq(6)) broad(g, i * 2.4, [0, .16 + i * .1, 0], .2 - i * .012, .03, .1, '#2a62a8', '#6fa4d8', .02);
      for (const i of seq(9)) { const a = i * 2.4, u = i / 8, b0 = [0, .6 + u * .22, 0], r = lerp(.34, .07, u), p = [sin(a) * r, lerp(.95, 1.36, u), cos(a) * r]; stem(g, bend(b0, p, .5, 2), .011, '#5c8cc8');
        g.push().move(...p); g.bloom(() => { for (const j of few(6, 3)) { const b = j * 2.4 + i, s = j ? .09 : 0, o = [sin(b) * s, .02 - j * .012 + (j ? 0 : .03), cos(b) * s]; aim(g, o, [sin(b) * .7, 1, cos(b) * .7], () => { g.e = wild ? 0 : .12; petals(g, 4, .064, .034, { mid: .6, tw: .02, rise: .012, c0: F2, c1: FL, back: false }); g.e = 0; }); } }); g.pop();
        if (i < 5) for (const j of [0, 1]) { const o = [p[0] * (.72 + j * .2), p[1] - .06 - j * .02, p[2] * (.72 + j * .2)]; two(g, o, [o[0] + .013, o[1] - .035, o[2]], [o[0], o[1] - .085, o[2]], '#1a2c74'); two(g, o, [o[0], o[1] - .085, o[2]], [o[0] - .013, o[1] - .035, o[2]], '#1a2c74'); } }
    },
    /* sea holly: everything on it is a spike, and the whole plant looks cast in metal */
    seaholly(g, eye, q) {
      const MET = '#a8c4ee', ME2 = '#dfeafc'; g.sway((x, y) => y * .2); const spiny = (a, p, r, rise) => { const n = 7, P = i => { const b = a + (i / (n - 1) - .5) * 2.5, k = i % 2 ? .62 : 1; return [p[0] + sin(b) * r * k, p[1] + rise * k + (i % 2 ? .02 : 0), p[2] + cos(b) * r * k]; }; for (const i of seq(n - 1)) two(g, p, P(i), P(i + 1), '#7ea4d4', i % 2 ? '#7ea4d4' : ME2, i % 2 ? ME2 : '#7ea4d4'); };
      for (const i of few(7, 4)) spiny(i * (LO ? 1.6 : .9), [sin(i * .9) * .05, .05, cos(i * .9) * .05], .27, .06 + (i % 2) * .06);
      const M = [0, .4, 0]; stem(g, [[0, 0, 0], M], .028, MET, 4); spiny(0, [0, .39, 0], .16, .06); spiny(3.1, [0, .39, 0], .16, .06);
      for (const i of seq(5)) { const a = i ? i * 1.57 : 0, o = i ? .25 : .02, h = i ? .62 + (i % 2) * .07 : .84, T = [sin(a) * o, h, cos(a) * o]; stem(g, bend(M, T, .4, 2), .017, '#7f9fe4', 4);
        aim(g, T, [sin(a) * o * 2, 1, cos(a) * o * 2], () => { for (const k of few(9, 5)) { const b = k / (LO ? 5 : 9) * TAU, s = sin(b), c = cos(b), L = k % 2 ? .25 : .19, at = (u, v, y) => [s * v + c * u, y, c * v - s * u], O = at(0, .02, 0), l = at(-.026, .09, .02), r = at(.026, .09, .02), t = at(0, L, .07); two(g, O, r, t, '#6f94e0', MET, ME2); two(g, O, t, l, '#6f94e0', ME2, MET); if (!LO) two(g, r, at(.05, .12, .05), at(.01, .115, .035), MET, ME2, MET); }
          g.bloom(() => { g.paint((x, y, z) => mix('#2c4cc8', '#7f9cf6', S(-.4, .5, noise(x * 60, y * 60 + z * 50)))).lathe([[.045, 0], [.06, .045], [.05, .1], [0, .145]], 7, false); g.push().move(0, .135, 0); eye(.024, .03); g.pop(); }); }); }
    },
    /* moonflower: the same family as morning glory, but white, flat as a plate, and up all night */
    moonflower(g, eye, q) {
      g.sway((x, y) => y * .12); const A = path(22, t => { const a = (t - .5) * PI * 1.08; return [sin(a) * .72 + .05 * sin(t * 40), 1.62 * cos(a) * (1 - .1 * t) + .03, .08 * cos(t * 40)]; }); for (const p of A) p[1] = max(0, p[1]); g.color('#3f68a8').tube(LO ? A.filter((p, i) => i % 3 === 0 || i === 22) : A, t => .021 - .009 * t, LO ? 3 : 4); if (!LO) g.color('#6f97d0').tube(A.map((p, i) => [p[0] + .032 * cos(i * 1.9), p[1] + .01, p[2] + .032 * sin(i * 1.9)]), .009, 3);
      for (const i of few(15, 9)) { const p = along(A, .05 + i * (LO ? .105 : .063)), a = i * 2.4 + (i % 2 ? 0 : PI), s = 1.5 - abs(i - 7) * .05, at = (u, v, y) => [p[0] + sin(a) * v + cos(a) * u, p[1] + y, p[2] + cos(a) * v - sin(a) * u], T = at(0, .27 * s, -.14 * s), m = at(0, .08, 0); for (const k of [-1, 1]) { const w = at(k * .13 * s, -.02, .0), e = at(k * .07, -.07, .02), O = at(0, 0, 0); if (k > 0) { two(g, O, e, w, '#2f5c9e', '#5588c8', '#4776b4'); two(g, m, w, T, '#2f5c9e', '#5588c8', '#6c98d0'); two(g, O, w, m, '#2f5c9e', '#5588c8', '#2a508c'); } else { two(g, O, w, e, '#2f5c9e', '#5588c8', '#4776b4'); two(g, m, T, w, '#2f5c9e', '#7fb0e2', '#4776b4'); two(g, O, m, w, '#2a508c', '#2f5c9e', '#5588c8'); } } }
      for (const i of seq(6)) { const p = along(A, .17 + i * .135), s = i % 2 ? 1 : -1, d = [p[0] * .5, .42, s], o = [p[0], p[1] + .03, p[2] + s * .03]; aim(g, o, d, () => { bud(g, .024, .3, '#7fa4d4', '#dfeafb'); g.bloom(() => { const h = .24, R = .245, n = LO ? 10 : 20, e0 = g.e; g.color('#cfe0f8', .4).lathe([[.014, 0], [.02, h * .8], [.04, h]], 5); g.e = .5;
          for (const k of seq(n)) { const b = k / n * TAU, c = (k + 1) / n * TAU, ray = k => k % (LO ? 2 : 4) === 0, ry = '#7fb0f8', w = '#ffffff', kb = ray(k) ? ry : w, kc = ray(k + 1) ? ry : w, rb = ray(k) ? R * .93 : R, rc = ray(k + 1) ? R * .93 : R, G = [sin(b) * rb, h + .02, cos(b) * rb], E = [sin(c) * rc, h + .02, cos(c) * rc]; (LO ? tri : two)(g, [0, h, 0], G, E, '#ffffff', kb, kc); } g.push().move(0, h + .004, 0); eye(.03, .03); g.pop(); g.e = e0; }); }, i); }
    },
    jacaranda: (g, eye, q, wild, lo) => jacaranda(g, eye, wild, lo),
    bluegum: (g, eye, q, wild, lo) => bluegum(g, eye, wild, lo),
  };
  const eyeFor = (g, wild) => (r, y) => { const c = wild ? PALE : YELLOW, e = g.e; g.e = wild ? .1 : .5; if (LO) { r *= 1.25; tri(g, [0, y, r], [r * .87, y, -r * .5], [-r * .87, y, -r * .5], c); g.e = e; return; } for (const i of seq(5)) { const a = i / 5 * TAU, b = (i + 1) / 5 * TAU; tri(g, [0, y, 0], [sin(a) * r, y * .45, cos(a) * r], [sin(b) * r, y * .45, cos(b) * r], c); } g.e = e; };
  const flower = (id, wild = false, k, lo) => { const g = B.geo(), q = B.rng(id.length * 77 + id.charCodeAt(1)); LO = id === 'jacaranda' || id === 'bluegum' ? 0 : lo || 0; F[id](g, eyeFor(g, wild), q, id === 'hydrangea' ? (k === undefined ? 1 : k) : wild, lo); LO = 0; return g; };

  /* ---------- 3. trees ----------
     Each takes lo: 1 for the far-off version, which must have the same outline. */
  const roots = (g, r, n, c, spread = 2.1) => { for (const i of seq(n)) { const a = i / n * TAU + .4, s = sin(a), k = cos(a); g.color(c).tube([[s * r * .55, r * 1.7, k * r * .55], [s * r * 1.15, r * .5, k * r * 1.15], [s * r * spread, -r * .7, k * r * spread]], t => r * (.5 - t * .28), 4); } };

  /* black pine, as Hiroshige drew it: a trunk that has argued with the wind for two hundred years, and flat plates of needles. leans to +x */
  const PINES = [
    { t: [[0, -.8, 0], [.1, .9, .1], [.75, 2.5, .25], [1.0, 3.9, -.1], [1.9, 5.3, -.25], [3.2, 6.4, .05], [3.9, 7.3, .1]], r: .40, p: [[4.3, 7.4, .1, 2.2, 1.7, 1.0], [2.2, 6.9, -1.3, 1.8, 1.5, .85], [5.6, 6.0, 1.0, 1.9, 1.4, .8], [-1.0, 5.2, .7, 1.9, 1.5, .85], [.2, 6.1, 1.9, 1.5, 1.3, .75], [3.4, 4.7, 1.9, 1.7, 1.3, .7], [-2.4, 3.8, -.5, 1.5, 1.2, .65], [3.2, 4.3, -1.8, 1.5, 1.2, .65]] },
    { t: [[0, -.8, 0], [.3, .7, 0], [1.3, 1.9, .2], [2.6, 2.7, .1], [3.9, 3.2, -.3], [5.4, 4.2, -.2], [6.3, 4.4, 0]], r: .42, p: [[6.7, 4.5, .1, 2.3, 1.7, .9], [4.9, 5.1, -.9, 1.8, 1.4, .8], [4.4, 3.7, 1.7, 1.9, 1.4, .7], [2.4, 4.5, .6, 1.9, 1.6, .85], [.3, 4.0, -.6, 1.8, 1.5, .8], [2.6, 3.2, -2.0, 1.6, 1.3, .65], [8.1, 3.5, .5, 1.3, 1.0, .5]] },
    { t: [[0, -.8, 0], [.05, 1.4, .1], [.45, 3.6, .1], [.2, 5.8, -.15], [.7, 8.0, -.1], [1.3, 9.8, .1], [1.8, 11.0, .1]], r: .40, p: [[1.9, 11.2, .1, 2.4, 2.0, 1.15], [-.2, 10.3, .9, 2.1, 1.7, .95], [3.6, 9.9, -.6, 2.1, 1.7, .9], [1.2, 9.0, -1.9, 1.9, 1.5, .85], [2.4, 8.4, 1.8, 2.0, 1.5, .85], [-1.7, 8.2, -.5, 1.9, 1.5, .8], [3.6, 7.0, .4, 1.5, 1.2, .65], [-1.6, 6.0, .9, 1.3, 1.1, .55]] },
  ];
  const pine = (v, lo, snow) => { const g = B.geo(), { t, r, p } = PINES[v], bark = '#26376f', bark2 = '#41599c';
    if (!lo) { g.sway(0).paint((x, y, z) => noise(y * 1.9 + x, z * 3 + x * 2) > .1 ? bark2 : bark).tube(t, k => r * (1 - k * .68) + .18 * r * exp(-k * 16), 7); roots(g, r, 5, bark); } else g.color(bark).tube([t[0], t[2], t[4], t[6]], k => r * 1.1 * (1 - k * .6), 4);
    p.forEach(([x, y, z, rx, rz, h], i) => { if (lo && i > 5) return; if (i && !(lo && i > 3)) { const f = fork(t, y - (i > 5 ? .4 : 1.1)); bough(g, f, [x * .9 + f[0] * .1, y + .08, z * .9 + f[2] * .1], r * .42, bark, lo ? 3 : 5, lo ? 1 : 4, -.12); }
      g.sway((X, Y) => .10 + Y * .008); pad(g, x, y, z, rx * (lo ? 1.12 : 1), rz * (lo ? 1.12 : 1), h, { seg: lo ? 8 : 22, zig: lo ? 0 : .15, seed: i + v * 9, turn: i, rings: lo ? [1] : [.5, .8, 1], top: snow ? '#f2f8ff' : i % 2 ? '#3f74bd' : '#396ab2', rim: snow ? '#a9c8ec' : '#1f428c', under: '#15296a', droop: .16 }); g.sway(0); });
    return g; };

  /* cryptomeria: a dark spire in tiers */
  const cedar = (lo, snow) => { const g = B.geo(), H = 17, n = lo ? 5 : 9; g.color('#2c3d78').tube([[0, -.8, 0], [.05, 4, 0], [0, H * .8, 0]], t => .42 * (1 - t * .8), lo ? 3 : 7); if (!lo) roots(g, .4, 5, '#2c3d78', 1.8);
    for (const i of seq(n)) { const t = i / (n - 1), y = lerp(4.2, H - 2.6, t ** .92), r = lerp(2.25, .72, t ** 1.15) * (1 + .1 * (i % 2)), h = lerp(2.7, 2.6, t) * (lo ? 1.5 : 1.1); g.sway(.06 + t * .12); pad(g, .22 * sin(i * 2.1), y, .22 * cos(i * 2.1), r, r, h, { seg: lo ? 6 : 20, zig: lo ? 0 : .17, seed: i * 3, turn: i * 1.3, rings: lo ? [1] : [.42, 1], prof: k => (1 - k) ** 1.15, droop: .14, steep: 2, top: snow ? '#eef6ff' : '#2f5ca6', rim: snow ? '#8fb2e0' : '#1a3a82', under: '#102259' }); }
    return g; };

  /* blue gum: a long pale bare trunk, ribbons of bark coming away, and loose clumps of hanging leaves with sky between them */
  const GUM = { t: [[0, -.9, 0], [.02, 1.6, 0], [.3, 5, .15], [.1, 8.4, .35], [.55, 11.6, .1], [1.15, 14.6, -.3], [1.0, 17.4, -.2]], p: [[1.1, 18.4, -.2, 1.9, 1.8, 1.9], [-1.0, 17.0, .8, 1.7, 1.6, 1.6], [2.9, 16.8, .7, 1.8, 1.6, 1.6], [.8, 16.0, -1.9, 1.7, 1.6, 1.5], [-2.7, 14.6, -.4, 1.6, 1.5, 1.4], [1.6, 14.6, 2.2, 1.7, 1.5, 1.4], [3.9, 14.2, -1.0, 1.6, 1.4, 1.3], [-1.1, 13.0, 2.2, 1.4, 1.3, 1.2], [-1.6, 12.2, -1.9, 1.4, 1.3, 1.1], [3.0, 11.4, .9, 1.2, 1.1, 1.0]], top: 19.7 };
  const bluegum = (g, eye, wild, lo) => { const { t, p } = GUM, white = '#dbe7f6', peel = '#8fabd8', q = B.rng(41);
    g.sway(0); if (lo) g.color('#c6d8ef').tube([t[0], t[2], t[4], t[6]], k => .62 * (1 - k * .72), 4); else g.paint((x, y, z) => { const n = noise(y * .28 + 3, Math.atan2(x, z) * .9) + .45 * noise(y * 1.1, x * 2 + z); return n > .22 ? peel : n < -.42 ? '#b4c9e8' : white; }).tube(path(15, k => along(t, k)), k => .56 * (1 - k * .72) + .30 * exp(-k * 17), 9);
    if (!lo) for (const i of seq(8)) { const a = i * 2.4, y0 = q.range(2.4, 7.5), c = along(t, clamp((y0 + 1) / 18.5)), r0 = .5, L = q.range(1.4, 2.6), o = q.range(.15, .5), s = sin(a), k = cos(a); g.sway(.25); ribbon(g, [[c[0] + s * r0 * .8, y0, c[2] + k * r0 * .8], [c[0] + s * (r0 + o * .5), y0 - L * .5, c[2] + k * (r0 + o * .5)], [c[0] + s * (r0 + o * .2), y0 - L, c[2] + k * (r0 + o * .2)]], u => u > .98 ? 0 : .10 * (1 - u * .4), i % 2 ? '#5f7fbe' : '#7f9cd2', [k, 0, -s]); }
    p.forEach(([x, y, z, rx, rz, h], i) => { if (lo && i > 7) return; const f = fork(t, y - (i ? 3.6 : 1.4)); g.sway(0); if (!(lo && i > 4)) bough(g, f, [x, y - .3, z], i ? .17 : .24, white, lo ? 3 : 5, lo ? 1 : 4, .25);
      g.sway((X, Y) => .16 + .3 * clamp((y + .3 - Y) / 1.6)); g.color(white, .16); pad(g, x, y - h * .3, z, rx * (lo ? 1.08 : 1), rz * (lo ? 1.08 : 1), h * .95, { seg: lo ? 8 : 17, zig: lo ? 0 : .10, seed: i + 30, turn: i * 2, rings: lo ? [.72, 1] : [.5, .86, 1], prof: k => sqrt(max(0, 1 - k * k * .97)), belly: -.2, steep: 1.3, top: i % 2 ? '#b4d4ee' : '#a2c8e8', rim: '#6c9bce', under: '#4a7aba', droop: .16, fall: lo ? .7 : .72 });
      if (!lo) for (const j of seq(19)) { const a = j * 2.39996 + i, t0 = .12 + .62 * sqrt((j + .5) / 19), at = (d, t, o) => [x + sin(a + d) * rx * t * o, y - h * .3 + h * .95 * sqrt(max(0, 1 - t * t * .97)) * o + .02, z + cos(a + d) * rz * t * o], n = [sin(a) * t0, .8, cos(a) * t0], O = at(0, t0, 1.02), A = at(-.13, t0 + .14, 1.05), D = at(.03, t0 + .17, 1.05), E = at(.10, t0 + .36, 1.05), cc = j % 3 ? '#6f9fd2' : '#d3e7f9'; tri(g, O, A, D, cc, cc, cc, n, n, n); tri(g, A, E, D, cc, cc, cc, n, n, n); }
      if (!lo) for (const j of seq(5)) { const a = j * 2.4 + i, r = q.range(.3, .75), X = x + sin(a) * rx * r, Z = z + cos(a) * rz * r, Y = y - h * .42, L = q.range(.9, 1.5), d = a + q.range(-1, 1), s = sin(d), c = cos(d), cv = q.range(.12, .3); ribbon(g, [[X, Y + .12, Z], [X + s * cv, Y - L * .5, Z + c * cv], [X + s * cv * .5, Y - L, Z + c * cv * .5]], u => u > .2 && u < .8 ? .15 : 0, j % 3 ? '#7fabd8' : '#b4d4ee', [c, 0, -s]); } g.e = 0;
      if (eye && i < 6 && !wild && !lo) for (const j of seq(4)) { const a = j * 1.7 + i; g.sway(.16); g.push().move(x + sin(a) * rx * .5, y + h * .72, z + cos(a) * rz * .5); eye(.07, .10); g.pop(); } }); };

  /* jacaranda: a low fork, a wide flat head, and flowers before leaves. wild ones are nearly white */
  const JAC = { t: [[0, -.7, 0], [.06, .8, 0], [.18, 1.9, .05]], arms: [[-2.3, 4.5, .5], [2.2, 4.7, .9], [.5, 5.0, -2.2], [-.4, 5.3, 1.9], [.3, 5.8, -.1]], p: [[.2, 6.7, 0, 2.2, 2.0, 1.15], [-2.5, 5.7, .6, 1.9, 1.7, 1.0], [2.5, 5.9, 1.0, 1.9, 1.7, 1.0], [.7, 5.9, -2.5, 1.9, 1.7, 1.0], [-.5, 5.9, 2.5, 1.8, 1.7, 1.0], [-1.7, 5.6, -1.9, 1.6, 1.5, .85], [2.9, 5.0, -1.2, 1.6, 1.4, .8], [-3.7, 4.6, -.5, 1.4, 1.3, .7], [3.9, 4.9, 1.8, 1.3, 1.2, .7], [1.6, 4.9, 3.2, 1.3, 1.2, .65], [-2.3, 4.6, 2.6, 1.3, 1.2, .65]], top: 7.3 };
  const jacaranda = (g, eye, wild, lo) => { const { t, arms, p } = JAC, bark = '#24346c', [A, D, U] = wild ? ['#d3e4fb', '#a4c4f0', '#6388ca'] : ['#8ea6f8', '#5a70e6', '#3448a8'], q = B.rng(12);
    g.sway(0).color(bark).tube(t, k => .36 * (1 - k * .3) + .14 * exp(-k * 9), lo ? 4 : 8); if (!lo) roots(g, .34, 5, bark, 1.9); const f = t[2];
    for (const a of arms) bough(g, f, a, .21, bark, lo ? 3 : 6, lo ? 2 : 4, .35);
    if (!lo) p.forEach(([x, y, z], i) => { if (i > 4) { const a = arms.reduce((m, c) => hypot(c[0] - x, c[2] - z) < hypot(m[0] - x, m[2] - z) ? c : m); bough(g, [a[0] * .7, lerp(f[1], a[1], .62), a[2] * .7], [x, y + .15, z], .10, bark, 4, 3, .1); } });
    g.soft = .14; g.bloom(() => { const o = g.pv; p.forEach(([x, y, z, rx, rz, h], i) => { if (lo && i > 8) return; g.pv = [x, y - .3, z]; g.sway((X, Y) => .14 + .02 * Y); pad(g, x, y, z, rx, rz, h, { seg: lo ? 6 : 18, lobe: !lo, zig: lo ? 0 : .22, seed: i + 60, turn: i * 1.9, rings: lo ? [.7, 1] : [.5, .82, 1], top: A, rim: D, under: U, droop: .3 });
        if (!lo) for (const j of seq(11)) { const a = j * 2.4 + i * 2, r = sqrt((j + .5) / 11) * .93, X = x + sin(a) * rx * r, Z = z + cos(a) * rz * r, Y = y + h * (1 - r * r) * .93 - .02, k = q.range(.17, .25); aim(g, [X, Y, Z], [sin(a) * r * 1.1, 1, cos(a) * r * 1.1], () => { petals(g, 5, k, k * .42, { mid: .62, rise: .03, c0: wild ? '#8fb4ee' : '#4048c8', cm: wild ? '#ffffff' : '#ccd6ff', c1: wild ? '#ffffff' : '#e4e9ff', back: false }); if (!wild && eye && j % 3 === 0) eye(.05, .06); }, j); }
        if (!lo) for (const j of seq(5)) { const a = j * 1.256 + i, X = x + sin(a) * rx * .8, Z = z + cos(a) * rz * .8; ribbon(g, [[X, y, Z], [X + sin(a) * .12, y - .42, Z + cos(a) * .12], [X + sin(a) * .08, y - .8, Z + cos(a) * .08]], u => u > .9 ? 0 : u > .2 ? .13 : .06, u => u > .5 ? A : D, [cos(a), 0, -sin(a)]); } }); g.pv = o; }); g.soft = 0; };

  /* weeping willow, for the lake: curtains, not strings. three tiers of long pointed falls */
  const willow = lo => { const g = B.geo(), q = B.rng(8), t = [[0, -.8, 0], [.25, 1.2, .05], [.05, 2.9, .1], [.6, 4.9, 0]], bark = '#33477f'; g.color(bark).tube(t, k => .42 * (1 - k * .5) + .12 * exp(-k * 9), lo ? 4 : 7); if (!lo) roots(g, .4, 5, bark); for (const a of [[-1.7, 5.3, .5], [2.2, 5.6, .6], [.6, 5.7, -1.7], [.5, 5.7, 1.7]]) bough(g, t[2], a, .2, bark, lo ? 3 : 5, lo ? 1 : 4, -.2);
    g.color(bark, .12); pad(g, .4, 4.6, .1, 2.8, 2.55, 2.2, { seg: lo ? 7 : 13, zig: 0, seed: 4, rings: [.6, 1], prof: k => sqrt(max(0, 1 - k * k * .9)), top: '#8ec2ea', rim: '#4a82c4', under: '#26508f', droop: .3 });
    const tone = ['#6fa8dc', '#8ec2ea', '#5a94d0', '#a9d4f4', '#7db4e4'], n = lo ? 22 : 64; for (const i of seq(n)) { const a = i * 2.39996, k = sqrt((i + .5) / n), s = sin(a), c = cos(a), R = (.55 + 2.35 * k) * (1 + .22 * noise(s * 1.6, c * 1.6 + 4)), y = 6.75 - 1.15 * k * k + .5 * noise(s * 1.4 + 9, c * 1.4), L = min(y - .5, (2.3 + 2.3 * k) * q.range(.72, 1.12)), w = (lo ? .62 : .33) * q.range(.8, 1.2), at = (r, Y, u) => [.4 + s * r * 1.1 + c * u, Y, .1 + c * r - s * u], up = [s * .3, 1, c * .3], out = [s, .55, c], dn = [s, .25, c], c0 = tone[i % 5], c1 = mix(c0, '#c9e4fa', .45);
      g.sway((X, Y) => .08 + .55 * clamp((y - Y) / 4.4)); const O = at(R * .3, y + .1, 0), A = at(R * .86, y - .22, -w), D = at(R * .86, y - .22, w), E = at(R * 1.02, y - L * .55, w * .8), F = at(R * 1.02, y - L * .55, -w * .8), Z = at(R * .98, y - L, w * .2);
      two(g, O, A, D, c0, c0, c0, up, out, out); two(g, A, E, D, c0, mix(c0, c1, .6), c0, out, dn, out); two(g, A, F, E, c0, mix(c0, c1, .6), mix(c0, c1, .6), out, dn, dn); two(g, F, Z, E, mix(c0, c1, .6), c1, mix(c0, c1, .6), dn, dn, dn); }
    g.e = 0; return g; };

  /* the trees of Slant's wood: black columns with folded wings for leaves. the wings are printed in mode 1, so they are only blue from the right place */
  const DUSK = [[[0, -1, 0], [.1, 2, 0], [-.25, 6, .2], [.2, 10, .3], [.05, 14.5, 0], [.5, 17.5, -.1]], [[0, -1, 0], [-.1, 1.6, .1], [.5, 5, .1], [.3, 8.5, -.4], [.9, 12, -.2], [.7, 14.5, 0]]];
  const duskArms = v => { const q = B.rng(90 + v), o = [], t = DUSK[v], H = t[t.length - 1][1]; for (const i of seq(9)) { const y = lerp(H * .34, H * .98, i / 8), a = i * 2.4 + v, r = lerp(3.6, 1.3, (i / 8) ** 1.5) * q.range(.85, 1.15), f = fork(t, y); o.push([f, [f[0] + sin(a) * r, y + q.range(.5, 1.2), f[2] + cos(a) * r], a]); } return o; };
  const dusk = (v, lo) => { const g = B.geo(), t = DUSK[v], c = '#16255a'; if (lo) g.color(c).tube([t[0], t[2], t[5]], k => .62 * (1 - k * .75), 4); else { g.paint((x, y, z) => noise(Math.atan2(x, z) * 3, y * .22) > .12 ? '#24397c' : c).tube(path(9, k => along(t, k)), k => .55 * (1 - k * .78) + .22 * exp(-k * 15), 8); for (const i of seq(5)) { const a = i * 1.257 + .3, s = sin(a), k = cos(a), w = .09; for (const [e, f] of [[1, 0], [-1, 0]]) { const P = [s * .4 + k * w * e, 2.6, k * .4 - s * w * e], Q = [s * .4 + k * w * e, -.8, k * .4 - s * w * e], R = [s * 1.9, -.8, k * 1.9], M = [s * .95 + k * w * e * .6, .75, k * .95 - s * w * e * .6]; e > 0 ? (tri(g, P, Q, M, c), tri(g, Q, R, M, c)) : (tri(g, P, M, Q, c), tri(g, Q, M, R, c)); } } }
    for (const [a, b] of duskArms(v)) bough(g, a, b, lo ? .16 : .15, c, lo ? 3 : 4, lo ? 1 : 3, .25); return g; };
  const WING = [[.02, -.42], [.34, -.86], [.80, -.70], [.78, -.24], [1.02, -.02], [1.52, .34], [1.44, .74], [.80, .62], [.28, .30]];                    // half a moth, seen from above: x out, y towards the head
  const wings = (v, lo) => { const g = B.geo(), q = B.rng(17 + v);
    const moth = (p, a, tilt, s, fold) => { const f = [sin(a), 0, cos(a)]; g.push().move(...p).rotY(a).rotX(tilt).scale(s); for (const k of [-1, 1]) { const at = ([x, y], up = 0) => [k * x * cos(fold), x * sin(fold) + up, y], W = lo ? [WING[0], WING[2], WING[4], WING[6], WING[8]] : WING; for (let i = 0; i + 1 < W.length; i++) { const b = i < (lo ? 2 : 4) ? '#7f7f9c' : '#7f7fd0'; k > 0 ? two(g, [0, 0, 0], at(W[i]), at(W[i + 1]), '#7f7f40', b, b) : two(g, [0, 0, 0], at(W[i + 1]), at(W[i]), '#7f7f40', b, b); }
        if (!lo) for (const [x, y, r] of [[1.0, .36, .15], [.5, -.5, .11]]) for (const [e, up] of [[1, .015], [-1, -.015]]) for (const j of seq(5)) { const b = j / 5 * TAU, c = (j + 1) / 5 * TAU, O = at([x, y], up), P = at([x + sin(b) * r, y + cos(b) * r], up), Q = at([x + sin(c) * r, y + cos(c) * r], up); (k * e > 0) ? tri(g, O, P, Q, '#0000ff', '#000018', '#000018') : tri(g, O, Q, P, '#0000ff', '#000018', '#000018'); } } g.pop(); };
    duskArms(v).forEach(([f, b, a], i) => { const n = lo ? 1 : i % 3 ? 2 : 3; for (const j of seq(n)) { const u = j / 2, p = [lerp(b[0], f[0], u * .55), lerp(b[1], f[1], u * .4) - .1, lerp(b[2], f[2], u * .55)]; g.sway(.3); moth(p, a + q.range(-.7, .7) + j * 1.4, q.range(.35, 1.0), (lo ? 1.75 : 1.15) * q.range(.85, 1.2), q.range(.12, .5)); } });
    const T = DUSK[v][5]; g.sway(.3); moth([T[0], T[1] + .1, T[2]], 1, .3, lo ? 1.9 : 1.6, .25); if (!lo) moth([T[0], T[1] - .8, T[2]], 3.4, .7, 1.4, .3); return g; };

  /* timber bamboo in a clump */
  const bamboo = lo => { const g = B.geo(), q = B.rng(33); for (const i of seq(lo ? 6 : 8)) { const a = i * 2.4, r = .28 + .15 * i, x = sin(a) * r, z = cos(a) * r, H = q.range(7.5, 10.5), o = q.range(.8, 2.2), P = path(lo ? 3 : 5, t => [x + sin(a) * o * t * t * t, -.4 + H * t - t * t * t * o * .35, z + cos(a) * o * t * t * t]); g.sway((X, Y) => .3 * (Y / 9) ** 2);
      if (lo) { g.color('#7fb4de').tube(P, t => .10 * (1 - t * .5), 3); } else { g.paint((X, Y) => mix('#5b98cc', '#a9d2ee', clamp(Y / 7))).tube(P, t => .085 * (1 - t * .6), 4); for (const j of seq(6)) { const p = along(P, .1 + j * .13); g.push().move(p[0], p[1], p[2]).color('#2c5c98').cyl(.10 - j * .007, .095 - j * .007, .05, 4, false).pop(); } }
      g.color('#fff', .18); for (const j of seq(lo ? 4 : 8)) { const t = lo ? .52 + j * .15 : .45 + j * .078, p = along(P, min(1, t)), b = a + j * 2.4, s = sin(b), c = cos(b), L = lerp(1.15, .55, (t - .48) / .55) * (lo ? 1.5 : 1); for (const k of lo ? [-.6, .6] : [-1, 0, 1, 2.6]) { const d = b + k * .6, e = [p[0] + sin(d) * L * (k ? .8 : 1), p[1] + (k ? .10 : .02) - L * .28, p[2] + cos(d) * L * (k ? .8 : 1)], m = [lerp(p[0], e[0], .4), p[1] + .10, lerp(p[2], e[2], .4)]; ribbon(g, [p, m, e], u => u > .3 && u < .7 ? (lo ? .3 : .16) : 0, j % 2 ? '#4a88c8' : '#8cc0e8'); } } }
    return g; };

  /* a dead tree that grew up near the slip and got everything slightly wrong */
  const snag = () => { const g = B.geo(), q = B.rng(5), c = '#3a4c86', go = (p, d, L, r, n) => { const m = [p[0] + d[0] * L * .5 + q.range(-.2, .2), p[1] + d[1] * L * .5, p[2] + d[2] * L * .5 + q.range(-.2, .2)], e = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; g.color(n > 1 ? c : '#5c70ac').tube([p, m, e], t => r * (1 - t * .5), n > 1 ? 5 : 3); if (n) for (const i of seq(n > 2 ? 3 : 2)) { const a = q() * TAU, k = q.range(.6, 1.1), v = [d[0] * .5 + sin(a) * k, d[1] * .55 + q.range(-.35, .45), d[2] * .5 + cos(a) * k], l = hypot(...v); go(along([p, m, e], q.range(.62, 1)), v.map(w => w / l), L * q.range(.55, .8), r * .5, n - 1); } }; go([0, -.6, 0], [.22, .97, .1], 3.6, .32, 3); return g; };

  /* ---------- 4. undergrowth ---------- */
  const shrub = (k, dots) => { const g = B.geo(), q = B.rng(k); g.sway((x, y) => y * .14); for (const [x, z, r, h] of [[0, 0, .95, .95], [.75, .3, .7, .66], [-.6, .45, .66, .58]]) pad(g, x, 0, z, r, r, h, { seg: 11, zig: .1, seed: k + x * 4, prof: t => sqrt(max(0, 1 - t * t * .97)), rings: [.6, .95, 1.02], steep: 1.7, droop: .05, top: dots ? '#7db2e6' : '#5f9ad6', rim: dots ? '#3a70ba' : '#3266b0', under: '#214a90' });
    if (dots) for (const i of seq(15)) { const a = i * 2.4 + .4, r = sqrt((i + .5) / 15) * .92, x = sin(a) * r, z = cos(a) * r, y = .97 * sqrt(max(0, 1 - r * r * .94)) + .03; aim(g, [x, y, z], [x, .5, z], () => { g.e = .25; petals(g, 5, .17, .07, { tw: .04, rise: -.01, c0: '#9cc4f4', c1: '#f4f9ff', back: false }); g.e = 0; }, i); } return g; };
  const fern = slant => { const g = B.geo(), q = B.rng(6); g.sway((x, y) => .1 + y * .5); for (const i of seq(9)) { const a = i * 2.4 + q() * .4, L = q.range(.8, 1.15), up = q.range(.75, 1.15), P = path(6, t => [sin(a) * L * t, up * t - up * .95 * t * t * t, cos(a) * L * t]), s = [cos(a), 0, -sin(a)], c0 = slant ? '#7f7f30' : '#265a9e', c1 = slant ? '#7f7fd8' : '#74aade'; for (const j of seq(6)) { const p = P[j], n = P[j + 1], w = .21 * (1 - j / 7) * (j ? 1 : .5); for (const k of [-1, 1]) { const tip = [lerp(p[0], n[0], .85) + s[0] * w * k, lerp(p[1], n[1], .7) - .03, lerp(p[2], n[2], .85) + s[2] * w * k]; k > 0 ? two(g, p, tip, n, c0, c1, c0) : two(g, p, n, tip, c0, c0, c1); } } } return g; };
  /* susuki, the autumn grass in every moon-viewing print */
  const susuki = () => { const g = B.geo(), q = B.rng(4); g.sway((x, y) => .55 * (y / 2) ** 1.4); for (const i of seq(12)) strap(g, i * 2.4, q.range(.6, 1.15), q.range(1.3, 2.1), q.range(.7, 1.5), .026, t => mix('#3f7cbe', '#9cc6ea', t), 3);
    for (const i of seq(6)) { const a = i * 2.4 + 1, o = q.range(.2, .5), H = q.range(1.6, 2.2), P = path(3, t => [sin(a) * o * t * t + .12 * t * t, H * t, cos(a) * o * t * t]), T = P[3]; g.color('#7fa9d8').tube(P, .012, 3); g.color('#ffffff', .3); for (const k of seq(6)) { const d = PI / 2 + (k - 2.5) * .34, s = sin(d), c = cos(d), L = .44 + .12 * (k % 3), y = T[1] - .16 + k * .035; ribbon(g, [[T[0], y, T[2]], [T[0] + s * L * .35, y + .2, T[2] + c * L * .35], [T[0] + s * L * .8, y + .15, T[2] + c * L * .8], [T[0] + s * L, y - .02, T[2] + c * L]], u => u < .1 ? .008 : u > .9 ? 0 : .026, u => mix('#b4d0f0', '#eef6ff', u), [c * .7, .7, -s * .7]); } g.e = 0; } return g; };
  const reed = () => { const g = B.geo(), q = B.rng(14); g.sway((x, y) => .32 * (y / 2) ** 1.3); for (const i of seq(11)) { const a = i * 2.4, r = q.range(.05, .5); strap(g, a + 1, q.range(.15, .5), q.range(1.3, 2.3), q.range(.05, .5), .035, t => mix('#2c5f9e', '#6fa5d6', t), 2, [sin(a) * r, -.5, cos(a) * r]); } for (const i of seq(4)) { const a = i * 1.7, r = .25, H = q.range(1.7, 2.2), x = sin(a) * r, z = cos(a) * r; g.color('#4f86c0').tube([[x, -.5, z], [x * 1.3, H, z * 1.3]], .014, 3); g.push().move(x * 1.28, H - .42, z * 1.28).color('#1c2f70').lathe([[0, 0], [.055, .04], [.055, .33], [0, .38]], 6).pop(); } return g; };
  const marram = () => { const g = B.geo(), q = B.rng(24); g.sway((x, y) => .6 * y); for (const i of seq(17)) strap(g, i * 2.4, q.range(.3, .75), q.range(.6, 1.05), q.range(.25, .75), .018, t => mix('#5f94cc', '#cfe4f8', t), 2, [sin(i * 1.7) * .12, -.05, cos(i * 1.7) * .12]); return g; };
  const meadowgrass = () => { const g = B.geo(), q = B.rng(26); g.sway((x, y) => .5 * y); for (const i of seq(10)) { const a = i * 2.4, r = q.range(0, .35), o = q.range(.1, .3), H = q.range(.7, 1.15), P = path(2, t => [sin(a) * (r + o * t * t), H * t, cos(a) * (r + o * t * t)]); ribbon(g, P, .008, '#6f9fd4'); const T = P[2]; g.color('#ffffff', .4); for (const k of [0, 1, 2]) { const d = a + (k - 1) * 1.1, s = sin(d), c = cos(d), y = T[1] - .02 - k * .06; ribbon(g, [[T[0], y, T[2]], [T[0] + s * .05, y + .10, T[2] + c * .05], [T[0] + s * .13, y + .15, T[2] + c * .13]], u => u > .3 && u < .7 ? .018 : 0, '#d6e6f8', [c, 0, -s]); } g.e = 0; } for (const i of seq(8)) strap(g, i * 2.4 + 1, q.range(.2, .4), q.range(.4, .7), .3, .018, t => mix('#3f7cc0', '#86b6e4', t), 2); return g; };
  const boulder = k => { const g = B.geo(); g.paint((x, y, z) => y > .34 + .25 * noise(x * 2.3 + k, z * 2.3) ? '#a9c4ea' : noise(x * 1.7, y * 3 + z) > .15 ? '#6884c2' : '#5470b2'); g.blob(1, .42, k, 1, .72); if (k % 2) { g.push().move(1.1, -.25, .5).blob(.5, .4, k + 3, 1, .75).pop(); } return g; };
  const kelp = () => { const g = B.geo(), q = B.rng(52); for (const i of seq(4)) { const a = i * 1.6, x = sin(a) * .45, z = cos(a) * .45, H = q.range(.72, 1) * 9.5, P = path(8, t => [x + sin(t * 7 + i) * .4 * t, H * t, z + cos(t * 6 + i) * .4 * t]); g.sway((X, Y) => .12 + .10 * Y); g.color('#2f66a8').tube(P, t => .045 * (1 - t * .6), 3);
      for (const j of seq(13)) { const p = along(P, .10 + j * .072), b = a + j * 2.4, s = sin(b), c = cos(b), L = q.range(.9, 1.35) * (1 - j * .025); g.push().move(...p); g.color('#4f8ccc').cone(.05, .12, 4); g.pop(); ribbon(g, [p, [p[0] + s * L * .32, p[1] + .22, p[2] + c * L * .32], [p[0] + s * L * .72, p[1] + .12, p[2] + c * L * .72], [p[0] + s * L, p[1] - .22, p[2] + c * L]], u => u < .1 ? .03 : u > .9 ? 0 : .14, u => mix('#3f7cc0', j % 3 ? '#8cc0ea' : '#b4dcf6', u), [c * .75, .66, -s * .75]); } } return g; };
  const eelgrass = () => { const g = B.geo(), q = B.rng(53); g.sway((x, y) => .55 * y); for (const i of seq(13)) { const a = i * 2.4, r = q.range(0, .45); strap(g, a, q.range(.15, .4), q.range(.9, 1.7), .15, .035, t => mix('#23589c', '#7fc0e8', t), 3, [sin(a) * r, -.1, cos(a) * r]); } return g; };
  const lily = () => { const g = B.geo(), q = B.rng(54); g.sway(0); for (const i of seq(6)) { const a = i * 2.4, r = .32 * sqrt(i) * 1.7, x = sin(a) * r, z = cos(a) * r, R = q.range(.26, .46), b = q() * 6; for (const j of seq(8)) { const c = b + j / 9 * TAU + .35, d = b + (j + 1) / 9 * TAU + .35; tri(g, [x, .02, z], [x + sin(c) * R, .045, z + cos(c) * R], [x + sin(d) * R, .045, z + cos(d) * R], '#3a76ba', j % 2 ? '#5b98d6' : '#74aee2', j % 2 ? '#74aee2' : '#5b98d6'); } } g.push().move(.32, .05, .3); petals(g, 8, .3, .06, { rise: .13, c0: '#a9c8f0', c1: '#ffffff' }); petals(g, 6, .2, .05, { rise: .2, c0: '#a9c8f0', c1: '#ffffff', turn: .3 }); g.pop(); return g; };
  const petalfall = () => { const g = B.geo(), q = B.rng(55); for (const i of seq(9)) { const a = i * 2.4, r = .62 * sqrt((i + .5) / 9), x = sin(a) * r, z = cos(a) * r, b = q() * 6, k = q.range(.05, .085), P = (d, m = 1) => [x + sin(b + d) * k * m, .05 + (d === 0 ? .02 : 0), z + cos(b + d) * k * m]; tri(g, P(0), P(1.9, .8), P(PI), '#ffffff', '#dbe7ff', '#dbe7ff'); tri(g, P(0), P(PI), P(-1.9, .8), '#ffffff', '#dbe7ff', '#dbe7ff'); } return g; };
  /* mist, cut out in long flat bands with round ends, the way it lies between the hills in a print. it turns to face whoever is looking */
  const mistband = () => { const g = B.geo(); g.sway(0); for (const [x, y, z, L, h, c] of [[-.3, .20, 0, 3.6, .10, '#a9c2ea'], [.9, .37, 0, 2.5, .085, '#b4cbf0'], [1.5, .52, 0, 1.3, .07, '#c0d4f5'], [-2.6, .66, -.2, 1.5, .045, '#b4cbf0'], [2.9, .86, -.2, 1.1, .035, '#b4cbf0']]) { const n = 8, P = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI; P.push([x + L + cos(a) * h, y + sin(a) * h, z]); } for (let i = 0; i <= n; i++) { const a = PI / 2 + i / n * PI; P.push([x - L + cos(a) * h, y + sin(a) * h, z]); } for (let i = 0; i < P.length; i++) tri(g, [x, y, z], P[i], P[(i + 1) % P.length], c, c, c, [0, 1, 0], [0, 1, 0], [0, 1, 0]); } return g; };
  const daisy = () => { const g = B.geo(), q = B.rng(7); g.sway((x, y) => y * .9); stem(g, [[0, 0, 0], [.03, .2, 0], [0, .42, .02]], .012, STEM); for (const i of seq(4)) broad(g, i * 1.6, [0, .02, 0], .2, .04, .07, LEAF, LEAF2, .02); aim(g, [0, .42, .02], [0, 1, .25], () => g.bloom(() => { petals(g, 8, .16, .034, { rise: .03, mid: .7, tw: .012, c0: '#dcebff', c1: '#5f93ff' }); eyeFor(g, false)(.042, .035); })); return g; };

  /* ---------- 5. where the wild things are ----------
     Trees stand in groves with clearings between, thickest along the roads because that is where anyone will see them. */
  const A = B.at, L = B.land, P = B.player, far = (p, x, z) => hypot(x - p.x, z - p.z);
  const live = [], by = {}, trees = [], patches = [], beds = {}, wilds = {}, mists = [];                     // live: every plant that does something, wild or sown. by[id]: the same, sorted
  let mist, fallen, daisies;

  /* who is standing where */
  const grid = new Map(), key = (x, z) => (floor(x / 8) + 200) * 512 + floor(z / 8) + 200;
  const hold = (x, z, r) => { const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]); };
  const free = (x, z, r) => { const n = r > 5 ? 2 : 1; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = grid.get(key(x + i * 8, z + j * 8)); if (l) for (const o of l) if (hypot(o[0] - x, o[1] - z) < r + o[2]) return false; } return true; };

  const TREES = {                                                                                    // far version from: lodAt. top: where you can land, [x, y, z, r]
    pine0: { hi: () => pine(0), lo: () => pine(0, 1), trunk: .5, top: [4.3, 8.2, .1, 1.7] }, pine1: { hi: () => pine(1), lo: () => pine(1, 1), trunk: .5, top: [6.7, 5.2, .1, 1.8] }, pine2: { hi: () => pine(2), lo: () => pine(2, 1), trunk: .5, top: [1.9, 12.1, .1, 1.9] },
    pineS: { hi: () => pine(0, 0, 1), lo: () => pine(0, 1, 1), trunk: .5, top: [4.3, 8.2, .1, 1.7] },
    cedar: { hi: () => cedar(), lo: () => cedar(1), trunk: .5 }, cedarS: { hi: () => cedar(0, 1), lo: () => cedar(1, 1), trunk: .5 },
    gum: { hi: () => flower('bluegum', true), lo: () => flower('bluegum', true, 0, 1), trunk: .62, top: [1.0, 19.7, -.2, 1.9], at: 75 }, jac: { hi: () => flower('jacaranda', true), lo: () => flower('jacaranda', true, 0, 1), trunk: .42, top: [.2, 7.6, 0, 1.8] },
    willow: { hi: () => willow(), lo: () => willow(1), trunk: .5 }, bamboo: { hi: () => bamboo(), lo: () => bamboo(1), trunk: 1.2, at: 45, o: { lines: false } }, snag: { hi: snag, trunk: .4 },
    dusk0: { hi: () => dusk(0), lo: () => dusk(0, 1), trunk: .75, wing: 0 }, dusk1: { hi: () => dusk(1), lo: () => dusk(1, 1), trunk: .75, wing: 1 },
  };
  const SMALL = {
    shrub: [() => shrub(3), 170], azalea: [() => shrub(8, 1), 170], fern: [() => fern(), 80], wingfern: [() => fern(1), 80, { mode: 1 }], susuki: [susuki, 130, { lines: false }], reed: [reed, 130, { lines: false }], marram: [marram, 90, { lines: false }], hay: [meadowgrass, 70, { shadow: false, lines: false }],
    stone0: [() => boulder(4), 420], stone1: [() => boulder(7), 420], kelp: [kelp, 120, { shadow: false, lines: false }], eelgrass: [eelgrass, 60, { shadow: false, lines: false }], lily: [lily, 190, { shadow: false, lines: false }],
  };
  const batchOf = {};
  /* flowers are two batches that take turns: close to, drawn with key lines; further off, without, or thin stems would turn into black scribble */
  const duo = (hi, lo, at, o = {}) => { const speck = () => { const m = B.geo().color('#4a80c0').tri([0, 0, 0], [.001, 0, 0], [0, .001, 0]).mesh(); m.r = hi.r; return m; }, a = B.batch(hi, Object.assign({}, o, { lod: speck(), lodAt: at })), b = B.batch(speck(), Object.assign({}, o, { lod: lo, lodAt: at, lines: false, shadow: false }));
    return { a, b, get n() { return a.n; }, add(...q) { b.add(...q); return a.add(...q); }, set(i, q) { a.set(i, q); b.set(i, q); }, remove(i) { a.remove(i); b.remove(i); }, open(v) { a.o.open = b.o.open = v; } }; };
  const tree = (k, x, z, s = 1, yaw = 0, tint = 1, room) => {
    const T = TREES[k], y = L.h(x, z), b = batchOf[k] || (batchOf[k] = B.batch(T.hi().mesh(), Object.assign({ far: 1000, fixed: true, lod: T.lo && T.lo().mesh(), lodAt: T.at || 60 }, T.o))), o = { kind: k, x, z, y, s, yaw, b: [[b, b.add(x, y, z, yaw, s, { tint })]] };
    if (T.wing !== undefined) { const w = batchOf['w' + k] || (batchOf['w' + k] = B.batch(wings(T.wing).mesh(), { far: 420, fixed: true, mode: 1, lod: wings(T.wing, 1).mesh(), lodAt: 48 })); o.b.push([w, w.add(x, y, z, yaw, s, { tint })]); }
    o.wall = L.wall({ x, z, r: T.trunk * s, y0: y - 2, y1: y + (T.top ? T.top[1] * .62 : 9) * s });
    if (T.top) { const [a, h, c, r] = T.top, C1 = cos(yaw), S1 = sin(yaw); o.top = [x + (C1 * a + S1 * c) * s, y + h * s, z + (C1 * c - S1 * a) * s]; o.plat = L.platform({ x: o.top[0], z: o.top[2], r: r * s, y: o.top[1], tree: true }); }
    trees.push(o); hold(x, z, room || 2.4); return o;
  };
  const small = (k, x, y, z, s, yaw, tint) => { const [f, d, o] = SMALL[k], b = batchOf[k] || (batchOf[k] = B.batch(f().mesh(), Object.assign({ far: d }, o))); return [b, b.add(x, y, z, yaw, s, { tint })]; };

  const wild = q => {
    const grove = (x, z, k, o, a = 0, b = .32) => S(a, b, noise(x * k + o, z * k - o * 1.7)), road = (() => { const s = L.roads.flatMap(r => r.slice(1).map((p, i) => [r[i][0], r[i][1], p[0], p[1]])); return (x, z) => { let d = 1e9; for (const [a, b, c, e] of s) { const u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); d = min(d, hypot(x - a - u * t, z - b - v * t)); } return d; }; })();
    const HOMES = ['hither', 'bice', 'light', 'bent', 'bower', 'kiln', 'quarry', 'perse', 'once', 'lizard'].map(k => A[k]), spit = [A.spit, A.spitEnd];
    /* leave people, roads, gods and good views alone. m: how much further to keep off */
    const moth = B.gods && B.gods.list.slant.clear; const clear = (x, z, m = 0) => { if (moth && moth(x, z)) return false; for (const p of HOMES) if (hypot(x - p.x, z - p.z) < p.r + m) return false; if (far(A.slip, x, z) < 44 + m || far(A.slant, x, z) < 22 + m * .5 || far(A.jetty, x, z) < 16 + m || far(A.landing, x, z) < 10 + m || far(A.penguins, x, z) < 14 + m) return false;
      if (x < -590 && abs((z - spit[0].z) - (x - spit[0].x) * -.345) < 14 + m) return false; { const u = x - A.bice.x, v = z - A.bice.z, t = u * .56 - v * .83; if (m && t > 0 && t < 170 && abs(u * .83 + v * .56) < 9) return false; } return L.road(x, z) > (m ? 3.6 : 2.6); };
    const WIND = .62;                                                                                    // the wind has come from the same corner for as long as there have been pines
    /* try n places in a circle (or over the whole island); want() says how likely, 0..1 */
    const sow = (seed, n, [cx, cz, R], room, want, put) => { const r = B.rng(seed); let k = 0; for (let i = 0; i < n; i++) { const a = r() * TAU, d = sqrt(r()) * R, x = cx + cos(a) * d, z = cz + sin(a) * d, y = L.h(x, z), w = want(x, z, y); if (w > 0 && r() < w && free(x, z, room)) { put(x, z, y, r); k++; } else { r(); r(); } } return k; };
    const flat = (x, z, k = .8) => L.normal(x, z, 1.6)[1] > k, ALL = [0, 20, 880];
    const ice = (x, z) => hypot(x - A.ice.x, (z - A.ice.z) * 1.12);

    /* a few set by hand, for the first things you see */
    for (const [k, x, z, s, yaw] of [['pine0', -7, 556, 1.15, .1], ['pine2', 1, 543, 1.0, 1.9], ['pine1', 40, 566, 1.05, 3.5], ['pine0', 47, 553, .85, 2.6], ['pine0', 76, 543, 1.0, 5.4], ['pine2', -624, 312, 1.1, .4], ['pine0', -612, 344, 1.25, 5.9], ['pine1', 232, 692, 1.0, 1.2], ['pine0', 818, -190, .9, .7], ['pine1', 118, 296, 1.05, .5], ['jac', -14, 548, .9, 1], ['jac', -46, 492, 1.0, 2], ['jac', 96, 508, 1.05, .4], ['jac', 78, 462, 1.1, 3]]) if (L.h(x, z) > 2.2) tree(k, x, z, s, yaw, 1, 3);

    /* the old road: pines either side, not quite opposite each other, some long gone */
    const avenue = (pts, kinds, gap, off, seed) => { const r = B.rng(seed); let left = 6; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; while (left < l) { for (const s of [-1, 1]) { const o = off + r() * 2.6, t = left + r.range(-3, 3), x = a + u * t - v * o * s, z = b + v * t + u * o * s; if (r() < .74 && L.h(x, z) > 3 && clear(x, z, 4) && free(x, z, 2.6) && flat(x, z)) tree(r.pick(kinds), x, z, r.range(.8, 1.2), WIND + r.range(-.7, .7) + (r() < .2 ? PI : 0), r.range(.9, 1.12), 2.6); } left += gap * r.range(.8, 1.25); } left -= l; } };
    avenue([[-90, 440], [-200, 370], [-330, 340]], ['pine2', 'pine2', 'pine0'], 15, 5.4, 11); avenue([[-430, 250], [-560, 310], [-625, 326]], ['pine0', 'pine1', 'pine2'], 17, 5.6, 12); avenue([[50, 463], [70, 430], [110, 370], [122, 290]], ['jac', 'jac', 'pine0'], 21, 6, 13); avenue([[60, -158], [120, -170], [240, -220], [300, -262]], ['cedar'], 10, 5.6, 14); avenue([[-90, -280], [-110, -420], [-120, -455]], ['cedarS', 'pineS', 'snag'], 14, 5.2, 15); avenue([[214, 306], [300, 350], [330, 385]], ['pine0', 'jac'], 26, 6, 16);

    const near = (x, z) => .35 + .65 * S(150, 30, road(x, z));
    /* Slant's wood first: it wants the room */
    sow(21, 5200, [A.slant.x, A.slant.z, 196], 3.3, (x, z, y) => { const d = far(A.slant, x, z); if (y < 4 || !clear(x, z, 3)) return 0; return S(196, 120, d) * (.25 + .75 * S(150, 70, d)) * S(-.42, -.12, noise(x * .045, z * .045 + 7)) * .55; }, (x, z, y, r) => { if (trees.length < 520) tree(r() < .55 ? 'dusk0' : 'dusk1', x, z, r.range(.78, 1.2), r() * TAU, r.range(.85, 1.15), 3.3); });
    sow(22, 9000, ALL, 2.7, (x, z, y) => { if (y < 3.3 || y > 72 || far(A.slant, x, z) < 176 || far(A.vat, x, z) < 124 || ice(x, z) < 225 || !clear(x, z, 5) || !flat(x, z, .78)) return 0; const c = L.coast(x, z), sea = S(18, 30, c) * S(95, 50, c), rim = S(112, 124, far(A.lake, x, z)) * S(168, 140, far(A.lake, x, z)) * .5; return max(sea * grove(x, z, .017, 3, -.05, .25), rim * grove(x, z, .03, 9)) * near(x, z); }, (x, z, y, r) => tree(r.pick(y < 9 ? ['pine0', 'pine1', 'pine1'] : ['pine0', 'pine2', 'pine2']), x, z, r.range(.72, 1.25), WIND + r.range(-.55, .55), r.range(.88, 1.14), 2.7));
    sow(23, 8000, ALL, 3.1, (x, z, y) => { if (y < 7 || y > 66 || far(A.slant, x, z) < 200 || far(A.vat, x, z) < 160 || far(A.lake, x, z) < 142 || far(A.hither, x, z) < 112 || ice(x, z) < 240 || far(A.peak, x, z) < 215 || !clear(x, z, 6) || !flat(x, z)) return 0; return S(60, 90, L.coast(x, z)) * grove(x, z, .014, 20, -.02, .26) * near(x, z) * .8; }, (x, z, y, r) => tree('gum', x, z, r.range(.62, 1.12), r() * TAU, r.range(.92, 1.08), 3.1));
    sow(24, 6000, [A.peak.x - 40, A.peak.z + 20, 390], 2.3, (x, z, y) => { if (y < 30 || y > 160 || !clear(x, z, 4) || !flat(x, z, .70)) return 0; return S(28, 46, y) * S(160, 110, y) * grove(x, z, .019, 40, -.12, .2) * .8; }, (x, z, y, r) => tree(y + r.range(-14, 14) > 104 ? 'cedarS' : 'cedar', x, z, r.range(.6, 1.2) * (1 - S(80, 160, y) * .35), r() * TAU, r.range(.88, 1.14), 2.3));
    sow(25, 2600, [A.ice.x, A.ice.z, 330], 2.6, (x, z, y) => { const d = ice(x, z); if (d < 206 || y < 4 || y > 62 || !clear(x, z, 4) || !flat(x, z, .74)) return 0; return S(330, 215, d) * grove(x, z, .021, 70, -.1, .25) * .6; }, (x, z, y, r) => tree(r.pick(['cedarS', 'cedarS', 'pineS', 'snag']), x, z, r.range(.6, 1.05), r() * TAU, r.range(.92, 1.08), 2.6));
    sow(26, 700, [A.slip.x, A.slip.z, 130], 3, (x, z, y) => y > 8 && clear(x, z, 4) && flat(x, z, .74) ? S(130, 60, far(A.slip, x, z)) * .22 : 0, (x, z, y, r) => tree('snag', x, z, r.range(.6, 1.25), Math.atan2(x - A.slip.x, z - A.slip.z) - PI / 2 + r.range(-.4, .4), r.range(.9, 1.15), 3));       // they lean away from it
    sow(27, 1700, [A.vat.x, A.vat.z, 215], 1.9, (x, z, y) => { const d = far(A.vat, x, z); return y > 4 && d > 122 && clear(x, z, 4) && flat(x, z, .76) ? S(215, 150, d) * grove(x, z, .024, 60, -.02, .16) * .7 : 0; }, (x, z, y, r) => tree('bamboo', x, z, r.range(.7, 1.15), r() * TAU, r.range(.92, 1.1), 1.9));
    sow(28, 900, [A.lake.x, A.lake.z, 120], 3.6, (x, z, y) => y > 34.5 && y < 40 && clear(x, z, 3) ? .3 : 0, (x, z, y, r) => { if (!batchOf.willow || batchOf.willow.n < 24) tree('willow', x, z, r.range(.75, 1.15), r() * TAU, r.range(.94, 1.08), 3.6); });
    sow(29, 1600, [10, 440, 190], 3.4, (x, z, y) => y > 4 && y < 44 && clear(x, z, 6) && flat(x, z, .82) ? grove(x, z, .022, 33, .0, .25) * .16 : 0, (x, z, y, r) => tree('jac', x, z, r.range(.75, 1.2), r() * TAU, r.range(.96, 1.04), 3.4));

    /* undergrowth. it keeps company with the trees */
    const S1 = (seed, n, where, room, want, k, a, b, t0 = .86, t1 = 1.14, sink = .05) => sow(seed, n, where, room, want, (x, z, y, r) => { const s = r.range(a, b); small(typeof k === 'string' ? k : r.pick(k), x, y - sink, z, s, r() * TAU, r.range(t0, t1)); hold(x, z, room * .8); });
    S1(41, 3400, ALL, .8, (x, z, y) => y > 4 && y < 70 && far(A.slant, x, z) > 170 && far(A.vat, x, z) > 116 && ice(x, z) > 235 && clear(x, z, 1) && flat(x, z) ? grove(x, z, .03, 81, .05, .4) * near(x, z) * .42 : 0, ['shrub', 'shrub', 'azalea'], .7, 1.55);
    S1(42, 900, [30, 470, 150], .8, (x, z, y) => y > 4 && clear(x, z, .5) && flat(x, z) ? grove(x, z, .04, 15, .1, .4) * .5 : 0, ['azalea'], .6, 1.3);
    S1(43, 1500, [A.slant.x, A.slant.z, 175], .7, (x, z, y) => y > 4 && clear(x, z, .1) ? S(175, 40, far(A.slant, x, z)) * grove(x, z, .07, 5, -.2, .3) * .55 : 0, 'wingfern', .6, 1.35);
    for (const t of trees) { const r = B.rng(t.x * 13 + t.z * 7 | 0); if (/gum|cedar$/.test(t.kind) && r() < .55 && road(t.x, t.z) < 90) for (let i = r.int(1, 3); i--;) { const a = r() * TAU, d = r.range(1, 3), x = t.x + sin(a) * d, z = t.z + cos(a) * d; if (clear(x, z)) small('fern', x, L.h(x, z) - .05, z, r.range(.6, 1.1), r() * TAU, r.range(.85, 1.1)); } }
    S1(45, 5200, ALL, .6, (x, z, y) => y > 4 && y < 60 && far(A.slant, x, z) > 185 && far(A.vat, x, z) > 118 && ice(x, z) > 240 && clear(x, z, .4) && flat(x, z) ? grove(x, z, .027, 51, .02, .3) * S(130, 18, road(x, z)) * .62 : 0, 'susuki', .65, 1.2);
    S1(46, 3000, ALL, .5, (x, z, y) => y > 4 && y < 60 && far(A.slant, x, z) > 185 && ice(x, z) > 240 && clear(x, z) && flat(x, z) ? grove(x, z, .035, 24, -.02, .3) * S(60, 8, road(x, z)) * .75 : 0, 'hay', .8, 1.3);
    S1(47, 4200, ALL, .5, (x, z, y) => y > 1.7 && y < 4.4 && clear(x, z) && (x > -600 || y > 2.6) ? grove(x, z, .04, 71, -.1, .3) * S(260, 60, min(road(x, z), far(A.penguins, x, z))) * .8 : 0, 'marram', .7, 1.35);
    S1(48, 1800, [A.lake.x, A.lake.z, 116], .5, (x, z, y) => y > 32.7 && y < 34.7 ? grove(x, z, .05, 12, -.1, .25) * .55 : 0, 'reed', .8, 1.25, .86, 1.14, 0);
    sow(49, 520, [A.lake.x, A.lake.z, 104], 1.1, (x, z, y) => y < 32.6 && y > 25 ? grove(x, z, .035, 44, .0, .3) * .5 : 0, (x, z, y, r) => { small('lily', x, 34.05, z, r.range(.8, 1.5), r() * TAU, r.range(.92, 1.08)); hold(x, z, .9); });
    const rock = (x, z, y, r, s) => { small(r() < .5 ? 'stone0' : 'stone1', x, y - .12 * s, z, s, r() * TAU, r.range(.88, 1.12)); if (s > .55) { L.wall({ x, z, r: s * .82, y0: y - 3, y1: y + s * .5 }); L.platform({ x, z, r: s * .62, y: y + s * .52, tree: true }); } hold(x, z, s * .9); };
    sow(50, 5200, ALL, 1.2, (x, z, y) => { if (y < -3 || y > 150 || !clear(x, z, 2) || ice(x, z) < 210) return 0; const c = y < 3 ? grove(x, z, .03, 91, .22, .42) * .8 : y > 60 ? .30 : grove(x, z, .03, 91, .25, .5) * .22; return c * (y < 3 ? S(420, 120, road(x, z)) : near(x, z)); }, (x, z, y, r) => { const n = r.int(1, 3); for (let i = 0; i < n; i++) { const a = r() * TAU, d = i * r.range(1, 1.9); const X = x + cos(a) * d, Z = z + sin(a) * d; rock(X, Z, L.h(X, Z), r, r.range(.35, i ? .8 : y < 3 ? 2.3 : 1.5)); } });
    const lane = (x, z) => { const u = A.light.x - A.jetty.x, v = A.light.z - A.jetty.z, t = clamp(((x - A.jetty.x) * u + (z - A.jetty.z) * v) / (u * u + v * v)); return hypot(x - A.jetty.x - u * t, z - A.jetty.z - v * t); };      // the drowned road has to stay walkable
    const WET = [[150, 640, 150], [-120, 640, 150], [-620, 420, 190], [600, 330, 150]];
    WET.forEach((w, i) => { S1(60 + i, 900, w, 1.7, (x, z, y) => y < -7 && y > -24 && lane(x, z) > 13 ? grove(x, z, .03, 17, -.1, .2) * S(70, 14, lane(x, z)) * .7 + grove(x, z, .03, 17, .05, .3) * .3 : 0, 'kelp', .55, 1.35, .85, 1.15, .1); S1(70 + i, 700, w, .8, (x, z, y) => y < -1.7 && y > -9 && lane(x, z) > 5 ? grove(x, z, .05, 27, -.1, .3) * .6 : 0, 'eelgrass', .7, 1.4); });

    /* petals on the ground under every flowering tree */
    for (const t of trees) if (t.kind === 'jac') carpet(t, B.rng(t.x * 3 + t.z | 0), '#f4f8ff');

    /* patches of wild flowers you can gather seed from. [plant, x, z, radius, how many] */
    for (const [id, x, z, R, n] of [
      ['forgetmenot', 66, 440, 5, 20], ['forgetmenot', -4, 300, 5, 18], ['forgetmenot', -250, 396, 4, 14], ['bluebell', -84, 178, 7, 34], ['bluebell', -404, 170, 7, 30], ['bluebell', 176, 246, 5, 18], ['cornflower', 156, 396, 7, 28], ['cornflower', -236, 330, 6, 22], ['cornflower', 226, 118, 6, 22],
      ['borage', -46, 402, 4, 13], ['borage', 268, 350, 4, 12], ['nigella', -372, 306, 5, 20], ['nigella', 168, 160, 5, 18], ['gentian', 262, -206, 4, 18], ['gentian', 356, -240, 5, 20], ['woad', 372, 104, 5, 15], ['woad', -290, 372, 5, 14], ['seaholly', 150, 548, 5, 14], ['seaholly', -540, 306, 5, 14],
      ['agapanthus', -58, 540, 4, 9], ['agapanthus', 300, 396, 4, 9], ['hydrangea', -152, 386, 5, 8], ['hydrangea', 84, 384, 4, 6], ['hydrangea', 312, 330, 4, 7] ]) bunch(id, x, z, R, n, clear);
    for (const [k, id, x, z] of [['jac', 'jacaranda', -20, 440], ['jac', 'jacaranda', 96, 330], ['gum', 'bluegum', -110, 110], ['gum', 'bluegum', 300, 90]]) { let b = null, d = 1e9; for (const t of trees) if (t.kind === k && far(t, x, z) < d && !t.seed) { d = far(t, x, z); b = t; } if (b) { b.seed = true; patch(id, b.x, b.z, 1.6, []); } }
    /* and loose ones, so that the meadows have something to say between patches */
    const loose = (seed, n, id, want, a = .75, b = 1.15) => sow(seed, n, ALL, .5, (x, z, y) => y > 3.6 && clear(x, z) && flat(x, z) ? want(x, z, y) : 0, (x, z, y, r) => { grow(id, x, z, y, r()); hold(x, z, .35); });
    const lush = (x, z) => far(A.slant, x, z) > 175 && ice(x, z) > 235 ? S(70, 12, road(x, z)) : 0;
    loose(80, 2600, 'cornflower', (x, z, y) => y < 60 ? lush(x, z) * grove(x, z, .03, 7, .12, .34) * .6 : 0); loose(81, 2600, 'forgetmenot', (x, z, y) => y < 60 ? lush(x, z) * grove(x, z, .035, 63, .12, .34) * .6 : 0); loose(82, 2200, 'bluebell', (x, z, y) => y < 60 ? S(90, 10, road(x, z)) * grove(x, z, .014, 20, .05, .3) * .5 : 0); loose(83, 5000, 'gentian', (x, z, y) => y > 62 && y < 150 ? .22 * grove(x, z, .03, 30, .0, .3) : 0);
  };

  /* one wild plant that knows it is there */
  const grow = (id, x, z, y, v) => { const b = wilds[id] || (wilds[id] = duo(flower(id, true, id === 'hydrangea' ? 0 : undefined).mesh(), flower(id, true, id === 'hydrangea' ? 0 : undefined, 1).mesh(), 11, { far: 110, shadow: id !== 'forgetmenot' && id !== 'gentian' })), s = .78 + v * .42, yaw = v * 37; const p = { id, x, y: y - .03, z, v, s, yaw, wild: true, done: true, b, i: b.add(x, y - .03, z, yaw, s, { tint: .92 + v * .16 }) }; know(p); return p; };
  const know = p => { live.push(p); (by[p.id] = by[p.id] || []).push(p); const k = key(p.x, p.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); if (p.id === 'nigella' && !mists.some(m => hypot(m[0] - p.x, m[1] - p.z) < 4.5)) { mists.push([p.x, p.z, mist.add(p.x, p.y, p.z, 0, .8 + p.v * .5), p.v]); } };
  const cells = new Map();
  const carpet = (t, r, c) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 4.6 * t.s * sqrt((i + .5) / 13) * r.range(.8, 1.15), x = t.x + sin(a) * d, z = t.z + cos(a) * d, y = L.h(x, z); if (y > L.water(x, z)) (c === '#f4f8ff' ? fallen[0] : fallen[1]).add(x, y, z, r() * TAU, t.s * r.range(.9, 1.4), { tint: r.range(.94, 1.04) }); } };
  const bunch = (id, x, z, R, n, clear) => {
    const okay = (x, z) => { const y = L.h(x, z); return id === 'seaholly' ? y > 1.9 && y < 4.2 : y > 3.4 && y > L.water(x, z) && clear(x, z, 0) && L.normal(x, z)[1] > .8 && (id !== 'gentian' || y > 60); }; let best = null;
    for (let i = 0; i < 260 && !best; i++) { const a = i * 2.4, d = 3.4 * sqrt(i), X = x + cos(a) * d, Z = z + sin(a) * d; if (okay(X, Z) && okay(X + R * .7, Z) && okay(X - R * .7, Z) && okay(X, Z + R * .7) && okay(X, Z - R * .7) && !trees.some(t => far(t, X, Z) < 3)) best = [X, Z]; }
    if (!best) return; const r = B.rng(best[0] * 7 + best[1] * 3 | 0), all = [], big = id === 'hydrangea' ? .95 : id === 'agapanthus' ? .6 : .26;
    for (let i = 0; i < n * 5 && all.length < n; i++) { const a = r() * TAU, d = R * r() ** .62 * 1.15, X = best[0] + cos(a) * d * 1.25, Z = best[1] + sin(a) * d * .85; if (okay(X, Z) && free(X, Z, big)) { all.push(grow(id, X, Z, L.h(X, Z), r())); hold(X, Z, big); } }
    patch(id, best[0], best[1], R, all); };
  /* gathering seed: once a day from each patch. the flowers shut until tomorrow, so you can see that you have been */
  const patch = (id, x, z, r, all) => {
    const o = { id, x, z, r, all, key: 'seed' + patches.length }, at = [0, 0, 0], shut = () => { const k = B.s.flags[o.key] === B.s.day ? .5 : 1; for (const p of all) { p.shut = k < 1; p.b.set(p.i, { grow: k }); } }; o.fresh = shut; patches.push(o); shut();
    o.act = B.act.add({ r: 2.2, label: 'Gather seed', when: () => abs(P.x - x) < r + 4 && abs(P.z - z) < r + 4 && B.s.flags[o.key] !== B.s.day, at() { const dx = P.x - x, dz = P.z - z, k = min(1, r / (hypot(dx, dz) || 1)); at[0] = x + dx * k; at[2] = z + dz * k; at[1] = L.h(at[0], at[2]); return at; },
      go() { B.s.flags[o.key] = B.s.day; const n = 2 + floor(Math.random() * 3); give(id, n); for (let i = 0; i < 14; i++) puff(at[0] + (Math.random() - .5) * 2.4, at[1] + .3 + Math.random() * .6, at[2] + (Math.random() - .5) * 2.4, .07, 2.4); shut(); } }); };

  /* once everyone else has built what they are going to build, anything of ours that is in the way goes */
  const makeWay = () => {
    const spots = []; const add = l => { for (const p of l || []) if (p && p.x !== undefined && p.z !== undefined) spots.push(p); }; if (B.wilds) add(B.wilds.stones); if (B.places) { add(B.places.signs); add(Object.values(B.places.spots || {}).flat()); }
    for (const t of trees) { t.wall.off = true; if (t.plat) t.plat.off = true; }
    let n = 0; for (const t of trees) { const p = [t.x, t.z]; L.bump(p, t.y + .2, .9, 5); const g = L.ground(t.x, t.z, t.y + 12); if (hypot(p[0] - t.x, p[1] - t.z) > .01 || (g.on && !g.on.tree) || spots.some(s => far(t, s.x, s.z) < 2.6)) { for (const [b, i] of t.b) b.remove(i); t.gone = true; n++; } }
    for (const t of trees) if (!t.gone) { t.wall.off = false; if (t.plat) t.plat.off = false; } B.flora.trees = trees.filter(t => !t.gone); B.flora.moved = n;
  };

  /* ---------- 6. sowing and growing ---------- */
  const species = {};
  /*   seconds to full size, elbow room, and anything it insists on */
  for (const [id, grow, room, more] of [['forgetmenot', 40, .34], ['bluebell', 55, .30], ['cornflower', 55, .34], ['delphinium', 100, .60], ['agapanthus', 100, .70], ['hydrangea', 150, 1.15], ['nigella', 60, .36], ['gentian', 90, .34, { low: 60 }], ['poppy', 150, .50, { low: 110 }], ['jacaranda', 240, 3.6, { tree: 1 }], ['morningglory', 80, .75], ['borage', 65, .55], ['woad', 75, .50], ['bluegum', 300, 3.2, { tree: 1 }], ['seaholly', 90, .55, { sand: 1 }], ['moonflower', 120, 1.0]]) species[id] = Object.assign({ id, grow, room }, more);
  const soil = (x, z) => floor(clamp(.5 + .75 * noise(x * .021 + 5, z * .021) + .12 * noise(x * .3, z * .3), 0, .999) * 4);          // what is in the ground decides the colour of a hydrangea
  const bed = (id, k = 0) => { const n = id + k; if (beds[n]) return beds[n]; const v = id === 'hydrangea' ? k : undefined, hi = flower(id, false, v).mesh(), lo = flower(id, false, v, 1).mesh(); return beds[n] = species[id].tree ? B.batch(hi, { far: 1000, fixed: true, lod: lo, lodAt: 60 }) : duo(hi, lo, 11, { far: 160 }); };
  /* the ground here, or an island in the air if that is what Near is standing on */
  const footing = (x, z, y) => { const h = L.h(x, z); if (y === undefined) y = hypot(x - P.x, z - P.z) < 14 ? P.y + .8 : h + .4; const g = L.ground(x, z, max(y, h)); return g.on && g.on.tree ? { y: h, on: null } : g; };
  const earth = p => p.soil !== undefined ? p.soil : !p.moving && p.y > L.h(p.x, p.z) + 25 && (p.r ? p.r > 3 : min(p.w, p.d) > 5);
  const can = (id, x, z) => {
    const s = species[id], g = footing(x, z), h = g.y; if (!s) return 'rock'; if (hypot(x - P.x, z - P.z) < 14 && abs(h - P.y) > 2.5) return 'rock';
    if (g.on) { if (!earth(g.on)) return 'built'; if (s.sand) return 'notsand'; }
    else { if (h < L.water(x, z) + .12) return 'water'; const k = L.kind(x, z), ny = L.normal(x, z)[1], high = s.low;
      if (L.road(x, z) < 1.2 && h > 1.2 && k !== 'sand') return 'built'; if (s.sand) { if (k !== 'sand' && !(h < 4.4 && L.grass(x, z) < .3)) return 'notsand'; } else if (k === 'sand') return 'sand';
      if (k === 'ice' || (k === 'snow' && !high) || ny < (high ? .60 : s.tree ? .80 : .72)) return 'rock'; }
    if (s.low && h < s.low) return 'low';
    for (const t of trees) if (!t.gone && abs(t.x - x) < 9 && far(t, x, z) < (s.tree ? 3.4 : .85) * max(.7, t.s)) return 'crowded';
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(key(x + i * 8, z + j * 8)) || []) if (abs(p.y - h) < 3 && hypot(p.x - x, p.z - z) < (p.wild ? .22 : s.tree && species[p.id].tree ? 5 : s.tree || species[p.id].tree ? .9 : (s.room + species[p.id].room) * .5)) return 'crowded';
    const q = [x, z]; L.bump(q, h + .05, s.tree ? .7 : .12, s.tree ? 6 : .8); return hypot(q[0] - x, q[1] - z) > .001 ? 'built' : ''; };
  const give = (id, n = 1) => { B.s.seeds[id] = (B.s.seeds[id] || 0) + n; B.emit('seed', id, n); };

  const growing = [];
  const enter = (rec, isNew) => {
    const [id, x, z, born, v, up] = rec, s = species[id]; if (!s) return null; const y = (up === undefined ? L.h(x, z) : up) - .02, k = id === 'hydrangea' ? soil(x, z) : 0, b = bed(id, k), size = (s.tree ? .82 : .86) + v * .3, yaw = v * 41;
    const p = { id, x, y, z, born, v, s: size, yaw, b, u: 0, open: -1, done: false, tree: !!s.tree, i: b.add(x, y, z, yaw, size, { grow: 0, tint: .94 + v * .12, phase: v }) }; know(p);
    if (!isNew && (Date.now() - born) / 1000 > s.grow || born > Date.now() + 6e4) finish(p, true); else growing.push(p); return p; };
  /* fully grown: now it does whatever it does */
  const finish = p => { p.done = true; p.b.set(p.i, { grow: 1 }); if (p.id === 'delphinium') B.updrafts.push({ x: p.x, z: p.z, r: 4.6, y0: p.y, y1: p.y + 44, v: 16, flower: p });
    if (p.tree) { const T = TREES[p.id === 'bluegum' ? 'gum' : 'jac'], [a, h, c, r] = T.top, C1 = cos(p.yaw), S1 = sin(p.yaw), t = { x: p.x, z: p.z, y: p.y, s: p.s, kind: p.id, sown: true }; L.wall({ x: p.x, z: p.z, r: T.trunk * p.s, y0: p.y - 2, y1: p.y + h * .62 * p.s }); L.platform({ x: p.x + (C1 * a + S1 * c) * p.s, z: p.z + (C1 * c - S1 * a) * p.s, r: r * p.s, y: p.y + h * p.s, tree: true }); if (p.id === 'jacaranda' && abs(p.y - L.h(p.x, p.z)) < 1) carpet(t, B.rng(p.v * 1e4 | 0), 'sown'); } };
  const plant = (id, x, z) => {
    if (!(B.s.seeds[id] > 0) || can(id, x, z)) return false; B.s.seeds[id]--; const s = species[id], now = Date.now(), turn = Math.random() * TAU, want = B.s.gifts.metres ? 7 : 1; let n = 0;
    for (let i = 0; i < 40 && n < want; i++) { const d = i ? s.room * (s.tree ? 1.7 : 1.05) * sqrt(i + .3) * (.92 + Math.random() * .3) : 0, a = turn + i * 2.39996 + Math.random() * .3, X = +(x + sin(a) * d).toFixed(2), Z = +(z + cos(a) * d).toFixed(2); if (i && can(id, X, Z)) continue;
      const g = footing(X, Z), rec = [id, X, Z, now + n * 160, +Math.random().toFixed(3)]; if (g.on) rec.push(+g.y.toFixed(2)); B.s.plants.push(rec); enter(rec, true); for (let k = 0; k < 4; k++) puff(X, g.y + .1, Z, .05, 1.1, .5); n++; }
    B.emit('planted', id, x, z, n); return true; };
  const near = (id, x, z, r) => { let n = 0; for (const p of by[id] || []) if (!p.wild && p.done && hypot(p.x - x, p.z - z) <= r) n++; return n; };

  /* the shader grows a stem over the first .72 of `grow` and opens flowers over the last half. this finds the value that gives height u (0..1) */
  const stemFor = u => { let a = 0, b = .48; for (let i = 0; i < 12; i++) { const t = (a + b) / 2, k = t - 1; if (1 + 2.2 * k * k * k + 1.2 * k * k < u) a = t; else b = t; } return a * .72; };
  const growAll = dt => { const now = Date.now(), quick = B.s.gifts.vat; for (let i = growing.length; i--;) { const p = growing[i], s = species[p.id], sec = (now - p.born) / 1000; if (sec < 0) continue; { const dx = p.x - B.player.x, dz = p.z - B.player.z; if (dx*dx + dz*dz < 900) B.spark(p.x, p.y + .12 + (p.u || 0) * (HEAD[p.id] || 1) * p.s, p.z, .17 + .05 * sin(B.t * 2.4 + p.v * 9), PALE1, .55 + .35 * sin(B.t * 2.4 + p.v * 9)); }
      if (p.open < 0) { const a = clamp(sec / (quick ? (p.tree ? 3 : 1.5) : s.grow)), u = quick ? S(0, 1, a) : .13 * S(0, 1.3, sec) + .87 * (a * .45 + .55 * a * a * (3 - 2 * a)); p.u = B.damp(p.u, u, quick ? 9 : 3, dt); p.g = stemFor(p.u * .997); p.b.set(p.i, { grow: max(.005, p.g) }); if (a >= 1 && p.u > .97) p.open = 0; }
      else { const was = p.open; p.open += dt / (p.tree ? 4 : 2.3); p.b.set(p.i, { grow: lerp(p.g, 1, min(1, p.open)) }); if (was < .36 && p.open >= .36) { shed(p); B.emit('bloomed', p.id, p.x, p.z); } if (p.open >= 1) { growing.splice(i, 1); finish(p); } } } };
  /* the breath a plant lets out as it opens */
  const HEAD = { forgetmenot: .4, bluebell: .8, cornflower: .9, delphinium: 1.3, agapanthus: 1.45, hydrangea: 1.0, nigella: .7, gentian: .35, poppy: 1.0, jacaranda: 6, morningglory: 1.2, borage: .8, woad: 1.15, bluegum: 16, seaholly: .7, moonflower: 1.4 };
  const shed = p => { const h = HEAD[p.id] * p.s, r = p.tree ? 3.6 : .22 + h * .1; for (let i = 0; i < (p.tree ? 40 : 12); i++) { const a = i * 2.4; puff(p.x + sin(a) * r * Math.random(), p.y + h * (.85 + Math.random() * .3), p.z + cos(a) * r * Math.random(), p.tree ? .16 : .075, 3.2, .35); } };

  /* a ring of quick small flowers, for when somebody lands hard */
  const rings = [];
  const burst = (x, z) => { const y0 = footing(x, z).y; if (y0 < L.water(x, z)) return; const r = { t: 0, l: [] }; for (let i = 0; i < 38; i++) { const a = i * 2.39996, d = .7 + 4.4 * sqrt(i / 38) * (.9 + Math.random() * .2), X = x + sin(a) * d, Z = z + cos(a) * d, g = L.ground(X, Z, y0 + 1); if (abs(g.y - y0) > 2.2 || g.y < L.water(X, Z)) continue; r.l.push({ i: daisies.add(X, g.y - .02, Z, a * 3, .7 + Math.random() * .7, { grow: 0 }), d: d * .10, s: .7 + Math.random() * .7, end: 13 + Math.random() * 6 }); } rings.push(r); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; puff(x + sin(a) * 1.4, y0 + .15, z + cos(a) * 1.4, .09, 1.6, .9); } B.emit('burst', x, z); };
  const ringAll = dt => { for (let k = rings.length; k--;) { const r = rings[k]; r.t += dt; let on = 0; for (const f of r.l) { if (f.gone) continue; const t = r.t - f.d; on++; if (t < 0) continue; if (t < 1.1) daisies.set(f.i, { grow: min(1, t / 1.1) }); else if (t > f.end) { const s = f.s * (1 - S(f.end, f.end + 1.6, t)); if (s < .02) { daisies.remove(f.i); f.gone = true; } else daisies.set(f.i, { scale: s }); } else if (!f.set) { f.set = true; daisies.set(f.i, { grow: 1 }); } } if (!on) rings.splice(k, 1); } };

  /* ---------- 7. what plants do ---------- */
  /* drifting motes: a small fixed pool */
  const MO = new Float32Array(260 * 9); let mo = 0;                                                       // x y z  vx vy vz  life most size
  const puff = (x, y, z, size, life, v = .25) => { const k = mo++ % 260 * 9, a = Math.random() * TAU; MO[k] = x; MO[k + 1] = y; MO[k + 2] = z; MO[k + 3] = sin(a) * v * (.4 + Math.random()); MO[k + 4] = v * (.7 + Math.random()); MO[k + 5] = cos(a) * v * (.4 + Math.random()); MO[k + 6] = MO[k + 7] = life * (.7 + Math.random() * .6); MO[k + 8] = size * (.7 + Math.random() * .7); };
  const ringing = [];
  const brush = p => {                                                                                      // Near walks through something
    if (p.shut || !p.done) return; if (p.id === 'bluebell' && B.t - (p.rang || -9) > .9) { p.rang = B.t; ringing.push(p); B.emit('bell', { x: p.x, y: p.y + .8, z: p.z, note: clamp(.5 + .5 * sin(p.x * .37 + 1.3 * sin(p.z * .11)) * cos(p.z * .29)) }); if (Math.random() < .5) puff(p.x, p.y + .75 * p.s, p.z, .05, 1.6, .2); }
    if (p.id === 'borage' && B.t - (p.rang || -9) > 4) { p.rang = B.t; if (!(P.courage > 1)) for (let i = 0; i < 12; i++) puff(P.x + (Math.random() - .5) * .8, P.y + .3 + Math.random() * 1.2, P.z + (Math.random() - .5) * .8, .06, 1.8, .5); P.courage = 20; } };
  let first = true, glory = 1, moon = 0, fog = 0;
  const update = dt => {
    if (first) { first = false; makeWay(); }
    growAll(dt); ringAll(dt); const h = B.sky.hour;
    if (P.mode === 'walk' || P.mode === 'air' || P.mode === 'glide') if (P.pace > .7 || P.mode !== 'walk') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = cells.get(key(P.x + i * 8, P.z + j * 8)); if (l) for (const p of l) if ((p.id === 'bluebell' || p.id === 'borage') && hypot(p.x - P.x, p.z - P.z) < .75 && P.y - p.y < 1.1 && P.y - p.y > -1) brush(p); }
    for (let i = ringing.length; i--;) { const p = ringing[i], t = B.t - p.rang; p.b.set(p.i, { yaw: p.yaw + (t < 1.6 ? sin(t * 15) * (B.calm ? .08 : .30) * exp(-t * 2.6) : 0) }); if (t >= 1.6) ringing.splice(i, 1); }
    glory = B.damp(glory, S(5.3, 6.4, h) * S(18.4, 17.2, h), .8, dt); moon = B.damp(moon, B.sky.isOnce() ? 1 : 0, .45, dt); if (beds.morningglory0) beds.morningglory0.open(glory); if (beds.moonflower0) beds.moonflower0.open(moon);
    fog = B.damp(fog, max(S(4.7, 5.6, h) * S(8.2, 6.9, h), S(17.9, 18.7, h) * S(21.2, 20.2, h)), .5, dt); mist.on = fog > .02;
    if (mist.on) { const e = B.view ? B.view.eye : B.cam.eye, l = B.view ? B.view.at : B.cam.at, yaw = Math.atan2(e[0] - l[0], e[2] - l[2]); for (const m of mists) if (abs(m[0] - e[0]) < 130 && abs(m[1] - e[2]) < 130) { const d = hypot(m[0] - e[0], m[1] - e[2]); mist.set(m[2], { yaw, x: m[0] + sin(B.t * .11 + m[3] * 9) * (B.calm ? 0 : 1.1), z: m[1] + cos(B.t * .09 + m[3] * 7) * (B.calm ? 0 : 1.1), grow: max(.005, .34 * clamp(fog * 1.6 - m[3] * .5) * S(2.5, 7, d)) }); } }
    for (let k = 0; k < MO.length; k += 9) if (MO[k + 6] > 0) { MO[k + 6] -= dt; const f = exp(-1.1 * dt); MO[k + 3] *= f; MO[k + 4] = MO[k + 4] * f + .06 * dt; MO[k + 5] *= f; MO[k] += (MO[k + 3] + sin(B.t * 1.4 + k) * .10) * dt; MO[k + 1] += MO[k + 4] * dt; MO[k + 2] += (MO[k + 5] + cos(B.t * 1.1 + k) * .10) * dt; }
  };
  const PALE1 = C('#d6e8ff'), BEE = C('#f2f8ff'), SHOOT = [C('#cfe2ff'), C('#8fb4ff'), C('#ffffff'), C('#a4b0ff')], FALL = [C('#eaf2ff'), C('#88a4ff')];
  const draw = () => {
    const t = B.t, h = B.sky.hour, day = S(5.6, 7, h) * S(19, 17.6, h), eye = B.view ? B.view.eye : B.cam.eye, X = eye[0], Z = eye[2];
    for (let k = 0; k < MO.length; k += 9) if (MO[k + 6] > 0) { const a = MO[k + 6] / MO[k + 7]; B.spark(MO[k], MO[k + 1], MO[k + 2], MO[k + 8], PALE1, min(1, a * 2.5) * .9); }
    /* bees, or something that has decided to behave like bees */
    if (day > .05) { let n = 0; for (const id of ['cornflower', 'borage']) for (const p of by[id] || []) { if (n > 22) break; if (p.v > (p.wild ? .4 : .75) || p.shut || !p.done || abs(p.x - X) > 32 || abs(p.z - Z) > 32) continue; n++; const o = p.v * 90, sit = S(.15, .5, sin(t * .5 + o)), r = .55 * (1 - sit) + .07, x = p.x + sin(t * 2.3 + o) * r + .25 * sin(t * .9 + o * 2) * (1 - sit), z = p.z + cos(t * 1.9 + o * 1.7) * r, y = p.y + HEAD[id] * p.s + .1 + .22 * sin(t * 3.1 + o) * (1 - sit); B.spark(x, y, z, .075, BEE, day * .95); B.spark(x - .045 * cos(t * 2.3 + o), y - .01, z + .045 * sin(t * 1.9 + o), .05, PALE1, day * .5); } }
    /* agapanthus: fireworks for people who do not like bangs */
    const dark = max(S(19.6, 20.6, h), S(5, 4.2, h)); if (dark > .02) { let n = 0; for (const p of by.agapanthus || []) { if (n >= (B.calm ? 2 : 7)) break; if (p.shut || !p.done || abs(p.x - X) > 70 || abs(p.z - Z) > 70) continue; const per = 8 + p.v * 6, q = t + p.v * 97, u = q % per, k = floor(q / per); if (u > 5.2) continue; n++; const top = p.y + 1.6 * p.s, H = 3.2 + 2.6 * ((p.v * 7 + k * .37) % 1), sx = sin(p.v * 50 + k) * .8, sz = cos(p.v * 50 + k * 2) * .8, c = SHOOT[(k + floor(p.v * 9)) % 4];
        if (u < 1.5) { for (let j = 0; j < 4; j++) { const w = clamp(u - j * .07, 0, 1.5) / 1.5, e = 1 - (1 - w) ** 2; B.spark(p.x + sx * e, top + H * e, p.z + sz * e, .17 - j * .025, c, dark * (1 - j * .22) * S(0, .2, u)); } continue; }
        if (p.bang !== k) { p.bang = k; if (u < 1.8) B.audio && B.audio.sfx && B.audio.sfx('firework', { x: p.x, y: top + H, z: p.z, gain: .8 }); }
        const w = u - 1.5, R = 2.9 * (1 - exp(-w * 1.5)), a = dark * S(0, .25, w) * (1 - w / 3.7) ** 1.2; for (let j = 0; j < 26; j++) { const y = 1 - 2 * (j + .5) / 26, s = sqrt(1 - y * y), f = j * 2.4 + k; B.spark(p.x + sx + sin(f) * s * R, top + H + y * R - .10 * w * w, p.z + sz + cos(f) * s * R, .21, c, a); for (const [q, m] of [[.84, .13], [.70, .08]]) B.spark(p.x + sx + sin(f) * s * R * q, top + H + y * R * q - .08 * w * w * q, p.z + sz + cos(f) * s * R * q, m, c, a * .55); } } }
    /* the air above a delphinium is on its way up */
    { let n = 0; for (const p of by.delphinium || []) { if (n >= 7) break; if (!p.done || abs(p.x - X) > 90 || abs(p.z - Z) > 90) continue; n++; for (let j = 0; j < 7; j++) { const u = (t * .085 + j / 7 + p.v) % 1, a = u * 9 + j * 2 + p.v * 6, r = .3 + u * 1.5; B.spark(p.x + sin(a) * r, p.y + 1.6 + u * 40, p.z + cos(a) * r, .10 + u * .16, PALE1, sin(u * PI) * .5); } } }
    /* jacarandas let go of a few petals at a time */
    { let n = 0; for (let l = 0; l < 2; l++) for (const p of l ? by.jacaranda || [] : jacs) { if (n >= 7) break; if (p.gone || (l && !p.done) || abs(p.x - X) > 55 || abs(p.z - Z) > 55) continue; n++; for (let j = 0; j < 11; j++) { const per = 7 + (j * 1.7) % 4, u = ((t + j * 3.1 + p.x) % per) / per, a = j * 2.4 + floor((t + j * 3.1 + p.x) / per) * 1.7, r = 3.3 * p.s * sqrt(((j * .618) % 1)), y0 = p.y + 5.4 * p.s, x = p.x + sin(a) * r + sin(u * 11 + j) * .5 + u * 1.3, z = p.z + cos(a) * r + cos(u * 9 + j) * .4, y = lerp(y0, p.y + .05, u); const e = hypot(x - X, y - eye[1], z - Z); if (e > 2) B.spark(x, y, z, .11 + .04 * sin(u * 30 + j), FALL[l], -min(1, u * 8, e * .5 - 1) * .95); } } }
    if (moon > .1) for (const p of by.moonflower || []) if (p.done && abs(p.x - X) < 60 && abs(p.z - Z) < 60) for (let j = 0; j < 5; j++) { const u = (t * .11 + j / 5 + p.v) % 1, a = j * 2.4 + t * .2; B.spark(p.x + sin(a) * .7, p.y + .5 + u * 2.2, p.z + cos(a) * .5, .07, BEE, moon * sin(u * PI) * .8); }
  };
  let jacs = [];

  const kept = {};
  B.flora = {
    species, can, plant, give, near, burst, patches, trees, soil,
    mesh: id => kept[id] || (kept[id] = flower(id).mesh()),
    init() {
      mist = B.batch(mistband().mesh(), { far: 120, lines: false, shadow: false, fixed: true }); mist.on = false; fallen = [B.batch(petalfall().mesh(), { far: 90, shadow: false, lines: false, tint: B.lin('#eef5ff') }), B.batch(petalfall().mesh(), { far: 90, shadow: false, lines: false, tint: B.lin('#a9b4ff') })]; daisies = B.batch(daisy().mesh(), { far: 90 });
      wild(); jacs = trees.filter(t => t.kind === 'jac'); for (const r of B.s.plants) enter(r, false);
      B.on('day', () => { for (const p of patches) p.fresh(); });
      B.on('land', e => { if (e && e.h > 14 && B.s.gifts.mistook && P.mode !== 'swim') burst(P.x, P.z); });
      B.on('jump', () => { for (const p of by.delphinium || []) if (p.done && !p.shut && abs(p.y - P.y) < 2 && hypot(p.x - P.x, p.z - P.z) < 1.9 && !P.carry) { P.lift(27); P.plain = false; for (let i = 0; i < 18; i++) puff(p.x, p.y + .4 + i * .09, p.z, .09, 1.6, .9); B.emit('thrown', p.x, p.z); break; } });
    }, update, draw,
  };
})();
