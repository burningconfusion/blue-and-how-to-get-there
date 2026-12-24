/* The people. Near, and everybody Near meets.

   Each person is one skin over a skeleton, bent here (not on the card) every frame, so elbows are soft, cloth hangs, and a
   whole person is a handful of draws close to and a single draw from far off. Coats, skirts, scarves and wings are sheets of points
   moved by springs. Feet are planted in the world and stay there until they are lifted, so they cannot slide.

   B.actors.make(kind, {seed}) -> an actor     B.actors.people[id]     B.actors.near     B.actors.smaltGrey 0..1 */
(() => {
  const { sin, cos, abs, min, max, sqrt, hypot, PI, atan2, exp, sign, pow, floor, round } = Math, TAU = PI * 2, clamp = B.clamp, S = B.smooth, lerp = B.lerp, damp = B.damp;
  const A = B.actors = { drawsPlayer: true, smaltGrey: .15, people: {}, all: [], near: null };

  /* ---- bones: 3x4 matrices in one long array (x axis, y axis, z axis, place) ---- */
  const [HIPS, CHEST, NECK, HEAD, UL, FL, HL, UR, FR, HR, TL, SL, OL, TR, SR, OR, EL, ER, IL, IR, BL, BR, MO, HAIR, HOOD, PROP, PRO2, EXTRA, NB] = Array.from({ length: 29 }, (_, i) => i);
  function joint(o, i, p, q, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {          // bone i of o hangs from bone q of p, at x,y,z, turned
    i *= 12; q *= 12; const cy = cos(ry), Sy = sin(ry), cx = cos(rx), Sx = sin(rx), cz = cos(rz), Sz = sin(rz);
    const a0 = (cy*cz + Sy*Sx*Sz)*sx, a1 = cx*Sz*sx, a2 = (-Sy*cz + cy*Sx*Sz)*sx, b0 = (-cy*Sz + Sy*Sx*cz)*sy, b1 = cx*cz*sy, b2 = (Sy*Sz + cy*Sx*cz)*sy, c0 = Sy*cx*sz, c1 = -Sx*sz, c2 = cy*cx*sz;
    for (let r = 0; r < 3; r++) { const X = p[q+r], Y = p[q+3+r], Z = p[q+6+r]; o[i+r] = X*a0 + Y*a1 + Z*a2; o[i+3+r] = X*b0 + Y*b1 + Z*b2; o[i+6+r] = X*c0 + Y*c1 + Z*c2; o[i+9+r] = X*x + Y*y + Z*z + p[q+9+r]; }
  }
  const at = (W, i, x, y, z, o = [0, 0, 0]) => { i *= 12; for (let r = 0; r < 3; r++) o[r] = W[i+r]*x + W[i+3+r]*y + W[i+6+r]*z + W[i+9+r]; return o; };
  const dir = (W, i, x, y, z, o = [0, 0, 0]) => { i *= 12; for (let r = 0; r < 3; r++) o[r] = W[i+r]*x + W[i+3+r]*y + W[i+6+r]*z; return o; };
  const undir = (W, i, x, y, z, o = [0, 0, 0]) => { i *= 12; for (let r = 0; r < 3; r++) o[r] = W[i+r*3]*x + W[i+r*3+1]*y + W[i+r*3+2]*z; return o; };
  function stick(W, i, ax, ay, az, bx, by, bz, px, py, pz, front) {                               // a limb from a down to b, its front turned to (or from) p
    let yx = ax-bx, yy = ay-by, yz = az-bz, l = 1 / (hypot(yx, yy, yz) || 1); yx *= l; yy *= l; yz *= l;
    let zx = px*front, zy = py*front, zz = pz*front; const k = zx*yx + zy*yy + zz*yz; zx -= yx*k; zy -= yy*k; zz -= yz*k; l = hypot(zx, zy, zz); if (l < 1e-4) { zx = 0; zy = -yz; zz = yy; l = hypot(zy, zz) || 1; } zx /= l; zy /= l; zz /= l;
    i *= 12; W[i] = yy*zz - yz*zy; W[i+1] = yz*zx - yx*zz; W[i+2] = yx*zy - yy*zx; W[i+3] = yx; W[i+4] = yy; W[i+5] = yz; W[i+6] = zx; W[i+7] = zy; W[i+8] = zz; W[i+9] = ax; W[i+10] = ay; W[i+11] = az;
  }
  const END = [0, 0, 0];
  function limb(W, u, f, s, t, l1, l2, px, py, pz, front) {                                       // two bones reaching from s for t, the joint pushed towards p. END is where it got to
    let dx = t[0]-s[0], dy = t[1]-s[1], dz = t[2]-s[2], D = hypot(dx, dy, dz) || 1e-4; const most = l1 + l2, k = D / most; dx /= D; dy /= D; dz /= D;
    if (k > .94) D = most * (.94 + .055 * (1 - exp(-(k - .94) / .055))); D = max(D, abs(l1 - l2) + .02);     // ease into full stretch so knees do not snap
    let q = px*dx + py*dy + pz*dz, ax = px-dx*q, ay = py-dy*q, az = pz-dz*q, l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    const a = (l1*l1 - l2*l2 + D*D) / (2*D), h = sqrt(max(0, l1*l1 - a*a)), ex = s[0]+dx*a+ax*h, ey = s[1]+dy*a+ay*h, ez = s[2]+dz*a+az*h;
    END[0] = s[0]+dx*D; END[1] = s[1]+dy*D; END[2] = s[2]+dz*D; stick(W, u, s[0], s[1], s[2], ex, ey, ez, ax, ay, az, front); stick(W, f, ex, ey, ez, END[0], END[1], END[2], ax, ay, az, front);
  }

  /* ---- the skin: shapes made in a standing pose, each point tied to one to three bones ---- */
  class Skin {
    constructor() { this.R = []; this.M = []; this.J = []; this.Wt = []; this.I = []; this.C = []; this.groups = []; this.map = new Map(); this.piv = Array.from({ length: NB }, () => [0, 0, 0]); this.grids = []; }
    group(name, o = {}) { const p = this.groups[this.groups.length - 1]; if (p) p.n = this.I.length - p.from; this.groups.push({ name, o, from: this.I.length, n: 0 }); return this; }
    part(on, make) {                                                                              // on: a bone, or (x,y,z) => bone or [bone,weight, bone,weight, ...]
      const g = B.geo(); make(g); const P = g.P, N = g.N, n = P.length / 3;
      for (let i = 0; i < n; i++) { const x = P[i*3], y = P[i*3+1], z = P[i*3+2], w = typeof on === 'function' ? on(x, y, z) : on;
        const key = round(x*3000) + ',' + round(y*3000) + ',' + round(z*3000) + ',' + round(N[i*4]*20) + ',' + round(N[i*4+1]*20) + ',' + round(N[i*4+2]*20) + (typeof w === 'number' ? ':' + w : '|' + w[0]); let k = this.map.get(key);
        if (k === undefined) { k = this.R.length / 3; this.map.set(key, k); this.R.push(x, y, z); this.M.push(N[i*4], N[i*4+1], N[i*4+2]); const q = typeof w === 'number' ? [w, 1] : w; for (let j = 0; j < 3; j++) { this.J.push(q[j*2] || 0); this.Wt.push(q[j*2+1] || 0); } }
        this.I.push(k); for (let j = 0; j < 4; j++) this.C.push(g.C[i*4+j]); }
      return this;
    }
    /* a sheet of (nu+1) x (nv+1) points that something else moves every frame. inner: colour of the back, if it has one */
    grid(nu, nv, col, { wrap = false, inner = null, glow = 0 } = {}) {
      const mk = () => { const a = this.R.length / 3; for (let i = 0; i < (nu+1)*(nv+1); i++) { this.R.push(0, 0, 0); this.M.push(0, 1, 0); this.J.push(0, 0, 0); this.Wt.push(0, 0, 0); } return a; };
      const face = (a, col, back) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = a + j*(nu+1) + i, q = [k, k+1, k+nu+2, k, k+nu+2, k+nu+1], h = col(i, j); if (!h) continue; const c = B.rgb(h); if (back) q.reverse(); for (const v of q) { this.I.push(v); this.C.push(c[0], c[1], c[2], glow); } } };
      const g = { nu, nv, wrap, a: mk(), b: -1 }; face(g.a, col, false); if (inner) { g.b = mk(); face(g.b, typeof inner === 'function' ? inner : () => inner, true); } this.grids.push(g); return g;
    }
    done() {
      const gl = B.gl.gl, p = this.groups[this.groups.length - 1]; p.n = this.I.length - p.from; const n = this.n = this.R.length / 3, m = this.m = this.I.length; this.map = null;
      this.R = Float32Array.from(this.R); this.M = Float32Array.from(this.M); this.J = Uint8Array.from(this.J); this.Wt = Float32Array.from(this.Wt); this.I = Uint16Array.from(this.I); this.free = new Uint8Array(n); for (const g of this.grids) for (const a of [g.a, g.b]) if (a >= 0) this.free.fill(1, a, a + (g.nu+1)*(g.nv+1));
      this.X = new Float32Array(n * 3); this.Q = new Float32Array(n * 3); this.q = new Int32Array(n); this.buf = new ArrayBuffer(m * 16); this.f = new Float32Array(this.buf); this.i = new Int32Array(this.buf);
      this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, m * 16, gl.DYNAMIC_DRAW); this.cb = gl.createBuffer(); this.ink();
      const mk = (from, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, from*16); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, from*16 + 12); gl.bindBuffer(gl.ARRAY_BUFFER, this.cb); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 4, from*4); gl.bindVertexArray(null); return { vao: v, n, r: 2.4, top: 2 }; };
      for (const g of this.groups) g.mesh = mk(g.from, g.n); this.whole = mk(0, m); return this;
    }
    ink(fn) { const gl = B.gl.gl, c = new Uint8ClampedArray(this.C.length); for (let i = 0; i < c.length; i += 4) { let q = [this.C[i], this.C[i+1], this.C[i+2]]; if (fn) q = fn(q, this.R[this.I[i/4]*3 + 1]); c[i] = q[0]*255; c[i+1] = q[1]*255; c[i+2] = q[2]*255; c[i+3] = this.C[i+3]*255; } gl.bindBuffer(gl.ARRAY_BUFFER, this.cb); gl.bufferData(gl.ARRAY_BUFFER, c, gl.DYNAMIC_DRAW); }
    /* bend everything to the bones W */
    bend(W) {
      const K = this.K || (this.K = new Float32Array(NB * 12)); for (let b = 0; b < NB; b++) { const i = b*12, p = this.piv[b]; for (let r = 0; r < 9; r++) K[i+r] = W[i+r]; for (let r = 0; r < 3; r++) K[i+9+r] = W[i+9+r] - W[i+r]*p[0] - W[i+3+r]*p[1] - W[i+6+r]*p[2]; }
      const { R, M, J, Wt, X, Q, free, n } = this;
      for (let v = 0; v < n; v++) { if (free[v]) continue; const o = v*3, x = R[o], y = R[o+1], z = R[o+2], a = M[o], b = M[o+1], c = M[o+2]; let X0 = 0, Y0 = 0, Z0 = 0, A0 = 0, B0 = 0, C0 = 0;
        for (let j = 0; j < 3; j++) { const w = Wt[o+j]; if (!w) break; const k = J[o+j]*12; X0 += w*(K[k]*x + K[k+3]*y + K[k+6]*z + K[k+9]); Y0 += w*(K[k+1]*x + K[k+4]*y + K[k+7]*z + K[k+10]); Z0 += w*(K[k+2]*x + K[k+5]*y + K[k+8]*z + K[k+11]); A0 += w*(K[k]*a + K[k+3]*b + K[k+6]*c); B0 += w*(K[k+1]*a + K[k+4]*b + K[k+7]*c); C0 += w*(K[k+2]*a + K[k+5]*b + K[k+8]*c); }
        const l = 1 / (sqrt(A0*A0 + B0*B0 + C0*C0) || 1); X[o] = X0; X[o+1] = Y0; X[o+2] = Z0; Q[o] = A0*l; Q[o+1] = B0*l; Q[o+2] = C0*l; }
    }
    /* the way a sheet faces, once its points are placed; thick: how far in the lining sits */
    face(g, thick = .008) {
      const { X, Q } = this, w = g.nu + 1;
      for (let j = 0; j <= g.nv; j++) for (let i = 0; i <= g.nu; i++) { const k = (g.a + j*w + i)*3, l = (g.a + j*w + (i > 0 ? i-1 : g.wrap ? g.nu-1 : 0))*3, r = (g.a + j*w + (i < g.nu ? i+1 : g.wrap ? 1 : g.nu))*3, d = (g.a + max(0, j-1)*w + i)*3, u = (g.a + min(g.nv, j+1)*w + i)*3;
        const ax = X[r]-X[l], ay = X[r+1]-X[l+1], az = X[r+2]-X[l+2], bx = X[u]-X[d], by = X[u+1]-X[d+1], bz = X[u+2]-X[d+2]; let x = ay*bz-az*by, y = az*bx-ax*bz, z = ax*by-ay*bx; const q = hypot(x, y, z); if (q < 1e-9) { x = 0; y = 1; z = 0; } else { x /= q; y /= q; z /= q; } Q[k] = x; Q[k+1] = y; Q[k+2] = z;
        if (g.b >= 0) { const b = (g.b + j*w + i)*3; X[b] = X[k]-x*thick; X[b+1] = X[k+1]-y*thick; X[b+2] = X[k+2]-z*thick; Q[b] = -x; Q[b+1] = -y; Q[b+2] = -z; } }
    }
    send() {
      const { X, Q, q, I, f, i: u, n, m } = this, gl = B.gl.gl; for (let v = 0, o = 0; v < n; v++, o += 3) q[v] = (Q[o]*127 & 255) | (Q[o+1]*127 & 255) << 8 | (Q[o+2]*127 & 255) << 16;
      for (let c = 0, o = 0; c < m; c++, o += 4) { const v = I[c], k = v*3; f[o] = X[k]; f[o+1] = X[k+1]; f[o+2] = X[k+2]; u[o+3] = q[v]; }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf);
    }
  }

  /* ---- drawing with surfaces ---- */
  /* f(u,v,i,j) => point, u goes round (anticlockwise seen from above, 0 = front), v goes up. col(i,j) => colour */
  function surf(g, f, nu, nv, col, { wrap = true, flip = false, glow = 0 } = {}) {
    const p = [], n = [], w = nu + 1, c = typeof col === 'function' ? col : () => col, same = (a, b) => abs(a[0]-b[0]) + abs(a[1]-b[1]) + abs(a[2]-b[2]) < 1e-5; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(f(i/nu, j/nv, i, j));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const h = p[j*w+i], l = p[j*w + (i > 0 ? i-1 : wrap ? nu-1 : 0)], r = p[j*w + (i < nu ? i+1 : wrap ? 1 : nu)]; let d = j > 0 ? p[(j-1)*w+i] : h, u = j < nv ? p[(j+1)*w+i] : h; if (same(d, h)) d = h; if (same(u, h)) u = h;     // two rings in the same place make a crease
      const a = [r[0]-l[0], r[1]-l[1], r[2]-l[2]], b = [u[0]-d[0], u[1]-d[1], u[2]-d[2]]; let x = a[1]*b[2]-a[2]*b[1], y = a[2]*b[0]-a[0]*b[2], z = a[0]*b[1]-a[1]*b[0]; const q = (flip ? -1 : 1) / (hypot(x, y, z) || 1); n.push([x*q, y*q, z*q]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j*w+i, b = a+1, d = a+w, e = d+1; const k = c(i, j); if (!k) continue; g.color(k, glow); if (flip) g.tri(p[a], p[e], p[b], n[a], n[e], n[b]).tri(p[a], p[d], p[e], n[a], n[d], n[e]); else g.tri(p[a], p[b], p[e], n[a], n[b], n[e]).tri(p[a], p[e], p[d], n[a], n[e], n[d]); }
  }
  const sp = (s, p) => sign(s) * pow(abs(s), p);
  /* rings: [y, rx, rz, x=0, z=0, power=2] from bottom to top. power over 2 is boxier */
  const ringAt = (r, a) => { const s = sin(a), c = cos(a), p = 2 / (r[5] || 2); return [(r[3]||0) + r[1]*(p === 1 ? s : sp(s, p)), r[0], (r[4]||0) + r[2]*(p === 1 ? c : sp(c, p))]; };
  const loft = (g, rings, seg, col, o) => surf(g, (u, v, i, j) => ringAt(rings[j], u*TAU), seg, rings.length - 1, typeof col === 'function' ? (i, j) => col(i, j, rings[j][0]) : col, o);
  const lid = (y, z = 0, x = 0) => [y, .002, .002, x, z];
  const tw = (a, b, x) => S(a, b, x);
  /* spikes, moustaches, locks of hair: a tapering tube through points */
  const lock = (g, pts, r, col, seg = 5, tip = .1) => { g.color(col); g.tube(pts, t => r * max(tip, 1 - pow(t, 1.6)), seg); };

  /* ---- faces ---- */
  /* a head: chin height y, width w and depth d (half sizes), height h. jaw: how full the chin is */
  function skull({ y, h, w, d, z = 0, jaw = 1, cheek = 1 }) {
    const T = [[0,.30*jaw,.30],[.05,.52*jaw,.55],[.16,.76*(jaw*.5+.5),.80],[.32,.93*cheek,.93],[.5,1,1],[.66,1,1],[.80,.89,.91],[.91,.66,.69],[.98,.32,.34],[1,.01,.01]];
    const rings = T.map(([t, a, b]) => [y + h*t, w*a, d*b, 0, z + d*.10*(1 - t)]);
    const ring = Y => { let i = 0; while (i < rings.length - 2 && rings[i+1][0] < Y) i++; const a = rings[i], b = rings[i+1], t = clamp((Y - a[0]) / (b[0] - a[0])); return [Y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), 0, lerp(a[4], b[4], t)]; };
    const front = (x, Y) => { const r = ring(Y); return [x, Y, r[4] + r[2] * sqrt(max(.02, 1 - (x/r[1])**2))]; };
    return { rings, ring, front, y, h, w, d, z };
  }
  /* something printed flat on the face: a polygon of [dx,dy] about cx,cy, floating a hair above the skin */
  function decal(g, k, cx, cy, pts, col, up = .003, glow = 0) {
    g.color(col, glow); const q = (x, y) => { const e = .004, a = k.front(x, y), b = k.front(x+e, y), c = k.front(x, y+e); let n = [-(b[2]-a[2])/e, -(c[2]-a[2])/e, 1]; const l = hypot(...n); n = n.map(v => v/l); return [[a[0]+n[0]*up, a[1]+n[1]*up, a[2]+n[2]*up], n]; };
    const o = q(cx, cy), r = pts.map(p => q(cx+p[0], cy+p[1])); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i+1) % r.length]; g.tri(o[0], a[0], b[0], o[1], a[1], b[1]); }
  }
  /* a strip between two rows of points */
  function band(g, k, cx, cy, A, C, col, up) { const o = []; g.color(col); const q = p => { const e = .004, x = cx + p[0], y = cy + p[1], a = k.front(x, y), b = k.front(x+e, y), c = k.front(x, y+e); let n = [-(b[2]-a[2])/e, -(c[2]-a[2])/e, 1]; const l = hypot(...n); n = n.map(v => v/l); return [[a[0]+n[0]*up, a[1]+n[1]*up, a[2]+n[2]*up], n]; }; const P = A.map(q), Q = C.map(q); for (let i = 0; i < P.length - 1; i++) g.tri(P[i][0], Q[i][0], Q[i+1][0], P[i][1], Q[i][1], Q[i+1][1]).tri(P[i][0], Q[i+1][0], P[i+1][0], P[i][1], Q[i+1][1], P[i+1][1]); return o; }
  const oval = (w, h, n = 10, flat = 0) => Array.from({ length: n }, (_, i) => { const a = i/n*TAU, s = sin(a); return [cos(a)*w, s*h*(s > 0 ? 1 - flat : 1)]; });
  const bow = (w, h, t, n = 6) => { const o = []; for (let i = 0; i <= n; i++) { const u = i/n*2-1; o.push([u*w, h*(1-u*u) - t*(1-u*u*.7)]); } for (let i = n; i >= 0; i--) { const u = i/n*2-1; o.push([u*w, h*(1-u*u) + t*(1-u*u*.7)]); } return o; };     // a brush mark that arches
  /* o: {skin, line, eye:{x,t,w,h,r,flat,white,iris}, brow:{w,h,t,c,tilt}, nose:{t,w,l,c}, mouth:{t,w,h,c}, ear} */
  function face(s, k, o) {
    const E = Object.assign({ x: .38, t: .47, w: .030, h: .024, r: .013, flat: .25, white: '#eef7fc', iris: '#0a1742' }, o.eye), ex = k.w*E.x, ey = k.y + k.h*E.t, line = o.line || '#0d1f58';
    s.part(HEAD, g => { loft(g, k.rings, 14, o.skin); const n = Object.assign({ t: .34, w: .024, l: .035, up: .13 }, o.nose), ny = k.y + k.h*n.t, a = k.front(0, ny + k.h*n.up), f = k.front(0, ny), t = [0, ny - .002, f[2] + n.l], l = k.front(-n.w, ny - .008), r = k.front(n.w, ny - .008); a[2] -= .002; if (n.flat) decal(g, k, 0, ny, bow(n.w, .003, .0035), n.c, .003); else g.color(n.c || o.skin).tri(a, l, t).tri(a, t, r).tri(t, l, r);
      if (o.ear !== 0) for (const q of [1, -1]) g.push().move(q*k.w*1.0, k.y + k.h*.42, k.z - .01).rotY(q*.5).scale(.35, 1, .7).color(o.skin).sphere(o.ear || .042, 6, 4).pop(); });
    const M = Object.assign({ t: .165, w: .034, h: .006, c: line }, o.mouth), my = k.y + k.h*M.t; s.part(HEAD, g => decal(g, k, 0, my, bow(M.w, -M.h, .0035), M.c, .003)); s.piv[MO] = k.front(0, my - M.h); s.part(MO, g => decal(g, k, 0, my - M.h*.5, oval(M.w*.52, .017, 9), M.in || '#0b1a4c', .0045));
    for (const q of [1, -1]) { const e = q > 0 ? EL : ER, i = q > 0 ? IL : IR, b = q > 0 ? BL : BR; s.piv[e] = k.front(q*ex, ey); s.piv[i] = k.front(q*ex, ey); 
      s.part(e, g => { if (E.white) decal(g, k, q*ex, ey, oval(E.w, E.h, 12, E.flat), E.white, .003, .12); if (E.lid === 0) return; const up = E.h*(1-E.flat), A1 = [], A2 = []; for (let j = 0; j <= 8; j++) { const a = j/8*PI, c = cos(a), n = sin(a); A1.push([c*E.w*1.04, n*up*.96 - .001]); A2.push([c*E.w*1.22 + .002*q*0, n*(up + E.w*.26) + .0015]); } if (E.hood) { const H = [[E.w*1.04, up*.1]]; for (let j = 1; j < 8; j++) H.push(A1[j]); H.push([-E.w*1.04, up*.1]); for (let j = 1; j < 6; j++) { const u = j/6*2-1; H.push([u*E.w, up*(1 - E.hood*1.25*(1 - u*u*.6))]); } const m = H.map(v => [v[0], v[1] - up*.62]); decal(g, k, q*ex, ey + up*.62, m, B.mixc(o.skin, line, .22), .0068); } band(g, k, q*ex, ey, A1, A2, line, .0075); });
      s.part(i, g => { decal(g, k, q*ex, ey, oval(E.r, E.r*1.15, 10), E.iris, .005); decal(g, k, q*ex + E.r*.35, ey + E.r*.4, oval(E.r*.32, E.r*.32, 6), '#ffffff', .0062, .4); });
      if (o.brow !== 0) { const R = Object.assign({ w: .034, h: .010, t: .010, c: line, up: .044, tilt: 0 }, o.brow), pts = bow(R.w, R.h, R.t*.5).map(([x, y]) => [x, y + x*q*R.tilt]); s.piv[b] = k.front(q*ex, ey + R.up); s.part(b, g => decal(g, k, q*ex, ey + R.up, pts, R.c, .0055)); } }
    s.eyeR = E.w - E.r;
  }
  /* hair or a cap drawn over the skull. edge(a) => height of its lower edge going round (a = 0 at the front); tuft(a,v) => how far out */
  function shell(g, k, edge, col, { seg = 18, rows = 5, out = 1.1, tuft = null, top = null, lift = .012 } = {}) {
    surf(g, (u, v) => { const a = u*TAU, y0 = edge(a), y1 = k.y + k.h*.995, t = pow(v, .85), y = lerp(y0, y1, t), r = k.ring(y), m = out * (tuft ? tuft(a, v) : 1), s = v > .999 ? .01 : 1; return [sin(a)*(r[1]*m + lift)*s + (top ? top[0]*t*t : 0), y + lift*t + (top ? top[1]*t*t*t : 0), r[4] + cos(a)*(r[2]*m + lift)*s + (top ? top[2]*t*t : 0)]; }, seg, rows, col);
  }

  /* ---- hanging cloth: a cone of points from waist to hem. every column is a two-jointed whip ---- */
  class Skirt {
    constructor(s, o) {                                                                           // {n, m, y0, y1, top:[rx,rz,z], hem:[rx,rz,z], col(i,j from the hem), inner, stiff, on}
      this.o = o = Object.assign({ n: 14, m: 5, stiff: 1, on: HIPS, p: 2, leg: .075 }, o); this.g = s.grid(o.n, o.m, o.col, { wrap: true, inner: o.inner }); const n = o.n; this.D = new Float32Array((n+1)*6); this.V = new Float32Array((n+1)*6); this.first = true; this.len = o.y0 - o.y1; this.P = new Float32Array((n+1)*(o.m+1)*3);
    }
    step(a, dt, s) {
      const o = this.o, W = a.W, n = o.n, m = o.m, D = this.D, V = this.V, P = this.P, X = s.X, piv = s.piv[o.on], op = a.open || 0, tq = [0,0,0], c0 = [0,0,0], om = [0,0,0], wd = a.windM, wl = hypot(...wd), wet = a.wet || 0;
      const ck = cos(-a.dyaw), sk = sin(-a.dyaw), G = wet > .5 ? .25 : 1, kd = wet > .5 ? .30 : .115, floor = a.floorY; let Ex = wd[0]*kd - a.acc[0]*.045, Ey = -G + wd[1]*kd - a.acc[1]*.03 + (wet > .5 ? .12 : 0), Ez = wd[2]*kd - a.acc[2]*.045;
      const sub = dt > .02 ? 2 : 1, h = dt / sub, fl = clamp(wl*.05)*(1 - .4*op) + .02, R = o.leg;
      for (let i = 0; i < n; i++) { const th0 = i/n*TAU; let th = th0; if (op > .01) { const b = B.turn(PI, th0) ; th = PI + b*(1 - .42*op); }                            // flying, the coat opens down the front and slides round to the back
        const sn = sin(th), cs = cos(th), fan = op*abs(sin(th))*.42, tx = sin(th0), tz = cos(th0), dxr = o.hem[0]*sn - o.top[0]*sn, dzr = o.hem[1]*cs + (o.hem[2]||0) - o.top[1]*cs - (o.top[2]||0), rad = hypot(dxr, dzr), ln = hypot(rad, this.len) || 1;
        dir(W, o.on, dxr/ln + sn*fan, -this.len/ln, dzr/ln, c0); dir(W, o.on, sn, 0, cs, om); if (!o.over) { const L = a.legs, m1 = S(-.45, .45, sn), tx = lerp(L[17]-L[14], L[3]-L[0], m1), ty = lerp(L[18]-L[15], L[4]-L[1], m1), tz = lerp(L[19]-L[16], L[5]-L[2], m1), l = 1/(hypot(tx, ty, tz)||1), dt1 = (tx*om[0] + ty*om[1] + tz*om[2])*l, k = S(.25, .85, dt1)*S(-.1, .5, cs)*.9*(1-op); if (k > .01) { c0[0] = lerp(c0[0], tx*l + om[0]*.12, k); c0[1] = lerp(c0[1], ty*l + .16, k); c0[2] = lerp(c0[2], tz*l + om[2]*.12, k); const q = 1/(hypot(...c0)||1); c0[0] *= q; c0[1] *= q; c0[2] *= q; } } const oi = i*6; if (this.first) { for (let q = 0; q < 6; q++) { D[oi+q] = c0[q%3]; V[oi+q] = 0; } }
        const flut = sin(a.t*(9 + (i%3)) + i*1.9)*fl, st = o.stiff*(1 + op*.8);
        for (let q = 0; q < 2; q++) { const k = oi + q*3, free = q ? 1.25 : .7; { const x = D[k], z = D[k+2]; D[k] = x*ck + z*sk; D[k+2] = -x*sk + z*ck; }                 // cloth keeps facing where it was while you turn
          let x = c0[0]*st + Ex*free + om[0]*flut + (q ? D[oi] - c0[0] : 0)*.4, y = c0[1]*st + Ey*free + om[1]*flut, z = c0[2]*st + Ez*free + om[2]*flut + (q ? D[oi+2] - c0[2] : 0)*.4; let l = 1 / (hypot(x, y, z) || 1); x *= l; y *= l; z *= l;
          const inn = x*om[0] + y*om[1] + z*om[2], lo = .03 - .2*op; if (inn < lo) { x += om[0]*(lo-inn); y += om[1]*(lo-inn); z += om[2]*(lo-inn); }
          const kk = (q ? 90 : 170) * (wet > .5 ? .2 : 1), cc = (q ? 9.5 : 15) * (wet > .5 ? .6 : 1); for (let e = 0; e < sub; e++) { V[k] += ((x-D[k])*kk - V[k]*cc)*h; V[k+1] += ((y-D[k+1])*kk - V[k+1]*cc)*h; V[k+2] += ((z-D[k+2])*kk - V[k+2]*cc)*h; D[k] += V[k]*h; D[k+1] += V[k+1]*h; D[k+2] += V[k+2]*h; }
          l = hypot(D[k], D[k+1], D[k+2]) || 1; if (l > 1.25 || l < .75) { l = clamp(l, .75, 1.25)/l; D[k] *= l; D[k+1] *= l; D[k+2] *= l; } }
        at(W, o.on, o.top[0]*sn - piv[0], o.y0 - piv[1], o.top[1]*cs + (o.top[2]||0) - piv[2], tq); let x = tq[0], y = tq[1], z = tq[2]; const seg = ln / m, r0 = (n+1)*3;
        for (let j = 0; j <= m; j++) { const e = ((m-j)*(n+1) + i)*3; if (j) { const s1 = j/m, wa = S(0, .55, s1), wb = S(.4, 1, s1); let dx = lerp(lerp(c0[0], D[oi], wa), D[oi+3], wb), dy = lerp(lerp(c0[1], D[oi+1], wa), D[oi+4], wb), dz = lerp(lerp(c0[2], D[oi+2], wa), D[oi+5], wb); const l = seg / (hypot(dx, dy, dz) || 1); x += dx*l; y += dy*l; z += dz*l;
            for (let q = 0; q < 4; q++) { const u = o.over ? a.arms : a.legs, w = q*7, ax = u[w], ay = u[w+1], az = u[w+2], bx = u[w+3]-ax, by = u[w+4]-ay, bz = u[w+5]-az, t = clamp(((x-ax)*bx + (y-ay)*by + (z-az)*bz) / (bx*bx + by*by + bz*bz + 1e-6)), cx = ax+bx*t, cy = ay+by*t, cz = az+bz*t, r = R*u[w+6]; let ex = x-cx, ey = y-cy, ez = z-cz; const d = hypot(ex, ey, ez); if (d < r) { const od = (ex*om[0] + ey*om[1] + ez*om[2]) / (d || 1); if (od < .3) { ex += om[0]*d*1.5; ey += om[1]*d*1.5; ez += om[2]*d*1.5; } const l = r / (hypot(ex, ey, ez) || 1e-3); x = cx + ex*l; y = cy + ey*l; z = cz + ez*l; } }
            if (floor !== null && y < floor) { const u = floor - y; y = floor; x += om[0]*u*.9; z += om[2]*u*.9; } }
          P[e] = x; P[e+1] = y; P[e+2] = z; } }
      this.first = false; const g = this.g, w = n + 1; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const c = i % n, k = (g.a + j*w + i)*3, e = (j*w + c)*3, l = (j*w + (c + n - 1) % n)*3, r = (j*w + (c+1) % n)*3, sm = j === m ? 0 : .22; for (let q = 0; q < 3; q++) X[k+q] = P[e+q]*(1 - 2*sm) + (P[l+q] + P[r+q])*sm; }
      s.face(g, o.thick || .01);
    }
  }

  /* ---- a scarf: a chain of points in the world, with wind ---- */
  class Ribbon {
    constructor(s, o) { this.o = o = Object.assign({ n: 12, seg: .1, on: CHEST, at: [0,1,0], w: () => .07, drag: 5, twist: .7, seed: 0, wave: .13 }, o); this.g = s.grid(1, o.n - 1, o.col, { inner: o.inner || o.col }); this.p = new Float32Array(o.n*3); this.v = new Float32Array(o.n*3); this.first = true; this.R = [1, 0, 0]; }
    step(a, dt, s) {
      const o = this.o, n = o.n, p = this.p, v = this.v, W = a.W, pv = s.piv[o.on], r = at(W, o.on, o.at[0]-pv[0], o.at[1]-pv[1], o.at[2]-pv[2]); a.out(r, r); const sc = a.scale, seg = o.seg*sc, wet = a.wet > .5;
      if (this.first || hypot(p[0]-r[0], p[1]-r[1], p[2]-r[2]) > 3 + hypot(...a.vel)*.1) { for (let i = 0; i < n; i++) { p[i*3] = r[0] - sin(a.yaw)*i*seg*.5; p[i*3+1] = r[1] - i*seg*.8; p[i*3+2] = r[2] - cos(a.yaw)*i*seg*.5; } v.fill(0); this.first = false; }
      const c1 = a.out(at(W, HIPS, 0, -.08, 0)), c2 = a.out(at(W, CHEST, 0, s.piv[NECK][1]-s.piv[CHEST][1]-.04, 0)), cr = (o.body || .2)*sc, out = dir(W, CHEST, 0, .1, -1), ow = a.spin(out), dn = a.spin(dir(W, HIPS, 0, -1, 0)), wx = a.wind[0], wz = a.wind[2];
      const sub = max(2, Math.ceil(dt / .009)), h = dt / sub, kd = wet ? 3 : o.drag, gr = wet ? -.35 : -9.5, rel = hypot(wx-a.vel[0], a.vel[1], wz-a.vel[2]), old = [p[0], p[1], p[2]], fl = clamp(rel*.22, .15, 5.5);
      for (let q = 1; q <= sub; q++) { const t = a.t + q*h; p[0] = lerp(old[0], r[0], q/sub); p[1] = lerp(old[1], r[1], q/sub); p[2] = lerp(old[2], r[2], q/sub);
        const k = 1 - exp(-kd*h), P0 = this.q || (this.q = new Float32Array(n*3)); P0.set(p);
        for (let i = 1; i < n; i++) { const e = i*3, f = t*(5.5 + rel*.28) - i*.85 + o.seed, w1 = sin(f)*fl, w2 = cos(f*.73 + 1)*fl*.8, cy = cos(a.yaw), sy = sin(a.yaw); v[e] += (wx + cy*w1 - v[e])*k; v[e+1] += (w2 - v[e+1])*k + gr*h; v[e+2] += (wz - sy*w1 - v[e+2])*k; if (i < 3) { v[e] += ow[0]*14*h; v[e+1] += ow[1]*14*h; v[e+2] += ow[2]*14*h; } p[e] += v[e]*h; p[e+1] += v[e+1]*h; p[e+2] += v[e+2]*h; }
        for (let it = 0; it < 5; it++) { for (let i = 1; i < n; i++) { const e = i*3, b = e-3; let x = p[e]-p[b], y = p[e+1]-p[b+1], z = p[e+2]-p[b+2]; const d = hypot(x, y, z) || 1e-5, c = (d - seg)/d, wa = i === 1 ? 0 : .5, wb = 1 - wa; if (d > seg*.97) { p[b] += x*c*wa; p[b+1] += y*c*wa; p[b+2] += z*c*wa; p[e] -= x*c*wb; p[e+1] -= y*c*wb; p[e+2] -= z*c*wb; } } }
        for (let i = 1; i < n; i++) { const e = i*3, bx = c2[0]-c1[0], by = c2[1]-c1[1], bz = c2[2]-c1[2], u = clamp(((p[e]-c1[0])*bx + (p[e+1]-c1[1])*by + (p[e+2]-c1[2])*bz) / (bx*bx+by*by+bz*bz)), x = p[e]-c1[0]-bx*u, y = p[e+1]-c1[1]-by*u, z = p[e+2]-c1[2]-bz*u, d = hypot(x, y, z) || 1e-4; if (d < cr) { const l = cr/d - 1; p[e] += x*l; p[e+1] += y*l; p[e+2] += z*l; } if (a.open > .3) { const A0 = p[e]-c2[0], B0 = p[e+1]-c2[1], C0 = p[e+2]-c2[2], al = A0*dn[0] + B0*dn[1] + C0*dn[2], hh = A0*ow[0] + B0*ow[1] + C0*ow[2], w = .17 - .30*S(.55, .95, al); if (hh < w && al < .95) { const m = (w-hh)*.6; p[e] += ow[0]*m; p[e+1] += ow[1]*m; p[e+2] += ow[2]*m; } } if (a.groundY !== null && p[e+1] < a.groundY + .02) p[e+1] = a.groundY + .02; }
        for (let i = 3; i < n*3; i++) v[i] = clamp((p[i] - P0[i]) / h, -70, 70); }
      const X = s.X, g = this.g, T = [0,0,0], q = [0,0,0], pr = [0,0,0], side = [1, 0, 0]; let rx = 1, ry = 0, rz = 0;
      for (let i = 0; i < n; i++) { a.in(p[i*3], p[i*3+1], p[i*3+2], q); const j = min(n-1, i+1), k = max(0, i-1), A1 = a.in(p[j*3], p[j*3+1], p[j*3+2], T), Bk = a.in(p[k*3], p[k*3+1], p[k*3+2], pr); let tx = A1[0]-Bk[0], ty = A1[1]-Bk[1], tz = A1[2]-Bk[2], l = 1 / (hypot(tx, ty, tz) || 1); tx *= l; ty *= l; tz *= l; const d = rx*tx + ry*ty + rz*tz; let sx = rx-tx*d, sy = ry-ty*d, sz = rz-tz*d; l = 1 / (hypot(sx, sy, sz) || 1); sx *= l; sy *= l; sz *= l; rx = sx*.8 + side[0]*.2; ry = sy*.8; rz = sz*.8;
        const u = i/(n-1), th = o.twist * sin(a.t*(1.7 + rel*.05) - u*5 + o.seed) * u, bx = ty*sz-tz*sy, by = tz*sx-tx*sz, bz = tx*sy-ty*sx, c = cos(th), e = sin(th), w = o.w(u), kx = (sx*c + bx*e)*w, ky = (sy*c + by*e)*w, kz = (sz*c + bz*e)*w, f = (g.a + i*2)*3, wa = o.wave * u * min(1, rel*.10 + .12) * (wet ? .8 : 1), ph = a.t*(4.2 + min(7, rel*.30)) - u*7.5 + o.seed, o1 = sin(ph)*wa, o2 = cos(ph*.8 + .7)*wa*.75; q[0] += sx*o1 + bx*o2; q[1] += sy*o1 + by*o2; q[2] += sz*o1 + bz*o2; X[f] = q[0]-kx; X[f+1] = q[1]-ky; X[f+2] = q[2]-kz; X[f+3] = q[0]+kx; X[f+4] = q[1]+ky; X[f+5] = q[2]+kz; }
      s.face(g, .004);
    }
  }

  /* ---- the coat as wings. the front edge follows the arm and runs on past the hand; the rest hangs from it and lags behind ---- */
  class Wings {
    constructor(s) {
      this.nu = 16; this.nv = 6; this.U = Array.from({ length: 17 }, (_, i) => { const u = i/16; return 1 - pow(1 - u, 1.18); }); const top = q => (i, j) => { const p = q > 0 ? 3 - (i >> 2) : i >> 2; return j === 0 ? '#b34912' : j === 5 ? '#cc591b' : p % 2 ? '#ee8338' : '#e8762c'; }, under = q => (i, j) => { const p = q > 0 ? 3 - (i >> 2) : i >> 2; return j === 0 ? '#cf5d1a' : p % 2 ? '#f6b27c' : '#f9c79a'; };
      this.g = [1, -1].map(q => s.grid(this.nu, this.nv, top(q), { inner: under(q) })); this.tip = [[0,0,0],[0,0,0]]; this.tv = [[0,0,0],[0,0,0]]; this.first = true; this.P = new Float32Array((this.nu+1)*3);
    }
    step(a, dt, s) {
      const o = a.open, W = a.W, X = s.X, nu = this.nu, nv = this.nv, w = nu + 1; if (o < .015) { if (!this.shut) for (const g of this.g) { X.fill(0, g.a*3, (g.a + w*(nv+1))*3); X.fill(0, g.b*3, (g.b + w*(nv+1))*3); } this.shut = this.first = true; return; } this.shut = false;
      const back = dir(W, CHEST, 0, 0, -1), dc = dir(W, CHEST, 0, -1, 0), dh = dir(W, HIPS, 0, -1, 0), down = [0,1,2].map(i => dc[i]*.45 + dh[i]*.55), sweep = a.sweep || 0, spd = a.fast || 0;
      this.g.forEach((g, q) => { const sg = q ? -1 : 1, out = dir(W, CHEST, sg, 0, 0), sh = at(W, q ? UR : UL, -sg*.05, .035, -.02), el = at(W, q ? FR : FL, 0, 0, -.03), ha = at(W, q ? HR : HL, 0, 0, -.02), f = [ha[0]-el[0], ha[1]-el[1], ha[2]-el[2]], l = hypot(...f) || 1; for (let i = 0; i < 3; i++) f[i] /= l;
        const ext = .96*o, td = [0,1,2].map(i => f[i]*(.88 - sweep*.3) + down[i]*(.62 + sweep*.75)), t1 = [0,1,2].map(i => ha[i] + f[i]*ext*.46 + down[i]*(.05 + sweep*.12)), want = [0,1,2].map(i => t1[i] + td[i]*ext*.70), T = this.tip[q], V = this.tv[q];
        if (this.first) { for (let i = 0; i < 3; i++) { T[i] = want[i]; V[i] = 0; } } const n = dt > .02 ? 2 : 1, h = dt/n; for (let e = 0; e < n; e++) for (let i = 0; i < 3; i++) { V[i] += ((want[i]-T[i])*210 - V[i]*15)*h; T[i] += V[i]*h; }
        const lag = [0,1,2].map(i => T[i] - want[i]), ll = hypot(...lag), m = ll > .55 ? .55/ll : 1; for (let i = 0; i < 3; i++) lag[i] *= m;
        const K = [sh, el, ha, t1.map((v, i) => v + lag[i]*.30), want.map((v, i) => v + lag[i])], U = [0, .2, .4, .68, 1], c = [0,0,0], P = this.P;
        const P0 = K[0].map((v, i) => 2*v - K[1][i]), P5 = K[4].map((v, i) => 2*v - K[3][i] + down[i]*.30), Z = [P0, ...K, P5];
        for (let i = 0; i <= nu; i++) { const u = this.U[i]; let k = 0; while (k < 3 && u > U[k+1]) k++; const t = (u-U[k])/(U[k+1]-U[k]), a0 = Z[k], a1 = Z[k+1], a2 = Z[k+2], a3 = Z[k+3]; for (let r = 0; r < 3; r++) P[i*3+r] = .5*((2*a1[r]) + (a2[r]-a0[r])*t + (2*a0[r]-5*a1[r]+4*a2[r]-a3[r])*t*t + (3*a1[r]-a0[r]-3*a2[r]+a3[r])*t*t*t); }
        for (let i = 0; i <= nu; i++) { const u = this.U[i], ch = (.70 + .15*sin(PI*min(1, u*1.3)))*pow(max(0, 1 - pow(u, 2.2)), .80)*(1 - .10*sweep), sc = ch*(1 - .10*(1 - abs(sin(PI*i/4)))*S(.02, .12, u)), sway = S(.15, 1, u); 
          c[0] = down[0] + out[0]*.34*u; c[1] = down[1] + out[1]*.34*u; c[2] = down[2] + out[2]*.34*u; const cl = 1/(hypot(...c)||1); const cam = .15*ch*(1 - .35*spd), lift = (.05 + .10*u)*ch;
          for (let j = 0; j <= nv; j++) { const v = 1 - j/nv, k = (g.a + j*w + (q ? i : nu - i))*3, d = sc*v*o, bl = cam*sin(PI*pow(v, .72))*o + lift*v*v*o + v*v*(.012 + .024*spd)*sin(a.t*(8 + 9*spd) - v*4.2 + u*7 + q*2)*o, lg = sway*v*v*.35; for (let r = 0; r < 3; r++) X[k+r] = P[i*3+r] + c[r]*cl*d + back[r]*bl + lag[r]*lg; } }
        s.face(g, .006); }); this.first = false;
    }
  }

  /* ---- a pose is a row of numbers, so poses can be mixed ---- */
  /* hands: [out, up, forward] from the shoulder in arm lengths, then how far the elbow sticks out, then wrist. feet: the same from the hip in leg lengths, then toe (down +) and knee (out +) */
  const [$lift, $fwd, $pit, $rol, $yaw, $hx, $hy, $hz, $cx, $cy, $cz, $nx, $ny, $nz, $L, $L1, $L2, $L3, $L4, $R, $R1, $R2, $R3, $R4, $l, $l1, $l2, $l3, $l4, $r, $r1, $r2, $r3, $r4, $plant, $open, $hood, $px, $py, $pz, $prx, $pry, $prz, $gl, $gr, $sl, $sr, $brow, $tilt, $mouth, NP] = Array.from({ length: 51 }, (_, i) => i);
  const hand = (T, q, o, u, f, e = .3, w = 0) => { const k = q > 0 ? $L : $R; T[k] = o; T[k+1] = u; T[k+2] = f; T[k+3] = e; T[k+4] = w; }, hands = (T, ...a) => { hand(T, 1, ...a); hand(T, -1, ...a); };
  const foot = (T, q, o, u, f, t = 0, k = .1) => { const i = q > 0 ? $l : $r; T[i] = o; T[i+1] = u; T[i+2] = f; T[i+3] = t; T[i+4] = k; }, feet = (T, ...a) => { foot(T, 1, ...a); foot(T, -1, ...a); };
  const prop = (T, x, y, z, rx = 0, ry = 0, rz = 0) => { T[$px] = x; T[$py] = y; T[$pz] = z; T[$prx] = rx; T[$pry] = ry; T[$prz] = rz; }, grip = (T, l, r, a = 0, b = 0) => { T[$gl] = l; T[$gr] = r; T[$sl] = a; T[$sr] = b; };
  const BASE = new Float32Array(NP); hands(BASE, .20, -.93, .10, .3, 0); feet(BASE, .02, -.98, .02); BASE[$plant] = 1;
  const ACT = {}, KIND = {}, ROOT = new Float32Array([1,0,0, 0,1,0, 0,0,1, 0,0,0]), F = new Float32Array(12);
  const spring = (o, i, to, k, c, dt) => { const n = dt > .02 ? 2 : 1, h = dt/n; for (let e = 0; e < n; e++) { o[i+1] += ((to - o[i])*k - o[i+1]*c)*h; o[i] += o[i+1]*h; } return o[i]; };
  const DIMS = { ank: .09, shin: .36, thigh: .38, hipW: .10, waist: .98, shW: .20, shY: 1.36, up: .27, fore: .26, neckY: 1.44, headY: 1.50, neckZ: 0 };
  let count = 0;

  class Actor {
    constructor(kind, { seed = 1 } = {}) {
      const K = this.K = KIND[kind] || KIND.folk, q = this.rnd = B.rng(seed * 7919 + 101); this.kind = kind; this.seed = seed; this.n = count++; this.x = this.y = this.z = this.yaw = 0; this.scale = 1; this.act = 'idle'; this.pace = 0; this.look = null; this.talking = 0; this.hidden = false; this.shown = 0;
      this.skirts = []; this.ribbons = []; this.wings = null; this.stance = { w: 1.1, splay: .22, stag: 0 }; this.temper = 1; this.lids = 1; const s = this.s = new Skin(), d = this.d = Object.assign({}, DIMS); K.dims && Object.assign(d, K.dims); K.shape && K.shape(this, q); d.leg = d.thigh + d.shin; d.arm = d.up + d.fore; d.hipY = d.hipY || d.ank + d.leg * .975; d.palm = d.palm || .05;
      const v = s.piv; v[HIPS] = [0, d.hipY, 0]; v[CHEST] = [0, d.waist, 0]; v[NECK] = [0, d.neckY, d.neckZ]; v[HEAD] = [0, d.headY, d.neckZ + (d.headZ||0)]; v[HAIR] = [0, d.headY + .2, d.neckZ]; v[HOOD] = [0, d.neckY, d.neckZ - .06];
      for (const q of [1, -1]) { const u = q > 0 ? UL : UR, t = q > 0 ? TL : TR; v[u] = [q*d.shW, d.shY, 0]; v[u+1] = [q*d.shW, d.shY - d.up, 0]; v[u+2] = [q*d.shW, d.shY - d.arm, 0]; v[t] = [q*d.hipW, d.hipY, 0]; v[t+1] = [q*d.hipW, d.hipY - d.thigh, 0]; v[t+2] = [q*d.hipW, d.hipY - d.leg, 0]; } for (const b of [PROP, PRO2, EXTRA]) v[b] = [0, 0, 0];
      this.off = d.hipY - d.leg; K.build(this, s, d, q); s.done(); this.o = s.groups.map((g, i) => Object.assign({ id: .06 + .9 * ((i * .382 + this.n * .17) % 1) }, g.o)); this.oAll = { id: .06 + .9 * ((this.n * .382) % 1), mode: s.groups[0].o.mode || 0, alpha: s.groups[0].o.alpha || 1 }; this.mat = new Float32Array(16); this.mat[15] = 1;
      this.W = new Float32Array(NB * 12); this.T = new Float32Array(NP); this.p = Float32Array.from(BASE); this.w = { idle: 1 }; this.vel = [0,0,0]; this.acc = [0,0,0]; this.wind = [0,0,0]; this.windM = [0,0,0]; this.legs = new Float32Array(28); this.arms = new Float32Array(28); this.t = seed * 13.7; this.lh = [0,0]; this.sq = [0,0]; this.hr = [0,0,0,0]; this.hd = [0,0]; this.op = [0,0]; this.lean = [0,0]; this.lw = 0; this.eye = [0,0]; this.sac = [0,0,0]; this.blink = 1 + q()*3; this.mouth = 0; this.ph = q(); this.dyaw = 0; this.turn = 0; this.v = 0; this.open = 0; this.wet = 0; this.floorY = 0; this.groundY = null; this.ground = true; this.drop = 0; this.last = null; this.wasGo = false; this.pend = 0; this.dirty = true; this.brow = [0,0];
      this.foot = [1, -1].map(q => ({ q, x: 0, y: 0, z: 0, yaw: 0, up: false, s: 0, fx: 0, fy: 0, fz: 0, fyaw: 0, pit: 0, slope: 0, dur: .25 }));
    }
    /* between the world and the person's own space */
    out(m, o = [0,0,0]) { const c = cos(this.yaw), s = sin(this.yaw), k = this.scale, x = m[0]*k, z = m[2]*k, y = m[1]*k; o[0] = this.x + x*c + z*s; o[1] = this.y + y; o[2] = this.z - x*s + z*c; return o; }
    in(x, y, z, o = [0,0,0]) { const c = cos(this.yaw), s = sin(this.yaw), k = 1/this.scale; x -= this.x; z -= this.z; o[0] = (x*c - z*s)*k; o[1] = (y - this.y)*k; o[2] = (x*s + z*c)*k; return o; }
    spin(m) { const c = cos(this.yaw), s = sin(this.yaw); return [m[0]*c + m[2]*s, m[1], -m[0]*s + m[2]*c]; }
    put(x, z, y, yaw) { this.x = x; this.z = z; this.y = y === undefined ? B.land.ground(x, z, B.land.h(x, z) + 1).y : y; if (yaw !== undefined) this.yaw = yaw; this.last = null; return this; }
    reset() { const c = cos(this.yaw), s = sin(this.yaw), h = this.d.hipW * this.scale * this.stance.w; for (const f of this.foot) { f.x = this.x + c*h*f.q; f.z = this.z - s*h*f.q; f.y = this.y; f.yaw = this.yaw; f.up = false; f.pit = 0; } this.vel = [0,0,0]; this.acc = [0,0,0]; for (const k of [...this.skirts, ...this.ribbons]) k.first = true; if (this.wings) this.wings.first = true; this.last = [this.x, this.y, this.z, this.yaw]; }

    update(dt) {
      if (!dt) return; const e = B.view ? B.view.eye : B.cam.eye, at = B.view ? B.view.at : B.cam.at; this.far = hypot(e[0]-this.x, e[1]-this.y-1, e[2]-this.z); const seen = this.far < 14 || ((this.x-e[0])*(at[0]-e[0]) + (this.y+1-e[1])*(at[1]-e[1]) + (this.z-e[2])*(at[2]-e[2])) > -.1*this.far*hypot(at[0]-e[0], at[1]-e[1], at[2]-e[2]);
      this.on = !this.hidden && this.far < 210 && seen; if (!this.on) { this.last = null; return; } this.pend += dt; const skip = this.far > 110 ? 4 : this.far > 55 ? 2 : 1; if (skip > 1 && this.last && (B.frame + this.n) % skip) return; dt = min(.05, this.pend); this.pend = 0; this.dirty = true;
      const L0 = this.last; if (!L0 || hypot(L0[0]-this.x, L0[1]-this.y, L0[2]-this.z) > 3 + this.pace*.2) this.reset(); const l = this.last, ox = this.x-l[0], oy = this.y-l[1], oz = this.z-l[2]; this.t += dt;
      const nv = this.given || [ox/dt, oy/dt, oz/dt], pv = this.vel, k = 1 - exp(-14*dt); if (this.given) { const sx = ox - nv[0]*dt, sz = oz - nv[2]*dt; if (this.riding) for (const f of this.foot) { f.x += sx; f.z += sz; } }
      for (let i = 0; i < 3; i++) { const a = clamp((nv[i]-pv[i])/dt, -90, 90); this.acc[i] += (a - this.acc[i])*k; } this.vel = [nv[0], nv[1], nv[2]]; this.dyaw = B.turn(l[3], this.yaw); this.turn = damp(this.turn, this.dyaw/dt, 8, dt); this.last = [this.x, this.y, this.z, this.yaw];
      this.v = hypot(nv[0], nv[2]); this.pace = this.v; const uw = (B.gl.env.uWind || 1), wa = B.t*.05; this.wind[0] = sin(wa + 1)*.95*uw*(1 + .5*sin(B.t*.7)); this.wind[2] = cos(wa*.7)*.85*uw; if (this.wet > .5) { this.wind[0] = this.wind[2] = 0; }
      { const c = cos(this.yaw), s = sin(this.yaw), x = this.wind[0]-nv[0], z = this.wind[2]-nv[2], m = this.windM; m[0] = x*c - z*s; m[1] = -nv[1]; m[2] = x*s + z*c; const a = this.acc, ax = a[0], az = a[2]; this.accM = [ax*c - az*s, a[1], ax*s + az*c]; }
      this.gait(dt); this.pose(dt); this.solve(dt);
      const s = this.s, acc = this.acc; this.acc = this.accM; if (this.far < 60) { for (const c of this.skirts) c.step(this, dt, s); } else if (this.far0 === undefined || this.skirts.length) for (const c of this.skirts) c.step(this, dt, s); this.acc = acc; if (this.wings) this.wings.step(this, dt, s); for (const r of this.ribbons) r.step(this, dt, s);
    }

    /* feet: planted in the world, lifted in turn */
    gait(dt) {
      const d = this.d, s = this.scale, lg = d.leg*s, v = this.v, G = (x, z) => B.land.ground(x, z, this.y + .2).y, cy = cos(this.yaw), sy = sin(this.yaw), slow = this.wet > .5 ? 1.7 : 1, carry = this.act === 'carry';
      if (!this.ground) { for (const f of this.foot) { f.up = true; f.s = .5; f.air = true; } this.wasGo = false; this.run = damp(this.run || 0, 0, 5, dt); return; }
      const vv = v*sqrt(.475/lg), run = this.run = carry ? 0 : S(2.0, 3.3, vv), fast = S(4.5, 9, vv), go = v > .22*sqrt(lg) + .05, D = this.D = lerp(lerp(.62, .37, run), .24, fast), trav = lg*lerp(min(1.22, .42 + .55*vv), lerp(1.7, 1.95, fast), run), T = clamp(trav/(max(v, .15)*D), .34, 1.5)*slow; this.fast01 = fast;
      if (go) { if (!this.wasGo) { const f = this.foot[0].up ? 0 : 1; this.ph = f ? .5 + D*.9 : D*.9; this.ph %= 1; } this.ph = (this.ph + dt/T) % 1; } const hx = this.vel[0], hz = this.vel[2];
      for (const f of this.foot) { const hw = d.hipW*s*(go ? lerp(.9, .45, run) : this.stance.w), st = go ? 0 : this.stance.stag*f.q*s, Hx = this.x + cy*hw*f.q + sy*st, Hz = this.z - sy*hw*f.q + cy*st, Hy = this.yaw + f.q*this.stance.splay*(go ? .35 : 1);
        if (f.air) { f.air = false; f.up = false; f.x = Hx; f.z = Hz; f.y = G(Hx, Hz); f.yaw = Hy; f.pit = 0; this.land1 = 1; }
        if (go) { const p = (this.ph + (f.q > 0 ? 0 : .5)) % 1;
          if (p < D) { if (f.up) { f.up = false; f.y = G(f.x, f.z); this.tread(f); } const st = p/D; f.pit = st < .16 ? lerp(-.30, 0, st/.16)*(1 - fast*.8) : S(lerp(.62, .45, run), 1, st)*lerp(.75, 1.05, run); f.st = st; }
          else { if (!f.up) { f.up = true; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; } const u = (p-D)/(1-D), left = (1-p)*T + T*D*.5, tx = Hx + hx*left, tz = Hz + hz*left, e = u*u*(3-2*u), ty = u > .3 ? G(tx, tz) : f.fy; f.s = u; f.x = lerp(f.fx, tx, e); f.z = lerp(f.fz, tz, e); f.y = lerp(f.fy, ty, S(.1, .8, u)) + lg*lerp(.13, lerp(.36, .62, fast), run)*(slow > 1 ? 1.6 : 1)*sin(PI*pow(u, .82))*(vv < 1 ? .5 + .5*vv : 1); f.yaw = f.fyaw + B.turn(f.fyaw, Hy)*e; f.pit = lerp(lerp(.75, 1.05, run), -.30*(1 - fast*.6), S(.12, .9, u)) + run*.5*sin(PI*min(1, u*1.5)); } }
        else { if (this.wasGo) { f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.s = 0; f.dur = .2; f.p0 = f.pit; if (!f.up) f.pit = f.pit*.5; }
          const o = this.foot[f.q > 0 ? 1 : 0]; if (!f.up && !o.up) { const er = hypot(Hx-f.x, Hz-f.z), ey = abs(B.turn(f.yaw, Hy)); if (er > .11*s || ey > .5) { f.up = true; f.s = 0; f.dur = clamp(.2 + er*.25, .2, .36); f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.p0 = 0; } }
          if (f.up) { f.s = min(1, f.s + dt/f.dur); const u = f.s, e = u*u*(3-2*u); f.x = lerp(f.fx, Hx, e); f.z = lerp(f.fz, Hz, e); f.y = lerp(f.fy, G(Hx, Hz), e) + lg*.14*sin(PI*u); f.yaw = f.fyaw + B.turn(f.fyaw, Hy)*e; f.pit = (f.p0||0)*(1-e) + .35*sin(PI*u); if (u >= 1) { f.up = false; f.pit = 0; this.tread(f, .5); } } else { f.pit = damp(f.pit, 0, 14, dt); if (this.far < 30) f.y = G(f.x, f.z); } } }
      this.wasGo = go;
    }
    tread(f, soft) { const c = cos(f.yaw), s = sin(f.yaw), r = .11*this.scale, y = this.y + .2; if (this.far < 40) f.slope = atan2(B.land.ground(f.x - s*r, f.z - c*r, y).y - B.land.ground(f.x + s*r, f.z + c*r, y).y, 2*r); if (this.step) this.step(f, soft); }

    pose(dt) {
      const w = this.w, T = this.T, p = this.p; if (w[this.act] === undefined) w[this.act] = 0; let sum = 0; const rate = this.rate || 11; for (const k in w) { w[k] = damp(w[k], k === this.act ? 1 : 0, rate, dt); if (w[k] < .004 && k !== this.act) delete w[k]; else sum += w[k]; }
      p.fill(0); for (const k in w) { T.set(BASE); const f = k === 'work' ? this.K.work || ACT.idle : ACT[k] || ACT.idle; f(this, T, dt); if (this.K.hold && k !== 'work') this.K.hold(this, T, k, dt); const m = w[k]/sum; for (let i = 0; i < NP; i++) p[i] += T[i]*m; }
      if (this.over) this.over(p, dt);
    }

    solve(dt) {
      const { W, d, p, s, K } = this, v = s.piv, sc = this.scale; let dr = 0; const pl = p[$plant];
      /* where planted feet would have the ankles, in the person's own space */
      const A = this.ank || (this.ank = [[0,0,0],[0,0,0]]); this.foot.forEach((f, i) => { const m = this.in(f.x, f.y, f.z, A[i]), pt = f.pit, ball = .10*(d.foot || 1); f.m = B.turn(this.yaw, f.yaw); const back = pt > 0 ? ball*(1 - cos(pt)) : 0, up = pt > 0 ? ball*sin(pt) : .02*-pt; m[0] += sin(f.m)*back; m[2] += cos(f.m)*back; m[1] += d.ank*(pt > 0 ? cos(pt)*.4+.6 : 1) + up; });
      const sq = this.sq[0], hy0 = d.hipY + p[$lift] + sq*.95; if (pl > .3) { for (let i = 0; i < 2; i++) if (!this.foot[i].up) { const q = i ? -1 : 1, h = hypot(A[i][0] - q*d.hipW, A[i][2] - p[$fwd]), need = A[i][1] + sqrt(max(.01, (d.leg*.992)**2 - h*h)) - hy0; dr = min(dr, need); } } this.drop = damp(this.drop, max(dr, -.45)*pl, 22, dt);
      joint(F, 0, ROOT, 0, 0, hy0 + this.drop, p[$fwd], p[$pit], p[$yaw], p[$rol]); joint(W, HIPS, F, 0, 0, 0, 0, p[$hx], p[$hy], p[$hz]); joint(W, CHEST, W, HIPS, 0, d.waist - d.hipY, 0, p[$cx] - sq*.9, p[$cy], p[$cz]);
      /* look at things: eyes first, then head */
      const lk = this.look, me = at(W, CHEST, 0, d.headY - d.waist + .15, 0); let ny = p[$ny], nx = p[$nx] + sq*.5, ex = 0, ey = 0, near = 0; if (lk && this.far < 60) { const m = this.in(lk[0], lk[1], lk[2]), g = undir(W, CHEST, m[0]-me[0], m[1]-me[1], m[2]-me[2]), a = atan2(g[0], g[2]), b = -atan2(g[1], hypot(g[0], g[2])); near = S(2.5, 1.7, abs(a)); ex = a; ey = b; this.lk = [a, b]; }
      this.lw = damp(this.lw, near, 5, dt); if (this.lw > .01 && this.lk) { ny = lerp(ny, clamp(this.lk[0], -1.15, 1.15), this.lw); nx = lerp(nx, clamp(this.lk[1], -.65, .6), this.lw); } const kh = this.neckK || 9; this.lh[0] = damp(this.lh[0], nx, kh, dt); this.lh[1] = damp(this.lh[1], ny, kh, dt); nx = this.lh[0]; ny = this.lh[1];
      joint(W, NECK, W, CHEST, 0, d.neckY - d.waist, v[NECK][2], nx*.4, ny*.4, p[$nz]*.4); joint(W, HEAD, W, NECK, 0, d.headY - d.neckY, v[HEAD][2]-v[NECK][2], nx*.6, ny*.6, p[$nz]*.6);
      /* things held, then the arms that hold them */
      if (K.root) joint(W, PROP, ROOT, 0, p[$px], p[$py], p[$pz], p[$prx], p[$pry], p[$prz]); else joint(W, PROP, W, CHEST, p[$px], p[$py] - d.waist, p[$pz], p[$prx], p[$pry], p[$prz]);
      for (const q of [1, -1]) { const u = q > 0 ? UL : UR, k = q > 0 ? $L : $R, S0 = at(W, CHEST, q*d.shW, d.shY - d.waist + .02*max(0, p[k+1] + .3)*d.arm/.5, 0), t = dir(W, CHEST, q*p[k]*d.arm, p[k+1]*d.arm, p[k+2]*d.arm); t[0] += S0[0]; t[1] += S0[1]; t[2] += S0[2];
        const g = p[q > 0 ? $gl : $gr]; if (g > .01 && K.grip) { const c = q > 0 ? K.grip.L : K.grip.R, h = at(W, PROP, c[0], c[1] + p[q > 0 ? $sl : $sr], c[2]); for (let i = 0; i < 3; i++) t[i] = lerp(t[i], h[i], g); }
        const e = p[k+3], pole = dir(W, CHEST, q*e, -.45 + max(0, p[k+1])*.2, -1 + abs(e)*.35); limb(W, u, u+1, S0, t, d.up, d.fore, pole[0], pole[1], pole[2], -1); joint(W, u+2, W, u+1, 0, -d.fore, 0, p[k+4]); const n = q > 0 ? 0 : 14, e0 = (u+1)*12; this.arms.set([S0[0], S0[1], S0[2], W[e0+9], W[e0+10], W[e0+11], 1, W[e0+9], W[e0+10], W[e0+11], END[0], END[1], END[2], .9], n); }
      /* legs */
      const lg = this.legs; for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, t = q > 0 ? TL : TR, k = q > 0 ? $l : $r, H = at(W, HIPS, q*d.hipW, 0, 0), fr = dir(W, HIPS, q*p[k]*d.leg, p[k+1]*d.leg, p[k+2]*d.leg), a = A[i], T = [lerp(H[0]+fr[0], a[0], pl), lerp(H[1]+fr[1], a[1], pl), lerp(H[2]+fr[2], a[2], pl)], f = this.foot[i], kn = p[k+4]; if (this.floorY !== null) T[1] = max(T[1], d.ank*.8 + (this.floorY||0));
        const pole = dir(W, HIPS, q*(kn + .12), .0, 1); if (pl > .5) { pole[0] += sin(f.m)*.8; pole[2] += cos(f.m)*.8; } limb(W, t, t+1, H, T, d.thigh, d.shin, pole[0], pole[1], pole[2], 1); const o = (t+2)*12; F[9] = F[10] = F[11] = 0;
        joint(W, t+2, ROOT, 0, 0, 0, 0, f.pit + f.slope*(f.up ? .3 : 1), f.m, 0); joint(F, 0, W, t+1, 0, 0, 0, p[k+3] - 0, 0, 0); for (let r = 0; r < 9; r++) W[o+r] = lerp(F[r], W[o+r], pl); for (let c = 0; c < 9; c += 3) { const l = 1/(hypot(W[o+c], W[o+c+1], W[o+c+2]) || 1); W[o+c] *= l; W[o+c+1] *= l; W[o+c+2] *= l; } W[o+9] = END[0]; W[o+10] = END[1]; W[o+11] = END[2];
        const n = i*14, kx = W[(t+1)*12+9], ky = W[(t+1)*12+10], kz = W[(t+1)*12+11]; lg.set([H[0], H[1], H[2], kx, ky, kz, 1.05, kx, ky, kz, END[0], END[1], END[2], .85], n); }
      /* face */
      this.blink -= dt; if (this.blink < -.16) this.blink = B.rng(B.frame + this.n)() * 4 + 1.4; let lids = this.lids * (this.shut ? 0 : 1); if (this.blink < 0) lids *= abs(this.blink + .08) / .08; this.li = damp(this.li === undefined ? 1 : this.li, lids, 40, dt); if ((this.sac[2] -= dt) < 0) { const r = B.rng(B.frame*3 + this.n); this.sac = [(r()-.5)*.3, (r()-.5)*.16, .7 + r()*2.4]; }
      this.eye[0] = damp(this.eye[0], lk ? clamp(ex - this.lh[1], -.5, .5)*near + this.sac[0]*.25 : this.sac[0], 22, dt); this.eye[1] = damp(this.eye[1], lk ? clamp(ey - this.lh[0], -.3, .3)*near + this.sac[1]*.2 : this.sac[1], 22, dt);
      const tk = this.talking > .02 ? this.talking * clamp(.15 + .95*abs(sin(this.t*9.1 + sin(this.t*3.7)*2))*(.6 + .4*sin(this.t*2.3))) : 0; this.mouth = damp(this.mouth, max(tk, p[$mouth]), 20, dt);
      const br = damp(this.brow[0], p[$brow] + (this.talking > .02 ? .25*sin(this.t*1.7) + .15 : 0) + (lk ? .1 : 0), 9, dt), bt = damp(this.brow[1], p[$tilt], 9, dt); this.brow = [br, bt]; const hb = v[HEAD], R = (s.eyeR || .012)*1.5;
      for (const q of [1, -1]) { const e = q > 0 ? EL : ER, i = q > 0 ? IL : IR, b = q > 0 ? BL : BR, E = v[e], I = v[b]; joint(W, e, W, HEAD, E[0]-hb[0], E[1]-hb[1], E[2]-hb[2], 0, 0, 0, 1, .10 + .90*this.li, 1); joint(W, i, W, HEAD, E[0]-hb[0] + clamp(this.eye[0]*2, -1, 1)*R, E[1]-hb[1] - clamp(this.eye[1]*2, -1, 1)*R*.6, E[2]-hb[2], 0, 0, 0, 1, max(.02, this.li), 1); joint(W, b, W, HEAD, I[0]-hb[0], I[1]-hb[1] + br*.012 - (1-this.li)*.006, I[2]-hb[2], 0, 0, q*bt*.5); }
      { const m = v[MO], o = this.mouth; joint(W, MO, W, HEAD, m[0]-hb[0], m[1]-hb[1], m[2]-hb[2], 0, 0, 0, o < .04 ? .001 : .75 + .3*o, o < .04 ? .001 : max(.15, o), 1); }
      /* loose things: hair, hood */
      const wm = this.windM, am = this.accM, h = this.hr, wk = this.wet > .5 ? .3 : 1; spring(h, 0, clamp(wm[2]*.018 - am[2]*.006, -.5, .4)*wk + sin(this.t*2.1)*.02, 130*wk, 9, dt); spring(h, 2, clamp(-wm[0]*.018 + this.turn*.03, -.4, .4)*wk, 130*wk, 9, dt); joint(W, HAIR, W, HEAD, v[HAIR][0]-hb[0], v[HAIR][1]-hb[1], v[HAIR][2]-hb[2], h[0], 0, h[2]);
      if (K.after) K.after(this, W, dt, p); 
    }

    draw() {
      if (!this.on || this.hidden) return; const s = this.s, m = this.mat, k = this.scale, c = cos(this.yaw)*k, e = sin(this.yaw)*k; if (this.dirty) { s.bend(this.W); s.send(); this.dirty = false; } m[0] = c; m[2] = -e; m[5] = k; m[8] = e; m[10] = c; m[12] = this.x; m[13] = this.y; m[14] = this.z;
      if (this.far > (this.split || 20) && !this.keep) { B.draw(s.whole, m, this.oAll); return; } for (let i = 0; i < s.groups.length; i++) { const g = s.groups[i]; if (g.o.when && !g.o.when(this)) continue; B.draw(g.mesh, m, this.o[i]); }
    }
    /* where a part of the body is in the world, as a matrix: 'back', 'handL', 'handR', 'head', 'chest' */
    anchor(name) { const b = { back: CHEST, chest: CHEST, head: HEAD, handL: HL, handR: HR, hips: HIPS }[name], i = b*12, W = this.W, o = new Float32Array(16), p = this.out([W[i+9], W[i+10], W[i+11]]); for (let c = 0; c < 3; c++) { const q = this.spin([W[i+c*3], W[i+c*3+1], W[i+c*3+2]]); for (let r = 0; r < 3; r++) o[c*4+r] = q[r]*this.scale; } o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return name === 'back' ? B.m4.mul(o, B.m4.trs(0, .22, -.30)) : o; }
  }
  A.make = (kind, o) => { const a = new Actor(kind, o); A.all.push(a); return a; };

  /* ---- what bodies do ---- */
  const n1 = (a, f, o = 0) => B.noise(a.t*f + o, a.n*3.7 + o);                                      // slow wandering
  ACT.idle = (a, T) => {
    const t = a.t, br = sin(t*1.7), sh = S(-.25, .25, n1(a, .13)) * 2 - 1, k = a.temper; T[$cx] = .012*br + .02; T[$lift] = -.006 + .003*br - .006*abs(sh); T[$hz] = -.035*sh*k; T[$cz] = .05*sh*k; T[$rol] = .02*sh*k; T[$ny] = .5*k*S(.15, .5, abs(n1(a, .09, 7)))*sign(n1(a, .09, 7)); T[$nx] = .04 + .10*n1(a, .11, 3); T[$nz] = -.04*sh;
    for (const q of [1, -1]) hand(T, q, .19 + .015*br, -.94, .08 + .05*n1(a, .3, q*5), .35, -.15);
  };
  ACT.walk = ACT.run = (a, T) => {
    const r = a.run || 0, f = a.fast01 || 0, D = a.D || .5, ph = a.ph * TAU, fw = cos(ph + .2), k = clamp(a.v / (1.1*sqrt(a.d.leg/.475))), tn = clamp(a.turn*a.v*.022, -.28, .28), lean = lerp(.05, .20, r) + .13*f;
    T[$lift] = -(.018 + .035*r) + lerp(-.016*k, .042 + .02*f, r) * -cos((a.ph*2 - D)*TAU) * -1; T[$lift] = -(.016 + .040*r) - lerp(-.014*k, .045 + .012*f, r)*cos((a.ph*2 - D)*TAU);
    T[$hx] = lean*.55; T[$cx] = lean*.55 + .03*r*sin(ph*2); T[$rol] = -tn; T[$hy] = -lerp(.10, .20, r)*fw*k; T[$cy] = lerp(.18, .42, r)*fw*k; T[$hz] = -.05*sin(ph + .4)*k; T[$cz] = .05*sin(ph + .4)*k; T[$nx] = -lean*.75; T[$ny] = -(T[$hy] + T[$cy])*.85 + clamp(a.turn*.12, -.4, .4); T[$nz] = tn*.5;
    for (const q of [1, -1]) { const s = -q*fw*k; const run = [.20 + .10*max(0, -s) + .10*f, lerp(-.60, -.40, s*.5+.5) + .05*f, .18 + .52*s - .10*f], w = [.20, -.92 + .05*abs(s), .06 + .30*s]; hand(T, q, lerp(w[0], run[0], r), lerp(w[1], run[1], r), lerp(w[2], run[2], r), lerp(.3, .55, r), -.15 - .2*r); }
  };
  ACT.air = (a, T) => {                                                                            // jumping, then dropping, then really falling
    const vy = a.vel[1], up = S(-1, 6, vy), t = a.t, long = S(-15, -26, vy)*S(.5, 1.6, a.fell || 0), w = sin(t*7.5), w2 = cos(t*6.1); T[$plant] = 0; T[$hx] = lerp(.05, .16, up); T[$cx] = lerp(-.04, .14, up); T[$nx] = lerp(.22, -.18, up);
    hand(T, 1, lerp(.88, .62, up) , lerp(.46, -.05, up) + .10*w*(1-up), lerp(.02, .42, up), .8, -.2); hand(T, -1, lerp(.88, .55, up), lerp(.52, .22, up) - .10*w*(1-up), lerp(.10, .30, up), .8, -.2);
    foot(T, 1, .06, lerp(-.90, -.62, up), lerp(.20, .42, up), lerp(.25, .5, up), .2); foot(T, -1, .10, lerp(-.84, -.80, up), lerp(-.16, -.46, up), lerp(.6, 1.0, up), .25);
    if (long > 0) { const m = (i, v) => { T[i] = lerp(T[i], v, long); }; m($pit, 1.12); m($hx, .10); m($cx, -.28); m($nx, -.55); m($nz, .1*w2); m($rol, .10*sin(t*1.3)); m($lift, .10); for (const q of [1, -1]) { const k = q > 0 ? $L : $R, l = q > 0 ? $l : $r, z = sin(t*8 + q); m(k, .80); m(k+1, .52 + .05*z); m(k+2, -.22 + .05*z); m(k+3, 1); m(l, .30); m(l+1, -.74 + .04*z); m(l+2, -.42); m(l+3, .9); m(l+4, .5); } }
  };
  ACT.glide = (a, T) => {
    const P = a.fly || { pitch: 0, roll: 0, speed: 14 }, t = a.t, dive = S(.38, 1.0, P.pitch), climb = S(-.15, -.7, P.pitch), rl = P.roll, f = a.flapAt, sp = S(6, 32, P.speed), bk = .24 + .05*sin(t*1.25) + .02*sin(t*7)*sp; T[$plant] = 0; T[$open] = 1;
    /* a flap: up fast, down hard, back to rest */
    let fl = 0; if (f < .62) fl = f < .10 ? S(0, .10, f)*.95 : f < .30 ? lerp(.95, -.85, S(.10, .30, f)) : lerp(-.85, 0, S(.30, .62, f)); const heave = f < .62 ? sin(clamp(f/.62)*TAU) : 0;
    T[$lift] = a.d.hipY*.40 + .03*sin(t*1.25) + .05*heave; T[$pit] = P.pitch*.92; T[$rol] = P.roll; T[$hx] = 1.10 + .22*dive - .16*climb - .16*max(0, -fl)*.6; T[$cx] = -.12 - .06*climb + .20*max(0, -fl) + .06*dive; T[$nx] = -.62 + .25*dive - .10*climb - .1*heave; T[$ny] = -rl*.55; T[$cy] = -rl*.10; T[$cz] = rl*.16; T[$hz] = -rl*.14; T[$nz] = rl*.18;
    for (const q of [1, -1]) { const w = bk*(1 - .5*dive) + fl*(1 - .4*dive) + rl*q*.16, o = lerp(.95, .74, dive)*(1 - .10*max(0, rl*-q)), up = lerp(.26 + .10*climb, -.52, dive); hand(T, q, o*cos(w), up, -.95*sin(w) + .05, 1.1, .1); foot(T, q, .035 + .05*max(0, -fl) + .02*climb, -.985 + .10*max(0, fl), -.10 - .10*max(0, fl) + .16*max(0, -fl) + .05*sin(t*2.1 + q)*(1-dive) + rl*q*.05, 1.15, .06); }
  };
  ACT.swim = (a, T) => {
    const w = S(.4, 1.8, a.v), t = a.t, c = (a.stroke = ((a.stroke || 0) + B.dt*(.75 + .10*a.v)) % 1), pull = S(0, .42, c), rec = S(.45, .95, c), tr = t*2.6; T[$plant] = 0; const top = a.level === undefined ? 1.05 : a.level;
    T[$lift] = lerp(top - .92 - a.d.hipY + .02*sin(tr*2), top - .16 - a.d.hipY + .05*sin(c*TAU), w); T[$hx] = lerp(.12, 1.32, w); T[$cx] = lerp(.05, -.20 - .16*pull*(1-rec), w); T[$nx] = lerp(-.10, -.98, w); T[$rol] = -clamp(a.turn*.1, -.3, .3);
    for (const q of [1, -1]) { const o = lerp(lerp(.14, .92, pull), .14, rec), u = lerp(lerp(.92, .15, pull), .92, rec) - .45*sin(PI*clamp((c-.35)/.35)), f = lerp(.10, .34, sin(PI*c)); hand(T, q, lerp(.72 + .14*sin(tr), o, w), lerp(-.42 + .06*cos(tr), u, w), lerp(.34 + .22*cos(tr), f, w), .9, .1);
      const k = S(.40, .62, c)*(1 - S(.66, .86, c)), ph = tr*1.1 + (q > 0 ? 0 : PI); foot(T, q, lerp(.16 + .10*sin(ph), .06 + .34*k, w), lerp(-.80 + .10*cos(ph), -.96 + .36*k, w), lerp(.18 + .24*sin(ph), .02 + .22*k, w), lerp(.4, 1.1 - .9*k, w), .3 + .6*k*w); }
  };
  ACT.sink = (a, T) => {                                                                           // heavy: walking about on the floor of the sea, slowly, with everything floating up
    const t = a.t; if (a.ground) { if (a.v > .3) ACT.walk(a, T); else ACT.idle(a, T); T[$cx] += .06; T[$lift] -= .02; for (const q of [1, -1]) { const k = q > 0 ? $L : $R; T[k] = lerp(T[k], .62 + .05*sin(t*1.1 + q), .75); T[k+1] = lerp(T[k+1], -.52 + .10*sin(t*.9 + q*2), .75); T[k+2] = lerp(T[k+2], .26 + .8*(T[k+2]-.1), .6); T[k+3] = .8; } }
    else { const up = S(0, 4, a.vel[1]), w = sin(t*2.2); T[$plant] = 0; T[$hx] = .05 + .2*S(1, 4, a.v) ; T[$nx] = lerp(.30, -.35, up); T[$rol] = .06*sin(t*.9); for (const q of [1, -1]) { hand(T, q, lerp(.72, .82, up), lerp(.62 + .06*sin(t*1.3 + q), -.1 + .5*w, up), .10, .9, 0); foot(T, q, .06, -.93 + .03*sin(t + q), lerp(.06*q + .05, .24*q*sin(t*5), up), .75, .15); } }
    T[$hood] = 1;
  };
  ACT.sit = (a, T) => {                                                                            // knees up and arms round them; later leaning back on the hands; then knees again
    const t = a.t, k = a.sitting || 0, back = S(10, 12.5, k)*(1 - S(30, 32.5, k)), d = a.d, seat = d.seat || .105, y = seat - d.hipY, L = d.leg, A1 = d.arm; T[$plant] = 0; T[$lift] = y; T[$fwd] = -.16; const br = sin(t*1.5);
    T[$hx] = lerp(-.06, -.50, back); T[$cx] = lerp(.34 + .012*br, .16 + .012*br, back); T[$nx] = lerp(-.20, .10, back) + .05*n1(a, .1); T[$ny] = .35*n1(a, .07, 9); T[$nz] = .10*n1(a, .06, 2);
    /* feet: flat on the ground in front. worked out against the tilt of the hips so that they stay put */
    const f = (q, o, yy, z, toe, kn) => { const h = T[$hx], Y = yy, Z = z, c = cos(h), s = sin(h); foot(T, q, o, (Y*c + Z*s)/L*1, (-Y*s + Z*c)/L, toe, kn); }; const fy = d.ank*.95 - seat;
    for (const q of [1, -1]) { const z = lerp(L*(q > 0 ? .62 : .54), L*(q > 0 ? .97 : .66), back); f(q, lerp(-.02, .06, back), fy, z, 0, lerp(.05, .25, back)); const i = q > 0 ? $l : $r; T[i+3] = -(q > 0 ? .28*back : 0) - .02; }
    const ha = (q, x, yy, z, e) => hand(T, q, x, yy, z, e, .2); ha(1, lerp(-.26, .42, back), lerp(-.42, -.90, back), lerp(.80, -.42, back), lerp(1.2, .4, back)); ha(-1, lerp(-.20, .42, back), lerp(-.50, -.90, back), lerp(.80, -.42, back), lerp(1.2, .4, back)); a.flatFeet = 1;
  };
  ACT.ride = (a, T) => { ACT.sit(a, T); T[$cx] += .05; };
  ACT.talk = (a, T) => { ACT.idle(a, T); const t = a.t, k = a.temper, s = a.talking > .02 ? 1 : 0; a.gs = damp(a.gs || 0, s, 4, B.dt); const g = a.gs*k, A1 = S(.05, .5, n1(a, .55, 1)), B1 = S(.05, .5, n1(a, .5, 5)); T[$nx] += .05*sin(t*4.3)*g; T[$nz] += .09*sin(t*1.3)*(.5+g*.5); T[$cx] += .03*sin(t*2.1)*g; T[$cy] += .10*n1(a, .4, 4)*g;
    for (const [q, m] of [[1, A1], [-1, B1]]) { const i = q > 0 ? $L : $R, e = m*g; T[i] = lerp(T[i], .34 + .12*sin(t*3.1 + q), e); T[i+1] = lerp(T[i+1], -.36 + .12*sin(t*4.7 + q*2), e); T[i+2] = lerp(T[i+2], .56, e); T[i+4] = lerp(T[i+4], -.6 + .4*sin(t*3.7), e); } };
  ACT.wave = (a, T) => { ACT.idle(a, T); const w = sin(a.t*8.5); hand(T, -1, .42 + .22*w, .80, .12, 1, .1); T[$cz] = -.07; T[$nz] = .08; T[$brow] = .6; };
  ACT.sleep = (a, T) => { ACT.sit(a, T); T[$cx] = .42 + .03*sin(a.t*.9); T[$nx] = .55 + .04*sin(a.t*.9); a.dozing = 1; };
  ACT.carry = (a, T) => { ACT.walk(a, T); const k = clamp(a.v/1.2), ph = a.ph*TAU, st = 1 - k; T[$hx] = .30; T[$cx] = .42 + .015*sin(a.t*2.2)*st; T[$nx] = -.50; T[$lift] -= .075; T[$rol] = -.085*sin(ph)*k; T[$hz] = .05*sin(ph)*k; T[$cy] *= .4; T[$ny] *= .4; for (const q of [1, -1]) hand(T, q, .02, -.06 + .02*sin(ph*2)*k, .52, .55, .5); };
  ACT.plant = (a, T) => { const t = a.once || 0, dn = S(0, .22, t)*(1 - S(1.05, 1.4, t)), pat = t > .3 && t < 1.05 ? abs(sin((t-.3)*TAU*2)) : 0, d = a.d; T[$lift] = -d.leg*.70*dn; T[$fwd] = -.06*dn; T[$hx] = .24*dn; T[$cx] = .42*dn; T[$nx] = .10*dn; for (const q of [1, -1]) { const i = q > 0 ? $L : $R; T[i] = lerp(.2, -.06, dn); T[i+1] = lerp(-.93, -.88 + .10*pat, dn); T[i+2] = lerp(.1, .34 + .03*q, dn); T[i+3] = .7; T[i+4] = -.6*dn; } };
  ACT.pick = (a, T) => { const t = a.once || 0, dn = S(0, .2, t)*(1 - S(.35, .65, t)), up = S(.4, .7, t)*(1 - S(1.5, 1.9, t)), d = a.d; T[$lift] = -d.leg*.40*dn; T[$hx] = .5*dn; T[$cx] = .55*dn - .06*up; T[$nx] = .30*up - .1*dn; hand(T, -1, lerp(.18, .02, max(dn, up)), lerp(-.93, -.90, dn) + (.78*up), .10 + .35*dn + .52*up, .5, -.4*up); hand(T, 1, lerp(.19, .0, up), -.93 + .62*up, .10 + .50*up, .5, 0); T[$brow] = up; };
  ACT.work = (a, T) => ACT.idle(a, T);

  /* ---- shared pieces of clothing ---- */
  const near2 = (y, j, w, lo, hi) => { const k = S(j - w, j + w, y); return k <= 0 ? lo : k >= 1 ? hi : [hi, k, lo, 1 - k]; };           // soft join at height j
  /* a sleeve from shoulder to wrist. r: [shoulder, elbow, wrist] */
  function sleeve(s, d, q, r, col, { cuff = null, seg = 9, pad = .02, p = 2, out = 0, inside = null } = {}) {
    const u = q > 0 ? UL : UR, X = q*d.shW, y0 = d.shY - d.arm, ye = d.shY - d.up, R = [[y0 + .005, r[2]*.72, r[2]*.72], [y0 + .005, r[2], r[2]]]; if (cuff) R.push([y0 + .055, r[2]*1.02, r[2]*1.02], [y0 + .055, r[2]*.93, r[2]*.93]); R.push([lerp(y0, ye, .55), lerp(r[2], r[1], .55), lerp(r[2], r[1], .55)], [ye - .03, r[1], r[1]], [ye + .03, r[1]*1.02, r[1]*1.02], [lerp(ye, d.shY, .55), lerp(r[1], r[0], .7), lerp(r[1], r[0], .7)], [d.shY - .01, r[0], r[0]*1.05], [d.shY + r[0]*.62, r[0]*.74, r[0]*.8], [d.shY + r[0]*.95, .004, .004]);
    const e = R.length; const rings = R.map(([y, a, b], i) => [y, a, b, X + q*out*(i < 3 ? 1 : 0) - (i >= e-2 ? q*pad : 0), 0, p]);
    s.part((x, y) => { if (y > d.shY + r[0]*.3) return [u, .6, CHEST, .4]; return near2(y, ye, .055, u+1, u); }, g => loft(g, rings, seg, (i, j) => j === 0 ? inside || B.mixc(col, '#0a1440', .45) : cuff && j <= 1 ? cuff : typeof col === 'function' ? col(i, j) : col));
  }
  /* a mitten of a hand, with a thumb. k: size */
  function mitt(s, d, q, col, k = 1) { const u = q > 0 ? HL : HR, X = q*d.shW, y = d.shY - d.arm; s.part(u, g => { loft(g, [[y - .105*k, .004, .004, 0, .012*k], [y - .096*k, .018*k, .026*k, 0, .012*k], [y - .06*k, .024*k, .038*k, 0, .006*k], [y - .025*k, .021*k, .030*k], [y + .02, .018*k, .022*k]].map(r => [r[0], r[1], r[2], X, r[4]||0]), 7, col); g.color(col); g.tube([[X, y - .02*k, .022*k], [X - q*.006, y - .045*k, .048*k], [X - q*.010, y - .066*k, .056*k]], t => .013*k*(1 - t*.45), 5); }); }
  /* trousers or stockings: r [top, knee, ankle] */
  function leg(s, d, q, r, col, seg = 8) { const t = q > 0 ? TL : TR, X = q*d.hipW, yk = d.hipY - d.thigh, ya = d.hipY - d.leg; s.part((x, y) => near2(y, yk, .05, t+1, t), g => loft(g, [[ya - .01, r[2], r[2]], [lerp(ya, yk, .5), lerp(r[2], r[1], .7)*1.06, lerp(r[2], r[1], .7)*1.1, 0, -.008], [yk - .03, r[1], r[1]], [yk + .03, r[1]*1.03, r[1]*1.03, 0, .004], [lerp(yk, d.hipY, .6), r[0]*.96, r[0]], [d.hipY + .03, r[0], r[0]], [d.hipY + .06, .004, .004]].map(a => [a[0], a[1], a[2], X, a[4]||0]), seg, typeof col === 'function' ? col : () => col)); }
  /* a boot, sole and all, standing on y = 0. h: how far up the shin */
  function boot(s, d, q, { c, sole = '#0a1440', w = .052, l = .115, h = .15, top = .062, cuff = null, toe = .045 }) {
    const o = q > 0 ? OL : OR, X = q*d.hipW, a = d.ank, base = d.hipY - d.leg - a, R = [[0, .004, .004, 0, toe], [0, w, l, 0, toe], [.026, w*1.04, l*1.03, 0, toe], [.026, w*.97, l*.95, 0, toe], [.052, w*.96, l*.90, 0, toe*.92], [.074, w*.93, l*.80, 0, toe*.64], [a + .008, w*.90, l*.68, 0, toe*.34], [a + .030, w*.88, l*.59, 0, toe*.10], [a + .060, w*.89, w*1.05, 0, -.004], [a + h*.8, top*.96, top, 0, -.004]]; if (cuff) R.push([a + h*.8, top*1.10, top*1.14, 0, -.004]); R.push([a + h, top*(cuff ? 1.12 : 1), top*(cuff ? 1.16 : 1.04), 0, -.004], [a + h, top*.7, top*.7, 0, -.004]);
    s.part((x, y) => near2(y - base, a + .035, .03, o, o-1), g => loft(g, R.map(r => [r[0] + base, r[1], r[2], X + r[3], r[4], 2.3]), 10, (i, j) => j < 2 ? sole : cuff && j >= 9 ? cuff : typeof c === 'function' ? c(i, j) : c));
  }
  /* a torso: rings from hip to neck */
  function trunk(s, d, rings, col, seg = 14) { s.part((x, y) => { const k = S(d.waist - .06, d.waist + .10, y); return k <= 0 ? HIPS : k >= 1 ? CHEST : [CHEST, k, HIPS, 1 - k]; }, g => loft(g, rings, seg, col)); }
  const frontOf = rings => (x, y, up = 0) => { let i = 0; while (i < rings.length - 2 && rings[i+1][0] < y) i++; const a = rings[i], b = rings[i+1], t = clamp((y - a[0]) / ((b[0] - a[0]) || 1)), rx = lerp(a[1], b[1], t), rz = lerp(a[2], b[2], t), z = lerp(a[4]||0, b[4]||0, t); return [x, y, z + (rz + up) * sqrt(max(.04, 1 - (x/(rx + up))**2))]; };
  /* a flat strip along pts [[x,y],...], w wide, lying on a surface */
  const strip = (g, f, pts, w, up, col) => { const n = pts.length - 1, e = (u, v) => { const i = min(n, round(v*n)), a = pts[max(0, i-1)], b = pts[min(n, i+1)], l = hypot(b[0]-a[0], b[1]-a[1]) || 1, nx = (b[1]-a[1])/l, ny = -(b[0]-a[0])/l, k = (u - .5)*w; return f(pts[i][0] + nx*k, pts[i][1] + ny*k, up); }; const a = pts[0], b = pts[n], fl = b[1] < a[1]; surf(g, (u, v) => e(u, v), 1, n, col, { wrap: false, flip: !fl ? true : false }); };

  /* ============================================================ Near ============================================================ */
  KIND.near = {
    dims: { ank: .085, shin: .215, thigh: .235, hipW: .078, hipY: .528, waist: .63, shW: .150, shY: .975, up: .185, fore: .185, neckY: 1.035, headY: 1.075, headZ: .01, neckZ: 0 },
    shape(a) { a.stance = { w: 1.15, splay: .24, stag: 0 }; a.temper = 1.1; },
    build(a, s, d) {
      const C1 = '#e8762c', C2 = '#cc591b', C3 = '#f08d45', C4 = '#b34912', SKIN = '#f0c39c', HAIRC = '#2e1a1e', BOOT = '#7a4526', WOOL = '#b3301c', WOOL2 = '#d9512c', HORN = '#f3dcb4';
      /* the coat: body, half belt, pocket flaps, toggles */
      s.group('coat', {}); trunk(s, d, [[.585,.166,.138],[.64,.160,.132],[.72,.160,.130],[.80,.163,.130],[.88,.166,.126,0,-.004],[.88,.170,.130,0,-.004],[.945,.166,.122,0,-.004],[.995,.135,.106,0,-.004],[1.03,.098,.090,0,-.002],[1.055,.074,.076],[1.055,.05,.05]], (i, j) => j === 5 ? C2 : j > 5 ? C3 : C1);
      a.skirts.push(new Skirt(s, { n: 18, m: 6, y0: .625, y1: .335, top: [.163, .136, 0], hem: [.292, .258, -.012], leg: .086, stiff: .95, col: (i, j) => j === 0 ? C4 : j === 1 ? C1 : i === 8 || i === 9 ? '#dd6b24' : C1, inner: (i, j) => i % 2 ? '#f6b27c' : '#f9c79a', thick: .010 }));
      s.group('bits', {}); s.part(HIPS, g => { surf(g, (u, v) => { const an = PI + (u - .5)*1.9, r = .012; return [sin(an)*(.166 + r), .615 + v*.045, cos(an)*(.140 + r)]; }, 8, 1, C4, { wrap: false }); for (const q of [1, -1]) g.push().move(q*.085, .637, -.146).rotX(-PI/2).color(HORN).cyl(.016, .016, .012, 7).pop(); });
      s.part((x, y) => y > .7 ? CHEST : HIPS, g => { for (const y of [.90, .80, .70]) { const z = .132 - (y < .75 ? .002 : 0); g.color(C4).push().move(0, y, z).box(.135, .012, .010).pop(); g.color(HORN).push().move(.012, y, z + .012).rotZ(PI/2).cyl(.012, .012, .06, 6).pop(); } });
      for (const q of [1, -1]) { s.group('sleeve' + q, {}); sleeve(s, d, q, [.070, .066, .082], C1, { cuff: C4, seg: 9, pad: .03, p: 2.1, inside: '#8a340e' }); }
      s.group('hands', {}); for (const q of [1, -1]) mitt(s, d, q, SKIN, .92);
      s.group('legs', {}); for (const q of [1, -1]) leg(s, d, q, [.054, .047, .036], '#4a2a2a');
      s.group('boots', {}); for (const q of [1, -1]) boot(s, d, q, { c: BOOT, sole: '#3d2018', w: .055, l: .105, h: .135, top: .066, cuff: '#a8683c', toe: .038 });
      /* head */
      const k = skull({ y: 1.065, h: .285, w: .132, d: .132, z: .012, jaw: 1.15 }); s.group('face', {}); face(s, k, { skin: SKIN, line: '#3a1c1c', eye: { x: .40, t: .40, w: .017, h: .024, r: .0135, white: null, iris: '#2a1418', flat: 0, lid: 0 }, brow: { up: .045, w: .024, h: .006, t: .009, c: HAIRC }, nose: { t: .285, w: .011, flat: 1, c: '#c98a68' }, mouth: { t: .13, w: .022, h: .004, c: '#8a3a2a', in: '#6a2420' }, ear: .030 });
      s.group('hair', {}); s.piv[HAIR] = [0, 1.20, .012]; s.part(HEAD, g => { const jag = a => { const f = cos(a); return 1.065 + .285*(f > .55 ? .60 + .10*S(.55, 1, f) + .05*sin(a*9) : f > -.1 ? .40 : .18) + .016*sin(a*8); }; shell(g, k, jag, () => HAIRC, { seg: 20, rows: 5, out: 1.10, lift: .014, tuft: (a, v) => 1 + .05*sin(a*5 + v*5)*(1-v*.6) }); }); s.part(HAIR, g => {
        for (const [a, y, l, u, o, r] of [[2.6,1.325,.14,.02,.10,.048],[-2.7,1.315,.14,.01,.10,.048],[PI,1.29,.15,-.03,.11,.048],[1.85,1.29,.13,-.01,.09,.044],[-1.85,1.285,.13,-.01,.09,.044],[2.35,1.21,.12,-.055,.075,.042],[-2.35,1.205,.12,-.055,.075,.042],[3.0,1.19,.12,-.06,.07,.042],[1.45,1.20,.09,-.055,.03,.030],[-1.45,1.20,.09,-.055,.03,.030]]) { const x = sin(a), z = cos(a), k0 = k.ring(y), p = [x*k0[1]*.80, y, k0[4] + z*k0[2]*.80]; lock(g, [p, [p[0] + x*o*.62, y + u*.45 + .012, p[2] + z*o*.62 - .010], [p[0] + x*o*1.1, y + u*.85 + .006, p[2] + z*o*1.1 - l*.24], [p[0] + x*o*1.25, y + u - .012, p[2] + z*o*1.25 - l*.50]], r, HAIRC, 6, .03); }
        for (const [x, z, h, b, r] of [[.035,.06,.045,.17,.044],[-.045,.045,.030,.15,.042],[.0,.0,.055,.15,.046]]) lock(g, [[x*.7, 1.325, z + .02], [x, 1.352 + h*.55, z - .025], [x*1.25, 1.350 + h, z - .085], [x*1.4, 1.335 + h, z - b]], r, HAIRC, 6, .03); });
      /* the hood. it is modelled up, over the head; mostly it hangs down the back, upside down */
      s.group('hood', {}); s.piv[HOOD] = [0, 1.02, -.075]; s.part(HOOD, g => { const f = (u, v) => { const an = (u - .5)*TAU*.80 + PI, sx = sin(an), cz = cos(an), t = v, r = .190*sqrt(max(.0004, 1 - pow(t, 2.6)*.995)) * (1 - .30*pow(1-t, 3)); return [sx*r*.98, 1.02 + .37*t + .05*t*t*max(0, -cz), -.012 + cz*r*1.03 - .055*pow(t, 3)]; }; surf(g, f, 14, 7, (i, j) => i === 0 || i === 13 ? C4 : C1, { wrap: false }); surf(g, (u, v) => { const p = f(u, v); return [p[0]*.945, 1.02 + (p[1]-1.02)*.965, -.012 + (p[2]+.012)*.945]; }, 14, 7, () => '#f6b27c', { wrap: false, flip: true }); });
      /* the scarf: twice round the neck, and a long tail */
      s.group('scarf', {}); s.part((x, y) => [CHEST, .5, NECK, .5], g => { surf(g, (u, v) => { const a = u*TAU, b = v*TAU, R = .088, r = .037; return [sin(a)*(R + r*cos(b))*1.06, 1.052 + r*.95*sin(b) + .016*sin(a*2 + .6) - .008*cos(a), cos(a)*(R + r*cos(b))*1.0 + .004]; }, 16, 6, (i, j) => (i >> 1) % 4 === 0 ? WOOL2 : WOOL, { wrap: true, flip: false }); });
      const stripes = (i, j) => j > 9 ? (j === 11 ? '#f3dcb4' : WOOL2) : WOOL; a.ribbons.push(a.scarf = new Ribbon(s, { n: 15, seg: .098, at: [.088, 1.050, -.050], w: u => .032 + .022*S(0, .6, u), col: (i, j) => j === 12 ? WOOL2 : j >= 10 && j % 2 === 0 ? HORN : WOOL, inner: (i, j) => j >= 10 && j % 2 === 0 ? HORN : '#93230f', body: .175, drag: 3.4 })); a.ribbons.push(new Ribbon(s, { n: 7, seg: .07, at: [.096, 1.035, -.02], w: u => .030 + .020*u, col: (i, j) => j === 4 ? HORN : WOOL, inner: () => '#93230f', body: .165, seed: 2.2, drag: 3.2 }));
      s.group('wings', { when: a => a.open > .02 }); a.wings = new Wings(s);
    },
    after(a, W, dt, p) { const hu = a.hu = damp(a.hu || 0, p[$hood], 5, dt), wm = a.windM, wk = a.wet > .5 ? .2 : 1, HS = lerp(1, .70, hu); joint(W, HAIR, W, HEAD, 0, a.s.piv[HAIR][1]-a.s.piv[HEAD][1], a.s.piv[HAIR][2]-a.s.piv[HEAD][2], a.hr[0]*.55, 0, a.hr[2]*.55, HS); spring(a.hd, 0, clamp(wm[1]*.05 + max(0, -wm[2])*-.006, -.25, 1.3)*wk, 90, 8, dt); const dn = -1.95 + a.hd[0]*.9; joint(W, HOOD, W, CHEST, 0, a.s.piv[HOOD][1] - a.d.waist, a.s.piv[HOOD][2], dn, 0, 0, .88, .44, .80); if (hu > .01) { const e = S(.1, .9, hu), h = HOOD*12; joint(F, 0, W, HEAD, 0, a.s.piv[HOOD][1] - a.s.piv[HEAD][1], a.s.piv[HOOD][2] - a.s.piv[HEAD][2] - .008, 0, 0, 0, 1.03, 1, 1); for (let i = 0; i < 12; i++) W[h+i] = lerp(W[h+i], F[i], e); } },
  };

  /* Near does what the player does */
  function nearInit() {
    const a = A.near = A.make('near', { seed: 7 }), P = B.player; a.keep = true; a.rate = 13; a.groundY = null; let one = null, oneT = 0; a.flapAt = 9; a.fell = 0;
    a.play = (act, secs) => { one = act; oneT = secs; a.once = 0; };
    a.step = (f, soft) => { if (P.mode === 'walk' || P.mode === 'sink') B.emit('step', { x: f.x, z: f.z, kind: P.on ? 'built' : P.wet > .1 ? 'water' : B.land.kind(f.x, f.z), soft: soft || 0, run: a.run }); };
    B.on('flap', () => { a.flapAt = 0; }); B.on('open', () => { a.flapAt = min(a.flapAt, .24); }); B.on('land', ({ v, h }) => { a.sq[1] -= clamp(v*.21, .5, 5.2); a.hard = v > 17 ? .55 : 0; if (a.hard) a.hd[1] += 9; }); B.on('planted', (id, x, z) => { if (P.pace < .6) { a.play('plant', 1.35); P.yaw = atan2(x - P.x, z - P.z); } }); B.on('thing', () => { a.play('pick', 1.9); });
    a.over = (p, dt) => { const s = a.sq[0]; if (s < -.02 && P.mode === 'walk') { const k = clamp(-s*2.4); for (const i of [$L, $R]) { p[i] = lerp(p[i], .62, k*.8); p[i+1] = lerp(p[i+1], s < -.16 ? -.95 : -.55, k*.8); p[i+2] = lerp(p[i+2], s < -.16 ? .5 : .30, k*.8); p[i+3] = 1; } } };
    a.drive = dt => {
      const m = P.mode, f = a.ground; a.x = P.x; a.y = P.y; a.z = P.z; a.yaw = P.yaw; a.given = [P.vx, m === 'walk' || m === 'sit' ? 0 : P.vy, P.vz]; a.riding = P.on && P.on.moving; a.fly = P; a.flapAt += dt; a.fell = m === 'air' && P.vy < -1 ? a.fell + dt : 0; a.wet = m === 'sink' ? 1 : P.wet > .8 ? .8 : 0; a.level = 1.05; a.sitting = m === 'sit' ? P.sat : m === 'ride' ? 5 : 0; a.ground = m === 'walk' || (m === 'sink' && P.floor); a.hidden = !!P.hidden;
      let act = m === 'walk' ? (P.carry ? 'carry' : P.pace > .28 ? 'walk' : P.busy ? 'talk' : 'idle') : m; if (one) { a.once += dt; oneT -= dt; if (oneT <= 0 || P.pace > .8 || m !== 'walk') one = null; else act = one; } a.act = act; a.rate = act === 'glide' ? 12 : act === 'sit' ? 5.5 : act === 'plant' || act === 'pick' ? 16 : 11;
      a.hard = P.pace > 1 ? 0 : max(0, a.hard - dt); spring(a.sq, 0, a.hard > .12 ? -.24 : 0, a.hard ? 150 : 110, a.hard ? 19 : 13, dt); a.sq[0] = max(a.sq[0], -.27); spring(a.op, 0, m === 'glide' ? 1 : 0, 260, 20, dt); a.open = max(0, a.op[0]); a.sweep = damp(a.sweep || 0, m === 'glide' ? S(.30, .95, P.pitch) : 0, 6, dt); a.fast = S(12, 38, P.speed); a.floorY = m === 'walk' || m === 'sit' || (m === 'sink' && P.floor) ? .012 : null; a.groundY = m === 'glide' ? null : B.land.h(P.x, P.z);
      /* what catches the eye */
      const who = B.story && B.story.talking, other = who && (A.people[who] || B.fauna && B.fauna[who]); if (other) a.look = [other.x, other.y + (other.d ? (other.sitH || other.d.headY + .1)*other.scale : .3), other.z]; else { const n = B.act.now; a.look = n && m === 'walk' && !P.busy ? (n.at ? n.at() : [n.x, n.y, n.z]) : null; }
      const nt = B.gl.env.uNight || 0, sh = .30 + .16*nt + .10*S(20, 90, a.far || 0); for (const o of a.o) o.glow = sh; a.update(dt);
    };
  }

  /* ============================================================ everybody else ============================================================ */
  const ease = x => x*x*(3-2*x);
  /* run through a list of [time, a, b, c, ...] rows and give the mixture at c (0..1, round and round) */
  const keys = (c, K) => { let i = 0; while (i < K.length - 1 && K[i+1][0] <= c) i++; const a = K[i], b = K[(i+1) % K.length], t1 = i === K.length - 1 ? 1 : b[0], t = ease(clamp((c - a[0]) / (t1 - a[0] || 1))), o = []; for (let j = 1; j < a.length; j++) o.push(lerp(a[j], b[j], t)); return o; };
  const skirt = (a, s, o) => { const k = new Skirt(s, o); a.skirts.push(k); return k; };
  const plain = c => () => c, hemmed = (c, h, n = 1) => (i, j) => j < n ? h : c;
  const cone = (g, y, r, h, top, under, seg = 16, dip = .0) => { loft(g, [[y + .02 + dip*.6, r*.30, r*.30], [y - dip, r*.985, r*.985], [y - dip, r, r], [y - dip + .016, r*.985, r*.985], [y + h*.22, r*.70, r*.70], [y + h*.62, r*.36, r*.36], [y + h, .015, .015], [y + h + .004, .002, .002]], seg, (i, j) => j === 0 ? under : j < 3 ? under : typeof top === 'function' ? top(i, j) : top); };
  const bundle = (g, x, y, z, r, c, c2) => { g.push().move(x, y, z).color(c).blob(r, .10, 3, 1, .82).pop(); lock(g, [[x, y + r*.7, z], [x + r*.3, y + r*1.05, z], [x + r*.75, y + r*1.0, z + .02]], r*.22, c2, 5, .15); lock(g, [[x, y + r*.7, z], [x - r*.3, y + r*1.08, z], [x - r*.7, y + r*1.12, z - .02]], r*.22, c2, 5, .15); };

  /* ---- Watchet: eleven, made of elbows, in somebody else's jersey and somebody else's boots. hair like a wave about to break ---- */
  KIND.watchet = {
    dims: { ank: .085, shin: .275, thigh: .275, hipW: .072, waist: .70, shW: .128, shY: .985, up: .215, fore: .205, neckY: 1.055, headY: 1.085, headZ: .01 },
    shape(a) { a.stance = { w: 1.5, splay: .42, stag: .05 }; a.temper = 2.1; a.neckK = 14; a.walk = 1.9; a.run0 = 5.4; },
    build(a, s, d) {
      const SK = '#c6e4f6', W = '#eff7fc', ST = '#4a8ad8', SH = '#2b57b0', BT = '#173a8c', HA = '#2f6cc8', LN = '#143a80';
      s.group('jersey'); trunk(s, d, [[.60,.135,.112],[.60,.160,.135],[.655,.166,.140],[.71,.160,.136],[.765,.154,.128],[.82,.150,.122],[.875,.148,.116],[.93,.143,.108],[.985,.118,.094],[1.03,.082,.078],[1.062,.066,.068],[1.062,.045,.045]], (i, j) => j === 0 || j > 9 ? ST : j > 8 ? ST : j % 2 ? W : ST, 14);
      s.part((x, y) => y > .8 ? CHEST : HIPS, g => { const P = []; for (let i = 0; i <= 14; i++) { const t = i/14*TAU, sx = sin(t), cz = cos(t), y = .82 + sx*.17; P.push([sx*.155 + .0, y + .02*cz, cz*.150]); } for (const o of [0, .026]) { g.color(o ? '#d5e6f3' : '#b9d2ea').tube(P.map(p => [p[0]*1.05, p[1] - o, p[2]*1.05]), .015, 5); } });
      for (const q of [1, -1]) { s.group('arm' + q); s.part((x, y) => near2(y, d.shY - d.up, .035, q > 0 ? FL : FR, q > 0 ? UL : UR), g => loft(g, [[d.shY - d.arm, .020, .021], [d.shY - d.up - .10, .024, .026], [d.shY - d.up - .025, .023, .024], [d.shY - d.up, .031, .031, 0, -.004], [d.shY - d.up + .03, .025, .026], [d.shY - .06, .03, .03]].map(r => [r[0], r[1], r[2], q*d.shW, r[4]||0]), 8, SK)); mitt(s, d, q, SK, .98);
        const X = q*d.shW, y0 = d.shY - d.up; s.part((x, y) => y > d.shY + .02 ? [q > 0 ? UL : UR, .6, CHEST, .4] : q > 0 ? UL : UR, g => loft(g, [[y0 + .045, .044, .044], [y0 + .045, .066, .066], [y0 + .085, .066, .066], [y0 + .125, .062, .062], [y0 + .165, .060, .060], [d.shY - .005, .058, .060], [d.shY + .035, .040, .046], [d.shY + .052, .003, .003]].map((r, i) => [r[0], r[1], r[2], X - (i > 5 ? q*.02 : 0)]), 9, (i, j) => j === 0 ? LN : j % 2 ? ST : W)); }
      s.group('legs'); for (const q of [1, -1]) s.part((x, y) => near2(y, d.hipY - d.thigh, .04, q > 0 ? SL : SR, q > 0 ? TL : TR), g => loft(g, [[.10, .024, .025], [.22, .028, .031], [d.hipY - d.thigh - .035, .025, .026], [d.hipY - d.thigh, .037, .040, 0, .006], [d.hipY - d.thigh + .035, .028, .030], [.55, .036, .038], [.64, .04, .04]].map(r => [r[0], r[1], r[2], q*d.hipW, r[4]||0]), 8, SK));
      s.group('shorts'); for (const q of [1, -1]) s.part((x, y) => near2(y, d.hipY - .02, .06, q > 0 ? TL : TR, HIPS), g => loft(g, [[.425, .05, .05], [.425, .098, .102], [.445, .098, .102], [.54, .092, .102], [.63, .092, .112], [.68, .08, .10]].map(r => [r[0], r[1], r[2], q*(d.hipW + .006)]), 10, (i, j) => j === 0 ? LN : j === 1 ? '#dcebf7' : SH));
      s.group('boots'); for (const q of [1, -1]) boot(s, d, q, { c: BT, sole: '#e3eef8', w: .062, l: .122, h: .165, top: .068, cuff: '#e3eef8', toe: .046 });
      const k = skull({ y: 1.075, h: .265, w: .122, d: .124, z: .012, jaw: 1.0 }); s.group('face'); face(s, k, { skin: SK, line: LN, eye: { x: .42, t: .43, w: .031, h: .031, r: .016, flat: .1 }, brow: { up: .052, w: .028, h: .010, t: .010, c: '#2f6cc8', tilt: -.15 }, nose: { t: .30, w: .016, l: .030, up: .09 }, mouth: { t: .155, w: .042, h: .010 }, ear: .042 });
      s.group('hair'); s.part(HEAD, g => shell(g, k, a => 1.075 + .265*(cos(a) > .5 ? .74 : cos(a) > -.2 ? .52 : .26) + .020*sin(a*8 + .8), plain(HA), { seg: 18, rows: 4, out: 1.08, lift: .012 }));
      s.piv[HAIR] = [0, 1.31, -.02]; s.part((x, y) => y > 1.34 ? HAIR : HEAD, g => { const W0 = [[-.055, 1.27], [-.100, 1.36], [-.090, 1.445], [-.030, 1.500], [.045, 1.505], [.105, 1.465], [.128, 1.405], [.098, 1.368]], crest = (x, k0, r, lean) => { const P = W0.map(([z, y], i) => [x*(1 + i*.10), 1.27 + (y-1.27)*k0, z*lean + (1-lean)*-.04]); g.color(HA).tube(P, t => r*(t < .3 ? .8 + t*.7 : 1.01*pow(1.04 - t, .55) + .1), 7); const Q = P.slice(4).map(p => [p[0], p[1] + .006, p[2] + .004]); g.color('#f6fbfe').tube([[P[3][0], P[3][1] + r*.42, P[3][2] + .03], ...Q], t => r*.80*pow(1.02 - t, .5), 7); lock(g, [Q[0], [Q[0][0], Q[0][1] - .035, Q[0][2] + .028], [Q[0][0], Q[0][1] - .072, Q[0][2] + .014]], r*.42, '#f6fbfe', 5, .05); }; crest(0, 1.06, .056, 1); crest(.060, .90, .048, .92); crest(-.062, .94, .048, .86); });
    },
    hold(a, T, act) { if (act === 'idle' || act === 'talk') { const t = a.t; T[$lift] += .018*abs(sin(t*2.7))*S(.1, .5, n1(a, .4, 2)); T[$hy] += .22*n1(a, .5, 8); T[$hz] += .05*sin(t*1.9); for (const q of [1, -1]) T[(q > 0 ? $L : $R) + 3] = .9; } },
    /* skimming stones, and not keeping still in between */
    work(a, T) {
      const C0 = a.t/6.2, n = floor(C0), c = C0 % 1; if (n % 3 === 2) { ACT.idle(a, T); const b = S(.05, .15, c)*(1 - S(.8, .92, c)), t = a.t; T[$rol] = .16*b*sin(t*3.1); T[$lift] += .01; for (const q of [1, -1]) hand(T, q, lerp(.2, .98, b), lerp(-.93, .10 + .25*q*sin(t*3.1), b), .05, .8, 0); T[$plant] = 1 - .0*b; T[$hz] = .12*b*sin(t*3.1 + .5); a.hop = b; return; }
      ACT.idle(a, T); const [bend, tw, ox, oy, oz, ex, look] = keys(c, [[0, 0,0, .2,-.93,.1, .3, 0], [.10, 1,.1, .05,-.92,.45, .5, 0], [.20, .9,.15, .1,-.85,.35, .5, 0], [.32, .25,-.75, .75,-.30,-.62, 1, 0], [.37, .30,-.80, .78,-.34,-.64, 1, 0], [.42, .35,.55, .62,-.42,.72, .9, 0], [.50, .2,.62, -.1,-.45,.75, .7, 0], [.60, 0,.05, .10,.42,.62, 1, 1], [.88, 0,0, .10,.44,.60, 1, 1], [.97, 0,0, .2,-.93,.1, .3, 0]]);
      T[$lift] -= .17*bend; T[$hx] += .22*bend; T[$cx] += .42*bend; T[$cy] = tw*.75; T[$hy] = tw*.35; T[$ny] = -tw*.8; T[$nx] = .15*bend - .06*look; hand(T, -1, ox, oy, oz, ex, look*.9); hand(T, 1, lerp(.25, .55, bend), lerp(-.9, -.5, bend), .15 - tw*.3, .6, 0); if (look > .5) T[$lift] += .012; T[$brow] = look*.6;
      if (c > .405 && a.skim !== n) { a.skim = n; const h = a.anchor('handR'), f = [sin(a.yaw), cos(a.yaw)]; a.stone = { x: h[12], y: h[13], z: h[14], vx: f[0]*13, vz: f[1]*13, vy: .6, k: 0, rings: [] }; } a.palm = c > .12 && c < .405 ? 1 : 0;
    },
    after(a, W, dt) { joint(W, HAIR, W, HEAD, 0, a.s.piv[HAIR][1]-a.d.headY, a.s.piv[HAIR][2]-.01, a.hr[0]*.8, 0, a.hr[2]*.8);
      const o = a.stone; if (o) { o.vy -= 9*dt; o.x += o.vx*dt; o.y += o.vy*dt; o.z += o.vz*dt; const g = B.land.h(o.x, o.z), lv = max(0, B.land.water(o.x, o.z)); if (o.y < max(g, lv)) { if (g < lv - .1 && o.k < 7) { o.y = lv; o.vy = 1.9 * pow(.80, o.k); o.vx *= .86; o.vz *= .86; o.k++; o.rings.push([o.x, lv + .03, o.z, 0]); } else o.gone = 1; } if (!o.gone) B.spark(o.x, o.y + .05, o.z, .16, '#eef6fc', -1); for (const r of o.rings) { r[3] += dt; const k = r[3]/1.3; if (k < 1) for (let i = 0; i < 9; i++) { const b = i/9*TAU; B.spark(r[0] + sin(b)*k*.8, r[1], r[2] + cos(b)*k*.8, .09, '#eef6fc', (1-k)*.8); } } if (o.gone && !o.rings.some(r => r[3] < 1.3)) a.stone = null; } },
  };

  /* ---- Bice: a hat with a gardener under it ---- */
  KIND.bice = {
    root: true, grip: { L: [0, .93, 0], R: [0, .47, 0] },
    dims: { ank: .085, shin: .24, thigh: .24, hipW: .115, waist: .74, shW: .215, shY: 1.115, up: .245, fore: .235, neckY: 1.19, headY: 1.215, headZ: .015 },
    shape(a) { a.stance = { w: 1.35, splay: .45, stag: 0 }; a.temper = .8; a.walk = 1.15; a.run0 = 2.2; a.lids = .86; },
    build(a, s, d) {
      const SK = '#83b2dd', DR = '#2c55ad', D2 = '#24468f', AP = '#d6e7f5', ST = '#e4eff8', LN = '#102a68', HA = '#c9dcee';
      s.group('dress'); trunk(s, d, [[.60,.262,.225],[.70,.262,.228],[.78,.246,.214],[.88,.232,.196],[.98,.222,.172],[1.07,.205,.146],[1.135,.160,.120],[1.175,.10,.095],[1.20,.075,.08],[1.20,.05,.05]], (i, j) => j > 6 ? AP : (i + j) % 2 ? DR : '#3260bd', 16);
      skirt(a, s, { n: 18, m: 5, y0: .68, y1: .155, top: [.262, .230, 0], hem: [.352, .322, 0], leg: .105, col: (i, j) => j > 1 && cos((i + .5)/18*TAU) > .3 ? AP : j === 1 && cos((i + .5)/18*TAU) > .3 ? '#a9c8e6' : j === 0 ? '#8db8e6' : (i + j) % 2 ? DR : '#3260bd', inner: plain(D2) });
      s.group('apron'); s.part((x, y) => { const k = S(.70, .90, y); return [CHEST, k, HIPS, 1-k]; }, g => { surf(g, (u, v) => { const an = (u-.5)*2.0, y = lerp(.72, 1.05, v), r = lerp(.258, .19, S(.72, 1.05, y)), rz = lerp(.226, .160, S(.72, 1.05, y)), w = lerp(1, .62, S(.85, 1.05, y)); return [sin(an*w)*(r + .014), y, cos(an*w)*(rz + .014)]; }, 8, 5, (i, j) => j === 0 ? '#a9c8e6' : AP, { wrap: false }); surf(g, (u, v) => { const an = u*TAU; return [sin(an)*(.292 - .010*v), .655 + v*.085, cos(an)*(.262 - .012*v)]; }, 18, 1, '#8db8e6'); for (const q of [1, -1]) g.color(AP).tube([[q*.12, 1.04, .165], [q*.135, 1.13, .09], [q*.115, 1.15, -.04], [q*.07, 1.03, -.17]], .014, 5); });
      for (const q of [1, -1]) { s.group('arm' + q); sleeve(s, d, q, [.082, .070, .052], '#3260bd', { cuff: AP, pad: .04 }); mitt(s, d, q, SK, 1.75); }
      s.group('boots'); for (const q of [1, -1]) { leg(s, d, q, [.07, .055, .045], D2); boot(s, d, q, { c: '#1c3470', sole: '#0c1c48', w: .070, l: .128, h: .10, top: .062, toe: .042 }); }
      const k = skull({ y: 1.205, h: .245, w: .132, d: .126, z: .018, jaw: 1.35, cheek: 1.08 }); s.group('face'); face(s, k, { skin: SK, line: LN, eye: { x: .37, t: .43, w: .026, h: .021, r: .0135, flat: .25, hood: .3 }, brow: { up: .036, w: .030, h: .010, t: .013, c: '#dbe8f4', tilt: .12 }, nose: { t: .30, w: .026, l: .038, up: .11 }, mouth: { t: .14, w: .040, h: .009 }, ear: .044 });
      s.group('hair'); s.part(HEAD, g => { shell(g, k, a => 1.205 + .245*(cos(a) > .3 ? .70 : .28), plain(HA), { seg: 16, rows: 4, out: 1.05, lift: .01 }); g.color(HA).push().move(0, 1.265, -.150).sphere(.066, 9, 7).pop(); });
      s.group('hat'); s.piv[EXTRA] = [0, 1.375, 0]; s.part(EXTRA, g => { g.push().move(0, 0, -.015); loft(g, [[1.375, .13, .13], [1.368, .30, .30], [1.340, .455, .455], [1.340, .475, .475], [1.358, .470, .470], [1.392, .30, .30], [1.408, .165, .165], [1.408, .160, .160], [1.445, .156, .156], [1.445, .150, .150], [1.482, .138, .138], [1.512, .085, .085], [1.520, .002, .002]].map((r, i) => i < 6 ? [r[0], r[1], r[2], 0, 0] : r), 20, (i, j) => j < 3 ? '#9fc0e2' : j === 7 ? '#1f49b0' : (i % 2 && j < 6) ? '#d3e3f2' : ST); g.pop(); g.color('#1f49b0'); lock(g, [[.15, 1.43, -.06], [.19, 1.415, -.15], [.20, 1.385, -.24]], .024, '#1f49b0', 5, .5); });
      s.group('spade', { when: a => !a.K.noTool }); s.part(PROP, g => { g.color('#a8c4e2').cyl(.017, .017, .66, 7); g.push().move(0, .26, 0).cyl(.018, .017, .66, 7).pop(); g.push().move(0, .93, 0).rotZ(PI/2).move(0, -.075, 0).cyl(.018, .018, .15, 7).pop(); g.color('#28458c'); surf(g, (u, v) => { const x = (u-.5)*.20*(v < .12 ? .45 + v*4.4 : 1), y = v*.30 - .02; return [x, y, .012 + .03*(1 - (2*u-1)**2) - .02]; }, 4, 5, (i, j) => j === 0 ? '#e6f0f8' : '#28458c', { wrap: false }); surf(g, (u, v) => { const x = (u-.5)*.20*(v < .12 ? .45 + v*4.4 : 1), y = v*.30 - .02; return [x, y, .008 + .03*(1 - (2*u-1)**2) - .02]; }, 4, 5, plain('#1f3876'), { wrap: false, flip: true }); });
    },
    hold(a, T, act) { if (act === 'walk' || act === 'run') { prop(T, -.20, 1.86, -.40, 2.55, 0, 0); grip(T, 0, 1, 0, .05); hand(T, 1, .22, -.90, .14, .5, 0); } else { prop(T, -.40, .0, .14, -.04, .2, .10); grip(T, 0, 1, 0, .40); hand(T, 1, .10, -.74, .36, .9, -.4); } },
    /* digs: lift, drive in, lean back on it, turn it over. stops now and then to look at the mountain */
    work(a, T) {
      ACT.idle(a, T); const C0 = a.t/3.6, n = floor(C0) % 6, c = C0 % 1, [x, y, z, rx, rz, bend, hx, cy, fw] = n === 5 ? keys(c, [[0, -.06,.02,.36, -.10,0, .2, .10,0,0], [.2, -.32,.0,.20, -.02,.06, 0,-.04,0,0], [.85, -.32,.0,.20, -.02,.06, 0,-.05,0,0], [1, -.06,.02,.36, -.10,0, .2,.10,0,0]])
        : keys(c, [[0, -.06,.16,.36, -.12,0, .1,.06,0,0], [.12, -.06,.22,.36, -.10,0, .0,.02,0,0], [.24, -.06,-.17,.38, -.10,0, .65,.20,0,.04], [.42, -.06,-.14,.44, -.72,0, .85,.02,0,-.06], [.58, -.04,.12,.58, -1.02,0, .6,.16,.05,0], [.70, .40,.30,.46, -1.05,.45, .35,.08,.55,0], [.78, .46,.22,.40, -.95,.95, .35,.08,.60,0], [.92, .05,.18,.36, -.3,.05, .15,.06,.05,0]]);
      prop(T, x, y, z, rx, 0, -rz); grip(T, 1, 1, 0, n === 5 && c > .2 && c < .85 ? .1 : 0); T[$lift] -= .10*bend; T[$hx] = hx + .10*bend; T[$cx] = .10 + .28*bend; T[$cy] = cy*.5; T[$hy] = cy*.3; T[$fwd] = fw; T[$nx] = n === 5 ? -.20 : .30; T[$ny] = n === 5 ? .35 : -cy*.3; T[$L+3] = T[$R+3] = .9;
    },
    after(a, W, dt) { spring(a.hd, 0, a.accM[1]*-.004 + a.windM[2]*.012, 60, 6, dt); joint(W, EXTRA, W, HEAD, 0, a.s.piv[EXTRA][1]-a.d.headY, -.015, -.17 + a.hd[0], 0, a.hr[2]*.5 + .03); },
  };

  /* ---- Plunket: buttoned up. a skittle in a greatcoat, with a moustache that arrives first ---- */
  KIND.plunket = {
    grip: { L: [0, .185, 0], R: [-.085, -.01, .02] },
    dims: { ank: .09, shin: .345, thigh: .355, hipW: .095, waist: .98, shW: .200, shY: 1.345, up: .275, fore: .265, neckY: 1.44, headY: 1.475, headZ: .012 },
    shape(a) { a.stance = { w: .85, splay: .55, stag: 0 }; a.temper = .35; a.walk = 1.25; a.run0 = 2.8; a.lids = .80; },
    build(a, s, d) {
      const SK = '#aabfd5', CO = '#3f5a8c', C2 = '#30477a', BR = '#dfeaf4', LN = '#14244e', HA = '#e6eff6', CAP = '#22366a';
      s.group('coat'); trunk(s, d, [[.80,.225,.205],[.90,.238,.222],[1.00,.240,.226],[1.10,.232,.208],[1.20,.216,.180],[1.29,.196,.150],[1.36,.150,.122],[1.40,.098,.098],[1.40,.112,.110],[1.485,.104,.104],[1.485,.07,.07]], (i, j) => j >= 7 ? C2 : CO, 16);
      s.part((x, y) => { const k = S(.92, 1.06, y); return [CHEST, k, HIPS, 1-k]; }, g => { const Z = y => lerp(.224, .165, S(1.02, 1.30, y)); for (const q of [1, -1]) for (let i = 0; i < 5; i++) { const y = .86 + i*.105, x = q*(.075 + .012*i); g.push().move(x, y, Z(y)*sqrt(1 - (x/.235)**2) + .002).rotX(PI/2 - .12).color(BR).cyl(.020, .017, .014, 6).pop(); } g.color(C2); surf(g, (u, v) => { const an = (u-.5)*TAU; return [sin(an)*.246, .905 + v*.05, cos(an)*.230]; }, 16, 1, C2); g.color(BR).push().move(0, .93, .236).box(.07, .062, .014).pop(); for (const q of [1, -1]) g.push().move(q*.195, 1.392, 0).rotZ(-q*.30).scale(1, .3, .8).color(BR).sphere(.072, 8, 5).pop(); });
      skirt(a, s, { n: 18, m: 5, y0: .93, y1: .37, top: [.238, .222, 0], hem: [.292, .274, 0], leg: .115, stiff: 1.5, col: (i, j) => j === 0 ? C2 : i === 0 || i === 17 ? C2 : CO, inner: plain('#7f98c4') });
      for (const q of [1, -1]) { s.group('arm' + q); sleeve(s, d, q, [.082, .070, .066], CO, { cuff: BR, pad: .045 }); mitt(s, d, q, '#eaf2f8', 1.1); }
      s.group('legs'); for (const q of [1, -1]) { leg(s, d, q, [.085, .062, .042], LN); boot(s, d, q, { c: LN, sole: '#0a1330', w: .060, l: .130, h: .12, top: .062, toe: .05 }); }
      const k = skull({ y: 1.475, h: .265, w: .118, d: .126, z: .014, jaw: 1.2 }); s.group('face'); face(s, k, { skin: SK, line: LN, eye: { x: .38, t: .50, w: .025, h: .019, r: .012, flat: .3, hood: .5 }, brow: { up: .036, w: .032, h: .006, t: .018, c: HA, tilt: -.1 }, nose: { t: .36, w: .026, l: .052, up: .13 }, mouth: { t: .13, w: .026, h: .002 }, ear: .044 });
      s.group('moustache'); s.part((x) => HEAD, g => { for (const q of [1, -1]) { lock(g, [[0, 1.553, .158], [q*.055, 1.545, .165], [q*.125, 1.518, .142], [q*.185, 1.488, .105], [q*.225, 1.492, .078], [q*.238, 1.520, .064]], .030, HA, 7, .05); lock(g, [[q*.108, 1.60, .02], [q*.128, 1.555, .03], [q*.122, 1.51, .045]], .024, HA, 5, .2); } });
      s.group('cap'); s.part(HEAD, g => { shell(g, k, a => 1.475 + .265*(cos(a) > .2 ? .84 : .40), plain(HA), { seg: 14, rows: 3, out: 1.04, lift: .006 }); g.push().move(0, 0, .006); loft(g, [[1.668, .128, .134], [1.668, .134, .142], [1.712, .134, .142], [1.712, .137, .145], [1.735, .168, .172, 0, .004], [1.768, .176, .180, 0, .006], [1.786, .150, .155, 0, .004], [1.792, .002, .002]], 16, (i, j) => j === 1 ? '#dfeaf4' : CAP); surf(g, (u, v) => { const an = (u-.5)*2.3, r = lerp(.136, .200, v); return [sin(an)*r*lerp(1, .84, v), 1.676 - v*.030, cos(an)*r + .006]; }, 8, 2, plain('#0f1c44'), { wrap: false, flip: true }); surf(g, (u, v) => { const an = (u-.5)*2.3, r = lerp(.136, .200, v); return [sin(an)*r*lerp(1, .84, v), 1.670 - v*.030, cos(an)*r + .006]; }, 8, 2, plain('#0f1c44'), { wrap: false }); g.color('#ffffff', .2).push().move(0, 1.735, .172).rotX(PI/2 - .3).cyl(.024, .018, .014, 6).pop(); g.pop(); });
      s.group('lantern'); s.part(PROP, g => { g.color('#24407e').push().move(0, -.115, 0).cyl(.062, .056, .03, 9).pop().push().move(0, .055, 0).cone(.062, .055, 9, true).pop(); g.color('#cfe6ff', .75).push().move(0, -.085, 0).cyl(.044, .044, .14, 9).pop(); g.color('#24407e'); for (let i = 0; i < 3; i++) { const b = i/3*TAU + .5; g.tube([[sin(b)*.054, -.09, cos(b)*.054], [sin(b)*.054, .06, cos(b)*.054]], .006, 4); } g.tube([[-.052, .07, 0], [-.05, .15, 0], [0, .185, 0], [.05, .15, 0], [.052, .07, 0]], .007, 5); });
      s.part(PRO2, g => { g.color('#f2f8fc'); g.push().scale(1, .7, 1).blob(.052, .35, 5, 1, .8).pop(); lock(g, [[0, 0, 0], [.02, -.05, .03], [.05, -.10, .03]], .03, '#f2f8fc', 5, .4); });
    },
    hold(a, T, act) { prop(T, .245, .69, .05, 0, 0, 0); grip(T, 1, 0); T[$cx] -= .05; T[$nx] -= .03; if (act === 'idle' || act === 'talk') { const k = act === 'talk' ? .5*(a.gs||0) : 0; hand(T, -1, lerp(-.18, .30, k), lerp(-.70, -.45, k), lerp(-.44, .5, k), 1.1, 0); } },
    /* polishes. holds it up to see. polishes it again. looks out for a ship */
    work(a, T) {
      ACT.idle(a, T); T[$cx] -= .04; const c = (a.t/15) % 1, up = S(.50, .54, c)*(1 - S(.64, .68, c)), sea = S(.72, .76, c)*(1 - S(.94, .98, c)), t = a.t, w = (1-up)*(1-sea);
      prop(T, lerp(lerp(.06, .10, up), .245, sea), lerp(lerp(1.10, 1.55, up), .69, sea), lerp(lerp(.36, .40, up), .05, sea), lerp(.25, 0, up), .4*sin(t*.6)*w, .1*w); grip(T, 1, w, 0, .045*sin(t*7.5)); T[$nx] = lerp(lerp(.32, -.05, up), -.06, sea); T[$ny] = .1*up; T[$cy] = .03*sin(t*7.5)*w; hand(T, -1, lerp(-.02, .12, sea), lerp(-.55, .50, sea), lerp(.5, .52, sea), lerp(.8, 1.2, sea), sea*.9); if (up > .5) T[$brow] = .8; if (sea > .3) { T[$ny] = .35*sin(t*.5); T[$tilt] = -.4; }
    },
    after(a, W) { const i = HR*12; joint(W, PRO2, W, HR, 0, -.06, .035); },
  };

  /* ---- Perse: tall, narrow, bent over a book like a heron over a pond ---- */
  KIND.perse = {
    grip: { L: [.135, -.025, -.01], R: [-.135, -.025, -.01] },
    dims: { ank: .08, shin: .455, thigh: .455, hipW: .068, waist: 1.20, shW: .128, shY: 1.655, up: .335, fore: .325, neckY: 1.735, headY: 1.835, headZ: .02, neckZ: .01 },
    shape(a) { a.stance = { w: .9, splay: .15, stag: .02 }; a.temper = .6; a.walk = 1.1; a.run0 = 2.4; a.lids = .78; a.neckK = 5; },
    build(a, s, d) {
      const SK = '#93abdd', RO = '#16245c', R2 = '#0e1840', LI = '#5f86d6', PA = '#eaf3fa', LN = '#0c1640', HA = '#0b1336';
      s.group('robe'); s.part((x, y) => { if (y > 1.60) return near2(y, 1.72, .05, CHEST, NECK); const k = S(1.02, 1.45, y); return [CHEST, k, HIPS, 1-k]; }, g => loft(g, [[1.02,.128,.112],[1.12,.120,.104],[1.22,.112,.098],[1.32,.112,.096],[1.42,.118,.096],[1.52,.126,.096],[1.61,.122,.090],[1.67,.086,.074],[1.70,.055,.056],[1.70,.080,.078],[1.80,.094,.090,0,-.012],[1.80,.060,.060]], 14, (i, j) => j === 9 ? LI : j === 2 ? LI : j > 9 ? R2 : RO));
      skirt(a, s, { n: 16, m: 7, y0: 1.06, y1: .045, top: [.126, .110, 0], hem: [.215, .235, -.03], leg: .085, stiff: 1.1, col: (i, j) => j === 0 ? LI : j === 1 ? R2 : i % 4 === 1 ? '#1b2c6c' : RO, inner: plain(LI) });
      for (const q of [1, -1]) { s.group('arm' + q); sleeve(s, d, q, [.062, .066, .098], RO, { cuff: LI, pad: .035, inside: LI }); const X = q*d.shW, y = d.shY - d.arm; s.part((x, yy) => yy < y - .02 ? [q > 0 ? FL : FR, .5, HIPS, .5] : q > 0 ? FL : FR, g => { }); mitt(s, d, q, SK, 1.0); }
      s.group('feet'); for (const q of [1, -1]) boot(s, d, q, { c: '#0b1336', sole: LI, w: .042, l: .13, h: .07, top: .040, toe: .055 });
      const k = skull({ y: 1.845, h: .275, w: .094, d: .118, z: .028, jaw: .82, cheek: .92 }); s.group('face'); s.part((x, y) => near2(y, 1.80, .06, NECK, HEAD), g => loft(g, [[1.70, .036, .038, 0, 0], [1.79, .033, .036, 0, .006], [1.90, .036, .040, 0, .016]], 8, SK));
      face(s, k, { skin: SK, line: LN, eye: { x: .44, t: .47, w: .023, h: .0165, r: .0110, flat: .3, hood: .42 }, brow: { up: .042, w: .026, h: .012, t: .007, c: HA, tilt: .1 }, nose: { t: .32, w: .017, l: .060, up: .16 }, mouth: { t: .15, w: .022, h: -.002 }, ear: .036 });
      s.group('specs'); s.part(HEAD, g => { const y = 1.845 + .275*.465, z = k.front(.045, y)[2] + .024; for (const q of [1, -1]) { g.push().move(q*.046, y, z).rotY(q*.22).rotX(PI/2).color(PA, .15).torus(.036, .0055, 14, 5).pop(); g.color(PA, .15).tube([[q*.081, y, z - .008], [q*.098, y + .004, z - .06], [q*.096, y + .006, z - .125]], .004, 4); } g.tube([[-.011, y + .004, z + .002], [0, y + .010, z + .005], [.011, y + .004, z + .002]], .0045, 4); });
      s.group('hair'); s.part(HEAD, g => { shell(g, k, a => 1.845 + .275*(cos(a) > .4 ? .80 : cos(a) > -.3 ? .58 : .22), (i, j) => i === 1 || i === 2 ? PA : HA, { seg: 16, rows: 4, out: 1.05, lift: .008 }); g.color(HA).push().move(0, 2.105, -.075).scale(1, .82, 1).sphere(.070, 10, 7).pop(); g.color(PA).tube([[-.13, 2.175, -.09], [.12, 2.055, -.055]], .006, 5); g.color(PA); surf(g, (u, v) => [-.13 - v*.10 + (u-.5)*.02, 2.175 + v*.055 + (u-.5)*.055*sin(PI*min(1, v*1.1 + .1)), -.09 - v*.01], 2, 5, plain(PA), { wrap: false }); surf(g, (u, v) => [-.13 - v*.10 + (u-.5)*.02, 2.175 + v*.055 + (u-.5)*.055*sin(PI*min(1, v*1.1 + .1)), -.09 - v*.01], 2, 5, plain('#c4d9ee'), { wrap: false, flip: true }); });
      s.group('book'); s.part(PROP, g => { for (const q of [1, -1]) { const f = (u, v) => [q*u*.155, .028*sin(PI*min(1, u*1.25))*(1-u*.4) + .004, (v-.5)*.24]; surf(g, f, 5, 1, (i, j) => PA, { wrap: false, flip: q > 0 }); g.color('#3a66c8').push().move(q*.082, -.018, 0).rotZ(q*.05).box(.170, .012, .262).pop(); g.color('#c5dbef').push().move(q*.080, -.004, 0).rotZ(q*.03).box(.150, .020, .236).pop(); } g.color('#7aa0dc'); for (const q of [1, -1]) for (let i = 0; i < 5; i++) g.push().move(q*.080, .031, -.075 + i*.036).box(.10 - (i === 4 ? .04 : 0), .002, .007).pop(); }); s.part(PRO2, g => { surf(g, (u, v) => [u*.15, .012*sin(PI*u), (v-.5)*.232], 4, 1, plain('#f6fbfe'), { wrap: false, flip: true }); surf(g, (u, v) => [u*.15, .012*sin(PI*u) - .001, (v-.5)*.232], 4, 1, plain('#d9e8f5'), { wrap: false }); });
    },
    hold(a, T, act) { T[$hx] += .04; T[$cx] += .34; T[$nx] -= .10; prop(T, .03, 1.30, .235, -1.05, 0, 0); if (act === 'walk') grip(T, 1, 1); else { const g = act === 'talk' ? (a.gs||0) : 0; grip(T, 1, 1 - .9*g); if (act !== 'talk') hand(T, -1, .1, -.6, .4, .6); } },
    /* reads. turns the page. disagrees with it. turns it back */
    work(a, T) {
      ACT.idle(a, T); const c = (a.t/8) % 1, tn = S(.76, .80, c)*(1 - S(.90, .94, c)); T[$hx] = .05; T[$cx] = .42 + .01*sin(a.t*1.3); prop(T, .0, 1.33, .36, -.42, 0, 0); grip(T, 1, 1 - S(.72, .76, c)*(1 - S(.93, .97, c))); const x = keys(c, [[0, .1], [.76, .0], [.86, -.75], [.93, -.1]])[0]; hand(T, -1, x, -.42, .72, .7, -.3); T[$nx] = .34 + .05*sin(a.t*.4); T[$ny] = .17*sin(a.t*1.15)*(1-tn); a.leaf = S(.78, .88, c); const h = floor(a.t/8) % 3; if (h === 2) { T[$nz] = .14*S(.2, .3, c)*(1 - S(.5, .6, c)); T[$tilt] = -.8; }
    },
    after(a, W) { const p = a.leaf || 0; joint(W, PRO2, W, PROP, 0, .006, 0, 0, 0, lerp(-.06, PI + .06, a.w.work > .5 ? p : 0)); },
  };

  /* ---- Zaffre: all shoulders and forearms, and a long pipe with something hot on the end ---- */
  KIND.zaffre = {
    grip: { L: [0, .30, 0], R: [0, .62, 0] },
    dims: { ank: .09, shin: .37, thigh: .37, hipW: .10, waist: 1.00, shW: .245, shY: 1.405, up: .28, fore: .28, neckY: 1.475, headY: 1.51, headZ: .015 },
    shape(a) { a.stance = { w: 1.75, splay: .35, stag: .05 }; a.temper = .9; a.walk = 1.5; a.run0 = 3.6; },
    build(a, s, d) {
      const SK = '#5f9be0', SH = '#d3e5f4', AP = '#1d2f72', A2 = '#2a4290', TR = '#4468ae', LN = '#0a1a50', HA = '#112258', HO = '#ff9';
      s.group('shirt'); trunk(s, d, [[.80,.150,.120],[.92,.146,.116],[1.02,.150,.120],[1.12,.172,.130],[1.22,.196,.138],[1.32,.212,.136],[1.39,.190,.118],[1.44,.125,.092],[1.465,.082,.074],[1.465,.066,.062]], SH, 16);
      s.part((x, y) => near2(y, 1.49, .04, NECK, HEAD), g => loft(g, [[1.44, .060, .062], [1.50, .053, .056], [1.56, .053, .056]], 9, SK));
      s.group('apron'); s.part((x, y) => { const k = S(.92, 1.08, y); return [CHEST, k, HIPS, 1-k]; }, g => { surf(g, (u, v) => { const y = lerp(.94, 1.34, v), w = lerp(.86, .52, S(.3, 1, v)), an = (u-.5)*2*w*1.35, r = lerp(.158, .215, S(.98, 1.30, y)), rz = lerp(.128, .150, S(.98, 1.25, y)); return [sin(an)*r, y, cos(an)*rz]; }, 8, 5, (i, j) => j === 4 ? A2 : AP, { wrap: false }); surf(g, (u, v) => { const an = u*TAU; return [sin(an)*.162, .965 + v*.045, cos(an)*.132]; }, 16, 1, A2); g.color(A2); for (const q of [1, -1]) g.tube([[q*.09, 1.33, .150], [q*.115, 1.43, .07], [q*.06, 1.47, -.05], [0, 1.44, -.11]], .013, 5); g.push().move(-.02, .99, -.135).rotZ(.5).box(.10, .03, .012).pop().push().move(.02, .97, -.135).rotZ(-.6).box(.10, .03, .012).pop(); });
      skirt(a, s, { n: 16, m: 5, y0: .985, y1: .44, top: [.160, .130, 0], hem: [.230, .215, .02], leg: .122, stiff: 1.25, col: (i, j) => { const f = cos((i + .5)/16*TAU); return f > -.12 ? (j === 0 ? '#5a7ac8' : (i === 7 || i === 8) ? A2 : AP) : null; }, inner: (i, j) => cos((i + .5)/16*TAU) > -.12 ? '#8fa9dc' : null });
      for (const q of [1, -1]) { s.group('arm' + q); const u = q > 0 ? UL : UR, X = q*d.shW, ye = d.shY - d.up, y0 = d.shY - d.arm; s.part((x, y) => near2(y, ye, .05, u+1, u), g => loft(g, [[y0, .033, .035], [y0 + .06, .043, .047], [y0 + .15, .062, .066], [y0 + .22, .060, .064], [ye, .050, .052], [ye + .06, .052, .054], [ye + .12, .054, .056]].map(r => [r[0], r[1], r[2], X]), 9, SK)); s.part((x, y) => y > d.shY + .02 ? [u, .6, CHEST, .4] : u, g => loft(g, [[ye + .05, .055, .055], [ye + .05, .082, .082], [ye + .10, .084, .084], [ye + .10, .076, .078], [ye + .17, .084, .086], [d.shY, .088, .090], [d.shY + .055, .062, .068], [d.shY + .085, .003, .003]].map((r, i) => [r[0], r[1], r[2], X - (i > 5 ? q*.05 : 0)]), 10, (i, j) => j < 2 ? '#a9c8e8' : SH)); mitt(s, d, q, SK, 1.4); }
      s.group('legs'); for (const q of [1, -1]) { leg(s, d, q, [.086, .066, .046], TR); boot(s, d, q, { c: LN, sole: '#050d2c', w: .066, l: .135, h: .15, top: .074, toe: .05 }); }
      const k = skull({ y: 1.515, h: .255, w: .116, d: .122, z: .018, jaw: 1.3, cheek: 1.02 }); s.group('face'); face(s, k, { skin: SK, line: LN, eye: { x: .40, t: .45, w: .027, h: .020, r: .013, flat: .3, white: '#e8f4fc' }, brow: { up: .038, w: .036, h: .008, t: .015, c: HA, tilt: .22 }, nose: { t: .30, w: .022, l: .034, up: .13 }, mouth: { t: .145, w: .036, h: .006 }, ear: .040 }); s.part(EXTRA, () => {});
      s.group('hair'); s.part(HEAD, g => { shell(g, k, a => 1.515 + .255*(cos(a) > .3 ? .80 : cos(a) > -.3 ? .52 : .24), plain(HA), { seg: 16, rows: 4, out: 1.07, lift: .012 }); lock(g, [[0, 1.74, -.06], [.01, 1.82, -.07], [.02, 1.865, -.12], [.03, 1.85, -.19]], .058, HA, 7, .08); lock(g, [[0, 1.75, -.07], [-.03, 1.83, -.09], [-.07, 1.85, -.15]], .045, HA, 6, .08); surf(g, (u, v) => { const an = u*TAU, y = 1.700 + v*.045 - .02*cos(an), r = k.ring(y); return [sin(an)*(r[1]*1.12 + .014), y, r[4] + cos(an)*(r[2]*1.12 + .014)]; }, 16, 1, '#e4f0f9'); lock(g, [[0, 1.735, -.155], [.05, 1.745, -.20], [.09, 1.70, -.245]], .022, '#e4f0f9', 5, .5); lock(g, [[0, 1.735, -.155], [-.02, 1.71, -.21], [-.01, 1.655, -.25]], .022, '#e4f0f9', 5, .5); });
      s.group('goggles'); s.part(HEAD, g => { for (const q of [1, -1]) { g.push().move(q*.048, 1.722, .148).rotY(q*.35).rotX(PI/2 - .32); g.color('#c6dcf0').cyl(.041, .037, .030, 10); g.move(0, .031, 0).color('#1746c0', .25).cyl(.029, .029, .003, 10); g.pop(); } g.color(LN).push().move(0, 1.722, .162).box(.026, .014, .014).pop(); });
      s.group('pipe'); s.part(PROP, g => { g.color('#dbe9f5').cyl(.012, .015, 1.28, 7); g.color('#24407e').push().move(0, .10, 0).cyl(.021, .021, .36, 8).pop(); }); s.group('glob', { glow: .3, id: .33, fixed: 1 }); s.part(PRO2, g => { g.color('#7cc0fa', .3); g.lathe([[.012, -.04], [.045, .0], [.105, .07], [.128, .15], [.110, .23], [.055, .285], [.002, .30]], 12); });
    },
    hold(a, T, act) { prop(T, -.43, 1.62, .13, PI + .04, 0, .02); grip(T, 0, 1, 0, .13); hand(T, 1, .42, -.62, .16, 1.3, .6); if (act === 'talk') T[$L] = lerp(.42, .3, a.gs||0); },
    /* blows, turns, looks at it, blows again */
    work(a, T) {
      ACT.idle(a, T); const c = (a.t/9) % 1, t = a.t, bl = S(.06, .12, c)*(1 - S(.40, .46, c)) + S(.52, .56, c)*(1 - S(.66, .70, c)), look = S(.72, .78, c)*(1 - S(.94, 1, c)); T[$hx] = .02 + .05*look; T[$cx] = .06 - .10*bl + .10*look; T[$nx] = .10 - .02*bl + .20*look; T[$hy] = -.22; T[$cy] = -.10; T[$ny] = .12*look;
      prop(T, lerp(0, -.06, look), lerp(1.565, 1.32, look), lerp(.150, .22, look), lerp(1.86, 1.72, look) + .02*sin(t*2.2), -.05, 0); grip(T, 1, 1, .02*sin(t*5), .02*sin(t*5 + 2)); T[$L+3] = 1; T[$R+3] = 1; a.puff = bl; a.glob = c < .06 ? 0 : S(.08, .46, c)*.62 + S(.52, .70, c)*.38;
    },
    after(a, W, dt) { const on = a.w.work > .3, g = a.gz = damp(a.gz || 0, on ? .38 + .75*(a.glob || 0) : .30, on ? 3 : 1.5, dt), wob = 1 + .05*sin(a.t*5)*(on ? 1 : 0); joint(W, PRO2, W, PROP, 0, 1.27, 0, 0, a.t*1.6, 0, g*wob, g*(1.05 - .1*g), g*wob); a.hot = damp(a.hot || 0, on ? .55 : .25, 1, dt); const o = a.o[a.s.groups.length - 1]; o.glow = a.hot; if (a.far < 50 && on) { const p = a.out(at(W, PROP, 0, 1.42, 0)); B.spark(p[0], p[1], p[2], .75*g, '#9fd8ff', .35*a.hot); } },
  };

  /* ---- Smalt: small, glass, going grey. a bell with feet ---- */
  KIND.smalt = {
    dims: { ank: .055, shin: .155, thigh: .155, hipW: .052, waist: .46, shW: .092, shY: .660, up: .135, fore: .130, neckY: .705, headY: .730, headZ: .008 },
    shape(a) { a.stance = { w: .8, splay: -.12, stag: 0 }; a.temper = .7; a.walk = .85; a.run0 = 2.6; a.neckK = 3.5; },
    build(a, s, d) {
      const G1 = '#2f6cf0', G2 = '#5b93fa', G3 = '#1b46c4', G4 = '#a9ccff', LN = '#0a1c66';
      s.group('dress', { mode: 2, alpha: 2 }); trunk(s, d, [[.40,.108,.096],[.47,.100,.088],[.54,.098,.084],[.61,.100,.080],[.665,.082,.068],[.70,.050,.046],[.715,.040,.040],[.715,.02,.02]], (i, j) => j > 4 ? G4 : G2, 14); skirt(a, s, { n: 16, m: 5, y0: .455, y1: .155, top: [.104, .092, 0], hem: [.215, .200, 0], leg: .06, stiff: 2.2, col: (i, j) => j === 0 ? G4 : j === 1 ? G3 : G1, inner: plain(G3) });
      for (const q of [1, -1]) { s.group('arm' + q, { mode: 2, alpha: 2 }); sleeve(s, d, q, [.046, .042, .052], G1, { cuff: G4, pad: .025 }); mitt(s, d, q, G4, .72); }
      s.group('legs'); for (const q of [1, -1]) { leg(s, d, q, [.034, .030, .026], G4); boot(s, d, q, { c: G3, sole: LN, w: .036, l: .068, h: .05, top: .034, toe: .022 }); }
      const k = skull({ y: .728, h: .225, w: .110, d: .108, z: .010, jaw: 1.2, cheek: 1.06 }); s.group('head', { mode: 2, alpha: 2 }); s.part(HEAD, g => loft(g, k.rings, 14, G4)); s.part((x, y) => near2(y, .72, .03, CHEST, HEAD), g => loft(g, [[.685, .036, .036], [.72, .032, .032], [.765, .034, .034]], 8, G2));
      s.group('face'); { const E = { x: .42, t: .40, w: .024, h: .028, r: .017, flat: .1, white: '#f2f9ff', iris: '#0c2a90' }, sv = s.part.bind(s); s.part = (on, f) => on === HEAD ? sv(on, g => { const keep = g.C.length; f(g); if (g.P.length > 9*60) { g.P.length = g.N.length = g.C.length = g.V.length = 0; } }) : sv(on, f); face(s, k, { skin: G4, line: LN, eye: E, brow: { up: .042, w: .020, h: .008, t: .006, c: '#1b46c4', tilt: -.25 }, mouth: { t: .15, w: .018, h: .004, c: '#2b52c4' }, ear: 0 }); s.part = sv; }
      s.group('hair', { mode: 2, alpha: 2 }); s.part(HEAD, g => { shell(g, k, a => .728 + .225*(cos(a) > .45 ? .62 : cos(a) > .1 ? .20 : -.02), (i, j) => j === 0 ? G3 : G1, { seg: 18, rows: 5, out: 1.12, lift: .012, tuft: (b, v) => 1 + .16*sin(PI*min(1, v*1.4))*(cos(b) > .3 ? .3 : 1) }); for (const q of [1, -1]) { g.color('#dcebff'); g.push().move(q*.032, .962, -.02).rotZ(q*-1.15).scale(1, 1, .4).cone(.030, .06, 6).pop(); } g.color('#dcebff').push().move(0, .955, -.02).sphere(.016, 6, 5).pop(); });
      a.grey = -1; 
    },
    /* the grey starts at the edges: hem, hands, feet */
    after(a) { const g = round(clamp(A.smaltGrey)*40)/40; if (g !== a.grey) { a.grey = g; a.s.ink((c, y) => { const l = c[0]*.3 + c[1]*.5 + c[2]*.2, q = [l*.62, l*.88, l*1.32], k = clamp(g*1.55 - (y || .22)*.62, 0, .94); return c.map((v, i) => lerp(v, q[i], k)); }); } },
    work(a, T) { ACT.idle(a, T); const c = (a.t/11) % 1, h = S(.15, .22, c)*(1 - S(.50, .58, c)), l = S(.62, .70, c)*(1 - S(.9, .97, c)); hand(T, 1, lerp(.2, -.05, h), lerp(-.93, -.12, h), lerp(.1, .72, h), .7, -.5*h); T[$nx] = .30*h - .30*l; T[$ny] = .22*h + .3*l*sin(a.t*.5); T[$nz] = .22*h; T[$tilt] = .4; T[$brow] = .4*l; },
  };

  /* ---- Bent: folded up over a long-necked instrument, under a hat that has given in ---- */
  KIND.bent = {
    grip: { L: [.01, .98, .015], R: [-.05, .13, .07] },
    dims: { ank: .08, shin: .43, thigh: .43, hipW: .095, waist: 1.08, shW: .165, shY: 1.46, up: .31, fore: .31, neckY: 1.535, headY: 1.60, headZ: .03 },
    shape(a) { a.stance = { w: 1.2, splay: .3, stag: .03 }; a.temper = .5; a.lids = .55; a.neckK = 4; a.walk = 1.1; a.run0 = 2.2; },
    build(a, s, d) {
      const SK = '#97b7e6', PO = '#4f78c4', P2 = '#e2edf7', P3 = '#2c4f9f', LN = '#0e2462', HT = '#1f3b8c', HA = '#c3d6ec', TR = '#33539c';
      s.group('body'); trunk(s, d, [[.88,.135,.115],[.98,.132,.112],[1.10,.135,.112],[1.25,.140,.108],[1.38,.135,.100],[1.46,.105,.082],[1.52,.062,.062],[1.52,.04,.04]], P2, 12);
      s.group('poncho'); skirt(a, s, { on: CHEST, over: 1, n: 20, m: 6, y0: 1.525, y1: 1.00, top: [.085, .080, 0], hem: [.330, .245, 0], leg: .078, stiff: 1.2, col: (i, j) => j === 0 ? P2 : j === 1 ? P3 : j === 3 ? '#87abe2' : PO, inner: plain(P3) }); s.part(CHEST, g => { surf(g, (u, v) => { const b = u*TAU, e = v*TAU; return [sin(b)*(.078 + .030*cos(e)), 1.532 + .026*sin(e), cos(b)*(.076 + .030*cos(e))]; }, 14, 5, plain(P3)); });
      for (const q of [1, -1]) { s.group('arm' + q); sleeve(s, d, q, [.050, .046, .044], P2, { cuff: P3, pad: .03 }); mitt(s, d, q, SK, 1.15); }
      s.group('legs'); for (const q of [1, -1]) { leg(s, d, q, [.078, .062, .056], TR); const X = q*d.hipW; s.part(q > 0 ? OL : OR, g => { loft(g, [[.0,.045,.125,X,.05],[.018,.046,.127,X,.05],[.018,.038,.115,X,.05],[.045,.036,.100,X,.045],[.075,.034,.055,X,.01],[.13,.032,.034,X,-.002]], 9, (i, j) => j < 2 ? LN : SK); g.color(LN).push().move(X, .050, .075).box(.078, .016, .03).pop(); }); }
      s.group('neck'); s.part((x, y) => near2(y, 1.565, .05, NECK, HEAD), g => loft(g, [[1.48, .044, .046, 0, 0], [1.57, .040, .043, 0, .006], [1.67, .043, .046, 0, .020]], 8, SK)); const k = skull({ y: 1.605, h: .275, w: .100, d: .118, z: .030, jaw: .9, cheek: .92 }); s.group('face'); face(s, k, { skin: SK, line: LN, eye: { x: .40, t: .43, w: .027, h: .020, r: .013, flat: .2, hood: .5 }, brow: { up: .036, w: .030, h: .012, t: .009, c: HA, tilt: -.35 }, nose: { t: .30, w: .020, l: .046, up: .17 }, mouth: { t: .14, w: .030, h: .003 }, ear: .040 });
      s.group('hair'); s.part((x, y) => near2(y, 1.52, .12, CHEST, HEAD), g => { for (const [x, z, l] of [[.108,.01,.36],[-.108,.01,.38],[.09,-.07,.42],[-.09,-.07,.40],[.035,-.105,.45],[-.035,-.105,.43]]) lock(g, [[x*.9, 1.80, z], [x*1.10, 1.70, z - .01], [x*1.18, 1.70 - l*.45, z*1.25 - .02], [x*1.12, 1.72 - l, z*1.3 - .035]], .034, HA, 6, .12); });
      s.group('hat'); s.piv[HAIR] = [0, 1.90, -.02]; s.part((x, y, z) => { const w = S(1.93, 2.08, y + max(0, -z - .12)*.9); return w <= 0 ? HEAD : [HAIR, w, HEAD, 1 - w]; }, g => { g.push().move(0, 1.80, .028).rotX(-.20).move(0, -1.788, 0); loft(g, [[1.812,.10,.10],[1.806,.150,.152],[1.795,.205,.210],[1.800,.215,.220],[1.812,.203,.208],[1.826,.128,.136],[1.826,.124,.132],[1.862,.120,.128],[1.862,.116,.124],[1.92,.103,.108],[1.985,.083,.086,.01,-.012],[2.045,.066,.066,.022,-.040],[2.085,.054,.050,.034,-.085],[2.092,.043,.040,.046,-.135],[2.062,.032,.030,.058,-.180],[2.020,.020,.020,.066,-.205],[1.985,.004,.004,.070,-.215]], 14, (i, j) => j < 3 ? LN : j === 7 ? HA : HT); g.pop(); });
      s.group('strings'); s.part(PROP, g => { g.color('#8aaee6'); g.push().scale(1, 1.18, .62).sphere(.150, 12, 8).pop(); g.color('#e4eff8').push().move(0, 0, .078).rotX(PI/2).cyl(.112, .104, .014, 14).pop(); g.color('#16307c').push().move(0, .03, .094).rotX(PI/2).cyl(.028, .028, .003, 10).pop(); g.color('#23438f'); g.push().move(0, .62, .022).box(.034, 1.04, .030, .8).pop(); lock(g, [[0, 1.12, .02], [0, 1.20, .005], [0, 1.255, -.045], [0, 1.24, -.095]], .024, '#23438f', 6, .35); g.color('#e4eff8'); for (const [y, q] of [[1.15, 1], [1.19, -1], [1.10, -1]]) g.push().move(0, y, .01).rotZ(q*PI/2).cyl(.007, .012, .06, 5).pop(); for (const x of [-.007, .007]) g.tube([[x, -.06, .098], [x*.6, 1.14, .042]], .0022, 3); g.push().move(0, -.065, .094).box(.05, .012, .014).pop(); for (let i = 0; i < 7; i++) g.push().move(0, .32 + i*.115 - i*i*.004, .039).box(.036, .004, .004).pop(); });
    },
    hold(a, T, act) { if (act === 'walk' || act === 'run') { prop(T, -.06, 1.08, -.18, 0, PI, .5); grip(T, 0, 0); } else KIND.bent.seat(a, T, .1); },
    /* sitting on a stool, folded over */
    seat(a, T, k) { const d = a.d, t = a.t, y = .475, nod = sin(t*1.9)*k; for (let i = 0; i < NP; i++) T[i] = BASE[i]; T[$plant] = 0; T[$lift] = y - d.hipY; T[$hx] = .10; T[$cx] = .40 + .02*nod + .02*sin(t*1.4); T[$nx] = .20 + .05*nod; T[$nz] = -.16 + .05*sin(t*.5); T[$ny] = .25; T[$cz] = .06; const f = (q, z, x, toe) => { const c = cos(.10), s = sin(.10), Y = d.ank - y, Z = z; foot(T, q, x, (Y*c + Z*s)/d.leg, (-Y*s + Z*c)/d.leg, toe, .35); }; f(1, .50, .10, 0); f(-1, .34, .14, -.0); prop(T, -.12, 1.13, .275, -.12, .12, -.92); grip(T, 1, 1, 0, 0); T[$L+3] = .9; T[$R+3] = .8; },
    /* two notes, and the one between them, which is somewhere about there. no. there */
    work(a, T) { KIND.bent.seat(a, T, 1); const t = a.t, b = t*1.55, n = floor(b), u = b - n, sq = [0, .30, .15, .16, .30, 0, .14, .155, .145, .30, .0, .15], at = i => -sq[((i % 12) + 12) % 12], hunt = [2, 3, 6, 7, 8, 11].includes(n % 12); T[$sl] = lerp(at(n-1), at(n), S(0, hunt ? .8 : .25, u)) + (hunt ? .012*sin(t*13) : 0); T[$sr] = -.05*S(0, .10, u) + .05*S(.12, .5, u); T[$R+4] = -.5*S(0, .1, u)*(1-S(.1, .4, u)); if (hunt) { T[$nz] -= .14; T[$tilt] = -.5; T[$nx] += .06; } a.tap = u; a.shut = n % 12 === 8 || n % 12 === 11; },
    after(a, W, dt) { if (a.w.work === undefined) a.shut = false; joint(W, HAIR, W, HEAD, a.s.piv[HAIR][0], a.s.piv[HAIR][1] - a.d.headY, a.s.piv[HAIR][2] - .03, a.hr[0]*1.1, 0, a.hr[2]*1.2); },
  };

  /* ---- six from Hither ---- */
  const FOLK = [
    /* 0 at the baker's table: kneading */
    { d: { ank: .085, shin: .30, thigh: .31, hipW: .11, waist: .88, shW: .205, shY: 1.245, up: .255, fore: .245, neckY: 1.32, headY: 1.345 }, w: 1.25, c: ['#e4eff8', '#3c6cc0', '#b7d0ea'], skin: '#9cc3e8', body: [.225, .235, .20], hem: [.275, .255], len: .30, hat: 'cloth', apron: 1, walk: 1.2 },
    /* 1 old, bent, with a stick and a great deal of beard */
    { d: { ank: .08, shin: .29, thigh: .30, hipW: .08, waist: .84, shW: .150, shY: 1.18, up: .25, fore: .25, neckY: 1.245, headY: 1.30, headZ: .05, neckZ: .015 }, w: .9, c: ['#6f8fc4', '#34508c', '#dfeaf4'], skin: '#a9c2de', body: [.155, .15, .135], hem: [.215, .205], len: .12, hat: 'topknot', beard: 1, stick: 1, stoop: .42, walk: .7 },
    /* 2 hanging the washing: sleeves tied back */
    { d: { ank: .085, shin: .34, thigh: .35, hipW: .085, waist: .96, shW: .155, shY: 1.31, up: .27, fore: .265, neckY: 1.385, headY: 1.42 }, w: .9, c: ['#2d63c8', '#dbe9f6', '#8db6ea'], skin: '#b4d5f0', body: [.145, .118, .135], hem: [.222, .225], len: .20, hat: 'bun', cloth: 1, dots: 1, walk: 1.4 },
    /* 3 just passing: a wide hat, a straw cape and a bundle */
    { d: { ank: .085, shin: .35, thigh: .36, hipW: .085, waist: .98, shW: .165, shY: 1.34, up: .27, fore: .265, neckY: 1.415, headY: 1.45 }, w: 1.05, c: ['#23418f', '#8fb0dc', '#1a2f6e'], skin: '#7ea6d8', body: [.15, .135, .145], hem: [.19, .18], len: .52, hat: 'kasa', cape: 1, pack: 1, gaiters: 1, walk: 1.5 },
    /* 4 hauling at the well */
    { d: { ank: .09, shin: .33, thigh: .34, hipW: .11, waist: .96, shW: .235, shY: 1.315, up: .27, fore: .265, neckY: 1.385, headY: 1.415 }, w: 1.5, c: ['#5d93de', '#1f3f94', '#dfebf6'], skin: '#6f9fdc', body: [.175, .175, .205], hem: [.215, .20], len: .55, hat: 'band', bare: 1, walk: 1.4 },
    /* 5 out for a stroll under a paper umbrella */
    { d: { ank: .085, shin: .34, thigh: .35, hipW: .07, waist: .97, shW: .140, shY: 1.31, up: .265, fore: .26, neckY: 1.39, headY: 1.43 }, w: .65, c: ['#8fb4ea', '#22409a', '#f0f6fb'], skin: '#d0e4f5', body: [.135, .115, .125], hem: [.190, .195], len: .07, hat: 'bigbun', umbrella: 1, bow: 1, long: 1, walk: .95 },
  ];
  KIND.folk = {
    shape(a, q) { const k = a.type = ((a.seed % 6) + 6) % 6, F = a.F = FOLK[k]; Object.assign(a.d, F.d); a.stance = { w: F.w, splay: .3, stag: .02 }; a.temper = [.9, .6, .8, .7, 1, .5][k]; a.walk = F.walk; a.run0 = F.walk*2.2; a.K = Object.assign({}, KIND.folk, { root: k === 1 || k === 4, grip: [null, { L: [0, .88, .01], R: [0, .90, 0] }, null, { L: [0, 0, 0], R: [0, 0, 0] }, { L: [0, .16, 0], R: [0, -.16, 0] }, { L: [0, .06, 0], R: [0, -.02, 0] }][k] }); if (a.seed > 5) a.scale = .94 + q()*.12; },
    build(a, s, d, q) {
      const F = a.F, SK = F.skin, [C1, C2, C3] = F.c, LN = '#0f2560', HA = ['#1a3070', '#e6eff7', '#12245c', '#1a3070', '#173078', '#0c1a48'][a.type], [bw, bb, bc] = F.body, W = d.waist, sh = d.shY, cx = F.stoop ? .015 : 0;
      const cl = (i, j) => F.dots ? ((i + j) % 2 ? C1 : B.mixc(C1, '#ffffff', .16)) : F.long ? (i % 4 === 0 ? B.mixc(C1, '#ffffff', .30) : C1) : C1;
      /* body, crossed collar, sash */
      s.group('robe'); trunk(s, d, [[W-.16, bw*1.02, bw*.86],[W-.06, bw, bw*.85],[W+.02, bw*.97, bw*.84],[W+(sh-W)*.4, bb, bb*.86],[W+(sh-W)*.72, bc, bc*.80],[sh-.02, bc*.90, bc*.70],[sh+.035, bc*.56, bc*.52],[sh+.07, .066, .068],[sh+.07, .045, .045]], cl, 14);
      const TR0 = [[W-.16, bw*1.02, bw*.86],[W-.06, bw, bw*.85],[W+.02, bw*.97, bw*.84],[W+(sh-W)*.4, bb, bb*.86],[W+(sh-W)*.72, bc, bc*.80],[sh-.02, bc*.90, bc*.70],[sh+.035, bc*.56, bc*.52],[sh+.07, .066, .068],[sh+.09, .060, .062]], fr = frontOf(TR0); s.part(CHEST, g => { for (const [q, up] of [[-1, .012], [1, .019]]) { const p = []; for (let i = 0; i <= 6; i++) { const t = i/6; p.push([q*lerp(.036, -.075, pow(t, 1.1)), lerp(sh + .062, W + .03, t)]); } strip(g, fr, p, .040, up, C3); } g.color(C3); surf(g, (u, v) => { const b = PI + (u - .5)*4.4; return [sin(b)*(.078 - .004*v), sh + .030 + v*.058*pow(max(0, sin(u*PI)), .45), cos(b)*(.080 - .004*v)]; }, 8, 1, C3, { wrap: false }); });
      s.part((x, y) => HIPS, g => { surf(g, (u, v) => { const b = u*TAU, r = .012; return [sin(b)*(bw + r), W - .055 + v*(F.bow ? .15 : .075), cos(b)*(bw*.85 + r)]; }, 16, 2, (i, j) => F.bow && j === 1 ? B.mixc(C2, '#ffffff', .18) : C2); if (F.bow) { g.color(C2).push().move(0, W + .03, -bw*.85 - .04).box(.075, .085, .06).pop(); for (const q of [1, -1]) { g.push().move(q*.075, W + .045, -bw*.85 - .045).rotZ(q*.35).scale(1, .62, .42).sphere(.085, 8, 6).pop(); g.push().move(q*.045, W - .12, -bw*.85 - .045).rotZ(q*.16).box(.07, .22, .018).pop(); } } });
      skirt(a, s, { n: 16, m: 5, y0: W - .03, y1: F.len, top: [bw, bw*.85, 0], hem: [F.hem[0], F.hem[1], 0], leg: F.long ? .125 : .100, stiff: F.long ? 1.5 : 1, col: (i, j) => F.apron && j > 0 && cos((i + .5)/16*TAU) > .25 ? '#f4f9fd' : j === 0 ? C2 : j === 1 && !F.long ? C3 : F.apron ? C2 : cl(i, j), inner: plain(C2) });
      for (const e of [1, -1]) { s.group('arm' + e); if (F.bare || F.cloth) { const u = e > 0 ? UL : UR, X = e*d.shW, ye = sh - d.up, y0 = sh - d.arm, m = F.bare ? 1.35 : 1; s.part((x, y) => near2(y, ye, .05, u+1, u), g => loft(g, [[y0, .026*m, .028*m], [y0 + .14, .037*m, .040*m], [ye, .034*m, .036*m], [ye + .12, .038*m, .040*m]].map(r => [r[0], r[1], r[2], X]), 8, SK)); s.part((x, y) => y > sh + .02 ? [u, .6, CHEST, .4] : u, g => loft(g, [[ye + .06, .05, .05], [ye + .06, .066*m, .068*m], [ye + .10, .070*m, .072*m], [sh, .066*m, .070*m], [sh + .05, .046, .052], [sh + .07, .003, .003]].map((r, i) => [r[0], r[1], r[2], X - (i > 3 ? e*.04 : 0)]), 9, (i, j) => j < 2 ? C3 : C1)); } else sleeve(s, d, e, [.066, .070, F.long ? .098 : .080], C1, { cuff: C2, pad: .035, inside: LN }); mitt(s, d, e, SK, a.type === 0 || a.type === 4 ? 1.3 : 1); }
      s.group('legs'); for (const e of [1, -1]) { leg(s, d, e, [.060, .050, .034], F.gaiters ? '#c9dcef' : F.bare ? SK : C2); if (F.long) boot(s, d, e, { c: '#eaf3fa', sole: LN, w: .040, l: .098, h: .06, top: .040, toe: .04 }); else boot(s, d, e, { c: F.gaiters ? '#c9dcef' : LN, sole: LN, w: .050, l: .112, h: .08, top: .050, toe: .045 }); }
      /* head */
      const y0 = d.headY + .005, k = skull({ y: y0, h: .255, w: .108*[1.12, .96, 1, 1, 1.08, .98][a.type], d: .116, z: .014 + (d.headZ||0), jaw: [1.35, .9, 1, 1.05, 1.25, .95][a.type] }), top = y0 + .255; s.group('face'); s.part((x, y) => near2(y, d.neckY + .02, .04, CHEST, HEAD), g => loft(g, [[sh + .03, .046, .048], [d.neckY + .03, .043, .046, 0, (d.headZ||0)*.5], [y0 + .06, .044, .047, 0, (d.headZ||0) + .004]], 8, SK));
      face(s, k, { skin: SK, line: LN, eye: { x: .40, t: .46, w: .027, h: [.018,.013,.021,.017,.019,.016][a.type], r: .0125, flat: [.15,.35,.15,.3,.25,.4][a.type], hood: [0,.55,0,.25,.2,.45][a.type] }, brow: { up: .038, w: .030, h: .009, t: [.009,.016,.007,.012,.014,.006][a.type], c: a.type === 1 ? '#eef5fb' : HA, tilt: [0,-.25,-.1,.15,.2,-.1][a.type] }, nose: { t: .32, w: .020, l: [.034,.048,.026,.036,.034,.026][a.type], up: .12 }, mouth: { t: .15, w: [.040,.026,.028,.030,.036,.018][a.type], h: [.009,.003,.007,.004,.006,.003][a.type] }, ear: F.hat === 'cloth' || F.hat === 'kasa' ? 0 : .040 }); 
      if (F.beard) s.part((x, y) => near2(y, y0 - .03, .09, CHEST, HEAD), g => { const zf = k.z + .055; loft(g, [[y0 - .335, .003, .003, .02, zf + .055], [y0 - .30, .014, .012, .018, zf + .052], [y0 - .22, .040, .026, .006, zf + .044], [y0 - .12, .060, .036, 0, zf + .036], [y0 - .02, .074, .048, 0, zf + .022], [y0 + .045, .080, .058, 0, zf + .010], [y0 + .085, .070, .050, 0, zf + .004], [y0 + .10, .004, .004, 0, zf]], 10, (i, j) => (i + (j >> 2)) % 3 ? '#eef5fb' : '#d3e2f1'); for (const e of [1, -1]) lock(g, [[0, y0 + .078, k.z + .122], [e*.045, y0 + .066, k.z + .116], [e*.088, y0 + .020, k.z + .090], [e*.100, y0 - .02, k.z + .085]], .020, '#ffffff', 5, .1); });
      s.group('hair'); const hair = (f, sd, bk) => s.part(HEAD, g => shell(g, k, b => y0 + .255*(cos(b) > .4 ? f : cos(b) > -.3 ? sd : bk), plain(HA), { seg: 16, rows: 4, out: 1.07, lift: .012 }));
      if (F.hat === 'cloth') s.part(HEAD, g => { shell(g, k, b => y0 + .255*(cos(b) > .3 ? .70 : cos(b) > -.2 ? .45 : .16), (i, j) => j === 0 ? '#7fa6dc' : '#eef5fb', { seg: 16, rows: 4, out: 1.10, lift: .016 }); for (const e of [1, -1]) lock(g, [[0, y0 + .10, -.10], [e*.05, y0 + .09, -.155], [e*.075, y0 + .02, -.18]], .026, '#eef5fb', 5, .45); });
      if (F.hat === 'topknot') { s.part(HEAD, g => { shell(g, k, b => y0 + .255*(cos(b) > .5 ? .93 : cos(b) > -.2 ? .62 : .22), plain(HA), { seg: 14, rows: 3, out: 1.06, lift: .008 }); lock(g, [[0, top - .02, -.03], [0, top + .055, -.035], [0, top + .075, .005]], .030, HA, 6, .5); }); }
      if (F.hat === 'bun') { hair(.78, .50, .20); s.part(HEAD, g => { g.color(HA).push().move(0, top - .015, -.085).sphere(.068, 9, 7).pop(); g.color('#dbe9f6').tube([[-.10, top + .025, -.10], [.10, top - .04, -.075]], .006, 4); }); }
      if (F.hat === 'bigbun') { hair(.80, .52, .16); s.part(HEAD, g => { g.color(HA); g.push().move(0, top + .015, -.045).scale(1, .62, 1).sphere(.092, 10, 7).pop(); g.push().move(0, y0 + .10, -.125).scale(1, .8, .8).sphere(.066, 8, 6).pop(); for (const e of [1, -1]) g.push().move(e*.088, y0 + .15, -.02).scale(.62, 1, 1).sphere(.060, 8, 6).pop(); g.color('#e9f3fb'); g.tube([[-.15, top + .05, -.05], [.15, top + .0, -.04]], .006, 4); g.push().move(.13, top + .005, -.035).sphere(.017, 6, 5).pop(); }); }
      if (F.hat === 'band') { hair(.76, .56, .22); s.part(HEAD, g => { surf(g, (u, v) => { const b = u*TAU, y = top - .078 + v*.042 - .012*cos(b), r = k.ring(y); return [sin(b)*(r[1]*1.10 + .018), y, r[4] + cos(b)*(r[2]*1.10 + .018)]; }, 14, 1, C3); for (const e of [1, -1]) lock(g, [[.02, top - .055, k.z + .118], [.02 + e*.045, top - .02, k.z + .150], [.02 + e*.075, top - .028, k.z + .142]], .018, C3, 5, .5); }); }
      if (F.hat === 'kasa') { hair(.74, .45, .14); s.piv[EXTRA] = [0, top - .02, .01]; s.group('hat'); s.part(EXTRA, g => { g.push().move(0, 0, .008); cone(g, top - .045, .345, .165, (i, j) => (i + j) % 2 ? '#dce9f5' : '#c6d9ec', '#7f9fd0', 18, .02); g.pop(); g.color(LN); for (const e of [1, -1]) g.tube([[e*.135, top - .045, .03], [e*.105, y0 + .06, .06], [0, y0 - .015, k.z + .085]], .006, 4); }); }
      if (F.cape) { s.group('cape'); skirt(a, s, { on: CHEST, over: 1, n: 18, m: 4, y0: sh + .065, y1: W + .02, top: [.098, .094, 0], hem: [.300, .262, -.01], leg: .085, stiff: 2.4, col: (i, j) => j === 0 ? '#e6f0f8' : i % 2 ? '#a5c0e2' : '#bdd2ea', inner: plain('#7c98c8') }); }
      if (F.pack) { s.group('pack'); s.part(CHEST, g => { bundle(g, 0, sh - .12, -.285, .20, '#3f6fc4', '#dfeaf5'); g.color('#dfeaf5').tube([[-.17, sh + .02, -.12], [-.135, sh + .075, .02], [-.06, sh + .02, .150], [0, sh - .03, .190]], .020, 5).tube([[.17, sh + .02, -.12], [.135, sh + .075, .02], [.06, sh + .02, .150], [0, sh - .03, .190]], .020, 5); g.push().move(0, sh - .035, .195).sphere(.030, 7, 5).pop(); for (const e of [1, -1]) lock(g, [[0, sh - .035, .195], [e*.04, sh - .07, .215], [e*.055, sh - .12, .21]], .022, '#dfeaf5', 5, .5); }); }
      if (F.stick) { s.group('stick'); s.part(PROP, g => { g.color('#bcd2ea').tube([[0, 0, 0], [.008, .3, .004], [-.006, .62, 0], [.004, .90, .0], [.02, 1.02, .01]], t => .015 + .006*t, 6); g.push().move(.03, 1.045, .012).blob(.036, .3, 4, 1).pop(); }); }
      if (F.umbrella) { s.group('umbrella'); s.part(PROP, g => { const R = .62, n = 18, h = .20, f = (u, v) => { const b = u*TAU, r = R*(1-v), sc = 1 - .015*(1 - cos(b*n))*(1-v); return [sin(b)*r*sc, .80 + h*(1 - pow(1-v, 1.5)), cos(b)*r*sc]; }; surf(g, f, n, 5, (i, j) => j === 0 ? '#22409a' : j === 2 ? '#3f74d8' : i % 2 ? '#eaf3fa' : '#dbe9f5'); surf(g, (u, v) => { const p = f(u, v); return [p[0]*.985, p[1] - .008, p[2]*.985]; }, n, 5, (i, j) => i % 2 ? '#b5cdea' : '#a3c0e4', { flip: true }); g.color(LN).cyl(.010, .010, .98, 6); g.push().move(0, .98, 0).cyl(.022, .008, .05, 6).pop(); for (let i = 0; i < 6; i++) { const b = i/6*TAU; g.color('#6f94d4').tube([[0, .70, 0], [sin(b)*.34, .885, cos(b)*.34]], .004, 3); } }); }
      if (F.cloth) { s.group('cloth', { when: a => a.sheet > .02 }); a.ribbons = []; s.part(PRO2, g => { const f = (u, v) => [(u-.5)*.46, -v*.44, .012*sin(u*9)]; surf(g, f, 6, 3, (i, j) => j === 1 ? '#7fabec' : '#f3f9fd', { wrap: false }); surf(g, (u, v) => { const p = f(u, v); return [p[0], p[1], p[2] - .004]; }, 6, 3, (i, j) => j === 1 ? '#6a97dc' : '#d3e4f4', { wrap: false, flip: true }); }); }
      if (F.bare) { s.group('bucket'); s.part(PROP, g => { g.color('#cfe0f0').tube([[0, 1.18, 0], [0, .2, 0], [0, -.28, 0], [.02, -.42, .10], [.03, -.66, .40], [.05, -.88, .68]], .012, 5); }); }
    },
    hold(a, T, act) {
      const k = a.type, g = act === 'talk' ? (a.gs||0) : 0; if (k === 1) { T[$hx] += .06; T[$cx] += a.F.stoop; T[$nx] -= .30; prop(T, -.12, a.v > .1 ? .05*max(0, sin(a.ph*TAU)) : 0, .30 + (a.v > .1 ? .16*sin(a.ph*TAU + .6) : 0), -.02 + (a.v > .1 ? .12*sin(a.ph*TAU + .6) : 0), 0, .02); grip(T, g ? 0 : 1, 1); if (a.v > .1) grip(T, 0, 1); }
      if (k === 5) { prop(T, -.11, 1.06, .12, -.42, 0, .34); grip(T, 0, 1); T[$R+3] = .5; if (!g) hand(T, 1, .06, -.80, .30, .5); }
      if (k === 3) { if (act === 'idle' || (act === 'talk' && !g)) for (const q of [1, -1]) hand(T, q, -.12, -.52, .42, .9, 0); }
      if (k === 4) { prop(T, 0, -3, 0); grip(T, 0, 0); if (act === 'idle') { hand(T, -1, .30, -.52, .02, 1.6, .5); } }
      if (k === 0 && act === 'idle') for (const q of [1, -1]) hand(T, q, -.10, -.66, .42, .8, 0); a.sheet = damp(a.sheet || 0, 0, 8, B.dt);
    },
    work(a, T) {
      ACT.idle(a, T); const t = a.t, k = a.type;
      if (k === 0) { const w = t*2.6, p = sin(w), rest = S(.80, .84, (t/13) % 1)*(1 - S(.95, .99, (t/13) % 1)); T[$hx] = .10; T[$cx] = lerp(.30 + .10*p, .02, rest); T[$fwd] = .03*p; T[$nx] = lerp(.25, -.05, rest); for (const q of [1, -1]) hand(T, q, lerp(-.05, .34, rest), lerp(-.62 - .06*p, -.62, rest), lerp(.62 + .16*sin(w + q*.4), .05, rest), lerp(.5, 1.5, rest), lerp(-.5, 0, rest)); }
      if (k === 1) { KIND.folk.hold(a, T, 'idle'); T[$nx] += .12*S(0, .4, sin(t*.33)); T[$nz] += .05*sin(t*.7); a.shut = sin(t*.21) > .75; }
      if (k === 2) { const c = (t/7) % 1, [dn, up, x] = keys(c, [[0, 0,0,0], [.12, 1,0,0], [.22, 1,0,0], [.36, 0,1,-.05], [.62, 0,1,.12], [.70, 0,.4,.1], [.78, 0,0,0]]); T[$lift] -= .16*dn; T[$hx] = .35*dn; T[$cx] = .55*dn - .06*up; T[$nx] = .1*dn - .35*up; for (const q of [1, -1]) hand(T, q, .16 + x*q, lerp(lerp(-.93, -.86, dn), .78 + .03*sin(t*5 + q), up), lerp(.12 + .42*dn, .48, up), .7, 0); a.sheet = damp(a.sheet || 0, c > .18 && c < .60 ? 1 : 0, 10, B.dt); }
      if (k === 3) { const c = (t/10) % 1, r = S(.1, .16, c)*(1 - S(.7, .76, c)); hand(T, -1, lerp(-.12, -.30, r), lerp(-.52, .06, r), lerp(.42, .50, r), .6, -.6*r); hand(T, 1, -.18, lerp(-.52, -.48, r), .46, .9, 0); T[$ny] = .28*sin(t*.55); T[$nx] = -.10 + .08*sin(t*.31); T[$nz] = .10*r; }
      if (k === 4) { const w = t*1.9, u = (w/TAU) % 1, p = sin(w); T[$cx] = .10 - .16*p; T[$hx] = .05 - .06*p; T[$fwd] = -.05*p; T[$nx] = .18; prop(T, 0, .98, .40, .92, 0, 0); grip(T, 1, 1, .24*sin(w), .24*sin(w + PI)); T[$L+3] = T[$R+3] = 1; }
      if (k === 5) { KIND.folk.hold(a, T, 'idle'); T[$ny] = .35*sin(t*.23); T[$nx] = -.12*S(0, 1, sin(t*.31)); }
    },
    after(a, W, dt) { const v = a.s.piv[EXTRA]; if (a.F.hat === 'kasa') joint(W, EXTRA, W, HEAD, 0, v[1] - a.d.headY, v[2] - (a.d.headZ||0), .04 + a.hr[0]*.25, 0, a.hr[2]*.3); if (a.F.cloth) { const L = HL*12, R = HR*12, k = max(.001, a.sheet || 0); joint(W, PRO2, ROOT, 0, (W[L+9]+W[R+9])/2, (W[L+10]+W[R+10])/2 - .05, (W[L+11]+W[R+11])/2 + .03, .10*sin(a.t*3), 0, 0, k, k, k); } if (a.F.umbrella) { const i = PROP*12; } },
  };

  /* ============================================================ where they are and what they are up to ============================================================ */
  const WHO = ['watchet', 'bice', 'plunket', 'perse', 'zaffre', 'smalt', 'bent'], mine = A.mine = [];
  const spot = id => { const s = B.places && B.places.spots && B.places.spots[id], p = B.at, G = (x, z, yaw = 0, y) => ({ x, z, yaw, y }); if (s) return s;
    return { watchet: () => G(90, 553, 0), bice: () => G(p.bice.x + 6, p.bice.z + 5, .8), plunket: () => G(p.light.x - 5, p.light.z - 4, -2), perse: () => G(p.perse.x + 4, p.perse.z + 9, .6), zaffre: () => G(p.kiln.x - 6, p.kiln.z + 4, -.9), smalt: () => G(322, 377, -2.2), bent: () => G(p.bent.x, p.bent.z, -2.4) }[id]?.() || (() => { const k = +id.slice(4) - 1, a = k/6*TAU + .4; return G(p.hither.x + sin(a)*11, p.hither.z + cos(a)*11, a + PI); })(); };

  function person(id, kind, seed) {
    const a = A.make(kind, { seed }), s = spot(id); a.id = id; a.held = false; a.put(s.x, s.z, s.y, s.yaw); a.home = { x: s.x, z: s.z, y: a.y, yaw: s.yaw }; a.act = 'work'; a.go = null; a.close = false; a.greet = 0; a.hail = 0; a.stay = kind === 'bent';
    /* walk somewhere. the promise says whether they got there */
    a.goto = (x, z, run) => { const o = a.go; if (o) o.res(false); return new Promise(res => { a.go = { x, z, run, res, t: 0, stuck: 0, veer: 0 }; if (o && o.way && o.way.length && hypot(o.px-x, o.pz-z) < 5 && !(o.lost > .5)) Object.assign(a.go, { way: o.way, px: o.px, pz: o.pz, end: o.end, tries: 1, lost: 0 }); }); };
    a.stop = () => { if (a.go) { const g = a.go; a.go = null; g.res(false); } };
    a.play = (act, secs = 2) => { a.one = act; a.oneT = secs; a.once = 0; };
    mine.push(a); A.people[id] = a; return a;
  }

  /* can a person step from height y to this place? gives the new height, or null */
  const foothold = (x, z, y) => { const L = B.land, q = [x, z]; L.bump(q, y, .28, 1.5); if (hypot(q[0]-x, q[1]-z) > .12) return null; const g = L.ground(x, z, y, .7).y; return g < max(0, L.water(x, z)) - .45 || g < y - .85 || g > y + .7 ? null : g; };
  /* the way there: straight if nothing is in it, or else found, a metre at a time (along the jetty, round the house) */
  function seek(x0, z0, y0, X, Z, left) {
    const H = [], push = o => { let i = H.length; H.push(o); while (i) { const j = (i-1) >> 1; if (H[j].f <= o.f) break; H[i] = H[j]; i = j; } H[i] = o; }, pop = () => { const r = H[0], o = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2*i + 1; if (c >= H.length) break; if (c+1 < H.length && H[c+1].f < H[c].f) c++; if (H[c].f >= o.f) break; H[i] = H[c]; i = c; } H[i] = o; } return r; };
    const seen = new Map(), key = (i, j) => i*4001 + j, D = hypot(X-x0, Z-z0); let best = { i: 0, j: 0, y: y0, g: 0, f: D, d: D, p: null }; push(best); seen.set(0, 0);
    while (H.length && left--) { const c = pop(); if (c.d < best.d) best = c; if (c.d < 1.1) break; if (seen.get(key(c.i, c.j)) < c.g) continue; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const i = c.i + u, j = c.j + v, k = key(i, j), g = c.g + (u && v ? 1.414 : 1), was = seen.get(k); if (was !== undefined && was <= g) continue; const x = x0 + i, z = z0 + j, h = foothold(x, z, c.y); if (h === null || (u && v && foothold(x - u*.5, z - v*.5, c.y) === null)) continue; seen.set(k, g); const d = hypot(X-x, Z-z); push({ i, j, y: h, g, d, f: g + d*1.35, p: c }); } }
    const w = []; for (let c = best; c.p; c = c.p) w.push([x0 + c.i, z0 + c.j]); return { ok: best.d < 1.6, w };
  }
  function plan(a, X, Z) {
    const D = hypot(X-a.x, Z-a.z), n = floor(D/.8) + 1, P = B.player, h = a.home; let y = a.y, ok = true; for (let i = 1; i <= n && ok; i++) { const k = i/n, q = foothold(lerp(a.x, X, k), lerp(a.z, Z, k), y); if (q === null) ok = i === n; else y = q; } if (ok) return [];
    const f = seek(a.x, a.z, a.y, X, Z, 2500); if (f.ok) return f.w.reverse(); const Y = hypot(P.x-X, P.z-Z) < 4 ? P.y : hypot(h.x-X, h.z-Z) < 3 ? h.y : B.land.h(X, Z) + .3, r = seek(X, Z, B.land.ground(X, Z, Y, .3).y, a.x, a.z, 3500); return r.ok ? r.w : f.w.reverse();      // no luck? try it from the other end
  }

  /* one step towards a place. true when there */
  function stride(a, g, dt) {
    const L = B.land, D = hypot(g.x - a.x, g.z - a.z); g.t += dt; if (!g.free && (!g.way || g.lost > 1 && g.tries < 4)) { g.way = plan(a, g.x, g.z); g.px = g.x; g.pz = g.z; g.lost = 0; g.tries = (g.tries || 0) + 1; g.end = g.way.length ? g.way[g.way.length-1] : null; }
    let tx = g.x, tz = g.z; if (g.way && g.way.length) { while (g.way.length && hypot(g.way[0][0]-a.x, g.way[0][1]-a.z) < (g.run ? .6 : .45)) g.way.shift(); if (g.way.length) [tx, tz] = g.way[0]; else if (hypot(g.x-g.end[0], g.z-g.end[1]) > 2.5) { a.sp = 0; return true; } }
    const dx = tx - a.x, dz = tz - a.z, sp = min(g.run ? a.run0 : a.walk, max(.5, D*2.4)); if (D < .22) { a.sp = 0; return true; } g.veer = g.veer ? sign(g.veer)*max(0, abs(g.veer) - dt) : 0;
    const want = atan2(dx, dz) + (g.veer ? sign(g.veer)*1.1 : 0); a.yaw = B.dampAngle(a.yaw, want, g.run ? 10 : 6, dt); const off = abs(B.turn(a.yaw, want)); a.sp = damp(a.sp || 0, sp*S(1.7, .5, off), 7, dt);
    const y0 = a.gy !== undefined && abs(a.gy - a.y) < .9 ? a.gy : a.y, nx = a.x + sin(a.yaw)*a.sp*dt, nz = a.z + cos(a.yaw)*a.sp*dt, q = L.bump([nx, nz], y0, .28, 1.5), gr = L.ground(q[0], q[1], y0, 1.0), wet = gr.y < max(0, L.water(q[0], q[1])) - .5, bad = wet || gr.y < y0 - 1.2 || gr.y > y0 + 1.1;
    const moved = bad ? 0 : hypot(q[0]-a.x, q[1]-a.z); if (!bad) { a.x = q[0]; a.z = q[1]; a.gy = gr.y; a.y = damp(a.y, gr.y, 16, dt); }
    if (moved < sp*dt*.3 && off < 1.2) { g.stuck += dt; g.lost = (g.lost || 0) + dt; if (g.stuck > .5) { g.stuck = 0; g.side = -(g.side || -1); g.veer = g.side*.6; } } else g.stuck = max(0, g.stuck - dt*.5);
    return g.t > 60 + D*2 || g.lost > 5;
  }

  /* Smalt's road, from the kiln to Hither */
  const road = () => { const r = B.land.roads[1].slice().reverse(), o = [[0, ...r[0]]]; for (let i = 1; i < r.length; i++) o.push([o[i-1][0] + hypot(r[i][0]-r[i-1][0], r[i][1]-r[i-1][1]), ...r[i]]); return o; };
  const along = (r, s) => { let i = 0; while (i < r.length - 2 && r[i+1][0] < s) i++; const a = r[i], b = r[i+1], t = clamp((s-a[0])/(b[0]-a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  let SR0 = null;
  function smaltDay(a, dt) {
    const r = SR0 || (SR0 = road()), end = r[r.length-1][0] - 26; if (a.s0 === undefined) { let b = 1e9; for (let s = 0; s < end; s += 4) { const p = along(r, s), d = hypot(p[0]-a.x, p[1]-a.z); if (d < b) { b = d; a.s0 = s; } } a.way = 1; a.wait = 4; }
    if (a.wait > 0) { a.wait -= dt; a.act = 'work'; a.sp = 0; if (a.wait <= 0) { a.leg = 9 + a.rnd()*22; if (a.rnd() < .28) a.way *= -1; } return; }
    const p = along(r, a.s0), d = hypot(p[0]-a.x, p[1]-a.z); if (d < 1.6) a.s0 += a.way*a.walk*dt*1.1; if (a.s0 > end) { a.s0 = end; a.way = -1; a.wait = 7; } if (a.s0 < 10) { a.s0 = 10; a.way = 1; a.wait = 7; } a.leg -= dt; if (a.leg < 0) a.wait = 5 + a.rnd()*5; a.act = 'walk'; const g = a.rg || (a.rg = { t: 0, stuck: 0, veer: 0, free: 1 }); g.t = 0; g.lost = 0; g.x = p[0] + .9*sin(a.t*.4); g.z = p[1] + .9*cos(a.t*.33); stride(a, g, dt);
  }
  /* the one with the umbrella takes the air */
  function stroll(a, dt) { const h = B.at.hither; if (a.wait === undefined) { a.wait = 5; a.k = 0; } if (a.wait > 0) { a.wait -= dt; a.act = 'work'; return; } if (!a.rg) { a.k++; const b = a.k*1.1 + .8, r = 15 + 4*sin(a.k*2.3); a.rg = { x: h.x + sin(b)*r, z: h.z + cos(b)*r, t: 0, stuck: 0, veer: 0 }; } a.act = 'walk'; if (stride(a, a.rg, dt) || a.rg.t > 25) { a.rg = null; a.wait = 4 + a.rnd()*7; } }

  function live(a, dt) {
    const P = B.player, dx = P.x-a.x, dz = P.z-a.z, pd = hypot(dx, dz), level = abs(P.y-a.y) < 4, here = a.close ? pd < 6.4 && level : pd < 4.8 && level, to = atan2(dx, dz), busy = a.held || a.talking > .02; if (here && !a.close) a.greet = 9; a.close = here; a.greet = max(0, a.greet - dt); a.hail = max(0, a.hail - dt); a.stance.splay = a.stance.splay;
    if (a.one) { a.once += dt; a.oneT -= dt; if (a.oneT <= 0) a.one = null; }
    if (a.go) { a.look = pd < 9 ? [P.x, P.y + 1.2, P.z] : null; a.act = a.go.run ? 'run' : 'walk'; if (stride(a, a.go, dt)) { const g = a.go; a.go = null; a.act = 'idle'; a.greet = 4; a.rest = 5; g.res(hypot(g.x-a.x, g.z-a.z) < 2.6); } }
    else if (busy) { a.look = [P.x, P.y + 1.22, P.z]; a.act = 'talk'; if (!a.stay && abs(B.turn(a.yaw, to)) > .12) a.yaw = B.dampAngle(a.yaw, to, 4, dt); a.rest = 3; }
    else {
      const wave = !a.stay && a.kind !== 'smalt' && pd < 13 && pd > 5 && level && P.mode !== 'glide' && a.hail === 0 && (a.kind === 'watchet' || a.kind === 'folk' && a.type % 2 === 0); if (wave) { a.play('wave', 1.9); a.hail = 90; }
      const mind = here && (a.greet > 0 || a.kind === 'smalt') || a.one === 'wave'; a.look = here || a.one === 'wave' ? [P.x, P.y + 1.2, P.z] : null; if (mind && a.kind !== 'bent') { a.act = 'idle'; if (abs(B.turn(a.yaw, to)) > .5 || a.facing) { a.facing = abs(B.turn(a.yaw, to)) > .1; a.yaw = B.dampAngle(a.yaw, to, 3.6, dt); } a.rest = 2.5; }
      else if ((a.rest = max(0, (a.rest||0) - dt)) > 0) a.act = a.kind === 'bent' ? 'work' : 'idle';
      else if (a.kind === 'smalt') smaltDay(a, dt); else if (a.type === 5) stroll(a, dt);
      else { const h = a.home, d = hypot(h.x-a.x, h.z-a.z); if (d > .35) { a.hg = a.hg || { x: h.x, z: h.z, t: 0, stuck: 0, veer: 0 }; a.act = 'walk'; if (stride(a, a.hg, dt) && d > .35) { a.put(h.x, h.z, h.y, h.yaw); } if (d > 30 && a.far > 160) { a.put(h.x, h.z, h.y, h.yaw); a.hg = null; } } else { a.hg = null; a.sp = 0; a.yaw = B.dampAngle(a.yaw, h.yaw, 3.5, dt); a.act = abs(B.turn(a.yaw, h.yaw)) > .3 ? 'idle' : 'work'; } }
    }
    if (a.one && !a.go && !busy) a.act = a.one; if (a.act !== 'walk' && a.act !== 'run') a.sp = 0;
    if (a.act !== 'work' && a.kind !== 'bent') a.shut = false;
    if (!a.go && !a.hidden && a.far < 60) { const g = B.land.ground(a.x, a.z, a.gy !== undefined && abs(a.gy - a.y) < .9 ? a.gy : a.y, .4); if (abs(g.y - a.y) < 2.5) a.y = damp(a.y, g.y, 14, dt); }
    const nt = B.gl.env.uNight || 0; for (const o of a.o) if (!o.fixed) o.glow = .13 + .05*nt; a.oAll.glow = .13 + .05*nt; a.update(dt);
  }

  A.peopleInit = () => { WHO.forEach((id, i) => person(id, id, 11 + i)); for (let i = 0; i < 6; i++) person('folk' + (i+1), 'folk', i); };
  A.peopleUpdate = dt => { for (const a of mine) live(a, dt); };

  A.init = () => { const t0 = performance.now(); nearInit(); A.peopleInit(); A.initMs = performance.now() - t0; };
  A.update = dt => { if (!dt) return; A.near.drive(dt); A.peopleUpdate(dt); };
  A.draw = () => { A.near.draw(); for (const a of mine) a.draw(); };
})();
