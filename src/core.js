/* Blue, and How to Get There. Core: maths, chance, noise, saving, input. */
'use strict';
const B = window.B = { t: 0, dt: 0, frame: 0, touch: matchMedia('(pointer: coarse)').matches, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
(() => {
  const { sin, cos, tan, sqrt, floor, min, max, abs, PI, exp } = Math;
  B.TAU = PI * 2;
  B.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  B.lerp = (a, b, t) => a + (b - a) * t;
  B.smooth = (a, b, x) => { x = B.clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  B.damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt);                       // frame-rate-independent easing towards b
  B.turn = (a, b) => { let d = (b - a) % B.TAU; if (d > PI) d -= B.TAU; if (d < -PI) d += B.TAU; return d; };   // shortest way from angle a to b
  B.dampAngle = (a, b, k, dt) => a + B.turn(a, b) * (1 - exp(-k * dt));
  B.dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  B.pop = t => { t = B.clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };      // 0..1 with a small overshoot

  /* chance */
  B.rng = seed => { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.range = (a, b) => a + (b - a) * f(); f.pick = l => l[floor(f() * l.length)]; f.int = (a, b) => floor(a + (b - a + 1) * f()); return f; };

  /* noise: smooth value noise from a table, -1..1 */
  const T = new Float32Array(65536), r0 = B.rng(1706);
  for (let i = 0; i < 65536; i++) T[i] = r0() * 2 - 1;
  B.noise = (x, y) => {
    const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
    const a = T[(j & 255) << 8 | i & 255], b = T[(j & 255) << 8 | i + 1 & 255], c = T[(j + 1 & 255) << 8 | i & 255], d = T[(j + 1 & 255) << 8 | i + 1 & 255];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  B.fbm = (x, y, n = 4) => { let s = 0, a = .5, k = 0; for (let i = 0; i < n; i++) { s += a * B.noise(x, y); k += a; a *= .5; const t = x * 1.6 - y * 1.2 + 11.3; y = x * 1.2 + y * 1.6 + 5.7; x = t; } return s / k; };
  B.ridge = (x, y, n = 4) => { let s = 0, a = .5, k = 0; for (let i = 0; i < n; i++) { s += a * (1 - abs(B.noise(x, y)) * 2); k += a; a *= .5; const t = x * 1.6 - y * 1.2 + 3.1; y = x * 1.2 + y * 1.6 + 8.9; x = t; } return s / k; };

  /* 4x4 matrices, column-major */
  const M = B.m4 = {
    id: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
    mul: (a, b, o = new Float32Array(16)) => {
      for (let c = 0; c < 4; c++) { const x = b[c*4], y = b[c*4+1], z = b[c*4+2], w = b[c*4+3]; for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*x + a[r+4]*y + a[r+8]*z + a[r+12]*w; }
      return o;
    },
    /* move, then turn (yaw about y, pitch about x, roll about z), then scale. Models face +z. */
    trs: (x, y, z, yaw = 0, pitch = 0, roll = 0, s = 1, sy = s, sz = s) => {
      const cy = cos(yaw), Sy = sin(yaw), cx = cos(pitch), sx = sin(pitch), cz = cos(roll), Sz = sin(roll);
      return new Float32Array([ (cy*cz + Sy*sx*Sz)*s, cx*Sz*s, (-Sy*cz + cy*sx*Sz)*s, 0,  (-cy*Sz + Sy*sx*cz)*sy, cx*cz*sy, (Sy*Sz + cy*sx*cz)*sy, 0,  Sy*cx*sz, -sx*sz, cy*cx*sz, 0,  x, y, z, 1 ]);
    },
    persp: (fov, asp, n, f) => { const t = 1 / tan(fov / 2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); },
    ortho: (l, r, b, t, n, f) => new Float32Array([2/(r-l),0,0,0, 0,2/(t-b),0,0, 0,0,-2/(f-n),0, -(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]),
    look: (e, c, u = [0, 1, 0]) => {
      let zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2], l = 1 / (Math.hypot(zx, zy, zz) || 1); zx *= l; zy *= l; zz *= l;
      let xx = u[1]*zz - u[2]*zy, xy = u[2]*zx - u[0]*zz, xz = u[0]*zy - u[1]*zx; l = 1 / (Math.hypot(xx, xy, xz) || 1); xx *= l; xy *= l; xz *= l;
      const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
      return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0, -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]);
    },
    inv: a => {
      const o = new Float32Array(16), [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33] = a;
      const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
      const d = 1 / (b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
      o[0]=(a11*b11-a12*b10+a13*b09)*d;o[1]=(a02*b10-a01*b11-a03*b09)*d;o[2]=(a31*b05-a32*b04+a33*b03)*d;o[3]=(a22*b04-a21*b05-a23*b03)*d;
      o[4]=(a12*b08-a10*b11-a13*b07)*d;o[5]=(a00*b11-a02*b08+a03*b07)*d;o[6]=(a32*b02-a30*b05-a33*b01)*d;o[7]=(a20*b05-a22*b02+a23*b01)*d;
      o[8]=(a10*b10-a11*b08+a13*b06)*d;o[9]=(a01*b08-a00*b10-a03*b06)*d;o[10]=(a30*b04-a31*b02+a33*b00)*d;o[11]=(a21*b02-a20*b04-a23*b00)*d;
      o[12]=(a11*b07-a10*b09-a12*b06)*d;o[13]=(a00*b09-a01*b07+a02*b06)*d;o[14]=(a31*b01-a30*b03-a32*b00)*d;o[15]=(a20*b03-a21*b01+a22*b00)*d;
      return o;
    },
    at: (m, x, y, z) => [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]],
  };

  /* colour: '#rrggbb' or [r,g,b] 0..1 */
  B.rgb = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c;
  B.lin = c => B.rgb(c).map(v => v ** 2.2);
  B.mixc = (a, b, t) => { a = B.rgb(a); b = B.rgb(b); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); };

  /* news: B.on('god', fn), B.emit('god', id) */
  const ears = {};
  B.on = (n, f) => { (ears[n] = ears[n] || []).push(f); };
  B.emit = (n, ...a) => { for (const f of ears[n] || []) f(...a); };

  /* saving. B.s is the whole saved game: plain data only. */
  const KEY = 'blue-and-how-to-get-there';
  B.fresh = () => ({ v: 1, met: {}, gods: {}, gifts: {}, seeds: {}, plants: [], things: {}, stories: {}, strays: {}, flags: {}, word: '', hour: 6.4, day: 1, at: null, last: 0, look: 1, invert: false, quiet: false });
  B.s = B.fresh();
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) { const f = B.s, kind = v => Array.isArray(v) ? 'list' : v === null ? 'none' : typeof v; for (const k in o) if (k === 'at') { if (Array.isArray(o.at) && o.at.length > 2 && o.at.every(Number.isFinite)) f.at = o.at; } else if (k in f ? kind(o[k]) === kind(f[k]) : ['boolean', 'number', 'string'].includes(typeof o[k])) f[k] = o[k]; f.plants = f.plants.filter(p => Array.isArray(p) && typeof p[0] === 'string' && p.slice(1, 4).every(Number.isFinite)); } } catch (e) {}
  B.keep = () => { if (B.noSave || (B.story && B.story.titling)) return; try { B.s.last = Date.now(); localStorage.setItem(KEY, B.before || JSON.stringify(B.s)); } catch (e) {} };      // B.before: how things stood before this conversation, so that nobody walks out half way through one and loses what they were about to be given
  B.forget = () => { try { localStorage.removeItem(KEY); } catch (e) {} };

  /* input. keys by KeyboardEvent.code; actions answer to several keys. */
  const I = B.input = { down: {}, hit: {}, mx: 0, my: 0, look: [0, 0], stick: [0, 0], wheel: 0, locked: false, on: true };
  const MAP = { jump: ['Space'], act: ['KeyE', 'Enter'], plant: ['KeyF'], sit: ['KeyC', 'KeyX'], run: ['ShiftLeft', 'ShiftRight'], book: ['Tab', 'KeyM', 'KeyJ'], next: ['KeyR'], prev: ['KeyQ'], back: ['Escape'], dive: ['KeyV'] };
  const names = {}; for (const a in MAP) for (const k of MAP[a]) names[k] = a;
  I.press = a => { if (!I.down[a]) { I.down[a] = 1; I.hit[a] = 1; B.emit('press', a); } };
  I.lift = a => { I.down[a] = 0; };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.metaKey || e.repeat) return;
    I.down[e.code] = 1; if (names[e.code]) I.press(names[e.code]);
    if (/^Digit/.test(e.code)) B.emit('digit', +e.code[5]);
    B.emit('key', e.code);
  });
  addEventListener('keyup', e => { I.down[e.code] = 0; if (names[e.code]) I.lift(names[e.code]); });
  addEventListener('blur', () => { I.down = {}; });
  /* where the visitor wants to go: x right, y forward, length up to 1 */
  I.move = () => {
    const d = I.down; let x = (d.KeyD ? 1 : 0) - (d.KeyA ? 1 : 0) + I.stick[0], y = (d.KeyW || d.ArrowUp ? 1 : 0) - (d.KeyS || d.ArrowDown ? 1 : 0) + I.stick[1];
    const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y];
  };
  I.end = () => { I.hit = {}; I.look[0] = I.look[1] = 0; I.wheel = 0; };
})();
