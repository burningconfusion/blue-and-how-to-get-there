/* Animals. Mostly from the south coast of Australia, which is one of the places Blue bumped into.

   How it is done: every small moving creature is made of a few stiff parts (a head, a wing, a foot). Each frame the ones
   near you are stamped, part by part, into one big mesh (the "press"), so a whole parade of penguins costs one draw call
   and still has real joints. The whale has a press of its own: its skin is bent along the path it is swimming. */
(() => {
  const { sin, cos, sqrt, abs, max, min, PI, hypot, floor, exp, atan2, sign } = Math, TAU = PI * 2, { clamp, lerp, damp, dampAngle, smooth, turn } = B;
  const F = B.fauna = {}, L = B.land, P = B.player, C = B.cam, K = B.sky, A = B.at, R = Math.random, rr = (a, b) => a + (b - a) * R(), pick = l => l[floor(R() * l.length)];
  const far2 = (x, z) => hypot(x - P.x, z - P.z);

  /* ======== shapes ======== */
  /* a body: rings along z, tail end first, each [z, y, half width, up, down]. Colour is chosen for each little face, so markings have cut edges like a block. */
  let LOW = false; const low = fn => { LOW = true; const r = fn(); LOW = false; return r; }, both = () => LOW ? [] : [1, -1];      // low(): the same animal, more simply, for when it is far away (and has no eyes)
  const loft = (g, rings, seg, col, slide, glow) => {
    if (LOW) seg = max(5, Math.ceil(seg * .55));
    const e0 = rings[0], e1 = rings[rings.length - 1]; if (e0[2] > .001) rings = [[e0[0] - 1e-4, e0[1], 0, 0, 0], ...rings]; if (e1[2] > .001) rings = [...rings, [e1[0] + 1e-4, e1[1], 0, 0, 0]];       // no open ends
    const n = rings.length, ang = Array.isArray(seg) ? seg : Array.from({ length: seg }, (_, j) => j / seg * TAU), m = ang.length;
    const at = (i, j) => { const r = rings[clamp(i, 0, n - 1)], a = slide ? slide(r[0], ang[(j + m) % m]) : ang[(j + m) % m], c = cos(a); return [r[2] * sin(a), r[1] + (c > 0 ? r[3] : r[4]) * c, r[0]]; };
    const nrm = (i, j) => { const a = at(i, j + 1), b = at(i, j - 1), c = at(i + 1, j), d = at(i - 1, j), r = rings[i], p = at(i, j); let u = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], v = [c[0]-d[0], c[1]-d[1], c[2]-d[2]];
      if (hypot(...u) < 1e-4) return [0, 0, i ? 1 : -1]; let q = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const l = hypot(...q) || 1, s = q[0] * p[0] + q[1] * (p[1] - r[1]) < 0 ? -1 : 1; return q.map(k => k / l * s); };
    const Pt = rings.map((_, i) => ang.map((_, j) => at(i, j))), Nt = rings.map((_, i) => ang.map((_, j) => nrm(i, j)));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, a0 = ang[j], a1 = k ? ang[k] : TAU, am = (a0 + a1) / 2, z0 = rings[i][0], z1 = rings[i+1][0];
      g.color(col((z0 * 2 + z1) / 3, am, i, j), glow ? glow(z0, am) : 0); g.tri(Pt[i][j], Pt[i+1][j], Pt[i+1][k], Nt[i][j], Nt[i+1][j], Nt[i+1][k]);
      g.color(col((z0 + z1 * 2) / 3, am, i, j), glow ? glow(z0, am) : 0); g.tri(Pt[i][j], Pt[i+1][k], Pt[i][k], Nt[i][j], Nt[i+1][k], Nt[i][k]); }
    return g;
  };
  /* a wing, fin or fluke: stations outwards along x, each [x, front z, back z, y, thickness]. s is the side, 1 or -1. */
  const foil = (g, s, st, top, under = top, mid = .35) => {
    const c = (f, i, b) => typeof f === 'function' ? f(i, b) : f, q = (a, b, d, e, up) => (s > 0) === up ? g.quad(a, b, d, e) : g.quad(e, d, b, a);
    const pt = st.map(([x, f, k, y = 0, t = 0]) => [[s * x, y, f], [s * x, y + t, lerp(f, k, mid)], [s * x, y, k], [s * x, y - t, lerp(f, k, mid)]]);
    for (let i = 0; i < st.length - 1; i++) { const a = pt[i], b = pt[i + 1]; g.color(c(top, i, 0)); q(a[0], b[0], b[1], a[1], true); g.color(c(top, i, 1)); q(a[1], b[1], b[2], a[2], true); g.color(c(under, i, 0)); q(a[0], b[0], b[3], a[3], false); g.color(c(under, i, 1)); q(a[3], b[3], b[2], a[2], false); }
    return g;
  };
  /* pack a finished shape so it can be stamped */
  const pack = g => { const n = g.P.length / 3, t = { n, p: new Float32Array(g.P), q: new Float32Array(n * 3), w: new Int8Array(n), c: new Uint32Array(n) }; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) t.q[i*3+k] = g.N[i*4+k]; t.w[i] = clamp(g.N[i*4+3], 0, 1) * 127; let c = 0; for (let k = 3; k >= 0; k--) c = (c << 8 | clamp(g.C[i*4+k]) * 255) >>> 0; t.c[i] = c; } return t; };
  const make = fn => { const g = B.geo(); fn(g); return pack(g); }, pair = fn => [make(g => fn(g, 1)), make(g => fn(g, -1))];
  const ink = (c, glow = 0) => { c = B.rgb(c); return ((glow * 255 & 255) << 24 | (c[2] * 255 & 255) << 16 | (c[1] * 255 & 255) << 8 | c[0] * 255 & 255) >>> 0; };

  /* ======== the press ======== */
  const S = new Float64Array(12 * 40); let o = 0, Q = null;                                    // a stack of places: three axes and a point
  const org = [0, 0, 0], ID = B.m4.id();
  const press = (tris, opts) => {
    const n = tris * 3, blank = { P: new Float32Array(n * 3), N: new Float32Array(n * 4), C: new Float32Array(n * 4), V: new Float32Array(n * 3) }, a = new ArrayBuffer(n * 32);
    const q = { max: n, n: 0, f: new Float32Array(a), b: new Int8Array(a), u: new Uint32Array(a), m: [B.gl.mesh(blank), B.gl.mesh(blank)], k: 0, opts, most: 0 };
    q.send = (r = 1e4) => { const gl = B.gl.gl, m = q.m[q.k ^= 1]; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.f, 0, q.n * 8); m.n = q.n; m.r = r; q.most = max(q.most, q.n / 3); return m; };
    q.print = () => { if (q.n) { ID[12] = org[0]; ID[13] = org[1]; ID[14] = org[2]; B.draw(q.send(), ID, opts); q.n = 0; } };
    return q;
  };
  const at = (x, y, z, yaw = 0, s = 1) => { o = 0; const c = cos(yaw) * s, n = sin(yaw) * s; S[0]=c; S[1]=0; S[2]=-n; S[3]=0; S[4]=s; S[5]=0; S[6]=n; S[7]=0; S[8]=c; S[9]=x-org[0]; S[10]=y-org[1]; S[11]=z-org[2]; };
  const push = () => { S.copyWithin(o + 12, o, o + 12); o += 12; }, pop = () => { o -= 12; };
  const mv = (x, y, z) => { for (let i = 0; i < 3; i++) S[o+9+i] += S[o+i] * x + S[o+3+i] * y + S[o+6+i] * z; };
  const two = (a, b, c, s) => { for (let i = 0; i < 3; i++) { const u = S[o+a+i], v = S[o+b+i]; S[o+a+i] = u * c + v * s; S[o+b+i] = v * c - u * s; } };
  const rx = a => two(3, 6, cos(a), sin(a)), ry = a => two(6, 0, cos(a), sin(a)), rz = a => two(0, 3, cos(a), sin(a));   // rx tips the nose down, ry turns to +x, rz lifts +x
  const sc = (x, y = x, z = x) => { for (let i = 0; i < 3; i++) { S[o+i] *= x; S[o+3+i] *= y; S[o+6+i] *= z; } };
  const spot = (x, y, z, out) => { for (let i = 0; i < 3; i++) out[i] = S[o+i] * x + S[o+3+i] * y + S[o+6+i] * z + S[o+9+i] + org[i]; return out; };
  /* stamp a part here. col: use this colour instead of its own. glow: 0..1 instead of its own */
  const stamp = (t, col = -1, glow = -1) => {
    const n = t.n; if (Q.n + n > Q.max) return; const p = t.p, q = t.q, c = t.c, f = Q.f, b = Q.b, u = Q.u, a0=S[o],a1=S[o+1],a2=S[o+2],b0=S[o+3],b1=S[o+4],b2=S[o+5],c0=S[o+6],c1=S[o+7],c2=S[o+8],x0=S[o+9],y0=S[o+10],z0=S[o+11];
    const la = 1/(a0*a0+a1*a1+a2*a2||1), lb = 1/(b0*b0+b1*b1+b2*b2||1), lc = 1/(c0*c0+c1*c1+c2*c2||1), g = glow < 0 ? -1 : (clamp(glow) * 255 << 24) >>> 0;
    for (let i = 0, j = 0, w = Q.n * 8; i < n; i++, j += 3, w += 8) { const x = p[j], y = p[j+1], z = p[j+2], h = q[j]*la, k = q[j+1]*lb, l = q[j+2]*lc;
      f[w] = a0*x+b0*y+c0*z+x0; f[w+1] = a1*x+b1*y+c1*z+y0; f[w+2] = a2*x+b2*y+c2*z+z0;
      const X = a0*h+b0*k+c0*l, Y = a1*h+b1*k+c1*l, Z = a2*h+b2*k+c2*l, r = 126/sqrt(X*X+Y*Y+Z*Z||1), v = w*4+12; b[v] = X*r; b[v+1] = Y*r; b[v+2] = Z*r; b[v+3] = 0;
      const d = col < 0 ? c[i] : col; u[w+4] = g < 0 ? d : ((d & 0xffffff) | g) >>> 0; }
    Q.n += n;
  };
  /* a limb: a thin tapering tube through n points held in T (x,y,z,...), in the current place */
  const T = new Float64Array(3 * 40), G0 = new Float64Array(3 * 40), RI = new Float64Array(2 * 6 * 3);
  const limb = (n, r0, r1, col, sides = 3, flat = 1) => {
    if (Q.n + (n - 1) * sides * 6 > Q.max) return; const sz = hypot(S[o], S[o+1], S[o+2]), f = Q.f, b = Q.b, u = Q.u; r0 *= sz; r1 *= sz;
    for (let i = 0; i < n; i++) { const x = T[i*3], y = T[i*3+1], z = T[i*3+2]; for (let k = 0; k < 3; k++) G0[i*3+k] = S[o+k]*x + S[o+3+k]*y + S[o+6+k]*z + S[o+9+k]; }
    let w = Q.n * 8, ux = S[o] / sz, uy = S[o+1] / sz, uz = S[o+2] / sz; const NR = NN;
    for (let i = 0; i < n; i++) { const a = max(0, i-1) * 3, d = min(n-1, i+1) * 3; let dx = G0[d]-G0[a], dy = G0[d+1]-G0[a+1], dz = G0[d+2]-G0[a+2]; const l = 1/(hypot(dx, dy, dz) || 1); dx *= l; dy *= l; dz *= l;
      let k = ux*dx+uy*dy+uz*dz; ux -= dx*k; uy -= dy*k; uz -= dz*k; k = hypot(ux, uy, uz); if (k < .01) { ux = dy; uy = -dx; uz = .01; k = hypot(ux, uy, uz) || 1; } ux /= k; uy /= k; uz /= k; const vx = dy*uz-dz*uy, vy = dz*ux-dx*uz, vz = dx*uy-dy*ux, r = lerp(r0, r1, i / (n - 1)), side = i & 1;
      for (let j = 0; j < sides; j++) { const an = j / sides * TAU, c = cos(an), s = sin(an) * flat, e = (side * 6 + j) * 3; NR[e] = ux*c+vx*s; NR[e+1] = uy*c+vy*s; NR[e+2] = uz*c+vz*s; for (let q = 0; q < 3; q++) RI[e+q] = G0[i*3+q] + NR[e+q] * r; }
      if (i) { const p = (1 - side) * 6, q = side * 6; for (let j = 0; j < sides; j++) { const m = (j + 1) % sides; for (const e of [p+j, p+m, q+m, p+j, q+m, q+j]) { const t = e * 3; f[w] = RI[t]; f[w+1] = RI[t+1]; f[w+2] = RI[t+2]; const v = w*4+12; b[v] = NR[t]*126; b[v+1] = NR[t+1]*126; b[v+2] = NR[t+2]*126; b[v+3] = 0; u[w+4] = col; w += 8; } } } }
    Q.n = w / 8;
  }, NN = new Float64Array(2 * 6 * 3);

  /* ======== the whale ========
     Forty metres. It swims through the air round the island in about nine minutes. Its spine lies along its own path, so it bends where the path bends.
     The skin is only ever moved sideways and up (never along itself), which means the height of its back can be worked out exactly anywhere: that is what you stand on. */
  const PRO = [ /* z, spine y, half width, up, down */
    [-21, .28, .10, .06, .06], [-19.4, .22, .34, .26, .26], [-18, .12, .46, .52, .46], [-16.4, .04, .66, .92, .78], [-14, 0, 1.10, 1.36, 1.12], [-11, 0, 1.70, 1.80, 1.52], [-8, 0, 2.24, 2.12, 1.95], [-4, 0, 2.78, 2.40, 2.42],
    [0, 0, 3.06, 2.50, 2.72], [4, 0, 3.16, 2.42, 2.88], [7.5, -.04, 3.12, 2.18, 2.90], [10.5, -.12, 2.98, 1.86, 2.78], [13, -.2, 2.78, 1.42, 2.50], [15.5, -.28, 2.44, 1.06, 2.02], [17.5, -.34, 1.98, .78, 1.46], [18.9, -.38, 1.44, .55, .96], [19.7, -.4, .86, .34, .54], [20.05, -.4, .28, .12, .18], [20.1, -.4, 0, 0, 0]];
  const NP = 220, PZ0 = -21, PDZ = 41.1 / (NP - 1), PT = [0, 1, 2, 3].map(() => new Float64Array(NP + 1));
  for (let i = 0; i <= NP; i++) { const z = PZ0 + min(i, NP - 1) * PDZ; let j = 0; while (j < PRO.length - 2 && PRO[j+1][0] <= z) j++; const q = k => PRO[clamp(k, 0, PRO.length - 1)], a = q(j-1), b = q(j), c = q(j+1), d = q(j+2), t = (z - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
    for (let k = 1; k < 5; k++) { const m0 = (c[k]-a[k]) / (c[0]-a[0] || 1) * h, m1 = (d[k]-b[k]) / (d[0]-b[0] || 1) * h, t2 = t*t, t3 = t2*t; PT[k-1][i] = max(k > 1 ? 0 : -9, (2*t3-3*t2+1)*b[k] + (t3-2*t2+t)*m0 + (3*t2-2*t3)*c[k] + (t3-t2)*m1); } }
  const pro = (k, z) => { const t = clamp((z - PZ0) / PDZ, 0, NP - 1.001), i = floor(t); return PT[k][i] + (PT[k][i+1] - PT[k][i]) * (t - i); };
  const skin = (z, a, lift = 0) => { const y = pro(0, z), w = pro(1, z) + lift, c = cos(a), v = (c > 0 ? pro(2, z) : pro(3, z)) + lift; return [w * sin(a), y + v * c, z]; };
  /* the way it goes: x, z, height. Low over the lake's western rim, Hither and the light; high by the quarry and the ice. */
  const WAY = [[14,484,40],[112,602,40],[208,664,35],[430,570,50],[600,340,68],[662,90,84],[570,-110,104],[430,-172,119],[302,-212,122],[236,-290,121],[186,-430,130],[40,-560,136],[-140,-600,138],[-322,-490,118],[-405,-290,92],[-368,-80,78],[-258,42,68],[-152,132,58],[-122,232,55],[-112,330,52],[-66,420,47]];
  const TD = 4; let TN = 0, TR = null, hitherAt = 0;
  function track() {
    const n = WAY.length, raw = []; for (let i = 0; i < n; i++) { const p = [WAY[(i+n-1)%n], WAY[i], WAY[(i+1)%n], WAY[(i+2)%n]]; for (let k = 0; k < 40; k++) { const t = k / 40; raw.push([0, 1, 2].map(c => .5 * (2*p[1][c] + (p[2][c]-p[0][c])*t + (2*p[0][c]-5*p[1][c]+4*p[2][c]-p[3][c])*t*t + (3*p[1][c]-p[0][c]-3*p[2][c]+p[3][c])*t*t*t))); } }
    let len = 0; const cum = [0]; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i+1)%raw.length]; len += hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); cum.push(len); }
    TN = Math.round(len / TD); W.length = len; let pts = [], j = 0; for (let i = 0; i < TN; i++) { const s = i * len / TN; while (cum[j+1] < s) j++; const t = (s - cum[j]) / (cum[j+1] - cum[j]), a = raw[j], b = raw[(j+1)%raw.length]; pts.push(a.map((v, c) => v + (b[c] - v) * t)); }
    for (let k = 0; k < 60; k++) pts = pts.map((p, i) => { const a = pts[(i+TN-2)%TN], b = pts[(i+2)%TN]; return p.map((v, c) => v * .5 + (a[c] + b[c]) * .25); });    // no sharp turns: it is forty metres long
    for (let k = 0; k < 40; k++) pts = pts.map((p, i) => { let g = 0; for (const u of [-9, 0, 9]) g = max(g, L.h(p[0] + u, p[1]), L.h(p[0], p[1] + u)); const a = pts[(i+TN-1)%TN], b = pts[(i+1)%TN]; return [p[0], p[1], max((a[2] + b[2]) / 4 + p[2] / 2, g + 15)]; });
    TR = new Float64Array(TN * 3); let bd = 1e9; pts.forEach((p, i) => { TR[i*3] = p[0]; TR[i*3+1] = p[2]; TR[i*3+2] = p[1]; const d = hypot(p[0] - A.hither.x, p[1] - A.hither.z); if (d < bd) { bd = d; hitherAt = i * len / TN; } });
  }
  const way = (s, k) => { const u = ((s / W.length * TN) % TN + TN) % TN, i = floor(u), t = u - i, a = TR[((i+TN-1)%TN)*3+k], b = TR[i*3+k], c = TR[((i+1)%TN)*3+k], d = TR[((i+2)%TN)*3+k]; return .5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t*t*t); };

  const W = F.whale = { x: 0, y: 60, z: 0, yaw: 0, s: 0, speed: 6.5, up: 0, beat: 0, vx: 0, vy: 0, vz: 0, aboard: false, length: 1, lid: .8, blow: 20, blowing: 0, waiting: true };
  const NT = 90, WZ = -23, WD = 45 / (NT - 1), tl = new Float64Array(NT + 1), th = new Float64Array(NT + 1), dl = new Float64Array(NT + 1), dh = new Float64Array(NT + 1); let bank = 0, whaleSkin = null;
  const tab = (t, z) => { const u = clamp((z - WZ) / WD, 0, NT - 1.001), i = floor(u); return t[i] + (t[i+1] - t[i]) * (u - i); };
  const back = (x, z) => { const w = pro(1, z); x = clamp(x / (w || 1), -1, 1); return pro(0, z) + pro(2, z) * sqrt(1 - x * x) + (z > 11 && z < 19 ? .16 * exp(-((x * w / .3) ** 2)) * smooth(11, 12, z) * smooth(19, 18, z) : 0); };
  /* bend the body for this moment */
  function pose() {
    const s = W.s, x = way(s, 0), z = way(s, 2), a = 9; W.x = x; W.z = z; W.y = way(s, 1) + W.up; W.yaw = atan2(way(s + a, 0) - way(s - a, 0), way(s + a, 2) - way(s - a, 2));
    const c = cos(W.yaw), n = sin(W.yaw), slope = (way(s + 60, 1) - way(s - 60, 1)) / 120, gentle = B.calm ? .4 : 1;
    for (let i = 0; i <= NT; i++) { const v = WZ + min(i, NT - 1) * WD, dx = way(s + v, 0) - x, dz = way(s + v, 2) - z; tl[i] = dx * c - dz * n; 
      const u = (12 - v) / 32, amp = (.10 + 2.25 * max(0, u) ** 2.3) * gentle; th[i] = way(s + v, 1) + W.up - W.y + amp * sin(W.beat - u * 3.5) + (v > 12 ? (v - 12) * .02 * sin(W.beat + .6) : 0); if (v < -17.4) th[i] += (v + 17.4) * .30 * sin(W.beat - 5.6); }
    for (let i = 0; i <= NT; i++) { const a = max(0, i-1), b = min(NT-1, i+1); dl[i] = (tl[b]-tl[a]) / ((b-a)*WD || 1); dh[i] = (th[b]-th[a]) / ((b-a)*WD || 1); }
    W.slope = slope;
  }
  const plat = { x: 0, y: 0, z: 0, yaw: 0, w: 16, d: 42, moving: true, off: true, dx: 0, dz: 0, dyaw: 0, whale: true, kind: 'whale', top: (u, v) => { if (v < -17 || v > 19.6) return -1e6; const x = u - tab(tl, v), w = pro(1, v); if (abs(x) > w * .95) return -1e6; return tab(th, v) + back(x, v) + x * bank; } };
  /* world -> whale: [across, along, height above its skin] */
  const loc = [0, 0, 0], toWhale = (x, y, z) => { const dx = x - W.x, dz = z - W.z, c = cos(W.yaw), n = sin(W.yaw), u = dx * c - dz * n, v = dx * n + dz * c; loc[0] = u - tab(tl, v); loc[1] = v; loc[2] = y - W.y - tab(th, v) - back(loc[0], v) - loc[0] * bank; return loc; };
  const fromWhale = (a, v, e, out) => { const u = a + tab(tl, v), c = cos(W.yaw), n = sin(W.yaw); out[0] = W.x + u * c + v * n; out[1] = W.y + tab(th, v) + back(a, v) + a * bank + e; out[2] = W.z - u * n + v * c; return out; };

  function buildWhale() {
    const g = B.geo(), N = B.noise, grp = [], mark = k => { while (grp.length < g.P.length / 3) grp.push(k); }; const an = [];                                   // which vertices belong to what: 0 body, else {kind, anchor z}
    /* body. The edge between dark back and pale belly is one long line: the rings of the mesh are slid round to follow it */
    const ang = [], D = PI / 180, half = []; for (let a = 0; a < 100; a += 100 / 9) half.push(a); let a = 100; while (a < 178) { half.push(a); a += 5.7; half.push(a); a += 2.1; } for (const h of half) ang.push(h * D); ang.push(PI); for (let i = half.length - 1; i > 0; i--) ang.push(TAU - half[i] * D);
    const EDGE = [[-21, 118], [-15, 128], [-11, 122], [-7, 104], [-2, 92], [3, 98], [6, 112], [9, 119], [12, 113], [16, 104], [20.1, 98]], edge = z => { let i = 0; while (i < EDGE.length - 2 && EDGE[i+1][0] < z) i++; return lerp(EDGE[i][1], EDGE[i+1][1], smooth(EDGE[i][0], EDGE[i+1][0], z)); };
    const slide = (z, a) => { const b = a > PI ? TAU - a : a, e = edge(z) * D, h = 100 * D, r = b < h ? b * e / h : PI - (PI - b) * (PI - e) / (PI - h); return a > PI ? TAU - r : r; };
    const rings = []; let z = -21; while (z < 20.1) { rings.push([z, pro(0, z), pro(1, z), pro(2, z), pro(3, z)]); z += z < -15 ? .8 : z > 18 ? .35 : z > 15 ? .6 : 1; } rings.push([20.1, -.4, 0, 0, 0]);
    const DK = '#2c4c94', MD = '#4166ae', LT = '#6a8dca', PL = '#8fafde', BEL = '#b4cff2', WH = '#cde1fc', GR = '#2d53a8';
    loft(g, rings, ang, (z, a, i, j) => { const b = a > PI ? TAU - a : a, deg = b / D; if (deg < 100) return MD; const f = (deg - 100) % 7.8, end = -3.2 - 3.4 * abs(sin(j * 2.4)); return z > end && z < 19.3 ? (f > 5.7 ? GR : WH) : WH; }, slide, (z, a) => abs(PI - a) < 80 * D ? .1 : 0);
    /* mottling: no two blue whales have the same, which is how they are told apart */
    const mq = B.rng(41), dab = (z, a, l, h, col, lift) => { const n = l > .5 ? 14 : 9, sd = mq() * 99, e = [], c = skin(z, a, lift * 1.5), nn = [sin(a), cos(a), 0]; for (let i = 0; i < n; i++) { const t = i / n * TAU, r = 1 + .55 * N(cos(t) * 1.3 + sd, sin(t) * 1.3 + sd * .7), zz = clamp(z + sin(t) * l * r, -18, 19.6), w = (pro(1, zz) + pro(2, zz)) / 2 || 1; e.push([zz, a + cos(t) * h * r / w]); } g.color(col); for (let i = 0; i < n; i++) { const p = e[i], q = e[(i+1)%n]; g.tri(c, skin(p[0], p[1], lift), skin(q[0], q[1], lift), nn, [sin(p[1]), cos(p[1]), 0], [sin(q[1]), cos(q[1]), 0]).tri(c, skin(q[0], q[1], lift), skin(p[0], p[1], lift), nn, [sin(q[1]), cos(q[1]), 0], [sin(p[1]), cos(p[1]), 0]); } };
    for (let i = 0; i < 170; i++) { const z = lerp(-17, 17, mq()), sd = mq() < .5 ? 1 : -1, big = mq() ** 3.2, l = .13 + .95 * big, h = .09 + .36 * big, w = pro(1, z), a = sd * mq() * max(8, edge(z) - 6 - h * 1.6 / (w || 1) / D) * D; if (w < h * 2) continue; const k = mq(); dab(z, a, l, h, k < .16 && big < .1 ? DK : k < .7 ? LT : PL, .02 + .012 * big + i * .00012); }
    mark(0);
    /* lines that lie on the skin */
    const line = (pts, wd, col, lift = .03, glow = 0) => { g.color(col, glow); const q = pts.map(([z, a], i) => { const n = pts[Math.min(i + 1, pts.length - 1)], m = pts[Math.max(i - 1, 0)], p = skin(z, a * D, lift), u = skin(n[0], n[1] * D, lift), v = skin(m[0], m[1] * D, lift), d = [u[0]-v[0], u[1]-v[1], u[2]-v[2]], o = [sin(a * D), cos(a * D), 0]; let c = [d[1]*o[2]-d[2]*o[1], d[2]*o[0]-d[0]*o[2], d[0]*o[1]-d[1]*o[0]]; const l = hypot(...c) || 1, w = (typeof wd === 'function' ? wd(i / (pts.length - 1)) : wd) / 2; c = c.map(k => k / l * w); return [[p[0]+c[0], p[1]+c[1], p[2]+c[2]], [p[0]-c[0], p[1]-c[1], p[2]-c[2]], [o[0], o[1], 0]]; });
      for (let i = 0; i < q.length - 1; i++) { const n = q[i][2]; g.quad(q[i][0], q[i+1][0], q[i+1][1], q[i][1], n).quad(q[i][1], q[i+1][1], q[i+1][0], q[i][0], n); } };
    for (const s of [1, -1]) { const m = []; for (let i = 0; i <= 18; i++) { const t = i / 18, z = lerp(19.9, 9.4, t); m.push([z, s * (90 - 9 * sin(t * PI) + 24 * smooth(.70, 1, t))]); } line(m, t => .10 + .10 * t, '#142c72', .04);
      line([[8.65, s*98], [8.35, s*102.4], [7.9, s*104], [7.4, s*102.6], [7.05, s*99]], t => .02 + .09 * sin(PI * t), '#1c3a86', .05); line([[8.5, s*105], [7.9, s*108.4], [7.2, s*106]], t => .02 + .06 * sin(PI * t), '#1c3a86', .05); line([[8.55, s*87.5], [7.95, s*85], [7.3, s*87]], t => .02 + .07 * sin(PI * t), '#1c3a86', .05); }
    const scar = []; for (let i = 0; i <= 12; i++) { const t = i / 12; scar.push([lerp(3.4, -6.4, t), 62 - 22 * sin(t * 2.4) + 6 * sin(t * 9)]); } line(scar, t => .05 + .24 * sin(PI * t) ** .7, '#c3d9f4', .04); for (let i = 1; i < 6; i++) { const q = scar[i * 2]; line([[q[0] + .22, q[1] - 8], [q[0] - .14, q[1] + 8]], .08, '#c3d9f4', .045); }
    for (let i = 0; i < 4; i++) line([[-9.4 - i * .75, -(58 + i * 3)], [-10.4 - i * .75, -(74 + i * 3)]], t => .16 * sin(PI * (t * .9 + .05)), '#cfdff2', .035);                                          // old tooth marks. somebody tried once
    mark(0);
    /* ridge on the snout, nostrils, back fin */
    g.color('#3d60a8'); for (let i = 0; i < 9; i++) { const z0 = 11.2 + i * .85, z1 = z0 + .85, f = z => .17 * smooth(10.8, 12, z) * smooth(19.2, 18, z), y0 = back(0, z0) - .15, y1 = back(0, z1) - .15, p = [[-.42, y0 - .06, z0], [0, y0 + f(z0), z0], [.42, y0 - .06, z0]], q = [[-.42, y1 - .06, z1], [0, y1 + f(z1), z1], [.42, y1 - .06, z1]]; g.quad(p[1], p[0], q[0], q[1]).quad(p[2], p[1], q[1], q[2]); }
    g.push().move(0, back(0, 10.4) - .16, 10.4); loft(g, [[-1.3, 0, .05, .02, .1], [-.7, 0, .62, .26, .1], [0, 0, .8, .4, .1], [.7, 0, .66, .34, .1], [1.25, 0, .1, .05, .1]], 10, (z, a) => '#38599f'); g.color('#0e2260'); for (const s of [1, -1]) g.push().move(s * .24, .37, .12).rotY(s * .3).rotX(.08).scale(.09, .05, .42).sphere(1, 8, 5).pop(); g.pop();
    g.push().move(0, back(0, -10.6) - .12, -10.6); foil(g.rotZ(PI / 2), 1, [[0, 1.15, -.95, 0, .16], [.5, .55, -.95, 0, .11], [.95, -.15, -1.15, 0, .07], [1.25, -.95, -1.5, 0, .03]], '#31529c', '#31529c'); g.pop(); mark(0);
    /* flukes */
    for (const s of [1, -1]) foil(g, s, [[0, -16.6, -19.7, .24, .34], [.7, -17.3, -20.55, .24, .3], [1.6, -18.1, -20.85, .22, .22], [2.8, -19.1, -21.0, .2, .15], [4.0, -20.15, -21.4, .2, .09], [5.0, -21.15, -21.85, .24, .05], [5.6, -22.0, -22.1, .3, .02]], (i, b) => b ? (i % 2 ? '#3a5da6' : '#4267b0') : DK, (i, b) => b ? (i === 5 || i === 0 ? '#5d80c0' : i % 2 ? '#dbe7f5' : BEL) : '#5478ba', .3);
    mark(0);
    /* flippers, hinged at the shoulder */
    W.hinge = skin(5.6, 122 * D, -.25); for (const s of [1, -1]) { g.push(); foil(g, s, [[-1.5, .95, -.8, .1, .42], [-.2, .86, -.8, 0, .34], [.7, .75, -.8, 0, .28], [1.8, .45, -.95, 0, .23], [3.1, -.05, -1.2, 0, .17], [4.4, -.8, -1.6, 0, .11], [5.4, -1.6, -2.1, 0, .06], [6.0, -2.35, -2.5, 0, .02]], (i, b) => i > 5 ? '#a9c6ee' : i > 4 && b ? '#7d9fd8' : b ? MD : DK, (i, b) => b ? WH : BEL); g.pop(); mark(s); }
    /* barnacles */
    const q = B.rng(77), nut = (z, a, r) => { const p = skin(z, a * D, -.03), n = [sin(a * D), cos(a * D)]; g.push().move(...p).rotZ(-atan2(n[0], n[1])).rotY(q() * 6); g.color(q() < .5 ? '#d5e2f1' : '#b7cbe6').lathe([[r, 0], [r * .82, r * .55], [r * .5, r * .8]], 6, false); g.color('#1c3a86').push().move(0, r * .62, 0).disc(r * .56, 6).pop(); g.pop(); };
    for (const [z, a, n, s] of [[18.7, 14, 7, .9], [16.6, -38, 6, 1.4], [12.6, 62, 8, 1.6], [6.2, -70, 5, 1.2], [-13, 10, 5, 1.1], [17.6, 118, 6, 1]]) for (let i = 0; i < n; i++) nut(z + (q() - .5) * s * 1.5, a + (q() - .5) * 26 * s, .1 + .13 * q());
    mark(0);
    /* the eye, and its lid */
    for (const s of [1, -1]) { const z = 7.9, a = 93 * D, p = skin(z, a, -.06); g.push().move(s * p[0], p[1], p[2]).rotY(s * PI / 2); g.color('#7396d2').push().scale(.50, .37, .13).sphere(1, 14, 6).pop(); g.color('#0a1a4e').push().move(0, -.01, .07).scale(.33, .25, .16).sphere(1, 12, 6).pop(); g.color('#4f7fe0').push().move(0, -.11, .135).scale(.17, .06, .09).sphere(1, 8, 4).pop(); g.color('#f4f9ff', .7).push().move(-.09, .08, .2).scale(.06, .05, .03).sphere(1, 6, 4).pop(); g.pop(); mark(0);
      g.push().move(s * p[0], p[1], p[2]).rotY(s * PI / 2); g.color('#4a6eb4').push().move(0, .02, .05).scale(.44, .36, .21).sphere(1, 12, 5, .5, 1).pop(); g.pop(); mark(10 + s); if (s > 0) W.eye = [p[0], p[1], p[2]]; }
    /* a small pine, bent by nine minutes a lap of headwind, and the bit of ground it brought with it */
    const tz = -6.2, tx = .5, ty = back(tx, tz) - .1; W.tree = [tx, tz]; g.push().move(tx, ty, tz); const tq = B.rng(5);
    g.color('#2a5cb2').push().scale(1.3, .24, 1.9).blob(1, .16, 3, 2).pop(); g.color('#4f8ad6').push().move(.1, .06, .2).scale(1.0, .22, 1.35).blob(1, .2, 6, 1).pop(); g.color('#6fa6e6'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + tq(), r = .8 + .3 * tq(); g.push().move(sin(a) * r, .08, cos(a) * r * 1.45); for (let k = -1; k < 2; k++) g.sway(.3).push().move(k * .05, 0, 0).rotY(PI + k * .5).rotZ(-k * .28).leaf(.5 + .25 * tq() - .1 * abs(k), .055, .8, 2, 0).pop(); g.pop(); } g.sway(0);
    const tr = [[0, 0, 0], [.05, .55, .06], [.16, 1.05, -.12], [.1, 1.5, -.5], [-.08, 1.85, -1.05], [-.02, 2.1, -1.7]]; g.color('#1b2f6e').tube(tr, t => .17 * (1 - t * .75), 7); g.tube([[.13, 1.0, -.1], [.6, 1.3, -.35], [1.0, 1.42, -.8]], t => .07 * (1 - t * .6), 5); g.tube([[.1, 1.45, -.45], [-.45, 1.62, -.62], [-.85, 1.66, -1.05]], t => .06 * (1 - t * .6), 5);
    const pad = (x, y, z, r, k) => { g.sway(.16).color('#1c4391').push().move(x, y, z).scale(r, r * .30, r * 1.25).blob(1, .3, k, 2).pop(); g.color('#3a72c8').push().move(x, y + r * .17, z + .05).scale(r * .8, r * .2, r).blob(1, .3, k + 1, 1).pop().sway(0); };
    pad(0, 2.28, -1.85, .95, 2); pad(1.08, 1.6, -.95, .72, 5); pad(-.95, 1.84, -1.15, .7, 8); pad(.12, 2.0, -.75, .55, 11); g.pop(); mark(tz + 100);
    /* pack */
    const t = pack(g), n = t.n; t.ti = new Uint16Array(n); t.tf = new Float32Array(n); t.dz = new Float32Array(n); t.g = new Int16Array(n);
    for (let i = 0; i < n; i++) { const k = grp[i], za = abs(k) === 1 ? 5.6 : k > 50 ? k - 100 : t.p[i*3+2], u = clamp((za - WZ) / WD, 0, NT - 1.001); t.ti[i] = floor(u); t.tf[i] = u - floor(u); t.dz[i] = abs(k) === 1 ? 1 : t.p[i*3+2] - za; t.g[i] = k > 50 ? 0 : k; }
    whaleSkin = t; W.press = press(n / 3 + 1, { id: .53 }); W.tris = n / 3; const pr = W.press; for (let i = 0; i < n; i++) { pr.u[i*8+4] = t.c[i]; pr.b[i*32+15] = t.w[i]; } pr.n = n;
  }
  const fm = [new Float64Array(9), new Float64Array(9)];
  function bendWhale() {
    const t = whaleSkin, pr = W.press, f = pr.f, b = pr.b, p = t.p, q = t.q, n = t.n, H = W.hinge, r = bank, ey = W.eye[1];
    for (const s of [1, -1]) { const a = -.42 + .16 * sin(W.beat - 1.2) + s * bank * .8, tw = .10 * cos(W.beat - 1.2), sw = -.25 + .08 * sin(W.beat * .5), ca = cos(a), sa = sin(a) * s, cb = cos(tw), sb = sin(tw), cc = cos(sw), se = -sin(sw) * s, m = fm[s > 0 ? 0 : 1];                   // droop, twist, sweep
      m[0] = ca*cc; m[1] = sa*cc; m[2] = -se; m[3] = -sa*cb + ca*se*sb; m[4] = ca*cb + sa*se*sb; m[5] = cc*sb; m[6] = sa*sb + ca*se*cb; m[7] = -ca*sb + sa*se*cb; m[8] = cc*cb; }
    for (let i = 0, j = 0, w = 0; i < n; i++, j += 3, w += 8) { let x = p[j], y = p[j+1], z = p[j+2], nx = q[j], ny = q[j+1], nz = q[j+2], d = t.dz[i]; const k = t.g[i], e = t.ti[i], u = t.tf[i];
      if (k) { if (k === 1 || k === -1) { const m = fm[k > 0 ? 0 : 1], X = m[0]*x+m[3]*y+m[6]*z, Y = m[1]*x+m[4]*y+m[7]*z, Z = m[2]*x+m[5]*y+m[8]*z, a = m[0]*nx+m[3]*ny+m[6]*nz, b = m[1]*nx+m[4]*ny+m[7]*nz, c = m[2]*nx+m[5]*ny+m[8]*nz; x = X + H[0]*k; y = Y + H[1]; d = Z; z = Z + 5.6; nx = a; ny = b; nz = c; } else { const o = 1 - W.lid; y = ey + .30 * (W.lid - .15) + (y - ey) * (.25 + .75 * o) - .30 * o; } }
      const l = tl[e] + (tl[e+1]-tl[e])*u, h = th[e] + (th[e+1]-th[e])*u, sl = dl[e] + (dl[e+1]-dl[e])*u, sh = dh[e] + (dh[e+1]-dh[e])*u;
      f[w] = x + l + sl*d; f[w+1] = y + h + sh*d + x*r; f[w+2] = z; const a = nx - r*ny, c = nz - sl*nx - sh*ny + r*sl*ny, m = 126 / sqrt(a*a + ny*ny + c*c || 1), v = w*4+12; b[v] = a*m; b[v+1] = ny*m; b[v+2] = c*m; }
  }
  const tmp = [0, 0, 0], was = [0, 0, 0];
  function updateWhale(dt) {
    const on = P.on === plat && (P.mode === 'walk' || P.mode === 'sit'), d = hypot(P.x - W.x, P.y - W.y, P.z - W.z);
    /* where you are on its back, before it moves */
    if (on && !W.aboard) { W.aboard = true; W.sat = 0; P.vx -= W.vx; P.vz -= W.vz; B.emit('whale', 'ride'); }
    else if (W.aboard && !on) { toWhale(P.x, P.y, P.z); if (P.mode !== 'air' || loc[2] > 9 || loc[2] < -1.5 || abs(loc[0]) > pro(1, loc[1]) + 1.2 || loc[1] < -18 || loc[1] > 20.5) { W.aboard = false; if (P.mode === 'air' || P.mode === 'glide') { P.vx += W.vx; P.vz += W.vz; P.speed = max(P.speed, hypot(P.vx, P.vz)); } B.emit('whale', 'leave'); } }
    let a = 0, v = 0, e = 0; const yaw0 = W.yaw; if (W.aboard) { toWhale(P.x, P.y, P.z); a = loc[0]; v = loc[1]; e = loc[2]; }
    /* swim */
    if (W.waiting && P.mode === 'walk') W.waiting = false;                                     // it hangs in the sky until you have landed, so that you see it
    const court = (P.mode === 'glide' || P.mode === 'air') && d < 150 && !W.aboard; W.speed = damp(W.speed, W.waiting ? .5 : court ? 4.2 : W.aboard ? 7 : 6.5, .35, dt); W.s += W.speed * dt; W.beat = (W.beat + dt * TAU / (W.speed > 5.5 ? 7.4 : 9)) % (TAU * 2);
    W.sat = W.aboard && P.mode === 'sit' ? (W.sat || 0) + dt : 0; W.rise = damp(W.rise || 0, W.sat > 4 && W.up < 42 ? 1.5 : W.up > 0 && !W.aboard ? -.8 : 0, .5, dt); W.up = max(0, W.up + W.rise * dt);                          // sit still on it and it goes up for a look
    const ox = W.x, oy = W.y, oz = W.z; const h0 = way(W.s - 25, 0), h1 = way(W.s - 25, 2), t1 = atan2(way(W.s + 20, 0) - W.x, way(W.s + 20, 2) - W.z), t0 = atan2(W.x - h0, W.z - h1); bank = damp(bank, clamp(-turn(t0, t1) * .55, -.16, .16) * (B.calm ? .3 : 1), .6, dt);
    pose(); const k = dt > .0001 ? 1 / dt : 0; if (k) { W.vx = (W.x - ox) * k; W.vy = (W.y - oy) * k; W.vz = (W.z - oz) * k; }
    /* it pushes a hill of air along with it. If you glide up beside it, or under it, the hill lifts you to just above its back, and lets go */
    const wk = W.wake; if (W.aboard) W.left = B.t; if (P.mode !== 'glide' || W.aboard || P.y > W.y + 9.5 || B.t - (W.left || -9) < 7) wk.up = 0; else if (P.y < W.y + 1.5) wk.up = 1; wk.x = W.x; wk.z = W.z; wk.y0 = W.y - 20; wk.y1 = W.y + 32; wk.v = wk.up ? 7.5 : 0;
    plat.x = W.x; plat.y = W.y; plat.z = W.z; plat.yaw = W.yaw; plat.off = d > 120;            // off when far, so that asking for "the ground here" never answers "whale"
    /* carry you: exactly where you stood on the skin, wherever the skin has got to. The eye comes too, so that riding feels like standing still */
    if (W.aboard) {
      const T = W.tree, tx = a - T[0], tz = v - T[1], td = hypot(tx, tz); if (td < .5 && e < 2) { const q = .5 / (td || 1); a = T[0] + tx * q; v = T[1] + tz * q; }
      fromWhale(a, v, e, tmp); const dy = turn(yaw0, W.yaw), mx = tmp[0] - P.x, my = tmp[1] - P.y, mz = tmp[2] - P.z, c = cos(dy), n = sin(dy); P.x = tmp[0]; P.y = tmp[1]; P.z = tmp[2]; P.top += my; P.yaw += dy;
      if (!C.hold) { C.yaw += dy; for (const q of [C.f, C.eye, C.at, C.focus]) if (q) { const x = q[0] + mx - P.x, z = q[2] + mz - P.z; q[0] = P.x + x * c + z * n; q[2] = P.z - x * n + z * c; q[1] += my; }
        toWhale(...C.eye); if (loc[2] < .5 && loc[1] > -17 && loc[1] < 19.6 && abs(loc[0]) < pro(1, loc[1]) * .98) C.eye[1] += .5 - loc[2]; }
    } else if (d < 40 && (P.mode === 'glide' || P.mode === 'air')) {                           // nobody goes through a whale
      toWhale(P.x, P.y, P.z); const w = pro(1, loc[1]), u = pro(2, loc[1]), dn = pro(3, loc[1]); if (loc[1] > -17 && loc[1] < 19.6 && abs(loc[0]) < w && loc[2] < -.3 && loc[2] > -(u + dn) - 1) { if (loc[2] > -u * .75) { P.y -= loc[2]; P.vy = min(P.vy, 0); } else { fromWhale(sign(loc[0] || 1) * (w + .1), loc[1], 0, tmp); P.x = damp(P.x, tmp[0], 12, dt); P.z = damp(P.z, tmp[2], 12, dt); P.y -= dt * 2; } }
    }
    /* eye, breath, song */
    const see = d < 60; W.wink = (W.wink || 6) - dt; if (W.wink < 0) W.wink = rr(7, 15); W.lid = damp(W.lid, W.wink < .9 ? 0 : see ? .86 : .6, 3.2, dt);
    W.blow -= dt; if (W.blow < 0) { W.blow = rr(34, 52); W.blowing = 2.6; B.emit('whale', 'blow', W.x, W.y, W.z); } if (W.blowing > 0) { W.blowing -= dt; for (let i = 0; i < (B.dt > .02 ? 3 : 2); i++) mist.push({ a: (R() - .5) * .3, t: 0, x: 0, y: 0, z: 0, vx: (R() - .5) * 1.6, vy: rr(6.5, 9.5), vz: (R() - .5) * 1.6, s: rr(.5, 1.3), new: 1 }); }
    W.sing = (W.sing || 30) - dt; if (W.sing < 0) { W.sing = rr(50, 90); B.emit('whale', 'song', W.x, W.y, W.z); }
  }
  /* breath, splashes, puffs: bits that rise, slow down and go */
  const mist = [];
  const puff = (x, y, z, n, sp, s, c, up = 1) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = R() * sp; mist.push({ x, y, z, vx: sin(a) * r, vz: cos(a) * r, vy: rr(.4, 1) * sp * up, t: 0, s: s * rr(.6, 1.3), c, g: 7, life: rr(.5, 1.1) }); } };
  function drawMist(dt) { for (let i = mist.length - 1; i >= 0; i--) { const m = mist[i]; if (m.new) { m.new = 0; fromWhale(m.a, 10.5, .3, tmp); m.x = tmp[0]; m.y = tmp[1]; m.z = tmp[2]; m.vx += W.vx; m.vz += W.vz; m.life = rr(2.5, 4.5); m.g = 0; } m.t += dt; if (m.t > m.life) { mist[i] = mist[mist.length - 1]; mist.pop(); continue; } const k = m.t / m.life; m.vy -= m.g * dt; const dr = exp(-(m.g ? .6 : 1.1) * dt); m.vx *= dr; m.vz *= dr; m.vy *= dr; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; B.spark(m.x, m.y, m.z, m.s * (m.g ? 1 : .7 + k * 2.6), m.c || '#eaf3fb', (m.g ? .9 : .5) * (1 - k)); } }
  const stars = []; { const q = B.rng(12); for (let i = 0; i < 46; i++) stars.push([lerp(-17, 18, q()), (q() < .5 ? 1 : -1) * lerp(70, 172, q()) * PI / 180, .25 + q() * .5, q() * 6]); }
  function drawWhale(dt) {
    const e = B.view ? B.view.eye : C.eye, at = B.view ? B.view.at : C.at, dx = W.x - e[0], dy = W.y - e[1], dz = W.z - e[2], d = hypot(dx, dy, dz); let vx = at[0]-e[0], vy = at[1]-e[1], vz = at[2]-e[2]; const l = hypot(vx, vy, vz) || 1, seen = d < 60 || (dx*vx + dy*vy + dz*vz) / l > -20;
    if (seen) { if (d < 260 || B.frame % 3 === 0 || !W.m) { bendWhale(); W.m = W.press.send(27); } WM[0] = cos(W.yaw); WM[2] = -sin(W.yaw); WM[8] = sin(W.yaw); WM[10] = cos(W.yaw); WM[12] = W.x; WM[13] = W.y; WM[14] = W.z; B.draw(W.m, WM, W.press.opts); }
    /* at night it has stars on it, like anything that spends that long up there */
    const nt = B.gl.env.uNight || 0; if (nt > .3 && d < 500) for (const s of stars) { const p = skin(s[0], s[1], .12); const u = p[0] + tab(tl, p[2]), c = cos(W.yaw), n = sin(W.yaw); B.spark(W.x + u*c + p[2]*n, W.y + p[1] + tab(th, p[2]) + p[0]*bank, W.z - u*n + p[2]*c, s[2], '#bfe0ff', nt * (.45 + .25 * sin(B.t * 1.1 + s[3]))); }
  }
  const WM = B.m4.id();
  W.cue = (seconds = 45) => { W.s = hitherAt - seconds * 6.5; W.waiting = false; pose(); };                              // be over the village in this many seconds
  W.board = (along = 2, across = 0) => { pose(); plat.x = W.x; plat.y = W.y; plat.z = W.z; plat.yaw = W.yaw; plat.off = false; fromWhale(across, along, .02, tmp); P.put(tmp[0], tmp[2], tmp[1], W.yaw); };          // put Near on its back (for testing, or for a story)
  W.back = (across, along, up = 0) => fromWhale(across, along, up, [0, 0, 0]);                       // a point on its back, in the world

  /* ======== small things: shared habits ======== */
  let M, SL, GL;                                                                               // three presses: plain, slant (blue only when seen square-on), and lanterns (which cast no shadow)
  const eye = [0, 0, 0], fwd = [0, 0, 1];
  const seen = (x, y, z, r, far) => { const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2], d = hypot(dx, dy, dz); return d < far && dx * fwd[0] + dy * fwd[1] + dz * fwd[2] > -r ? d : 0; };
  const gnd = (x, z, y) => y === undefined ? L.h(x, z) : L.ground(x, z, y, .5).y, tell = (kind, what, b) => B.emit('creature', { kind, what, x: b.x, y: b.y, z: b.z });
  const fair = (x, z) => { const h = L.h(x, z); return h > 1.3 && L.grass(x, z) < .42 && !(L.water(x, z) > h) && L.normal(x, z)[1] > .82; };          // somewhere a small bird would stand
  const ball = (r, c, glow = 0, a = 8, b = 5) => make(g => g.color(c, glow).sphere(r, a, b));
  /* flying by steering: turn towards a point, lean into the turn */
  const steer = (b, tx, ty, tz, v, agile, dt) => { const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, f = hypot(dx, dz), w = clamp(turn(b.yaw, atan2(dx, dz)) * 2.2, -agile, agile); b.yaw += w * dt; b.roll = damp(b.roll || 0, clamp(w * .55, -1.1, 1.1), 4, dt); b.pit = damp(b.pit || 0, clamp(atan2(-dy, f + 1), -.75, 1.1), 2.6, dt); b.v = damp(b.v || v, v, 1.4, dt);
    const c = cos(b.pit) * b.v * dt; b.x += sin(b.yaw) * c; b.z += cos(b.yaw) * c; b.y -= sin(b.pit) * b.v * dt; return hypot(f, dy); };
  /* legs for birds: hip, ankle, foot, toes, all in the bird's own place with its feet on the ground */
  const leg = (hx, hy, hz, fx, fy, fz, back, r, toe, col, far) => { T[0]=hx; T[1]=hy; T[2]=hz; T[3]=(hx+fx)/2; T[4]=fy+(hy-fy)*.46; T[5]=(hz+fz)/2-back; T[6]=fx; T[7]=fy+r; T[8]=fz; limb(3, r * 1.25, r, col); if (far) return; for (const a of [-.5, 0, .5]) { T[0]=fx; T[1]=fy+r; T[2]=fz-toe*.12; T[3]=fx+sin(a)*toe; T[4]=fy+r*.4; T[5]=fz+cos(a)*toe; limb(2, r * .9, r * .5, col); } T[0]=fx; T[1]=fy+r; T[2]=fz; T[3]=fx; T[4]=fy+r*.4; T[5]=fz-toe*.55; limb(2, r * .9, r * .5, col); };
  const deg = a => (a > PI ? TAU - a : a) * 180 / PI;
  const INK = {};                                                                              // packed colours for limbs
  for (const [k, c, g] of [['leg', '#22356f'], ['pale', '#b9cdea'], ['shank', '#7f9bd0'], ['neck', '#86a2d6'], ['skin', '#a9c2e8'], ['sting', '#5a94ff', .85], ['sting2', '#6d86ff', .8], ['item', '#2f6be8']]) INK[k] = ink(c, g || 0);

  /* ======== superb fairy-wrens ======== */
  const wrens = [], WP = {};
  function buildWrens() {
    const kit = (m) => { const top = m ? '#2f8ff8' : '#8ba4cd', dark = m ? '#0f1d58' : '#7d96c2', pale = m ? '#dbe7f6' : '#edf3fa', w = m ? '#53699f' : '#728bb9', tail = m ? '#1f45b6' : '#5c86cc', cap = m ? '#4db4ff' : '#8ba4cd';
      return { body: make(g => loft(g, [[-.080, .012, .012, .012, .012], [-.056, .010, .034, .034, .030], [-.020, .004, .054, .050, .056], [.022, .002, .061, .054, .064], [.056, .008, .050, .048, .054], [.084, .018, .027, .030, .030], [.092, .02, 0, 0, 0]], 12, (z, a) => { const d = deg(a); if (m) { if (z > .02) return d < 58 ? top : dark; return d < 64 ? (z > -.028 ? dark : '#16276c') : d < 100 ? '#a9bfe2' : pale; } return d < 78 ? dark : d < 104 ? '#b3c6e4' : pale; })),
        head: make(g => { loft(g, [[-.046, 0, 0, 0, 0], [-.036, 0, .026, .026, .026], [-.012, .002, .042, .042, .040], [.014, .002, .042, .041, .038], [.036, -.002, .026, .026, .024], [.046, -.004, .008, .008, .008]], 12, (z, a) => { const d = deg(a); if (m) return d < 47 && z > -.03 ? cap : d < 78 ? '#0b1546' : d < 122 && z < .016 && z > -.032 ? cap : '#0f1d58'; return d > 104 ? pale : d > 58 && d < 100 && z > .004 ? '#456ab8' : cap; });
          g.color(m ? '#0a1238' : '#4c6cae').push().move(0, -.004, .04).rotX(PI / 2).cone(.0095, .036, 5).pop(); for (const s of both()) { g.color('#050b2c').push().move(s * .036, .012, .019).sphere(.0072, 7, 4).pop(); g.color('#ffffff', .6).push().move(s * .0410, .0150, .0225).sphere(.0022, 4, 3).pop(); } }),
        tail: make(g => { for (const a of [-1, 1, 0]) { g.push().rotY(a * .10).move(a * .004, a ? .001 : .004, 0); const l = a ? .118 : .134; g.color(tail).sheet([-.009, 0, 0], [.009, 0, 0], [.011, .002, -l], [-.011, .002, -l]); g.color(m ? '#6fa4f0' : '#a9c4ea').sheet([-.011, .002, -l], [.011, .002, -l], [.008, .002, -l - .012], [-.008, .002, -l - .012]); g.pop(); } }),
        fold: pair((g, s) => { g.push().move(s * .0525, .012, .004).rotY(s * .22).rotX(.16); loft(g, [[-.112, .0, .002, .003, .003], [-.075, .002, .007, .010, .011], [-.035, .003, .011, .022, .024], [.005, .003, .0125, .030, .032], [.032, .004, .010, .024, .026], [.046, .004, 0, 0, 0]], 10, (z, a) => z < -.03 ? (m ? '#2f4585' : '#5873a8') : deg(a) > 100 ? (m ? '#2f4585' : '#5873a8') : w); g.pop(); }),
        wing: pair((g, s) => foil(g, s, [[0, .034, -.040, 0, .005], [.05, .040, -.048, 0, .004], [.10, .022, -.046, 0, .002], [.135, -.012, -.030, 0, .001]], (i, b) => b ? w : (m ? '#3b4f8a' : '#5e78a9'), '#a9bddf')) }; };
    WP.m = kit(1); WP.f = kit(0); WP.ml = low(() => kit(1)); WP.fl = low(() => kit(0)); WP.petal = make(g => g.color('#cfe4ff', .25).push().rotX(1.4).leaf(.05, .03, .3, 2).pop());
    const q = B.rng(21); for (const [x0, z0] of [[58, 474], [2, 530], [-72, 446], [-98, 398], [126, 366], [134, 448], [108, 258], [196, 322], [-182, 384], [-306, 322], [318, 424], [150, 190], [-120, 74], [420, 142], [-442, 226], [-150, -120]]) {
      /* the nearest open ground: a path, a yard, a lawn. They like to see what is coming */
      let x = x0, z = z0, best = 1e9; for (let r = 0; r < 48; r += 3) for (let a = 0; a < TAU; a += r ? 3 / r : 9) { const u = x0 + sin(a) * r, v = z0 + cos(a) * r; if (!fair(u, v)) continue; const s = r + 40 * (L.grass(u, v) + L.grass(u + 3, v) + L.grass(u - 3, v) + L.grass(u, v + 3) + L.grass(u, v - 3)); if (s < best) { best = s; x = u; z = v; } }
      const f = { x, z, cx: x, cz: z, t: 0, birds: [], up: 0 }, n = q.int(5, 6); for (let i = 0; i < n; i++) { const a = q() * TAU, r = .6 + q() * 2.2, b = { f, m: i === 0, x: x + sin(a) * r, z: z + cos(a) * r, y: 0, h: 0, yaw: q() * 6, st: 'idle', t: q(), k: 0, n: 0, hy: 0, hp: 0, hr: 0, HY: 0, HP: 0, HR: 0, ht: 0, tu: 1.15, tuv: 0, ts: 0, tsv: 0, p: -.3, PT: -.3, wing: 0, fl: 0, size: (i === 0 ? 1.06 : 1) * (1.32 + q() * .14), bold: q() }; b.y = L.h(b.x, b.z); f.birds.push(b); } wrens.push(f); }
  }
  const flyOff = (b, x, z, wait) => { b.st = 'wait'; b.t = wait; b.to = [x, z]; };
  function updateWrens(dt) {
    for (const f of wrens) { const fd = far2(f.cx, f.cz); f.on = fd < 62; if (!f.on) continue; const sitting = P.mode === 'sit';
      f.t -= dt; if (f.t < 0) { f.t = rr(4, 9); let x, z; if (sitting && fd < 26 && P.sat > 3) { for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 1.3 + i * .3; x = P.x + sin(a) * r; z = P.z + cos(a) * r; if (fair(x, z)) break; } }          // as near you as there is open ground
        else { x = f.x + rr(-9, 9); z = f.z + rr(-9, 9); } if (fair(x, z)) { f.cx = x; f.cz = z; } }
      f.up = max(0, f.up - dt); const near = sitting ? (P.sat < 1 ? 1.2 : 0) : 3 + P.pace * .32; let scare = false; if (!f.up && P.y < L.h(P.x, P.z) + 3) for (const b of f.birds) if (b.st !== 'fly' && far2(b.x, b.z) < near) scare = true;
      if (scare) { f.up = 1.6; let bx = f.x, bz = f.z, best = -1e9; for (let i = 0; i < 10; i++) { const a = R() * TAU, r = rr(9, 17), x = f.cx + sin(a) * r, z = f.cz + cos(a) * r, s = min(far2(x, z), 22) - hypot(x - f.x, z - f.z) * .45 - (fair(x, z) ? 0 : 60); if (s > best) { best = s; bx = x; bz = z; } } f.cx = bx; f.cz = bz; f.t = rr(5, 9); for (const b of f.birds) flyOff(b, bx + rr(-2.2, 2.2), bz + rr(-2.2, 2.2), b.bold * .35); tell('wren', 'alarm', f.birds[0]); }
      for (const b of f.birds) wrenStep(b, f, dt); }
  }
  function wrenStep(b, f, dt) {
    b.t -= dt;
    if (b.st === 'wait') { if (b.t < 0) { b.st = 'fly'; b.k = 0; b.a = [b.x, b.y, b.z]; const p = L.bump([b.to[0], b.to[1]], b.y, .15, .4), y = gnd(p[0], p[1], b.y + 2.5), d = hypot(p[0] - b.x, p[1] - b.z); b.b = [p[0], y, p[1]]; b.T = .25 + d / 9.5; b.arc = .5 + d * .10; b.goal = atan2(p[0] - b.x, p[1] - b.z); } }
    else if (b.st === 'fly') { b.k += dt / b.T; const k = min(1, b.k), e = k < .5 ? 2 * k * k * .6 + k * .4 : 1 - (2 * (1 - k) ** 2 * .6 + (1 - k) * .4); b.x = lerp(b.a[0], b.b[0], e); b.z = lerp(b.a[2], b.b[2], e); b.y = max(lerp(b.a[1], b.b[1], e) + sin(PI * k) * b.arc + .08 * sin(B.t * 9 + b.bold * 9) * sin(PI * k), L.h(b.x, b.z)); b.yaw = dampAngle(b.yaw, b.goal, 12, dt); b.fl += dt * (62 - 14 * k); b.PT = lerp(-.55, -.05, smooth(0, .25, k)) - .75 * smooth(.8, 1, k); if (k >= 1) { b.st = 'idle'; b.t = rr(.25, .8); b.tuv -= 13; b.y = b.b[1]; b.PT = -.3; } }
    else if (b.st === 'hop') { b.k += dt / b.T; const k = min(1, b.k); b.x = lerp(b.a[0], b.b[0], k); b.z = lerp(b.a[2], b.b[2], k); b.y = lerp(b.a[1], b.b[1], k); b.h = .085 * 4 * k * (1 - k); b.PT = k < .5 ? -.5 : -.12; if (k >= 1) { b.h = 0; b.tuv -= 5.5; b.PT = -.3; if (--b.n > 0) hop(b); else { b.st = 'idle'; b.t = rr(.15, 1.1); } } }
    else if (b.st === 'peck') { b.k += dt; const c = b.k % .34; b.PT = c < .15 ? .62 : .15; b.HP = c < .15 ? .75 : .3; if (b.k > .34 * b.n) { b.st = 'idle'; b.t = rr(.2, .7); b.PT = -.3; b.HP = 0; } }
    else if (b.t < 0) { const r = R(), d = hypot(f.cx - b.x, f.cz - b.z); if (d > 5) flyOff(b, f.cx + rr(-1.2, 1.2), f.cz + rr(-1.2, 1.2), rr(0, .8)); else if (r < .5 || d > 3) { b.goal = d > 1.6 ? atan2(f.cx - b.x, f.cz - b.z) + rr(-.5, .5) : R() * TAU; b.n = 1 + floor(rr(1, d > 4 ? 8 : 4)); hop(b); } else if (r < .74) { b.st = 'peck'; b.k = 0; b.n = 1 + floor(R() * 3); } else if (r < .9) { b.tsv += pick([-1, 1]) * 16; b.t = rr(.2, .6); } else { b.flick = .28; b.t = rr(.3, .8); if (b.m && R() < .5) tell('wren', 'song', b); } }
    /* the head never drifts: it is here, and then it is there */
    b.ht -= dt; if (b.ht < 0 && b.st !== 'peck') { b.ht = rr(.12, .85); b.HY = rr(-1.15, 1.15); b.HP = rr(-.25, .3); b.HR = R() < .3 ? rr(-.5, .5) : 0; if (far2(b.x, b.z) < 6 && R() < .5) { b.HY = clamp(turn(b.yaw, atan2(P.x - b.x, P.z - b.z)), -1.4, 1.4); b.HP = -.25; } }
    b.hy = damp(b.hy, b.HY, 42, dt); b.hp = damp(b.hp, b.HP, 42, dt); b.hr = damp(b.hr, b.HR, 36, dt); b.p = damp(b.p, b.PT, 26, dt);
    const up = b.st === 'fly' ? .1 : b.m ? 1.35 : 1.12; b.tuv += ((up - b.tu) * 260 - b.tuv * 15) * dt; b.tu = clamp(b.tu + b.tuv * dt, -.2, 1.9); b.tsv += (-b.ts * 300 - b.tsv * 12) * dt; b.ts = clamp(b.ts + b.tsv * dt, -.8, .8); b.flick = max(0, (b.flick || 0) - dt);
  }
  const hop = b => { b.st = 'hop'; b.k = 0; b.T = rr(.15, .19); b.yaw += turn(b.yaw, b.goal) * .8; const r = rr(.24, .4); let x = b.x + sin(b.yaw) * r, z = b.z + cos(b.yaw) * r; const p = L.bump([x, z], b.y, .1, .3); x = p[0]; z = p[1]; if (!fair(x, z)) { x = b.x; z = b.z; b.goal += 2; } b.a = [b.x, b.y, b.z]; b.b = [x, gnd(x, z, b.y + .3), z]; };
  function drawWrens() { for (const f of wrens) if (f.on) for (const b of f.birds) { const d = seen(b.x, b.y, b.z, .5, 56); if (!d) continue; const lo = d > 11, k = b.m ? (lo ? WP.ml : WP.m) : lo ? WP.fl : WP.f, air = b.st === 'fly', sq = air ? 1 : 1 - .25 * clamp(-b.tuv * .02, 0, .4);
      at(b.x, b.y + b.h + .012, b.z, b.yaw, b.size); if (!air) { const t = b.h > .02 ? .022 : 0; for (const s of [1, -1]) leg(s * .02, .06, -.004, s * .024, 0, .010 - t, .02, .0036, .026, INK.leg, lo); }
      mv(0, .078 * sq, 0); rx(b.p); stamp(k.body); push(); mv(0, .036, .074); rx(-b.p + b.hp); ry(b.hy); rz(b.hr); mv(0, .020, .012); stamp(k.head); if (b.m && b.bold > .62) { mv(0, -.008, .074); stamp(WP.petal); } pop();
      push(); mv(0, .022, -.068); rx(b.tu); ry(b.ts); stamp(k.tail); pop();
      if (air || b.flick > 0) { const a = air ? 1.05 * sin(b.fl) + .15 : .5 * sin(b.flick * 40) + .3; for (const s of [0, 1]) { push(); mv(s ? -.04 : .04, .026, .012); rz(s ? -a : a); stamp(k.wing[s]); pop(); } } else { stamp(k.fold[0]); stamp(k.fold[1]); } } }

  /* ======== little penguins, at dusk ======== */
  /* tread the grass down in a circle. The land keeps the colour of each cell, and how grassy it is, in L.G. worn() then tells the graphics card, once */
  const wear = (x, z, r, pale) => { if (!L.G) return; const N = L.N, cs = 2048 / N, R = r + cs; for (let j = max(0, floor((z - R + 1024) / cs)); j <= min(N - 1, (z + R + 1024) / cs); j++) for (let i = max(0, floor((x - R + 1024) / cs)); i <= min(N - 1, (x + R + 1024) / cs); i++) { const e = 1 - smooth(r * .7, r + cs * .7, hypot((i + .5) * cs - 1024 - x, (j + .5) * cs - 1024 - z)), k = (j * N + i) * 4; L.G[k+3] *= 1 - e; L.G[k] += (150 - L.G[k]) * e * pale; L.G[k+1] += (188 - L.G[k+1]) * e * pale; L.G[k+2] += (236 - L.G[k+2]) * e * pale; } };
  const worn = () => { if (!L.G) return; const gl = B.gl.gl; gl.activeTexture(gl.TEXTURE0 + 2); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L.N, L.N, gl.RGBA, gl.UNSIGNED_BYTE, L.G); gl.generateMipmap(gl.TEXTURE_2D); };
  const pen = { groups: [], holes: [], calls: [], on: false, live: false }, PP = {};
  function buildPenguins() {
    const BK = '#3f66bd', BD = '#2d4f9f', WT = '#eaf3fc';
    const kit = PP => {
    PP.body = make(g => { g.push().rotX(-PI / 2); loft(g, [[-.02, .01, 0, 0, 0], [0, .005, .070, .070, .062], [.05, 0, .118, .108, .112], [.12, -.004, .134, .116, .130], [.20, -.002, .128, .108, .122], [.28, .004, .104, .092, .096], [.335, .008, .076, .074, .070], [.365, .01, .05, .05, .046]], 14, (z, a) => { const d = deg(a); return d < 30 ? BD : d < 100 + (z > .24 ? -4 : 6) ? BK : WT; }); g.pop(); g.color(BD).push().move(0, .02, -.085).rotX(.5).box(.07, .02, .07, .6).pop(); });
    PP.head = make(g => { loft(g, [[-.076, 0, 0, 0, 0], [-.062, 0, .044, .042, .044], [-.02, .002, .070, .066, .064], [.022, 0, .066, .060, .058], [.054, -.008, .042, .036, .036], [.072, -.014, .018, .016, .018]], 14, (z, a) => deg(a) < (z > .03 ? 74 : 98) ? BD : WT); g.color('#101f58').push().move(0, -.010, .066).rotX(PI / 2 + .12).cyl(.015, .009, .042, 6).pop().push().move(0, -.017, .104).rotX(PI / 2 + .75).cone(.009, .02, 5).pop();
      for (const s of both()) { g.color('#cfe0f6').push().move(s * .0565, .014, .030).scale(.4, 1, 1).sphere(.0165, 8, 5).pop(); g.color('#050c30').push().move(s * .0610, .014, .032).scale(.4, 1, 1).sphere(.0095, 7, 4).pop(); } });
    PP.flip = pair((g, s) => foil(g, s, [[-.02, .034, -.034, 0, .010], [.06, .036, -.042, 0, .010], [.14, .014, -.046, 0, .007], [.205, -.024, -.046, 0, .003], [.215, -.038, -.044, 0, .001]], (i, b) => b ? BD : BK, (i, b) => b ? WT : '#bcd2ef', .7));
    PP.foot = make(g => g.color('#c3d6ee').push().move(0, .012, .022).box(.052, .020, .085, .7).pop().color('#2a4690').push().move(0, .012, .066).box(.056, .014, .012).pop());
    return PP; }; kit(PP); PP.lo = low(() => kit({}));
    /* the way up. If the beach has been marked in the sea by mistake, use the nearest real one */
    let sx = A.penguins.x, sz = A.penguins.z; if (L.h(sx, sz) < -1.5 || L.h(sx, sz) > 3) { let best = 1e9; for (let i = -190; i <= 190; i += 6) for (let j = -190; j <= 190; j += 6) { const x = A.penguins.x + i, z = A.penguins.z + j, h = L.h(x, z); if (h < .15 || h > .7) continue; const n = L.normal(x, z, 14), up = L.h(x - n[0] / (hypot(n[0], n[2]) || 1) * 34, z - n[2] / (hypot(n[0], n[2]) || 1) * 34); if (n[1] < .97 || up < 2.6 || up > 9) continue; const d = hypot(i, j) + (1 - n[1]) * 900; if (d < best) { best = d; sx = x; sz = z; } } }
    const n = L.normal(sx, sz, 16), l = hypot(n[0], n[2]) || 1, dx = n[0] / l, dz = n[2] / l; pen.x = sx; pen.z = sz; pen.dx = dx; pen.dz = dz; A.beach = { x: sx, z: sz };      // dx,dz points out to sea
    const pts = [[sx + dx * 30 + dz * 7, sz + dz * 30 - dx * 7], [sx + dx * 14, sz + dz * 14], [sx, sz], [sx - dx * 13 + dz * 4, sz - dz * 13 - dx * 4], [sx - dx * 25 - dz * 3, sz - dz * 25 + dx * 3], [sx - dx * 37, sz - dz * 37]]; const w = pen.way = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[max(0, i-1)], b = pts[i], c = pts[i+1], d = pts[min(pts.length-1, i+2)], m = ceil(hypot(c[0]-b[0], c[1]-b[1]) / .5); for (let k = 0; k < m; k++) { const t = k / m; w.push([0, 1].map(q => .5 * (2*b[q] + (c[q]-a[q])*t + (2*a[q]-5*b[q]+4*c[q]-d[q])*t*t + (3*b[q]-a[q]-3*c[q]+d[q])*t*t*t))); } }
    let s = 0; w.forEach((p, i) => { if (i) s += hypot(p[0] - w[i-1][0], p[1] - w[i-1][1]); p.push(s); }); pen.len = s; pen.shore = 0; for (const p of w) if (L.h(p[0], p[1]) < -.05) pen.shore = p[2];
    /* burrows */
    const q = B.rng(9), hole = B.geo(); hole.color('#5f8fd6').push().move(0, -.10, -.56).scale(.74, .58, .84).blob(1, .12, 4, 2).pop();
      hole.color('#7ea8e2').push().move(0, .06, .37).rotX(PI / 2 - .3).torus(.27, .085, 16, 6).pop(); hole.color('#0a1746').push().move(0, .06, .38).rotX(-.3).scale(1, 1, .14).sphere(.268, 14, 8).pop();
      hole.color('#b9d0f0').push().move(0, -.05, .72).scale(.46, .07, .42).sphere(1, 12, 4).pop();                // sand kicked out
      for (let i = 0; i < 24; i++) { const a = (i / 23 - .5) * 2.3, r = .30 + q() * .12; hole.color(i % 3 ? '#3f78cf' : '#6ea0e4').sway(.35).push().move(sin(a) * r, .06 + r * cos(a), .26 - q() * .3).rotZ(-a * .8).rotX(q() * .5 - .1).leaf(.20 + q() * .24, .06, .9, 3).pop(); } hole.sway(0);
    const hb = B.batch(hole.mesh(), { far: 150 }); for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 3.1 + (q() - .5) * 1.4, b = 38 + (i % 3) * 3.2 + q() * 2, x = sx - dx * b + dz * a, z = sz - dz * b - dx * a, y = L.h(x, z) - .04, yaw = atan2(dx, dz) + (q() - .5) * .9; hb.add(x, y, z, yaw, .95 + q() * .25); pen.holes.push({ x: x + sin(yaw) * .35, z: z + cos(yaw) * .35, yaw }); }
    /* so many small feet, every evening, wear a bare track through the grass */
    for (let i = 0; i < w.length; i += 3) if (L.h(w[i][0], w[i][1]) > 0) wear(w[i][0], w[i][1], 1.9, .16); for (const h of pen.holes) { wear(h.x + sin(h.yaw) * .5, h.z + cos(h.yaw) * .5, 1.7, .5); const e = w[w.length - 1]; for (let k = 0; k <= 1; k += .12) wear(lerp(e[0], h.x, k), lerp(e[1], h.z, k), 1.1, .1); }
    for (let i = 0; i < 4; i++) { const h = pen.holes[1 + i * 2 + (i > 1 ? 1 : 0)], a = h.yaw + (i % 2 ? .7 : -.6); pen.calls.push(bird(h.x + sin(a) * .7, h.z + cos(a) * .7, h.yaw + rr(-1, 1))); }
  }
  const ceil = Math.ceil, bird = (x, z, yaw) => ({ x, z, y: L.h(x, z), yaw, s: 0, v: 0, ph: R() * 6, off: rr(-.28, .28), lean: 0, leanv: 0, hy: 0, HY: 0, hp: 0, HP: 0, ht: 0, fl: 0, size: rr(.96, 1.1), gap: rr(.42, .75), st: 'line', shake: 0, flop: 0, in: 0, lag: rr(3, 7) });
  const along = (s, out) => { const w = pen.way; let i = clamp(floor(s / .5), 0, w.length - 2); while (i > 0 && w[i][2] > s) i--; while (i < w.length - 2 && w[i+1][2] < s) i++; const a = w[i], b = w[i+1], t = clamp((s - a[2]) / (b[2] - a[2])); out[0] = lerp(a[0], b[0], t); out[1] = lerp(a[1], b[1], t); out[2] = atan2(b[0] - a[0], b[1] - a[1]); return out; };
  const muster = (n, s, hole) => { const g = { s, v: 0, birds: [], run: rr(1, 3), stop: 0, hole, wait: 0, wary: 0 }; for (let i = 0; i < n; i++) { const b = bird(0, 0, 0); b.s = s - i * .7; g.birds.push(b); } pen.groups.push(g); return g; };
  const w3 = [0, 0, 0];
  function updatePenguins(dt) {
    const h = K.hour, dusk = h > 18.45 && h < 21.4, d = far2(pen.x, pen.z); pen.on = d < 110;
    if (!dusk) { if (pen.live) { pen.live = false; pen.groups.length = 0; } } else {
      if (!pen.live) { pen.live = true; pen.t = 0; pen.made = 0; pen.groups.length = 0; if (h > 19.1) { muster(7, pen.len * .82, 0); muster(8, pen.len * .52, 3); pen.made = 2; pen.t = 16; } }        // you may turn up in the middle
      pen.t += dt; const due = [0, 14, 34, 58, 84]; if ((pen.made < due.length && pen.t > due[pen.made]) || (pen.made >= due.length && K.hold !== null && pen.t > 110 + 25 * (pen.made - 4))) { const g = muster(5 + pen.made * 3 % 5, 4, pen.made * 3 % 10); pen.made++; tell('penguin', 'arrive', { x: pen.x, y: 0, z: pen.z }); } }
    for (let gi = pen.groups.length - 1; gi >= 0; gi--) { const g = pen.groups[gi], lead = g.birds.find(b => b.st === 'line') || null; let left = 0;
      /* the one in front loses its nerve now and then, and everybody walks into each other */
      if (lead) { let wary = 0; if (pen.on && P.mode !== 'sit') for (const b of g.birds) if (b.st === 'line' && far2(b.x, b.z) < 4.6 && P.pace > .8) wary = 1; if (wary && !g.wary) { g.stop = rr(1.6, 2.6); g.wary = 5; tell('penguin', 'fright', lead); } g.wary = max(0, g.wary - dt);
        if (g.stop > 0) { g.stop -= dt; if (g.stop <= 0) g.run = rr(2.2, 5.5); } else { g.run -= dt; if (g.run < 0 && lead.s > pen.shore) { g.stop = rr(.7, 2.2); for (const b of g.birds) if (R() < .7) b.ht = rr(.1, .5); } if (!g.landed && lead.s > pen.shore + 2.2) { g.landed = 1; g.stop = rr(4, 5.5); for (const b of g.birds) b.shake = rr(-3, -.8); } } }
      let front = null; for (const b of g.birds) { if (b.st === 'gone') continue; left++; penguinStep(b, g, front, dt); if (b.st === 'line') front = b; } if (!left) pen.groups.splice(gi, 1); }
    if (pen.on && h > 20.3 && h < 23.6) for (const b of pen.calls) { b.on = 1; b.t = (b.t || rr(2, 12)) - dt; if (b.t < 0) { b.t = rr(9, 20); b.bray = 3.2; tell('penguin', 'bray', b); } b.bray = max(0, (b.bray || 0) - dt); const k = b.bray > 0 ? smooth(0, .4, b.bray) * smooth(3.2, 2.8, b.bray) : 0; b.HP = -.9 * k; b.fl = damp(b.fl, k * .9 + k * .15 * sin(B.t * 11), 8, dt); b.lean = damp(b.lean, -.16 * k + .05 * k * sin(B.t * 11), 9, dt); glance(b, dt); } else for (const b of pen.calls) b.on = 0;
  }
  const glance = (b, dt) => { b.ht -= dt; if (b.ht < 0) { b.ht = rr(.4, 1.6); b.HY = rr(-1.1, 1.1); if (far2(b.x, b.z) < 9 && R() < .7) b.HY = clamp(turn(b.yaw, atan2(P.x - b.x, P.z - b.z)), -1.7, 1.7); } b.hy = damp(b.hy, b.HY, 14, dt); b.hp = damp(b.hp, b.HP, 12, dt); };
  function penguinStep(b, g, front, dt) {
    let want = 0, stopped = g.stop > 0; const wet = b.y < -.12, top = wet ? 2.3 : 1.15;
    if (b.st === 'line') { if (!front) want = stopped ? 0 : top * (.92 + .1 * sin(B.t * .7 + b.ph)); else want = clamp((front.s - b.gap - b.s) * 2.4, 0, top * 1.25); if (front && front.s - b.s < .34) want = 0;
      b.v = damp(b.v, want, front ? b.lag : 9, dt); b.s += b.v * dt; along(b.s, w3); const sway = b.off + .22 * sin(b.s * .55 + b.ph), c = cos(w3[2]), n = sin(w3[2]); let x = w3[0] + c * sway * (wet ? 2.6 : 1), z = w3[1] - n * sway * (wet ? 2.6 : 1);
      if (pen.on) { const px = x - P.x, pz = z - P.z, q = hypot(px, pz); if (q < 1.25 && P.y < b.y + 1.5) { const k = (1.25 - q) / (q || 1); x += px * k; z += pz * k; } }                                    // round you, like water round a rock
      const px = x - b.x, pz = z - b.z, m = hypot(px, pz); if (m > 6 || !b.set) { b.x = x; b.z = z; b.yaw = w3[2]; b.set = 1; } else { b.x = x; b.z = z; if (b.v > .12) b.yaw = dampAngle(b.yaw, m > .002 ? atan2(px, pz) : w3[2], 7, dt); }
      if (b.s > pen.len - 5 - (b.gap - .4) * 8) { b.st = 'home'; b.to = pen.holes[(g.hole + g.birds.indexOf(b)) % 10]; } }
    else { const dx = b.to.x - b.x, dz = b.to.z - b.z, m = hypot(dx, dz); want = m > .3 ? 1.05 : .5; b.v = damp(b.v, want, 6, dt); b.yaw = dampAngle(b.yaw, m > .12 ? atan2(dx, dz) : b.to.yaw + PI, 6, dt); b.x += sin(b.yaw) * b.v * dt; b.z += cos(b.yaw) * b.v * dt; if (m < .35) b.in += dt * 1.5; if (b.in > 1) b.st = 'gone'; }
    b.y = pen.on ? L.h(b.x, b.z) : 1; b.ph += dt * (b.v * 11 + (b.v > .05 ? 2 : 0));
    const hurry = clamp(b.v / 1.1), lt = wet ? 1.35 : hurry * .42 - (stopped && !front ? .04 : 0); b.leanv += ((lt - b.lean) * 120 - b.leanv * 11) * dt; b.lean += b.leanv * dt;                         // a spring, so that a sudden stop rocks them back
    b.HP = stopped ? -.12 : .05; glance(b, stopped ? dt * 1.6 : dt * .7); if (b.shake < 0) { b.shake += dt; if (b.shake >= 0) b.shake = 1.1; } else b.shake = max(0, b.shake - dt);
    if (b.shake > .2 && pen.on && R() < .5) puff(b.x, b.y + .35, b.z, 1, 1.6, .035, '#8fb4ea'); b.fl = damp(b.fl, b.shake > 0 ? .8 + .5 * sin(B.t * 26) : wet ? .9 : .30 + hurry * .42, 14, dt);
    if (wet && pen.on && R() < b.v * .05) puff(b.x + rr(-.2, .2), .02, b.z + rr(-.2, .2), 1, .8, .07, '#8fb4ea');
  }
  function drawPenguin(b) {
    const d = seen(b.x, b.y, b.z, .8, 105); if (!d) return; const K = d > 15 ? PP.lo : PP, wet = b.y < -.12, w = wet ? .06 * sin(B.t * 2 + b.ph) : 0, y = wet ? max(b.y, -.42 + w) : b.y, st = clamp(b.v / .5), rl = wet ? 0 : .17 * sin(b.ph) * st + (b.shake > 0 ? .10 * sin(B.t * 30) : 0), sz = b.size * 1.12 * (1 - .35 * b.in);
    at(b.x, y + (wet ? 0 : .012), b.z, b.yaw + (wet ? 0 : .12 * cos(b.ph) * st), sz); if (!wet) for (const s of [1, -1]) { const a = b.ph + (s > 0 ? 0 : PI); push(); mv(s * .058, max(0, cos(a)) * .035 * st, .02 - sin(a) * .055 * st); rx(-max(0, cos(a)) * .5 * st); stamp(K.foot); pop(); }
    mv(0, .014 + .012 * abs(cos(b.ph)) * st + (wet ? .24 : 0), 0); rz(rl); rx(b.lean); stamp(K.body); push(); mv(0, .375, -.004); rx(-b.lean * .85 + b.hp); ry(b.hy + (b.shake > 0 ? .5 * sin(B.t * 24) : 0)); mv(0, .030, .014); stamp(K.head); pop();
    for (const s of [0, 1]) { const q = s ? -1 : 1; push(); mv(q * .108, .275, -.008); ry(q * (.25 + b.lean * .8)); rz(q * (-1.42 + b.fl)); stamp(K.flip[s]); pop(); }
  }
  function drawPenguins() { if (!pen.on) return; for (const g of pen.groups) for (const b of g.birds) if (b.st !== 'gone' && b.set) drawPenguin(b); for (const b of pen.calls) if (b.on) drawPenguin(b); }

  /* ======== gulls, terns, swallows ======== */
  const flock = [], FP = {}, sandy = (x, z) => { const h = L.h(x, z); return h > .12 && h < 4 && L.grass(x, z) < .2; };
  function buildBirds() {
    const WT = '#f1f6fc', SEA = (o) => ({
      body: make(g => { loft(g, [[-.235, .02, 0, 0, 0], [-.19, .018, .034, .026, .024], [-.10, .006, .074, .058, .062], [.0, 0, .092, .070, .080], [.09, .006, .080, .066, .068], [.155, .022, .052, .050, .046], [.19, .034, .03, .03, .028]], 12, (z, a) => deg(a) < 74 && z < .10 ? o.back : WT); g.push().move(0, .022, -.20); if (o.fork) for (const s of [1, -1]) g.color(WT).sheet([0, 0, .03], [s * .035, 0, .02], [s * .075, 0, -.20], [s * .02, 0, -.06]); else g.color(WT).sheet([-.03, 0, .03], [.03, 0, .03], [.075, 0, -.115], [-.075, 0, -.115]).color(o.tip).sheet([-.075, .001, -.115], [.075, .001, -.115], [.072, .001, -.135], [-.072, .001, -.135]); g.pop(); }),
      head: make(g => { loft(g, [[-.06, -.004, .02, .02, .03], [-.035, 0, .046, .044, .044], [.0, .004, .056, .052, .048], [.034, 0, .044, .040, .038], [.058, -.006, .02, .018, .02]], 12, (z, a) => o.cap && deg(a) < 72 ? o.cap : WT); g.color(o.bill).push().move(0, -.008, .052).rotX(PI / 2 + .06).cone(.014, o.fork ? .105 : .075, 6).pop(); for (const s of both()) { if (!o.cap) g.color('#8fb0e4').push().move(s * .046, .012, .024).scale(.35, 1, 1).sphere(.013, 7, 4).pop(); g.color('#081240').push().move(s * .049, .012, .025).scale(.35, 1, 1).sphere(.0085, 6, 4).pop(); } }),
      fold: pair((g, s) => { g.push().move(s * .072, .022, -.03).rotY(-s * .16).rotX(.05); loft(g, [[-.27, .012, .002, .003, .003], [-.2, .010, .012, .014, .014], [-.08, .004, .022, .040, .044], [.05, 0, .020, .042, .050], [.12, .004, 0, 0, 0]], 8, (z, a) => z < -.17 ? o.tip : z < -.14 && !o.fork ? WT : o.back); g.pop(); }),
      in: pair((g, s) => foil(g, s, [[0, .075, -.105, 0, .014], [.13, .095, -.105, .006, .012], [.27, .10, -.075, .010, .008]], (i, b) => b ? o.back : o.lead, WT)),
      out: pair((g, s) => foil(g, s, o.fork ? [[0, .10, -.075, 0, .008], [.16, .066, -.066, 0, .006], [.33, -.02, -.09, 0, .004], [.47, -.13, -.15, 0, .001]] : [[0, .10, -.075, 0, .008], [.13, .082, -.07, 0, .006], [.27, .01, -.082, 0, .004], [.37, -.085, -.115, 0, .001]], (i, b) => i === 2 ? o.tip : i === 1 && !b ? o.lead : o.back, (i, b) => i === 2 ? o.tip : WT)) });
    const gu = { back: '#86a8de', lead: '#a9c4ec', tip: '#13245c', bill: '#2f5fd0' }, te = { back: '#9dbbe8', lead: '#c3d8f4', tip: '#5c7fbe', bill: '#c9dcf6', cap: '#0d1b50', fork: 1 }; FP.gull = [SEA(gu), low(() => SEA(gu))]; FP.tern = [SEA(te), low(() => SEA(te))];
    FP.swal = { body: make(g => { loft(g, [[-.09, 0, 0, 0, 0], [-.05, 0, .022, .02, .02], [.01, 0, .034, .03, .032], [.055, .002, .028, .026, .024], [.078, 0, 0, 0, 0]], 8, (z, a) => deg(a) < 95 ? '#14297a' : z > .03 ? '#5a86d8' : '#d5e4f6'); for (const s of [1, -1]) g.color('#14297a').sheet([0, 0, -.06], [s * .02, 0, -.07], [s * .05, 0, -.20], [s * .012, 0, -.10]); }), wing: pair((g, s) => foil(g, s, [[0, .04, -.03, 0, .004], [.08, .035, -.035, 0, .003], [.17, -.02, -.05, 0, .002], [.25, -.10, -.105, 0, .001]], '#1b3590', '#7f9dd4')) };
    const q = B.rng(31), gull = (x, z, hx, hz, i) => ({ kind: 'gull', home: [hx, hz], x, z, y: max(0, L.h(x, z)), yaw: q() * 6, st: 'stand', t: rr(0, 4), ph: q() * 6, size: 1.12 + q() * .12, n: i, hy: 0, HY: 0, hp: 0, HP: 0, ht: 0, open: 0, fa: 0, leg: 0 });
    for (const [hx, hz, n] of [[16, 590, 8], [104, 546, 4], [-600, 336, 6], [pen.x + 30, pen.z - 4, 4], [262, 748, 5]]) for (let i = 0; i < n; i++) { let x, z, k = 0; do { x = hx + (q() - .5) * (26 + k); z = hz + (q() - .5) * (20 + k); } while (++k < 60 && !sandy(x, z)); flock.push(gull(x, z, hx, hz, i)); }
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; flock.push({ kind: 'tern', st: 'soar', x: A.light.x + sin(a) * 34, z: A.light.z + cos(a) * 34, y: 38 + q() * 22, yaw: a + 1.6, a, r: 24 + q() * 30, H: 30 + q() * 30, dir: i % 4 ? 1 : -1, size: 1.05 + q() * .1, ph: q() * 6, t: rr(5, 30), open: 1, fa: 1, hy: 0, HY: 0, hp: 0, HP: 0, ht: 0, n: i, home: [A.light.x, A.light.z] }); }
    for (let i = 0; i < 6; i++) flock.push({ kind: 'swal', st: 'dart', x: A.hither.x + rr(-20, 20), z: A.hither.z + rr(-20, 20), y: 16, yaw: 0, size: 1.25, ph: q() * 6, t: 0, to: null, n: i, home: [A.hither.x, A.hither.z] });
  }
  function updateBirds(dt) {
    const day = K.hour > 5.4 && K.hour < 19.6;
    for (const b of flock) { const d = far2(b.x, b.z); b.on = d < (b.kind === 'tern' ? 420 : b.kind === 'gull' ? 170 : 110); if (!b.on) continue;
      if (b.kind === 'swal') { b.on = day; if (!day) continue; b.t -= dt; if (!b.to || b.t < 0 || hypot(b.to[0] - b.x, b.to[2] - b.z) < 4) { b.t = rr(1.2, 3); const a = R() * TAU, r = rr(8, 48), x = b.home[0] + sin(a) * r, z = b.home[1] + cos(a) * r; b.to = [x, max(L.h(x, z), 0) + (R() < .45 ? rr(1.2, 3) : rr(9, 22)), z]; } steer(b, b.to[0], max(b.to[1], L.h(b.x, b.z) + 1), b.to[2], 11, 3.6, dt); b.y = max(b.y, L.h(b.x, b.z) + .7); b.ph += dt * 26; b.glide = damp(b.glide || 0, sin(B.t * 1.3 + b.n * 2) > .1 ? 1 : 0, 9, dt); continue; }
      b.ph += dt * (b.flap || 0); b.open = damp(b.open, b.st === 'stand' ? 0 : 1, b.st === 'stand' ? 6 : 14, dt); b.ht -= dt; if (b.ht < 0) { b.ht = rr(.4, 2.4); b.HY = rr(-1.2, 1.2); b.HP = rr(-.1, .2); if (d < 12 && R() < .6 && b.st === 'stand') b.HY = clamp(turn(b.yaw, atan2(P.x - b.x, P.z - b.z)), -1.6, 1.6); } b.hy = damp(b.hy, b.st === 'stand' ? b.HY : 0, 16, dt); b.hp = damp(b.hp, b.st === 'stand' ? b.HP : .1, 10, dt);
      if (b.kind === 'tern') { if (!day) { b.on = false; continue; } b.t -= dt;
        if (b.st === 'soar') { b.a += b.dir * dt * 8 / b.r; const x = b.home[0] + sin(b.a + b.dir * .5) * b.r, z = b.home[1] + cos(b.a + b.dir * .5) * b.r; steer(b, x, b.H + 5 * sin(B.t * .4 + b.n), z, 8.5, 1.6, dt); b.flap = damp(b.flap || 0, sin(B.t * .8 + b.n * 1.7) > -.1 ? 14 : 0, 5, dt); b.fa = damp(b.fa, sin(B.t * .8 + b.n * 1.7) > -.1 ? 1 : .12, 4, dt); if (d < 9 && P.mode === 'glide') b.H += dt * 6;
          if (b.t < 0) { const a = R() * TAU, r = rr(40, 62), x = b.home[0] + sin(a) * r, z = b.home[1] + cos(a) * r; if (L.h(x, z) < -2) { b.st = 'hunt'; b.to = [x, z]; b.t = 14; } else b.t = 2; } }
        else if (b.st === 'hunt') { const m = steer(b, b.to[0], 15, b.to[1], 8, 1.8, dt); b.flap = 15; b.fa = 1; if (m < 5) { b.st = 'hang'; b.t = rr(1.2, 2.4); } if (b.t < 0) { b.st = 'soar'; b.t = 9; } }
        else if (b.st === 'hang') { b.v = damp(b.v, 0, 3, dt); b.pit = damp(b.pit, -.5, 4, dt); b.roll = damp(b.roll, 0, 4, dt); b.flap = 21; b.fa = .9; b.HP = .9; b.hp = .9; if (b.t < 0) { b.st = 'dive'; b.v = 2; } }
        else if (b.st === 'dive') { b.v += 22 * dt; b.pit = damp(b.pit, 1.45, 9, dt); b.fold = damp(b.fold || 0, 1, 9, dt); b.y -= sin(b.pit) * b.v * dt; b.x += sin(b.yaw) * cos(b.pit) * b.v * dt; b.z += cos(b.yaw) * cos(b.pit) * b.v * dt; if (b.y < -.2) { puff(b.x, .1, b.z, 14, 2.6, .22, '#f2f8ff', 1.6); if (d < 90) tell('tern', 'splash', b); b.st = 'under'; b.t = .7; } }
        else if (b.st === 'under') { b.y = -1; if (b.t < 0) { b.st = 'soar'; b.y = .2; b.pit = -.9; b.v = 6; b.fold = 0; b.t = rr(14, 40); b.fish = 5; puff(b.x, .1, b.z, 6, 1.6, .16, '#f2f8ff'); } }
        b.fish = max(0, (b.fish || 0) - dt); continue; }
      /* gulls stand about on the sand, and leave when you arrive */
      b.t -= dt; const sc = P.mode === 'sit' ? 1.4 : P.mode === 'walk' ? 3.4 + P.pace * .5 : 9;
      if (b.st === 'stand') { b.y = damp(b.y, max(L.h(b.x, b.z), -.05), 12, dt); b.roll = b.pit = 0; if (d < sc) { b.st = 'rise'; b.t = rr(5, 10); b.yaw = atan2(b.x - P.x, b.z - P.z) + rr(-.6, .6); b.v = 3; b.pit = -.6; b.H = rr(6, 13); b.dir = pick([1, -1]); if (b.n % 3 === 0) tell('gull', 'cry', b); } else if (b.t < 0) { b.t = rr(1.5, 6); b.walk = R() < .5 ? rr(.6, 2) : 0; b.goal = b.yaw + rr(-1.4, 1.4); if (hypot(b.x - b.home[0], b.z - b.home[1]) > 13) b.goal = atan2(b.home[0] - b.x, b.home[1] - b.z); } if (b.walk > 0) { b.walk -= dt; b.yaw = dampAngle(b.yaw, b.goal, 5, dt); const x = b.x + sin(b.yaw) * .55 * dt, z = b.z + cos(b.yaw) * .55 * dt, h = L.h(x, z); if (h > .05 && h < 6 && L.grass(x, z) < .3) { b.x = x; b.z = z; b.leg += dt * 9; } else b.walk = 0; } }
      else if (b.st === 'rise') { const a = B.t * .35 * b.dir + b.n * .8, r = 13 + b.n * 1.6; steer(b, b.home[0] + sin(a) * r, max(L.h(b.x, b.z), 0) + b.H, b.home[1] + cos(a) * r, 7.5, 2.2, dt); b.flap = damp(b.flap || 0, sin(B.t * .9 + b.n) > -.2 || b.pit < -.15 ? 13 : 0, 6, dt); b.fa = damp(b.fa, sin(B.t * .9 + b.n) > -.2 || b.pit < -.15 ? 1 : .1, 5, dt); if (b.t < 0 && d > 13) { let x = b.home[0] + rr(-13, 13), z = b.home[1] + rr(-10, 10); if (sandy(x, z) && far2(x, z) > 9) { b.st = 'fall'; b.to = [x, L.h(x, z), z]; } } }
      else if (b.st === 'fall') { const m = steer(b, b.to[0], b.to[1] + .1, b.to[2], clamp(hypot(b.to[0] - b.x, b.to[2] - b.z) * .9, 1.6, 7), 3.4, dt); b.flap = m < 5 ? 17 : 3; b.fa = damp(b.fa, m < 5 ? .9 : .15, 6, dt); b.y = max(b.y, L.h(b.x, b.z)); if (m < .7 || (d < sc && (b.st = 'rise') && (b.t = 6))) { if (m < .7) { b.st = 'stand'; b.t = rr(1, 4); b.pit = b.roll = 0; } } }
    }
  }
  function drawBirds() {
    for (const b of flock) { if (!b.on || b.st === 'under') continue; const d = seen(b.x, b.y, b.z, 1, b.kind === 'tern' ? 400 : b.kind === 'gull' ? 160 : 100), lo = d > 20; if (!d) continue;
      if (b.kind === 'swal') { at(b.x, b.y, b.z, b.yaw, b.size); rx(b.pit || 0); rz(-(b.roll || 0)); stamp(FP.swal.body); const a = lerp(.9 * sin(b.ph), .08, b.glide); for (const s of [0, 1]) { push(); rz(s ? -a : a); mv(s ? -.02 : .02, .01, .02); stamp(FP.swal.wing[s]); pop(); } continue; }
      const k = FP[b.kind][+lo], up = b.st === 'stand', f = b.fa, a1 = f * .62 * sin(b.ph) + .12, a2 = f * .72 * sin(b.ph - 1.0) - .10 - (b.fold || 0) * .5; at(b.x, b.y + (up ? .015 : 0), b.z, b.yaw, b.size);
      if (up) { const w = b.walk > 0 ? .05 : 0; for (const s of [1, -1]) leg(s * .035, .13, -.01, s * .038, max(0, sin(b.leg * s)) * w * .7, .02 + cos(b.leg * s) * w, .012, .0065, .05, INK.shank, lo); mv(0, .175, 0); rx(-.10); } else { rx(b.pit || 0); rz(-(b.roll || 0)); }
      stamp(k.body); push(); mv(0, .045, .165); if (!up) mv(0, -.02, .03); rx(b.hp + (up ? .10 : 0)); ry(b.hy); mv(0, up ? .045 : .005, .02); stamp(k.head); if (b.fish) { mv(0, -.015, .13); ry(PI / 2); sc(.35); stamp(SP.fish); } pop();
      if (b.open < .5) { stamp(k.fold[0]); stamp(k.fold[1]); } else for (const s of [0, 1]) { const q = s ? -1 : 1; push(); mv(q * .055, .045, .035); ry(q * (b.fold || 0) * 1.0); rz(q * a1); stamp(k.in[s]); mv(q * .265, .010, 0); ry(q * (b.fold || 0) * .9); rz(q * a2); stamp(k.out[s]); pop(); } }
  }

  /* ======== herons ======== */
  const herons = [], HP = {};
  function buildHerons() {
    const G1 = '#7492cc', G2 = '#5474b4', DK = '#2b4589', WT = '#e6eff9';
    HP.body = make(g => { loft(g, [[-.30, -.03, 0, 0, 0], [-.24, -.02, .032, .03, .03], [-.12, 0, .082, .070, .076], [.02, .01, .102, .086, .098], [.13, .02, .080, .074, .078], [.20, .035, .046, .048, .05], [.225, .04, 0, 0, 0]], 12, (z, a) => deg(a) < 95 ? G1 : '#a9c0e6'); for (const a of [-2, -1, 0, 1, 2]) g.color(a ? '#a9c0e6' : '#c3d5f0').push().move(a * .020, .066 - abs(a) * .008, -.06).rotY(PI + a * .08).rotX(PI / 2 + .02).leaf(.30 - abs(a) * .03, .018, .5, 3).pop(); g.color(DK).push().move(0, -.02, -.24).rotX(-.2).box(.07, .015, .14, .8).pop(); });
    HP.head = make(g => { loft(g, [[-.065, 0, 0, 0, 0], [-.045, 0, .024, .024, .026], [.0, .002, .036, .034, .034], [.04, -.002, .026, .022, .024], [.066, -.006, .013, .012, .013]], 10, (z, a) => deg(a) < 62 ? DK : WT); g.color('#1a2f78').push().move(0, -.005, .058).rotX(PI / 2).cone(.014, .19, 6).pop(); g.color(DK); for (const a of [-1, 1]) g.push().move(a * .008, .012, -.05).rotY(PI + a * .1).rotX(PI / 2 + .25).leaf(.13, .010, .4, 2).pop(); for (const s of [1, -1]) { g.color('#dbe9ff').push().move(s * .029, .008, .022).scale(.4, 1, 1).sphere(.0115, 7, 4).pop(); g.color('#081240').push().move(s * .0315, .008, .023).scale(.4, 1, 1).sphere(.0065, 6, 4).pop(); } });
    HP.fold = pair((g, s) => { g.push().move(s * .082, .012, -.02).rotY(-s * .12).rotX(.10); loft(g, [[-.27, -.012, .002, .004, .004], [-.17, -.008, .016, .026, .030], [-.02, 0, .024, .062, .070], [.11, .006, .018, .050, .055], [.17, .01, 0, 0, 0]], 8, (z, a) => z < -.12 ? DK : deg(a) > 118 ? DK : G2); g.pop(); });
    HP.in = pair((g, s) => foil(g, s, [[0, .11, -.18, 0, .014], [.18, .13, -.20, .01, .012], [.36, .15, -.19, .012, .008]], (i, b) => b ? DK : G1, (i, b) => b ? '#4b68a8' : '#a9c0e6', .55)); HP.out = pair((g, s) => foil(g, s, [[0, .15, -.19, 0, .008], [.2, .13, -.21, 0, .006], [.38, .05, -.19, 0, .004], [.50, -.06, -.15, 0, .001]], (i, b) => b || i === 2 ? DK : G1, (i, b) => b ? '#4b68a8' : '#a9c0e6', .45));
    const shore = (cx, cz, a, r0, r1, lev) => { for (let r = r0; r < r1; r += .25) { const x = cx + sin(a) * r, z = cz + cos(a) * r; if (L.h(x, z) > lev - .22) return [x, z]; } return null; };
    const spots = [1.75, 2.6, .6, 4.4, 5.4].map(a => shore(A.lake.x, A.lake.z, a, 60, 118, A.lake.level)).filter(Boolean); if (spots.length) herons.push({ spots, lev: A.lake.level, out: [A.lake.x, A.lake.z] });
    herons.push({ spots: [[-668, 353], [-700, 366], [-622, 331], [-742, 374]], lev: 0, out: [-700, 420] });
    herons.forEach((b, i) => Object.assign(b, { n: i, i: 0, x: b.spots[0][0], z: b.spots[0][1], y: 0, yaw: 0, st: 'still', t: 3 + i * 3, k: 0, hx: 0, hy: .5, hz: .2, HX: 0, HY: .5, HZ: .2, hp: 0, Hp: 0, look: 0, LK: 0, lt: 0, bp: -.25, BP: -.25, step: 0, open: 0, ph: 0, size: 1.3 }));
  }
  const hset = (b, y, z, p, bp) => { b.HY = y; b.HZ = z; b.Hp = p; b.BP = bp; };
  function updateHerons(dt) {
    for (const b of herons) { const d = far2(b.x, b.z); b.on = d < 240; if (!b.on) continue; b.t -= dt; let kh = 3.2;
      if (b.st !== 'fly') { b.y = L.h(b.x, b.z); if (d < (P.mode === 'sit' ? 2.5 : 6.5 + P.pace * .3) && P.y < b.y + 12) { b.st = 'fly'; b.t = 0; b.i = (b.i + 1 + floor(R() * (b.spots.length - 1))) % b.spots.length; b.yaw = atan2(b.x - P.x, b.z - P.z); b.pit = -.4; b.v = 2; b.y += .2; b.roll = 0; tell('heron', 'croak', b); continue; } }
      if (b.st === 'still') { hset(b, b.tall ? .62 : .46, .16, .05, -.28); if (d < 18) { b.HY = .66; b.LK = clamp(turn(b.yaw, atan2(P.x - b.x, P.z - b.z)), -1.4, 1.4); } else { b.lt -= dt; if (b.lt < 0) { b.lt = rr(2, 6); b.LK = rr(-1, 1); } } if (b.t < 0) { b.st = 'stalk'; b.t = rr(5, 10); b.tall = R() < .4; b.goal = b.yaw + rr(-.8, .8); } }
      else if (b.st === 'stalk') { hset(b, .44, .30, .25, -.12); b.LK = 0; b.step += dt * 1.5; const go = max(0, sin(b.step * 1)) ** 2 * .5; const x = b.x + sin(b.goal) * go * dt, z = b.z + cos(b.goal) * go * dt, dep = b.lev - L.h(x, z); if (dep > .04 && dep < .42) { b.x = x; b.z = z; } else b.goal += dt * 2; b.yaw = dampAngle(b.yaw, b.goal, 1.5, dt); if (b.t < 0) { b.st = R() < .6 ? 'aim' : 'still'; b.t = b.st === 'aim' ? rr(1.6, 3) : rr(6, 14); } }
      else if (b.st === 'aim') { hset(b, .20, .30, .75, .22); kh = 2; if (b.t < 0) { b.st = 'strike'; b.t = .22; } }
      else if (b.st === 'strike') { hset(b, -.42, .52, 1.15, .42); kh = 30; if (b.t < 0) { b.st = 'gulp'; b.t = 1.5; puff(b.x + sin(b.yaw) * .75, b.lev, b.z + cos(b.yaw) * .75, 5, 1.1, .09, '#eef6ff'); } }
      else if (b.st === 'gulp') { hset(b, .66, .20, b.t > .5 ? -.6 : 0, -.3); kh = 7; if (b.t < 0) { b.st = 'still'; b.t = rr(5, 12); } }
      else { const s = b.spots[b.i], ty = b.lev, m = hypot(s[0] - b.x, s[1] - b.z), hi = clamp(m * .22, 0, 13); steer(b, s[0], ty + hi + (m < 6 ? .1 : 0), s[1], m < 9 ? max(2, m * .6) : 7.5, 1.3, dt); b.y = max(b.y, L.h(b.x, b.z) + .02); hset(b, .10, .16, .05, 0); kh = 4; b.LK = 0; if (m < 1.2) { b.st = 'still'; b.t = rr(7, 14); b.x = s[0]; b.z = s[1]; } }
      const fly = b.st === 'fly'; b.open = damp(b.open, fly ? 1 : 0, fly ? 9 : 5, dt); b.ph += dt * (fly ? 6.4 : 0); b.hy = damp(b.hy, b.HY, kh, dt); b.hz = damp(b.hz, b.HZ, kh, dt); b.hp = damp(b.hp, b.Hp, kh, dt); b.bp = damp(b.bp, b.BP, kh * .7, dt); b.look = damp(b.look, b.LK, 2.6, dt); }
  }
  function drawHerons() {
    for (const b of herons) { if (!b.on || !seen(b.x, b.y, b.z, 2, 230)) continue; const fly = b.open > .5; at(b.x, b.y, b.z, b.yaw, b.size); const HH = .60;
      if (!fly) { const l = b.st === 'stalk' ? max(0, sin(b.step)) ** 2 : 0, one = b.st === 'still' && !b.tall && b.k; leg(.035, HH - .04, -.02, .04, l * .10, .02 + l * .12, -.02 - l * .10, .0085, .075, INK.leg); leg(-.035, HH - .04, -.02, -.04, 0, .02 - l * .06, -.02, .0085, .075, INK.leg); mv(0, HH, 0); } else { rx(b.pit || 0); rz(-(b.roll || 0)); mv(0, .05 * sin(b.ph + 2), 0); }
      push(); rx(fly ? 0 : b.bp); stamp(HP.body); if (fly) { const a = .50 * sin(b.ph) + .10, a2 = .55 * sin(b.ph - .9) - .12; for (const s of [0, 1]) { const q = s ? -1 : 1; push(); mv(q * .06, .05, .04); rz(q * a); stamp(HP.in[s]); mv(q * .355, .012, 0); rz(q * a2); stamp(HP.out[s]); pop(); } for (const s of [1, -1]) { T[0]=s*.03; T[1]=-.05; T[2]=-.12; T[3]=s*.03; T[4]=-.06; T[5]=-.4; T[6]=s*.03; T[7]=-.03; T[8]=-.66; limb(3, .010, .008, INK.leg); } } else { stamp(HP.fold[0]); stamp(HP.fold[1]); }
      const by = .035, bz = .185, c = cos(fly ? 0 : b.bp), n = sin(fly ? 0 : b.bp), y0 = by * c - bz * n, z0 = by * n + bz * c; pop();
      const hx = sin(b.look) * .06, hy = y0 + b.hy, hz = z0 + b.hz, k1 = .24 + .10 * clamp(1 - b.hy * 1.4), k2 = .30; for (let i = 0; i < 12; i++) { const t = i / 11, u = 1 - t, q0 = u*u*u, q1 = 3*u*u*t, q2 = 3*u*t*t, q3 = t*t*t; T[i*3] = hx * (q3 + q2); T[i*3+1] = q0 * y0 + q1 * (y0 + .06) + q2 * (hy - .05 + b.hp * .12) + q3 * hy; T[i*3+2] = q0 * z0 + q1 * (z0 + k1) + q2 * (hz - k2 * cos(b.hp)) + q3 * hz; } limb(12, .046, .026, INK.neck, 6);
      mv(hx, hy, hz); rx(b.hp); ry(b.look); mv(0, .004, .03); stamp(HP.head); }
  }

  /* ======== the sea: shoals, a groper that follows you, an octopus, crabs that march, and lanterns ======== */
  const SP = {}, shoals = [], sea = {}, army = [], lamps = [];
  const wet = (x, z) => L.water(x, z);
  function buildSea() {
    const skinF = (top, side, belly) => (z, a) => { const d = deg(a); return d < 62 ? top : d < 82 ? belly : d < 122 ? side : belly; };
    SP.fish = make(g => { loft(g, [[-.13, 0, .006, .018, .018], [-.05, 0, .026, .050, .050], [.05, 0, .034, .058, .060], [.12, 0, .022, .034, .036], [.155, -.004, 0, 0, 0]], 6, skinF('#1c49ac', '#5b93e2', '#d3e4f8')); g.color('#163a94').sheet([0, .045, -.03], [0, .085, -.055], [0, .035, -.11], [0, .03, -.09]); });
    SP.tail = make(g => { g.color('#2c5fc4').sheet([0, .012, 0], [0, .070, -.085], [0, 0, -.045], [0, -.012, 0]).sheet([0, .012, 0], [0, 0, -.045], [0, -.070, -.085], [0, -.012, 0]); });
    /* blue groper: a real fish, enormous, extremely blue, and friendly to divers */
    SP.big = make(g => { loft(g, [[-.42, 0, .020, .10, .10], [-.30, 0, .055, .135, .14], [-.12, 0, .105, .215, .215], [.08, -.01, .135, .245, .25], [.26, -.02, .130, .205, .225], [.40, -.05, .100, .125, .165], [.50, -.08, .070, .065, .095], [.545, -.095, 0, 0, 0]], 14, (z, a) => { const d = deg(a); return z > .30 && d > 52 && d < 78 ? '#1b3fa8' : d < 60 ? '#2456c8' : d < 128 ? (Math.round(z * 26 + d * .05) % 3 ? '#3b78e8' : '#2f68d8') : '#5e96f0'; });
      g.color('#1a3c9e'); const top = [[.20, .19], [.08, .235], [-.08, .215], [-.22, .165], [-.36, .115]]; for (let i = 0; i < 4; i++) { const [a, h] = top[i], [b, k] = top[i+1], u = i % 2 ? .075 : .095; g.sheet([0, h - .02, a], [0, h + .085, a - .05], [0, k + u, b - .03], [0, k - .02, b]); } g.sheet([0, -.17, -.10], [0, -.14, -.34], [0, -.22, -.38], [0, -.27, -.20]);
      g.color('#14308a').push().move(0, -.115, .505).scale(.062, .012, .04).sphere(1, 8, 4).pop(); g.color('#eaf3ff').push().move(0, -.103, .532).scale(.04, .012, .012).sphere(1, 6, 3).pop();
      for (const s of [1, -1]) { g.color('#9cc4ff').push().move(s * .098, .012, .37).scale(.45, 1, 1).sphere(.030, 10, 5).pop(); g.color('#071446').push().move(s * .108, .012, .374).scale(.45, 1, 1).sphere(.017, 8, 4).pop(); } });
    SP.bigTail = make(g => { const p = [[.09, 0], [.13, -.10], [.145, -.19], [.10, -.215], [0, -.20], [-.10, -.215], [-.145, -.19], [-.13, -.10], [-.09, 0]]; for (let i = 0; i < 8; i++) { g.color(i % 2 ? '#1f48b4' : '#2a58c8').sheet([0, 0, .02], [0, p[i][0], p[i][1]], [0, p[i+1][0], p[i+1][1]], [0, 0, .02]); } });
    SP.pec = pair((g, s) => foil(g, s, [[0, .04, -.03, 0, .004], [.09, .055, -.07, 0, .003], [.17, .02, -.09, 0, .001]], '#5e96f0', '#3b78e8'));
    const S1 = [[116, 588, 5, 30, 1], [20, 616, 5, 34, .9], [-46, 612, 4, 22, .8], [206, 690, 6, 30, 1.1], [168, 640, 7, 40, 1.2], [70, 650, 9, 40, 1.3], [-640, 372, 6, 26, 1], [pen.x + pen.dx * 16, pen.z + pen.dz * 16, 5, 20, .9], [A.lake.x - 12, A.lake.z - 20, 26, 40, 1.1], [420, 470, 7, 26, 1]], q = B.rng(63);
    for (const [x, z, r, n, size] of S1) { const f = []; for (let i = 0; i < n; i++) f.push({ lag: q() * n * .055, a: (q() - .5) * 1.5, b: (q() - .5) * 1.1, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, ph: q() * 6, s: size * (.85 + q() * .35), yaw: 0 }); shoals.push({ x, z, r, f, p: q() * 40, jump: 5 + q() * 12 }); }
    Object.assign(sea, { gx: 150, gz: 634, g: { x: 150, y: -4, z: 634, yaw: 0, v: 1, ph: 0, t: 0, to: null } });
    /* octopus: about as big as your hand in life. A little bigger here, so that you see it in time */
    SP.mantle = make(g => { loft(g, [[-.17, .035, 0, 0, 0], [-.145, .04, .048, .040, .034], [-.075, .05, .078, .062, .050], [-.005, .045, .062, .054, .045], [.04, .04, .050, .042, .040], [.075, .03, .03, .02, .03]], 12, (z, a) => B.noise(z * 26, a * 2.3) > .12 ? '#7fa0d6' : '#b5cbec'); for (const s of [1, -1]) { g.color('#9db8e2').push().move(s * .038, .078, .028).sphere(.019, 9, 6).pop(); g.color('#dfeaff').push().move(s * .047, .082, .033).scale(.75, .6, .9).sphere(.0135, 8, 5).pop(); g.color('#060d34').push().move(s * .052, .083, .036).scale(.7, .28, 1).sphere(.0125, 8, 4).pop(); } });
    SP.ring = make(g => g.color('#1f6dff').torus(.0135, .0048, 10, 4).color('#0c2470').push().move(0, -.001, 0).disc(.0095, 8).pop());
    let ox = -30, oz = 600, bd = 1e9; for (let i = -70; i < 60; i += 2) for (let j = 570; j < 625; j += 2) { const h = L.h(i, j), d = abs(h + .28) * 40 + hypot(i + 18, j - 602) * .3; if (d < bd) { bd = d; ox = i; oz = j; } }
    const ledge = B.geo(), lq = B.rng(17), rim = (r, y) => Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, k = r * (1 + .16 * sin(a * 2 + 1) + .10 * sin(a * 5)); return [sin(a) * k, y, cos(a) * k]; }), R0 = rim(1.35, -.7), R1 = rim(1.22, .12), R2 = rim(.98, .20); for (let i = 0; i < 11; i++) { const j = (i + 1) % 11; ledge.color('#3a62ae').quad(R0[i], R0[j], R1[j], R1[i]).color('#6f95d4').quad(R1[i], R1[j], R2[j], R2[i]).color('#83a8e0').tri([0, .2, 0], R2[i], R2[j]); }
    for (const [a, d, r, k] of [[.4, 1.6, .5, 3], [1.5, 1.75, .38, 5], [2.5, 1.7, .62, 8], [3.6, 1.9, .42, 2], [4.7, 1.65, .7, 6], [5.6, 1.8, .34, 9]]) ledge.color(k % 2 ? '#4a72ba' : '#3a62ae').push().move(sin(a) * d, -.1, cos(a) * d).scale(1, .72, 1).blob(r, .22, k, 1).pop(); ledge.color('#dfe9f6'); for (let i = 0; i < 12; i++) { const a = lq() * TAU, d = .75 + lq() * .45; ledge.push().move(sin(a) * d, .17, cos(a) * d).cone(.028, .03, 5).pop(); }
    ledge.color('#1c46a4'); for (let i = 0; i < 8; i++) { const a = lq() * TAU; ledge.sway(.3).push().move(sin(a) * 1.28, -.05, cos(a) * 1.28).rotY(a).rotX(1.2).leaf(.4, .07, .9, 3).pop(); } ledge.sway(0); B.batch(ledge.mesh(), { far: 220 }).add(ox, 0, oz, 0, 1); L.platform({ x: ox, z: oz, r: 1.15, y: .2 });
    sea.o = { x: ox, y: .2, z: oz, yaw: .6, hx: ox, hz: oz, st: 'out', t: 4, ring: 0, k: 0, ph: 0, flat: 0, gx: 0, gz: 0, home: .6 };
    /* soldier crabs: they walk forwards, in armies, and screw themselves into the sand when you come */
    const crab = f => { const g = B.geo(); g.color('#74aef4').push().move(0, .062, 0).scale(1, .92, 1.02).sphere(.046, 10, 6).pop(); g.color('#4d80d8').push().move(0, .045, -.006).scale(1.03, .5, 1.0).sphere(.046, 10, 4).pop(); g.color('#e6effa'); for (const s of [1, -1]) { for (let i = 0; i < 3; i++) { const a = (i - 1) * .55, l = f && i % 2 || !f && !(i % 2) ? .012 : -.012; g.tube([[s * .035, .05, a * .05], [s * .072, .072, a * .07 + l * .5], [s * .088, 0, a * .10 + l]], t => .0085 * (1 - t * .5), 4); } g.tube([[s * .025, .05, .035], [s * .040, .045, .062], [s * .020, .020 + f * .006, .066]], t => .010 * (1 - t * .4), 4); g.color('#0b1a56').push().move(s * .013, .094, .034).sphere(.0065, 5, 3).pop().color('#e6effa'); } return g.mesh(); };
    sea.crabs = [crab(0), crab(1)].map(m => B.batch(m, { far: 75, shadow: false, fixed: true })); const cq = B.rng(88); for (const [x, z, n] of [[-672, 346, 60], [-704, 358, 45], [-618, 333, 30]]) { const a = { x, z, hx: x, hz: z, t: 0, yaw: 0, c: [] }; for (let i = 0; i < n; i++) { const an = cq() * TAU, r = sqrt(cq()) * 3.4, c = { ox: sin(an) * r * 1.3, oz: cos(an) * r, x: x + sin(an) * r, z: z + cos(an) * r, dep: 0, D: 0, wait: 0, yaw: cq() * 6, spin: 0, ph: cq() * 4, size: 1.15 + cq() * .55 }; c.i = sea.crabs.map(b => b.add(c.x, 0, c.z, 0, 0)); a.c.push(c); } army.push(a); }
    /* bluebottles */
    SP.float = make(g => { loft(g, [[-.36, .02, 0, 0, 0], [-.30, .015, .040, .045, .035], [-.16, .0, .115, .145, .10], [.02, 0, .150, .190, .125], [.18, 0, .110, .150, .095], [.31, .03, .045, .06, .045], [.40, .07, 0, 0, 0]], 12, (z, a) => { const d = deg(a); return z > .24 || z < -.2 ? '#3f6df0' : d < 20 ? '#cfe0ff' : d < 62 ? '#7fb0ff' : d < 105 ? '#4c86ff' : '#3f5cf0'; }, null, () => .6);
      for (let i = 0; i < 9; i++) { const z0 = -.24 + i * .058, z1 = z0 + .058, h = z => .07 + .12 * exp(-(((z - .02) / .17) ** 2)), c = z => .08 + .19 * exp(-(((z - .02) / .19) ** 2)); g.color(i % 2 ? '#a9b6ff' : '#dbe4ff', .6).sheet([0, h(z0) - .02, z0], [0, h(z0) + c(z0) * (i % 2 ? .95 : .7), z0], [0, h(z1) + c(z1) * (i % 2 ? .7 : .95), z1], [0, h(z1) - .02, z1]); } });
    SP.bead = ball(.030, '#a9c4ff', .8, 6, 4);
    const bq = B.rng(55), put = (cx, cz, rx, rz, n, lo, hi) => { for (let i = 0; i < n; i++) { let x, z, k = 0; do { x = cx + (bq() * 2 - 1) * rx; z = cz + (bq() * 2 - 1) * rz; } while (L.h(x, z) > -.8 && ++k < 40); lamps.push({ hx: x, hz: z, H: lerp(lo, hi, bq() ** 1.6), p: bq() * 60, x, y: 0, z, late: bq() * .9, s: 1.25 + bq() ** 2 * 1.5, flare: 0, push: [0, 0, 0], wind: bq() * TAU }); } };
    put(60, 640, 210, 62, 46, 4, 40); put(40, 608, 60, 14, 8, 2.5, 9); put(pen.x + pen.dx * 34, pen.z + pen.dz * 34, 60, 34, 9, 3, 18); put(806, -100, 60, 40, 5, 4, 24); put(-800, 430, 90, 40, 8, 4, 26); put(-300, -800, 120, 30, 5, 5, 30);
    const dead = B.batch(make2(g => { const f = SP.float; for (let i = 0; i < f.n; i++) { g.P.push(f.p[i*3], f.p[i*3+1], f.p[i*3+2]); g.V.push(0, 0, 0); g.N.push(f.q[i*3], f.q[i*3+1], f.q[i*3+2], 0); const c = f.c[i]; g.C.push((c & 255) / 255, (c >> 8 & 255) / 255, (c >> 16 & 255) / 255, .15); } g.color('#4b6fe6', .2); for (let k = 0; k < 5; k++) { const p = []; for (let i = 0; i < 9; i++) p.push([(k - 2) * .05 + sin(i * 1.3 + k) * .07 * i * .4, -.085, -.05 - i * .13 * (1 - k * .1)]); g.tube(p, t => .012 * (1 - t * .6), 4); } }), { far: 60, shadow: false }); let c = 0; for (let i = 0; i < 400 && c < 11; i++) { const x = 0 + (bq() - .5) * 170, z = 575 + bq() * 40, h = L.h(x, z); if (h > .35 && h < .8) { dead.add(x, h + .035, z, bq() * 6, .42 + bq() * .2); c++; } }
  }
  const make2 = fn => { const g = B.geo(); fn(g); return g.mesh(); };
  const cpath = (s, t, out) => { out[0] = s.x + s.r * (sin(t * .13 + s.p) + .55 * sin(t * .31 + s.p * 2)); out[1] = s.z + s.r * (cos(t * .16 + s.p * 1.3) + .5 * sin(t * .27 + s.p)); return out; }, c0 = [0, 0], c1 = [0, 0];
  function updateSea(dt) {
    for (const s of shoals) { const d = far2(s.x, s.z); s.on = d < 52 + s.r; if (!s.on) continue; const lev = wet(s.x, s.z);
      for (const f of s.f) { const t = B.t * .8 - f.lag; cpath(s, t, c0); cpath(s, t + .25, c1); const vx = c1[0] - c0[0], vz = c1[1] - c0[1], yaw = atan2(vx, vz), n = sin(yaw), c = cos(yaw), w = f.a * (1 + .4 * sin(t * .5)); let x = c0[0] + c * w, z = c0[1] - n * w; const g = L.h(x, z), y = clamp(lerp(g, lev, .52) + f.b * min(1, (lev - g) * .3), g + .15, lev - .22);
        const px = x + f.ox - P.x, py = y + f.oy - P.y - .8, pz = z + f.oz - P.z, q = hypot(px, py, pz); if (q < 3.2) { const k = (3.2 - q) * 9 * dt / (q || 1); f.ox += px * k; f.oy += py * k * .4; f.oz += pz * k; } const e = exp(-.9 * dt); f.ox *= e; f.oy *= e; f.oz *= e;
        const nx = x + f.ox, nz = z + f.oz, mx = nx - f.x, mz = nz - f.z; if (dt && hypot(mx, mz) < 3 && hypot(mx, mz) > .0005) f.yaw = dampAngle(f.yaw, atan2(mx, mz), 9, dt); f.x = nx; f.z = nz; f.y = clamp(y + f.oy, L.h(nx, nz) + .1, lev - .18); f.ph += dt * (9 + min(12, hypot(mx, mz) / (dt || 1) * 3)); f.dry = lev - L.h(nx, nz) < .3; }
      /* now and then one of them has to know what is up there */
      s.jump -= dt; if (s.jump < 0) { s.jump = rr(7, 22); const f = pick(s.f); if (!f.dry && !s.leap) { s.leap = { x: f.x, y: lev - .1, z: f.z, yaw: f.yaw, vy: rr(3.4, 4.8), n: 1 + floor(R() * 3), lev }; puff(f.x, lev, f.z, 6, 1.3, .10, '#eef6ff'); } }
      const j = s.leap; if (j) { j.vy -= 11 * dt; j.y += j.vy * dt; j.x += sin(j.yaw) * 2.6 * dt; j.z += cos(j.yaw) * 2.6 * dt; if (j.y < j.lev - .15 && j.vy < 0) { puff(j.x, j.lev, j.z, 8, 1.5, .12, '#eef6ff'); if (--j.n > 0 && L.h(j.x, j.z) < j.lev - .5) { j.vy = rr(2.6, 4); j.y = j.lev; } else s.leap = null; } } }
    /* the groper */
    { const g = sea.g, d = far2(g.x, g.z); g.on = d < 70; if (g.on) { const under = P.mode === 'sink' || P.mode === 'swim'; g.t -= dt; let tx, ty, tz, v = 1.1; if (under && d < 34 && hypot(P.x - sea.gx, P.z - sea.gz) < 130) { const a = B.t * .22; tx = P.x + sin(a) * 2.3; tz = P.z + cos(a) * 2.3; ty = P.y + .7; v = clamp(hypot(tx - g.x, tz - g.z) * .8, .5, 4.4); if (!g.met && d < 5) { g.met = 1; tell('groper', 'meet', g); } } else { if (!g.to || g.t < 0) { g.t = rr(6, 12); const a = R() * TAU, r = rr(4, 16); g.to = [sea.gx + sin(a) * r, sea.gz + cos(a) * r]; } tx = g.to[0]; tz = g.to[1]; ty = L.h(g.x, g.z) + 1.1; }
      const fl = L.h(g.x, g.z); steer(g, tx, clamp(ty, fl + .5, -.7), tz, v, 1.7, dt); g.y = clamp(g.y, min(fl + .45, -.6), -.6); g.ph += dt * (2 + g.v * 2.4); if (d < 6) g.yaw = dampAngle(g.yaw, atan2(P.x - g.x, P.z - g.z), d < 2.8 ? 1.4 : 0, dt); } }
    /* the octopus */
    { const u = sea.o, d = far2(u.x, u.z); u.on = d < 45; if (u.on) { u.t -= dt; u.ph += dt; const near = d < 3.4; u.ring = damp(u.ring, near ? 1 : 0, near ? 1.6 : .5, dt); if (near && !u.said) { u.said = 1; tell('octopus', 'rings', u); } if (d > 9) u.said = 0;
      if (u.st === 'out') { if (d < 1.25 && P.mode !== 'sit') { u.st = 'hide'; u.t = 9; puff(u.x, .2, u.z, 5, .8, .07, '#dbe9ff'); } else if (u.t < 0) { u.t = rr(4, 9); const a = R() * TAU, r = rr(.1, .55); u.gx = sin(a) * r; u.gz = cos(a) * r; u.home = atan2(u.hx + u.gx - u.x, u.hz + u.gz - u.z); } const mx = u.hx + u.gx - u.x, mz = u.hz + u.gz - u.z, m = hypot(mx, mz); u.go = damp(u.go || 0, m > .04 ? .16 : 0, 3, dt); if (m > .02) { u.x += mx / m * u.go * dt; u.z += mz / m * u.go * dt; } u.yaw = dampAngle(u.yaw, near ? atan2(P.x - u.x, P.z - u.z) : u.home, 1.8, dt); u.k = damp(u.k, 0, 1.4, dt); }
      else { const a = u.home; u.k = damp(u.k, 1, 2.2, dt); if (u.t < 0 && d > 3) { u.st = 'out'; u.t = 3; u.gx = u.gz = 0; } }
      u.flat = damp(u.flat, near ? 1 : 0, 2, dt); } }
    /* crabs */
    const day = K.hour > 6.2 && K.hour < 18.5; for (const a of army) { const d = far2(a.x, a.z); a.on = d < 85; if (a.on !== a.was) { a.was = a.on; if (!a.on) for (const c of a.c) for (let k = 0; k < 2; k++) sea.crabs[k].set(c.i[k], { scale: 0 }); } if (!a.on) continue;
      a.t -= dt; if (a.t < 0) { a.t = rr(5, 11); a.yaw = hypot(a.x - a.hx, a.z - a.hz) > 12 ? atan2(a.hx - a.x, a.hz - a.z) : R() * TAU; } const nx = a.x + sin(a.yaw) * .42 * dt, nz = a.z + cos(a.yaw) * .42 * dt, h = L.h(nx, nz); if (h > .35 && h < 2.6) { a.x = nx; a.z = nz; } else { a.yaw += 2.2; }
      const c2 = cos(a.yaw), s2 = sin(a.yaw); a.face = dampAngle(a.face || 0, a.yaw, .7, dt);
      for (const c of a.c) { const dd = hypot(c.x - P.x, c.z - P.z), fright = day && dd < (P.mode === 'sit' ? 1.3 : 3.6 + c.ph * .5) && P.y < 6; if (fright) { c.D = 1; c.wait = rr(2.5, 7); } else if (!day) c.D = 1; else if (c.wait > 0) c.wait -= dt; else c.D = 0;
        const od = c.dep; c.dep = clamp(c.dep + (c.D ? 1.5 : -.8) * dt); const mv = c.dep !== od && c.dep > 0; if (mv) c.yaw += 11 * dt; else if (c.dep === 0) { const tx = a.x + c.ox - c.x, tz = a.z + c.oz - c.z, m = hypot(tx, tz); c.yaw = dampAngle(c.yaw, m > .5 ? atan2(tx, tz) : a.yaw + sin(B.t * .8 + c.ph) * .4, 5, dt); const v = clamp(m * .8, .12, .8); c.x += sin(c.yaw) * v * dt; c.z += cos(c.yaw) * v * dt; c.leg = (c.leg || 0) + dt * (6 + v * 14); }
        const f = floor(c.leg || 0) & 1, y = L.h(c.x, c.z) - c.dep * .16 * c.size; for (let k = 0; k < 2; k++) sea.crabs[k].set(c.i[k], { x: c.x, y, z: c.z, yaw: c.yaw, scale: f === k && c.dep < 1 ? c.size : 0 }); } }
    /* lanterns */
    const h = K.hour, up = l => { const k = h > 12 ? smooth(20.0 + l.late, 21.5 + l.late, h) : 1 - smooth(4.0 + l.late * .5, 5.2 + l.late * .4, h); return k; }; sea.night = h > 19.9 || h < 5.8;
    if (sea.night) for (const l of lamps) { const k = up(l), t = B.t + l.p; l.k = k; const e = exp(-.5 * dt); for (let i = 0; i < 3; i++) l.push[i] *= e; l.x = l.hx + (sin(t * .041) * 13 + sin(t * .11) * 3) * k + l.push[0]; l.z = l.hz + (cos(t * .034) * 12 + sin(t * .09) * 3) * k - 9 * k + l.push[2]; const fl = max(0, L.h(l.x, l.z)); l.y = max(fl * smooth(0, .2, k), k * (l.H + 1.4 * sin(t * .23) + .4 * sin(t * .7)) + l.push[1]) + .04 * sin(t * 1.3); l.yaw = sin(t * .05) * 2 + l.wind; l.flare = max(0, l.flare - dt * .6); l.cool = max(0, (l.cool || 0) - dt);
      const dx = l.x - P.x, dy = l.y - P.y - .9, dz = l.z - P.z, d = hypot(dx, dy, dz); if (d < 6 && k > .3) { const q = dt * .5 * (6 - d) / (d || 1); if (d > 2.4 && !l.cool) { l.push[0] -= dx * q * .7; l.push[2] -= dz * q * .7; } }                                             // they come and have a look at you
      if (d < 1.5 && !l.cool && k > .3 && P.mode !== 'ride') { l.cool = 5; l.flare = 1; for (let i = 0; i < 3; i++) l.push[i] += [dx, dy * .4 + .8, dz][i] * 1.8; if (P.mode === 'glide' || P.mode === 'air') { P.lift(7.5); P.breath = min(P.most, P.breath + 1); } tell('bluebottle', 'touch', l); } }
  }
  function drawSea() {
    const wv = cos;
    for (const s of shoals) if (s.on) { for (const f of s.f) { if (f.dry || !seen(f.x, f.y, f.z, .4, eye[1] > wet(s.x, s.z) + 3 ? 34 : 46)) continue; const w = sin(f.ph); at(f.x, f.y, f.z, f.yaw + .10 * w, f.s); stamp(SP.fish); mv(0, 0, -.115); ry(-.45 * w); stamp(SP.tail); } const j = s.leap; if (j) { at(j.x, j.y, j.z, j.yaw, 1.5); rx(clamp(-j.vy * .22, -1.1, 1.1)); rz(.35 * sin(B.t * 9)); stamp(SP.fish); mv(0, 0, -.115); ry(.5 * sin(B.t * 24)); stamp(SP.tail); } }
    const g = sea.g; if (g.on && seen(g.x, g.y, g.z, 1, 60)) { const w = sin(g.ph); at(g.x, g.y, g.z, g.yaw + .06 * w, 1.35); rx(g.pit || 0); rz(-(g.roll || 0) * .5); stamp(SP.big); push(); mv(0, 0, -.41); ry(-.38 * sin(g.ph - .7)); stamp(SP.bigTail); pop(); for (const s of [0, 1]) { const q = s ? -1 : 1; push(); mv(q * .115, -.06, .20); ry(q * .6); rz(q * (-.5 + .55 * sin(g.ph * 1.3 + 1))); stamp(SP.pec[s]); pop(); } }
    const u = sea.o; if (u.on && seen(u.x, u.y, u.z, 1, 42)) drawOctopus(u);
    if (sea.night) for (const l of lamps) { const d = seen(l.x, l.y, l.z, 5, 620); if (!d) continue; const br = (.55 + .2 * sin(B.t * .8 + l.p) + l.flare * .6); if (d < 170) { at(l.x, l.y, l.z, l.yaw, l.s * (1 + l.flare * .15)); rz(.12 * sin(B.t * .9 + l.p)); rx(.08 * sin(B.t * .7 + l.p * 2)); Q = GL; stamp(SP.float, -1, .62 + br * .38); if (d < 24) tentacles(l, d < 15); Q = M; }
      B.spark(l.x, l.y + .1 * l.s, l.z, 2.3 * l.s + max(0, d - 50) * .016, '#6f9dff', .55 * br + smooth(40, 120, d) * .25); if (l.k > .05 && d > 24 && d < 260) for (let i = 1; i < 7; i++) B.spark(l.x + (.06 + i * .05) * sin(B.t * 1.1 + l.p - i * .8), l.y - i * .55 * l.s, l.z + (.06 + i * .05) * cos(B.t * .9 + l.p - i * .8), .20 + d * .0022, '#a9c8ff', .75 * br * (1 - i * .13)); }
  }
  function tentacles(l, near) {
    const m = near ? 6 : 3; for (let k = 0; k < m; k++) { const main = k === 0, n = main ? 22 : 11, len = main ? 3.9 : 1.1 + .5 * ((k * .618) % 1), a = k * 2.4, cr = main ? 0 : .07; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = -.10 - t * len, w = .05 + t * (main ? .42 : .22), ph = B.t * 1.1 + l.p + k; T[i*3] = sin(a) * cr + w * sin(ph - t * 5.2) + (main ? .06 * sin(t * 24) : .05 * sin(t * 14 + k)); T[i*3+1] = y; T[i*3+2] = cos(a) * cr * 1.6 + w * cos(ph * .8 - t * 4.4) + (main ? .06 * cos(t * 24) : 0); } limb(n, main ? .026 : .020, .007, k % 2 ? INK.sting2 : INK.sting, 3); if (main && near) for (let i = 3; i < n; i += 4) { push(); mv(T[i*3], T[i*3+1], T[i*3+2]); stamp(SP.bead); pop(); } }
  }
  function drawOctopus(u) {
    const k = u.k, pulse = u.ring * (.55 + .45 * sin(B.t * 2.1)), glow = pulse * .95, ringc = u.ring > .05 ? -1 : -1; at(u.x + sin(u.home) * k * .5, u.y - k * .34, u.z + cos(u.home) * k * .5, u.yaw, 2.0 * (1 - .2 * k)); push(); mv(0, .012 + .012 * sin(B.t * 1.3), 0); rx(-.18 + u.flat * .16); sc(1 + .05 * sin(B.t * 1.3) + u.flat * .16, 1 - u.flat * .30 + .03 * sin(B.t * 1.3), 1); stamp(SP.mantle);
    for (const [x, y, z, a, b] of [[0, .115, -.075, 0, 0], [.055, .092, -.105, -.7, 0], [-.055, .092, -.105, .7, 0], [.062, .085, -.045, -.8, 0], [-.062, .085, -.045, .8, 0], [.024, .092, -.13, -.25, -.7], [-.024, .092, -.13, .25, -.7], [0, .098, -.018, 0, .2]]) { push(); mv(x, y, z); rz(a); rx(b); mv(0, .005, 0); sc(1 + .5 * u.ring); stamp(SP.ring, -1, glow); pop(); } pop();
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, reach = 1 - .35 * k, cur = u.go * 3, n = 9; for (let j = 0; j < n; j++) { const t = j / (n - 1), r = (.035 + .235 * t) * reach, w = .55 * t * sin(B.t * (.7 + cur) + i * 1.9 - t * 3.2) + t * t * 1.1 * (i % 2 ? 1 : -1), b = a + w * .75; T[j*3] = sin(b) * r; T[j*3+1] = .024 * (1 - t) + .008 + max(0, .05 * sin(B.t * .9 + i * 2.1 - t * 2.5)) * t * t; T[j*3+2] = .035 + cos(b) * r; }
      limb(n, .0185, .0035, INK.skin, 5); for (const j of [2, 4, 6]) { push(); mv(T[j*3], T[j*3+1] + .0205 * (1 - j / n * .6), T[j*3+2]); sc((.75 - j * .06) * (1 + .4 * u.ring)); stamp(SP.ring, -1, glow); pop(); } }
    if (u.ring > .2) B.spark(u.x, u.y + .25 - k * .3, u.z, 1.1, '#3f86ff', pulse * .22);
  }

  /* ======== butterflies and moths ======== */
  const wings = [], BP = {};
  function buildButterflies() {
    const fore = [[0, .022], [.052, .096], [.128, .152], [.158, .138], [.150, .072], [.112, .012], [0, -.004]], hind = [[0, .004], [.104, .010], [.126, -.036], [.106, -.090], [.076, -.092], [.058, -.150], [.040, -.092], [.014, -.074], [0, -.040]];
    const kit = (c, edge, under, tail = 1, spots) => { const wing = (g, s) => { const poly = (p, y, k) => { let cx = 0, cz = 0; for (const q of p) { cx += q[0] / p.length; cz += q[1] / p.length; } cx *= .8; const inn = p.map(q => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]), v = (q, h) => [s * q[0], h, q[1]], n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p[i], b = p[j], A = inn[i], B = inn[j], f = (x, y, z, w, up) => (s > 0) !== up ? g.quad(x, y, z, w) : g.quad(w, z, y, x);
          g.color(edge); f(v(b, y), v(a, y), v(A, y), v(B, y), true); g.color(c); const t = (up, col, h) => { g.color(col); const X = v(A, h), Y = v(B, h), Z = v([cx, cz], h); (s > 0) !== up ? g.tri(Y, X, Z) : g.tri(X, Y, Z); }; t(true, c, y); g.color(under); f(v(b, y - .002), v(a, y - .002), v(A, y - .002), v(B, y - .002), false); t(false, under, y - .002); } };
        poly(tail ? hind : hind.map(q => q[1] < -.12 ? [q[0], -.095] : q), 0, .74); poly(fore, .003, .76); if (spots) { g.color(spots); for (const [x, z, r] of [[.088, .092, .015], [.072, -.046, .014]]) for (const q of [1, -1]) { g.push().move(s * x, q > 0 ? .0055 : -.0035, z); if (q < 0) g.rotX(PI); g.disc(r, 7).pop(); } } }; return pair(wing); };
    BP.uly = kit('#2f8dff', '#0b1746', '#6f8fc8', 1); BP.small = kit('#86b8ff', '#e3eefb', '#b9cfee', 0); BP.moth = kit('#cddff6', '#8fb0de', '#dfeaf8', 0, '#3c62ae'); BP.slant = kit('#a9d4ff', '#1a2a50', '#6f9ad8', 1, '#e8f4ff');
    BP.body = make(g => { loft(g, [[-.075, -.004, 0, 0, 0], [-.05, -.002, .007, .007, .007], [.0, 0, .011, .010, .010], [.03, 0, .010, .010, .010], [.052, 0, 0, 0, 0]], 6, () => '#142a6e'); g.color('#142a6e'); for (const s of [1, -1]) g.push().move(s * .004, .004, .045).rotY(s * .45).rotX(PI / 2 - .5).leaf(.06, .004, .3, 2).pop(); });
    for (let i = 0; i < 30; i++) wings.push({ i, a: 0, k: 0, x: 0, y: 0, z: 0, yaw: 0, ph: R() * 6, kind: '', t: 0 });
  }
  function updateButterflies(dt) {
    const day = K.hour > 7.2 && K.hour < 18.4, night = K.hour > 19.4 || K.hour < 5.3, wood = far2(A.slant.x, A.slant.z) < 185, low = P.y < L.h(P.x, P.z) + 22;
    for (const b of wings) { const i = b.i, want = !low ? '' : wood ? (i < 14 ? 'slant' : day && i < 20 ? 'uly' : night && i < 20 ? 'moth' : '') : day ? (i < 11 ? 'small' : i < 17 ? 'uly' : '') : night ? (i < 9 ? 'moth' : '') : '';
      if (b.k <= 0 || b.dead) { b.k = max(0, b.k - dt * 2); if (b.k > 0) { move(b, dt); continue; } b.dead = 0; b.kind = ''; if (!want || R() > dt * 3) continue; const a = R() * TAU, r = rr(7, 24), x = P.x + sin(a) * r, z = P.z + cos(a) * r, h = L.h(x, z); if (h < 1.5 || L.water(x, z) > h || (want !== 'moth' && L.grass(x, z) < .3)) continue; Object.assign(b, { kind: want, x, z, y: h + 1, yaw: R() * TAU, st: 'fly', k: .01, t: rr(3, 9), size: want === 'slant' ? rr(1.7, 3.1) : want === 'uly' ? rr(.95, 1.3) : want === 'moth' ? rr(.55, .85) : rr(.42, .62), hi: want === 'slant' ? rr(1.6, 6.5) : rr(.5, 1.7), near: want === 'moth' && i < 3 }); }
      b.k = min(1, b.k + dt * 1.6); if (b.kind !== want || far2(b.x, b.z) > 36 || !low) b.dead = 1; move(b, dt); }
  }
  function move(b, dt) {
    const big = b.kind === 'slant', d = far2(b.x, b.z), g = max(L.h(b.x, b.z), L.water(b.x, b.z)); b.t -= dt;
    if (b.st === 'sit') { b.ph += dt * 1.6; if (b.t < 0 || (d < 1.7 && P.mode !== 'sit')) { b.st = 'fly'; b.t = rr(5, 14); b.ph = 0; b.vy = 1.2; } return; }
    const beat = big ? 9 : b.kind === 'uly' ? 17 : b.kind === 'moth' ? 34 : 27, rest = sin(B.t * 1.1 + b.i * 2.3) > (big ? .1 : .55); b.ph += dt * (rest ? 0 : beat); if (rest) b.glide = damp(b.glide || 0, 1, 8, dt); else b.glide = damp(b.glide || 0, 0, 12, dt);
    b.a += dt * 3 * (B.noise(B.t * .8 + b.i * 9, b.i) * 2.6); let goal = b.a, sp = big ? 1.5 : b.kind === 'uly' ? 2.1 : 1.15, hi = b.hi; if (b.near && d < 14) { const q = B.t * 1.4 + b.i * 2.1; goal = atan2(P.x + sin(q) * .9 - b.x, P.z + cos(q) * .9 - b.z); hi = 1.35 + .4 * sin(B.t * 2.1 + b.i) + P.y - g; sp = clamp(hypot(P.x - b.x, P.z - b.z) * 1.3, 1.2, 4); } else if (d < 2.2 && !big) goal = atan2(b.x - P.x, b.z - P.z);
    b.yaw = dampAngle(b.yaw, goal, big ? 1.4 : 3.6, dt); b.x += sin(b.yaw) * sp * dt; b.z += cos(b.yaw) * sp * dt; const ty = g + hi + .4 * sin(B.t * .9 + b.i * 1.7); b.vy = damp(b.vy || 0, clamp((ty - b.y) * 1.6, -1.1, 1.4) + (rest ? -.3 : .5 * cos(b.ph)), 6, dt); b.y = max(g + .15, b.y + b.vy * dt); 
    if (b.t < 0 && !b.near) { if (!big && L.grass(b.x, b.z) > .35 && L.water(b.x, b.z) < g && d > 2.5) { const y = g + .34; if (b.y - y < .5) { b.st = 'sit'; b.t = rr(3, 8); b.y = y; b.ph = 0; b.hi = rr(.5, 1.7); } else b.hi = .3; } else b.t = rr(2, 6); }
  }
  function drawButterflies() { for (const b of wings) { if (b.k <= 0 || !b.kind || !seen(b.x, b.y, b.z, .8, 40)) continue; const sit = b.st === 'sit', a = sit ? 1.38 - .75 * (.5 - .5 * cos(b.ph)) : lerp(.42 + .92 * cos(b.ph), .22, b.glide || 0); Q = b.kind === 'slant' ? SL : M; at(b.x, b.y, b.z, b.yaw, b.size * smooth(0, 1, b.k)); rx(sit ? -.1 : -.22); stamp(BP.body); for (const s of [0, 1]) { push(); mv(s ? -.006 : .006, .006, 0); rz(s ? -a : a); stamp(BP[b.kind][s]); pop(); } } Q = M; }

  /* ======== Satin, a bowerbird who is not coping ======== */
  const Z = F.satin = { kind: 'satin', x: A.bower.x, y: 0, z: A.bower.z, yaw: 0, act: 'idle', talking: 0, look: null, held: false, face: [0, 0, 0] }, ZP = {};
  function buildSatin() {
    const B0 = '#13246e', B1 = '#2246b4', B2 = '#3f74ec', BD = '#0b1650';
    ZP.body = make(g => { loft(g, [[-.185, .02, 0, 0, 0], [-.16, .02, .038, .034, .032], [-.09, .01, .085, .074, .080], [0, 0, .108, .092, .108], [.08, .01, .100, .088, .100], [.145, .035, .070, .068, .068], [.18, .055, .046, .046, .046], [.195, .06, 0, 0, 0]], 16, (z, a, i) => { const d = deg(a); return i < 2 || i > 4 ? (d > 120 ? BD : B0) : d > 22 && d < 45 ? B2 : d > 45 && d < 68 ? B1 : d > 128 ? BD : B0; });
      for (const s of [1, -1]) g.color(BD).push().move(s * .044, -.062, -.012).rotZ(s * .12).rotX(PI - .42).lathe([[.036, 0], [.034, .03], [.015, .066]], 8).pop(); });
    ZP.head = make(g => { loft(g, [[-.080, -.005, 0, 0, 0], [-.066, 0, .040, .040, .040], [-.025, .006, .070, .068, .062], [.022, .006, .068, .066, .058], [.058, -.002, .046, .046, .040], [.078, -.008, .024, .026, .022], [.084, -.010, 0, 0, 0]], 18, (z, a, i) => { const d = deg(a); return i < 1 || i > 3 ? B0 : d < 20 ? B1 : d < 40 ? B2 : d < 60 ? B1 : B0; });
      g.color('#c5d8f5').push().move(0, -.002, .068).rotX(PI / 2 + .10).lathe([[.024, 0], [.021, .03], [.011, .062], [.002, .080]], 8).pop();
      for (const s of [1, -1]) { g.color('#0a1140').push().move(s * .056, .016, .030).rotY(s * PI / 2).scale(1, 1, .5).sphere(.0300, 12, 6).pop(); g.color('#5c78ff', .5).push().move(s * .0625, .016, .031).rotY(s * PI / 2).scale(1, 1, .42).sphere(.0245, 12, 6).pop(); g.color('#050824').push().move(s * .0685, .016, .032).rotY(s * PI / 2).scale(1, 1, .42).sphere(.0125, 10, 5).pop(); g.color('#ffffff', .8).push().move(s * .0745, .024, .036).sphere(.0042, 5, 3).pop(); } });
    ZP.jaw = make(g => g.color('#a9c2ea').push().rotX(PI / 2).scale(1, 1, .6).lathe([[.020, 0], [.016, .03], [.008, .052], [.001, .064]], 8).pop().color('#4c6cff').push().move(0, .004, .022).scale(.011, .003, .026).sphere(1, 6, 3).pop());
    ZP.tail = make(g => { for (const a of [-2, 2, -1, 1, 0]) { const l = .150 - abs(a) * .006; g.push().rotY(a * .09).move(0, -abs(a) * .003, 0); g.color(a % 2 ? '#1a3488' : B0).sheet([-.015, 0, .02], [.015, 0, .02], [.020, .004, -l], [-.020, .004, -l]); g.color(B1).sheet([-.020, .004, -l], [.020, .004, -l], [.013, .004, -l - .014], [-.013, .004, -l - .014]); g.pop(); } });
    ZP.fold = pair((g, s) => { g.push().move(s * .088, .010, -.015).rotY(-s * .14).rotX(.10); loft(g, [[-.20, -.012, .002, .004, .004], [-.13, -.008, .012, .020, .022], [-.03, 0, .022, .056, .058], [.06, .006, .020, .054, .056], [.125, .012, 0, 0, 0]], 10, (z, a) => { const d = deg(a); return z < -.06 ? (d < 90 ? '#1a3488' : BD) : d < 60 ? B1 : B0; }); g.color(B2); for (let i = 0; i < 3; i++) g.sheet([s * .020, .02 - i * .018, -.03 - i * .02], [s * .020, .014 - i * .018, -.03 - i * .02], [s * .004, -.004 - i * .006, -.17], [s * .004, .000 - i * .006, -.17]); g.pop(); });
    ZP.wing = pair((g, s) => foil(g, s, [[0, .07, -.07, 0, .010], [.07, .085, -.09, .004, .008], [.15, .06, -.105, .004, .005], [.21, .005, -.10, 0, .003], [.235, -.045, -.08, 0, .001]], (i, b) => b ? (i % 2 ? '#1a3488' : B0) : B1, (i, b) => b ? '#5c7fc8' : B1));
    ZP.items = [make(g => { g.color('#3f86f5').push().move(0, .014, .0).box(.022, .022, .13).pop().color('#6ba6ff').push().move(0, .036, -.01).rotX(.16).box(.022, .018, .12).pop(); }), make(g => g.color('#2f6ff0').cyl(.045, .045, .02, 12).push().move(0, .0205, 0).color('#8fc0ff').disc(.030, 10).pop()), make(g => { g.color('#1f55d8').push().move(0, .035, 0).sphere(.035, 10, 7).pop(); }), make(g => g.color('#4a90ff').push().move(0, .008, -.08).rotX(PI / 2).leaf(.20, .055, .25, 5, .3).pop()), make(g => { g.color('#7db4ff').push().move(0, .028, 0).rotX(PI / 2).torus(.030, .011, 12, 6).pop(); }), make(g => { g.color('#5a7bf0').push().move(0, .02, 0).scale(1, .5, .8).blob(.05, .1, 3, 1).pop().color('#c7dbff').push().move(0, .037, 0).disc(.02, 7).pop(); })];
    const s = B.places && B.places.spots && B.places.spots.satin; const x = s ? s.x : A.bower.x, z = s ? s.z : A.bower.z + 2.2, yaw = s ? s.yaw : 0; Object.assign(Z, { x, z, yaw, y: gnd(x, z, 1e4), hx: x, hz: z, hyaw: yaw, h: 0, bp: -.42, BP: -.42, bpv: 0, hy: 0, HY: 0, hp: 0, HP: 0, hr: 0, HR: 0, jaw: 0, wl: 0, wr: 0, WL: 0, WR: 0, tail: -.1, tailv: 0, puff: 0, PF: 0, bob: 0, side: 1, has: -1, st: '' });
    Z.items = ZP.items.map((_, i) => { const a = yaw - 1.1 + i * .44, r = 1.15 + (i % 2) * .4; const px = x + sin(a) * r, pz = z + cos(a) * r; return { x: px, z: pz, yaw: i * 1.3, y: gnd(px, pz, 1e4), k: 1.35 }; }); Z.life = tidy(); wear(A.bower.x, A.bower.z, 4.2, .22); wear(x, z, 2.6, .22);                       // he keeps his court swept
  }
  /* what Satin does all day, as a list of small jobs. Each `yield` is one frame. Movement is in snaps: a bird is always either perfectly still or already there */
  const rest = function* (t) { while (t > 0) { t -= Z.dt; yield; } };
  const bound = function* (x, z, face, len = .34) { for (let i = 0; i < 24; i++) { const dx = x - Z.x, dz = z - Z.z, m = hypot(dx, dz); if (m < .06) break; Z.yaw += turn(Z.yaw, face === undefined || m > .5 ? atan2(dx, dz) : face) * .85; Z.HY = 0; const l = min(len, m), x0 = Z.x, z0 = Z.z, y0 = Z.y, x1 = x0 + dx / m * l, z1 = z0 + dz / m * l, y1 = gnd(x1, z1, Z.y + .4), T = .17; for (let t = 0; t < T; t += Z.dt) { const k = min(1, t / T); Z.x = lerp(x0, x1, k); Z.z = lerp(z0, z1, k); Z.y = lerp(y0, y1, k); Z.h = .11 * 4 * k * (1 - k); Z.BP = k < .5 ? -.62 : -.2; yield; } Z.x = x1; Z.z = z1; Z.y = y1; Z.h = 0; Z.BP = -.42; Z.tailv -= 5; yield* rest(rr(.03, .12)); } if (face !== undefined) Z.yaw += turn(Z.yaw, face); };
  const squint = function* (x, z, n = 3) { const a = atan2(x - Z.x, z - Z.z); for (let i = 0; i < n; i++) { Z.side = -Z.side; Z.HY = clamp(turn(Z.yaw, a) - Z.side * 1.15, -2.2, 2.2); Z.HP = .35; Z.HR = Z.side * .25; yield* rest(rr(.35, .8)); } Z.HR = 0; Z.HP = 0; Z.HY = 0; };
  const grab = function* (i) { const t = Z.items[i]; Z.yaw += turn(Z.yaw, atan2(t.x - Z.x, t.z - Z.z)); Z.HY = 0; yield* rest(.12); Z.BP = .62; Z.HP = .75; yield* rest(.16); if (Z.has < 0) { Z.has = i; } else { t.x = Z.x + sin(Z.yaw) * .32; t.z = Z.z + cos(Z.yaw) * .32; t.y = gnd(t.x, t.z, Z.y + .3); t.yaw = Z.yaw + rr(-.3, .3); Z.has = -1; } yield* rest(.1); Z.BP = -.42; Z.HP = 0; yield* rest(.15); };
  function* tidy() {
    for (;;) { Z.st = 'tidy'; Z.act = 'work'; const i = floor(R() * Z.items.length), t = Z.items[i], go = (p, s) => { const a = atan2(Z.x - p[0], Z.z - p[1]); return [p[0] + sin(a) * s, p[1] + cos(a) * s]; };
      let q = go([t.x, t.z], .32); yield* bound(q[0], q[1]); yield* squint(t.x, t.z, 2); yield* grab(i); yield* rest(.25);
      const a = Z.hyaw + rr(-1.5, 1.5), r = rr(1.0, 1.75), to = [Z.hx + sin(a) * r, Z.hz + cos(a) * r]; q = go(to, .32); yield* bound(q[0], q[1], atan2(to[0] - q[0], to[1] - q[1])); yield* grab(i);
      /* stand back. no. a bit to the left */
      for (let k = 0; k < 3; k++) { const b = Z.yaw; q = [Z.x - sin(b) * .5, Z.z - cos(b) * .5]; yield* bound(q[0], q[1], b); yield* squint(t.x, t.z, 3); if (R() < .35) break; q = go([t.x, t.z], .32); yield* bound(q[0], q[1]); yield* grab(i); const s = pick([-1, 1]) * .12; yield* bound(Z.x + cos(b) * s, Z.z - sin(b) * s, Z.yaw); yield* grab(i); }
      if (R() < .55) yield* dance(); else { Z.act = 'idle'; Z.HP = -.35; yield* rest(rr(.6, 1.2)); Z.HP = .9; Z.BP = -.1; yield* rest(rr(.8, 1.6)); Z.HP = 0; } }                                // looks at the sky. looks at the ground
  }
  function* dance() {
    Z.st = 'dance'; Z.act = 'dance'; const y = Z.hyaw; yield* bound(Z.hx, Z.hz, y); let i = floor(R() * Z.items.length); if (Z.has < 0) Z.has = i; Z.PF = 1; tell('satin', 'dance', Z);
    Z.BP = .28; Z.HP = -.5; yield* rest(.7);
    for (let k = 0; k < 7; k++) { if (k % 2) Z.WL = 1; else Z.WR = 1; Z.HY = (k % 2 ? 1 : -1) * .7; Z.h = .03; yield* rest(.10); Z.h = 0; yield* rest(.10); Z.WL = Z.WR = 0; yield* rest(k === 6 ? .5 : .13); }
    for (const s of [1, -1, -1, 1]) { yield* bound(Z.x + cos(y) * s * .55, Z.z - sin(y) * s * .55, y, .28); Z.WL = Z.WR = .8; Z.BP = .1; yield* rest(.16); Z.WL = Z.WR = 0; Z.BP = .3; yield* rest(.22); }
    for (let k = 0; k < 3; k++) { Z.BP = .55; Z.HP = -.7; Z.WL = Z.WR = 1; Z.tailv += 14; yield* rest(.22); Z.BP = -.5; Z.HP = .2; Z.WL = Z.WR = .15; yield* rest(.26); }
    Z.WL = Z.WR = 0; Z.PF = 0; Z.BP = -.42; Z.HP = 0; yield* rest(.9); Z.HY = 1.5; yield* rest(.5); Z.HY = -1.5; yield* rest(.6); Z.HY = 0;                                            // did anybody see that
    if (Z.has >= 0) { const t = Z.items[Z.has]; t.x = Z.x + sin(Z.yaw) * .3; t.z = Z.z + cos(Z.yaw) * .3; yield* grab(Z.has); }
  }
  function* mind() {                                                                            // Near is here. Do not take your eye off them. Either eye
    Z.st = 'mind'; Z.act = 'idle'; Z.WL = Z.WR = 0; Z.PF = 0; Z.h = 0; if (Z.has >= 0) { const t = Z.items[Z.has]; t.x = Z.x + sin(Z.yaw) * .3; t.z = Z.z + cos(Z.yaw) * .3; t.y = gnd(t.x, t.z, Z.y + .3); Z.has = -1; Z.BP = .5; yield* rest(.2); Z.BP = -.42; }
    for (;;) { const a = atan2(P.x - Z.x, P.z - Z.z), d = far2(Z.x, Z.z); Z.side = -Z.side; Z.yaw += turn(Z.yaw, a + Z.side * .75) * .9; Z.HY = clamp(turn(Z.yaw, a) - Z.side * 1.2 * -1, -2.3, 2.3); Z.HR = Z.side * .22; Z.HP = -.12; Z.tailv += 5; yield* rest(rr(.7, 1.9));
      if (d < 1.7) { Z.PF = 1; Z.WL = Z.WR = .55; yield* rest(.25); Z.WL = Z.WR = 0; const m = [Z.x - sin(a) * .5, Z.z - cos(a) * .5]; if (hypot(m[0] - Z.hx, m[1] - Z.hz) < 2.4) yield* bound(m[0], m[1], a); Z.PF = 0; } else if (R() < .3) { Z.HP = .5; yield* rest(.4); Z.HP = 0; }
      if (d > 7 || (P.mode === 'sit' && P.sat > 6)) return; }
  }
  function updateSatin(dt) {
    const d = far2(Z.x, Z.z), night = K.hour > 20.6 || K.hour < 5; Z.on = d < 90; if (!Z.on) return; Z.dt = dt; const face = Z.look || (Z.talking || Z.held ? [P.x, P.y + 1.2, P.z] : null);
    if (Z.held || Z.talking) { if (Z.st !== 'talk') { Z.st = 'talk'; Z.life = null; Z.t = 0; Z.h = 0; Z.WL = Z.WR = 0; Z.PF = 0; Z.has = -1; Z.act = 'talk'; } const a = atan2(face[0] - Z.x, face[2] - Z.z); Z.t -= dt; if (Z.t < 0) { Z.t = Z.talking ? rr(.35, 1.1) : rr(1, 2.6); Z.side = R() < .7 ? -Z.side : Z.side; Z.yaw += turn(Z.yaw, a - Z.side * .5); Z.HY = clamp(turn(Z.yaw, a) + Z.side * 1.05 * (R() < .75 ? 1 : 0), -2.2, 2.2); Z.HP = rr(-.35, .05); Z.HR = Z.side * rr(0, .35); Z.BP = rr(-.6, -.25); if (Z.talking && R() < .3) { Z.WL = Z.WR = .5; } else Z.WL = Z.WR = 0; if (R() < .4) Z.tailv += 8; } }
    else { if (Z.st === 'talk') Z.life = mind(); else if (d < 5 && Z.st !== 'mind' && !(P.mode === 'sit' && P.sat > 6)) Z.life = mind(); if (night && Z.st !== 'mind') { Z.HP = .6; Z.HY = 2.2; Z.BP = -.2; Z.h = 0; Z.act = 'sleep'; Z.st = 'sleep'; Z.life = null; } else if (!Z.life || Z.life.next().done) Z.life = tidy(); }
    const jw = Z.talking ? max(0, .5 * sin(B.t * 17) + .35 * sin(B.t * 11.3) + .1) : 0; Z.jaw = damp(Z.jaw, jw, 30, dt); Z.hy = damp(Z.hy, Z.HY, 30, dt); Z.hp = damp(Z.hp, Z.HP, 28, dt); Z.hr = damp(Z.hr, Z.HR, 24, dt); Z.bpv += ((Z.BP - Z.bp) * 420 - Z.bpv * 26) * dt; Z.bp += Z.bpv * dt; Z.wl = damp(Z.wl, Z.WL, 34, dt); Z.wr = damp(Z.wr, Z.WR, 34, dt); Z.puff = damp(Z.puff, Z.PF, 9, dt); Z.tailv += ((-.05 - Z.tail) * 200 - Z.tailv * 13) * dt; Z.tail += Z.tailv * dt;
  }
  const SZ = 1.55;
  function stampSatin(b, own) {
    const s = SZ; if (own) at(org[0], org[1], org[2], 0, s); else at(b.x, b.y + b.h, b.z, b.yaw, s); const t = b.h > .02 ? .03 : 0; for (const q of [1, -1]) leg(q * .042, .125, -.012, q * .048, 0, .026 - t, .040, .0085, .062, INK.shank);
    mv(0, .185, 0); rx(b.bp); push(); const p = 1 + b.puff * .16; sc(p, p, 1 + b.puff * .05); stamp(ZP.body); pop();
    push(); mv(0, .015, -.165); rx(b.tail + b.puff * .5); stamp(ZP.tail); pop();
    for (const q of [0, 1]) { const w = q ? b.wr : b.wl, k = q ? -1 : 1; if (w < .12) stamp(ZP.fold[q]); else { push(); mv(k * .072, .050, .045); ry(k * (.9 - w * .8)); rz(k * (-1.1 + w * 1.55)); stamp(ZP.wing[q]); pop(); } }
    mv(0, .072, .150); rx(-b.bp + b.hp); ry(b.hy); rz(b.hr); mv(0, .052, .014); stamp(ZP.head); push(); mv(0, -.018, .064); rx(.10 + b.jaw * .55); stamp(ZP.jaw); pop(); if (!own) spot(0, .01, .05, b.face); if (b.has >= 0) { mv(0, -.015, .135); ry(PI / 2); mv(0, -.02, 0); stamp(ZP.items[b.has]); }
  }
  function drawSatin() { if (!Z.on) return; if (seen(Z.x, Z.y, Z.z, 1, 85)) stampSatin(Z); if (far2(Z.hx, Z.hz) < 60) Z.items.forEach((t, i) => { if (i === Z.has) return; at(t.x, t.y, t.z, t.yaw, t.k); stamp(ZP.items[i]); }); }

  /* ======== Tuesday, a blue-tongue lizard ======== */
  const Y = F.tuesday = { kind: 'tuesday', x: A.lizard.x, y: 0, z: A.lizard.z, yaw: 0, act: 'idle', talking: 0, look: null, held: false, face: [0, 0, 0] }, YP = {};
  function buildTuesday() {
    const BASE = '#93add9', BAND = '#3c5ca4', BEL = '#d5e3f5', TOP = '#7d9acd', N = B.noise;
    const coat = (z, a, k) => { const d = deg(a); return d > 118 ? BEL : k & 1 ? (d > 96 ? BASE : BAND) : d < 30 ? TOP : BASE; };
    /* rings come in pairs so that each band has a clean front and back edge */
    const banded = (g, prof, zs, seg, k0) => { const q = z => { let i = 0; while (i < prof.length - 2 && prof[i+1][0] < z) i++; const a = prof[i], b = prof[i+1], t = smooth(a[0], b[0], z); return [z, ...[1, 2, 3, 4].map(k => lerp(a[k], b[k], t))]; }; return loft(g, zs.map(q), seg, (z, a, i, j) => coat(z, a, i + k0), (z, a) => a); };
    const wavy = (g, zs, amp) => { for (let i = 0; i < g.P.length; i += 3) { const x = g.P[i], y = g.P[i+1], z = g.P[i+2]; if (z > zs[0] + .01 && z < zs[1] - .01) g.P[i+2] = z + amp * sin(atan2(x, y) * 5 + z * 90) - amp * 1.6 * abs(x) * 7; } return g; };
    YP.body = make(g => wavy(banded(g, [[-.31, 0, .050, .044, .038], [-.24, 0, .080, .062, .050], [-.14, 0, .114, .078, .060], [-.03, 0, .132, .084, .064], [.09, 0, .126, .080, .062], [.19, .004, .098, .070, .056], [.26, .010, .072, .060, .050], [.33, .015, .056, .046, .044]], [-.31, -.275, -.235, -.20, -.155, -.12, -.075, -.04, .005, .04, .085, .12, .16, .195, .235, .265, .30, .33], 18, 0), [-.31, .33], .007));
    const tailseg = (r0, r1, l, k) => make(g => banded(g, [[-l, -.004, r1, r1 * .82, r1 * .75], [0, 0, r0, r0 * .86, r0 * .78], [.03, 0, r0 * .85, r0 * .66, r0 * .6]], [-l, -l * .68, -l * .36, 0, .03], 12, k)); YP.tail = [tailseg(.058, .046, .13, 1), tailseg(.047, .031, .13, 1), make(g => banded(g, [[-.18, -.006, 0, 0, 0], [-.10, -.003, .014, .012, .010], [0, 0, .032, .026, .024], [.03, 0, .024, .02, .02]], [-.18, -.13, -.09, -.045, 0, .03], 10, 1))];
    YP.head = make(g => { loft(g, [[-.06, 0, .056, .046, .012], [-.02, .002, .076, .056, .012], [.03, .004, .090, .060, .010], [.075, .003, .080, .055, .009], [.115, -.002, .058, .042, .008], [.150, -.007, .040, .030, .007], [.180, -.011, .024, .019, .006], [.194, -.013, 0, 0, 0]], 18, (z, a, i) => { const d = deg(a); return d > 58 && d < 84 && i < 5 ? '#1f3c8c' : d < 58 ? (i === 3 || i === 1 || i === 5 && d < 40 ? '#7a98cf' : '#8facdc') : d > 96 ? '#b7cbec' : '#a9c0e8'; });
      for (const s of [1, -1]) { g.color('#a9c2ea').push().move(s * .0665, .029, .074).rotY(s * 1.2).scale(1, .82, .5).sphere(.0225, 12, 5).pop(); g.color('#071040').push().move(s * .0715, .029, .0765).rotY(s * 1.2).scale(1, .9, .5).sphere(.0165, 12, 5).pop(); g.color('#ffffff', .8).push().move(s * .0795, .035, .0815).sphere(.0040, 5, 3).pop(); g.color('#1f3c8c').push().move(s * .0165, .002, .171).sphere(.0045, 5, 3).pop(); g.color('#1a3480').push().move(s * .078, .006, -.022).rotY(s * 1.4).scale(1, 1.4, .16).sphere(.011, 7, 4).pop(); } });
    YP.lid = pair((g, s) => g.color('#7f9dd2').push().move(0, -.0185, 0).rotY(s * 1.2).scale(1.16, 1, .86).sphere(.0212, 10, 6).pop());
    YP.jaw = make(g => { loft(g, [[-.06, 0, .052, .006, .034], [-.02, 0, .073, .006, .038], [.03, 0, .086, .006, .034], [.075, 0, .076, .006, .027], [.115, 0, .055, .006, .020], [.150, 0, .037, .005, .014], [.176, 0, .020, .003, .009], [.186, 0, 0, 0, 0]], 16, (z, a) => deg(a) < 88 ? '#3f5fd8' : BEL); });
    /* the tongue. it is the only thing Tuesday is proud of */
    YP.tongue = make(g => { const n = 9, w = t => (.020 + .013 * sin(min(1, t * 1.15) * PI * .62)) * sqrt(max(0, 1 - max(0, (t - .74) / .27) ** 2)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, za = a * .15, zb = b * .15, wa = w(a), wb = w(b), y = t => .006 * sin(t * PI) - .030 * t * t; g.color(i % 2 ? '#1f5cff' : '#2c6aff', .42).quad([-wa, y(a), za], [wa, y(a), za], [wb, y(b), zb], [-wb, y(b), zb]); g.color('#1747d8', .3).quad([-wb, y(b) - .008, zb], [wb, y(b) - .008, zb], [wa, y(a) - .008, za], [-wa, y(a) - .008, za]); for (const s of [1, -1]) s > 0 ? g.quad([wa, y(a) - .008, za], [wb, y(b) - .008, zb], [wb, y(b), zb], [wa, y(a), za]) : g.quad([-wa, y(a), za], [-wb, y(b), zb], [-wb, y(b) - .008, zb], [-wa, y(a) - .008, za]); } });
    const s = B.places && B.places.spots && B.places.spots.tuesday; Object.assign(Y, { hx: s ? s.x : A.lizard.x, hz: s ? s.z : A.lizard.z, yaw: s ? s.yaw : .5, day: -1, hy: 0, HY: 0, hp: 0, HP: 0, hr: 0, br: 0, bt: 5, bl: 0, tg: 0, tt: 7, tk: 0, tw: 0, jaw: 0, gape: 0, flat: 0, wag: 0, ht: 2 }); Y.hyaw = Y.yaw;
    B.on('land', e => { if (e && e.v > 11 && Y.on && far2(Y.x, Y.z) < 8) { Y.gape = 2.8; tell('tuesday', 'gape', Y); } });
  }
  function updateTuesday(dt) {
    const d = far2(Y.x, Y.z); Y.on = d < 80; if (!Y.on) return; if (Y.day !== B.s.day) { Y.day = B.s.day; const k = ((B.s.day - 1) % 14) * .04; Y.x = Y.hx + sin(Y.hyaw) * (k - .2); Y.z = Y.hz + cos(Y.hyaw) * (k - .2); Y.y = gnd(Y.x, Y.z, 1e4); }                                  // four centimetres a day. on the fifteenth, back to the start, and nobody saw
    const night = K.hour > 20.4 || K.hour < 5.6, awake = !night || d < 5 || Y.talking || Y.held, face = Y.look || (d < 9 && awake ? [P.x, P.y + (P.mode === 'sit' ? .7 : 1.25), P.z] : null); Y.act = Y.talking ? 'talk' : awake ? 'idle' : 'sleep';
    if (face) { const dx = face[0] - Y.x, dz = face[2] - Y.z; Y.HY = clamp(turn(Y.yaw, atan2(dx, dz)), -1.05, 1.05); Y.HP = clamp(-atan2(face[1] - Y.y - .25, hypot(dx, dz)) * .8, -.6, .2); } else { Y.ht -= dt; if (Y.ht < 0) { Y.ht = rr(5, 13); Y.HY = rr(-.6, .6); Y.HP = rr(-.22, .02); } if (!awake) { Y.HP = .10; } }
    const q = Y.talking ? 3.2 : .9; Y.hy = damp(Y.hy, Y.HY, q, dt); Y.hp = damp(Y.hp, Y.HP + (Y.talking ? .05 * sin(B.t * 2.3) : 0), q, dt); Y.hr = damp(Y.hr, face ? .10 * sin(B.t * .4) : 0, 1, dt); Y.br += dt * (Y.gape > 0 ? 5 : 1.5);
    /* the slowest blink on the island */
    Y.bt -= dt; if (Y.bt < 0) { Y.bt = rr(5, 10); Y.bk = 1.7; } Y.bk = max(0, (Y.bk || 0) - dt); Y.bl = damp(Y.bl, !awake ? 1 : Y.bk > .55 ? 1 : .12, 5, dt);
    Y.tt -= dt; if (Y.tt < 0 && !Y.talking) { Y.tt = rr(8, 15); Y.tk = 1.9; } Y.tk = max(0, Y.tk - dt); Y.gape = max(0, Y.gape - dt); const out = Y.gape > 0 ? 1 : awake && Y.tk > .5 ? 1 : 0; Y.tg = damp(Y.tg, out, out ? 7 : 4.5, dt); Y.tw += dt;
    Y.jaw = damp(Y.jaw, Y.gape > 0 ? .62 : max(Y.talking ? max(0, .16 * sin(B.t * 7.5) + .10 * sin(B.t * 4.7)) : 0, Y.tg > .08 ? .16 : 0), 12, dt); Y.flat = damp(Y.flat, Y.gape > 0 ? 1 : awake ? .12 : .4, 4, dt); Y.wag = damp(Y.wag, sin(B.t * .21) * .35, .8, dt);
  }
  const YZ = 1.45;
  function stampTuesday(b, own) {
    if (own) at(org[0], org[1], org[2], 0, YZ); else at(b.x, b.y, b.z, b.yaw, YZ); const br = sin(b.br) * .022, w = 1 + b.flat * .22 + br, up = .064 - b.flat * .012;
    for (const [z, s, a] of [[.17, 1, .5], [.17, -1, .2], [-.19, 1, -.6], [-.19, -1, -.3]]) { const x = z > 0 ? .085 : .080; T[0]=s*x*.6; T[1]=up-.004; T[2]=z; T[3]=s*(x+.040)*w; T[4]=up-.012; T[5]=z+a*.05; T[6]=s*(x+.072)*w; T[7]=.014; T[8]=z+a*.05+.036; limb(3, .033, .015, INK.skin, 6); const fx = T[6], fz = T[8]; for (const t of [-.7, 0, .7]) { T[0]=fx; T[1]=.012; T[2]=fz-.005; T[3]=fx+s*.014+sin(t)*.032; T[4]=.004; T[5]=fz+cos(t)*.038; limb(2, .010, .004, INK.skin); } }
    mv(0, up, 0); push(); sc(w, 1 - b.flat * .18 + br * .8, 1); stamp(YP.body); pop(); push(); mv(0, -.004, -.29); for (let i = 0; i < 3; i++) { ry(b.wag * (.5 + i * .35)); rx(i ? .015 : -.045); stamp(YP.tail[i]); mv(0, 0, -(i === 0 ? .125 : .125)); } pop();
    mv(0, .020, .285); ry(b.hy * .35); rx(b.hp * .5 - .02); mv(0, .004, .02); ry(b.hy * .65); rx(b.hp * .5); rz(b.hr); push(); rx(-b.jaw * .35); stamp(YP.head); if (!own) spot(0, .02, .1, b.face); for (const s of [0, 1]) { const q = s ? -1 : 1; push(); mv(q * .0690, .0485, .0752); sc(1, max(.38, b.bl), 1); stamp(YP.lid[s]); pop(); } pop(); push(); rx(b.jaw * .65); mv(0, -.004, 0); stamp(YP.jaw); if (b.tg > .04) { mv(.0, .012, .075 + b.tg * .062); ry(.10 * sin(b.tw * 3) * b.tg); rx(-.05 + .16 * sin(b.tw * 4.2) * b.tg); sc(.75 + .25 * b.tg, 1, .25 + .75 * b.tg); stamp(YP.tongue); } pop();
  }
  /* for the guidebook: a still likeness, made once */
  const likeness = (b, fn, pose) => { let m = null; b.draw = () => { if (!m) { const keep = Q, o3 = [...org]; Q = press(4200, {}); org[0] = org[1] = org[2] = 0; fn(Object.assign({}, b, pose), true); m = Q.send(1); Q = keep; for (let i = 0; i < 3; i++) org[i] = o3[i]; } B.draw(m, B.m4.trs(b.x, b.y, b.z, b.yaw)); }; };

  F.init = () => {
    track(); buildWhale(); W.s = hitherAt - 300; pose(); L.platform(plat); B.updrafts.push(W.wake = { x: W.x, z: W.z, r: 30, y0: 0, y1: 0, v: 0, whale: true });
    M = press(18000, { id: .31 }); SL = press(5200, { id: .37, mode: 1, shadow: false }); GL = press(12000, { id: .43, shadow: false }); Q = M;
    buildWrens(); buildPenguins(); buildBirds(); buildHerons(); buildSea(); buildButterflies(); buildSatin(); buildTuesday(); worn();
    likeness(Z, stampSatin, { h: 0, bp: -.42, hy: .9, hp: -.05, hr: .2, jaw: 0, wl: 0, wr: 0, tail: -.05, puff: 0, has: 0 }); likeness(Y, stampTuesday, { hy: .5, hp: -.1, hr: 0, br: 0, flat: .1, wag: .3, bl: .12, jaw: .16, tg: 1, tw: 0 });
  };
  F.update = dt => { updateWhale(dt); updateWrens(dt); updatePenguins(dt); updateBirds(dt); updateHerons(dt); updateSea(dt); updateButterflies(dt); updateSatin(dt); updateTuesday(dt); };
  F.draw = () => {
    const e = B.view ? B.view.eye : C.eye, a = B.view ? B.view.at : C.at; let l = 0; for (let i = 0; i < 3; i++) { eye[i] = e[i]; org[i] = Math.round(e[i]); fwd[i] = a[i] - e[i]; l += fwd[i] ** 2; } l = sqrt(l) || 1; for (let i = 0; i < 3; i++) fwd[i] /= l;
    drawWhale(B.dt); drawMist(B.dt); Q = M; drawSatin(); if (Y.on && seen(Y.x, Y.y, Y.z, 1, 75)) stampTuesday(Y); drawPenguins(); drawWrens(); drawHerons(); drawBirds(); drawSea(); drawButterflies(); M.print(); SL.print(); GL.print();
  };
  F.zoo = { wrens, penguins: pen, birds: flock, herons, shoals, sea, crabs: army, lamps, butterflies: wings, parts: { WP, PP, FP, HP, SP, BP, ZP, YP } };   // everybody, for testing and for anyone who needs to find one
  F.presses = () => ({ plain: M.most, slant: SL.most, lanterns: GL.most, whale: W.tris });
})();
