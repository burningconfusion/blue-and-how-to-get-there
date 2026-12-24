/* The printed matter: cover, captions, seed packets, and the guidebook. Everything here is ordinary HTML laid over the picture.
   One rule holds it together: the only orange is Near, and Near's mark is the comma (it is the one in the title). A comma means "you":
   you are here, it is your turn, this is the one you are pointing at, this is a flap you have left. */
(() => {
  const U = B.ui = { seed: null }, D = document, P = B.player, I = B.input, { min, max, round, floor, abs, sin, cos, hypot, PI } = Math;
  const W = k => (B.words && B.words[k]) || {}, fill = s => { s = String(s === undefined || s === null ? '' : s); return B.story && B.story.fill ? B.story.fill(s) : s.replace(/\{word\}/g, B.s.word || '\u2003\u2003'); };
  const h = (tag, o, ...kids) => { const e = D.createElement(tag); if (typeof o === 'string') { if (o) e.className = o; } else for (const k in o || {}) { const v = o[k]; if (k === 'class') e.className = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v !== undefined && v !== null) e.setAttribute(k, v); } for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c); return e; };
  const btn = (cls, label, go, o) => h('button', Object.assign({ type: 'button', class: cls, onclick: go || (() => {}) }, o), label);
  const COMMA = 'M12.2 1.6C17.9 1.5 21.6 5.9 21.4 12.3C21.1 22.4 14.4 32.3 4.9 37.9C4.1 38.3 3.3 37.4 3.9 36.7C9.6 31.2 12.4 26.1 12.3 21.3C6.6 21.9 2.7 17.6 2.8 11.8C2.9 5.9 6.9 1.7 12.2 1.6Z';
  const comma = cls => { const s = h('span', { class: 'comma ' + (cls || ''), 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 40"><path d="' + COMMA + '"/></svg>'; return s; };
  const HANG = /^[“‘(]/, paras = (text, cls) => fill(text).split(/\n\n+/).map(p => p.trim()).filter(Boolean).map(p => h('p', (HANG.test(p) ? 'hang ' : '') + (cls || ''), ...p.split('\n').flatMap((l, i) => i ? [h('br'), l] : [l])));
  const has = (o, k) => !!(o && o[k]);

  /* ---- the cover. It is there while the land is being made, and again as the title. The comma falls into place as the loading finishes. ---- */
  /* the picture on it: seven ridges, each paler for being further off, and a road that goes over all of them and gets smaller */
  const HILLS = (() => {
    const N = 7, f = v => v.toFixed(1), ink = i => 'rgb(' + B.mixc('#24469f', '#c9dbf1', (1 - i / (N - 1)) ** .9).map(v => round(v * 255)).join(' ') + ')', top = i => { const t = i / (N - 1), y = 96 + 226 * t ** 1.25, a = 30 - 13 * t, w = .030 - .017 * t; return x => y - a * (B.noise(x * w + i * 7.3, i * 3.1) + .42 * B.noise(x * w * 2.6 + i * 5.7, 9) + .16 * B.noise(x * w * 7 + i, 4)) - (i === 1 ? 46 * Math.exp(-(((x - 112) / 34) ** 2)) : 0); };
    const at = [196, 214, 176, 226, 262, 176, 268, 204]; let s = '<circle class="sun" cx="256" cy="66" r="30"/>';
    for (let i = 0; i < N; i++) { const y = top(i), pts = []; for (let x = -6; x <= 356; x += 4) pts.push(f(x) + ' ' + f(y(x))); s += '<path fill="' + ink(i) + '" d="M-6 390L' + pts.join('L') + 'L356 390Z"/>'; const a = at[i], b = at[i + 1], w = .7 * 1.72 ** i * .62, W = w * 1.75, ya = y(a) + .4, yb = i < N - 1 ? top(i + 1)(b) + 6 : 392, m = (ya + yb) / 2; s += '<path class="road" style="stroke-width:' + (i < 2 ? .5 : 1) + '" d="M' + f(a - w) + ' ' + f(ya) + 'C' + f(a - w * 1.3) + ' ' + f(m) + ' ' + f(b - W) + ' ' + f(m) + ' ' + f(b - W) + ' ' + f(yb) + 'L' + f(b + W) + ' ' + f(yb) + 'C' + f(b + W) + ' ' + f(m) + ' ' + f(a + w * 1.3) + ' ' + f(m) + ' ' + f(a + w) + ' ' + f(ya) + 'Z"/>'; }
    return '<svg class="hills" viewBox="0 0 350 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s + '</svg>';
  })();
  const cover = foot => { const t = h('h1', { 'aria-label': B.words && B.words.title || 'Blue, and How to Get There' }, h('span', { class: 'blue', 'aria-hidden': 'true' }, 'Blue', h('span', 'fall', ',')), h('span', { class: 'how', 'aria-hidden': 'true' }, 'and How to', h('br'), 'Get There')), c = h('div', 'cover', h('div', 'frame', t, h('span', 'horizon'), foot || '')); c.firstChild.insertAdjacentHTML('afterbegin', HILLS); return c; };
  { const b = D.getElementById('boot'); if (b) { b.append(cover()); b.setAttribute('role', 'status'); b.setAttribute('aria-label', 'Loading'); } }

  /* ---- what is open. One thing at a time; anything else waits its turn. ---- */
  let root, live, now = null, last = Promise.resolve(), bookGone = null, wasLocked = false, relock = 0, woke = false;
  const queue = f => { const g = async () => { while (bookGone) await bookGone; return f(); }; return (last = last.then(g, g)); };
  const open = m => { now = m; P.busy++; root.dataset.now = m.kind; if (m.free) { wasLocked = wasLocked || I.locked; I.on = false; I.stick[0] = I.stick[1] = 0; if (D.pointerLockElement) D.exitPointerLock(); } return m; };
  const shut = m => { if (now !== m) return; now = null; P.busy = max(0, P.busy - 1); root.dataset.now = ''; if (m.free) I.on = true; if (wasLocked) { clearTimeout(relock); relock = setTimeout(() => { if (now) return; if (wasLocked && !U.isTouch) lock(); wasLocked = false; }, 90); } if (D.activeElement && root.contains(D.activeElement)) D.activeElement.blur(); };
  const lock = () => { const c = B.gl.canvas; try { const p = c && c.requestPointerLock && c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 40); };
  const wake = () => { if (woke) return; woke = true; try { if (B.audio && B.audio.start) B.audio.start(); if (B.audio && B.audio.mute && B.s.quiet) B.audio.mute(true); } catch (e) { console.warn(e); } };
  const sfx = n => { try { if (B.audio && B.audio.sfx) B.audio.sfx(n); } catch (e) {} }, voice = (id, c) => { if (/\S/.test(c) && B.audio && B.audio.voice) B.audio.voice(id, c); };
  const GO = ['KeyE', 'Space', 'Enter', 'NumpadEnter', 'Escape'];
  /* the book and the slips hear keys first, and the game does not hear them at all. Letting go of a key always gets through. */
  addEventListener('keydown', e => { if (!root) return; wake(); if (!now) { if (e.code === 'Tab') e.preventDefault(); return; } e.stopImmediatePropagation(); if (e.metaKey || e.altKey || (e.ctrlKey && e.key !== 'Control')) return; now.key && now.key(e); }, true);
  addEventListener('pointerup', () => { if (root) wake(); }, true);
  addEventListener('pointerdown', e => { if (!root) return; if (e.pointerType === 'touch') U.touch(true); else if (e.pointerType === 'mouse' && U.isTouch && !B.touch) U.touch(false); if (now && now.tap) now.tap(e); }, true);
  /* Enter, Space and E all press the button you are on */
  const press = e => { const t = D.activeElement; if (!['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code) || !t || t.tagName !== 'BUTTON') return false; e.preventDefault(); if (!e.repeat) t.click(); return true; };
  const ring = (e, box) => { const f = [...box.querySelectorAll('button,input,[tabindex="0"]')].filter(q => !q.disabled && q.offsetParent !== null && (q.type !== 'radio' || q.checked)); if (!f.length) return; const i = f.indexOf(D.activeElement), j = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1); e.preventDefault(); f[j].focus(); };

  /* ---- talk: a slip of paper low down, set like a play. ---- */
  let slip, who, body, tail, gone = 0, typing = null;
  const slipUp = () => { clearTimeout(gone); slip.classList.add('up'); }, slipDown = () => { clearTimeout(gone); gone = setTimeout(() => { if (!now || !['line', 'choose', 'ask'].includes(now.kind)) slip.classList.remove('up'); }, 140); };
  const nameOf = id => id ? (W('names')[id] || id) : '';
  const setText = (text, end) => { const shown = D.createTextNode(''), rest = h('span', 'rest', text), p = h('p', HANG.test(text) ? 'hang' : '', shown, rest, end || null); return { p, show: (ch, i) => { shown.data = ch.slice(0, i).join(''); rest.textContent = ch.slice(i).join(''); } }; };
  /* let the letters out one at a time, with a breath at the commas */
  const speak = (id, ch, s, end) => { let i = 0, wait = 0; return dt => { wait -= dt; let n = i; while (wait <= 0 && n < ch.length) { const c = ch[n++]; wait += /[.!?…]/.test(c) && ch[n] === ' ' ? .26 : /[,;:]/.test(c) ? .11 : .021; voice(id, c); } if (n === i) return; i = n; s.show(ch, i); if (i >= ch.length) end(); }; };
  const setLine = (id, text) => { who.textContent = nameOf(id); slip.classList.toggle('told', !id); tail.textContent = ''; const s = setText(text, h('span', 'turn', comma())); body.replaceChildren(s.p); return s; };
  U.line = (id, text) => queue(() => new Promise(done => {
    hush(); text = fill(text); const s = setLine(id, text), ch = Array.from(text); slipUp(); slip.classList.remove('waiting'); say((id ? nameOf(id) + ': ' : '') + text); let at = 0;
    const whole = () => { typing = null; s.show(ch, ch.length); slip.classList.add('waiting'); };
    const go = () => { if (typing) return whole(); shut(m); slipDown(); done(); };
    const m = open({ kind: 'line', key: e => { if (GO.includes(e.code)) { e.preventDefault(); if (!e.repeat) go(); } }, tap: () => { at = performance.now(); go(); } });
    slip.onclick = () => { if (now === m && performance.now() - at > 700) go(); };
    if (B.calm || B.s.swift) { whole(); voice(id, ch[0] || ' '); } else typing = speak(id, ch, s, whole);
  }));

  /* said in passing: you keep walking, and it goes by itself */
  let mur, murmuring = null;
  const hush = () => { if (!murmuring) return; const m = murmuring; murmuring = null; mur.classList.remove('up'); m.done(); };
  U.murmur = (id, text, secs) => new Promise(done => { hush(); text = fill(text); const ch = Array.from(text), s = setText(text); mur.replaceChildren(h('div', 'who', nameOf(id)), h('div', { class: 'say', 'aria-hidden': 'true' }, s.p)); mur.classList.toggle('told', !id); mur.classList.add('up'); say((id ? nameOf(id) + ': ' : '') + text); const m = murmuring = { left: secs || 2 + ch.length * .06, done, type: null }; if (B.calm || B.s.swift) { s.show(ch, ch.length); voice(id, ch[0] || ' '); } else m.type = speak(id, ch, s, () => { m.type = null; }); });

  U.choose = (list, o = {}) => queue(() => new Promise(done => {
    hush(); if (!slip.classList.contains('up')) { who.textContent = ''; body.replaceChildren(); slip.classList.add('told'); } slip.classList.remove('waiting'); slipUp(); const born = performance.now();
    const pick = i => { if (now !== m) return; shut(m); sfx('choose'); tail.replaceChildren(); slipDown(); done(i); };
    const bs = list.map((t, i) => btn('pick', [comma(), h('span', '', fill(t))], () => { if (performance.now() - born > 220) pick(i); }, { onmouseenter: e => e.currentTarget.focus({ preventScroll: true }) }));
    tail.replaceChildren(h('div', { class: 'picks', role: 'group', 'aria-label': 'Your answer' }, bs)); slip.onclick = null;
    const m = open({ kind: 'choose', free: true, key: e => { const k = e.code, i = bs.indexOf(D.activeElement), n = bs.length; if (k === 'ArrowDown' || k === 'KeyS' || (k === 'Tab' && !e.shiftKey)) { e.preventDefault(); bs[(i + 1) % n].focus(); } else if (k === 'ArrowUp' || k === 'KeyW' || k === 'Tab') { e.preventDefault(); bs[(max(i, 0) + n - 1) % n].focus(); } else if (/^(Digit|Numpad)[1-9]$/.test(k) && +k.slice(-1) <= n) { e.preventDefault(); pick(+k.slice(-1) - 1); } else if (GO.includes(k)) { e.preventDefault(); if (e.repeat) return; if (k === 'Escape') pick(o.esc === undefined ? n - 1 : o.esc); else if (performance.now() - born > 220) pick(max(i, 0)); } } });
    bs[0] && bs[0].focus({ preventScroll: true });
  }));

  U.ask = (prompt, o = {}) => queue(() => new Promise(done => {
    hush(); prompt = fill(prompt); if (prompt || !slip.classList.contains('up')) { const c = Array.from(prompt); setLine(o.who || null, prompt).show(c, c.length); } slip.classList.remove('waiting'); slipUp(); slip.onclick = null;
    const end = v => { if (now !== m) return; field.blur(); shut(m); tail.replaceChildren(); slipDown(); done(v); };
    const field = h('input', { type: 'text', maxlength: o.max || 24, 'aria-label': prompt || 'Your word', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', oninput: () => sfx('key') });
    const form = h('form', { class: 'ask', onsubmit: e => { e.preventDefault(); const v = field.value.trim().replace(/\s+/g, ' '); if (v) end(v); else field.focus(); } }, field, h('div', 'does', h('button', { type: 'submit', class: 'word' }, o.button || 'Say it'), o.skip ? btn('word quiet', o.skip, () => end('')) : null));
    tail.replaceChildren(form); const m = open({ kind: 'ask', free: true, key: e => { if (e.code === 'Escape') { e.preventDefault(); end(''); } else if (e.code === 'Tab') ring(e, form); else if (press(e)) return; else if (/Enter$/.test(e.code) && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } } }); field.focus();
  }));

  /* ---- small notices, a place name, a card ---- */
  let notes, plate, plateT = 0, card, credit;
  U.toast = text => { text = fill(text); if (!text || !notes) return; for (const n of notes.children) if (n.textContent === text) { n.remove(); break; } const n = h('p', 'note', text); notes.append(n); while (notes.children.length > 3) notes.firstChild.remove(); say(text); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('up'))); setTimeout(() => { n.classList.remove('up'); setTimeout(() => n.remove(), 600); }, 2600 + text.length * 55); };
  U.place = name => { name = W('places')[name] || name; if (!name) return; clearTimeout(plateT); plate.replaceChildren(h('span', '', name)); say(name); plate.classList.add('up'); plateT = setTimeout(() => plate.classList.remove('up'), 3800); };
  U.card = (o = {}) => queue(() => new Promise(done => {
    hush(); const go = btn('go', [h('span', 'sr', 'Go on'), comma()], () => end()), text = h('div', 'text', o.kicker ? h('p', 'kicker', fill(o.kicker)) : null, o.title ? h('h2', '', fill(o.title)) : null, o.latin ? h('p', 'latin', o.latin) : null, story(o.text)), pic = o.mesh || o.list ? h('div', 'pic') : null;
    card.replaceChildren(h('div', { class: 'leaf' + (pic ? ' has' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': fill(o.title || o.kicker || 'Note') }, pic, text, go)); if (pic) picture(pic, o.list || [{ mesh: o.mesh }], { size: 176, turn: true, warm: o.warm }); card.classList.add('up'); say([o.kicker, o.title, o.text].filter(Boolean).map(fill).join('. ')); const born = performance.now();
    const end = () => { if (now !== m || performance.now() - born < 260) return; if (text.scrollTop + text.clientHeight < text.scrollHeight - 6) return text.scrollBy({ top: text.clientHeight * .8, behavior: B.calm ? 'auto' : 'smooth' }); out(); }, out = () => { sfx('page'); card.classList.remove('up'); shut(m); done(); };
    const m = open({ kind: 'card', free: true, key: e => { if (e.code === 'Escape') { e.preventDefault(); out(); } else if (GO.includes(e.code)) { e.preventDefault(); if (!e.repeat) end(); } else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') text.scrollBy(0, e.code === 'ArrowDown' ? 60 : -60); else if (e.code === 'Tab') e.preventDefault(); } }); card.onclick = e => { if (!go.contains(e.target)) end(); }; go.focus({ preventScroll: true });
  }));
  /* a long gap in a text means the stone is broken there, and it is drawn broken */
  const story = text => { const parts = fill(text).split(/\n\n\n+/), out = paras(parts[0]); for (const q of parts.slice(1)) { const b = h('div', { class: 'broken', 'aria-hidden': 'true' }); b.innerHTML = '<svg viewBox="0 0 300 26" preserveAspectRatio="none"><path d="M0 9L19 14L34 6L58 17L71 12L96 21L118 8L131 13L160 4L181 18L204 11L219 20L247 9L262 15L281 7L300 12"/></svg>'; out.push(b, ...paras(q, 'after')); } return out; };

  /* ---- the picture itself: fading, and the bands at top and bottom ---- */
  let fader = null, bar = 0, barTo = 0;
  U.fade = (to, sec = 1, col) => new Promise(done => { const g = B.gl.post; if (col) g.uFadeC = B.rgb(col); if (fader) { const f = fader; fader = null; f.done(); } if (!(sec > 0)) { g.uFade = to; return done(); } fader = { from: g.uFade, to, sec, t: 0, done }; });
  U.bars = on => { barTo = on === true ? .1 : +on || 0; if (B.calm) bar = barTo; };
  U.credits = lines => queue(() => new Promise(done => {
    hush(); const keep = barTo; U.bars(.14); let i = -1, t = 0; const m = open({ kind: 'credits', key: e => { if (e.code === 'Escape') { e.preventDefault(); end(); } else if (GO.includes(e.code)) { e.preventDefault(); if (!e.repeat) next(); } }, tap: () => next() });
    const end = () => { if (now !== m) return; clearTimeout(t); credit.classList.remove('up'); U.bars(keep); shut(m); done(); };
    const next = () => { clearTimeout(t); i++; if (i >= lines.length) return end(); const l = fill(lines[i]); credit.classList.remove('up'); t = setTimeout(() => { credit.textContent = l; if (l) { say(l); credit.classList.add('up'); } t = setTimeout(next, l ? 2600 + l.length * 60 : 1200); }, B.calm ? 0 : i ? 700 : 100); }; next();
  }));

  /* ---- the title ---- */
  U.title = () => queue(() => new Promise(done => {
    hush(); U.hud(false); const old = B.s.last > 0, foot = h('div', 'foot'), box = h('div', { class: 'title', role: 'dialog', 'aria-label': 'Blue, and How to Get There' }, cover(foot)); root.append(box);
    const end = v => { if (now !== m) return; box.classList.add('off'); setTimeout(() => box.remove(), B.calm ? 0 : 700); wasLocked = !U.isTouch; shut(m); done(v); };
    const first = () => { foot.replaceChildren(...(old ? [btn('word', 'Go on', () => end('go')), btn('word', 'Begin again', sure)] : [btn('word', 'Begin', () => end('new'))])); foot.querySelector('button').focus({ preventScroll: true }); };
    const sure = () => { foot.replaceChildren(h('p', '', 'This rubs out the old one, gardens too.'), btn('word', 'Keep it', first), btn('word', 'Rub it out', () => end('new'))); foot.querySelector('button').focus({ preventScroll: true }); say('This rubs out the old one, gardens too.'); };
    const m = open({ kind: 'title', free: true, key: e => { if (['Tab', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) ring({ shiftKey: e.shiftKey || e.code === 'ArrowUp' || e.code === 'ArrowLeft', preventDefault: () => e.preventDefault() }, foot); else if (e.code === 'Escape') first(); else press(e); } }); first();
  }));

  /* ---- engravings. Any mesh, cut in flat inks with a line round it and hatching in the shade, and handed to the page as a PNG written here by hand. ---- */
  const INKS = ['#000000', '#0f2360', '#7f9fd4', '#c3d6ed', '#f8fbfd', '#f2b632', '#5478c0'];
  const cutter = (() => {
    let gl, pr, fb, rc, rd, size = ''; const u = {}, M = B.m4;
    const V = `#version 300 es
      layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; uniform mat4 uM; uniform vec4 uBox; uniform float uR; out vec3 n, c;
      void main(){ vec4 w = uM*vec4(aP,1.); n = mat3(uM)*aN.xyz; c = aC.rgb; gl_Position = vec4((w.xy-uBox.xy)/uBox.zw, -w.z/uR, 1.); }`, F = `#version 300 es
      precision highp float; in vec3 n, c; uniform vec3 uTint; out vec4 o;
      void main(){ vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; vec3 k = c*uTint; float l = clamp(dot(k, vec3(.3,.55,.15)),0.,1.)*.49; o = vec4(m.xy*.5+.5, k.r > k.b+.06 ? l+.5 : l, .04+.96*(1.-gl_FragCoord.z)); }`;
    const make = () => { gl = B.gl.gl; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }; pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, V)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(pr); for (const k of ['uM', 'uBox', 'uR', 'uTint']) u[k] = gl.getUniformLocation(pr, k); fb = gl.createFramebuffer(); rc = gl.createRenderbuffer(); rd = gl.createRenderbuffer(); };
    const view = (yaw, pitch) => M.mul(M.trs(0, 0, 0, 0, pitch), M.trs(0, 0, 0, yaw));
    const shot = (list, v, box, R, w, hh) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); if (size !== w + 'x' + hh) { size = w + 'x' + hh; gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, hh); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd); gl.bindRenderbuffer(gl.RENDERBUFFER, null); }
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.viewport(0, 0, w, hh); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.useProgram(pr); gl.uniform4fv(u.uBox, box); gl.uniform1f(u.uR, R);
      for (const q of list) { gl.uniformMatrix4fv(u.uM, false, q.m ? M.mul(v, q.m) : v); gl.uniform3fv(u.uTint, q.tint || [1, 1, 1]); gl.bindVertexArray(q.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n); }
      gl.bindVertexArray(null); const px = new Uint8Array(w * hh * 4); gl.readPixels(0, 0, w, hh, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return px;
    };
    /* pixels to inks */
    const cut = (px, w, hh, out, ox, OW, warm) => {
      const edge = (a, b) => { if (!px[b + 3]) return true; if (abs(px[a + 3] - px[b + 3]) > 7) return true; const dx = px[a] - px[b], dy = px[a + 1] - px[b + 1]; return dx * dx + dy * dy > 5200 || abs((px[a + 2] % 128) - (px[b + 2] % 128)) > 17; };
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4; let k = 0; if (px[a + 3]) {
        const rim = x < 2 || y < 2 || x > w - 3 || y > hh - 3 || !px[a - 8 + 3] || !px[a + 8 + 3] || !px[a - w * 8 + 3] || !px[a + w * 8 + 3];
        if (rim || edge(a, a + 4) || edge(a, a + w * 4)) k = 1; else {
          const nx = px[a] / 127.5 - 1, ny = px[a + 1] / 127.5 - 1, nz = Math.sqrt(max(0, 1 - nx * nx - ny * ny)), li = max(0, -.46 * nx + .58 * ny + .67 * nz), hot = px[a + 2] > 127, lum = (px[a + 2] % 128) / 125, t = lum * (.42 + .74 * li), d = (x + (hh - y) + ox) % 7, e = (x - (hh - y) + 7000) % 7;
          k = hot && warm ? 5 : t > .60 ? 4 : t > .43 ? 3 : t > .31 ? (d < 1 ? 6 : 3) : t > .20 ? (d < 2 ? 1 : 2) : t > .11 ? (d < 3 ? 1 : 6) : (d < 4 || e < 2 ? 1 : 6); if (li < .30 && k > 1 && k !== 5 && d < 2) k = k === 4 ? 2 : 1; } }
        out[(hh - 1 - y) * (OW + 1) + 1 + ox + x] = k; } };
    /* a palette PNG with nothing squeezed */
    const CT = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n; });
    const png = (raw, w, hh) => {
      const n = Math.ceil(raw.length / 65535), z = new Uint8Array(raw.length + n * 5 + 6); let p = 2, a = 1, b = 0; z[0] = 0x78; z[1] = 1; for (let i = 0; i < n; i++) { const s = raw.subarray(i * 65535, (i + 1) * 65535), l = s.length; z.set([i === n - 1 ? 1 : 0, l & 255, l >> 8, ~l & 255, ~l >> 8 & 255], p); z.set(s, p + 5); p += 5 + l; } for (let i = 0; i < raw.length;) { const e = min(i + 3800, raw.length); for (; i < e; i++) { a += raw[i]; b += a; } a %= 65521; b %= 65521; } z.set([b >> 8, b & 255, a >> 8, a & 255], p);
      const be = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])]; const add = (name, d) => { const c = new Uint8Array(d.length + 8); c.set(be(d.length)); for (let i = 0; i < 4; i++) c[4 + i] = name.charCodeAt(i); c.set(d, 8); let r = -1; for (let i = 4; i < c.length; i++) r = CT[(r ^ c[i]) & 255] ^ r >>> 8; parts.push(c, new Uint8Array(be(~r >>> 0))); };
      add('IHDR', [...be(w), ...be(hh), 8, 3, 0, 0, 0]); add('PLTE', INKS.flatMap(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)))); add('tRNS', [0]); add('IDAT', z); add('IEND', []); return URL.createObjectURL(new Blob(parts, { type: 'image/png' }));
    };
    /* list: [{mesh, m, tint}] in one space. o: {w, h} in page pixels, n pictures all round, yaw, pitch, tall: metres the box is high at least. gives {url, n} */
    return async (list, o) => {
      if (!B.gl.gl || B.gl.gl.isContextLost() || !(list = list.filter(q => q.mesh && q.mesh.n)).length) return null; if (!gl) make(); const n = o.n || 1, w = o.w * 2, hh = o.h * 2, vs = Array.from({ length: n }, (_, i) => view((o.yaw === undefined ? .5 : o.yaw) + i / n * B.TAU, o.pitch === undefined ? .22 : o.pitch));
      let R = .01; for (const q of list) { const m = q.m, s = m ? max(hypot(m[0], m[1], m[2]), hypot(m[4], m[5], m[6]), hypot(m[8], m[9], m[10])) : 1; R = max(R, q.mesh.r * s + (m ? hypot(m[12], m[13], m[14]) : 0)); } R *= 1.02;
      /* look once, roughly, to see how big it is */
      const K = 96; let x0 = K, x1 = 0, y0 = K, y1 = 0; for (const v of vs) { const px = shot(list, v, [0, 0, R, R], R, K, K); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) if (px[(y * K + x) * 4 + 3]) { x0 = min(x0, x); x1 = max(x1, x + 1); y0 = min(y0, y); y1 = max(y1, y + 1); } } if (x1 <= x0) return null;
      const f = v => (v / K * 2 - 1) * R; let xa = f(x0), xb = f(x1), ya = f(y0), yb = f(y1); if (n > 1) { const q = max(-xa, xb); xa = -q; xb = q; } const k = max(max((xb - xa) / w, (yb - ya) / hh) * .53, (o.tall || 0) / hh * .5), box = [(xa + xb) / 2, o.mid ? (ya + yb) / 2 : ya + k * hh * .95, k * w, k * hh];
      const OW = w * n, out = new Uint8Array((OW + 1) * hh); for (let i = 0; i < n; i++) { cut(shot(list, vs[i], box, R, w, hh), w, hh, out, i * w, OW, o.warm); if (n > 1) await new Promise(r => setTimeout(r)); } return { url: png(out, OW, hh), n };
    };
  })();
  U.engrave = cutter;
  const pics = new Map();
  /* put a picture in a box on the page. turn: it goes slowly round, sixteen cuts to the circle */
  async function picture(box, list, o = {}) { const w = o.w || o.size || 96, hh = o.h || o.size || 96, n = o.turn && !B.calm ? 16 : 1; let p = o.key && pics.get(o.key); try { p = p || await cutter(list, { w, h: hh, n, yaw: o.yaw, pitch: o.pitch, warm: o.warm, mid: o.mid, tall: o.tall }); } catch (e) { console.warn(e); } if (!p) return box.classList.add('none'); if (o.key) pics.set(o.key, p); const im = h('img', { src: p.url, alt: '', draggable: 'false' }); if (n > 1) { im.style.width = n * 100 + '%'; im.style.animation = 'turn ' + n * .22 + 's steps(' + n + ') infinite'; } box.classList.remove('none'); box.replaceChildren(h('i', { style: 'aspect-ratio:' + w + '/' + hh }, im)); }
  const meshOf = (m, id) => { try { return B[m] && B[m].mesh ? B[m].mesh(id) : null; } catch (e) { return null; } };
  /* a sitting: stand in front of somebody wherever they are, let them settle, watch them being drawn, and keep the pieces */
  const sits = id => B.actors && B.actors.people && B.actors.people[id] || B.fauna && B.fauna[id];
  const sitting = id => {
    const a = sits(id); if (!a) return null; const view = B.view, draw = B.draw, spark = B.spark, look = a.look, hid = a.hidden, act = a.act, got = [], M = B.m4, inv = M.inv(M.trs(a.x, a.y, a.z, a.yaw)), e = [a.x + sin(a.yaw) * 2.6, a.y + 1.2, a.z + cos(a.yaw) * 2.6];
    try { B.view = { eye: e, at: [a.x, a.y + 1, a.z] }; a.look = null; a.hidden = false; const step = () => a.draw ? a.update && a.update(1 / 30) : B.fauna.update(1 / 60); for (let i = 0; i < (a.draw ? 24 : 2); i++) step(); B.spark = () => {}; B.draw = (mesh, m, o = {}) => { if (mesh && mesh.n && !(o.alpha < .6) && (a.draw || hypot(m[12] - a.x, m[13] - a.y, m[14] - a.z) < 1.4)) got.push({ mesh, m: M.mul(inv, m), tint: o.tint }); }; (a.draw ? a : B.fauna).draw(); } catch (q) { console.warn(q); }
    B.view = view; B.draw = draw; B.spark = spark; a.look = look; a.hidden = hid; a.act = act; return got.length ? got : null;
  };

  /* ---- during play ---- */
  let hud, flaps, hint, hintKey, hintText, corner, packs, thumb, sitB, hudOn = true, manual = null, openT = 0, sig = '', tint = -1;
  U.hud = on => { hudOn = on !== false; hud.classList.toggle('off', !hudOn); };
  U.prompt = t => { manual = t ? fill(t) : null; };
  const order = () => Object.keys(B.words && B.words.plants || B.flora && B.flora.species || B.s.seeds).filter(k => B.s.seeds[k] > 0), plantName = id => (W('plants')[id] || {}).name || id;
  /* the packets stay the same pieces of paper from one count to the next, so that they can slide */
  const packets = () => {
    const l = order(); if (!l.includes(U.seed)) U.seed = l[0] || null;
    if (packs.dataset.l !== l.join()) { packs.dataset.l = l.join(); packs.style.setProperty('--n', max(1, l.length - 1)); packs.replaceChildren(...l.map(id => { const pic = h('span', 'pic'), m = meshOf('flora', id); if (m) picture(pic, [{ mesh: m }], { size: 72, key: 's:' + id }); return btn('packet', [h('span', 'n'), pic, h('span', 'name', plantName(id))], () => { const was = packs.classList.contains('open'); U.seed = id; packets(); fan(true); if (was) openT = .45; }, { tabindex: -1, 'data-id': id }); })); }
    l.forEach((id, i) => { const b = packs.children[i], n = B.s.seeds[id], on = id === U.seed; b.firstChild.textContent = n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', plantName(id) + ', ' + n + (n === 1 ? ' seed' : ' seeds')); if (on) packs.style.setProperty('--i', l.length - 1 - i); }); root.classList.toggle('seedy', l.length > 0);
  };
  /* on a phone held upright there is only room to spread them out if the thumb buttons get out of the way, so that waits until you ask */
  const fan = asked => { if (U.isTouch && !asked) return; packs.classList.add('open'); openT = 3.6; };
  const turnSeed = d => { const l = order(); if (!l.length) return; U.seed = l[(l.indexOf(U.seed) + d + l.length) % l.length]; packets(); fan(); say(plantName(U.seed)); };
  U.plant = () => {
    const can = W('cant'); if (!B.flora || !B.flora.plant) return; if (!order().length) return U.toast(can.none); if (P.mode !== 'walk' && P.mode !== 'sit') return U.toast(can.busy); if (!(B.s.seeds[U.seed] > 0)) packets();
    const x = P.x + sin(P.yaw) * 1.25, z = P.z + cos(P.yaw) * 1.25, why = B.flora.can ? B.flora.can(U.seed, x, z) : ''; if (why && why !== 'moon') return U.toast(can[why] || 'Not here.'); B.flora.plant(U.seed, x, z); B.s.flags.ui_sown = (B.s.flags.ui_sown || 0) + 1; packets(); fan();
  };
  const flapMarks = () => {
    const free = B.s.gifts.nothing && !P.carry, air = P.mode === 'air' || P.mode === 'glide', show = !free && !P.carry && (air || P.breath < P.most - .01); flaps.classList.toggle('up', show); if (!show) return; const m = round(P.most), b = P.breath; if (flaps.children.length !== m) { flaps.replaceChildren(...Array.from({ length: m }, () => comma())); sig = ''; } const s = m + ':' + round(b * 12); if (s === sig) return; sig = s; for (let i = 0; i < m; i++) { const k = B.clamp(b - i), c = flaps.children[i]; c.classList.toggle('full', k >= .999); c.style.setProperty('--k', k >= .999 ? 1 : k * .8); }
  };

  /* fingers. The left thumb gets a stick wherever it lands, the right one looks. Holding Fly also steers. */
  U.touch = on => { if (U.isTouch === on) return; U.isTouch = on; root.classList.toggle('touch', on); };
  const fingers = canvas => {
    const eye = {}, R = 50, k = () => .0052 * (B.s.look || 1); let st = null; const grab = (e, t) => { try { t.setPointerCapture(e.pointerId); } catch (q) {} };
    const look = e => { const o = eye[e.pointerId]; if (!o) return; I.look[0] += (e.clientX - o[0]) * k(); I.look[1] += (e.clientY - o[1]) * k() * (B.s.invert ? -1 : 1); o[0] = e.clientX; o[1] = e.clientY; };
    canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || now) return; grab(e, canvas); if (e.clientX < innerWidth * .46 && !st) { st = { id: e.pointerId, x: e.clientX, y: e.clientY }; thumb.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; thumb.classList.add('up'); } else eye[e.pointerId] = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointermove', e => { if (st && e.pointerId === st.id) { const x = e.clientX - st.x, y = e.clientY - st.y, d = hypot(x, y), q = d > R ? R / d : 1; I.stick[0] = x * q / R; I.stick[1] = -y * q / R; if (d < 7) I.stick[0] = I.stick[1] = 0; I.runStick = d > R * 1.12; thumb.classList.toggle('run', I.runStick); thumb.lastChild.style.transform = 'translate(' + x * q + 'px,' + y * q + 'px) rotate(' + (d > 7 ? Math.atan2(x, -y) : 0) + 'rad)'; } else look(e); });
    const off = e => { if (st && e.pointerId === st.id) { st = null; I.stick[0] = I.stick[1] = 0; I.runStick = false; thumb.classList.remove('up', 'run'); thumb.lastChild.style.transform = ''; } delete eye[e.pointerId]; }; for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, off);
    return (cls, label, act, o = {}) => { const b = btn(cls, h('span', '', label), null, { tabindex: -1 }); let t = -9999; b.addEventListener('pointerdown', e => { e.preventDefault(); t = performance.now(); grab(e, b); if (now) return; I.press(act); if (o.look) eye[e.pointerId] = [e.clientX, e.clientY]; b.classList.add('down'); }); b.addEventListener('pointermove', look); const up = e => { delete eye[e.pointerId]; if (!b.classList.contains('down')) return; I.lift(act); b.classList.remove('down'); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', () => { if (performance.now() - t > 900 && !now) { I.press(act); setTimeout(() => I.lift(act), 60); } }); return b; };
  };

  U.init = () => {
    const c = B.gl.canvas; if (B.s.calm !== undefined) B.calm = B.s.calm; live = h('div', { class: 'sr', 'aria-live': 'polite', role: 'status' }); root = h('div', { id: 'ui' }); if (c) c.setAttribute('aria-hidden', 'true'); const hold = fingers(c || D.body);
    who = h('div', 'who'); body = h('div', { class: 'say', 'aria-hidden': 'true' }); tail = h('div', 'tail'); slip = h('div', 'slip', who, body, tail); mur = h('div', 'slip mur'); notes = h('div', { class: 'notes', 'aria-hidden': 'true' }); plate = h('div', { class: 'plate', 'aria-hidden': 'true' }); card = h('div', 'card'); credit = h('div', { class: 'credit', 'aria-hidden': 'true' });
    flaps = h('div', { class: 'flaps', 'aria-hidden': 'true' }); hint = hold('hint', '', 'act'); hintKey = h('kbd', '', 'E'); hintText = h('span'); hint.replaceChildren(hintKey, hintText); packs = h('div', 'packs'); corner = btn('corner', [h('span', '', 'Guide'), h('kbd', '', 'Tab')], () => U.open(), { tabindex: -1, 'aria-label': 'Open the guidebook' });
    thumb = h('div', { class: 'thumb', 'aria-hidden': 'true' }, comma()); sitB = hold('disc sit', 'Sit', 'sit'); const pad = h('div', 'pad', hold('disc fly', 'Fly', 'jump', { look: true }), hold('disc plant', 'Plant', 'plant'), sitB);
    hud = h('div', 'hud', corner, flaps, hint, packs, h('p', { class: 'keys', 'aria-hidden': 'true' }, h('kbd', '', 'Q'), h('kbd', '', 'R'), h('span', '', 'choose'), h('kbd', '', 'F'), h('span', '', 'plant')), pad, thumb); root.append(hud, notes, plate, credit, mur, slip, card, live); D.body.append(root); U.touch(!!B.touch); packets();
    B.on('press', a => { if (now || !hudOn || P.busy) return; if (a === 'book') U.open(null, !!I.down.Tab); else if (a === 'plant') U.plant(); else if (a === 'next') turnSeed(1); else if (a === 'prev') turnSeed(-1); });
    B.on('digit', n => { if (now || P.busy) return; const l = order(); if (n && l[n - 1]) { U.seed = l[n - 1]; packets(); fan(); } });
    B.on('seed', id => { if (!U.seed) U.seed = id; packets(); fan(); }); B.on('planted', () => packets());
    if (window.visualViewport) { const v = () => root.style.setProperty('--kb', max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px'); visualViewport.addEventListener('resize', v); visualViewport.addEventListener('scroll', v); }
    setTimeout(() => chart().catch(e => console.warn(e)), 3500);
  };
  const PAPER = ['#eef4f8', '#c6d5eb', '#d3e0f0', '#a6bce0'].map(B.rgb), hex = c => 'rgb(' + c.map(v => round(v * 255)).join(' ') + ')'; let was = 0;
  U.update = () => {
    const t = performance.now(), dt = min(.1, (t - was) / 1000); was = t; if (typing) typing(dt); const G = B.gl.post;
    if (murmuring && !(now && now.kind !== 'line')) { const m = murmuring; if (m.type) m.type(dt); m.left -= dt; if (m.left <= 0) hush(); }
    if (fader) { const f = fader; f.t += dt; const k = B.clamp(f.t / f.sec); G.uFade = f.from + (f.to - f.from) * B.smooth(0, 1, k); if (k >= 1) { fader = null; f.done(); } }
    if (abs(bar - barTo) > .0005) bar = B.damp(bar, barTo, 4.5, dt); else bar = barTo; if (G.uBar !== bar) { G.uBar = bar; root.style.setProperty('--bar', bar); }
    const n = round((B.gl.env.uNight || 0) * 20) / 20; if (n !== tint) { tint = n; root.style.setProperty('--paper', hex(B.mixc(PAPER[0], PAPER[1], n))); root.style.setProperty('--pale', hex(B.mixc(PAPER[2], PAPER[3], n))); }       // paper is lit by the same sky as everything else
    root.classList.toggle('calm', !!B.calm); root.classList.toggle('said', !!murmuring);
    if (!hudOn) return; flapMarks(); if (openT > 0 && (openT -= dt) <= 0) packs.classList.remove('open'); root.classList.toggle('picking', openT > 0);
    const a = !now && !P.busy && B.act ? B.act.now : null, l = a ? fill(typeof a.label === 'function' ? a.label(a) : a.label) : !now && manual || ''; if (hintText.textContent !== l && l) hintText.textContent = l; hint.classList.toggle('up', !!l); hint.classList.toggle('plain', !a);
    const sink = P.mode === 'swim' && has(B.s.gifts, 'overseas') ? 'Sink' : P.mode === 'sit' ? 'Stand' : 'Sit'; if (sitB.firstChild.textContent !== sink) sitB.firstChild.textContent = sink;
    root.classList.toggle('aloft', !['walk', 'sit'].includes(P.mode)); root.classList.toggle('green', !(B.s.flags.ui_sown > 2)); 
  };

  /* ---- the map: contours, waterlines and hachures worked out from the land, printed slightly out of register ---- */
  const X0 = -1300, X1 = 1250, Z0 = -890, Z1 = 810; let mapUrl = null, mapJob = null, mapSvg = '', mapLake = null;
  const inkLake = () => { const c = B.s.flags.ended ? '#0c4bff' : '#c3ccd6'; if (c !== mapLake) { if (mapUrl) URL.revokeObjectURL(mapUrl); mapLake = c; mapUrl = URL.createObjectURL(new Blob([mapSvg.replace('LAKE', c)], { type: 'image/svg+xml' })); } return mapUrl; };      // the lake is not coloured in until it has decided
  const chart = () => mapJob || (mapJob = (async () => {
    const L = B.land, A = B.at, S = 8, nx = floor((X1 - X0) / S), nz = floor((Z1 - Z0) / S), Mx = nx + 1, field = f => { const F = new Float32Array(Mx * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) F[j * Mx + i] = f(X0 + i * S, Z0 + j * S, j * Mx + i); return F; }; let t = performance.now(); const rest = async () => { if (performance.now() - t > 6) { await new Promise(r => setTimeout(r, 4)); t = performance.now(); } };
    const H = field(L.h); await rest();
    /* how far each bit of sea is from the shore: two sweeps, then softened */
    let C = H.map(v => v > .4 ? 1 : -900); const G = 1.4142; for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) { const k = j * Mx + i; if (C[k] < 0) C[k] = max(C[k], C[k - 1] - S, C[k - Mx] - S, C[k - Mx - 1] - S * G, C[k - Mx + 1] - S * G); } await rest(); for (let j = nz - 1; j > 0; j--) for (let i = nx - 1; i > 0; i--) { const k = j * Mx + i; if (C[k] < 0) C[k] = max(C[k], C[k + 1] - S, C[k + Mx] - S, C[k + Mx + 1] - S * G, C[k + Mx - 1] - S * G); } await rest();
    for (let n = 0; n < 3; n++) { const E = C.slice(); for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) { const k = j * Mx + i; E[k] = (C[k] * 2 + C[k - 1] + C[k + 1] + C[k - Mx] + C[k + Mx]) / 6; } C = E; await rest(); }
    /* walk round every level and join the steps into loops */
    const SEG = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []], f1 = v => Math.round(v * 10) / 10;
    const trace = (F, lv, least = 5) => { const next = new Map(), pts = new Map(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * Mx + i, a = F[k] - lv, b = F[k + 1] - lv, c = F[k + Mx + 1] - lv, d = F[k + Mx] - lv, s = SEG[(a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0)]; if (!s.length) continue; const id = [k * 2, (k + 1) * 2 + 1, (k + Mx) * 2, k * 2 + 1], at = e => e === 0 ? [i + a / (a - b), j] : e === 1 ? [i + 1, j + b / (b - c)] : e === 2 ? [i + d / (d - c), j + 1] : [i, j + a / (a - d)]; for (let q = 0; q < s.length; q += 2) { next.set(id[s[q]], id[s[q + 1]]); for (const e of [s[q], s[q + 1]]) if (!pts.has(id[e])) pts.set(id[e], at(e).map((v, n) => v * S + (n ? Z0 : X0))); } }
      let out = ''; while (next.size) { const loop = []; let e = next.keys().next().value; while (next.has(e)) { loop.push(pts.get(e)); const q = next.get(e); next.delete(e); e = q; } if (loop.length < least) continue; const m = loop.map((p, i) => { const q = loop[(i + 1) % loop.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }); out += 'M' + f1(m[0][0]) + ' ' + f1(m[0][1]); for (let i = 1; i <= loop.length; i++) { const p = loop[i % loop.length], q = m[i % loop.length]; out += 'Q' + f1(p[0]) + ' ' + f1(p[1]) + ' ' + f1(q[0]) + ' ' + f1(q[1]); } out += 'Z'; } return out; };
    const area = (d, c) => '<path fill="' + c + '" fill-rule="evenodd" d="' + d + '"/>', line = (d, w, c = '#0f2360') => '<path fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" d="' + d + '"/>'; let s = '<rect x="' + X0 + '" y="' + Z0 + '" width="' + (X1 - X0) + '" height="' + (Z1 - Z0) + '" fill="#9dbce2"/>'; const T = async (...a) => { const d = trace(...a); await rest(); return d; };
    for (const [c, k] of [[-128, '#adc8e8'], [-72, '#bfd5ee'], [-30, '#d2e2f3']]) s += area(await T(C, c), k); for (const [c, w] of [[-9, 2.2], [-19, 1.8], [-31, 1.5], [-46, 1.25], [-65, 1], [-90, .9], [-122, .8]]) s += line(await T(C, c), w, '#4f7cc0');
    const coast = await T(H, .4); let land = area(coast, '#f5f9fc'); for (const [v, c] of [[26, '#e7f0f8'], [48, '#d5e3f2'], [78, '#bdd1ea'], [118, '#a3bfe1'], [168, '#fbfdfe']]) land += area(await T(H, v), c); s += '<g transform="translate(5 4)">' + land + '</g>';
    /* the ice is left white, with its cracks */
    const onIce = (x, z) => hypot(x - A.ice.x, (z - A.ice.z) * 1.12), ice = field((x, z, k) => onIce(x, z) < 208 ? H[k] : 0); s += area(await T(ice, 44), '#fbfdfe') + line(await T(ice, 58, 9), 1.6, '#4f7cc0') + line(await T(ice, 80, 9), 1.1, '#7f9fd4');
    /* hachures: short strokes downhill, heavier on the side away from the light */
    const q = B.rng(41), hp = ['', '', '', '']; for (let z = Z0; z < Z1; z += 8.5) { for (let x = -1010; x < 960; x += 8.5) { const a = x + (q() - .5) * 8, b = z + (q() - .5) * 8, y = L.h(a, b); if (y < 1.5) continue; const gx = (L.h(a + 5, b) - L.h(a - 5, b)) / 10, gz = (L.h(a, b + 5) - L.h(a, b - 5)) / 10, g = hypot(gx, gz); if (g < .2) continue; const dx = -gx / g, dz = -gz / g, dark = B.clamp(.55 + .5 * (dx * .7 + dz * .7)) * B.smooth(.16, .95, g); if (dark < .1 || (onIce(a, b) < 196 && dark < .45)) continue; const l = 6 + 9 * min(1, g); hp[min(3, floor(dark * 4.6))] += 'M' + f1(a) + ' ' + f1(b) + 'l' + f1(dx * l) + ' ' + f1(dz * l); } await rest(); } hp.forEach((d, i) => { if (d) s += line(d, [.9, 1.5, 2.3, 3.4][i], '#1d3a86'); });
    const steps = field((x, z, k) => hypot(x - A.vat.x, z - A.vat.z) < 136 ? H[k] : 0); for (const v of [18.6, 24, 29.4, 34.8, 40.2, 45.6]) s += line(await T(steps, v, 9), 1.5, '#1d3a86');
    const tarn = field((x, z, k) => hypot(x - A.lake.x, z - A.lake.z) < 118 ? A.lake.level - H[k] : -9), lake = await T(tarn, 0); s += area(lake, 'LAKE') + line(lake, 3); for (const v of [3.5, 8, 14]) s += line(await T(tarn, v), 1.2, '#dfeaf6'); s += line(coast, 4.4);
    const smooth = r => 'M' + r[0] + (r.length < 3 ? 'L' + r[1] : r.slice(1, -1).map((p, i) => { const n = r[i + 2]; return 'Q' + p + ' ' + (i === r.length - 3 ? n : [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]); }).join('')), rd = L.roads.map(smooth).join(''); s += line(rd, 9, '#1d3a86') + line(rd, 5.4, '#f8fbfd');
    let tr = ''; L.scatter(77, 260, A.slant.x, A.slant.z, 168, (x, z, y) => y > 4 && L.road(x, z) > 13, (x, z) => { x = f1(x); z = f1(z); tr += 'M' + x + ' ' + z + 'v-8M' + x + ' ' + f1(z - 5) + 'c-9 1-10-9-3-12c1-8 9-7 8 1c6 5 1 12-5 11'; }); s += '<path fill="#8fb0dd" stroke="#0f2360" stroke-width="1.7" d="' + tr + '"/>';
    for (let i = 0; i < 9; i++) { const a = i / 9 * B.TAU + .4; s += '<circle cx="' + f1(A.once.x + cos(a) * 12) + '" cy="' + f1(A.once.z + sin(a) * 12) + '" r="2.6" fill="#0f2360"/>'; }
    const hut = (x, z, k = 1) => 'M' + (x - 7 * k) + ' ' + z + 'v' + -7 * k + 'l' + 7 * k + ' ' + -7 * k + 'l' + 7 * k + ' ' + 7 * k + 'v' + 7 * k + 'z'; s += '<path fill="#f8fbfd" stroke="#0f2360" stroke-width="2.4" stroke-linejoin="round" d="' + [[14, 478], [44, 474], [2, 500], [56, 500], [22, 524]].map(p => hut(...p, .9)).join('') + hut(A.bice.x, A.bice.z) + hut(A.kiln.x, A.kiln.z, 1.1) + hut(A.perse.x, A.perse.z, 1.1) + 'M' + (A.light.x - 5) + ' ' + A.light.z + 'l2-26h6l2 26z' + '"/>';
    s += '<g transform="translate(-1180 -760)"><path fill="#f8fbfd" stroke="#0f2360" stroke-width="3" stroke-linejoin="round" d="M0-46L15 26L0 12L-15 26Z"/><path fill="none" stroke="#0f2360" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" d="M-13 74V44L13 74V44"/></g>';
    /* something large, a long way off */
    s += '<g transform="translate(905 430)" fill="#f5f9fc" stroke="#0f2360" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-112 6C-96-30-44-46 14-38C62-31 96-12 128-10C140-24 158-32 178-30C168-20 158-10 158 0C164 10 176 16 184 28C164 28 146 18 134 8C96 24 40 36-14 34C-66 32-104 26-112 6Z"/><path fill="none" stroke-width="2" d="M-110 9C-76 18-52 10-38-4M-92 20C-60 28-34 24-14 14M-70 27C-40 34-16 30 6 20M-40 32C-14 36 10 32 28 24"/><path d="M-22 22C-10 40 2 52 18 58C20 44 14 30 2 20Z"/><circle cx="-52" cy="-6" r="2.6" fill="#0f2360" stroke="none"/></g>';
    mapSvg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [X0, Z0, X1 - X0, Z1 - Z0].join(' ') + '" width="' + (X1 - X0) + '" height="' + (Z1 - Z0) + '">' + s + '</svg>'].join(''); return inkLake();
  })());
  /* where each name sits: offset in metres from its place, then which way it hangs, then what sort of name it is */
  const NAMES = { hither: [-26, 26, 'l', 'town'], jetty: [10, 12, 'r'], bice: [-16, -4, 'l'], light: [16, -4, 'r'], lake: [0, 0, 'c', 'water'], bent: [-10, 0, 'l'], bower: [10, 0, 'r'], kiln: [20, -8, 'r'], vat: [0, -8, 'c', 'on'], quarry: [-14, 6, 'l'], peak: [0, -6, 'c', 'land on'], ice: [0, 0, 'c', 'land'], slip: [44, 0, 'r'], slant: [0, 0, 'c', 'land on'], perse: [-16, 0, 'l'], spit: [-140, 62, 'c', 'water'], once: [0, 34, 'c'], lizard: [12, 2, 'r'], penguins: [-8, 16, 'l'], top: [0, -118, 'c', 'land'] };

  /* ---- the guidebook ---- */
  const PAGES = [['way', 'The way', 'How to Get There'], ['map', 'The map', 'The Map'], ['who', 'Who', 'Who'], ['gods', 'Gods', 'Gods'], ['growing', 'Growing', 'Growing'], ['things', 'Things', 'Things'], ['stories', 'Stories', 'Stories'], ['settings', 'Settings', 'Settings']];
  let book = null, page = 'way', bookOver = null; const sel = {}, one = matchMedia('(max-width:699px),(orientation:portrait) and (max-width:1000px)'), narrow = () => one.matches;
  const blank = (w = 7) => h('span', { class: 'blank', style: 'width:' + w.toFixed(1) + 'em' }, h('span', 'sr', 'not yet')), idx = () => PAGES.findIndex(p => p[0] === page), head = (t, sub) => [h('h2', '', t), sub ? h('p', 'sub', fill(sub).split(/(?<=[.?!]) /).flatMap(q => [h('span', '', q), ' '])) : null], times = ['the small hours', 'early', 'morning', 'midday', 'afternoon', 'evening', 'the blue hour', 'night'];
  const hourName = x => times[x < 4.6 ? 0 : x < 7 ? 1 : x < 11.5 ? 2 : x < 14 ? 3 : x < 17 ? 4 : x < 18.55 ? 5 : x < 20.6 ? 6 : 7], cap = s => s.replace(/^./, c => c.toUpperCase());
  const count = o => Object.keys(o || {}).filter(k => o[k]).length;
  /* one of a list, where choosing it changes the facing page */
  const choice = (id, kids, cls, o) => btn('item ' + (cls || '') + (sel[page] === id ? ' on' : ''), kids, () => { sel[page] = id; for (const b of book.querySelectorAll('.item')) { const y = b.dataset.id === id; b.classList.toggle('on', y); b.setAttribute('aria-pressed', String(y)); } facing(true); }, Object.assign({ 'data-id': id, 'aria-pressed': String(sel[page] === id) }, o));
  const facing = went => { if (page === 'things') spin(); const f = LAY[page].facing; if (!f) return; const box = book.querySelector('.facing'); box.replaceChildren(...[f(sel[page])].flat(3).filter(Boolean)); if (!narrow()) box.scrollTop = 0; else if (went && page !== 'things') box.scrollIntoView({ block: 'start', behavior: B.calm ? 'auto' : 'smooth' }); if (went) say(box.textContent); };
  const spin = () => { for (const b of book.querySelectorAll('.plate24 .item')) { const on = b.dataset.id === sel.things, pic = b.querySelector('.pic'), m = meshOf('things', b.dataset.id); if (m && on !== !!pic.dataset.on) { pic.dataset.on = on ? 1 : ''; picture(pic, [{ mesh: m }], { size: 84, key: (on ? 'tt:' : 't:') + b.dataset.id, mid: true, pitch: .35, turn: on }); } } };
  const moonName = p => B.sky.isOnce() ? 'Blue moon' : p < .15 ? 'New moon' : p < .45 ? 'Young moon' : p < .7 ? 'Nearly full moon' : 'Full moon';
  const almanac = () => { const x = B.sky.hour, d = B.s.day, a = (x - 6) / 24 * B.TAU, e = h('div', 'almanac'); e.innerHTML = '<svg viewBox="0 0 150 86" aria-hidden="true"><path class="arc" d="M12 62A63 52 0 0 1 138 62"/><path class="rule" d="M2 62H148"/><circle class="sunny" cx="' + (75 - 63 * cos(a)).toFixed(1) + '" cy="' + (62 - 52 * sin(a) * (sin(a) < 0 ? .3 : 1)).toFixed(1) + '" r="6.5"/></svg>'; if (x < 6 || x > 18.4) e.firstChild.lastChild.classList.add('set'); e.append(h('p', '', h('b', '', 'Day ' + d), h('br'), cap(hourName(x)), h('br'), moonName(((d + 1) % 10) / 10))); return e; };

  /* when the second thing about a person becomes true (flags are story.js's) */
  const MORE = { watchet: () => true, bice: f => f.poppySeen, plunket: f => f.letter, perse: f => f.eWord, zaffre: f => f.smalt, smalt: f => f.smalt, bent: f => f.bent, satin: f => f.satin >= 24, tuesday: f => f.uWord || f.uSit };
  const LAY = {
    way: { left: () => [h('div', 'half', h('p', { class: 'title1', role: 'heading', 'aria-level': '1' }, 'Blue', h('span', 'near', ','), h('span', '', 'and How to', h('br'), 'Get There')), h('p', 'sub', W('book').subtitle || ''), h('div', 'preface', paras(W('book').preface)))],
      right: () => { let l = []; try { l = B.story && B.story.hints ? B.story.hints() : []; } catch (e) { console.warn(e); } l = (l || []).filter(Boolean); return [head('How to Get There'), l.length ? h('ul', 'route', l.map(t => h('li', '', comma(), h('span', '', fill(t))))) : h('p', 'none', W('book').noHints || ''), almanac()]; } },

    map: { spread: () => {
      const img = h('img', { alt: 'Map of the island', draggable: 'false' }), sheet = h('div', 'sheet', img), pane = h('div', { class: 'pane', tabindex: '0', 'aria-label': 'Map' }, sheet), W0 = X1 - X0, Hh = Z1 - Z0, put = (e, x, z) => { e.style.left = (x - X0) / W0 * 100 + '%'; e.style.top = (z - Z0) / Hh * 100 + '%'; sheet.append(e); return e; };
      if (mapUrl) img.src = inkLake(); else { pane.classList.add('drying'); chart().then(u => { img.src = u; pane.classList.remove('drying'); }); }
      const seen = new Set(); for (const p of B.s.plants) { const k = round(p[1] / 14) + ',' + round(p[2] / 14); if (seen.has(k) || seen.size > 260) continue; seen.add(k); put(h('i', 'sown'), p[1], p[2]); }
      for (const id in NAMES) { const n = NAMES[id], a = B.at[id]; if (!a) continue; const been = has(B.s.flags, 'been_' + id), words = W('places')[id] || id; if (!been && (id === 'once' || id === 'top')) continue; if (!n[3] || n[3] === 'town') put(h('i', 'spot'), a.x, a.z); put(h('span', { class: 'label ' + n[2] + ' ' + (n[3] || '') + (been ? '' : ' un') }, h('span', '', been ? words : blank(min(4.5, words.length * .3)))), a.x + n[0], a.z + n[1]); }
      const me = put(comma('me'), B.clamp(P.x, X0 + 30, X1 - 30), B.clamp(P.z, Z0 + 30, Z1 - 30)); me.style.transform = 'translate(-50%,-30%) rotate(' + (PI - P.yaw) + 'rad)';
      let z = 1; const fit = keep => { const w = pane.clientWidth, hh = pane.clientHeight; if (!w) return; const cx = keep ? (pane.scrollLeft + w / 2) / sheet.offsetWidth : (P.x - X0) / W0, cy = keep ? (pane.scrollTop + hh / 2) / sheet.offsetHeight : (P.z - Z0) / Hh, s = max(w / W0, hh / Hh, .30) * z; sheet.style.width = W0 * s + 'px'; sheet.style.height = Hh * s + 'px'; pane.scrollLeft = cx * W0 * s - w / 2; pane.scrollTop = cy * Hh * s - hh / 2; nearer.disabled = z >= 3; farther.disabled = z <= 1; };
      const zoom = d => { const all = z === 1; z = B.clamp(z * (d > 0 ? 1.5 : 1 / 1.5), 1, 3.4); if (z < 1.05) z = 1; fit(!all); }, nearer = btn('word', 'Nearer', () => zoom(1)), farther = btn('word', 'Farther', () => zoom(-1)); Object.assign(LAY.map, { zoom, fit: () => fit(true), pan: (x, y) => pane.scrollBy(x, y) });
      let drag = null, roll = 0; pane.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { drag = [e.clientX, e.clientY]; pane.classList.add('held'); try { pane.setPointerCapture(e.pointerId); } catch (q) {} } }); pane.addEventListener('pointermove', e => { if (drag) { pane.scrollLeft -= e.clientX - drag[0]; pane.scrollTop -= e.clientY - drag[1]; drag = [e.clientX, e.clientY]; } }); for (const n of ['pointerup', 'pointercancel']) pane.addEventListener(n, () => { drag = null; pane.classList.remove('held'); }); pane.addEventListener('wheel', e => { e.preventDefault(); roll += e.deltaY; if (abs(roll) > 60) { zoom(-roll); roll = 0; } }, { passive: false });
      requestAnimationFrame(() => fit(false)); return h('div', 'mapwrap', h('div', 'neat', pane), h('div', 'legend', h('p', '', W('book').map || ''), h('div', 'does', farther, nearer))); } },

    who: { spread: () => { let turn = Promise.resolve(); const l = Object.entries(W('people')), one = ([id, p]) => { const met = has(B.s.met, id), pic = h('div', 'pic'); if (met) { const key = 'p:' + id, o = { w: 66, h: 90, yaw: .35, pitch: .06, key, tall: W('people')[id] && B.actors && B.actors.people && B.actors.people[id] ? 1.85 : 0 }; if (pics.has(key)) picture(pic, [], o); else if (sits(id)) turn = turn.then(() => new Promise(r => setTimeout(r, 20))).then(() => pic.isConnected && picture(pic, sitting(id) || [], o)); else pic.classList.add('none'); } return h('li', met ? '' : 'un', pic, h('div', '', h('h3', '', met ? p.name : blank(3 + p.name.length * .3)), met ? h('p', '', fill(p.line), MORE[id] && MORE[id](B.s.flags) ? h('span', 'more', ' ' + fill(p.more)) : null) : null)); }, k = Math.ceil(l.length / 2) - 1; return h('div', 'cast', h('div', '', head('Who', W('book').who), h('ul', '', l.slice(0, k).map(one))), h('div', '', h('ul', '', l.slice(k).map(one)))); } },

    gods: { left: () => { const l = Object.keys(W('gods')), known = k => has(B.s.gods, k) || has(B.s.met, k), met = l.filter(known); if (!met.includes(sel.gods)) sel.gods = met[met.length - 1] || null; return [head('Gods', W('book').gods), h('ul', 'names', l.filter(k => k !== 'once' || known(k)).map(k => h('li', '', known(k) ? choice(k, [comma(), h('span', '', W('gods')[k].name)]) : blank(2.6 + W('gods')[k].name.length * .26))))]; },
      facing: id => { const g = id && W('gods')[id]; if (!g) return h('div', 'noone'); return h('article', 'god', h('h3', '', g.name), h('p', 'aside', fill(g.line)), has(B.s.gods, id) ? h('p', 'account', fill(g.account)) : h('p', 'account', 'You are not finished with each other yet.'), g.gift && (has(B.s.gifts, id) || id === 'once') ? h('div', 'gift', h('h4', '', fill(g.gift.title)), h('p', '', fill(g.gift.text))) : null); } },

    growing: { left: () => { const sown = {}, l = Object.keys(W('plants')); for (const p of B.s.plants) sown[p[0]] = (sown[p[0]] || 0) + 1; const known = k => B.s.seeds[k] !== undefined || sown[k] || has(B.s.flags, 'seen_' + k); LAY.growing.sown = sown; if (!known(sel.growing)) sel.growing = known(U.seed) ? U.seed : l.find(known) || null; return [head('Growing', W('book').growing), h('div', 'plate16', l.map(k => { if (!known(k)) return h('span', 'cell un', h('span', 'sr', 'not yet')); const pic = h('span', 'pic'), m = meshOf('flora', k); if (m) picture(pic, [{ mesh: m }], { size: 72, key: 's:' + k }); else pic.classList.add('none'); return choice(k, [pic], 'cell', { 'aria-label': plantName(k) }); }))]; },
      facing: id => { const p = id && W('plants')[id]; if (!p) return h('div', 'noone'); const n = B.s.seeds[id] || 0, s = (LAY.growing.sown || {})[id] || 0, pic = h('div', 'pic'), m = meshOf('flora', id); if (m) picture(pic, [{ mesh: m }], { size: 200, turn: true, warm: s > 0, key: 'g:' + id + (s > 0) + B.calm }); else pic.classList.add('none');
        return h('article', 'herb', pic, h('h3', '', p.name), h('p', 'latin', p.latin), h('p', '', fill(p.line)), h('p', 'where', fill(p.where)), h('p', 'tally', (n ? n + (n === 1 ? ' seed left' : ' seeds left') : 'No seeds left') + (s ? ', ' + s + ' planted. ' : '. '), n && U.seed !== id ? btn('word', 'Plant this next', () => { U.seed = id; packets(); fan(); facing(); }) : n ? 'Next to go in.' : null)); } },

    things: { spread: () => { const l = Object.keys(W('things')), got = l.filter(k => has(B.s.things, k)); if (!got.includes(sel.things)) sel.things = got[got.length - 1] || null; LAY.things.list = l; return h('div', 'drawer', h('div', 'top', h('div', '', head('Things', W('book').things)), h('p', 'tally', 'Strays: ' + count(B.s.strays) + ' of 50')), h('div', 'plate24', l.map((k, i) => { const num = h('span', 'num', String(i + 1)); if (!has(B.s.things, k)) return h('span', 'cell un', num, h('span', 'sr', 'not yet')); const pic = h('span', 'pic'), m = meshOf('things', k); if (m) picture(pic, [{ mesh: m }], { size: 84, key: 't:' + k, mid: true, pitch: .35 }); else pic.classList.add('none'); return choice(k, [pic, num], 'cell', { 'aria-label': W('things')[k].name }); })), h('div', 'facing')); },
      facing: id => { const t = id && W('things')[id]; return t ? h('div', 'fig', h('h3', '', h('span', 'num', String(LAY.things.list.indexOf(id) + 1)), t.name), h('p', '', fill(t.line))) : null; } },

    stories: { left: () => { const l = Object.keys(W('stones')), got = l.filter(k => has(B.s.stories, k)); if (!got.includes(sel.stories)) sel.stories = got[got.length - 1] || null; return [head('Stories', W('book').stories), h('ol', 'index14', l.map(k => h('li', '', has(B.s.stories, k) ? choice(k, [h('span', '', fill(W('stones')[k].title))]) : blank(4 + W('stones')[k].title.length * .2))))]; },
      facing: id => { const s = id && W('stones')[id]; if (!s) return h('div', 'noone'); const e = h('article', 'story', h('h3', '', fill(s.title)), story(s.text)); if (id === 's14') e.append(h('p', 'space', B.s.word || '')); return e; } },

    settings: { left: () => {
      const s = B.s, pick = (name, label, val, opts, set) => h('fieldset', '', h('legend', '', label), h('div', 'opts', opts.map(([t, v]) => h('label', '', h('input', { type: 'radio', name: 'set-' + name, checked: v === val, onchange: () => { set(v); if (!B.dev) B.keep(); } }), h('span', '', t)))));
      const range = h('input', { type: 'range', min: '0.3', max: '2.5', step: '0.1', value: s.look, 'aria-label': 'Look speed', oninput: e => { s.look = +e.target.value; } }), again = h('div', 'again'), ask1 = () => again.replaceChildren(btn('word', 'Start again', ask2)), ask2 = () => { again.replaceChildren(h('p', '', 'This rubs out everything, gardens too. It cannot be put back.'), btn('word', 'Keep it', () => { ask1(); again.firstChild.focus(); }), btn('word', 'Rub it out', () => { B.noSave = true; B.forget(); location.reload(); })); again.querySelector('button').focus(); }; ask1();
      return [head('Settings'), h('div', 'form', pick('sound', 'Sound', !s.quiet, [['On', true], ['Off', false]], v => { s.quiet = !v; if (B.audio && B.audio.mute) B.audio.mute(!v); }), h('fieldset', '', h('legend', '', 'Look speed'), h('div', 'opts scale', h('span', '', 'Slow'), range, h('span', '', 'Quick'))), pick('inv', 'Up and down', !!s.invert, [['Usual', false], ['Swapped', true]], v => { s.invert = v; }), pick('calm', 'Movement', !!B.calm, [['Usual', false], ['Less', true]], v => { s.calm = B.calm = v; }), pick('swift', 'Speech', !!s.swift, [['Gradual', false], ['At once', true]], v => { s.swift = v; })), again]; },
      right: () => { const T = U.isTouch, K = T ? [['Walk', 'Left thumb'], ['Run', 'Push it further'], ['Look', 'Right thumb'], ['Jump', 'Fly'], ['Glide', 'Hold Fly, drag to steer'], ['Flap', 'Fly, in the air'], ['Talk, read, pick up', 'Touch the words'], ['Plant', 'Plant'], ['Change seed', 'Touch a packet'], ['Sit', 'Sit']] : [['Walk', 'W A S D'], ['Run', 'Shift'], ['Look', 'Mouse, or ← →'], ['Look up, down', 'Mouse, or T, G'], ['Jump', 'Space'], ['Glide', 'Hold Space'], ['Flap', 'Space, in the air'], ['Talk, read, pick up', 'E'], ['Plant', 'F'], ['Change seed', 'Q, R'], ['Sit', 'C'], ['Guidebook', 'Tab'], ['Let go of the mouse', 'Esc']]; if (has(B.s.gifts, 'overseas')) K.splice(T ? 10 : 11, 0, ['Sink, in deep water', T ? 'Sink' : 'C']); return [head(T ? 'Thumbs' : 'Keys'), h('dl', 'keylist', K.map(([a, b]) => h('div', '', h('dt', '', a), h('dd', '', b))))]; } },
  };

  const lay = dir => {
    const L = LAY[page], i = idx(), sheets = book.querySelector('.sheets'), clean = a => [a].flat(3).filter(Boolean); LAY.map.fit = null; sheets.className = 'sheets p-' + page; sheets.scrollTop = 0;
    if (L.spread) sheets.replaceChildren(h('section', { class: 'spread', 'aria-label': PAGES[i][2] }, clean(L.spread())));
    else sheets.replaceChildren(h('section', 'page l', clean(L.left())), h('section', 'page r' + (L.facing ? ' facing' : ''), L.right ? clean(L.right()) : null));
    sheets.append(h('span', { class: 'folio l', 'aria-hidden': 'true' }, String(i * 2 + 2)), h('span', { class: 'folio r', 'aria-hidden': 'true' }, String(i * 2 + 3))); if (page !== 'map') for (const pg of sheets.querySelectorAll('.page,.spread')) { const b = btn('word further' + (pg.classList.contains('l') ? ' l' : ''), 'More', () => pg.scrollBy({ top: pg.clientHeight * .8, behavior: B.calm ? 'auto' : 'smooth' })), cue = () => { const m = !narrow() && pg.scrollHeight - pg.scrollTop - pg.clientHeight > 12; pg.classList.toggle('more', m); b.hidden = !m; }; sheets.append(b); pg.addEventListener('scroll', cue, { passive: true }); new MutationObserver(cue).observe(pg, { childList: true, subtree: true }); requestAnimationFrame(cue); setTimeout(cue, 300); }
    if (L.facing) facing(); const on = book.querySelector('.item.on'); if (on && !narrow()) on.scrollIntoView({ block: 'nearest' });
    for (const b of book.querySelectorAll('.index button')) if (b.dataset.p === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    if (dir && !B.calm && !narrow()) { const s = h('div', 'turning ' + (dir > 0 ? 'fwd' : 'back')); sheets.append(s); sheets.classList.add(dir > 0 ? 'tf' : 'tb'); setTimeout(() => { s.remove(); sheets.classList.remove('tf', 'tb'); }, 340); }
  };
  const go = p => { if (p === page) return; const d = PAGES.findIndex(q => q[0] === p) - idx(); page = p; lay(d); book.querySelector('.index [data-p=' + p + ']').focus({ preventScroll: true }); sfx('page'); B.emit('page', p); say(PAGES[idx()][2]); };
  U.open = (p, byTab) => {
    if (now || book) return; if (p && LAY[p]) page = p; let used = !byTab; const air = !['walk', 'sit', 'swim'].includes(P.mode);
    book = h('div', { class: 'book', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Guidebook' }, h('div', 'cloth', h('div', 'sheets'), h('nav', { class: 'index', 'aria-label': 'Contents' }, PAGES.map(q => btn('', q[1], e => { used = used || e.detail === 0; go(q[0]); }, { 'data-p': q[0] }))), btn('shut', 'Close', () => U.close()))); root.append(book); lay(); bookGone = new Promise(r => { bookOver = r; });
    /* Tab opened it, so Tab shuts it, until some other key is used to get about in here. After that Tab does what Tab does. */
    const m = book.m = open({ kind: 'book', free: true, key: e => {
      const k = e.code, t = D.activeElement, inp = t && t.tagName === 'INPUT', items = [...book.querySelectorAll('.item')]; if (k === 'Tab') { if (used) return ring(e, book); e.preventDefault(); return e.repeat ? 0 : U.close(); } used = true;
      if (k === 'Escape' || k === 'KeyM' || k === 'KeyJ') { e.preventDefault(); U.close(k === 'Escape'); }
      else if ((k === 'ArrowRight' || k === 'ArrowLeft') && !inp) { e.preventDefault(); const n = PAGES.length, q = PAGES[(idx() + (k === 'ArrowRight' ? 1 : n - 1)) % n][0]; go(q); }
      else if ((k === 'ArrowDown' || k === 'ArrowUp') && !inp) { e.preventDefault(); const d = k === 'ArrowDown' ? 1 : -1; if (items.length) { let i = items.indexOf(t); i = i < 0 ? items.findIndex(b => b.classList.contains('on')) : B.clamp(i + d, 0, items.length - 1); items[i].focus(); items[i].click(); } else if (page === 'map') LAY.map.pan(0, d * 60); else for (const s of book.querySelectorAll('.sheets,.page,.spread')) s.scrollBy(0, d * 60); }
      else if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); for (const s of book.querySelectorAll('.sheets,.page,.spread')) s.scrollBy(0, (k === 'PageDown' ? .85 : -.85) * s.clientHeight); }
      else if (page === 'map' && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k)) LAY.map.pan(k === 'KeyA' ? -70 : k === 'KeyD' ? 70 : 0, k === 'KeyW' ? -70 : k === 'KeyS' ? 70 : 0); else if (page === 'map' && (e.key === '+' || e.key === '=')) LAY.map.zoom(1); else if (page === 'map' && e.key === '-') LAY.map.zoom(-1);
      else if (/^Digit[1-8]$/.test(k)) go(PAGES[+k[5] - 1][0]); else press(e); } });
    if (air) { m.paused = B.paused; B.paused = true; m.air = true; } requestAnimationFrame(() => book && book.classList.add('up')); book.querySelector('.index [data-p=' + page + ']').focus({ preventScroll: true }); B.emit('book', true); say('Guidebook. ' + PAGES[idx()][2]);
  };
  U.close = esc => { if (!book) return; const b = book, m = b.m; book = null; if (m.air) B.paused = m.paused; if (esc) wasLocked = false; shut(m); bookGone = null; bookOver(); b.classList.remove('up'); setTimeout(() => b.remove(), B.calm ? 0 : 260); B.emit('book', false); if (!B.dev) B.keep(); };
  addEventListener('resize', () => { if (book && LAY.map.fit) LAY.map.fit(); });
  Object.defineProperty(U, 'isOpen', { get: () => now ? now.kind : '' });
})();
