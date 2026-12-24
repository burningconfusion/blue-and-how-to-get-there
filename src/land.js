/* The land. One height for every place, worked out from a few rules, plus things you can stand on and bump into. */
(() => {
  const { sqrt, max, min, abs, exp, floor, hypot } = Math, S = B.smooth, L = B.land = {};
  const N = L.N = B.touch ? 512 : 1024, CS = 2048 / N;

  /* where everything is. x east, z south, metres. y is filled in once the land exists. */
  B.at = {
    landing: { x: 12, z: 584 }, hither: { x: 30, z: 496, r: 58, h: 7 }, jetty: { x: 96, z: 560 }, bice: { x: -112, z: 418, r: 36, h: 13 },
    light: { x: 236, z: 716, r: 20, h: 17 }, lake: { x: 40, z: 170, r: 96, level: 34 }, bent: { x: 122, z: 272, r: 10, h: 40 }, bower: { x: 214, z: 306, r: 16, h: 23 },
    kiln: { x: 344, z: 404, r: 30, h: 9 }, vat: { x: 520, z: 130, r: 104 }, quarry: { x: 338, z: -292, r: 36, h: 128 }, peak: { x: 430, z: -385 },
    ice: { x: -120, z: -640, r: 178, h: 74 }, slip: { x: -226, z: -196, r: 34, floor: 7 }, slant: { x: -520, z: 0, r: 175 }, perse: { x: -330, z: 340, r: 32, h: 10 },
    spit: { x: -640, z: 330 }, spitEnd: { x: -930, z: 430 }, once: { x: 806, z: -170, r: 26, h: 9 }, lizard: { x: 152, z: 462, r: 7, h: 11 }, penguins: { x: -432, z: 528 }, top: { x: 40, z: 60, y: 432 },
  };
  const A = B.at;
  const BLOBS = [[0,80,410],[370,-250,330],[-130,-560,265],[-480,40,290],[440,140,265],[0,390,210],[-320,330,150],[330,360,120],[-230,-200,260],[236,716,48],[806,-170,52],[-250,640,34],[640,480,46],[-760,-330,60],[-700,-250,36]];
  L.roads = [[[12,575],[24,540],[30,496],[-20,455],[-112,418]], [[30,496],[70,430],[110,370],[122,272],[214,306],[300,350],[344,404]], [[122,272],[140,200],[150,120],[260,100],[400,130],[440,130]], [[30,496],[-60,452],[-200,370],[-330,340],[-430,250],[-480,120],[-500,20]], [[-430,250],[-560,310],[-640,330]], [[122,272],[60,290],[-60,220],[-120,60],[-170,-80],[-196,-150]], [[-170,-80],[-60,-140],[120,-170],[240,-220],[300,-262],[338,-292]], [[-60,-140],[-90,-280],[-110,-420],[-120,-470]], [[30,496],[70,530],[96,556]], [[110,370],[152,462]]];

  const seg = (x, z, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], t = B.clamp(((x-a[0])*dx + (z-a[1])*dz) / (dx*dx + dz*dz)); return hypot(x-a[0]-dx*t, z-a[1]-dz*t); };
  const segs = L.roads.flatMap(r => r.slice(1).map((p, i) => [r[i], p, min(r[i][0], p[0])-14, max(r[i][0], p[0])+14, min(r[i][1], p[1])-14, max(r[i][1], p[1])+14]));
  L.road = (x, z) => { let d = 99; const wx = x + 3*B.noise(x*.05, z*.05), wz = z + 3*B.noise(x*.05+9, z*.05); for (const s of segs) if (wx > s[2] && wx < s[3] && wz > s[4] && wz < s[5]) d = min(d, seg(wx, wz, s[0], s[1])); return d; };
  const pads = ['hither','bice','light','bent','bower','kiln','quarry','perse','once','lizard'].map(k => A[k]);

  L.coast = (x, z) => { let c = -1e9; for (const b of BLOBS) { const d = b[2] - hypot(x-b[0], z-b[1]); c = c < -1e8 ? d : (() => { const h = B.clamp(.5+.5*(d-c)/60); return c + (d-c)*h + 60*h*(1-h)*.5; })(); } const n = c > -120 && c < 160 ? 1 : .4; return c + n*(34*B.noise(x*.009, z*.009) + 16*B.noise(x*.027+50, z*.027) + 5*B.noise(x*.09, z*.09+20)); };

  function height(x, z) {
    let c = L.coast(x, z), h;
    if (c < 0) h = -min(46, (-c)*.16 + max(0, -c-60)*.12) + (c < -30 ? 3*B.noise(x*.03, z*.03) : 0); else h = c < 22 ? c*.13 : 2.86 + (c-22)*.10*S(0, 40, c) ;
    h = min(h, 17 + (c > 0 ? 0 : 0));
    const inl = S(18, 130, c); if (inl > 0) h += inl * (B.fbm(x*.0042, z*.0042, 4)*24 + 7 + 6*B.noise(x*.016+3, z*.016));
    /* the mountain that came over the sea */
    let d = hypot(x-A.peak.x, z-A.peak.z); if (d < 350) { const m = 1 - d/350, r = B.ridge(x*.0075, z*.0075, 5); h += 208*Math.pow(m, 1.75)*(.80+.34*r) + 34*m*r*S(0,.4,m); }
    /* the ice */
    d = hypot(x-A.ice.x, (z-A.ice.z)*1.12) + 22*B.noise(x*.02, z*.02) + 7*B.noise(x*.07, z*.07); if (d < 215) { const m = S(196, 176, d); if (m > 0) { let t = A.ice.h + 5*B.fbm(x*.012, z*.012, 3) + 20*S(110, 0, d); const cr = abs(B.noise(x*.013+80, z*.022)); t -= 26*S(.035, .008, cr)*S(178, 150, d); h = B.lerp(h, t, m); } }
    /* the undecided lake, in its old volcano */
    d = hypot(x-A.lake.x, z-A.lake.z) + 5*B.noise(x*.03, z*.03); if (d < 230) { h = B.lerp(h, 26, S(230, 130, d)); h += 26*exp(-(((d-122)/27)**2)); if (d < 112) h = B.lerp(h, A.lake.level - 2 - 22*S(96, 30, d), S(112, 94, d)); }
    /* vat's terraces: a hill cut into steps */
    d = hypot(x-A.vat.x, z-A.vat.z) + 7*B.noise(x*.022, z*.022); if (d < 150) { const raw = 14 + 38*S(125, 8, d), st = 5.4, q = raw/st, f = q - floor(q), t = (floor(q) + S(.74, 1, f))*st; h = B.lerp(h, t, S(146, 116, d)); }
    /* the slip */
    d = hypot(x-A.slip.x, z-A.slip.z); if (d < 210) { h += 48*S(205, 62, d); const e = d + 4*B.noise(x*.06, z*.06) + 2*B.noise(x*.2, z*.2); h = B.lerp(h, A.slip.floor + 1.2*B.noise(x*.08, z*.08), S(A.slip.r+7, A.slip.r-1, e)); }
    /* slant's wood lies low and soft */
    d = hypot(x-A.slant.x, z-A.slant.z); if (d < 230) h = B.lerp(h, 15 + 7*B.noise(x*.011, z*.011) + 3*B.noise(x*.03, z*.03), S(230, 150, d)*S(4, 50, c));
    /* the sandbar where the hour walks */
    d = seg(x, z, [-600, 318], [A.spitEnd.x, A.spitEnd.z]) + 5*B.noise(x*.03, z*.03); if (d < 60) h = max(h, 2.1 - (d/19)**2*2.1);
    /* flat places for people */
    for (const p of pads) { const e = hypot(x-p.x, z-p.z); if (e < p.r*1.9) h = B.lerp(h, p.h + .35*B.noise(x*.05, z*.05), S(p.r*1.9, p.r*.9, e)); }
    d = L.road(x, z); if (d < 12 && h > 1 && h < 100) h -= .35*S(5, 2, d);
    return h;
  }

  /* what the ground is made of. colours are by place, so you always know roughly where you are */
  const REG = [[A.vat, 230, '#33489f', '#6079d2'], [A.slant, 250, '#185d8a', '#3f92b8'], [A.ice, 330, '#6fb4d6', '#a7daeb'], [A.peak, 380, '#2c48a4', '#5c7fdc'], [A.hither, 260, '#2f7cc0', '#6cb0e4'], [A.lake, 210, '#3a70bc', '#7aa8e4'], [A.slip, 200, '#315a96', '#6a8ec6'], [A.perse, 170, '#406eb0', '#86a9dc']].map(r => [r[0].x, r[0].z, r[1], B.rgb(r[2]), B.rgb(r[3])]);
  const c0 = B.rgb('#2f6cb8'), c1 = B.rgb('#6ba3de'), SAND = B.rgb('#d9e6f0'), ROCK = B.rgb('#5674b4'), ROCK2 = B.rgb('#8aa4d8'), SNOW = B.rgb('#eef5fb'), ICE = B.rgb('#b5dff0'), PATH = B.rgb('#a9c4e2'), SEA = B.rgb('#7fa9d2'), LAPIS = B.rgb('#2b49c4');
  function look(x, z, h, ny, c, o) {
    let w = .35, r = c0[0]*w, g = c0[1]*w, b = c0[2]*w, R = c1[0]*w, Gn = c1[1]*w, Bl = c1[2]*w;
    for (const q of REG) { const d = hypot(x-q[0], z-q[1]); if (d < q[2]*1.6) { const k = exp(-((d/q[2])**2)*2.2)*2; w += k; r += q[3][0]*k; g += q[3][1]*k; b += q[3][2]*k; R += q[4][0]*k; Gn += q[4][1]*k; Bl += q[4][2]*k; } }
    const v = B.clamp(.42 + .55*B.fbm(x*.012+40, z*.012, 3) + .12*B.noise(x*.11, z*.11)); r = (r + (R-r)*v)/w; g = (g + (Gn-g)*v)/w; b = (b + (Bl-b)*v)/w;
    let gr = S(.72, .86, ny) * S(1.9, 3.6, h) * (.35 + .65*S(-.35, .25, B.noise(x*.018, z*.018))); const mix = (q, k) => { r += (q[0]-r)*k; g += (q[1]-g)*k; b += (q[2]-b)*k; gr *= 1-k; };
    const rk = S(.84, .68, ny); if (rk > 0) { const t = B.clamp(.5 + .6*B.noise(x*.03, h*.12)); mix([ROCK[0]+(ROCK2[0]-ROCK[0])*t, ROCK[1]+(ROCK2[1]-ROCK[1])*t, ROCK[2]+(ROCK2[2]-ROCK[2])*t], rk); }
    if (h < 3.4) mix(h < -1 ? SEA : SAND, S(3.4, 2.2, h));
    const dp = hypot(x-A.peak.x, z-A.peak.z); if (dp < 330 && h > 60) { mix(LAPIS, S(.86, .6, ny)*.55*S(60, 110, h)*S(-.2, .5, B.noise(x*.02+7, h*.05))); mix(SNOW, S(150, 178, h + 18*B.noise(x*.03, z*.03))*S(.5, .68, ny)); if (h > 95) gr *= S(150, 95, h); }
    const di = hypot(x-A.ice.x, (z-A.ice.z)*1.12); if (di < 230 && h > 34) mix(ny > .75 ? SNOW : ICE, S(34, 62, h)*S(228, 200, di));
    const dl = hypot(x-A.lake.x, z-A.lake.z); if (dl < 112 && h < A.lake.level + 2) mix(ROCK2, .7);
    const ds = hypot(x-A.slip.x, z-A.slip.z); if (ds < 40 && h < 30) { mix(B.rgb('#23407e'), .55); gr *= .4; }
    const road = L.road(x, z); if (road < 4 && h > 1.2) mix(PATH, S(3.1, 1.5, road)*.82);
    for (const p of pads) { const e = hypot(x-p.x, z-p.z); if (e < p.r) gr *= .35 + .65*S(p.r*.55, p.r, e); }
    o[0] = r; o[1] = g; o[2] = b; o[3] = B.clamp(gr);
  }

  /* make it, a few rows at a time so the page can breathe */
  L.make = async tell => {
    const M = N + 1, H = L.H = new Float32Array(M*M), C = new Float32Array(M*M); let t = performance.now();
    for (let j = 0; j < M; j++) { for (let i = 0; i < M; i++) { const x = i*CS-1024, z = j*CS-1024; H[j*M+i] = height(x, z); } if (performance.now() - t > 40) { tell && tell(j / M * .7); await new Promise(r => setTimeout(r)); t = performance.now(); } }
    const nm = new Uint8Array(N*N*4), gd = new Uint8Array(N*N*4), o = [0,0,0,0];
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const k = j*M+i, k4 = (j*N+i)*4, xl = H[j*M+max(0,i-1)], xr = H[k+1], zu = H[max(0,j-1)*M+i], zd = H[k+M], sx = i ? 2 : 1, sz = j ? 2 : 1; let nx = (xl-xr)/(sx*CS), nz = (zu-zd)/(sz*CS); const l = 1/sqrt(nx*nx+1+nz*nz); nx *= l; nz *= l; nm[k4] = nx*127.5+127.5; nm[k4+1] = l*127.5+127.5; nm[k4+2] = nz*127.5+127.5; nm[k4+3] = 255;
        look(i*CS-1024+CS/2, j*CS-1024+CS/2, H[k], l, 0, o); gd[k4] = o[0]*255; gd[k4+1] = o[1]*255; gd[k4+2] = o[2]*255; gd[k4+3] = o[3]*255; }
      if (performance.now() - t > 40) { tell && tell(.7 + j / N * .3); await new Promise(r => setTimeout(r)); t = performance.now(); } }
    L.G = gd; B.gl.landTextures(N, H, nm, gd);
    for (const k in A) if (A[k].y === undefined) A[k].y = L.h(A[k].x, A[k].z);
    L.lake = B.gl.pool(A.lake.x, A.lake.z, A.lake.level, 108, '#8fa3b8');       // story.js changes its mind for it
  };

  /* asking the land things */
  L.h = (x, z) => { const M = N+1; let u = (x+1024)/CS, v = (z+1024)/CS; if (u < 0 || v < 0 || u >= N || v >= N) return -40; const i = floor(u), j = floor(v), k = j*M+i; u -= i; v -= j; const H = L.H; return (H[k]*(1-u)+H[k+1]*u)*(1-v) + (H[k+M]*(1-u)+H[k+M+1]*u)*v; };
  L.normal = (x, z, e = 1.2) => { const a = L.h(x-e, z)-L.h(x+e, z), b = L.h(x, z-e)-L.h(x, z+e), l = 1/hypot(a, 2*e, b); return [a*l, 2*e*l, b*l]; };
  L.grass = (x, z) => { const i = floor((x+1024)/CS), j = floor((z+1024)/CS); return i < 0 || j < 0 || i >= N || j >= N ? 0 : L.G[(j*N+i)*4+3]/255; };          // 0..1, how grassy
  L.pools = []; L.water = (x, z) => { const h = L.h(x, z); for (const p of L.pools) if (abs(p.x-x) < p.r && abs(p.z-z) < p.r && h < p.y && h > p.y-12 && hypot(p.x-x, p.z-z) < p.r) return p.y; return hypot(x-A.lake.x, z-A.lake.z) < 108 && h < A.lake.level ? A.lake.level : 0; };                                                                   // the water level here
  /* what kind of place: 'sea','lake','sand','ice','snow','rock','slant','vat','slip','mountain','meadow' */
  L.kind = (x, z) => { const h = L.h(x, z), d = p => hypot(x-p.x, z-p.z); if (d(A.lake) < 108 && h < A.lake.level) return 'lake'; if (h < 0) return 'sea'; if (d(A.ice) < 200 && h > 45) return 'ice'; if (d(A.peak) < 330 && h > 158) return 'snow'; if (h < 3) return 'sand'; if (d(A.slip) < 36 && h < 30) return 'slip'; if (L.normal(x, z)[1] < .74) return 'rock'; if (d(A.slant) < 190) return 'slant'; if (d(A.vat) < 125) return 'vat'; if (d(A.peak) < 300 && h > 60) return 'mountain'; return 'meadow'; };

  /* things to stand on. round: {x,z,r,y} or a box: {x,z,w,d,yaw,y}. top may be a function (dx,dz) => height above y. under: how thick (default .6). */
  const cell = 32, plats = new Map(), walls = new Map(), movers = [], put = (map, o, r) => { for (let i = floor((o.x-r)/cell); i <= floor((o.x+r)/cell); i++) for (let j = floor((o.z-r)/cell); j <= floor((o.z+r)/cell); j++) { const k = i*4096+j; if (!map.has(k)) map.set(k, []); map.get(k).push(o); } }, NONE = [], near = (map, x, z) => map.get(floor(x/cell)*4096+floor(z/cell)) || NONE;
  L.platform = o => { o.yaw = o.yaw || 0; if (o.moving) movers.push(o); else put(plats, o, o.r || hypot(o.w, o.d)/2); return o; };
  const over = (p, x, z) => { const dx = x-p.x, dz = z-p.z; if (p.r) return dx*dx+dz*dz <= p.r*p.r ? p.y + (p.top ? p.top(dx, dz) : 0) : null; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), u = dx*c-dz*s, v = dx*s+dz*c; return abs(u) <= p.w/2 && abs(v) <= p.d/2 ? p.y + (p.top ? p.top(u, v) : 0) : null; };
  /* the ground beneath a point: the highest thing at or below y (+ a step up). returns {y, on: platform or null} */
  L.ground = (x, z, y = 1e9, step = .55) => { let best = L.h(x, z), on = null; for (const p of near(plats, x, z)) { if (p.off) continue; const t = over(p, x, z); if (t !== null && t <= y+step && t > best) { best = t; on = p; } } for (const p of movers) { if (p.off) continue; const t = over(p, x, z); if (t !== null && t <= y+step+.3 && t > best) { best = t; on = p; } } return { y: best, on }; };
  /* things to bump into. round: {x,z,r,y0,y1} or box {x,z,w,d,yaw,y0,y1}. y0,y1: bottom and top */
  L.wall = o => { o.yaw = o.yaw || 0; if (o.y0 === undefined) o.y0 = -99; if (o.y1 === undefined) o.y1 = 999; put(walls, o, (o.r || hypot(o.w, o.d)/2) + 1); return o; };
  /* push a round body of radius r out of any walls. changes and returns p = [x, z] */
  L.bump = (p, y, r = .35, tall = 1.5) => { for (const o of near(walls, p[0], p[1])) { if (o.off || y >= o.y1-.05 || y+tall <= o.y0) continue; const dx = p[0]-o.x, dz = p[1]-o.z; if (o.r) { const d = hypot(dx, dz), m = o.r+r; if (d < m) { const k = d > .001 ? m/d : 0; p[0] = o.x+dx*k; p[1] = o.z+dz*k; } } else { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); let u = dx*c-dz*s, v = dx*s+dz*c; const U = o.w/2+r, V = o.d/2+r; if (abs(u) < U && abs(v) < V) { if (U-abs(u) < V-abs(v)) u = u < 0 ? -U : U; else v = v < 0 ? -V : V; p[0] = o.x+u*c+v*s; p[1] = o.z-u*s+v*c; } } } return p; };
  /* is this point inside something big and solid? for the camera, which ignores tree trunks and posts */
  L.veils = []; L.solid = (x, y, z) => { for (const v of L.veils) if (y > v.y0 && y < v.y1 && (x-v.x)**2 + (z-v.z)**2 < v.r*v.r) return true; for (const o of near(walls, x, z)) { if (o.off || y > o.y1 || y < o.y0) continue; const dx = x-o.x, dz = z-o.z; if (o.r) { if (o.r > .9 && dx*dx+dz*dz < o.r*o.r) return true; } else if (max(o.w, o.d) > 1.6) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); if (abs(dx*c-dz*s) < o.w/2 + .12 && abs(dx*s+dz*c) < o.d/2 + .12) return true; } } for (const p of near(plats, x, z)) { if (p.off) continue; const t = over(p, x, z); if (t !== null && y < t + .15 && y > t - (p.under || .6)) return true; } return false; };
  /* scatter: n tries inside a circle; calls f(x,z,y,rand) where the ground suits */
  L.scatter = (seed, n, cx, cz, r, ok, f) => { const q = B.rng(seed); let k = 0; for (let i = 0; i < n; i++) { const a = q()*B.TAU, d = sqrt(q())*r, x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d, y = L.h(x, z); if (ok(x, z, y, q)) { f(x, z, y, q); k++; } } return k; };
})();
