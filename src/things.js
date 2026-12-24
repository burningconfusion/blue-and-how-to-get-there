/* Lost property. Twenty-four small blue things from somewhere else, where each one ended up, and fifty strays.

   Part 1, the workbench: flat pictures printed on to curved surfaces.
   Part 2, the things themselves. Every model faces +z, is centred on the origin and is about 60 cm across.
   Part 3, where they are, and what they are lying on.
   Part 4, the strays: where, and how they feel about you. */
(() => {
  const { sin, cos, PI, hypot, max, min, abs, floor, sqrt, atan2 } = Math, TAU = PI * 2, T = B.things = {};
  const INK = '#0f2360', NAVY = '#1a3488', PRUS = '#12397c', ULTRA = '#2743cc', COB = '#2f63dd', AZ = '#3f8fe8', CER = '#2fa0dc', SKY = '#86c0f2', ICE = '#c6e2f7', PAPER = '#eff6fc', SLATE = '#5d7399', STEEL = '#9db6d8', VIO = '#5058cc';

  /* ---- 1. workbench ---- */

  /* any simple outline into triangles, by cutting off its ears */
  const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i+1) % p.length]; a += p[i][0]*q[1] - q[0]*p[i][1]; } return a / 2; };
  const ccw = p => area(p) < 0 ? p.slice().reverse() : p;
  const ears = p => {
    const ix = p.map((_, i) => i), out = [], cr = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]); let guard = 0;
    while (ix.length > 3 && guard++ < 900) { let cut = false;
      for (let i = 0; i < ix.length; i++) { const n = ix.length, a = p[ix[(i+n-1)%n]], b = p[ix[i]], c = p[ix[(i+1)%n]]; if (cr(a, b, c) <= 1e-12) continue;
        let ok = true; for (const k of ix) { const q = p[k]; if (q === a || q === b || q === c) continue; if (cr(a, b, q) > -1e-12 && cr(b, c, q) > -1e-12 && cr(c, a, q) > -1e-12) { ok = false; break; } }
        if (ok) { out.push([a, b, c]); ix.splice(i, 1); cut = true; break; } }
      if (!cut) break; }
    if (ix.length >= 3) for (let i = 1; i < ix.length-1; i++) out.push([p[ix[0]], p[ix[i]], p[ix[i+1]]]); return out;
  };

  /* art(g, f, fine): draw in (u, v) on the surface f(u, v) => [x, y, z]. u goes right and v goes up as you look at it.
     k is how far off the surface, in layers. fine: longest edge before it is bent to follow the surface. up: start this far off. */
  const LAY = .0016;
  const art = (g, f, fine = 9, up = 0) => {
    const nrm = (u, v) => { const e = .002, a = f(u+e, v), b = f(u-e, v), c = f(u, v+e), d = f(u, v-e), p = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], q = [c[0]-d[0], c[1]-d[1], c[2]-d[2]], n = [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]], l = hypot(...n) || 1; return [n[0]/l, n[1]/l, n[2]/l]; };
    const tri = (a, b, c, k, back) => {
      const ab = hypot(a[0]-b[0], a[1]-b[1]), bc = hypot(c[0]-b[0], c[1]-b[1]), ca = hypot(a[0]-c[0], a[1]-c[1]), m = max(ab, bc, ca), mid = (p, q) => [(p[0]+q[0])/2, (p[1]+q[1])/2];
      if (m > fine) { if (m === ab) { const q = mid(a, b); tri(a, q, c, k, back); tri(q, b, c, k, back); } else if (m === bc) { const q = mid(b, c); tri(a, b, q, k, back); tri(a, q, c, k, back); } else { const q = mid(c, a); tri(a, b, q, k, back); tri(q, b, c, k, back); } return; }
      const s = [a, b, c].map(q => { const n = nrm(...q), p = f(...q), o = k*LAY + (back ? -up : up); return [[p[0]+n[0]*o, p[1]+n[1]*o, p[2]+n[2]*o], back ? n.map(x => -x) : n]; });
      back ? g.tri(s[0][0], s[2][0], s[1][0], s[0][1], s[2][1], s[1][1]) : g.tri(s[0][0], s[1][0], s[2][0], s[0][1], s[1][1], s[2][1]);
    };
    const A = {
      poly(p, c, k = 1, back) { if (c) g.color(c, g.e); for (const t of ears(ccw(p))) tri(...t, k, back); return A; },
      dot(u, v, r, c, k = 1, n = 10, ry = r) { return A.poly(Array.from({ length: n }, (_, i) => [u + r*cos(i/n*TAU), v + ry*sin(i/n*TAU)]), c, k); },
      box(u, v, w, h, c, k = 1) { return A.poly([[u-w/2, v-h/2], [u+w/2, v-h/2], [u+w/2, v+h/2], [u-w/2, v+h/2]], c, k); },
      line(p, w, c, k = 1, shut) { if (c) g.color(c, g.e); const W = typeof w === 'function' ? w : () => w, n = p.length, m = shut ? n : n-1;                            // a brush line
        const side = i => { const a = shut ? p[(i+n-1)%n] : p[max(0, i-1)], b = shut ? p[(i+1)%n] : p[min(n-1, i+1)], q = p[i%n]; let dx = b[0]-a[0], dy = b[1]-a[1], l = hypot(dx, dy) || 1; const h = W(i/(n-1))/2, e1 = [q[0]-a[0], q[1]-a[1]], l1 = hypot(...e1); let s = 1; if (l1 > 1e-6) s = 1 / max(.5, (e1[0]*dx + e1[1]*dy) / (l1*l)); return [[q[0]+dy/l*h*s, q[1]-dx/l*h*s], [q[0]-dy/l*h*s, q[1]+dx/l*h*s]]; };
        for (let i = 0; i < m; i++) { const a = side(i), b = side(shut ? (i+1)%n : i+1); tri(a[0], b[0], b[1], k); tri(a[0], b[1], a[1], k); } return A; },
      ring(u, v, r, w, c, k = 1, n = 18) { return A.line(Array.from({ length: n }, (_, i) => [u + r*cos(i/n*TAU), v + r*sin(i/n*TAU)]), w, c, k, true); },
      text(s, u, v, h, c, w = .16, k = 1, a = 0) { const q = h/6, W = s.length*q*5.6 - q*1.6, ca = cos(a), sa = sin(a); let x = -W/2;                                    // centred on u, v
        for (const ch of s) { for (const st of FONT[ch] || []) { const p = []; for (let i = 0; i < st.length; i += 2) { const X = x + st[i]*q, Y = (st[i+1]-3)*q; p.push([u + X*ca - Y*sa, v + X*sa + Y*ca]); } A.line(p, h*w, c, k); } x += q*5.6; } return A; },
    }; return A;
  };
  const FONT = { A: ['002640', '1232'], B: ['00063645443303', '3342413000'], C: ['4536160501103041'], D: ['00062644422000'], E: ['40000646', '0333'], F: ['000646', '0333'], G: ['45361605011030414323'], H: ['0006', '4046', '0343'], I: ['2026'], K: ['0006', '460240'], L: ['060040'], M: ['0006234640'], N: ['00064046'], O: ['103041453616050110'], P: ['00063645443303'], R: ['00063645443303', '2340'], S: ['011030414233130405163645'], T: ['0646', '2026'], U: ['060110304146'], V: ['062046'], W: ['0610243046'], 0: ['103041453616050110'], 1: ['152620', '1030'], 2: ['051636454400 40'.replace(' ', '')], 4: ['30360242'], 5: ['460603334241301001'] };

  /* a thin sheet cut to an outline and laid on the surface f: front, back and edge */
  const sheet = (g, p, f, t, c, back = c, edge = c, fine = 9) => {
    p = ccw(p); const F = art(g, f, fine, t/2); F.poly(p, c, 0).poly(p, back, 0, true); g.color(edge, g.e);
    const n = p.length, e = .002, N = (u, v) => { const a = f(u+e, v), b = f(u-e, v), q = f(u, v+e), d = f(u, v-e), x = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], y = [q[0]-d[0], q[1]-d[1], q[2]-d[2]], m = [x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]], l = hypot(...m) || 1; return m.map(w => w/l*t/2); };
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i+1)%n], s = max(1, Math.ceil(hypot(a[0]-b[0], a[1]-b[1]) / fine)); for (let j = 0; j < s; j++) { const at = q => [a[0]+(b[0]-a[0])*q, a[1]+(b[1]-a[1])*q], A = at(j/s), Q = at((j+1)/s), P = f(...A), R = f(...Q), m = N(...A), o = N(...Q); g.quad([P[0]-m[0], P[1]-m[1], P[2]-m[2]], [R[0]-o[0], R[1]-o[1], R[2]-o[2]], [R[0]+o[0], R[1]+o[1], R[2]+o[2]], [P[0]+m[0], P[1]+m[1], P[2]+m[2]]); } }
    return F;
  };
  const flat = (z = 0) => (u, v) => [u, v, z];
  /* the other side of a surface, right way round for whoever turns it over */
  const back = f => (u, v) => f(-u, v), under = y => (u, v) => [-u, y, -v];
  /* push an outline (x, y) through from front to back, d deep */
  const ext = (g, p, d) => { p = ccw(p); for (const [a, b, c] of ears(p)) { g.tri([...a, d/2], [...b, d/2], [...c, d/2]); g.tri([...a, -d/2], [...c, -d/2], [...b, -d/2]); } for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i+1)%p.length]; g.quad([...a, -d/2], [...b, -d/2], [...b, d/2], [...a, d/2]); } return g; };
  const round = (w, h, r, n = 5) => { const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i/n) * PI/2; o.push([sx*(w/2-r) + r*cos(a), sy*(h/2-r) + r*sin(a)]); } return o; };
  /* skin over a row of rings, each a list of points going the same way round (anticlockwise seen from the end you finish at) */
  const loft = (g, R, caps = true, smooth = true) => {
    const n = R[0].length, N = R.map((r, i) => r.map((p, j) => { const a = R[max(0, i-1)][j], b = R[min(R.length-1, i+1)][j], c = r[(j+n-1)%n], d = r[(j+1)%n], u = [d[0]-c[0], d[1]-c[1], d[2]-c[2]], v = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], m = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], l = hypot(...m) || 1; return m.map(q => q/l); }));
    for (let i = 0; i < R.length-1; i++) for (let j = 0; j < n; j++) { const k = (j+1)%n, a = R[i][j], b = R[i][k], c = R[i+1][k], d = R[i+1][j]; if (smooth) g.tri(a, b, c, N[i][j], N[i][k], N[i+1][k]).tri(a, c, d, N[i][j], N[i+1][k], N[i+1][j]); else g.quad(a, b, c, d); }
    if (caps) for (const [r, f] of [[R[0], 1], [R[R.length-1], 0]]) { const c = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n); for (let j = 0; j < n; j++) f ? g.tri(c, r[(j+1)%n], r[j]) : g.tri(c, r[j], r[(j+1)%n]); }
    return g;
  };
  const arc = (n, f) => Array.from({ length: n+1 }, (_, i) => f(i/n));
  const bez = (a, b, c, d, n = 10) => arc(n, t => { const s = 1-t; return a.map((_, i) => s*s*s*a[i] + 3*s*s*t*b[i] + 3*s*t*t*c[i] + t*t*t*d[i]); });

  /* ---- 2. the things ---- */
  const MAKE = {
    /* the sort with a spring. handles down, jaws up; it is a perfectly good peg */
    peg(g) {
      for (const s of [1, -1]) { const p = [[.004, .255], [.004, .200], [.022, .185], [.022, .160], [.004, .145], [.004, .062], [.030, .040], [.030, -.034], [.014, -.060], [.058, -.300], [.098, -.292], [.074, -.040], [.062, -.024], [.060, .012], [.070, .030], [.056, .150], [.030, .255]].map(q => [q[0]*s, q[1]]);
        g.color(s > 0 ? AZ : '#3584e0').push().move(0, 0, 0); ext(g, p, .092); g.pop(); }
      const turns = 3.5, z = .062; g.color(ICE).tube(arc(42, t => [.030*cos(t*turns*TAU + PI/2), .030*sin(t*turns*TAU + PI/2) + .002, (t-.5)*2*z*.8]), .0078, 5);
      for (const s of [1, -1]) g.tube([[0, .032*(s > 0 ? -1 : 1), s*z*.8], [s*.045, .030, s*z], [s*.076, .014, s*z], [s*.080, .000, s*z*.7], [s*.074, -.004, 0], [s*.078, -.002, -s*z*.6]], .0078, 5);
    },

    /* the hole in the end is so that you can still breathe if you swallow it. they thought of that */
    birolid(g) {
      const c = '#2450d6', n = 18; g.push().rotZ(-.16).rotX(.34).rotY(.75);
      g.color(c).lathe([[.060, -.27], [.062, -.262], [.062, -.225], [.057, -.215]], n).lathe([[.057, -.215], [.050, .150]], n).lathe([[.050, .150], [.047, .172], [.036, .185]], n).lathe([[.036, .185], [.031, .262]], n).lathe([[.031, .262], [.029, .270], [.017, .270]], n, false);
      g.color(INK).lathe([[.017, .270], [.014, .20]], n).push().move(0, .20, 0).disc(.0145, 10).pop();
      g.color('#1a3cae').lathe([[.044, .05], [.052, -.27]], n).color('#1a3cae').lathe([[.052, -.27], [.060, -.27]], n, false).color(INK).push().move(0, .02, 0).rotX(PI).disc(.047, n).pop();
      g.color('#3a68ea').push().rotY(-PI/2); ext(g, [[.040, .196], [.078, .190], [.094, .168], [.096, .135], [.088, -.070], [.094, -.104], [.086, -.126], [.070, -.122], [.066, -.100], [.072, -.074], [.074, .118], [.068, .134], [.046, .140]], .034); g.pop();
      for (const [a, y] of [[.2, .225], [.9, .243], [1.7, .214], [2.6, .238], [3.5, .222], [4.4, .244], [5.3, .216], [.55, .160], [2.1, .166], [-1.0, .163]]) g.color(NAVY).push().rotY(a).move(0, y, y > .2 ? .0325 : .0478).rotZ(a*3).scale(1, .42, .16).sphere(.013, 7, 5).pop();                                                       // chewed
      for (let i = 0; i < 3; i++) g.color('#4d7bf2').push().rotY(PI*.62 + i*.34).move(0, .02, .0535).box(.006, .20, .006).pop();
      g.pop();
    },

    /* a blue tit has been at it */
    bottletop(g) {
      g.push().rotX(PI/2 - .32).move(0, -.03, 0); const n = 44, foil = '#6fb0f0';
      g.color('#a9d2fa').lathe([[.226, .050], [.214, .064]], n).color(foil).lathe([[.214, .064], [.186, .064]], n, false).color('#4f93e2').lathe([[.186, .064], [.176, .053]], n).color('#8cc3f6').lathe([[.176, .053], [.142, .053]], n, false).color('#cfe7fc').lathe([[.142, .053], [.132, .064]], n).color(foil).lathe([[.132, .064], [0, .064]], n, false);
      const r = B.rng(5), low = arc(n, () => -.030 - r()*.022); low[n] = low[0]; const at = (i, y, k) => { const a = i/n*TAU, R = k + (i % 2 ? .014 : -.006); return [R*sin(a), y, R*cos(a)]; };
      for (let i = 0; i < n; i++) { const a = at(i, low[i], .246), b = at(i+1, low[i+1], .246), c = [.226*sin((i+1)/n*TAU), .050, .226*cos((i+1)/n*TAU)], d = [.226*sin(i/n*TAU), .050, .226*cos(i/n*TAU)]; g.color(i % 2 ? '#5b9fea' : '#9ccbf8').quad(a, b, c, d).color('#3d74c4').quad(d, c, b, a); }
      art(g, under(.030)).dot(0, 0, .232, '#e6eefa', 0, 36).ring(0, 0, .178, .010, '#a9c3e8', 1, 36).ring(0, 0, .150, .004, '#a9c3e8', 1, 32).dot(-.018, .034, .021, INK, 1.2, 9);
      const A = art(g, (u, v) => [u, .064, -v]); A.text('PINT', 0, -.068, .046, '#2f6cc8', .19).poly([...arc(3, t => [.030*cos(2+t*.5), .030*sin(2+t*.5)]), ...arc(3, t => [.128*cos(2.5-t*.5), .128*sin(2.5-t*.5)])], '#b4d9fb', .6);
      const jag = arc(9, t => { const a = t*TAU, R = t === 1 ? 0 : [.050, .024, .046, .020, .054, .026, .044, .022, .048][Math.round(t*9)]; return [.018 + R*cos(a), .034 + R*sin(a)]; }).slice(0, 9); A.poly(jag, INK, 1.2);
      for (let i = 0; i < 5; i++) { const a = (i*2)/9*TAU + .35, c = [.018, .034], R = .034, w = .34, p = (q, h, o) => [c[0] + q*cos(a+o), .064 + h, -(c[1] + q*sin(a+o))]; g.color('#d9ecfd').sheet(p(R, .003, -w), p(R*1.35, .036, 0), p(R*1.3, .030, .1), p(R, .003, w)); }
      g.pop();
    },

    /* a twist of three blues, put in while it was still soft */
    marble(g) {
      const R = .215, F = art(g, (u, v) => { const c = cos(v), a = u; return [R*c*sin(a), R*sin(v), R*c*cos(a)]; }, .22); g.color('#9ccdf6').sphere(R - .0015, 30, 20);
      const band = (o, w, c, k) => { const N = 18, e = t => (t*2-1)*1.50, m = t => o + 2.3*t + .22*sin(t*5+o), h = t => w*(.62 + .38*sin(PI*t)); F.poly([...arc(N, t => [m(t) - h(t), e(t)]), ...arc(N, t => [m(1-t) + h(1-t), e(1-t)])], c, k); };
      for (let i = 0; i < 3; i++) { const o = i*TAU/3; band(o, .46, ['#2743cc', '#2f6fe4', '#1c2f9c'][i], .4); band(o + .60, .13, PAPER, .6); band(o - .12, .07, ['#6fb2f4', '#c6e2f7', '#3f8fe8'][i], .9); }
    },

    airmail(g) {
      const W = .60, H = .40, f = (u, v) => [u, v, .030*sin(u*7 + .6) + .05*max(0, v-.08)*max(0, u)*8], F = sheet(g, [[-W/2, -H/2], [W/2, -H/2], [W/2, H/2], [-W/2, H/2]], f, .008, PAPER, '#e2eefa', ICE, .07), k = 1;
      const border = (A, back) => { const b = .026, per = [[W, 0], [H, 1], [W, 2], [H, 3]], s = .0417, sl = .016; for (const [len, side] of per) for (let i = 0, n = Math.round(len/s); i < n; i++) { if (i % 3 === 2 || i === 0) continue; const q = -len/2 + i*len/n, w = len/n*.98, col = i % 3 ? ULTRA : '#6db4f2', M = side === 0 ? H/2 : side === 2 ? H/2 : W/2, p = [[q, -M], [q+w, -M], [min(q+w+sl, len/2), -M+b], [min(q+sl, len/2), -M+b]].map(([x, y]) => side === 0 ? [x, y] : side === 1 ? [-y, x] : side === 2 ? [-x, -y] : [y, -x]); A.poly(back ? p.map(([x, y]) => [x, y]) : p, col, k); } };
      border(F);
      /* stamp, with its perforations, and a very small bird on it */
      const S = [.205, .105]; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { F.dot(S[0]-.042+i*.014, S[1]+s*.058, .0066, '#cfe0f4', k, 6); F.dot(S[0]+s*.049, S[1]-.048+i*.016, .0066, '#cfe0f4', k, 6); }
      F.box(...S, .094, .112, '#dcebfa', k).box(...S, .074, .092, COB, k+1).poly([[.168, .059], [.242, .059], [.242, .082], [.222, .096], [.205, .080], [.190, .090], [.168, .072]], NAVY, k+2).line([[.182, .122], [.193, .131], [.204, .121], [.215, .131], [.228, .124]], t => .003 + .007*sin(PI*t), PAPER, k+2);
      F.ring(.085, .098, .040, .005, NAVY, k, 20).ring(.085, .098, .026, .003, NAVY, k, 16).line([[.066, .098], [.104, .098]], .004, NAVY, k); for (let i = 0; i < 3; i++) F.line(arc(8, t => [.124 + t*.072, .112 - i*.014 + .004*sin(t*11)]), .004, NAVY, k+4);
      F.box(-.150, .134, .222, .042, ULTRA, k).text('PAR AVION', -.150, .134, .023, PAPER, .18, k+1);
      F.text('TO WHOEVER', -.030, .034, .034, INK, .14, k, .015).text('KEEPS THE', -.020, -.024, .034, INK, .14, k, -.012).text('LIGHT ON', -.012, -.082, .034, INK, .14, k, .02).line([[-.085, -.112], [.070, -.108]], .004, INK, k);
      /* the back: a flap, stuck down in a hurry */
      g.push().rotY(PI); const R = (u, v) => { const p = f(-u, v); return [-p[0], p[1], -p[2]]; }, Bk = art(g, R, .07, .004); border(Bk, true); Bk.poly([[-W/2+.03, H/2-.028], [-.02, -.035], [.02, -.035], [W/2-.03, H/2-.028]], '#f6fafe', k).line([[-W/2+.03, H/2-.028], [-.02, -.035], [.02, -.035], [W/2-.03, H/2-.028]], .006, '#a9c4e4', k+1); g.pop();
    },

    /* kitchen blue, so that you would notice it in the soup */
    plaster(g) {
      const f = (u, v) => { const a = u/.46; return [.46*sin(a), v + .02*u, .46*cos(a) - .43 + (u > .22 ? (u-.22)**2*5 : 0)]; }, c = '#2f86ea';
      g.push().rotZ(.42); const F = sheet(g, round(.64, .205, .1, 7), f, .016, c, '#bcd8f4', '#246fcd', .06), k = 1;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if (abs(j-2) === 2 && i === 4) continue; F.dot(s*(.135 + i*.032), (j-2)*.034, .0062, '#1b57b0', k, 6); }
      g.color('#58a5f4'); F.poly(round(.186, .196, .02, 3), '#5aa8f6', k+1.5); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) F.dot((i-2.5)*.027, (j-2.5)*.028, .0055, '#2c78d8', k+2.5, 6); F.line([[-.093, -.09], [-.093, .09]], .005, '#2468c4', k+2).line([[.093, -.09], [.093, .09]], .005, '#2468c4', k+2);
      const K = art(g, back(f), .06, .008); K.poly(round(.180, .176, .02, 3), '#f7faff', 1.5); for (let i = 1; i < 6; i++) { const q = -.09 + i*.03; K.line([[q, -.084], [q, .084]], .0035, '#c4d6ef', 2.5).line([[-.086, q*.95], [.086, q*.95]], .0035, '#c4d6ef', 2.5); }                         // the kind side
      g.pop();
    },

    /* second. it says so */
    ribbon(g) {
      const wave = s => (u, v) => { const a = s*.17, U = u*cos(a) - v*sin(a), V = u*sin(a) + v*cos(a); return [U + s*.045, V + .10, -.012 + .022*sin(v*15 + s)]; };
      for (const s of [1, -1]) { const F = sheet(g, [[-.062, 0], [-.062, -.40], [0, -.345], [.062, -.40], [.062, 0]], wave(s), .008, s > 0 ? COB : '#3a70e6', NAVY, NAVY, .06); F.poly([[-.018, 0], [-.018, -.350], [0, -.334], [.018, -.350], [.018, 0]], ICE, 1); }
      g.push().move(0, .10, 0); const frill = (r0, r1, n, z, d, c0, c1) => { const at = (i, r, k) => { const a = i/n*TAU; return [r*sin(a), r*cos(a), z + (i % 2 ? d : 0)*k]; }; for (let i = 0; i < n; i++) { const a = at(i, r0, .3), b = at(i, r1, 1), c = at(i+1, r1, 1), e = at(i+1, r0, .3); g.color(i % 2 ? c0 : c1).quad(a, e, c, b).color(NAVY).quad(b, c, e, a); } };
      frill(.05, .200, 44, -.004, .024, ULTRA, COB); frill(.05, .150, 36, .022, .022, SKY, '#6cacf0');
      g.rotX(PI/2).color('#1f3cb8').lathe([[.106, .030], [.110, .050], [.100, .064], [.090, .060]], 26).color(PAPER).push().move(0, .060, 0).disc(.092, 26).pop();
      const A = art(g, (u, v) => [u, .060, -v]); A.text('2', -.022, .000, .092, ULTRA, .19).text('ND', .040, .030, .028, ULTRA, .19).ring(0, 0, .082, .005, AZ, 1, 26); g.pop();
    },

    token(g) {
      g.push().rotX(PI/2); const n = 40, c = '#4c93e6'; g.color('#2d62b8').push().move(0, -.026, 0).rotX(PI).disc(.232, n).pop().color(c).lathe([[.232, -.026], [.246, -.018], [.246, .018], [.236, .028]], n).color('#8fc4f6').lathe([[.236, .028], [.212, .028]], n, false).color('#2d62b8').lathe([[.212, .028], [.206, .014]], n).color('#3a7fd8').push().move(0, .014, 0).disc(.207, n).pop();
      const A = art(g, (u, v) => [u, .014, -v]), P = '#d3e8fc', raised = (p) => { g.push().rotX(-PI/2); sheet(g, p, flat(.020), .014, P, P, '#6aa8ea'); g.pop(); };
      raised(arc(14, t => [.066 + .034*cos(t*TAU), .044 + .034*sin(t*TAU)]).slice(0, 14));                                                                                   // a swimmer, front crawl
      raised([[.030, .012], [-.010, .050], [-.040, .094], [.020, .118], [.074, .108], [.078, .094], [.024, .096], [-.004, .084], [.018, .050], [.044, .022], [-.030, -.010], [-.150, -.018], [-.152, -.004], [-.060, .020]]);
      for (let i = 0; i < 3; i++) { const w = [.172, .150, .112][i], y = -.050 - i*.040, a = arc(20, t => [-w + 2*w*t, y + .011*sin(t*w*2*52)]); raised([...a, ...a.map(q => [q[0], q[1]+.017]).reverse()]); }
      A.text('POOL', 0, .152, .044, P, .2, 1.5); for (let i = 0; i < 26; i++) { const a = i/26*TAU; A.dot(.192*sin(a), .192*cos(a), .0062, P, 1.5, 6); }
      art(g, under(-.026)).ring(0, 0, .200, .010, P, 1, 36).text('ADMIT', 0, .074, .050, P, .19, 1).text('ONE', 0, .004, .050, P, .19, 1).text('CHILD', 0, -.066, .050, P, .19, 1);
      g.pop();
    },

    /* four holes, and the end of the thread that let it down */
    button(g) {
      const R = .150, d = .056, hr = .028, z = .012, N = 12, c = '#3d5ad6';
      g.push().rotX(PI/2).color(c).lathe([[.205, -.030], [.232, -.020], [.240, .004], [.232, .030], [.212, .042], [.188, .036], [R+.004, z], [R-.006, z-.003]], 36).color('#28409f').push().move(0, -.030, 0).rotX(PI).disc(.206, 30).pop();
      { const K = art(g, under(-.030)); K.ring(0, 0, .165, .012, '#1f3590', 1, 32); for (const u of [d, -d]) for (const v of [d, -d]) K.dot(u, v, hr, INK, 1, 14); for (const u of [d, -d]) for (const o of [-.007, .007]) K.line([[u + o, -d], [u + o, d]], .012, ICE, 2); } g.pop();
      g.push(); for (let q = 0; q < 4; q++) { g.push().rotZ(q*PI/2);                                                                                                         // each quarter of the middle, with its hole
        const edge = a => { const ex = cos(a), ey = sin(a); let t = 9; if (ex < 0) t = min(t, -d/ex); if (ey < 0) t = min(t, -d/ey); const b = d*(ex+ey), k = -b + sqrt(b*b - 2*d*d + R*R); t = min(t, k); return [d + ex*t, d + ey*t, z]; }, hole = (a, h) => [d + hr*cos(a), d + hr*sin(a), h];
        const as = [...arc(N, t => t*TAU).slice(0, N), atan2(-d, -d) + TAU, ...arc(9, t => atan2(R*sin(t*PI/2)-d, R*cos(t*PI/2)-d))].map(a => (a+TAU) % TAU).sort((a, b) => a-b);
        for (let i = 0; i < as.length; i++) { const a = as[i], b = as[(i+1)%as.length]; if (abs(a-b) < 1e-6) continue; g.color('#4f6ce6').quad(hole(a, z), edge(a), edge(b), hole(b, z)); g.color(INK).quad(hole(a, z), hole(b, z), hole(b, -.022), hole(a, -.022)); } g.color(INK).push().move(d, d, -.022).rotX(PI/2).disc(hr, N).pop(); g.pop(); } g.pop();
      g.color(ICE); for (const s of [1, -1]) for (const o of [-.007, .007]) g.tube(arc(6, t => { const q = (t*2-1)*d*1.02; return [q - s*o*.7, q*s + o*.7, z + .016*sin(PI*t) - (t === 0 || t === 1 ? .012 : 0) + (s > 0 ? .008 : 0)]; }), .0075, 5);
      g.tube(bez([d, d, z], [.12, .10, .07], [.10, .20, .03], [.17, .245, .06], 12), t => .0075*(1 - t*.35), 5);
    },

    /* something borrowed */
    garter(g) {
      const N = 112, band = (r, y0, y1, w0, w1, n, c, inn) => { for (let i = 0; i < N; i++) { const p = (j, y, w) => { const a = j/N*TAU, R = r + w*(.5+.5*cos(j/N*TAU*n)); return [R*sin(a), y + w*.45*abs(sin(j/N*TAU*n))*Math.sign(y), R*cos(a)]; }, a = p(i, y0, w0), b = p(i+1, y0, w0), e = p(i+1, y1, w1), d = p(i, y1, w1); const o = typeof c === 'function' ? c(i) : c; y1 > y0 ? g.color(o).quad(a, b, e, d).color(inn).quad(d, e, b, a) : g.color(o).quad(d, e, b, a).color(inn).quad(a, b, e, d); } };
      for (const s of [1, -1]) { band(.202, s*.030, s*.070, .004, .024, 14, PAPER, '#b9d2ee'); band(.202, s*.070, s*.088, .024, .032, 14, i => i % 4 < 2 ? SKY : PAPER, '#b9d2ee'); }
      for (let i = 0; i < N; i++) { const p = (j, y) => { const a = j/N*TAU, r = .209 + (j % 4 < 2 ? .009 : 0); return [r*sin(a), y, r*cos(a)]; }; g.color(i % 4 < 2 ? COB : '#4a7eec').quad(p(i, -.034), p(i+1, -.034), p(i+1, .034), p(i, .034)); }
      g.push().move(0, .005, .232).color(ULTRA); for (const s of [1, -1]) { g.push().rotZ(s*.14); loft(g, arc(7, t => { const x = s*(.012 + .118*t), h = .012 + .050*sin(PI*min(1, t*.86+.08))**.8, d = .010 + .026*sin(PI*t); return arc(8, q => { const a = q*TAU*s; return [x, h*cos(a), .008 + d*sin(a)]; }).slice(0, 8); })); g.pop();
        sheet(g, [[0, 0], [s*.085, -.150], [s*.060, -.142], [s*.045, -.164], [s*-.004, -.02]], (u, v) => [u, v, .004 + .02*sin(v*24)], .006, ULTRA, NAVY, NAVY, .05); }
      g.color('#1c34a8').sphere(.022, 10, 7).pop();
    },

    bucket(g) {
      const c = '#2c9ae2', n = 32; g.push().move(0, -.05, 0);
      g.color(c).lathe([[.150, -.10], [.206, .180]], n).color('#1c6db4').lathe([[.196, .180], [.140, -.095]], n).push().move(0, -.08, 0).disc(.146, n).pop();
      g.push().move(0, .182, 0).color(PAPER).torus(.206, .015, n, 7).pop();
      g.color('#2388cc').push().move(0, -.10, 0).rotX(PI).disc(.150, n).pop(); for (let i = 0; i < 4; i++) g.push().rotY(i*PI/2 + PI/4).move(0, -.155, .100).color(c).box(.088, .12, .070, 1.18).pop(); g.color('#2388cc').push().move(0, -.215, 0).lathe([[.092, 0], [.098, .12]], 16).rotX(PI).disc(.092, 16).pop();     // towers, for turning out
      for (const s of [1, -1]) g.color(PAPER).push().move(s*.212, .135, 0).rotZ(PI/2).move(0, -.012, 0).cyl(.026, .026, .024, 12).pop();
      g.color(PAPER).tube(arc(18, t => { const a = t*PI, x = .226*cos(a), y = .24*sin(a); return [x, .135 + y*.86, -y*.52]; }), .0125, 7).color(ICE).tube(arc(5, t => { const a = PI*(.38 + .24*t); return [.226*cos(a), .135 + .24*sin(a)*.86, -.24*sin(a)*.52]; }), .021, 8);
      const F = art(g, (u, v) => { const r = .1505 + (v+.10)*.2, a = u/.19; return [r*sin(a), v, r*cos(a)]; }, .05), star = []; for (let i = 0; i < 10; i++) { const a = i/10*TAU + PI/2, r = i % 2 ? .034 : .082; star.push([r*cos(a), .045 + r*sin(a)]); }
      F.poly(star, '#1f7cc4', 1).poly(star.map(p => [p[0]*.86, .045 + (p[1]-.045)*.86]), '#d9ecfc', 3); for (let i = 0; i < 5; i++) { const a = i/5*TAU + PI/2; for (const r of [.018, .036, .052]) F.dot(r*cos(a), .045 + r*sin(a), .0045, '#4c97dc', 4, 5); }
      F.line(arc(48, t => [(t-.5)*.19*TAU, -.066 + .011*sin(t*TAU*9)]), .012, PAPER, 1); g.pop();
    },

    /* willow pattern: the wall, the tree, the bridge with two people on it, in a hurry, the boat, the two birds */
    teacup(g) {
      const W = '#f3f8fd', c = '#2546b8', d = '#5f8ade', n = 36; g.push().move(0, .02, 0); const prof = y => .096 + .112*sqrt(B.clamp((y+.150)/.32))**1.05 + .012*B.smooth(.10, .17, y);
      g.color(W).lathe([[.090, -.188], [.092, -.160], [.080, -.150]], n).lathe(arc(10, t => { const y = -.152 + t*.322; return [prof(y) - (t === 0 ? .016 : 0), y]; }), n).lathe([[prof(.17), .170], [prof(.17)-.006, .176], [prof(.17)-.012, .170]], n).lathe(arc(5, t => { const y = .170 - t*.09; return [prof(y) - .012, y]; }), n);
      g.color('#1c3f9c').push().move(0, .118, 0).disc(prof(.118)-.010, n).pop().color('#4d86d8').push().move(0, .119, 0).lathe([[prof(.118)-.014, 0], [prof(.118)-.024, 0]], n, false).pop();                               // blue tea
      const F = art(g, (u, v) => { const r = prof(v), a = u/.19; return [r*sin(a), v, r*cos(a)]; }, .055), all = PI*.19;
      F.line(arc(56, t => [(t*2-1)*all, .150]), .024, c, 1); for (let i = 0; i < 40; i++) { const u = (i/40*2-1)*all; F.poly([[u-.010, .150], [u, .142], [u+.010, .150], [u, .158]], W, 2); } F.line(arc(48, t => [(t*2-1)*all, .131]), .004, c, 1); F.line(arc(48, t => [(t*2-1)*all, -.128]), .010, c, 1);
      /* the willow */
      F.line(bez([-.075, -.095], [-.050, -.045], [-.105, .000], [-.070, .060], 8), t => .022 - .012*t, c, 1).line(bez([-.082, .010], [-.060, .040], [-.030, .060], [-.010, .062], 5), .008, c, 1).line(bez([-.082, .020], [-.110, .050], [-.120, .060], [-.140, .058], 5), .008, c, 1);
      for (const [x, y, l] of [[-.145, .062, .070], [-.126, .076, .088], [-.106, .086, .060], [-.050, .092, .062], [-.030, .086, .078], [-.008, .074, .088], [.010, .062, .060], [-.082, .098, .034]]) { F.line(bez([x, y], [x+.010, y-l*.3], [x-.006, y-l*.7], [x+.004, y-l], 6), .0042, c, 1); for (let i = 1; i < 6; i++) { const t = i/6; F.poly([[x, y-l*t], [x+.010, y-l*t-.008], [x+.002, y-l*t-.012]], c, 1).poly([[x+.002, y-l*t], [x-.007, y-l*t-.009], [x, y-l*t-.012]], c, 1); } }
      /* bridge */
      F.line(arc(10, t => [.012 + t*.142, -.085 + .040*sin(PI*t)]), .013, c, 1).line(arc(10, t => [.012 + t*.142, -.062 + .040*sin(PI*t)]), .0035, c, 1); for (let i = 1; i < 9; i++) { const t = i/9; F.line([[.012 + t*.142, -.085 + .040*sin(PI*t)], [.012 + t*.142, -.062 + .040*sin(PI*t)]], .003, c, 1); }
      for (const t of [.40, .66]) { const x = .012 + t*.142, y = -.074 + .040*sin(PI*t); F.poly([[x-.006, y+.012], [x+.006, y+.012], [x+.011, y+.034], [x+.003, y+.036]], c, 2).dot(x+.012, y+.042, .0062, c, 2, 7).line([[x+.002, y+.014], [x+.012, y+.007], [x+.009, y-.002]], .0042, c, 2).line([[x-.002, y+.014], [x-.010, y+.006], [x-.019, y+.008]], .0042, c, 2).line([[x+.007, y+.030], [x+.018, y+.024]], .0036, c, 2).line([[x+.005, y+.030], [x-.008, y+.026]], .0036, c, 2); }
      /* the pavilion, on the far side */
      const hx = .245; F.poly([[hx-.056, -.012], [hx-.048, .006], [hx-.026, .022], [hx+.026, .022], [hx+.048, .006], [hx+.056, -.012], [hx+.030, -.002], [hx-.030, -.002]], c, 1).poly([[hx-.034, .030], [hx-.018, .048], [hx, .062], [hx+.018, .048], [hx+.034, .030], [hx+.016, .036], [hx-.016, .036]], c, 1).box(hx, .028, .026, .014, d, 1); for (const o of [-.032, -.011, .011, .032]) F.box(hx+o, -.038, .006, .070, c, 1); F.box(hx, -.038, .062, .066, d, .5).line([[hx-.075, -.078], [hx+.075, -.078]], .012, c, 1);
      F.line(bez([hx+.068, -.074], [hx+.085, -.03], [hx+.055, .02], [hx+.080, .060], 6), .009, c, 1); for (const [a, b] of [[.066, .062], [.092, .070], [.080, .088], [.058, .082], [.100, .050]]) F.dot(hx+a, b, .015, c, 1.5, 8);
      /* boat and island, round the back; the doves */
      F.poly([[-.300, -.070], [-.215, -.070], [-.230, -.088], [-.285, -.088]], c, 1).poly([[-.275, -.066], [-.240, -.066], [-.246, -.046], [-.269, -.046]], d, 1).line([[-.250, -.046], [-.250, -.004]], .004, c, 1); for (let i = 0; i < 4; i++) F.line([[-.33+i*.006, -.098-i*.007], [-.19-i*.01, -.098-i*.007]], .003, d, 1);
      F.poly([[-.42, .02], [-.30, .02], [-.325, .046], [-.345, .036], [-.365, .060], [-.395, .034]], c, 1).line([[-.44, .012], [-.28, .012]], .004, d, 1);
      const dove = (x, y, s) => F.poly([[x, y], [x+s*.022, y+.022], [x+s*.018, y+.006], [x+s*.038, y+.008], [x+s*.030, y-.002], [x+s*.016, y-.008], [x+s*.002, y-.024], [x+s*.004, y-.006], [x-s*.012, y-.006]], c, 1); dove(.070, .072, 1); dove(.142, .062, -1); for (let i = 0; i < 7; i++) F.line([[.02 + i*.022, -.106-.004*(i%2)], [.034 + i*.022, -.106-.004*(i%2)]], .003, d, 1);
      g.color(W).tube(bez([-.186, .092, 0], [-.330, .150, 0], [-.320, -.080, 0], [-.146, -.070, 0], 14), t => .0155 - .003*sin(PI*t), 8).color(c); for (const p of bez([-.186, .092, 0], [-.330, .150, 0], [-.320, -.080, 0], [-.146, -.070, 0], 13).slice(3, -2)) for (const s of [1, -1]) g.push().move(p[0], p[1], s*.0152).rotX(s*PI/2).disc(.0062, 6).pop();
      /* saucer */
      g.push().move(0, -.190, 0).color(W).lathe([[.105, -.022], [.170, -.014], [.262, .026], [.268, .034]], n).lathe([[.268, .034], [.255, .034], [.165, .004], [.110, .000], [0, .000]], n).color('#d5e4f5').push().move(0, -.022, 0).rotX(PI).disc(.105, 20).pop();
      const Q = art(g, (u, v) => { const r = .268 - v, a = u/.23; return [r*sin(a), .034 - max(0, v-.013)*.333, r*cos(a)]; }, .06), q2 = PI*.23; Q.line(arc(48, t => [(t*2-1)*q2, .036]), .032, c, 1); for (let i = 0; i < 32; i++) { const u = (i/32*2-1)*q2; Q.poly([[u-.014, .036], [u, .025], [u+.014, .036], [u, .047]], W, 2); } Q.line(arc(48, t => [(t*2-1)*q2, .064]), .004, c, 1); g.pop();
      g.pop();
    },

    toothbrush(g) {
      g.push().rotZ(-.30).rotY(.62).scale(1.06); const spine = t => { const y = -.31 + t*.62; return [0, y, .020*sin(t*4.4+.3) - .030*B.smooth(.62, .82, t)]; };
      const ring = (t, w, d) => { const [x, y, z] = spine(t); return arc(12, q => { const a = q*TAU, c = cos(a), s = sin(a); return [x + w*Math.sign(s)*abs(s)**.75, y, z + d*Math.sign(c)*abs(c)**.75]; }).slice(0, 12); };
      g.color(COB); loft(g, [[0, .006, .005], [.012, .020, .013], [.05, .027, .017], [.18, .025, .017], [.34, .032, .020], [.46, .030, .018], [.56, .019, .013], [.66, .0125, .011], [.73, .0125, .010], [.765, .024, .011], [.80, .034, .012], [.96, .034, .012], [.99, .025, .011], [1, .008, .006]].map(q => ring(...q)));
      const F = art(g, (u, v) => { const s = spine((v+.31)/.62); return [u, v, s[2] + .0195]; }, .05); F.poly(round(.030, .16, .015, 4).map(p => [p[0], p[1]-.115]), ICE, 1.2); for (let i = 0; i < 6; i++) F.box(0, -.170 + i*.022, .022, .006, COB, 2.2); F.dot(0, -.285, .009, INK, .5, 9);
      const r = B.rng(8); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const y = .186 + i*.0125, x = (j-1.5)*.0158, h = .074 + (i === 0 || i === 8 ? .014 : 0) + r()*.006, e = i < 2 || i > 6; const s = spine((y+.31)/.62), lean = (i-4)*.012 + (r()-.5)*.12, side = (j-1.5)*.10 + (r()-.5)*.12; g.push().move(x, y, s[2]+.010).rotX(PI/2 - lean).rotZ(-side); g.color(e ? AZ : j === 0 || j === 3 ? ICE : PAPER).cyl(.0062, .0074, h, 5); g.pop(); }
      g.pop();
    },

    /* it leaks */
    pen(g) {
      g.push().rotZ(-.62).rotY(.5).move(0, .03, 0); const n = 18, b = '#1c3ba8';
      g.color(b).lathe([[.031, -.120], [.040, -.05], [.041, .10]], n).color(STEEL).lathe([[.036, -.128], [.034, -.118]], n).lathe([[.0325, -.128], [.036, -.128]], n, false);
      g.color(INK).lathe([[.022, -.208], [.030, -.190], [.031, -.130]], n);                                                                                               // where you hold it
      g.color('#234bd0').lathe([[.046, .075], [.048, .10], [.047, .285]], n).lathe([[.047, .285], [.038, .312], [.020, .322]], n).push().move(0, .322, 0).disc(.020, 12).pop().color(NAVY).push().move(0, .075, 0).rotX(PI).disc(.046, n).pop(); g.color(ICE).lathe([[.0495, .092], [.0505, .098], [.0505, .118], [.0495, .124]], n).lathe([[.049, .132], [.049, .138]], n);
      g.color(ICE).push().rotY(-PI/2); ext(g, [[.044, .300], [.060, .300], [.066, .285], [.062, .165], [.068, .140], [.058, .132], [.053, .150], [.055, .275], [.044, .280]], .017); g.pop().push().move(0, .128, .060).sphere(.012, 8, 6).pop();
      const nib = (u, v) => { const r = max(.004, .024*(1 - max(0, -(v+.235))*4.2)), a = u/.030; return [r*sin(a)*1.05, v, .006 + r*cos(a)]; }, out = [[-.026, -.205], [-.034, -.245], [-.024, -.285], [-.004, -.345], [.004, -.345], [.024, -.285], [.034, -.245], [.026, -.205]], F = sheet(g, out, nib, .005, '#c9def4', STEEL, SLATE, .03);
      F.dot(0, -.262, .0062, INK, 1, 9).line([[0, -.262], [0, -.343]], .0032, INK, 2).line([[-.016, -.228], [-.020, -.250], [-.012, -.280]], .0026, SLATE, 2).line([[.016, -.228], [.020, -.250], [.012, -.280]], .0026, SLATE, 2);
      g.color(NAVY).push().move(0, -.21, .004).rotX(PI).cyl(.017, .006, .108, 8).pop();
      g.color('#1230a0', .1).push().move(0, -.358, .012).sphere(.0145, 10, 8).move(0, .008, 0).cone(.0125, .026, 9, true).pop();
      g.pop();
    },

    /* one. there is a bit of string where the other one was */
    glove(g) {
      const c = '#3f77e4', K = 26, prof = t => t < .06 ? [.082, .050] : [.082 + .030*B.smooth(.05, .38, t) - .010*B.smooth(.5, .8, t), .050 + .012*B.smooth(.05, .4, t)], cap = t => t > .78 ? sqrt(max(.0004, 1 - ((t-.78)/.22)**2)) : 1;
      const f = (a, t) => { const [w, d] = prof(t), k = cap(t), s = sin(a), q = cos(a); return [w*k*Math.sign(s)*abs(s)**.86, -.085 + t*.385, d*(.35 + .65*k)*Math.sign(q)*abs(q)**.86]; };
      g.push().rotZ(.08); for (const [t0, t1, col] of [[0, .13, c], [.13, .20, PAPER], [.20, .225, c], [.225, .435, NAVY], [.435, .46, c], [.46, .50, PAPER], [.50, 1, c]]) { const m = max(1, Math.round((t1-t0)/.055)); g.color(col); loft(g, arc(m, q => arc(K, a => f(a*TAU, t0 + (t1-t0)*q)).slice(0, K)), false); }
      const F = (s) => art(g, (u, v) => { const t = (v+.085)/.385; return f(u/.1 + (s < 0 ? PI : 0), t); }, .04); for (const s of [1, -1]) { const A = F(s), y = .0425; for (const u of [-.145, -.048, .048, .145]) { for (let i = 0; i < 3; i++) A.line([[u + .032*cos(i*PI/3), y + .032*sin(i*PI/3)], [u - .032*cos(i*PI/3), y - .032*sin(i*PI/3)]], .0085, PAPER, 1.4); for (let i = 0; i < 6; i++) A.dot(u + .034*cos(i*PI/3), y + .034*sin(i*PI/3), .0078, PAPER, 1.6, 6); }
        for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) A.line([[-.062 + i*.031 - .009, .150 + j*.034 + .012], [-.062 + i*.031, .150 + j*.034], [-.062 + i*.031 + .009, .150 + j*.034 + .012]], .0055, '#2b5cc4', 1); }
      g.color(c).push().move(.070, .048, .012).rotZ(-.62); loft(g, [[0, .040], [.05, .044], [.10, .042], [.135, .032], [.153, .016], [.158, .003]].map(([y, r]) => arc(12, q => [r*sin(q*TAU)*.95, y, r*cos(q*TAU)*.9]).slice(0, 12)), true); g.pop();
      for (let i = 0; i < 22; i++) { const a = i/22*TAU; g.color(i % 2 ? '#6b9cf2' : '#2f62cc').push().rotY(a); const w = .084, d = .052, x = w*sin(a), z = d*cos(a); g.pop().push().move(x*.99, -.150, z*.99).rotY(atan2(x/w/w, z/d/d)).box(.026, .135, .018).pop(); }                      // ribbing
      g.color(INK).push().move(0, -.214, 0).rotX(PI).scale(1.55, 1, 1).disc(.045, 14).pop();
      g.color(ICE).tube(bez([-.080, -.200, 0], [-.150, -.260, .02], [-.120, -.330, .06], [-.200, -.300, .05], 12), .0070, 5); for (const a of [-.5, 0, .5]) g.push().move(-.200, -.300, .05).rotZ(1.3 + a).cone(.004, .036, 4).pop();
      g.pop();
    },

    /* clockwork. this is what the key is for */
    carkey(g) {
      const c = '#2f7be6', c2 = '#1d4fb4', rr = (w, y0, y1, z, r) => round(w, y1-y0, r, 3).map(([x, y]) => [x, y + (y0+y1)/2, z]); g.push().move(0, -.13, 0);
      const H = [[-.270, .205, .060, .125], [-.255, .240, .048, .165], [-.200, .262, .040, .192], [-.080, .268, .040, .198], [.080, .268, .040, .194], [.190, .260, .040, .176], [.250, .236, .048, .150], [.268, .200, .062, .120]]; g.color(c); loft(g, H.map(([z, w, a, b]) => rr(w, a, b, z, .030)));
      const roof = [[-.205, .180, .186, .196], [-.165, .218, .182, .250], [-.105, .214, .182, .290], [.010, .212, .182, .296], [.050, .212, .182, .284], [.120, .222, .178, .200], [.128, .19, .174, .190]]; g.color(c); loft(g, roof.map(([z, w, a, b]) => { const h = b-a, t = w*.80; return [[t/2, b], [t/2-.02, b+.004], [-t/2+.02, b+.004], [-t/2, b], [-w/2, a+h*.12], [-w/2, a], [w/2, a], [w/2, a+h*.12]].map(([x, y]) => [x, y, z]); }));
      const glass = '#16307e', shine = '#a8cdf5'; for (const s of [1, -1]) { g.push().rotY(s*PI/2); const side = (u, v) => [u, v, .1075 - (v-.20)*.21]; const A = art(g, side, .1); const w1 = [[-.095, .212], [-.004, .212], [-.004, .276], [-.050, .276]], w2 = [[.008, .212], [.140, .212], [.112, .270], [.008, .276]], m = p => s > 0 ? p : p.map(([x, y]) => [-x, y]); A.poly(m(w1), glass, 2).poly(m(w2), glass, 2).poly(m([[.040, .212], [.064, .212], [.092, .272], [.068, .272]]), shine, 3).poly(m([[-.066, .212], [-.052, .212], [-.026, .274], [-.040, .274]]), shine, 3); const D = art(g, (u, v) => [u, v, .1345]); D.line(m([[.004, .190], [.004, .070], [-.090, .070], [-.100, .190]]), .0036, c2, 1).box(m([[-.012, .150]])[0][0], .150, .022, .006, PAPER, 1.5).line(m([[-.250, .124], [.235, .124]]), .008, PAPER, 1).line(m([[-.250, .112], [.235, .112]]), .0036, PAPER, 1); g.pop(); }
      const win = (z0, y0, z1, y1, w0, w1) => { const A = art(g, (u, v) => { const t = v; return [z1 > z0 ? -u : u, y0 + (y1-y0)*t, z0 + (z1-z0)*t]; }, 9); return A; };
      { const A = win(.128, .200, .060, .280, 1, 1), k = 1; g.color(glass); const q = (u, t, o) => [u, .200 + .080*t + .003*o, .123 - .070*t + .003*o]; g.quad(q(-.090, 0, 1), q(.090, 0, 1), q(.074, 1, 1), q(-.074, 1, 1)).color(shine).quad(q(-.050, 0, 2), q(-.022, 0, 2), q(.018, 1, 2), q(-.008, 1, 2)); const r = (u, t) => [u, .200 + .066*t, -.199 + .060*t - .004]; g.color(glass).quad(r(.074, 0), r(-.074, 0), r(-.066, 1), r(.066, 1)); }
      for (const s of [1, -1]) { for (const z of [.160, -.165]) { g.push().move(s*.104, .052, z).rotZ(-s*PI/2).color(INK).cyl(.058, .058, .034, 18).move(0, .034, 0).color(ICE).cyl(.032, .026, .007, 14).color(COB).move(0, .007, 0).cyl(.010, .008, .004, 8).pop(); g.push().move(s*.1345, .052, z).rotY(s*PI/2); art(g, flat(0)).line(arc(12, t => [.069*cos(PI*t), .069*sin(PI*t)]), .012, c2, 1); g.pop(); }
        g.push().move(s*.078, .128, .254).rotX(PI/2 - .12).color(STEEL).cyl(.033, .033, .014, 14).move(0, .010, 0).color('#f7fbff', .3).sphere(.028, 12, 6, .5, 1).pop(); g.push().move(s*.084, .128, -.262).rotX(-PI/2).color(ULTRA).cyl(.016, .014, .014, 8).pop(); }
      { const r = B.rng(44), chip = (A, u, v, R) => { const m = 7, q = Array.from({ length: m }, (_, i) => { const a = i/m*TAU, k = R*(.55 + r()*.6); return [u + k*cos(a)*1.3, v + k*sin(a)]; }); A.poly(q, '#a9bfdc', 2).poly(q.map(([x, y]) => [u + (x-u)*.62 + .002, v + (y-v)*.62 - .002]), '#dfeaf6', 3); };
        for (const s of [1, -1]) { g.push().rotY(s*PI/2); const D = art(g, (u, v) => [u, v, .1345]); for (const [u, v, R] of [[-.215, .080, .017], [-.045, .160, .013], [.060, .092, .020], [.215, .150, .015], [.015, .060, .012]]) chip(D, u, v, R); g.pop(); }
        const H = art(g, (u, v) => [u, .1965 - B.smooth(.10, .27, -v)*.060, -v]); chip(H, .060, -.165, .020); chip(H, -.045, -.215, .015); const Q = art(g, (u, v) => [u, .301, -v]); chip(Q, .045, .060, .022); chip(Q, -.055, -.010, .016); }
      for (const z of [.284, -.284]) g.color(PAPER).tube([[-.122, .062, z*.93], [-.105, .062, z], [.105, .062, z], [.122, .062, z*.93]], .013, 7); g.push().move(0, .106, .270).rotX(-.16); for (let i = 0; i < 3; i++) g.color(ICE).push().move(0, -.014 + i*.014, 0).box(.082, .006, .012).pop(); g.pop();
      g.push().move(0, .066, .300); art(g, flat(0)).box(0, 0, .084, .030, PAPER, 0).text('B 1', 0, 0, .020, INK, .2, 1); g.pop();
      g.push().move(0, .165, -.235).rotX(-.95).color(STEEL).cyl(.013, .013, .115, 8).move(0, .118, 0).color(SKY); for (const s of [1, -1]) g.push().move(s*.046, .030, 0).rotX(PI/2).scale(1, 1.3, 1).torus(.038, .0135, 16, 7).pop(); g.sphere(.018, 8, 6).pop();
      g.pop();
    },

    /* the freezer kind. it has come to the right place */
    icepack(g) {
      const c = '#57aeee', f = flat(0); g.push().rotZ(-.14); g.color(c); const ring = (k, z) => round(.50*k, .36*k, .055*k, 5).map(([x, y]) => [x, y, z]); loft(g, [ring(.93, -.056), ring(1, -.036), ring(1, .036), ring(.93, .056)], true, false);
      const bar = (x, y, w, h, z = .056) => { g.color('#7cc4f6'); const p = round(w, h, h/2, 4); loft(g, [p.map(([u, v]) => [x+u, y+v, z-.004]), p.map(([u, v]) => [x+u*.97, y+v*.86, z+.016])], true, false); };
      for (const s of [1, -1]) { g.push(); if (s < 0) g.rotY(PI); bar(0, -.128, .40, .030); bar(0, .128, .40, .030); for (const x of [-1, 1]) for (const y of [-.062, .0, .062]) bar(x*.182, y, .070, .026); g.pop(); }
      const F = art(g, flat(.057)); F.poly(round(.225, .195, .03, 4), '#3b92dc', .4); const arm = (a, r) => [r*cos(a), r*sin(a)]; for (let i = 0; i < 6; i++) { const a = i*PI/3 + PI/6, p = (r, o) => { const q = arm(a, r); return [q[0] + o[0], q[1] + o[1]]; }; F.line([[0, 0], arm(a, .083)], .011, PAPER, 2); for (const r of [.036, .058]) for (const s of [1, -1]) F.line([arm(a, r), p(r, arm(a + s*PI/3.4, .024))], .008, PAPER, 2); } F.dot(0, 0, .013, PAPER, 3, 6);
      g.color(PAPER).push().move(.165, .180, 0).cyl(.032, .032, .030, 14).move(0, .030, 0).color(ICE).cyl(.027, .024, .010, 14).pop(); for (let i = 0; i < 10; i++) g.color(ICE).push().move(.165, .195, 0).rotY(i/10*TAU).move(0, 0, .033).box(.006, .026, .006).pop();
      const r = B.rng(12); for (let i = 0; i < 46; i++) { const x = (r()-.5)*.42, y = -.155 + r()*r()*.16 + (i % 3 ? 0 : .20*r()); F.dot(x, y, .003 + r()*.006, '#eaf6ff', 7, 5); }                                       // frost
      g.pop();
    },

    /* folded, by somebody who had finished with it */
    blueprint(g) {
      const c = '#1b46ae', c2 = '#16398f', L = '#cfe4fb', nose = [0, 0, .36], it = [.022, .010, -.27], tip = [.25, .050, -.28], keel = [0, -.115, -.27];
      for (const s of [1, -1]) { const m = p => [p[0]*s, p[1], p[2]], q = (a, b, d) => { s > 0 ? g.tri(a, b, d) : g.tri(a, d, b); }, sh = (a, b, d, top, un) => { g.color(top); q(a, b, d); g.color(un); q(a, d, b); }; sh(m(nose), m(tip), m(it), c, c2); sh(m(nose), m(it), m(keel), c2, '#2a57c2');
        /* the drawing: u from the fold out to the tip, v from the tail to the nose */
        const f = (u, v) => { const k = [0, 1, 2].map(i => it[i] + (nose[i]-it[i])*v + (tip[i]-it[i])*u); return m(k); }, A = art(g, s > 0 ? (u, v) => f(1-v*0-u, v) : f, 9), U = u => s > 0 ? 1-u : u, line = (a, b, w, k = 1) => A.line([[U(a[0]), a[1]], [U(b[0]), b[1]]], w, L, k);
        for (let i = 1; i < 9; i++) { const u = i/10; g.color('#4a78d8'); A.line([[U(u), .01], [U(u), 1-u-.03]], .008, '#4a78d8', .6); } for (let i = 1; i < 12; i++) { const v = i/13; A.line([[U(.02), v], [U(1-v-.02), v]], .008, '#4a78d8', .6); }
        for (const [a, b] of s > 0 ? [[[.10, .08], [.62, .08]], [[.62, .08], [.62, .30]], [[.62, .30], [.10, .30]], [[.10, .30], [.10, .08]], [[.34, .08], [.34, .20]], [[.34, .24], [.34, .30]], [[.10, .40], [.42, .40]], [[.42, .40], [.42, .52]], [[.42, .52], [.10, .52]], [[.10, .52], [.10, .40]]] : [[[.10, .08], [.52, .08]], [[.52, .08], [.52, .26]], [[.52, .26], [.10, .26]], [[.10, .26], [.10, .08]], [[.06, .25], [.31, .42]], [[.31, .42], [.56, .25]], [[.42, .35], [.42, .43]], [[.42, .43], [.48, .43]], [[.48, .43], [.48, .31]], [[.18, .08], [.18, .19]], [[.18, .19], [.27, .19]], [[.27, .19], [.27, .08]]]) line(a, b, .020);
        if (s < 0) { for (let i = 0; i < 4; i++) for (const [a, b] of [[[.36 + i*.028, .13], [.375 + i*.028, .13]], [[.36 + i*.028, .20], [.375 + i*.028, .20]], [[.36, .13 + i*.0175], [.36, .14 + i*.0175]], [[.46, .13 + i*.0175], [.46, .14 + i*.0175]]]) line(a, b, .014, 2);                       // could we have a window here?
          for (const v of [.13, .09]) A.line(arc(12, t => [U(.62 + t*(v > .1 ? .20 : .26)), v + .011*sin(t*24 + v*90)]), .010, '#ffffff', 2); line([.60, .15], [.48, .17], .012, 2); line([.51, .19], [.48, .17], .012, 2); line([.51, .15], [.48, .17], .012, 2); } }
    },

    /* the one everybody knows, played to death */
    record(g) {
      const n = 48, R = .30, z = .006, an = (a, b, c, k = 0) => { for (const s of [1, -1]) { g.color(c).push(); if (s < 0) g.rotY(PI); g.rotX(PI/2).move(0, z + k, 0).lathe([[b, 0], [a, 0]], n, false).pop(); } };
      g.push().rotX(PI/2).color(INK).lathe([[R, -z], [R+.003, 0], [R, z]], n).color('#0b1c50').lathe([[.052, z], [.052, -z]], 24).pop();
      an(.285, R, '#101f56'); const g1 = ['#142765', '#1b3280', '#142765', '#182d74', '#122360', '#1b3280', '#152968', '#1d3688', '#142765', '#182d74']; for (let i = 0; i < 10; i++) an(.148 + i*.0137, .148 + (i+1)*.0137, g1[i]); an(.132, .148, '#0f1e55'); an(.052, .132, '#4aa0ee');
      for (const s of [1, -1]) { g.push(); if (s < 0) g.rotY(PI); const A = art(g, flat(z)); for (const a of [.75, .75 + PI]) for (const [o, w, k] of [[0, .16, 1], [.24, .06, 1], [-.22, .05, 1]]) A.poly([...arc(3, t => [.152*cos(a+o-w+2*w*t), .152*sin(a+o-w+2*w*t)]), ...arc(3, t => [.284*cos(a+o+w-2*w*t), .284*sin(a+o+w-2*w*t)])], '#3f66cc', k); for (const r of [.170, .204, .236, .262]) A.ring(0, 0, r, .0022, '#0c1a4c', 2, 40);   // light on the grooves
        A.ring(0, 0, .125, .005, PAPER, 1, 32).text('BLUE', 0, .092, .034, PAPER, .2).text('45', .092, -.002, .030, PAPER, .2).box(-.090, .008, .046, .005, PAPER).box(-.090, -.008, .034, .005, PAPER).box(0, -.080, .100, .005, PAPER).box(0, -.093, .070, .004, PAPER).box(0, -.105, .046, .004, PAPER); g.pop(); }
      for (let i = 0; i < 3; i++) g.color(ICE).push().rotZ(i*TAU/3 + .3).move(.030, 0, 0).box(.046, .015, .008).pop(); g.push().rotX(PI/2).color(ICE).lathe([[.052, -.004], [.052, .004]], 20).move(0, -.004, 0).lathe([[.018, 0], [.018, .008]], 12).lathe([[.018, .008], [.009, .008]], 12, false).lathe([[.009, .008], [.009, 0]], 12).pop();
    },

    hoop(g) {
      g.push().move(0, .035, 0); const n = 64, S = .20, gap = .06; for (const o of [0, PI]) g.color(o ? '#2f63dd' : '#8fc4f6').tube(arc(n, t => { const a = PI/2 + gap + t*(TAU - gap*2), w = t*TAU*11 + o, e = min(1, min(t, 1-t)*14), r = S + .013*cos(w)*e; return [r*cos(a), r*sin(a), .013*sin(w)*e]; }), .0125, 6);
      g.color(PAPER).tube(bez([.012, .200, 0], [.004, .300, 0], [-.060, .290, 0], [-.034, .185, 0], 12), .0065, 6).push().move(-.012, .200, 0).sphere(.021, 10, 7).pop().push().move(.014, .200, 0).sphere(.021, 10, 7).pop();
      const drop = (a, l, c, c2) => { const x = S*sin(a), y = -S*cos(a); g.color(PAPER).push().move(x, y - .020, 0).rotX(PI/2).torus(.013, .004, 10, 5).pop().push().move(x, y - .034, 0).rotX(PI).color(STEEL).cyl(.010, .015, .012, 8).move(0, .010, 0).color(c, .12).lathe([[.004, 0], [.016, .020], [.027, .046*l], [.027, .062*l], [.017, .080*l], [0, .087*l]], 12).color(c2, .3).pop().push().move(x - .008, y - .034 - .056*l, .022).sphere(.0065, 6, 5).pop(); }; drop(0, 1.15, '#1f3fd0', PAPER); drop(.42, .85, AZ, PAPER); drop(-.42, .85, AZ, PAPER);
      g.pop();
    },

    thimble(g) {
      const n = 30, c = '#8db7ec', P = y => .165 - .062*B.clamp((y+.16)/.30)**1.25; g.push().rotX(.16).rotZ(.10).move(0, -.01, 0);
      g.color(c).lathe([[.176, -.192], [.186, -.186], [.186, -.172], [.174, -.166]], n).lathe([[.170, -.166], [.166, -.120]], n).color('#5d92dc').lathe([[.166, -.120], [.172, -.114], [.164, -.106]], n).color(c).lathe(arc(6, t => { const y = -.106 + t*.226; return [P(y), y]; }), n).lathe([[P(.12), .12], [.100, .150], [.084, .178], [.055, .197], [.022, .205], [0, .206]], n);
      g.color(NAVY).lathe([[.100, .06], [.166, -.192]], n).color('#6fa0e2').lathe([[.168, -.192], [.176, -.192]], n, false).color(INK).push().move(0, .055, 0).rotX(PI).disc(.102, n).pop();
      const F = art(g, (u, v) => { const r = v < -.106 ? .1685 : P(v), a = u/.15; return [r*sin(a), v, r*cos(a)]; }, .06); for (let j = 0; j < 7; j++) { const y = -.078 + j*.031, N = 24; for (let i = 0; i < N; i++) { const u = ((i + (j%2)*.5)/N*2 - 1)*PI*.15; F.dot(u, y, .0092, '#3a62b4', .5, 6).dot(u + .0016, y - .0022, .0056, '#23438f', 1, 5); } }
      for (let i = 0; i < 20; i++) { const u = (i/20*2-1)*PI*.15, w = PI*.15/20; F.poly([[u-w, -.158], [u, -.130], [u+w, -.158], [u+w*.5, -.158], [u, -.143], [u-w*.5, -.158]], '#2e58b4', 1); F.dot(u + w, -.133, .005, '#2e58b4', 1, 6); }
      const top = art(g, (u, v) => [u, .206 - (u*u+v*v)*3.2, -v], .05); for (const [r, k] of [[0, 1], [.030, 6], [.058, 11]]) for (let i = 0; i < k; i++) { const a = i/k*TAU + r*9; top.dot(r*cos(a), r*sin(a), .0085, '#3a62b4', 1, 6); }
      g.pop();
    },

    /* against the evil eye. it watches so that you need not */
    bead(g) {
      const n = 36; g.push().move(0, -.05, 0).push().rotX(PI/2); const z = r => .058*sqrt(max(0, 1 - (r/.225)**2)) + .012, seg = (a, b, c, k = 4, e = 0) => { g.color(c, e); g.lathe(arc(k, t => { const r = b + (a-b)*t; return [r, z(r)]; }), n); };
      seg(.166, .225, '#1b3fcc', 5); seg(.100, .166, '#f6faff', 4, .12); seg(.050, .100, '#53b0f2', 4, .12); seg(0, .050, '#0b1846', 3); g.color('#1b3fcc').lathe([[.225, -.012], [.225, .012]], n).color('#17339f').lathe(arc(6, t => { const r = .225*t; return [r, -z(r)]; }), n);
      const A = art(g, (u, v) => [u, z(hypot(u, v)), -v], .05); A.dot(-.017, .018, .0125, '#ffffff', 1, 9).poly([[-.150, .105], [-.128, .132], [-.090, .160], [-.052, .176], [-.056, .186], [-.098, .172], [-.138, .143], [-.160, .112]], '#7fa4f4', 1).line([[.196, .100], [.158, .092], [.140, .058], [.108, .062], [.090, .030], [.058, .026]], t => .0065*(1 - t*.7), '#16307e', 1.5).line([[.140, .058], [.146, .030], [.128, .012]], t => .0045*(1 - t*.7), '#16307e', 1.5);
      art(g, (u, v) => [-u, -z(hypot(u, v)), -v], .05).poly([[-.150, .105], [-.128, .132], [-.090, .160], [-.052, .176], [-.056, .186], [-.098, .172], [-.138, .143], [-.160, .112]], '#7fa4f4', 1).line(arc(16, t => { const a = -.5 + t*1.9; return [.165*cos(a - 1.2), .165*sin(a - 1.2)]; }), t => .012*sin(PI*t), '#3558d8', 1).line([[-.196, .100], [-.158, .092], [-.140, .058], [-.112, .060]], t => .0065*(1 - t*.8), '#0f2060', 1.5); g.pop();
      g.color(AZ).push().move(0, .240, 0).rotZ(PI/2).rotX(PI/2).torus(.026, .012, 14, 7).pop(); const cord = bez([0, .262, 0], [.030, .330, .02], [-.050, .350, 0], [.020, .420, 0], 12); g.color(PAPER).tube(cord, .008, 5).color(COB).push().move(...cord[4]).sphere(.021, 10, 7).pop().color(PAPER).push().move(...cord[6]).sphere(.014, 8, 6).pop().color(CER).push().move(...cord[8]).sphere(.018, 10, 7).pop();
      g.pop();
    },

    /* worn down on one side by somebody who pressed quite hard */
    crayon(g) {
      g.push().rotZ(-.58).rotY(-.35); const n = 20, w = '#2a55dc', p = '#5e9cf0', r = .052;
      g.move(0, -.03, 0).color(w).push().move(0, -.195, 0).rotX(PI).disc(r-.004, n).pop().lathe([[r-.004, -.195], [r-.002, -.170]], n).color(p).lathe([[r, -.170], [r, .165]], n).color(w).lathe([[r-.003, .165], [r-.004, .195]], n).lathe([[r-.004, .195], [r-.012, .200]], n, false).lathe([[.040, .200], [.0215, .268]], n);
      g.color('#1c3fb8'); const a = (i, k) => { const q = i/n*TAU; return [k*sin(q), .268 + .022*sin(q)*k/.0215 + .010, k*cos(q)]; }; for (let i = 0; i < n; i++) g.color(w).quad([.0215*sin(i/n*TAU), .268, .0215*cos(i/n*TAU)], [.0215*sin((i+1)/n*TAU), .268, .0215*cos((i+1)/n*TAU)], a(i+1, .019), a(i, .019)).color('#4a74f0').tri([0, .278, 0], a(i, .019), a(i+1, .019));
      const F = art(g, (u, v) => { const q = u/r; return [r*sin(q), v, r*cos(q)]; }, .035), all = PI*r; for (const y of [-.142, .137]) { F.line(arc(28, t => [(t*2-1)*all, y]), .030, NAVY, .6); F.line(arc(56, t => [(t*2-1)*all, y + .0065*sin(t*TAU*7)]), .0055, p, 1.4); }
      for (const y of [-.118, .113]) F.line(arc(24, t => [(t*2-1)*all, y]), .004, NAVY, .6); for (const s of [0, 1]) { const o = s*all; g.push().rotY(s*PI); const Q = art(g, (u, v) => { const q = u/r; return [r*sin(q), v, r*cos(q)]; }, .035); Q.dot(0, -.002, .042, NAVY, .6, 22, .098).text('BLUE', 0, -.002, .040, PAPER, .20, 1.4, PI/2); g.pop(); }
      sheet(g, [[0, .165], [.030, .150], [.052, .172], [.040, .205], [.012, .200]], (u, v) => { const q = 1.9 + u*9; return [(r + u*.55)*sin(q), v, (r + u*.55)*cos(q)]; }, .003, p, PAPER, PAPER, .02); g.pop();                                                     // the paper has been picked at
    },

    ticket(g) {
      const W = .60, H = .28, b = .034, f = (u, v) => [u, v, .055*(u/.3)**2*(u > 0 ? 1.1 : .35) + .012*sin(v*9)], bite = (x, y, a0) => arc(6, t => { const a = a0 + PI/2*(1-t); return [x + b*cos(a), y + b*sin(a)]; }), tear = arc(9, t => [W/2 - .004 - .010*((Math.round(t*9)*7) % 5)/4, -H/2 + b + t*(H-2*b)]);
      g.push().rotZ(.13); const F = sheet(g, [...bite(-W/2, -H/2, 0), ...bite(W/2, -H/2, PI/2), ...tear, ...bite(W/2, H/2, PI), ...bite(-W/2, H/2, PI*1.5)], f, .009, '#6fb2f4', '#a9d0f8', '#2f63c4', .07), k = 1, L = '#17307e';
      F.line([[-.262, -.082], [-.232, -.112], [.150, -.112], [.150, .112], [-.232, .112], [-.262, .082]], .007, L, k, true).line([[-.250, -.078], [-.227, -.101], [.139, -.101], [.139, .101], [-.227, .101], [-.250, .078]], .003, L, k, true);
      F.text('ADMIT', -.055, .054, .058, L, .19, k).text('ONE', -.055, -.022, .058, L, .19, k); F.text('STALLS', -.055, -.080, .021, L, .17, k); for (const s of [-1, 1]) { const x = -.055 + s*.130, y = -.020; F.poly(Array.from({ length: 10 }, (_, i) => { const a = i/10*TAU + PI/2, R = i % 2 ? .010 : .024; return [x + R*cos(a), y + R*sin(a)]; }), L, k); }
      for (let i = 0; i < 11; i++) F.dot(.178, -.110 + i*.022, .0052, '#1d3f96', k, 6); F.text('ROW F', .232, 0, .034, L, .18, k, PI/2);
      const K = art(g, back(f), .07, .0045), L2 = '#4f7fcf'; K.line([[-.150, -.108], [.262, -.108], [.262, .108], [-.150, .108]], .005, L2, k, true).text('KEEP', .056, .040, .056, L2, .18, k).text('THIS HALF', .056, -.042, .040, L2, .17, k); for (let i = 0; i < 11; i++) K.dot(-.178, -.110 + i*.022, .0052, L2, k, 6); for (let i = 0; i < 6; i++) K.line([[-.275, -.085 + i*.034], [-.205, -.085 + i*.034]], .008, L2, k);
      g.pop();
    },
  };
  T.ids = ['peg', 'birolid', 'bottletop', 'marble', 'airmail', 'plaster', 'ribbon', 'token', 'button', 'garter', 'bucket', 'teacup', 'toothbrush', 'pen', 'glove', 'carkey', 'icepack', 'blueprint', 'record', 'hoop', 'thimble', 'bead', 'crayon', 'ticket'];
  const cache = {};
  T.mesh = id => { if (cache[id] || !MAKE[id]) return cache[id]; const g = B.geo(); MAKE[id](g); for (let i = 3; i < g.C.length; i += 4) g.C[i] = max(g.C[i], .14); return cache[id] = g.mesh(); };          // a little light of their own, so they can be seen at night

  /* ---- 3. where they are ---- */
  T.places = {}; T.strayPlaces = [];
  const STONE = '#8aa4d8', STONE2 = '#6f8ccb', DARK = '#3f5ca6', WOOD = '#6b86c2', WOOD2 = '#4b66a8', SAND = '#dbe7f2', SAND2 = '#c0d3e7', SNOW = '#f1f7fc';
  const L = B.land, A = B.at; let props = [], items = [], byId = {}, updraft = null, palm = null;

  /* somewhere clear near (x, z): nothing to bump into, nothing built, nobody standing there */
  const settle = (x, z, r = 1, q = {}) => {
    const spots = B.places && B.places.spots ? Object.values(B.places.spots).flat().filter(s => s && s.x !== undefined) : [];
    const ok = (X, Z) => { const g = L.ground(X, Z), y = L.h(X, Z); if (g.on || (!q.wet && y < 1) || (q.flat && L.normal(X, Z, max(1.2, r))[1] < q.flat) || (q.road && L.road(X, Z) < q.road)) return false; const p = L.bump([X, Z], y, r, 2); if (hypot(p[0]-X, p[1]-Z) > .001) return false; for (const s of spots) if (hypot(s.x-X, s.z-Z) < r + 1.3) return false; for (const s of props) if (hypot(s.x-X, s.z-Z) < r + s.r + .6) return false; return true; };
    for (let d = 0; d < 30; d += 1.1) for (let i = 0, n = d ? 5 + floor(d*2) : 1; i < n; i++) { const a = i/n*TAU + d, X = x + d*sin(a), Z = z + d*cos(a); if (ok(X, Z)) return [X, L.h(X, Z), Z]; }
    return [x, L.h(x, z), z];
  };
  /* the highest thing anybody has built (or grown) within r, or null */
  const roof = (x, z, r, least) => { let b = null; for (let X = x-r; X <= x+r; X += 1) for (let Z = z-r; Z <= z+r; Z += 1) { if (hypot(X-x, Z-z) > r) continue; const g = L.ground(X, Z); if (g.on && !g.on.moving && g.y - L.h(X, Z) > least && (!b || g.y > b[1] + .05)) b = [X, g.y, Z]; } return b; };
  const local = (x, z, yaw, u, v) => [x + u*cos(yaw) + v*sin(yaw), z - u*sin(yaw) + v*cos(yaw)];                                          // u to the right of something facing yaw, v in front of it
  /* trample the grass round something, so that it can be found */
  let mown = false;
  const mow = (x, z, r) => { const G = L.G, N = L.N, cs = 2048/N, R = r + cs; for (let j = floor((z-R+1024)/cs); j <= (z+R+1024)/cs; j++) for (let i = floor((x-R+1024)/cs); i <= (x+R+1024)/cs; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const d = hypot((i+.5)*cs-1024-x, (j+.5)*cs-1024-z), k = (j*N+i)*4+3; G[k] *= B.smooth(r*.75, r + cs*.8, d); } mown = true; };
  const mowed = () => { if (!mown || !L.G) return; const gl = B.gl.gl; gl.activeTexture(gl.TEXTURE0 + 2); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L.N, L.N, gl.RGBA, gl.UNSIGNED_BYTE, L.G); gl.generateMipmap(gl.TEXTURE_2D); mown = false; };
  /* what a thing is lying on, leaning on, stuck to or hung from. stands still, so it is a batch of one */
  const prop = (x, y, z, yaw, r, build, far = 200) => { const g = B.geo(); build(g, (u, v) => { const p = local(x, z, yaw, u, v); return L.h(p[0], p[1]) - y; }); const b = B.batch(g.mesh(), { far, fixed: true }), i = b.add(x, y, z, yaw, 1), o = { x, y, z, r, b, i }; props.push(o); if (y > 1) mow(x, z, r + 1.3); return o; };
  const wall = (x, z, r, y0, y1) => L.wall({ x, z, r, y0, y1 });
  const rock = (g, w, h, d, seed, c, n = 11) => { const r = B.rng(seed), out = Array.from({ length: n }, (_, i) => { const a = i/n*TAU, k = .88 + r()*.16; return [w/2*k*Math.sign(cos(a))*abs(cos(a))**.7, h/2 + h/2*k*Math.sign(sin(a))*abs(sin(a))**.7]; }).map(([x, y]) => [x, max(-.3, y)]); g.color(c); loft(g, [[-d*.55, .60], [-d*.32, .92], [d*.05, 1.04], [d*.42, .97], [d*.5, .90]].map(([z, k]) => out.map(([x, y]) => [x*k, y > 0 ? y*k : y, z])), true, false); return out; };       // a boulder with a flat face to the front
  const wob = (p, a, k = 9) => p.flatMap((q, i) => i ? arc(5, t => { const o = p[i-1], x = o[0] + (q[0]-o[0])*t, y = o[1] + (q[1]-o[1])*t; return [x + a*sin(y*k + x*3), y + a*sin(x*k*1.3 + y)]; }).slice(i > 1 ? 1 : 0) : []);

  /* put a thing in the world. rest: how it lies until you come close, [pitch, roll]. lift: how far it rises to meet you. show: how it holds itself then */
  const put = (id, x, y, z, yaw = 0, q = {}) => { const o = Object.assign({ id, x, y, z, yaw, pitch: 0, roll: 0, lift: .32, r: 2.6, near: 5.5, w: 0, turn: 0, ph: (T.ids.indexOf(id)*.377) % 1, home: [x, y, z], at: T.places[id] = [x, y, z] }, q); byId[id] = o; items.push(o); return o; };

  const WHERE = {
    /* on the beach there are six sandcastles. one of them is a bucket */
    bucket() {
      const [x, y, z] = settle(-14, 597, 1.9, { flat: .9 }), yaw = PI*.92, spot = [0, 1, 2, 3, 4, 5].map(i => { const a = i/6*TAU + .4; return [1.02*sin(a), 1.02*cos(a)]; });
      prop(x, y, z, yaw, 1.7, (g, h) => {
        const turret = (u, v, k = 1) => { g.push().move(u, h(u, v) - .02, v).scale(k).rotY(u*3).color(SAND).lathe([[.222, 0], [.206, .03], [.152, .30]], 18).push().move(0, .30, 0).disc(.152, 18).pop(); for (let i = 0; i < 4; i++) g.push().rotY(i*PI/2 + PI/4).move(0, .355, .100).color(SAND).box(.088, .12, .070, .9).pop(); g.color(SAND2).push().move(0, .30, 0).cyl(.096, .092, .11, 12).pop(); g.pop(); };
        for (let i = 0; i < 5; i++) turret(...spot[i]); g.push().move(0, h(0, 0) - .05, 0).color(SAND).lathe([[.62, 0], [.50, .10], [.44, .50]], 20).push().move(0, .50, 0).disc(.44, 20).pop(); for (let i = 0; i < 8; i++) g.push().rotY(i*PI/4).move(0, .56, .38).box(.17, .14, .11, .92).pop(); g.pop(); turret(0, 0, 1); g.push().move(0, h(0, 0) + .40, 0); turret(0, 0, .9); g.color(WOOD2).move(0, .3, 0).cyl(.012, .010, .62, 5); g.color(ULTRA).sheet([.01, .60, 0], [.01, .42, 0], [.30, .47, .05], [.30, .53, .05]).pop();
        g.color(SAND2); for (let i = 0; i < 26; i++) { const a = i/26*TAU, b = (i+1)/26*TAU, R = 1.52, p = (a, r, k) => [r*sin(a), h(r*sin(a), r*cos(a)) + k, r*cos(a)]; g.quad(p(a, R+.14, -.02), p(b, R+.14, -.02), p(b, R, .10), p(a, R, .10)).quad(p(a, R, .10), p(b, R, .10), p(b, R-.16, -.02), p(a, R-.16, -.02)); }
        g.color(INK); for (let i = 0; i < 2; i++) g.push().move(.44*sin(.1 + i*.3), h(0, .4) + .17, .47*cos(.1 + i*.3)).rotY(.1 + i*.3).rotX(PI/2 - .12).scale(1, 1, 1.5).disc(.05, 9).pop();                         // windows, or a door
        g.push().move(1.72, h(1.72, .5), .5).rotZ(-.30).color(AZ).box(.16, .30, .02).move(0, .14, 0).color(PAPER).cyl(.017, .015, .46, 7).move(0, .46, 0).rotZ(PI/2).move(0, -.08, 0).color(AZ).cyl(.022, .022, .16, 7).pop(); });
      const [bx, bz] = local(x, z, yaw, ...spot[5]); wall(x, z, .55, y-1, y+.6); put('bucket', bx, L.h(bx, bz) + .145, bz, yaw + .5, { roll: PI, lift: .50 });
    },

    /* somebody has been queueing for the boat that does not go anywhere */
    ticket() {
      const [x, y, z] = settle(86, 549, 1.6, { road: 2, flat: .9 }), yaw = .9;
      prop(x, y, z, yaw, 1.4, (g, h) => { for (const u of [-1.05, 1.05]) g.push().move(u, h(u, 0), 0).color(DARK).cyl(.24, .20, .07, 14).color(WOOD2).cyl(.055, .05, .92, 10).move(0, .95, 0).color(ICE).sphere(.085, 12, 8).pop(); g.color(COB).tube(arc(14, t => [(t*2-1)*1.05, .84 - .30*sin(PI*t)**.9 + (h(-1.05, 0)*(1-t) + h(1.05, 0)*t), 0]), .032, 7); g.push().move(1.05, h(1.05, 0) + .66, .055).color(STONE).box(.10, .10, .03).pop(); });
      for (const u of [-1.05, 1.05]) { const p = local(x, z, yaw, u, 0); wall(p[0], p[1], .12, y-1, y+1); } const p = local(x, z, yaw, 1.05, .10); put('ticket', p[0], y + .70, p[1], yaw, { pitch: -.10, roll: .32, lift: .25 });
    },

    /* a washing line, with nothing on it */
    peg() {
      const [x, y, z] = settle(70, 476, 2.1, { road: 3, flat: .93 }), yaw = .55;
      prop(x, y, z, yaw, 2, (g, h) => { for (const u of [-1.8, 1.8]) g.push().move(u, h(u, 0) - .1, 0).rotZ(-u*.035).color(u < 0 ? WOOD : '#7490cc').cyl(.060, .045, 2.06, 8, false).move(0, 1.94, 0).color(WOOD2).box(.09, .06, .50).pop(); g.color(PAPER).tube(arc(16, t => [(t*2-1)*1.84, 1.90 - .20*sin(PI*t), 0]), .010, 4).tube([[1.84, 1.90, 0], [1.9, 1.6, .02], [1.88, 1.35, .05]], .010, 4); });
      for (const u of [-1.8, 1.8]) { const p = local(x, z, yaw, u, 0); wall(p[0], p[1], .09, y-1, y+2); } put('peg', x, y + 1.70 + .172, z, yaw + PI/2, { roll: PI, lift: .30, swing: .05 });
    },

    /* a stone basin for birds. that is not the moon in it */
    bottletop() {
      const [x, y, z] = settle(8, 510, .9, { road: 3 }), yaw = .4;
      prop(x, y, z, yaw, .7, (g) => { g.color(STONE).lathe([[.36, -.1], [.36, .08], [.25, .13]], 12, false).lathe([[.17, .13], [.115, .36], [.14, .56], [.22, .66]], 12).lathe([[.22, .66], [.50, .76], [.60, .90], [.62, .98]], 20).color('#b4c8ec').lathe([[.62, .98], [.53, .98]], 20, false).color(STONE2).lathe([[.53, .98], [.50, .90]], 20).color('#1d3f9e').push().move(0, .925, 0).disc(.525, 24).pop(); g.push().move(0, .927, 0); const F = art(g, (u, v) => [u, 0, -v]); F.ring(.04, .02, .33, .010, '#3f66c4', 1, 26).ring(.04, .02, .41, .007, '#33589f'.replace('9f', 'b8'), 1, 28); g.pop(); });
      wall(x, z, .5, y-1, y+1); put('bottletop', x + .03, y + .955, z, .3, { pitch: -(PI/2 - .32), lift: .38, bob: .012 });
    },

    /* people put them on posts, in case somebody comes back */
    glove() {
      const [x, y, z] = settle(-40, 456, 1.5, { road: 2.2 }), yaw = PI*.88, H = 1.14;
      prop(x, y, z, yaw, 1.4, (g, h) => { for (const [u, k, a] of [[-1.5, .82, .07], [0, H, 0], [1.6, .70, -.16]]) g.push().move(u, h(u, 0) - .15, 0).rotZ(a).color(u ? WOOD : '#7f9ad2').box(.15, 0.01, .15).move(0, .5*(k+.15), 0).box(.15, k+.15, .15, .92).pop(); g.color(ICE).tube(arc(8, t => [-1.5 + 1.42*t, .60 - .20*sin(PI*t) + .3*t + h(-1.5, 0)*(1-t), .08]), .009, 4); });
      for (const u of [-1.5, 0, 1.6]) { const p = local(x, z, yaw, u, 0); wall(p[0], p[1], .11, y-1, y+.8); } put('glove', x, y + H + .185, z, yaw, { lift: .22, wave: 1 });
    },

    /* a drawing: a house, a sun, someone large, and someone small that she forgot to colour in */
    crayon() {
      const [x, y, z] = settle(124, 356, 1.8, { road: 3.4 }), yaw = atan2(114-x, 372-z) , D = .42;
      prop(x, y, z, yaw, 1.6, (g, h) => { rock(g, 2.7, 1.95, 1.0, 4, '#cfdef4'); const F = art(g, flat(D+.085)), c = '#1f35b0', l = (p, w = .030) => F.line(wob(p, .012), w, c, 1);
        l([[-.95, .32], [-.40, .30], [.30, .33], [.98, .30]], .026); l([[-.92, .34], [-.92, .78], [-.42, .76], [-.42, .33]]); l([[-1.00, .74], [-.68, 1.10], [-.34, .75]]); l([[-.74, .34], [-.74, .56], [-.60, .56], [-.60, .34]], .024); l([[-.52, .97], [-.52, 1.16], [-.44, 1.16], [-.44, .88]], .024); l([[-.48, 1.20], [-.42, 1.30], [-.50, 1.38], [-.42, 1.48]], .020);
        F.dot(.62, 1.40, .125, c, 1, 14); for (let i = 0; i < 9; i++) { const a = i/9*TAU + .2; l([[.62 + .17*cos(a), 1.40 + .17*sin(a)], [.62 + (.26 + .03*(i%2))*cos(a), 1.40 + (.26 + .03*(i%2))*sin(a)]], .022); }
        F.ring(.12, .98, .082, .028, c, 1, 14); F.poly([[.03, .88], [.21, .88], [.30, .50], [-.05, .50]], '#4f6fe0', .8); l([[.04, .88], [-.05, .50], [.30, .50], [.20, .88]], .024); l([[.06, .50], [.05, .34]]); l([[.19, .50], [.20, .34]]); l([[.02, .80], [-.12, .62]]); l([[.22, .80], [.40, .60]]); F.dot(.09, .99, .011, c, 1, 6).dot(.15, .99, .011, c, 1, 6); l([[.08, .945], [.12, .930], [.16, .948]], .014);
        F.ring(.58, .70, .062, .016, c, 1, 14); F.line([[.53, .635], [.48, .43], [.68, .43], [.63, .635]], .016, c, 1, true); l([[.54, .43], [.54, .34]], .016); l([[.62, .43], [.62, .34]], .016); l([[.52, .58], [.40, .60]], .016); l([[.64, .58], [.74, .50]], .016); F.dot(.56, .71, .008, c, 1, 6).dot(.60, .71, .008, c, 1, 6); l([[.555, .672], [.605, .672]], .010);
        l([[-.12, 1.42], [-.06, 1.47], [-.01, 1.41], [.05, 1.48], [.11, 1.43]], .020); l([[-.30, 1.62], [-.25, 1.66], [-.21, 1.61], [-.16, 1.66], [-.12, 1.62]], .018);
        g.push().move(.62, h(.62, .98) + .05, .98); g.color(STONE2).blob(.34, .18, 3, 1, .52).pop(); });
      wall(x, z, 1.05, y-1, y+1.9); mow(...local(x, z, yaw, 0, 2.2), 2.2); const p = local(x, z, yaw, .56, .98); put('crayon', p[0], L.h(...p) + .280, p[1], yaw, { roll: -.93, lift: .34 });
    },

    /* a swimming pool ladder, going down into the lake */
    token() {
      const a = atan2(66 - A.lake.x, 262 - A.lake.z), at = d => [A.lake.x + d*sin(a), A.lake.z + d*cos(a)]; let d = 110; while (d > 60 && L.h(...at(d)) > A.lake.level + .22) d -= .1; const top = d; while (d > 60 && L.h(...at(d)) > A.lake.level - 1.15) d -= .1;
      const [x, z] = at(top), y = L.h(x, z), yaw = a + PI, run = top - d + .1; 
      prop(x, y, z, yaw, 1, (g, h) => { for (const s of [1, -1]) g.color(PAPER).tube([[s*.34, -.1, -.55], [s*.34, .62, -.55], [s*.34, .80, -.42], [s*.34, .86, -.20], [s*.34, .80, .04], [s*.34, .55, .20], [s*.34, h(0, run) - .05, run*.9]], .036, 8); for (let i = 0; i < 4; i++) { const t = .22 + i*.24, v = .20 + (run*.9 - .20)*t; g.color(ICE).push().move(0, .55 + (h(0, run) - .60)*t, v).box(.68, .045, .16).pop(); } });
      const [tx, tz] = at(d - .55); put('token', tx, max(L.h(tx, tz) + .34, A.lake.level - .85), tz, a, { pitch: -.95, lift: .30, r: 3, spin: 1 });
    },

    /* a stump. count the rings; then count the grooves */
    record() {
      const [x, y, z] = settle(100, 289, 1.1, { road: 2.5, flat: .9 }), H = .74;
      prop(x, y, z, .7, .9, (g, h) => { const R = a => .50 + .035*sin(a*5) + .05*sin(a*3+1), N = 26, ring = (k, y, e = 0) => arc(N, t => { const a = -t*TAU, r = R(a)*k + e*max(0, sin(a*5+.6)); return [r*sin(a), y, r*cos(a)]; }).slice(0, N); g.color(WOOD2); loft(g, [ring(1.18, -.25, .22), ring(1.10, .02, .12), ring(1, .16), ring(.96, H-.02), ring(.93, H)].map(r => r.reverse()), false, false); g.color('#b9cdee').push().move(0, H, 0); const F = art(g, (u, v) => [u, 0, -v]); F.poly(ring(.93, 0).map(p => [p[0], -p[2]]), '#c3d5f0', 0); for (const k of [.84, .74, .66, .55, .47, .36]) F.line(arc(28, t => { const a = t*TAU, r = R(a + PI/2)*k*(1 + .02*sin(a*7)); return [r*cos(a), r*sin(a)]; }).slice(0, 28), .010, '#86a3d8', 1, true); F.poly([[.10, .05], [.46, .20], [.47, .16]], WOOD2, 1.5); g.pop(); });
      L.platform({ x, z, r: .48, y: y + H }); wall(x, z, .48, y-1, y+H-.1); put('record', x, y + H + .014, z, 0, { pitch: -PI/2, lift: .34, spin: 45/60*TAU, tilt: -1.05 });
    },

    /* a nest. three eggs, and something she is sure will hatch */
    birolid() {
      const [x, y, z] = settle(242, 290, 1.5, { road: 6 }), H = 5.7;
      prop(x, y, z, .3, 1.2, (g) => { const tr = bez([0, -.4, 0], [.35, H*.35, .1], [-.40, H*.68, -.1], [0, H, 0], 12), c = '#a9bfe4', c2 = '#8ea9d8'; g.color(c).tube(tr, t => .40*(1-t)**1.2 + .13, 9, false);
        const br = (i, d, l, u, r) => { const p = tr[i]; g.tube(bez(p, [p[0]+d[0]*l*.4, p[1]+u*.2, p[2]+d[1]*l*.4], [p[0]+d[0]*l*.7, p[1]+u*.3, p[2]+d[1]*l*.7], [p[0]+d[0]*l, p[1]+u, p[2]+d[1]*l], 7), t => r*(1-t*.85), 6, false); }; g.color(c2); br(5, [1, .2], 1.9, 1.5, .11); br(7, [-.8, .5], 1.6, 1.3, .095); br(9, [.3, -.9], 1.3, .7, .07); br(3, [-.5, -.7], .7, .35, .10); g.color(c); for (let i = 0; i < 5; i++) { const a = i/5*TAU; br(11, [sin(a), cos(a)], .72, .50, .055); }
        const r = B.rng(21); g.push().move(0, H + .12, 0); g.color('#5a75b6').lathe([[.20, -.10], [.52, .02], [.62, .20]], 14, false).color('#a4bbe6').lathe([[.62, .20], [.44, .10], [0, .02]], 14, false); for (let i = 0; i < 44; i++) { const a = r()*TAU, R = .50 + r()*.16, e = a + .7 + r()*.7, h = .02 + r()*.24; g.color(r.pick([WOOD, WOOD2, '#8aa3d4', '#5a75b6'])).tube([[R*sin(a), h, R*cos(a)], [(R+.06)*sin((a+e)/2), h + .05*r(), (R+.06)*cos((a+e)/2)], [(R + r()*.16)*sin(e), h + (r()-.4)*.16, (R + r()*.16)*cos(e)]], .013 + r()*.008, 4); }
        for (const [u, v, a] of [[.18, .12, .4], [-.16, .16, -.5], [-.02, -.20, 1.2]]) g.push().move(u, .125, v).rotY(a).rotX(1.15).color('#a6d9f2').lathe(arc(8, t => { const q = t*PI; return [.088*sin(q)*(1 + .16*cos(q)), -.118*cos(q)]; }), 10).pop(); g.pop(); }, 340);
      wall(x, z, .42, y-1, y+H-.3); L.platform({ x, z, r: .85, y: y + H + .16 }); put('birolid', x + .02, y + H + .44, z + .02, .6, { roll: .30, lift: .26, r: 2.8 });
    },

    /* the wind has it. you will have to run about */
    airmail() {
      const c = A.light, hops = [2.2, 3.6, 5.2, .7].map((a, i) => { const d = i === 3 ? 27 : 17.5, p = settle(c.x + d*sin(a), c.z + d*cos(a), .7, { flat: .5 }); return p; }); const h = hops[0];
      put('airmail', h[0], h[1] + .28, h[2], 2, { pitch: -.55, lift: .22, near: 4.5, hops, hop: 0, fly: 0, flutter: 1 });
    },

    /* parked, rather carefully, where the road runs out */
    carkey() {
      const [x, y, z] = settle(446, 126, 1.1, { flat: .9 }), yaw = 2.2;
      prop(x, y, z, yaw, 1.1, (g, h) => { const strip = (a, b, w) => { const n = max(1, Math.ceil(hypot(b[0]-a[0], b[1]-a[1])/.25)), dx = b[0]-a[0], dz = b[1]-a[1], l = hypot(dx, dz), ox = dz/l*w/2, oz = -dx/l*w/2, P = (t, s) => { const u = a[0]+dx*t + s*ox, v = a[1]+dz*t + s*oz; return [u, h(u, v) + .055, v]; }; for (let i = 0; i < n; i++) g.quad(P(i/n, 1), P(i/n, -1), P((i+1)/n, -1), P((i+1)/n, 1)); }; g.color(PAPER); for (const u of [-1.05, -.35, .35, 1.05]) strip([u, -.48], [u, .55], .06); strip([-1.08, -.48], [1.08, -.48], .06);
        g.push().move(.72, h(.72, -.72), -.72).color(STEEL).cyl(.022, .022, 1.05, 7).move(0, 1.05, 0).color(ULTRA); ext(g, round(.40, .40, .05, 3), .035); art(g, flat(.0175)).line(round(.35, .35, .04, 2), .014, PAPER, 1, true).text('P', .01, 0, .22, PAPER, .22, 1); g.pop(); });
      const p = local(x, z, yaw, .72, -.72); wall(p[0], p[1], .06, y-1, y+1); put('carkey', x, y + .145, z + 0, yaw, { lift: .30 });
    },

    /* everything that is lost here rolls into the slip in the end. this has not quite set off */
    marble() {
      const a = atan2(-196 - A.slip.x, -150 - A.slip.z) - .16; let d = 60; while (d > 36 && L.h(A.slip.x + d*sin(a), A.slip.z + d*cos(a)) > 66) d -= .25; d += 6; const [x, y, z] = settle(A.slip.x + d*sin(a), A.slip.z + d*cos(a), .5);
      put('marble', x, y + .21, z, 0, { lift: 0, near: 3.6, ball: 0, v: [0, 0, 0], m: B.m4.id(), r: 2.4 });
    },

    /* first aid */
    plaster() {
      const [x, y, z] = settle(-70, -226, 1.8, { road: 4 }), yaw = atan2(-80-x, -222-z);
      prop(x, y, z, yaw, 1.6, (g) => { rock(g, 2.5, 2.2, 1.3, 9, '#b4c8ec', 10); const z0 = .65, F = art(g, flat(z0)); F.poly([[.10, 1.96], [.22, 1.95], [.10, 1.66], [.22, 1.42], [.07, 1.16], [.17, .92], [.02, .66], [.08, .44], [-.03, .16], [-.05, .45], [-.09, .68], [.05, .93], [-.05, 1.18], [.10, 1.42], [0, 1.68]], INK, 1).poly([[.17, .92], [.40, .80], [.52, .84], [.40, .76], [.12, .84]], INK, 1).poly([[-.05, 1.18], [-.26, 1.26], [-.34, 1.40], [-.29, 1.24], [-.03, 1.10]], INK, 1); });
      wall(x, z, 1.05, y-1, y+2.1); mow(...local(x, z, yaw, 0, 2.4), 2.4); const p = local(x, z, yaw, .06, .685); put('plaster', p[0], y + 1.16, p[1], yaw, { roll: -.72, lift: .10, out: .55 });
    },

    /* the second highest place there is */
    ribbon() {
      let b = [0, 0, -9]; for (let x = 396; x < 420; x += 1) for (let z = -376; z < -350; z += 1) if (L.h(x, z) > b[2] && hypot(x-442, z+354) > 28) b = [x, z, L.h(x, z)]; const [x, y, z] = [b[0], b[2], b[1]], yaw = PI*.35;
      prop(x, y, z, yaw, 1.6, (g, h) => { const box = (u, w, t, n) => { g.color(STONE).push().move(u, t/2 - .5, 0).box(w, t + 1, .8).pop().color(SNOW).push().move(u, t + .03, 0).box(w + .05, .09, .86, .94).pop().push(); art(g, flat(.40)).text(n, u, t - .20, .24, PAPER, .22, 1); g.pop(); }; box(0, .84, .92, '1'); box(.86, .84, .62, '2'); g.color(STONE).push().move(-.86, .19 - .5, 0).box(.84, 1.38, .8).pop().color(SNOW).push().move(-.86, .41, 0).box(.89, .09, .86, .94).pop(); }, 420);
      L.platform({ x, z, w: .84, d: .8, yaw, y: y + .96 }); for (const [u, t] of [[.86, .66], [-.86, .42]]) { const p = local(x, z, yaw, u, 0); L.platform({ x: p[0], z: p[1], w: .84, d: .8, yaw, y: y + t }); } const p = local(x, z, yaw, .86, 0); put('ribbon', p[0], y + .66 + .33, p[1], yaw, { pitch: -.12, lift: .22, swing: .04 });
    },

    /* it has been waiting to be pressed */
    button() {
      const [x, y, z] = settle(-362, 300, 1.2, { flat: .93, road: 5 });
      const o = prop(x, y, z, .5, .8, (g) => { g.color(STONE2).push().move(0, .02, 0).box(.92, .32, .92, .94).pop().push().move(0, .55, 0).color(STONE).box(.58, .86, .58, .90).pop().push().move(0, 1.02, 0).color('#a9c0ea').box(.72, .12, .72).pop().push().move(0, 1.081, 0); art(g, (u, v) => [u, 0, -v]).ring(0, 0, .29, .022, COB, 1, 30); g.pop(); });
      o.wall = wall(x, z, .42, y-1, y+1); o.down = B.s.things.button ? 1 : 0; o.b.set(o.i, { y: y - o.down*.30 }); byId.plinth = o; put('button', x, y + 1.13, z, .5, { pitch: -PI/2, lift: .20, press: o });
    },

    /* a pair of standing stones */
    garter() {
      const [x, y, z] = settle(A.once.x - 14, A.once.z + 33, 1.5, { flat: .8 }), yaw = atan2(A.once.x-x, A.once.z-z), prof = [[0, .115], [.10, .120], [.26, .185], [.40, .160], [.50, .172], [.62, .188], [.78, .250], [1, .330]], rad = t => { let i = 0; while (i < prof.length-2 && prof[i+1][0] < t) i++; const [a, r] = prof[i], [b, q] = prof[i+1]; return B.lerp(r, q, B.smooth(a, b, t)); }, H = 2.5;
      prop(x, y, z, yaw, 1.4, (g, h) => { for (const s of [1, -1]) { const p = t => [s*(.40 - .06*t + .05*sin(t*5)), .06 + (H-.06)*t + (1-t)*h(s*.4, 0), .06*sin(t*6.3 + (s > 0 ? 0 : .5)) + (s > 0 ? .10*sin(PI*t) : 0)]; g.color(s > 0 ? STONE : STONE2).tube(arc(16, p), rad, 12); g.push().move(s*.40, h(s*.4, 0) + .06, .13).rotY(s*.25).color(s > 0 ? STONE : STONE2).scale(.62, .5, 1.15).blob(.27, .08, 2, 2).pop(); } g.push().move(0, H + .18, 0).color(STONE).scale(1.12, .62, .72).blob(.70, .12, 6, 2).pop(); });
      for (const s of [1, -1]) { const p = local(x, z, yaw, s*.38, 0); wall(p[0], p[1], .2, y-1, y+H); } const t = .61, p = local(x, z, yaw, .40 - .06*t + .05*sin(t*5), .06*sin(t*6.3) + .10*sin(PI*t)); put('garter', p[0], y + .06 + (H-.06)*t, p[1], yaw + .15, { lift: 0, near: 0, r: 2.8, spin: 0 });
    },

    /* a little island, very clean */
    toothbrush() {
      const [x, y, z] = settle(-246, 646, 3, { flat: .9 }), yaw = PI*.95; let tooth;
      prop(x, y, z, yaw, 3, (g, h) => { const N = 10, at = i => { const a = (i/(N-1) - .5)*2.9; return [2.15*sin(a), 2.9*cos(a) - 1.5, a]; }; g.color('#7f9ce0'); loft(g, arc(22, t => { const [u, v, a] = at(-.5 + t*N), e = sin(PI*B.clamp(t, .03, .97))**.4; return arc(7, q => { const b = q*PI, w = .40*e*cos(b), k = .27*e*sin(b); return [u + w*sin(a), h(u, v) + k - .04, v + w*cos(a)]; }); }).reverse(), true, true);
        for (let i = 0; i < N; i++) { const [u, v, a] = at(i), back = abs(i - 4.5) > 2.6, w = back ? .52 : .40, d = back ? .46 : .24, H = back ? .56 : .70 - abs(i-4.5)*.02; if (i === 5) tooth = [u, v, a]; g.push().move(u, h(u, v) + .04, v).rotY(a).rotX(back ? 0 : -.08).color(SNOW); loft(g, [[0, .84, .84], [.25, .98, 1], [.62, 1.04, 1], [.88, .96, back ? .90 : .62], [1, .74, back ? .66 : .30]].map(([t, p, q]) => arc(12, s => { const b = -s*TAU; return [w/2*p*Math.sign(sin(b))*abs(sin(b))**.6, H*t + (back && t > .8 ? .05*cos(b*2)*(t-.8)*5 : 0), d/2*q*Math.sign(cos(b))*abs(cos(b))**.6]; }).slice(0, 12).reverse()), true); g.pop(); } }, 260);
      const [u, v, a] = tooth, p = local(x, z, yaw, u + .42*sin(a), v + .42*cos(a)); put('toothbrush', p[0], L.h(...p) + .44, p[1], yaw + a + PI - .62, { roll: 1.35, lift: .34, scrub: 1 });
    },

    /* follow the blots */
    pen() {
      const way = (a, b, t) => [a[0] + (b[0]-a[0])*t + 5*sin(t*8)*sin(PI*t), a[1] + (b[1]-a[1])*t + 3*sin(t*11)*sin(PI*t)], s = [-112, -482]; let e = [-112, -530], best = 9;                      // over the ice from the end of the road, keeping off the cracks
      for (let i = 0; i < 300; i++) { const a = i*2.4, d = 34 + i*.16, q = [s[0] + d*sin(a), s[1] - abs(d*cos(a))]; let k = -d*.02; for (let j = 0; j < 9; j++) k = max(k, abs(L.h(q[0] + (j ? 3.4*sin(j*PI/4) : 0), q[1] + (j ? 3.4*cos(j*PI/4) : 0)) - 74.5) - d*.02); for (let j = 0; j <= 60 && k < best; j++) k = max(k, abs(L.h(...way(s, q, j/60)) - 74.5) - d*.02); if (k < best) { const c = settle(q[0], q[1], 1); if (hypot(c[0]-q[0], c[2]-q[1]) < .1) { best = k; e = q; } } }
      const n = 34, r = B.rng(31);
      prop(s[0], L.h(...s), s[1], 0, .1, (g, h) => { const blot = (u, v, R, k) => { const m = 11, P = arc(m, t => { const a = t*TAU, q = R*(1 + (floor(t*m) % 2 ? k : -k*.4)*(.5 + r()*.6)); return [u + q*sin(a), v + q*cos(a)]; }).slice(0, m); g.color('#1c2fa6'); for (let i = 0; i < m; i++) { const a = P[i], b = P[(i+1)%m]; g.tri([u, h(u, v) + .05, v], [a[0], h(...a) + .045, a[1]], [b[0], h(...b) + .045, b[1]]); } }; for (let i = 0; i <= n; i++) { const t = i/n, q = way(s, e, t), u = q[0]-s[0], v = q[1]-s[1]; blot(u + (r()-.5)*.6, v + (r()-.5)*.6, .10 + .22*r() + .12*t, .35); if (r() < .5) blot(u + (r()-.5)*1.4, v + (r()-.5)*1.4, .05 + .06*r(), .1); } const u = e[0]-s[0], v = e[1]-s[1]; blot(u, v, .62, .30); blot(u + .5, v + .4, .30, .3); }, 300);
      put('pen', e[0], L.h(...e) + .34, e[1], 2.4, { roll: .62, lift: .30, drip: 1 });
    },

    /* a low wall of ice. look at it brick by brick */
    icepack() {
      const [x, y, z] = settle(-134, -446, 1.7, { road: 3, flat: .75 }), yaw = atan2(-121-x, -452-z), row = [[-.86, 0], [-.29, 0], [.28, 0], [.85, 0], [-.57, 1], [0, 1], [.57, 1], [-.28, 2]], BW = .55, BH = .39;
      prop(x, y, z, yaw, 1.4, (g, h) => { const r = B.rng(3); g.color(SNOW).push().move(0, -.16, 0).scale(1.35, .28, .6).blob(1, .12, 5, 2).pop(); row.forEach(([u, k], i) => { if (i === 6) return; g.push().move(u, .06 + BH*(k+.5), (r()-.5)*.05).rotY((r()-.5)*.09).color(['#bfe0f6', '#a9d4f2', '#cfe8f8'][i % 3], .08); loft(g, [[-.15, .94], [-.12, 1], [.12, 1], [.15, .94]].map(([d, s]) => round(BW*.97*s, BH*.95*s, .05, 2).map(([a, b]) => [a, b, d])), true, false); art(g, flat(.15)).line([[-.17, -.10], [-.02, .09]], .016, PAPER, 1).line([[-.08, -.11], [.03, .03]], .010, PAPER, 1); g.pop(); }); });
      L.wall({ x, z, w: 2.3, d: .3, yaw, y0: y-1, y1: y+.8 }); mow(...local(x, z, yaw, 0, 1.8), 2); const p = local(x, z, yaw, .57, .02); put('icepack', p[0], y + .06 + BH*1.5, p[1], yaw, { roll: .14, lift: .40 });
    },

    /* a paper dart, going round and round in air that is going up. it likes company */
    blueprint() {
      const [x, y, z] = settle(-172, 242, 3, {}); updraft = { x, z, r: 15, y0: y - 1, y1: y + 74, v: 9.5 }; B.updrafts.push(updraft); put('blueprint', x + 9, y + 55, z, 0, { lift: 0, near: 0, r: 3.4, dart: 1, a: 0 });
    },

    /* an ear, in the cliff that nobody goes to. it is listening for the hour */
    hoop() {
      const [x, y, z] = settle(-764, -330, 1.8, { flat: .72 }), yaw = -PI*.62, K = 1.25;
      prop(x, y, z, yaw, 1.7, (g, h) => { g.push().move(0, -.05, -.75).color('#94aede').scale(1.35, 1.15, .66).blob(1.45, .16, 8, 2).pop(); g.push().scale(K).move(0, .42, 0); const out = bez([-.34, .42], [-.52, 1.30], [-.30, 2.02], [.22, 2.04], 10).concat(bez([.22, 2.04], [.74, 2.02], [.86, 1.40], [.62, .92], 9).slice(1), bez([.62, .92], [.46, .62], [.42, .34], [.20, .12], 6).slice(1), bez([.20, .12], [.02, -.02], [-.26, .06], [-.34, .42], 6).slice(1, -1));
        g.color('#c3d4f0'); const c = [.12, 1.05]; loft(g, [[-.45, .82], [.02, 1], [.13, .97], [.17, .90]].map(([d, k]) => ccw(out).map(([u, v]) => [c[0] + (u-c[0])*k, c[1] + (v-c[1])*k, d])), true, false);
        const F = art(g, flat(.172)); F.poly(bez([-.12, .72], [-.34, 1.30], [.02, 1.50], [.22, 1.30], 9).concat(bez([.22, 1.30], [.40, 1.05], [.26, .74], [-.12, .72], 8).slice(1, -1)), '#2c4796', 1); F.poly(bez([-.02, 1.56], [.10, 1.86], [.50, 1.76], [.52, 1.34], 7).concat(bez([.52, 1.34], [.42, 1.56], [.20, 1.66], [-.02, 1.56], 7).slice(1, -1)), '#4a68b8', 1);
        const t3 = (p, r, d = .19) => g.tube(p.map(q => [q[0], q[1], d]), r, 8); g.color('#dbe7f8'); t3(bez([-.16, 1.20], [-.50, 1.66], [-.12, 2.02], [.22, 1.95], 9).concat(bez([.22, 1.95], [.70, 1.90], [.80, 1.36], [.52, .86], 9).slice(1)), t => .085*(.55 + .45*sin(PI*min(1, t*1.1)))); t3(bez([.10, 1.60], [.38, 1.46], [.50, 1.10], [.28, .70], 8), t => .070*(.6 + .4*sin(PI*t))); g.push().move(-.26, .92, .17).scale(.8, 1.5, .8).sphere(.10, 9, 7).pop(); F.dot(-.02, .27, .022, INK, 1, 9); g.pop(); }, 300);
      wall(x, z, 1.15, y-1, y+3); const p = local(x, z, yaw, -.02*K, .30); put('hoop', p[0], y + (.42 + .27)*K - .30 + .005, p[1], yaw, { lift: 0, out: .45, swing: .10, r: 2.8 });
    },

    /* a stone hand on the sea floor, as big as a house, and it had been sewing */
    thimble() {
      const [x, y, z] = settle(92, 642, 3, { wet: 1, flat: .8 }), yaw = PI*.93, tips = {};
      prop(x, y, z, yaw, 2.2, (g) => { const c = '#cfe0f6'; g.color(c); const el = (y0, w, d, u = 0, v = 0) => arc(12, t => { const a = -t*TAU; return [u + w*Math.sign(sin(a))*abs(sin(a))**.8, y0, v + d*cos(a)]; }).slice(0, 12).reverse(); loft(g, [el(-.8, .52, .38), el(.2, .50, .36), el(.75, .56, .36), el(1.25, .86, .36), el(1.9, .98, .34), el(2.35, .94, .30), el(2.52, .74, .20)], true);
        const fing = (n, p, r) => { tips[n] = p[p.length-1]; g.color(c).tube(p, t => r*(1 - .42*t) * (1 + .10*abs(sin(t*PI*2.6))), 10); const e = p[p.length-1]; g.push().move(...e).sphere(r*.58, 10, 7).pop(); };
        fing('index', bez([-.66, 2.25, 0], [-.74, 3.0, .02], [-.72, 3.7, .06], [-.66, 4.35, .10], 10), .205); fing('middle', bez([-.20, 2.40, 0], [-.22, 3.3, .05], [-.16, 4.0, .50], [-.06, 4.10, .95], 10), .265); fing('ring', bez([.26, 2.38, 0], [.32, 3.2, .05], [.34, 3.75, .55], [.36, 3.60, 1.05], 10), .25); fing('little', bez([.68, 2.2, 0], [.82, 2.9, .04], [.86, 3.25, .45], [.82, 3.05, .88], 9), .21); fing('thumb', bez([-.70, 1.10, .08], [-1.40, 1.5, .25], [-1.46, 2.1, .85], [-.95, 2.55, 1.15], 10), .29);
        g.color('#4a6cc0'); const F = art(g, flat(.345)); F.line(bez([-.62, 1.55], [-.20, 1.45], [.10, 1.25], [.12, .85], 8), .030, null, 2).line(bez([-.70, 1.95], [-.20, 1.98], [.30, 1.80], [.72, 1.50], 8), .026, null, 4); g.color('#2f55b8'); const r = B.rng(4); for (let i = 0; i < 9; i++) { const a = r()*TAU; g.push().move(1.1*sin(a), -.1, .9*cos(a)).rotY(r()*6).leaf(.9 + r()*.9, .16, .35, 4).pop(); } }, 260);
      wall(x, z, .85, y-2, y+2.4); const t = tips.index, p = local(x, z, yaw, t[0], t[2]); put('thimble', p[0], y + t[1] + .01, p[1], yaw, { lift: .36, r: 3 }); palm = local(x, z, yaw, .05, 1.0); palm = [palm[0], y + 2.75, palm[1]];
    },

    /* an old tree with one eye open */
    bead() {
      const [x, y, z] = settle(-470, 62, 2.8, { road: 4 }), yaw = atan2(-484-x, 74-z), R = .62;
      prop(x, y, z, yaw, 1.2, (g) => { const N = 18, ring = (r, y, e, w = 0) => arc(N, t => { const a = t*TAU, k = r + e*max(0, sin(a*4+.8)) + .03*sin(a*7); return [k*sin(a), y + w*(sin(a*3) + .6*sin(a*7+2)), k*cos(a)]; }).slice(0, N); g.color('#2f4c94'); loft(g, [ring(.92, -.3, .55), ring(.80, .05, .26), ring(.68, .45, .06), ring(.62, 1.0, 0), ring(.63, 1.6, 0), ring(.68, 2.1, .04, .04), ring(.66, 2.5, .05, .26), ring(.54, 2.46, .04, .26)], false, false); g.color('#16285e'); loft(g, [ring(.50, 1.9, 0), ring(.54, 2.46, .04, .26)].map(r => r.reverse()), false, false); g.push().move(0, 1.9, 0).disc(.55, 14).pop();
        const F = art(g, (u, v) => { const a = u/R; return [(R+.035)*sin(a), v, (R+.035)*cos(a)]; }, .12), eye = (k, h) => bez([-.46*k, 1.24], [-.20*k, 1.24 + .46*h], [.20*k, 1.24 + .46*h], [.46*k, 1.24], 9).concat(bez([.46*k, 1.24], [.20*k, 1.24 - .42*h], [-.20*k, 1.24 - .42*h], [-.46*k, 1.24], 9).slice(1, -1)); F.poly(eye(1, 1), '#0a1640', 1);
        g.color('#5b7cc8'); const lid = (p, r) => g.tube(p.map(([u, v]) => { const a = u/R; return [(R+.05)*sin(a), v, (R+.05)*cos(a)]; }), r, 7); lid(bez([-.54, 1.20], [-.22, 1.80], [.22, 1.80], [.54, 1.20], 12), t => .085*(.35 + .65*sin(PI*t))); lid(bez([-.52, 1.24], [-.20, .76], [.20, .76], [.52, 1.24], 12), t => .060*(.35 + .65*sin(PI*t))); g.color('#4767b2'); lid(bez([-.44, 1.76], [-.18, 2.02], [.20, 2.00], [.46, 1.72], 9), t => .045*sin(PI*t) + .006);
        g.color('#3a589f'); g.tube(bez([.5, 1.9, -.2], [1.0, 2.3, -.3], [1.2, 2.9, -.2], [1.15, 3.3, 0], 8), t => .13*(1-t) + .02, 6, false).tube(bez([-.4, 2.1, -.2], [-.8, 2.5, -.4], [-.9, 3.0, -.3], [-1.3, 3.2, -.2], 8), t => .11*(1-t) + .02, 6, false); });
      wall(x, z, .74, y-1, y+2.4); const p = local(x, z, yaw, 0, .66); put('bead', p[0], y + 1.27, p[1], yaw, { lift: 0, near: 7, out: .30, watch: 1, r: 2.8 });
    },

    /* tea, on an island in the sky, with its own weather */
    teacup() {
      const I = B.wilds && B.wilds.islands; let x, y, z;
      if (I && I.length > 3) { const o = I[min(I.length-2, 7)]; let best = null; for (let i = 0; i < 40 && !best; i++) { const a = i*2.4, d = o.r*(.32 + .012*i), X = o.x + d*sin(a), Z = o.z + d*cos(a), g = L.ground(X, Z, o.y + 6, 0), p = L.bump([X, Z], g.y, .8, 1.5); if (g.on && abs(g.y - o.y) < 5 && hypot(p[0]-X, p[1]-Z) < .001) best = [X, g.y, Z]; } [x, y, z] = best || [o.x, o.y, o.z]; }
      else { x = 40; z = 228; y = 51; const r = 1.7; prop(x, y, z, 0, r, g => { g.color('#7fa8e4').push().move(0, -.10, 0).cyl(r, r*.98, .10, 16).pop().color(DARK).lathe([[0, -2.1], [.35, -1.5], [1.0, -.8], [r*.98, -.1]], 9, false); }, 500); L.platform({ x, z, r, y }); }
      prop(x, y, z, 0, .5, g => { g.color(STONE2).push().move(0, .10, 0).scale(1.15, .5, 1).blob(.40, .10, 7, 2).pop().push().move(0, .235, 0).color('#a9c0ea').cyl(.30, .28, .06, 12).pop(); }, 160); put('teacup', x, y + .295 + .192, z, .5, { lift: .0, near: 0, storm: 1, spin: 0, r: 2.6 });
    },
  };

  /* ---- what they do about it ---- */
  const P = B.player, chest = [0, 0, 0], M = B.m4, bursts = []; let cloud, eye = [0, 0, 0], right = [1, 0, 0], upv = [0, 1, 0];
  const flying = () => P.mode === 'glide' || P.mode === 'air';
  const take = o => {
    if (o.gone || B.s.things[o.id]) return; o.gone = 1; o.t = 0; o.from = o.at.slice(); B.act.remove(o.act); B.s.things[o.id] = 1; if (o.press) o.press.go = 1; B.emit('thing', o.id);
  };
  const spinM = (m, x, y, z, a) => { const c = cos(a), s = sin(a), t = 1-c; return M.mul(new Float32Array([t*x*x+c, t*x*y+s*z, t*x*z-s*y, 0, t*x*y-s*z, t*y*y+c, t*y*z+s*x, 0, t*x*z+s*y, t*y*z-s*x, t*z*z+c, 0, 0, 0, 0, 1]), m); };

  /* the marble. it rolls when you get close, and there is only one place it can go */
  const roll = (o, dt, d) => {
    const c = A.slip, R = .215;
    if (o.ball === 0) { if (d < o.near && P.mode !== 'glide') { o.ball = 1; o.age = 0; const a = atan2(c.x-o.x, c.z-o.z); o.v = [1.6*sin(a), 0, 1.6*cos(a)]; } return; }
    if (o.ball !== 1) return; o.age += dt;
    for (let k = 0; k < 2; k++) { const h = dt/2, n = L.normal(o.x, o.z, .8), g = L.h(o.x, o.z) + R, cx = c.x-o.x, cz = c.z-o.z, l = hypot(cx, cz) || 1, low = o.y < 22;
      if (o.y > g + .06) o.v[1] -= 21*h; else { o.v[0] += n[0]*n[1]*17*h; o.v[2] += n[2]*n[1]*17*h; if (!low) { o.v[0] += cx/l*2.6*h; o.v[2] += cz/l*2.6*h; } const f = Math.exp(-(low ? .85 : .16)*h); o.v[0] *= f; o.v[2] *= f; }
      if (low && l < 13) { o.v[0] -= cx/l*9*h; o.v[2] -= cz/l*9*h; } if (low && l > 26) { o.v[0] += cx/l*14*h; o.v[2] += cz/l*14*h; }                                                     // the middle of the floor is taken
      const q = L.bump([o.x + o.v[0]*h, o.z + o.v[2]*h], o.y, R, .4), g2 = L.h(q[0], q[1]) + R; if (g2 > o.y + .9) { o.v[0] *= -.4; o.v[2] *= -.4; } else { o.x = q[0]; o.z = q[1]; } o.y += o.v[1]*h; const g3 = L.h(o.x, o.z) + R; if (o.y < g3) { o.y = g3; o.v[1] = o.v[1] < -3 ? -o.v[1]*.36 : max(0, o.v[1]*0); }
      const s = hypot(o.v[0], o.v[2]); if (s > .02) o.m = spinM(o.m, o.v[2]/s, 0, -o.v[0]/s, s*h/R);
      if ((low && o.y < g3 + .05 && s < .25 && o.age > 3) || o.age > 25) { if (L.h(o.x, o.z) > 20) { o.x = c.x + 19; o.z = c.z + 4; o.y = L.h(o.x, o.z) + R; } o.ball = 2; o.near = 5; o.lift = .3; o.v = [0, 0, 0]; break; } }
  };
  /* the letter. three times it gets away from you */
  const blow = (o, dt, d) => {
    if (o.fly) { o.fly = min(1, o.fly + dt/2.5); const a = o.hops[o.hop], b = o.hops[o.hop+1], c = A.light, t = B.smooth(0, 1, o.fly), a0 = atan2(a[0]-c.x, a[2]-c.z), a1 = a0 + B.turn(a0, atan2(b[0]-c.x, b[2]-c.z)), r = B.lerp(hypot(a[0]-c.x, a[2]-c.z), hypot(b[0]-c.x, b[2]-c.z), t) + 4*sin(PI*t), q = B.lerp(a0, a1, t);
      o.x = c.x + r*sin(q); o.z = c.z + r*cos(q); o.y = max(B.lerp(a[1], b[1], t), L.h(o.x, o.z)) + .28 + 3.2*sin(PI*t) + .5*sin(t*17)*sin(PI*t); if (o.fly >= 1) { o.fly = 0; o.hop++; o.y = b[1] + .28; } }
    else if (o.hop < o.hops.length-1 && d < 4.4) { o.fly = .001; }
  };
  const dart = (o, dt, d) => {
    o.a += dt*.55; const u = updraft, tx = u.x + 9*sin(o.a), tz = u.z + 9*cos(o.a), ty = o.home[1] + 2.2*sin(o.a*.7);
    if (flying() && d < 17) { o.with = (o.with || 0) + dt; const s = sin(P.yaw), c = cos(P.yaw), X = P.x - c*1.7 + s*2.2, Y = P.y + 1.1, Z = P.z + s*1.7 + c*2.2; o.x += P.vx*dt; o.y += P.vy*dt; o.z += P.vz*dt; const k = 1 - Math.exp(-(2 + o.with*2)*dt); o.x += (X-o.x)*k; o.y += (Y-o.y)*k; o.z += (Z-o.z)*k; o.yaw = B.dampAngle(o.yaw, P.yaw, 5, dt); o.pitch = B.damp(o.pitch, P.pitch, 5, dt); o.roll = B.damp(o.roll, P.roll, 5, dt); if (o.with > 2.2 && d < 5) take(o); }      // it flies along beside you for a bit
    else { o.with = 0; const k = 1 - Math.exp(-2.2*dt); o.x += (tx-o.x)*k; o.y += (ty-o.y)*k; o.z += (tz-o.z)*k; o.yaw = B.dampAngle(o.yaw, o.a + PI/2, 4, dt); o.pitch = B.damp(o.pitch, -.04, 3, dt); o.roll = B.damp(o.roll, -.42, 3, dt); }
  };

  const think = (o, dt) => {
    const at = o.at, d = hypot(chest[0]-at[0], chest[1]-at[1], chest[2]-at[2]);
    if (o.gone) { o.t += dt/.95; return; }
    if (o.ball !== undefined) roll(o, dt, d); if (o.hops) blow(o, dt, d); if (o.dart) dart(o, dt, d);
    const awake = o.near && d < o.near && o.ball !== 0 && o.ball !== 1 && !(o.hops && (o.fly || o.hop < o.hops.length-1)); o.w = B.damp(o.w, awake ? 1 : 0, awake ? 2.6 : 1.6, dt); const w = B.smooth(0, 1, o.w), t = B.t + o.ph*20;
    if (!o.watch) { if (awake) o.turn += dt*.8*w; else o.turn = B.dampAngle(o.turn, 0, 1.4, dt); }
    let yaw = o.yaw + o.turn, pitch = B.lerp(o.pitch, o.tilt === undefined ? -.10 : o.tilt, w), rl = B.lerp(o.roll, .05*sin(t*.9), w);
    if (o.dart) { pitch = o.pitch; rl = o.roll; }
    if (o.spin) { o.sp = (o.sp || 0) - o.spin*(B.calm ? .3 : 1)*dt; rl = o.sp; }
    if (o.watch) { const f = hypot(chest[0]-at[0], chest[2]-at[2]); const see = f < 45 ? B.clamp(B.turn(o.yaw, atan2(chest[0]-at[0], chest[2]-at[2])), -1.25, 1.25) : .5*sin(t*.23); o.turn = B.damp(o.turn, see, 4, dt); yaw = o.yaw + o.turn; pitch = B.damp(o.pit || 0, f < 45 ? B.clamp(-atan2(chest[1]+.3-at[1], max(f, .5)), -.7, .7) : 0, 4, dt); o.pit = pitch; rl = 0; }
    if (o.wave) { o.hi = B.damp(o.hi || 0, d < 34 && d > 3 ? 1 : 0, 2, dt); rl += (1-w)*o.hi*.24*sin(t*3.1); }
    if (o.swing) rl += (1-w)*o.swing*sin(t*1.7)*B.gl.env.uWind; if (o.bob) at[1] = 0;
    if (o.scrub) { const q = (1-w)*.17*sin(t*2.4)*B.smooth(-.3, .3, sin(t*.31)); at[3] = q; }                                                                                          // still going
    if (o.flutter && !o.fly) { pitch += (1-w)*.07*sin(t*7)*(.5+.5*sin(t*1.3)); }
    if (o.fly) { const k = sin(PI*o.fly); yaw += o.fly*9; pitch += k*1.4*sin(o.fly*19); rl = k*1.1*sin(o.fly*14 + 1); }
    const out = (o.out || 0)*w; at[0] = o.x + out*sin(o.yaw); at[1] = o.y + o.lift*w + .045*w*sin(t*1.5) + (o.bob ? (1-w)*o.bob*sin(t*1.1) : 0); at[2] = o.z + out*cos(o.yaw);
    if (o.scrub) { at[0] += at[3]*cos(o.yaw); at[2] -= at[3]*sin(o.yaw); at.length = 3; }
    o.m4 = o.ball === undefined ? M.trs(at[0], at[1], at[2], yaw, pitch, rl) : (() => { const m = M.mul(M.trs(0, 0, 0, o.turn), o.m); m[12] = at[0]; m[13] = at[1]; m[14] = at[2]; return m; })();
    if (P.mode === 'glide' && d < 2.3 && o.act.when() && !P.busy) take(o);                                                                                                    // if you are quick you can have it as you go past
  };

  /* a glint: a small cross, the way a printer would cut one. grows slowly and goes */
  const WHITE = [1, 1, 1], PALE = B.rgb('#bfe0ff');
  const glint = (x, y, z, d, ph, k = 1) => {
    const T0 = 3.4, t = ((B.t + ph*T0*3) % T0) / 1.25; if (t > 1) return; const s = sin(PI*t)**1.5 * k, r = (.05 + d*.0042) * s, f = min(.45, d*.05)/max(d, .1); x += (eye[0]-x)*f; y += (eye[1]-y)*f; z += (eye[2]-z)*f;
    B.spark(x, y, z, r*2.6, PALE, .5*s); B.spark(x, y, z, r*.62, WHITE, -1); if (d > 90) return;
    for (let i = 1; i < 5; i++) { const q = r*i*.52, z0 = r*(.5 - i*.095); for (const [a, b] of CROSS) B.spark(x + (right[0]*a + upv[0]*b)*q*(b ? 1.35 : 1), y + (right[1]*a + upv[1]*b)*q*(b ? 1.35 : 1), z + (right[2]*a + upv[2]*b)*q*(b ? 1.35 : 1), z0, WHITE, -1); }
  }, CROSS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  const showItem = o => {
    if (o.gone) { if (o.t >= 1) return; const e = o.t, k = B.smooth(0, 1, e), f = o.from; B.draw(T.mesh(o.id), M.trs(B.lerp(f[0], chest[0], k), B.lerp(f[1], chest[1], k) + .7*sin(PI*e), B.lerp(f[2], chest[2], k), o.yaw + o.turn + e*e*9, 0, 0, 1 - .93*e*e), NOSH); return; }
    const a = o.at, d = hypot(a[0]-eye[0], a[1]-eye[1], a[2]-eye[2]); if (d > 230 || !o.m4) return; B.draw(T.mesh(o.id), o.m4); if (d < 190) glint(a[0], a[1] + .12, a[2], d, o.ph, o.w > .5 ? .7 : 1);
    if (o.drip && d < 60) { const n = (B.t*.42 + o.ph) % 1, p = M.at(o.m4, -.19, -.275, .01), g = L.h(p[0], p[2]); if (n < .5) B.spark(p[0], p[1] - .01, p[2], .012 + n*.03, DROP, -1); else { const y = p[1] - .02 - 9*(n-.5)**2*2.4; if (y > g) B.spark(p[0], y, p[2], .028, DROP, -1); } }
    if (o.storm && d < 130) { const x = a[0], y = a[1] + .72, z = a[2], g = B.smooth(.86, 1, sin(B.t*.9 + sin(B.t*.37)*2))*.5; B.draw(cloud, M.trs(x + .03*sin(B.t*.6), y + .02*sin(B.t*1.1), z, B.t*.12), { glow: g }); if (d < 45) for (let i = 0; i < 14; i++) { const t = (B.t*(1.1 + (i%3)*.13) + i*.37) % 1, q = i*2.4, r = .035 + .012*(i%9); B.spark(x + r*sin(q), y - .10 - t*.52, z + r*cos(q), .011, DROP2, -.9); } }
  };
  const NOSH = { shadow: false }, DROP = B.rgb('#1c2fa6'), DROP2 = B.rgb('#4f86e6');

  /* ---- 4. strays ---- */
  /* a stray is a flame printed in three pulls: a dark edge, a pale inside, and a white bit that looks about.
     bold      comes to see what you are            shy     backs off, dithers, gives in. sooner if you keep still
     dozy      asleep; wakes with a start           proud   stays on its perch and swells
     guide     runs on ahead and waits              air     holds its place in a ring or a line, and leans to you as you pass
     sly       is only there from one side          shut    under the button */
  let S = [];
  const TAIL = 9, tint = [['#1c3fd6', '#8cc6ff'], ['#2b49c8', '#a9b8ff'], ['#0f63d2', '#86dcff'], ['#3a3fd0', '#b3c0ff'], ['#1358c4', '#9bd0ff']].map(c => c.map(B.rgb)), HOT = B.rgb('#5b9cff');
  const stray = (kind, x, y, z, q = {}) => { const n = S.length, home = [x, y, z], t = B.rng(n*77 + 5); T.strayPlaces.push(home); S.push(Object.assign({ n, kind, home, p: home.slice(), v: [0, 0, 0], tail: Array.from({ length: TAIL }, (_, i) => [x, y + i*.07, z]), mood: 'rest', t: 0, nerve: 1.5 + t()*1.6, ph: t()*50, c: tint[n % tint.length], lit: 1, puff: 1, look: [0, 0, 0], leg: 0, big: .92 + t()*.22 }, q)); return S[n]; };
  const above = (x, z, up, r = .8, q = {}) => { const p = settle(x, z, r, q); return [p[0], p[1] + up, p[2]]; };

  const scatter = () => {
    const k = (kind, p, q) => stray(kind, p[0], p[1], p[2], q), I = B.wilds && B.wilds.islands && B.wilds.islands.length > 5 ? B.wilds.islands : null;
    /* 0-4: the beach and Hither */
    k('bold', above(17, 566, 1.3)); k('shy', [104, max(1.7, L.ground(104, 571).y + 1.4), 571]); k('dozy', above(46, 514, .9)); { const r = roof(A.hither.x, A.hither.z, 56, 2.6); r ? k('proud', [r[0], r[1] + .55, r[2]]) : k('proud', above(26, 478, 5)); }
    k('guide', above(8, 485, 1.4), { path: [[8, 485], [-10, 470], [-26, 460], [-39, 451]] });
    /* 5-9: off the little hill, down over the lizard's side, and up at the end */
    for (const p of [[102, 27.4, 435], [101.5, 21.6, 449], [101, 16.9, 466], [100.5, 13.6, 483], [100, 13.2, 500]]) { const h = L.h(p[0], p[2]); k('air', [p[0], max(p[1], h + 2.2), p[2]]); }
    /* 10-14: the road north, and the places along it */
    k('guide', above(86, 396, 1.4), { path: [[86, 396], [104, 374], [114, 350], [117, 325], [120, 298]] }); k('shy', above(84, 268, 1.2)); k('dozy', above(-96, 404, .8)); k('shy', above(224, 318, 1.5)); k('proud', above(150, 453, 2.6));
    /* 15-19: round and up, in the rising air */
    { const u = updraft, y = L.h(u.x, u.z); for (let i = 0; i < 5; i++) { const a = i*1.35 + .4; k('air', [u.x + 6.5*sin(a), y + 5 + i*9.5, u.z + 6.5*cos(a)]); } }
    /* 20-24: a ring over the lake. go through the middle */
    { const c = [83, 44.5, 230], n = [-.546, -.838]; mow(108, 268, 4.5); mow(104, 262, 4); for (let i = 0; i < 5; i++) { const a = i/5*TAU + PI/2, r = 4.2; k('air', [c[0] + n[1]*r*cos(a), c[1] + r*sin(a), c[2] - n[0]*r*cos(a)]); } }
    /* 25-29: up the islands, in the gaps */
    for (let i = 0; i < 5; i++) { if (I) { const j = min(I.length-2, [0, 2, 5, 8, I.length-3][i]), a = I[j], b = I[j+1], d = hypot(b.x-a.x, b.z-a.z) || 1, e = max(0, d - a.r - b.r)*.5 + a.r, t = e/d; k('air', [a.x + (b.x-a.x)*t, B.lerp(a.y, b.y, t) + 3.4, a.z + (b.z-a.z)*t]); } else { const t = (i+.6)/5, a = t*9; k('air', [40 + 70*(1-t*.6)*sin(a), 60 + 350*t, 115 + 70*(1-t*.6)*cos(a)]); } }
    /* 30-34: the quarry, the highest place there is, and the long way down from it */
    k('dozy', above(312, -302, .8, 1.2)); k('proud', [442, L.h(442, -354) + 1.5, -354]); k('air', [448, 195, -315]); k('air', [457, 178.5, -262]); k('air', [466, 163.5, -205]);
    /* 35-39: the ice, and Vat's hill */
    for (const [X, Z] of [[-216, -582], [-60, -556]]) { let t = 0, x = X, z = Z, lo = L.h(X, Z); for (let i = 1; i < 90; i++) { const a = i*2.4, d = 1.7*Math.sqrt(i), q = L.h(X + d*sin(a), Z + d*cos(a)); if (q < lo - 1) { lo = q; x = X + d*sin(a); z = Z + d*cos(a); } } for (let a = 0; a < 8; a++) t += L.h(x + 14*sin(a*.785), z + 14*cos(a*.785))/8; k('air', [x, t + 1.2, z]); } k('dozy', above(-118, -640, .9)); k('shy', above(-150, -806, 1.6)); k('shy', above(536, 146, 1.5));
    /* 40-44: the wood, the pit, the button */
    k('sly', above(-545, 44, 1.5), { face: [sin(2.2), cos(2.2)] }); k('sly', above(-468, -56, 1.7), { face: [sin(4), cos(4)] }); k('dozy', above(-246, -182, 1)); { const b = byId.plinth; for (const s of [-1, 1]) k('shut', [b.x + s*.1, b.y + 1.3, b.z], { side: s }); }
    /* 45-49: the sea and the ends of things */
    k('deep', palm || above(92, 642, 2, 1, { wet: 1 })); k('deep', above(178, 652, 1.6, 1, { wet: 1 })); { const r = roof(A.light.x, A.light.z, 14, 4); r ? k('proud', [r[0], r[1] + .8, r[2]]) : k('proud', [A.light.x, A.light.h + 5.5, A.light.z]); } k('bold', above(636, 508, 1.3), { far: 60 }); k('shy', above(-908, 424, 1.5));
  };

  const catchIt = s => {
    if (s.mood === 'held' || B.s.strays[s.n]) return; s.mood = 'held'; s.t = 0; s.a0 = atan2(s.p[0]-chest[0], s.p[2]-chest[2]); s.r0 = min(2.2, hypot(s.p[0]-chest[0], s.p[2]-chest[2])); s.y0 = s.p[1]-chest[1]; B.s.strays[s.n] = 1; B.emit('stray', Object.keys(B.s.strays).length);
  };
  const live = (s, dt) => {
    const p = s.p, h = s.home, t = B.t + s.ph, dx = p[0]-chest[0], dy = p[1]-chest[1], dz = p[2]-chest[2], d = hypot(dx, dy, dz) || .01, fl = P.mode === 'glide', still = P.pace < .7, deep = s.kind === 'deep'; s.t += dt; s.d = d;
    if (s.mood === 'held') {                                                                                                                                                       // once round, then into the coat
      const e = min(1, s.t/1.75), a = s.a0 + e*TAU*1.12, r = B.lerp(s.r0, 1.15, B.smooth(0, .25, e)) * (1 - B.smooth(.68, 1, e)) + .02; p[0] = chest[0] + r*sin(a); p[1] = chest[1] + B.lerp(s.y0, .35*sin(a*2), B.smooth(0, .3, e))*(1 - B.smooth(.7, 1, e)); p[2] = chest[2] + r*cos(a); s.puff = 1 - .6*B.smooth(.75, 1, e); s.lit = 1.2;
      if (e >= 1) { s.mood = 'gone'; bursts.push({ t: 0, c: s.c[1] }); } return;
    }
    if (s.kind === 'shut') { if (s.mood === 'rest') { s.lit = 0; if (B.s.things.button && (byId.plinth.down > .6)) { s.mood = 'pop'; s.t = 0; s.v = [s.side*1.8, 6.5, 1.2]; } return; } s.lit = B.damp(s.lit, 1, 5, dt); }
    if (s.kind === 'sly') { const ex = eye[0]-h[0], ez = eye[2]-h[2], l = hypot(ex, ez) || 1, f = (ex*s.face[0] + ez*s.face[1])/l; s.lit = B.damp(s.lit, s.mood === 'rest' && d > 2.4 ? B.smooth(.10, .62, f) : 1, 4, dt); if (s.lit < .35 && s.mood === 'rest') return; }

    let tx = h[0] + .55*sin(t*.41) + .25*sin(t*.93), ty = h[1] + .22*sin(t*.67) + .10*sin(t*1.6), tz = h[2] + .55*cos(t*.36) + .25*sin(t*.81), sp = 1.6, seen = 0, want = 1;
    const see = s.far || (s.kind === 'bold' ? 13 : s.kind === 'dozy' ? 4.2 : s.kind === 'guide' ? 9 : s.kind === 'proud' ? 6 : 8.5);
    if (s.mood === 'rest') {
      if (s.kind === 'air') { tx = h[0] + .12*sin(t*.7); ty = h[1] + .20*sin(t*.9); tz = h[2] + .12*cos(t*.6); if (flying() && d < 9.5 || d < 3) { s.mood = 'give'; s.t = 0; } }
      else if (s.kind === 'dozy') { tx = h[0]; tz = h[2]; ty = h[1] - .35 + .06*sin(t*.8); s.lit = B.damp(s.lit, .55 + .12*sin(t*.8), 2, dt); want = .82 + .06*sin(t*.8); if (d < see) { s.mood = 'start'; s.t = 0; s.v = [dx/d*2.5, 5.5, dz/d*2.5]; } }
      else if (s.kind === 'proud') { tx = h[0]; tz = h[2]; ty = h[1] + .08*sin(t*1.2); if (d < see) { seen = 1; want = 1.45; s.wait = (s.wait || 0) + dt; if (s.wait > 5 && d < 4.5) { s.mood = 'give'; s.t = 0; } } }
      else if (d < see) { s.mood = 'see'; s.t = 0; s.v[1] += 2.4; }
    }
    if (s.mood === 'see') { const b = s.kind === 'shy' || deep ? 1.6 : 0; seen = 1; tx = p[0] + dx/d*b; tz = p[2] + dz/d*b; ty = max(h[1], chest[1]) + .25; want = 1.2; sp = 2; if (s.t > .75) { s.mood = s.kind === 'bold' ? 'look' : s.kind === 'guide' ? 'lead' : 'shy'; s.t = 0; } }
    else if (s.mood === 'start') { seen = 1; s.lit = B.damp(s.lit, 1.1, 6, dt); want = 1.3; tx = h[0] + dx/d*1.2; tz = h[2] + dz/d*1.2; ty = h[1] + 1.1; sp = 3; if (s.t > 1.5) { s.mood = 'shy'; s.nerve = .8; s.t = 0; } }
    else if (s.mood === 'pop') { seen = s.t > .8 ? 1 : 0; tx = h[0] + s.side*(1.6 + .4*sin(t)); ty = h[1] + 1.4 + .3*sin(t*2); tz = h[2] + 1.2*cos(t); sp = 3; if (s.t > 2.6 && d < 9) { s.mood = 'look'; s.t = 0; } }
    else if (s.mood === 'look') { seen = 1; const a = atan2(dx, dz) + 1.1, r = max(1.9, 3.4 - s.t*.5); tx = chest[0] + r*sin(a); ty = chest[1] + .4 + .35*sin(t*2.3); tz = chest[2] + r*cos(a); sp = 5.5; if (s.t > 2.6) { s.mood = 'give'; s.t = 0; } if (d > 40) s.mood = 'rest'; }
    else if (s.mood === 'lead') { const w = s.path, e = w.length-1; seen = d < 7 ? 1 : 0; const q = w[min(s.leg, e)]; tx = q[0] + .3*sin(t); tz = q[1] + .3*cos(t); ty = L.ground(q[0], q[1]).y + 1.5 + .2*sin(t*2); sp = 10.5; const near = hypot(p[0]-q[0], p[2]-q[1]) < 1.6; if (near && d < 7.5) { if (s.leg >= e) { s.mood = 'shy'; s.home = [q[0], ty, q[1]]; s.nerve = .5; s.t = 0; } else s.leg++; } if (d > 60) { s.leg = 0; s.mood = 'rest'; } }
    else if (s.mood === 'shy') {                                                                                                                                                     // off a little way; not too far; oh, all right
      seen = 1; s.nerve -= dt*(still ? 1.7 : 1)*(d < 6 ? 1.2 : .4); const l = hypot(dx, dz) || .01, ux = dx/l, uz = dz/l; sp = deep ? 3 : 4.1;
      if (still) { const r = 2.5 + .9*sin(s.t*2.1); tx = chest[0] + (ux + uz*.35)*r; tz = chest[2] + (uz - ux*.35)*r; ty = chest[1] + .3; sp = 2.4; }
      else { tx = p[0] + (ux*.8 + uz*.6*Math.sign(sin(s.ph)))*3; tz = p[2] + (uz*.8 - ux*.6*Math.sign(sin(s.ph)))*3; ty = chest[1] + .5; const ax = tx-h[0], az = tz-h[2], al = hypot(ax, az), lim = 6.5; if (al > lim) { tx = h[0] + ax/al*lim; tz = h[2] + az/al*lim; } }
      if (s.nerve <= 0) { s.mood = 'give'; s.t = 0; } if (d > 26) { s.mood = 'rest'; s.nerve = max(s.nerve, .8); }
    }
    if (s.mood === 'give') {
      seen = 1; want = 1.15; const k = 1 - Math.exp(-(fl ? 6 + s.t*9 : 1.2 + s.t*4.5)*dt); if (fl || flying()) { p[0] += P.vx*dt*min(1, s.t*4); p[1] += P.vy*dt*min(1, s.t*4); p[2] += P.vz*dt*min(1, s.t*4); } p[0] += (chest[0]-p[0])*k; p[1] += (chest[1]+.1-p[1])*k; p[2] += (chest[2]-p[2])*k; if (d > 45) { s.mood = 'rest'; s.v = [0, 0, 0]; }
    } else { const ex = tx-p[0], ey = ty-p[1], ez = tz-p[2], l = hypot(ex, ey, ez) || .01, q = min(sp, l*2.4)/l, g = 1 - Math.exp(-4.5*dt); s.v[0] += (ex*q - s.v[0])*g; s.v[1] += (ey*q - s.v[1])*g; s.v[2] += (ez*q - s.v[2])*g; p[0] += s.v[0]*dt; p[1] += s.v[1]*dt; p[2] += s.v[2]*dt; const f = L.h(p[0], p[2]) + .45; if (p[1] < f) p[1] = f; if (deep) p[1] = min(p[1], -.9); }
    s.puff = B.damp(s.puff, want, 5, dt); if (s.mood !== 'rest' || s.kind !== 'dozy') if (s.kind !== 'sly' && s.kind !== 'shut') s.lit = B.damp(s.lit, 1, 3, dt);
    /* the white bit: wanders, then finds you */
    const g = 1 - Math.exp(-7*dt), lx = seen ? -dx/d : .8*sin(t*.5 + sin(t*.31)*2), ly = seen ? -dy/d : .5*sin(t*.37), lz = seen ? -dz/d : .8*cos(t*.5 + sin(t*.31)*2); s.look[0] += (lx-s.look[0])*g; s.look[1] += (ly-s.look[1])*g; s.look[2] += (lz-s.look[2])*g;
    if (d < (fl ? 2.8 : 1.35) && !(s.kind === 'shut' && s.mood === 'pop' && s.t < .8)) catchIt(s);
  };
  const trail = (s, dt) => {
    s.k = max(1, min(90, hypot(s.p[0]-eye[0], s.p[1]-eye[1], s.p[2]-eye[2]))*.0062/.17); const R = .17*s.big*s.puff*s.k; let q = s.p;               // a little larger far away, so that a line of them can be read
    const k = 1 - Math.exp(-13*dt), t = B.t*3 + s.ph, lazy = s.kind === 'dozy' && s.mood === 'rest';
    for (let i = 0; i < TAIL; i++) { const a = s.tail[i], g = R*(lazy ? .25 : .42), w = (i+1)*.012; const x = q[0] + w*sin(t - i*.8), y = q[1] + g, z = q[2] + w*cos(t*.8 - i*.7); a[0] += (x-a[0])*k; a[1] += (y-a[1])*k; a[2] += (z-a[2])*k; const dx = a[0]-q[0], dy = a[1]-q[1], dz = a[2]-q[2], l = hypot(dx, dy, dz), m = R*.80; if (l > m) { const f = m/l; a[0] = q[0]+dx*f; a[1] = q[1]+dy*f; a[2] = q[2]+dz*f; } q = a; }
  };
  const showStray = s => {
    const p = s.p, d = hypot(p[0]-eye[0], p[1]-eye[1], p[2]-eye[2]); if (s.lit < .03 || d > 900) return; const night = B.gl.env.uNight || 0, br = .5 + .5*sin(B.t*1.3 + s.ph), R = .17*s.big*s.puff*(s.k || 1), l = min(1, s.lit);
    if (s.kind === 'deep' && eye[1] > 0 && d < 240) { const q = .30 + .1*br; B.spark(p[0], .45, p[2], 2.6, HOT, q*.55); B.spark(p[0], .46, p[2], 1.0, PALE, q); }                                      // the sea, lit from underneath
    if (d > 85) { const z = d*.0046*(.9 + .2*br); B.spark(p[0], p[1], p[2], z*2.1, s.c[0], .75*l); B.spark(p[0], p[1], p[2], z, PALE, (.75 + .25*br)*l); return; }
    B.spark(p[0], p[1], p[2], R*(5.2 + br), night > .5 ? HOT : s.c[0], (.20 + .22*night)*l);
    const step = d > 40 ? 2 : 1; for (let i = TAIL-1; i >= 0; i -= step) { const a = s.tail[i], q = 1 - (i+1)/(TAIL+.6); B.spark(a[0], a[1], a[2], R*(.12 + .92*q**.85), s.c[0], -l); } B.spark(p[0], p[1], p[2], R*1.12, s.c[0], -l);
    for (let i = TAIL-4; i >= 0; i -= step) { const a = s.tail[i], q = 1 - (i+1)/(TAIL-2.4); B.spark(a[0], a[1], a[2], R*(.05 + .76*q), s.c[1], -l); } B.spark(p[0], p[1], p[2], R*.86, s.c[1], -l);
    const o = R*.34, w = s.kind === 'dozy' && s.mood === 'rest' ? .16 : .40; B.spark(p[0] + s.look[0]*o, p[1] + s.look[1]*o, p[2] + s.look[2]*o, R*w, WHITE, -l);
  };

  T.init = () => {
    props = []; items = []; S = []; T.places = {}; T.strayPlaces = [];
    for (const id in WHERE) WHERE[id](); scatter(); mowed();
    { const g = B.geo(), lump = (x, y, z, r, k = .72) => g.push().move(x, y, z).scale(1, k, .9).sphere(r, 14, 9).pop(); g.paint((x, y) => y < -.035 ? '#4a62ac' : y < .045 ? '#8ea6d8' : '#e3ecf8', .12); lump(0, -.03, 0, .25, .42); lump(.20, -.01, .03, .14); lump(-.21, -.01, .03, .15); lump(.05, .07, -.03, .17); lump(-.10, .03, .10, .13); lump(.13, .02, .11, .11); cloud = g.mesh(); }
    for (const o of items) { if (B.s.things[o.id]) { o.gone = 1; o.t = 1; continue; } T.mesh(o.id); o.act = B.act.add({ at: () => o.at, r: o.r, label: 'Pick it up', when: () => !o.gone && !o.dart && o.ball !== 0 && o.ball !== 1 && !(o.hops && (o.fly || o.hop < o.hops.length-1)), go: () => take(o) }); }
    for (const s of S) if (B.s.strays[s.n]) s.mood = 'gone';
  };

  T.update = dt => {
    chest[0] = P.x; chest[1] = P.y + (P.mode === 'sit' ? .75 : P.mode === 'glide' ? .5 : 1.05); chest[2] = P.z;
    for (const o of items) { if (o.gone && o.t >= 1) continue; const a = o.at; if (!o.gone && o.m4 && !o.fly && o.ball !== 1 && !o.dart && hypot(a[0]-eye[0], a[2]-eye[2]) > 240) continue; think(o, dt); }
    { const o = byId.plinth; if (o.go && o.down < 1) { o.down = min(1, o.down + dt*1.1); o.b.set(o.i, { y: o.y - .30*B.smooth(0, 1, o.down) }); o.wall.y1 = o.y + 1 - .3*o.down; } }
    for (const s of S) { if (s.mood === 'gone') continue; const far = hypot(s.p[0]-chest[0], s.p[1]-chest[1], s.p[2]-chest[2]), e = hypot(s.p[0]-eye[0], s.p[2]-eye[2]); if (far > 130 && s.mood !== 'held' && s.mood !== 'rest') { s.mood = 'rest'; s.leg = 0; } if (min(far, e) > 130 && s.kind !== 'sly') continue; live(s, dt); if (e < 95) trail(s, dt); }
    for (let i = bursts.length-1; i >= 0; i--) if ((bursts[i].t += dt/.8) > 1) bursts.splice(i, 1);
  };

  T.draw = () => {
    eye = B.view ? B.view.eye : B.cam.eye; const to = B.view ? B.view.at : B.cam.at, f = [to[0]-eye[0], to[1]-eye[1], to[2]-eye[2]], l = hypot(...f) || 1, h = hypot(f[0], f[2]) || 1; right = [-f[2]/h, 0, f[0]/h]; upv = [-f[0]*f[1]/(h*l), h/l, -f[2]*f[1]/(h*l)];
    for (const o of items) showItem(o); for (const s of S) if (s.mood !== 'gone') showStray(s);
    for (const b of bursts) for (let i = 0; i < 9; i++) { const a = i/9*TAU + .4, r = .15 + b.t*.75; B.spark(chest[0] + (right[0]*cos(a) + upv[0]*sin(a))*r, chest[1] + (right[1]*cos(a) + upv[1]*sin(a))*r, chest[2] + (right[2]*cos(a) + upv[2]*sin(a))*r, .045*(1-b.t), i % 2 ? WHITE : b.c, -1); }
    const u = updraft; if (u && hypot(u.x-eye[0], u.z-eye[2]) < 190) for (let i = 0; i < 16; i++) { const t = (B.t*.085 + i/16) % 1, a = i*2.4 + t*5, r = 3.5 + (i % 4)*2.2; B.spark(u.x + r*sin(a), u.y0 + 2 + t*62, u.z + r*cos(a), .075, PALE, -.75*sin(PI*t)); }      // bits of fluff, so that you can see the air
  };
})();
