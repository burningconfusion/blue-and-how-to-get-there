/* Beginning, and then going on. */
(() => {
  const MODS = ['flora', 'places', 'wilds', 'things', 'actors', 'fauna', 'gods', 'ui', 'audio', 'story'];
  const q = new URLSearchParams(location.search); B.dev = q.has('dev') || q.has('at') || q.has('view');
  if (B.dev || q.has('nosave')) { B.noSave = true; if (!q.has('save')) B.s = B.fresh(); }
  const num = k => (q.get(k) || '').split(',').map(Number);

  /* a plain stand-in figure until actors.js draws a better one */
  let pin; const standin = () => { const P = B.player; pin = pin || B.geo().color('#e8762c').cyl(.34, .16, 1.05, 10).push().move(0, 1.3, 0).color('#f3d9c0').sphere(.22).pop().mesh(); B.draw(pin, B.m4.trs(P.x, P.y, P.z, P.yaw, P.mode === 'glide' ? P.pitch + 1.2 : 0, 0)); };

  B.each = (f, ...a) => { for (const m of MODS) if (B[m] && B[m][f]) B[m][f](...a); };
  B.boot = async () => {
    const canvas = document.getElementById('world'), bar = document.getElementById('boot'); const tell = v => { if (bar) bar.style.setProperty('--p', v); };
    if (!B.gl.init(canvas)) { document.body.classList.add('nogl'); const n = document.getElementById('nogl'); n.hidden = false; n.style.cssText = 'max-width:30em;margin:20vh auto;padding:0 1.5em;font:20px/1.5 Georgia,serif;color:#0f2360'; if (bar) bar.remove(); return; }
    await new Promise(r => setTimeout(r, 30)); await B.land.make(tell);
    for (const m of MODS) if (B[m] && B[m].init) await B[m].init();
    const P = B.player, s = B.s; P.bind(canvas); B.sky.hour = s.hour; P.most = P.maxBreath(); P.breath = P.most;
    if (s.at) P.put(...s.at); 
    if (q.has('hour')) { B.sky.hour = num('hour')[0]; if (!q.has('run')) B.sky.hold = B.sky.hour; }
    if (q.has('at')) { const a = num('at'); P.put(a[0], a[1], a.length > 2 && a[2] === a[2] && a[2] !== 0 ? a[2] : undefined, a[3] || 0); }
    if (q.has('cam')) { const a = num('cam'); B.cam.yaw = a[0]; B.cam.pitch = a[1]; if (a[2]) B.cam.zoom = a[2]; }
    if (q.has('view')) { const a = num('view'); B.view = { eye: a.slice(0, 3), at: a.slice(3, 6) }; }
    if (q.has('gifts')) for (const g of ['nothing', 'overseas', 'vat', 'slant', 'metres', 'mistook', 'hour']) B.s.gifts[g] = 1;
    B.ready = true; if (bar) bar.remove(); addEventListener('resize', () => B.gl.size());
    B.gl.size(); if (!B.dev && B.story && B.story.begin) B.story.begin();
    requestAnimationFrame(tick);
  };
  const feet = new Float32Array(24); let was = 0, slow = 0, count = 0, tried = 0, settled = false; B.fps = 60;
  function tick(ms) {
    requestAnimationFrame(tick); let dt = Math.min(.05, (ms - was) / 1000 || 0); const raw = (ms - was); was = ms; if (raw > 0 && raw < 500) B.fps += (1000 / raw - B.fps) * .05; if (B.paused) dt = 0;
    B.dt = dt; B.t += dt; B.frame++; B.step(dt);
    /* if the machine is struggling, print smaller */
    if (++count > 90 && !B.dev && !document.hidden) { if (B.fps < (settled ? 26 : 42)) { if (++slow > 80) { slow = 0;
      if (tried && B.fps < tried + 3) { settled = true; tried = 0; B.gl.quality = 1; B.gl.grass = 1; B.gl.size(); }      // it made no difference: this is simply how fast the screen goes, so have the good picture back
      else { tried = B.fps; if (B.gl.quality > .5) { B.gl.quality = Math.max(.5, B.gl.quality - .25); B.gl.size(); } else if (B.gl.grass > .5) B.gl.grass -= .2; } } } else slow = 0; }
  }
  let keep = 0, mow = 0, mowAt = [0, 0];                                      // the long grass lies down round a conversation
  B.step = dt => {
    const P = B.player; if (dt) { P.update(dt); B.cam.update(dt); B.sky.update(dt); B.each('update', dt); } else { B.cam.update(1e-4); B.sky.update(0); if (B.ui && B.ui.update) B.ui.update(0); }
    const E = B.gl.env; E.uPlayer = [P.x, P.y, P.z]; feet.fill(0); let nf = 0; const foot = (x, y, z, r) => { if (nf < 6) { feet[nf*4] = x; feet[nf*4+1] = y; feet[nf*4+2] = z; feet[nf*4+3] = r; nf++; } }; if (P.mode !== 'glide' && P.mode !== 'swim') foot(P.x, P.y, P.z, P.mode === 'sit' ? .5 : .34); if (B.actors && B.actors.people) for (const k in B.actors.people) { const a = B.actors.people[k]; if (!a.hidden && Math.abs(a.x - P.x) < 16 && Math.abs(a.z - P.z) < 16) foot(a.x, a.y, a.z, .32); } E['uFeet[0]'] = feet; const eye = B.view ? B.view.eye : B.cam.eye, lv = B.land.water(eye[0], eye[2]); E.uUnder = eye[1] < lv - .02 && B.land.h(eye[0], eye[2]) < lv ? 1 : 0; E.uSea = [0, 0, 0, 0]; mow = B.damp(mow, B.cam.hold ? 1 : 0, 4, dt || .016); if (B.cam.hold) mowAt = B.story && B.story.ending ? [P.x, P.z] : [B.cam.at[0], B.cam.at[2]]; E.uMow = [mowAt[0], mowAt[1], B.story && B.story.ending ? 11 : 7.5, mow * (B.story && B.story.ending ? 1.25 : 1)]; E.uQ = B.gl.quality;
    if (!(B.actors && B.actors.drawsPlayer)) standin(); B.each('draw');
    B.gl.render(B.view ? { eye: B.view.eye, at: B.view.at, up: [0, 1, 0], fov: B.view.fov || .98, focus: B.view.at } : B.cam); B.input.end();
    keep += dt; if (keep > 8 && B.ready && !B.dev) { keep = 0; if ((P.mode === 'walk' || P.mode === 'sit') && !P.busy) B.s.at = [P.x, P.z, P.y, P.yaw]; B.keep(); }
  };
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { const c = document.getElementById('world'); if (c) c.style.touchAction = visualViewport.scale > 1.02 ? 'auto' : ''; });      // so that anybody who has zoomed in can zoom out
  addEventListener('pagehide', () => { if (B.ready && !B.dev) B.keep(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && B.ready && !B.dev) B.keep(); });
})();
