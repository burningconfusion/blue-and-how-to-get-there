/* A small workbench for making shapes. Everything in the world is built with this.

   const g = B.geo();
   g.color('#2a5fd0').box(1, 2, 1);
   g.push().move(0, 2, 0).rotY(.4).cone(.5, 1, 6).pop();
   const mesh = g.mesh();

   Units are metres. y is up. Models face +z. Shapes with a base (cyl, cone, lathe, tube, leaf) start at the
   current origin and go up y. box, sphere, blob and torus are centred on it. */
(() => {
  const { sin, cos, PI, hypot } = Math, TAU = PI * 2, M = B.m4;
  class Geo {
    constructor() { this.P = []; this.N = []; this.C = []; this.V = []; this.m = M.id(); this.st = []; this.c = [1, 1, 1]; this.e = 0; this.w = 0; this.wf = null; this.cf = null; this.pv = null; }
    /* pen */
    color(c, glow = 0) { this.c = B.rgb(c); this.e = glow; this.cf = null; return this; }
    paint(fn, glow = 0) { this.cf = fn; this.e = glow; return this; }          // colour by position: (x,y,z in model space) => '#hex' or [r,g,b]
    sway(w) { if (typeof w === 'function') this.wf = w; else { this.w = w; this.wf = null; } return this; }   // 0..1, how far wind moves it; or (x,y,z)=>0..1
    bloom(fn) { const o = this.pv; this.pv = M.at(this.m, 0, 0, 0); fn(this); this.pv = o; return this; }       // these parts open out of the current origin, late in a plant's growth
    /* place */
    push() { this.st.push(this.m.slice()); return this; }
    pop() { this.m = this.st.pop(); return this; }
    by(m) { this.m = M.mul(this.m, m); return this; }
    move(x, y, z) { return this.by(M.trs(x, y, z)); }
    rotX(a) { return this.by(M.trs(0, 0, 0, 0, a)); }
    rotY(a) { return this.by(M.trs(0, 0, 0, a)); }
    rotZ(a) { return this.by(M.trs(0, 0, 0, 0, 0, a)); }
    scale(x, y = x, z = x) { return this.by(M.trs(0, 0, 0, 0, 0, 0, x, y, z)); }
    ring(n, fn) { for (let i = 0; i < n; i++) { this.push().rotY(i / n * TAU); fn(this, i); this.pop(); } return this; }
    /* raw */
    tri(a, b, c, na, nb, nc) {
      const m = this.m, A = M.at(m, ...a), Q = M.at(m, ...b), R = M.at(m, ...c);
      let nx = (Q[1]-A[1])*(R[2]-A[2]) - (Q[2]-A[2])*(R[1]-A[1]), ny = (Q[2]-A[2])*(R[0]-A[0]) - (Q[0]-A[0])*(R[2]-A[2]), nz = (Q[0]-A[0])*(R[1]-A[1]) - (Q[1]-A[1])*(R[0]-A[0]);
      const l = hypot(nx, ny, nz); if (l < 1e-9) return this; nx /= l; ny /= l; nz /= l;
      const turn = n => { if (!n) return [nx, ny, nz];                          // smooth normals ride through the (inverse transpose of the) current matrix
        const sx = m[0]*m[0]+m[1]*m[1]+m[2]*m[2], sy = m[4]*m[4]+m[5]*m[5]+m[6]*m[6], sz = m[8]*m[8]+m[9]*m[9]+m[10]*m[10], a = n[0]/sx, b = n[1]/sy, c = n[2]/sz;
        let x = m[0]*a+m[4]*b+m[8]*c, y = m[1]*a+m[5]*b+m[9]*c, z = m[2]*a+m[6]*b+m[10]*c; const k = 1/(hypot(x,y,z)||1); return [x*k, y*k, z*k]; };
      this.put(A, turn(na)); this.put(Q, turn(nb)); this.put(R, turn(nc)); return this;
    }
    put(p, n) {
      this.P.push(p[0], p[1], p[2]);
      const w = B.clamp(this.wf ? this.wf(...p) : this.w); this.N.push(n[0], n[1], n[2], this.pv ? -Math.max(w, .01) : w);
      const c = this.cf ? B.rgb(this.cf(...p)) : this.c; this.C.push(c[0], c[1], c[2], this.e);
      const v = this.pv || p; this.V.push(v[0], v[1], v[2]);
    }
    quad(a, b, c, d, n) { return this.tri(a, b, c, n, n, n).tri(a, c, d, n, n, n); }         // anticlockwise seen from the front
    sheet(a, b, c, d) { return this.quad(a, b, c, d).quad(d, c, b, a); }                         // both sides
    /* shapes */
    box(w, h, d, taper = 1) {
      const x = w/2, y = h/2, z = d/2, X = x*taper, Z = z*taper, p = [[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z],[-X,y,-Z],[X,y,-Z],[X,y,Z],[-X,y,Z]];
      for (const f of [[3,2,6,7],[1,0,4,5],[2,1,5,6],[0,3,7,4],[7,6,5,4],[0,1,2,3]]) this.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]]);
      return this;
    }
    lathe(pts, seg = 10, smooth = true) {                                                       // pts: [[radius, y], ...] bottom to top
      const ns = pts.map((p, i) => { const a = pts[Math.max(0, i-1)], b = pts[Math.min(pts.length-1, i+1)], dx = b[0]-a[0], dy = b[1]-a[1], l = hypot(dx, dy) || 1; return [dy/l, -dx/l]; });
      for (let i = 0; i < seg; i++) { const a = i/seg*TAU, b = (i+1)/seg*TAU, sa = sin(a), ca = cos(a), sb = sin(b), cb = cos(b);
        for (let j = 0; j < pts.length-1; j++) { const [r, y] = pts[j], [R, Y] = pts[j+1], n = ns[j], q = ns[j+1];
          const A = [r*sa,y,r*ca], C = [r*sb,y,r*cb], D = [R*sb,Y,R*cb], E = [R*sa,Y,R*ca];
          if (smooth) { const nA=[n[0]*sa,n[1],n[0]*ca], nC=[n[0]*sb,n[1],n[0]*cb], nD=[q[0]*sb,q[1],q[0]*cb], nE=[q[0]*sa,q[1],q[0]*ca]; this.tri(A,C,D,nA,nC,nD).tri(A,D,E,nA,nD,nE); }
          else this.quad(A, C, D, E); } }
      return this;
    }
    cyl(r0, r1, h, seg = 10, smooth = true) { this.lathe([[r0, 0], [r1, h]], seg, smooth); if (r1 > .001) this.push().move(0, h, 0).disc(r1, seg).pop(); if (r0 > .001) this.push().rotX(PI).disc(r0, seg).pop(); return this; }
    cone(r, h, seg = 8, smooth = false) { return this.cyl(r, 0, h, seg, smooth); }
    disc(r, seg = 12) { for (let i = 0; i < seg; i++) { const a = i/seg*TAU, b = (i+1)/seg*TAU; this.tri([0,0,0], [r*sin(a),0,r*cos(a)], [r*sin(b),0,r*cos(b)]); } return this; }
    sphere(r, seg = 12, rings = 8, from = 0, to = 1) { const p = []; for (let i = 0; i <= rings; i++) { const a = (from + (to-from)*i/rings) * PI; p.push([r*sin(a), -r*cos(a)]); } return this.lathe(p, seg); }   // from/to 0..1 bottom to top, for bowls and domes
    torus(R, r, seg = 16, tube = 8, arc = 1) {
      const at = (i, j) => { const a = i/seg*TAU*arc, b = j/tube*TAU, n = [cos(b)*sin(a), sin(b), cos(b)*cos(a)]; return [[(R+r*cos(b))*sin(a), r*sin(b), (R+r*cos(b))*cos(a)], n]; };
      for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) { const [a,na] = at(i,j), [b,nb] = at(i+1,j), [c,nc] = at(i+1,j+1), [d,nd] = at(i,j+1); this.tri(a,b,c,na,nb,nc).tri(a,c,d,na,nc,nd); }
      return this;
    }
    blob(r, rough = .2, seed = 1, detail = 1, squash = 1) {                                     // a stone, a cloud, a head of leaves
      const t = (1+Math.sqrt(5))/2, v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
      let f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(q => q.map(i => v[i]));
      const mid = (a, b) => [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2], nrm = a => { const l = hypot(...a); return [a[0]/l,a[1]/l,a[2]/l]; };
      f = f.map(q => q.map(nrm));
      for (let i = 0; i < detail; i++) f = f.flatMap(([a,b,c]) => { const p = nrm(mid(a,b)), q = nrm(mid(b,c)), s = nrm(mid(c,a)); return [[a,p,s],[p,b,q],[s,q,c],[p,q,s]]; });
      const out = a => { const k = r * (1 + rough * (B.noise(a[0]*1.7+seed*7.1, a[1]*1.7+a[2]*2.3+seed*3.3) + .5*B.noise(a[0]*4+seed, a[1]*3.1-a[2]*4))); return [a[0]*k, a[1]*k*squash, a[2]*k]; };
      for (const q of f) this.tri(out(q[0]), out(q[1]), out(q[2]));
      return this;
    }
    tube(pts, radius, seg = 6, smooth = true) {                                                // pts: [[x,y,z],...]; radius: number or t => number, t 0..1
      const n = pts.length, R = typeof radius === 'function' ? radius : () => radius, rings = []; let px = [1, 0, 0];
      for (let i = 0; i < n; i++) { const a = pts[Math.max(0,i-1)], b = pts[Math.min(n-1,i+1)]; let d = [b[0]-a[0],b[1]-a[1],b[2]-a[2]]; const l = hypot(...d)||1; d = d.map(q => q/l);
        let k = px[0]*d[0]+px[1]*d[1]+px[2]*d[2], u = [px[0]-d[0]*k, px[1]-d[1]*k, px[2]-d[2]*k], ul = hypot(...u); if (ul < .01) { u = Math.abs(d[2]) < .9 ? [d[1], -d[0], 0] : [0, d[2], -d[1]]; ul = hypot(...u); } u = u.map(q => q/ul); px = u;
        const v = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]], r = R(i/(n-1)); rings.push(Array.from({length: seg}, (_, j) => { const a = j/seg*TAU, q = [0,1,2].map(c => u[c]*cos(a)+v[c]*sin(a)); return [q.map((w,c) => pts[i][c]+w*r), q]; })); }
      for (let i = 0; i < n-1; i++) for (let j = 0; j < seg; j++) { const k = (j+1)%seg, a = rings[i][j], b = rings[i][k], c = rings[i+1][k], d = rings[i+1][j]; if (smooth) this.tri(a[0],b[0],c[0],a[1],b[1],c[1]).tri(a[0],c[0],d[0],a[1],c[1],d[1]); else this.quad(a[0],b[0],c[0],d[0]); }
      for (const [q, f] of [[rings[0], 1], [rings[n-1], 0]]) if (hypot(q[0][0][0]-q[seg>>1][0][0], q[0][0][1]-q[seg>>1][0][1], q[0][0][2]-q[seg>>1][0][2]) > .004) for (let j = 1; j < seg-1; j++) f ? this.tri(q[0][0], q[j+1][0], q[j][0]) : this.tri(q[0][0], q[j][0], q[j+1][0]);
      return this;
    }
    leaf(len, width, bend = .4, segs = 4, fold = .15, shape = t => sin(PI * Math.min(1, t * .92 + .08) ** .8)) {   // rises up y, bends towards +z, both sides
      const row = []; let y = 0, z = 0, a = 0;
      for (let i = 0; i <= segs; i++) { const t = i/segs, w = width/2 * Math.max(0, shape(t)) * (i === segs ? 0 : 1); row.push([[-w, y + fold*w*sin(a), z + fold*w*cos(a)*2], [0, y, z], [w, y + fold*w*sin(a), z + fold*w*cos(a)*2]]); a += bend/segs*2*(t+.3); y += cos(a)*len/segs; z += sin(a)*len/segs; }
      for (let i = 0; i < segs; i++) for (let j = 0; j < 2; j++) { const a = row[i][j], b = row[i][j+1], c = row[i+1][j+1], d = row[i+1][j]; this.quad(a, b, c, d).quad(d, c, b, a); }
      return this;
    }
    slab(shape, h) {                                                                          // shape: [[x,z],...] anticlockwise from above; stands on the origin, h tall
      const n = shape.length; let cx = 0, cz = 0; for (const p of shape) { cx += p[0]/n; cz += p[1]/n; }
      for (let i = 0; i < n; i++) { const a = shape[i], b = shape[(i+1)%n]; this.quad([a[0],0,a[1]], [b[0],0,b[1]], [b[0],h,b[1]], [a[0],h,a[1]]).tri([cx,h,cz], [a[0],h,a[1]], [b[0],h,b[1]]).tri([cx,0,cz], [b[0],0,b[1]], [a[0],0,a[1]]); }
      return this;
    }
    add(o, m = M.id()) { const save = this.m; this.push().by(m); const T = this.m, k = Math.cbrt(Math.abs(T[0]*(T[5]*T[10]-T[6]*T[9]) - T[4]*(T[1]*T[10]-T[2]*T[9]) + T[8]*(T[1]*T[6]-T[2]*T[5]))) || 1;
      for (let i = 0; i < o.P.length/3; i++) { const p = M.at(T, o.P[i*3], o.P[i*3+1], o.P[i*3+2]), v = M.at(T, o.V[i*3], o.V[i*3+1], o.V[i*3+2]), a = o.N[i*4], b = o.N[i*4+1], c = o.N[i*4+2]; let n = [T[0]*a+T[4]*b+T[8]*c, T[1]*a+T[5]*b+T[9]*c, T[2]*a+T[6]*b+T[10]*c]; const l = hypot(...n)||1;
        this.P.push(...p); this.V.push(...v); this.N.push(n[0]/l, n[1]/l, n[2]/l, o.N[i*4+3]); this.C.push(o.C[i*4], o.C[i*4+1], o.C[i*4+2], o.C[i*4+3]); }
      this.st.pop(); this.m = save; return this; }
    get tris() { return this.P.length / 9; }
    mesh() { return B.gl.mesh(this); }
  }
  B.geo = () => new Geo();
})();
