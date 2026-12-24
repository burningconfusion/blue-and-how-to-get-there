/* The press. Meshes, batches (many copies of one mesh), and the order things are printed in. */
(() => {
  const G = B.gl = {}; let gl, W = 0, H = 0, P = {}, fb, texC, texG, texD, shFb, shTex, noiseTex, landVao, landN, landI, grassVao, waterVao, waterN, sparkVao, sparkBuf, scale = 1;
  const SH = 2048, queue = [], batches = [], pools = [], sparks = new Float32Array(8 * 6000); let nSpark = 0;
  G.env = {}; G.stats = {}; G.quality = 1; G.grass = 1;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) { const log = gl.getShaderInfoLog(o), n = +(/0:(\d+)/.exec(log) || [])[1]; throw new Error(log + '\n' + s.split('\n').slice(Math.max(0, n - 3), n + 2).join('\n')); } gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    gl.useProgram(p); const unit = { uHeight: 0, uNorm: 1, uGround: 2, uNoise: 3, uShadow: 4, uC: 5, uG: 6, uD: 7 }; for (const k in unit) if (u[k]) gl.uniform1i(u[k].l, unit[k]);
    return { p, u };
  }
  function set(P, name, v) {
    const u = P.u[name]; if (!u || v === undefined) return; const l = u.l;
    switch (u.t) { case gl.FLOAT: gl.uniform1f(l, v); break; case gl.INT: gl.uniform1i(l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, v); break; }
  }
  const use = (P, extra) => { gl.useProgram(P.p); for (const k in G.env) set(P, k, G.env[k]); if (extra) for (const k in extra) set(P, k, extra[k]); return P; };

  function tex(unit, ifmt, w, h, fmt, type, data, filt, wrap, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  G.init = canvas => {
    gl = G.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) return false; G.canvas = canvas;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (B.ready && !B.dev) B.keep(); setTimeout(() => { const again = () => location.reload(); if (B.ui && B.ui.toast) B.ui.toast('The picture has gone. Touch anything to have it back.'); addEventListener('pointerdown', again, true); addEventListener('keydown', again, true); }, 2500); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
    const S = B.glsl; P = { obj: prog(S.objV(false), S.objF), inst: prog(S.objV(true), S.objF), land: prog(S.landV, S.landF), grass: prog(S.grassV, S.grassF), water: prog(S.waterV, S.waterF), sky: prog(S.fullV, S.skyF), spark: prog(S.sparkV, S.sparkF), post: prog(S.fullV, S.postF) };
    const r = B.rng(3), n = new Uint8Array(256 * 256 * 4); for (let i = 0; i < n.length; i++) n[i] = r() * 256; noiseTex = tex(3, gl.RGBA8, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, n, gl.LINEAR, gl.REPEAT);
    /* shadow */
    shTex = tex(4, gl.DEPTH_COMPONENT24, SH, SH, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]);
    /* one square of ground, used at every size, with a skirt to hide the joins */
    const K = 32, v = [], ix = []; for (let y = 0; y <= K; y++) for (let x = 0; x <= K; x++) v.push(x, y, 0); const id = (x, y) => y * (K + 1) + x;
    for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) ix.push(id(x, y), id(x, y+1), id(x+1, y+1), id(x, y), id(x+1, y+1), id(x+1, y));
    const edge = []; for (let i = 0; i < K; i++) edge.push([i, 0]); for (let i = 0; i < K; i++) edge.push([K, i]); for (let i = K; i > 0; i--) edge.push([i, K]); for (let i = K; i > 0; i--) edge.push([0, i]);
    const s0 = v.length / 3; for (const [x, y] of edge) v.push(x, y, 1); for (let i = 0; i < edge.length; i++) { const j = (i+1) % edge.length, a = id(...edge[i]), b = id(...edge[j]); ix.push(a, b, s0+j, a, s0+j, s0+i); }
    landVao = gl.createVertexArray(); gl.bindVertexArray(landVao); buf(gl.ARRAY_BUFFER, new Float32Array(v)); attr(0, 3, gl.FLOAT, false, 0, 0); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); landI = ix.length;
    /* a tuft. x side, y up, z lean, w which blade. first eight good blades for near to, then five simple ones for further off */
    const bl = []; for (let i = 0; i < 8; i++) { const w = i * 2.4, u = .55 + .45 * ((i * 5) % 8) / 7, l = .5 + .9 * ((i * 3) % 8) / 7; bl.push(-1,0,0,w, 1,0,0,w, .7,.55*u,.3*l,w, -1,0,0,w, .7,.55*u,.3*l,w, -.7,.55*u,.3*l,w, -.7,.55*u,.3*l,w, .7,.55*u,.3*l,w, 0,u,l,w); }
    for (let i = 0; i < 5; i++) { const w = i * 2.4, u = .6 + .4 * ((i * 3) % 5) / 4, l = .5 + .8 * ((i * 2) % 5) / 4; bl.push(-1.5,0,0,w, 1.5,0,0,w, 0,u,l,w); }
    grassVao = gl.createVertexArray(); gl.bindVertexArray(grassVao); buf(gl.ARRAY_BUFFER, new Float32Array(bl)); attr(0, 4, gl.FLOAT, false, 0, 0);
    /* water: rings around the eye */
    const wv = [], R = 74, A = 96; for (let i = 0; i < R; i++) { const r0 = i ? 2600 * Math.pow(i / R, 3.2) + i * .6 : 0, r1 = 2600 * Math.pow((i + 1) / R, 3.2) + (i + 1) * .6; for (let j = 0; j < A; j++) { const a = j / A * B.TAU, b = (j + 1) / A * B.TAU; wv.push(r0,a, r1,a, r1,b, r0,a, r1,b, r0,b); } }
    waterVao = gl.createVertexArray(); gl.bindVertexArray(waterVao); buf(gl.ARRAY_BUFFER, new Float32Array(wv)); attr(0, 2, gl.FLOAT, false, 0, 0); waterN = wv.length / 2;
    sparkVao = gl.createVertexArray(); gl.bindVertexArray(sparkVao); sparkBuf = buf(gl.ARRAY_BUFFER, sparks.byteLength, gl.DYNAMIC_DRAW); attr(0, 4, gl.FLOAT, false, 32, 0); attr(1, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    G.size(); return true;
  };
  const buf = (t, d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const attr = (i, n, t, norm, stride, off, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, stride, off); if (div) gl.vertexAttribDivisor(i, div); };

  G.size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), most = B.touch ? 1.6e6 : 3.2e6, cw = innerWidth, ch = innerHeight; let k = dpr * G.quality; k = Math.min(k, Math.sqrt(most / (cw * ch)) * Math.max(.7, G.quality)); const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
    if (w === W && h === H) return; W = w; H = h; scale = k; G.canvas.width = w; G.canvas.height = h; if (fb) { gl.deleteFramebuffer(fb); gl.deleteTexture(texC); gl.deleteTexture(texG); gl.deleteTexture(texD); }
    texC = tex(5, gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR, gl.CLAMP_TO_EDGE); texG = tex(6, gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.NEAREST, gl.CLAMP_TO_EDGE); texD = tex(7, gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.NEAREST, gl.CLAMP_TO_EDGE);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texG, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texD, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  };
  G.aspect = () => W / H;

  /* geometry -> card */
  G.mesh = g => {
    const n = g.P.length / 3, a = new ArrayBuffer(n * 32), f = new Float32Array(a), i8 = new Int8Array(a), u8 = new Uint8Array(a); let r = 0, top = 0;
    for (let i = 0; i < n; i++) { f[i*8] = g.P[i*3]; f[i*8+1] = g.P[i*3+1]; f[i*8+2] = g.P[i*3+2]; for (let k = 0; k < 4; k++) { i8[i*32+12+k] = Math.max(-127, Math.min(127, Math.round(g.N[i*4+k] * 127))); u8[i*32+16+k] = Math.max(0, Math.min(255, Math.round(g.C[i*4+k] * 255))); } f[i*8+5] = g.V[i*3]; f[i*8+6] = g.V[i*3+1]; f[i*8+7] = g.V[i*3+2]; r = Math.max(r, Math.hypot(g.P[i*3], g.P[i*3+1], g.P[i*3+2])); top = Math.max(top, g.P[i*3+1]); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = buf(gl.ARRAY_BUFFER, a); attr(0, 3, gl.FLOAT, false, 32, 0); attr(1, 4, gl.BYTE, true, 32, 12); attr(2, 4, gl.UNSIGNED_BYTE, true, 32, 16); attr(3, 3, gl.FLOAT, false, 32, 20); gl.bindVertexArray(null);
    return { vao, vb, n, r, top };
  };

  /* draw one thing this frame. o: {tint:[1,1,1], glow:0, mode:0, alpha:1, shadow:true, open:1, id:0..1 (own outline), gale:0}
     modes: 0 plain, 1 slant (blue only from the right angle), 2 glass, 3 ghost (with alpha), 4 made of distance */
  const DEF = {}; let auto = 0;
  B.draw = (mesh, m, o = DEF) => { if (mesh && mesh.n) queue.push({ mesh, m, o, id: o.id === undefined ? .1 + .85 * ((auto++ * .3819) % 1) : o.id }); };

  /* many copies. const b = B.batch(mesh, {far:300, shadow:true, mode, open, lod:mesh2, lodAt:90}); const i = b.add(x,y,z,yaw,scale,{grow,tint,phase}); b.set(i,{...}); b.remove(i) */
  B.batch = (mesh, o = {}) => {
    const b = { mesh, o, a: new Float32Array(8 * 64), n: 0, free: [], cap: 0, on: true,
      add(x, y, z, yaw = 0, s = 1, q = {}) { let i = this.free.length ? this.free.pop() : this.n++; if (i * 8 + 8 > this.a.length) { const t = new Float32Array(this.a.length * 2); t.set(this.a); this.a = t; } const a = this.a, k = i * 8; a[k]=x; a[k+1]=y; a[k+2]=z; a[k+3]=s; a[k+4]=yaw; a[k+5]=q.phase === undefined ? (x*.317+z*.731) % 1 : q.phase; a[k+6]=q.grow === undefined ? 1 : q.grow; a[k+7]=q.tint === undefined ? 1 : q.tint; return i; },
      set(i, q) { const a = this.a, k = i * 8; if (q.x !== undefined) a[k]=q.x; if (q.y !== undefined) a[k+1]=q.y; if (q.z !== undefined) a[k+2]=q.z; if (q.scale !== undefined) a[k+3]=q.scale; if (q.yaw !== undefined) a[k+4]=q.yaw; if (q.grow !== undefined) a[k+6]=q.grow; if (q.tint !== undefined) a[k+7]=q.tint; },
      remove(i) { this.a[i*8+3] = 0; this.free.push(i); } };
    b.vaos = [mesh, o.lod].filter(Boolean).map(m => { const v = gl.createVertexArray(); return { m, v, vb: null, cap: 0, n: 0, d: null }; }); batches.push(b); return b;
  };
  function gather(b, eye, planes, shadow, L) {
    const a = b.a, far = b.o.far || 260, r0 = b.mesh.r, la = b.o.lod ? b.o.lodAt || 80 : 1e9; let n0 = 0, n1 = 0; const [A, Z] = b.vaos; const need = b.n * 8; for (const v of b.vaos) if (!v.d || v.d.length < need) v.d = new Float32Array(Math.max(need, 64) * 1.5 | 0);
    for (let i = 0; i < b.n; i++) { const k = i * 8, s = a[k+3]; if (s <= 0 || a[k+6] <= .004) continue; const x = a[k], y = a[k+1], z = a[k+2], dx = x-eye[0], dz = z-eye[2], dy = y-eye[1], d = Math.sqrt(dx*dx+dy*dy+dz*dz), r = r0 * s;
      if (shadow) { if (d > 95 + r) continue; } else { if (d > far * (b.o.fixed ? 1 : Math.min(2, .5 + s * .5)) + r) continue; let out = false; for (let p = 0; p < 5; p++) { const q = planes[p]; if (q[0]*x + q[1]*(y + r*.4) + q[2]*z + q[3] < -r) { out = true; break; } } if (out) continue; }
      if (Z && d > la) { Z.d.set(a.subarray(k, k+8), n1); n1 += 8; } else { A.d.set(a.subarray(k, k+8), n0); n0 += 8; } }
    A.n = n0 / 8; if (Z) Z.n = n1 / 8;
    for (const v of b.vaos) { if (!v.n) continue; if (v.cap < v.n) { v.cap = Math.max(64, v.n * 1.5 | 0); gl.bindVertexArray(v.v); gl.bindBuffer(gl.ARRAY_BUFFER, v.m.vb); attr(0, 3, gl.FLOAT, false, 32, 0); attr(1, 4, gl.BYTE, true, 32, 12); attr(2, 4, gl.UNSIGNED_BYTE, true, 32, 16); attr(3, 3, gl.FLOAT, false, 32, 20); if (v.vb) gl.deleteBuffer(v.vb); v.vb = buf(gl.ARRAY_BUFFER, v.cap * 32, gl.DYNAMIC_DRAW); attr(4, 4, gl.FLOAT, false, 32, 0, 1); attr(5, 4, gl.FLOAT, false, 32, 16, 1); gl.bindVertexArray(null); }
      gl.bindBuffer(gl.ARRAY_BUFFER, v.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.d, 0, v.n * 8); }
  }
  const ONE = [1, 1, 1];
  const mat = (P, o, id) => { set(P, 'uTint', o.tint || ONE); set(P, 'uGlow', o.glow || 0); set(P, 'uAlpha', o.alpha === undefined ? 1 : o.alpha); set(P, 'uMode', o.mode || 0); set(P, 'uOpen', o.open === undefined ? 1 : o.open); set(P, 'uGale', o.gale || 0); set(P, 'uId', id); };
  function things(planes, eye, casting) {
    let P0 = use(P.inst, { uCasting: casting ? 1 : 0 });
    for (const b of batches) { if (!b.on || !b.n || (casting && b.o.shadow === false)) continue; gather(b, eye, planes, casting); mat(P0, b.o, b.o.lines === false ? -1 : 0); for (const v of b.vaos) if (v.n) { gl.bindVertexArray(v.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, v.m.n, v.n); G.stats.tris += v.m.n / 3 * v.n; G.stats.calls++; } }
    P0 = use(P.obj, { uCasting: casting ? 1 : 0 });
    for (const q of queue) { if (q.o.mode === 5 || (casting && (q.o.shadow === false || q.o.mode === 4))) continue; const m = q.m, s = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])), r = q.mesh.r * s; if (casting) { if (Math.hypot(m[12]-eye[0], m[13]-eye[1], m[14]-eye[2]) > 95 + r) continue; } else { let out = false; for (let p = 0; p < 5; p++) { const k = planes[p]; if (k[0]*m[12] + k[1]*m[13] + k[2]*m[14] + k[3] < -r) { out = true; break; } } if (out) continue; }
      set(P0, 'uM', m); mat(P0, q.o, q.id); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n); G.stats.tris += q.mesh.n / 3; G.stats.calls++; }
  }

  /* land data comes from land.js */
  G.landTextures = (N, heights, normals, ground) => { G.env.uCells = N; tex(0, gl.R32F, N + 1, N + 1, gl.RED, gl.FLOAT, heights, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); tex(1, gl.RGBA8, N, N, gl.RGBA, gl.UNSIGNED_BYTE, normals, gl.LINEAR, gl.CLAMP_TO_EDGE, true); tex(2, gl.RGBA8, N, N, gl.RGBA, gl.UNSIGNED_BYTE, ground, gl.LINEAR, gl.CLAMP_TO_EDGE, true); landN = N; };
  function ground(planes, eye) {
    const p = use(P.land); gl.bindVertexArray(landVao); const N = landN, cs = 2048 / N, stack = [[0, 0, N]];
    while (stack.length) { const [x, y, s] = stack.pop(), w = s * cs, cx = (x + s/2) * cs - 1024, cz = (y + s/2) * cs - 1024, d = Math.max(Math.abs(cx - eye[0]), Math.abs(cz - eye[2])) - w/2; const r = w * .75 + 130; let out = false; for (let i = 0; i < 5; i++) { const q = planes[i]; if (q[0]*cx + q[1]*90 + q[2]*cz + q[3] < -r) { out = true; break; } } if (out) continue;
      if (s > 32 && d < w * (G.quality > .8 ? 1.15 : .8)) { const h = s / 2; stack.push([x, y, h], [x+h, y, h], [x, y+h, h], [x+h, y+h, h]); } else { set(p, 'uNode', [x, y, s / 32]); gl.drawElements(gl.TRIANGLES, landI, gl.UNSIGNED_SHORT, 0); G.stats.calls++; G.stats.tris += landI / 3; } }
  }

  /* still water above the sea: B.gl.pool(x, z, level, radius, deepColour) */
  G.pool = (x, z, y, r, deep = '#1c4fae') => { const p = { x, z, y, r, deep: B.lin(deep) }; pools.push(p); B.land.pools.push(p); return p; };

  /* a point of light, or a drifting bit (alpha < 0: a hard dot). Call every frame. size in metres. */
  B.spark = (x, y, z, size, c, a = 1) => { if (nSpark >= 6000) return; const k = nSpark++ * 8; c = B.rgb(c); sparks[k]=x; sparks[k+1]=y; sparks[k+2]=z; sparks[k+3]=size; sparks[k+4]=c[0]; sparks[k+5]=c[1]; sparks[k+6]=c[2]; sparks[k+7]=a; };

  function frustum(m) { const r = i => [m[i], m[i+4], m[i+8], m[i+12]], w = r(3), o = []; for (const [i, s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1]]) { const q = r(i).map((v, k) => w[k] + s * v), l = Math.hypot(q[0], q[1], q[2]); o.push(q.map(v => v / l)); } return o; }

  G.post = { uFade: 0, uFadeC: [.02, .05, .14], uBar: 0, uFlat: 0, uInk: 1, uPaper: 1 };
  G.render = cam => {
    if (gl.isContextLost()) return; const M = B.m4, E = G.env, eye = cam.eye; G.stats = { tris: 0, calls: 0 };
    const proj = M.persp(cam.fov, W / H, .25, 3200), view = M.look(eye, cam.at, cam.up); E.uVP = M.mul(proj, view); E.uEye = eye; E.uT = B.t; const planes = frustum(E.uVP); G.vp = E.uVP;
    /* shadows, snapped so they do not crawl */
    const L = E.uLightDir, R = 72, px = 2 * R / SH; let c = [cam.focus[0], cam.focus[1], cam.focus[2]]; const lv0 = M.look([L[0], L[1], L[2]], [0, 0, 0], Math.abs(L[1]) > .99 ? [0, 0, 1] : [0, 1, 0]); const q = M.at(lv0, ...c); q[0] = Math.round(q[0]/px)*px; q[1] = Math.round(q[1]/px)*px; c = M.at(M.inv(lv0), ...q);
    const lv = M.look([c[0]+L[0]*200, c[1]+L[1]*200, c[2]+L[2]*200], c, Math.abs(L[1]) > .99 ? [0, 0, 1] : [0, 1, 0]); E.uShadowM = M.mul(M.ortho(-R, R, -R, R, 1, 420), lv); E.uCast = E.uShadowM;
    gl.disable(gl.BLEND); gl.depthMask(true); gl.colorMask(true, true, true, true);
    gl.activeTexture(gl.TEXTURE0 + 4); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); if (G.shadows !== false) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); things(planes, c, true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.activeTexture(gl.TEXTURE0 + 4); gl.bindTexture(gl.TEXTURE_2D, shTex);
    for (const i of [5, 6, 7]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.clearBufferfv(gl.DEPTH, 0, [1]); 
    things(planes, eye, false);
    if (landN) { ground(planes, eye);
      if (G.grass > 0) { const n = Math.round((B.touch ? 60 : 92) * G.grass), m = Math.round((B.touch ? 90 : 150) * G.grass), R = n * .21; gl.disable(gl.CULL_FACE); gl.bindVertexArray(grassVao); use(P.grass, { uField: [n, .42, 1], uGale: 0, uHole: [-2, -1] }); gl.drawArraysInstanced(gl.TRIANGLES, 0, 72, n * n); use(P.grass, { uField: [m, .74, 1.12], uGale: 0, uHole: [R * .62, R * .95] }); gl.drawArraysInstanced(gl.TRIANGLES, 72, 15, m * m); gl.enable(gl.CULL_FACE); G.stats.tris += n * n * 24 + m * m * 5; } }
    use(P.sky, { uIVP: M.inv(E.uVP) }); gl.bindVertexArray(landVao); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); 
    /* water over the top, then lights */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    if (landN) { const p = use(P.water, { uPool: [0, 0, 0, 0], uDeep: ONE }); gl.bindVertexArray(waterVao); gl.drawArrays(gl.TRIANGLES, 0, waterN); for (const o of pools) { if (Math.hypot(o.x - eye[0], o.z - eye[2]) > 1100) continue; set(p, 'uPool', [o.x, o.z, o.y, o.r]); set(p, 'uDeep', o.deep); gl.drawArrays(gl.TRIANGLES, 0, waterN); } }
    gl.depthMask(false); for (const q of queue) if (q.o.mode === 5) { const p = use(P.obj, { uCasting: 0 }); set(p, 'uM', q.m); mat(p, q.o, 0); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n); G.stats.calls++; G.stats.tris += q.mesh.n / 3; }
    if (nSpark) { use(P.spark, { uH: H * .5 / Math.tan(cam.fov / 2) * 2 }); gl.bindVertexArray(sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparks, 0, nSpark * 8); gl.drawArrays(gl.POINTS, 0, nSpark); }
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); for (const [i, t] of [[5, texC], [6, texG], [7, texD]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }
    const s = Math.max(1, scale / 1.35); use(P.post, Object.assign({ uPx: [s / W, s / H] }, G.post)); gl.bindVertexArray(landVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    queue.length = 0; nSpark = 0; auto = 0;
  };
  /* where a point in the world falls on the page, in css pixels, or null if behind */
  G.toScreen = (x, y, z) => { const m = G.vp; if (!m) return null; const w = m[3]*x+m[7]*y+m[11]*z+m[15]; if (w < .2) return null; return [((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*innerWidth, (.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*innerHeight, w]; };
})();
