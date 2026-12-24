/* You. Walking, running, swimming, gliding, flapping, sitting down. And the eye that follows. */
(() => {
  const P = B.player = { x: 12, y: 60, z: 584, vx: 0, vy: 0, vz: 0, yaw: Math.PI, mode: 'air', breath: 3, most: 3, speed: 0, pitch: 0, roll: 0, on: null, busy: 0, carry: false, heavy: false, sat: 0, plain: true, top: 60, wet: 0 };
  const C = B.cam = { yaw: Math.PI, pitch: .24, dist: 6.5, eye: [0, 5, 0], at: [0, 0, 0], up: [0, 1, 0], fov: .98, focus: [0, 0, 0], shake: 0, hold: null };
  const { sin, cos, max, min, abs, hypot, exp } = Math;
  B.updrafts = [];                                                            // {x,z,r,y0,y1,v}: air that goes up

  /* things you can do something to. {at:()=>[x,y,z] or x,y,z; r; label (string or fn); go(); when?()} */
  const T = []; let best = null;
  B.act = { add: o => { T.push(o); return o; }, remove: o => { const i = T.indexOf(o); if (i >= 0) T.splice(i, 1); }, get now() { return best; } };

  P.lift = v => { P.vy = max(P.vy, v); if (P.mode === 'walk' || P.mode === 'sit') { P.mode = 'air'; P.y += .1; } P.top = P.y; };
  P.put = (x, z, y, yaw) => { P.x = x; P.z = z; P.y = y === undefined ? B.land.ground(x, z).y : max(y, B.land.h(x, z)); P.vx = P.vy = P.vz = 0; P.mode = 'walk'; P.top = P.y; if (yaw !== undefined) { P.yaw = yaw; C.yaw = yaw; } C.snap = true; };
  P.maxBreath = () => 3 + Math.floor(Object.keys(B.s.strays).length / 5);
  P.sit = () => { if ((P.mode === 'walk' || P.mode === 'sink' && P.floor) && !P.busy) { P.mode = 'sit'; P.sat = 0; P.vx = P.vz = 0; B.emit('sit'); } };
  P.level = () => { const w = B.land.water(P.x, P.z); return w; };

  const GR = 21;
  P.update = dt => {
    const I = B.input, L = B.land, held = P.busy > 0, [mx, my] = held ? [0, 0] : I.move(), want = hypot(mx, my), hit = k => !held && I.hit[k], down = k => !held && I.down[k];
    P.most = P.maxBreath() + (P.courage > 0 ? 3 : 0); P.courage = max(0, (P.courage || 0) - dt); const free = B.s.gifts.nothing && !P.carry;
    /* looking about. The arrows and T and G do it too, for anybody without a mouse */
    if (!held) { const D = I.down, a = (D.ArrowRight ? 1 : 0) - (D.ArrowLeft ? 1 : 0), b = (D.KeyG ? 1 : 0) - (D.KeyT ? 1 : 0); C.ka = B.damp(C.ka || 0, a * 2.0, 9, dt); C.kb = B.damp(C.kb || 0, b * 1.2, 9, dt); if (Math.abs(C.ka) > .01) I.look[0] += C.ka * dt; if (Math.abs(C.kb) > .01) I.look[1] += C.kb * dt; } else C.ka = C.kb = 0;
    if (C.settle) { C.settle += Math.abs(I.look[0]) + Math.abs(I.look[1]); if (C.settle > 1.03) C.settle = 0; else if (P.mode !== 'air') { C.pitch = B.damp(C.pitch, .26, P.mode === 'glide' ? .7 : 1.4, dt); if (P.mode !== 'glide' && C.pitch < .27) C.settle = 0; } }      // after the first fall
    C.yaw -= I.look[0]; C.pitch = B.clamp(C.pitch + I.look[1], -1.15, 1.35);
    const wy = C.yaw + Math.atan2(-mx, my), g = L.ground(P.x, P.z, P.y), lev = P.level(), deep = lev - g.y;
    if (P.mode === 'sit') { P.sat += dt; if (want > .3 || hit('jump') || (hit('sit') && P.sat > .4)) { P.mode = P.heavy ? 'sink' : 'walk'; B.emit('stand'); } }
    else if (hit('sit') && P.mode === 'walk') P.sit();

    if (P.mode === 'walk') {
      const run = down('run') || I.runStick, top = (P.carry ? (run ? 5.4 : 3.6) : run ? 9.2 : 5) * (P.wet > .4 ? .6 : 1), n = L.normal(P.x, P.z), steep = !g.on && n[1] < .60;
      P.vx = B.damp(P.vx, sin(wy) * top * want, want ? 9 : 12, dt); P.vz = B.damp(P.vz, cos(wy) * top * want, want ? 9 : 12, dt);
      if (steep) { P.vx += n[0] * 26 * dt; P.vz += n[2] * 26 * dt; }
      if (want > .05) P.yaw = B.dampAngle(P.yaw, wy, 11, dt);
      if (hit('jump')) { P.vy = P.carry ? 4.5 : 8.6; P.mode = 'air'; P.top = P.y; P.plain = true; B.emit('jump'); }
    } else if (P.mode === 'air' || P.mode === 'glide') {
      if (hit('jump') && !P.carry) { if (free || P.breath >= 1) { if (!free) P.breath -= 1; P.vy = max(P.vy, 0) * .3 + 9.5; P.speed = max(P.speed, hypot(P.vx, P.vz), 9); P.plain = false; P.mode = 'glide'; B.emit('flap'); } else B.emit('nobreath'); }
      if (down('jump') && !P.carry && P.vy < 3 && P.mode !== 'glide') { P.mode = 'glide'; P.speed = max(hypot(P.vx, P.vz), 7); P.plain = false; B.emit('open'); }
      if (!down('jump') && P.mode === 'glide' && P.vy < 5) { P.mode = 'air'; }
      if (P.mode === 'air') { P.vy -= GR * dt; P.vy = max(P.vy, -46); const k = 3; if (want) { P.vx = B.damp(P.vx, sin(wy) * 9 * want, k, dt); P.vz = B.damp(P.vz, cos(wy) * 9 * want, k, dt); P.yaw = B.dampAngle(P.yaw, wy, 6, dt); } P.pitch = B.damp(P.pitch, 0, 4, dt); P.roll = B.damp(P.roll, 0, 5, dt); }
      else {
        /* gliding: height turns into speed and back again. look down to dive, up to climb, sideways to bank */
        const steer = B.turn(P.yaw, C.yaw - mx * .9), p = B.clamp((C.pitch - .19) * 1.05 + (my < 0 ? my * .35 : my * .12), -.85, 1.2) + B.clamp((10 - P.speed) * .07, 0, .5); /* too slow, and the nose drops by itself */ P.pitch = B.damp(P.pitch, p, 3.2, dt); P.yaw += B.clamp(steer * 2.4, -1.9, 1.9) * dt; P.roll = B.damp(P.roll, B.clamp(-steer * 1.5, -.95, .95), 4, dt); if (mx) C.yaw -= mx * .9 * dt;
        let s = P.speed; s += sin(P.pitch) * 17 * dt - (s * s * .0011 + .35) * dt; if (free) { const cruise = 21 + (down('run') ? 13 : 0); if (s < cruise) s += (cruise - s) * 1.4 * dt; } s = B.clamp(s, 4, 46); P.speed = s;
        const lifty = B.smooth(5, 13, s), ty = -sin(P.pitch) * s - (free ? .15 : 1.15) - (1 - lifty) * 5.5; P.vy = B.damp(P.vy, ty, P.vy > ty + 2 ? 1.7 : 4, dt); const h = cos(P.pitch) * s; P.vx = B.damp(P.vx, sin(P.yaw) * h, 5, dt); P.vz = B.damp(P.vz, cos(P.yaw) * h, 5, dt);
      }
      for (const u of B.updrafts) { const d = hypot(P.x - u.x, P.z - u.z); if (d < u.r && P.y > u.y0 - 2 && P.y < u.y1) { const k = B.smooth(u.r, u.r * .5, d) * B.smooth(u.y1, u.y1 - 12, P.y); P.vy = max(P.vy, B.damp(P.vy, u.v * k * (P.mode === 'glide' ? 1 : .45), 5, dt)); P.breath = min(P.most, P.breath + dt); P.plain = false; } }
    } else if (P.mode === 'swim') {
      const top = 4.6 * (down('run') ? 1.5 : 1); P.vx = B.damp(P.vx, sin(wy) * top * want, 4, dt); P.vz = B.damp(P.vz, cos(wy) * top * want, 4, dt); P.vy = B.damp(P.vy, (lev - 1.05 + .09 * sin(B.t * 1.7) - P.y) * 5, 6, dt); P.vy = min(P.vy, 6); if (want > .05) P.yaw = B.dampAngle(P.yaw, wy, 6, dt);
      P.breath = min(P.most, P.breath + dt * 2); if (hit('jump')) { P.vy = 8; P.y += .3; P.mode = 'air'; P.top = P.y; B.emit('splash', .6); } if ((hit('dive') || hit('sit')) && B.s.gifts.overseas) { P.heavy = true; P.mode = 'sink'; P.vy = -3; P.y -= .35; B.emit('sink'); }
      if (deep < .95) P.mode = 'walk';
    } else if (P.mode === 'sink') {
      const floor = P.y <= g.y + .05, top = (down('run') ? 7 : 4.2); P.vx = B.damp(P.vx, sin(wy) * top * want, 4, dt); P.vz = B.damp(P.vz, cos(wy) * top * want, 4, dt); if (want > .05) P.yaw = B.dampAngle(P.yaw, wy, 6, dt); P.vy = B.damp(P.vy, down('jump') ? 5 : floor ? 0 : -4.5, 3, dt); P.floor = floor; if (hit('sit')) P.sit();
      if (P.y > lev - 1 && P.vy > 0) { P.mode = 'swim'; P.heavy = false; } else if (floor && deep < .95 && P.mode === 'sink') { P.mode = 'walk'; P.heavy = false; }
    }
    if (P.mode === 'ride' && P.mount) { P.mount(dt, hit); }
    if (P.on && P.on.moving && P.mode === 'walk' || P.mode === 'sit' && P.on && P.on.moving) { const o = P.on, c = cos(o.dyaw || 0), s = sin(o.dyaw || 0), dx = P.x - o.x + (o.dx || 0), dz = P.z - o.z + (o.dz || 0); P.x = o.x + dx * c + dz * s; P.z = o.z - dx * s + dz * c; P.yaw += o.dyaw || 0; C.yaw += o.dyaw || 0; }     // carried along by whatever you stand on

    if (P.mode !== 'sit' && P.mode !== 'ride') {
      const r = hypot(P.x, P.z); if (r > 1120) { const k = (r - 1120) * .02; P.vx -= P.x / r * k * 60 * dt; P.vz -= P.z / r * k * 60 * dt; if (r > 1130) B.emit('edge'); }
      const old = [P.x, P.z], bits = B.clamp(Math.ceil(hypot(P.vx, P.vz) * dt / .22), 1, 14), fly = P.mode === 'air' || P.mode === 'glide', q = [P.x, P.z]; let shove = 0;
      for (let i = 0; i < bits; i++) {                                        // a little at a time, so that nothing is thin enough to go through
        const bx = q[0], bz = q[1]; q[0] += P.vx * dt / bits; q[1] += P.vz * dt / bits; const wx = q[0], wz = q[1]; L.bump(q, P.y, .34, 1.5);
        const px = q[0] - wx, pz = q[1] - wz, p = hypot(px, pz), left = max(hypot(wx - bx, wz - bz) + .05, .5 - shove); if (p > left) { q[0] = wx + px / p * left; q[1] = wz + pz / p * left; } shove += min(p, left);
        const up = L.h(q[0], q[1]) - P.y;
        if (fly) { if (up > 1.1) { q[0] = bx; q[1] = bz; P.vx *= .5; P.vz *= .5; P.speed = min(P.speed, 8); break; } else if (up > 0) P.y += up; }
        else if (P.mode === 'walk' && !P.on && up > 0) { const run = hypot(q[0] - bx, q[1] - bz), k = 3.2 * dt / bits / up; if (up > run * 1.33 && k < 1) { q[0] = bx + (q[0] - bx) * k; q[1] = bz + (q[1] - bz) * k; } }
      }
      if (!held && !fly && B.actors && B.actors.people) for (const k in B.actors.people) { const a = B.actors.people[k]; if (a.hidden || abs(a.y - P.y) > 1.4) continue; const dx = q[0] - a.x, dz = q[1] - a.z, d = hypot(dx, dz); if (d < .55) { const m = min(.55 - d, 8 * dt) / (d || 1); q[0] += (d ? dx : 1) * m; q[1] += dz * m; } }      // people take up room
      P.x = q[0]; P.z = q[1]; if (P.y > 640 && P.vy > 0) P.vy *= 1 - B.smooth(640, 820, P.y); if (P.mode !== 'walk') P.y += P.vy * dt;
      const g2 = L.ground(P.x, P.z, max(P.y, P.y - P.vy * dt), P.mode === 'walk' ? .7 : .25), lv = P.level();
      if (P.mode === 'walk') { if (g2.y > P.y + 1.1) { P.x = old[0]; P.z = old[1]; } else if (P.y - g2.y > .75) { P.mode = 'air'; P.vy = 0; P.top = P.y; P.plain = true; } else { P.y = B.damp(P.y, g2.y, 24, dt); if (abs(P.y - g2.y) < .02) P.y = g2.y; P.on = g2.on; if (P.y < g2.y - .3) P.y = g2.y; } P.breath = min(P.most, P.breath + dt * 6); P.pitch = B.damp(P.pitch, 0, 8, dt); P.roll = B.damp(P.roll, 0, 8, dt); }
      else if (P.y <= g2.y && P.vy <= .5) { const v = -P.vy, h = P.top - g2.y; P.y = g2.y; P.on = g2.on; if (P.mode === 'sink') P.vy = 0; else { P.mode = 'walk'; P.vy = 0; B.emit('land', { v, h, plain: P.plain }); } }
      if (P.mode === 'air' || P.mode === 'glide') { P.top = max(P.top, P.y); P.on = null; if (P.y < lv - .7 && lv - g2.y > 1) { B.emit('splash', B.clamp(-P.vy / 20, .3, 1.5)); P.mode = 'swim'; P.vy *= .25; } }
      if (P.mode === 'walk' && lv - g2.y > 1.05 && !g2.on) P.mode = 'swim';
      P.wet = B.clamp((lv - P.y) / 1.1);
    }
    P.pace = hypot(P.vx, P.vz); wayOut(dt, want, held);

    /* what is in reach */
    best = null; let bd = 1e9; if (!held && P.mode !== 'glide') for (const o of T) { if (o.when && !o.when()) continue; const a = o.at ? o.at() : [o.x, o.y, o.z]; if (!a) continue; const d = hypot(a[0] - P.x, (a[1] - P.y) * .7, a[2] - P.z), f = d - (o.r || 2.4) * .0; if (d < (o.r || 2.4) && f < bd) { bd = f; best = o; } }
    if (best && hit('act')) { const o = best; best = null; o.go(o); }
    P.tick && P.tick(dt);
  };

  /* trying to get somewhere for a while and getting nowhere, with no way out on any side: up you come */
  let stuckAt = [0, 0], stuckFor = 0;
  const wayOut = (dt, want, held) => {
    const L = B.land; if (held || P.mode === 'sit' || P.mode === 'ride' || P.mode === 'swim' || P.mode === 'sink' || hypot(P.x - stuckAt[0], P.z - stuckAt[1]) > 2.6) { stuckAt = [P.x, P.z]; stuckFor = 0; return; }
    if (want < .3) return; if ((stuckFor += dt) < 3.5) return; stuckFor = 0;
    const floor = L.ground(P.x, P.z, P.y).y; let best = null;
    for (let i = 0; i < 24; i++) { const a = i / 24 * B.TAU, q = [P.x, P.z]; let y = floor; for (let s = 0; s < 40; s++) { q[0] += sin(a) * .2; q[1] += cos(a) * .2; L.bump(q, y, .34, 1.5); const g = L.ground(q[0], q[1], y).y; if (g > y + 1.1) break; y = g; } if (hypot(q[0] - P.x, q[1] - P.z) > 2.8) return; }
    for (let r = .6; r < 7 && !best; r += .5) for (let i = 0; i < 20; i++) { const x = P.x + sin(i / 20 * B.TAU) * r, z = P.z + cos(i / 20 * B.TAU) * r, y = L.ground(x, z, floor + 24).y, q = [x, z]; L.bump(q, y, .34, 1.5); if (y > floor + 1.5 && hypot(q[0] - x, q[1] - z) < .01 && (!best || y < best[1])) best = [x, y, z]; }
    if (best) { P.x = best[0]; P.y = best[1] + .3; P.z = best[2]; P.vx = P.vz = 0; P.vy = 0; P.mode = 'air'; P.top = P.y; P.plain = true; B.emit('unstuck'); }
  };

  /* the eye */
  C.update = dt => {
    const L = B.land, fly = P.mode === 'glide' || (P.mode === 'air' && P.vy < -12), talk = C.hold; let d = (P.mode === 'sit' ? 5.2 : fly ? 8.5 + P.speed * .05 : 6.2) * (C.zoom || 1); if (B.input.wheel) C.zoom = B.clamp((C.zoom || 1) * (1 + B.input.wheel * .001), .5, 2.2);
    if (talk) { const k = C.snap ? 1 : 1 - exp(-2.6 * dt); for (let i = 0; i < 3; i++) { C.eye[i] += (talk.eye[i] - C.eye[i]) * k; C.at[i] += (talk.at[i] - C.at[i]) * k; } C.fov = B.damp(C.fov, talk.fov || .8, 3, dt); C.focus = [P.x, P.y, P.z]; C.up = [0, 1, 0]; C.snap = false; return; }
    C.fov = B.damp(C.fov, .98 + (fly ? B.clamp((P.speed - 14) / 60, 0, .28) : 0) + (innerWidth < innerHeight ? .22 : 0), 3, dt); C.dist = B.damp(C.dist, d, 3, dt);
    const fx = P.x, fy = P.y + (P.mode === 'sit' ? 1.0 : 1.45), fz = P.z; if (C.snap) { C.f = [fx, fy, fz]; C.snap = false; C.dist = d; } const f = C.f || (C.f = [fx, fy, fz]); f[0] = B.damp(f[0], fx, 18, dt); f[1] = B.damp(f[1], fy, fly ? 14 : 9, dt); f[2] = B.damp(f[2], fz, 18, dt);
    const cp = cos(C.pitch), sp = sin(C.pitch); let ds = C.dist, e; const dx = -sin(C.yaw) * cp, dz = -cos(C.yaw) * cp; let clear = ds; for (let t = .7; t < ds; t += .35) if (L.solid(f[0] + dx * t, f[1] + sp * t, f[2] + dz * t)) { clear = max(.9, t - .45); break; } C.near = clear < (C.near === undefined ? 99 : C.near) ? clear : B.damp(C.near, clear, 2.5, dt); ds = min(ds, C.near);      // come closer rather than go through a wall
    for (let i = 0; i < 6; i++) { e = [f[0] - sin(C.yaw) * cp * ds, f[1] + sp * ds, f[2] - cos(C.yaw) * cp * ds]; const gy = L.h(e[0], e[2]) + .45; if (e[1] >= gy) break; if (sp > -.05 || ds < 1.6) { e[1] = gy; break; } ds *= .72; } const gy = L.h(e[0], e[2]) + .4; if (e[1] < gy) e[1] = gy;
    const lv = L.water(e[0], e[2]); if (!P.heavy && e[1] < lv + .35 && L.h(e[0], e[2]) < lv) e[1] = lv + .35;
    C.eye = e; C.at = [f[0] + sin(C.yaw) * .6, f[1] + (C.pitch < 0 ? -C.pitch * 1.2 : 0), f[2] + cos(C.yaw) * .6]; if (C.shake > .001) { C.shake *= exp(-6 * dt); C.at[1] += sin(B.t * 60) * C.shake * .15; } const rl = P.mode === 'glide' && !B.calm ? P.roll * .16 : 0; C.roll = B.damp(C.roll || 0, rl, 4, dt); C.up = [sin(C.roll) * cos(C.yaw), cos(C.roll), -sin(C.roll) * sin(C.yaw)]; C.focus = [f[0] + sin(C.yaw) * 22, f[1], f[2] + cos(C.yaw) * 22];
  };

  /* mouse and fingers on the page itself (the touch buttons live in ui.js) */
  P.bind = canvas => {
    let drag = null; const S = B.input, k = () => .0024 * (B.s.look || 1), inv = () => B.s.invert ? -1 : 1;
    canvas.addEventListener('mousedown', e => { if (!S.on) return; if (!document.pointerLockElement && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } drag = [e.clientX, e.clientY]; });
    addEventListener('mouseup', () => { drag = null; }); document.addEventListener('pointerlockchange', () => { S.locked = document.pointerLockElement === canvas; B.emit('lock', S.locked); });
    addEventListener('mousemove', e => { if (!S.on) return; if (S.locked) { S.look[0] += B.clamp(e.movementX, -200, 200) * k(); S.look[1] += B.clamp(e.movementY, -200, 200) * k() * inv(); } else if (drag) { S.look[0] += (e.clientX - drag[0]) * k() * 1.6; S.look[1] += (e.clientY - drag[1]) * k() * 1.6 * inv(); drag = [e.clientX, e.clientY]; } });
    canvas.addEventListener('wheel', e => { S.wheel += e.deltaY; e.preventDefault(); }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  };
})();
