/* Sound. Nothing here is a recording: the sea, the wind, feet, voices and all the music are worked out on the spot.

   The tune. Home is D. Blue has never got home, so there is no D anywhere: not in the melody, not in the chords, not in the
   bluebells. The harmony is the home chord of a slow blues with its bottom note left out (A, C, E, and a third that is neither the
   minor one nor the major one), and the ear goes on supplying the note that is missing. Blue's theme is seven notes long:

       A3  E4  C5 - -   A4 G#4 - -   F‡4 - - -   ( D4 )

   up in three wide steps, down in three narrow ones, and then a bar of nothing where the last one should be. Everything the
   music does is made of bits of it. The seventh note is played once, by music.finish(), and only after that may anything rest on D.
   Every note is a whole-number ratio to that absent D, so long notes lie still against each other. Pitches here are in cents above D3. */
(() => {
  const { sin, cos, exp, sqrt, floor, round, ceil, min, max, abs, PI, log2, hypot, random } = Math, TAU = PI * 2, SR = 44100, D3 = 146.832;
  const hz = c => D3 * 2 ** (c / 1200), ct = r => 1200 * log2(r), pc = c => (c % 1200 + 1200) % 1200, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const rnd = (a, b) => a + (b - a) * random(), pick = l => l[floor(random() * l.length)], smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const A = B.audio = { on: false };

  /* ---------- notes and chords ---------- */
  const THEME = [702, 1404, 2169, 1902, 1783, 1547], LAST = 1200, BEATS = [1, 1, 3, .67, 2.33, 4];
  const FLAT3 = ct(6/5), BLUE3 = ct(11/9), SHARP3 = ct(5/4);                        // this one, the one in the crack, and the one next door
  const SCALE = [9/8, 11/9, 4/3, 7/5, 3/2, 5/3, 7/4].map(ct);
  const apart = (a, b) => { const d = abs(pc(a) - pc(b)); return d > 600 ? 1200 - d : d; };
  const CH = {};                                                                    // lowest note first
  for (const [k, l] of Object.entries({ empty: [3/2, 7/4, 11/9, 9/8], four: [4/3, 5/3, 7/6, 3/2], seven: [16/9, 10/9, 4/3, 5/3], two: [10/9, 4/3, 5/3], flat: [7/5, 7/4, 5/4], five: [3/2, 15/8, 9/8, 21/16],
    low: [3/2, 9/5, 9/8], three: [6/5, 3/2, 9/5, 9/8], six: [8/5, 6/5, 3/2, 9/5], home: [1, 3/2, 5/4, 9/8, 7/4], homely: [1, 5/4, 3/2, 15/8, 9/8] })) {
    const c = l.map(ct), t = c.filter(q => q > 1); CH[k] = { id: k, c, t: t.concat(SCALE.filter(q => !t.some(p => apart(p, q) < (q === SCALE[1] ? 90 : 60)))), n: t.length };
  }
  /* the nearest note that belongs. chord notes are preferred, a little */
  const snap = (c, ch) => { let best = 1e9, r = c; const p = pc(c); for (let i = 0; i < ch.t.length; i++) { let d = ch.t[i] - p; if (d > 600) d -= 1200; if (d < -600) d += 1200; const w = abs(d) + (i < ch.n ? 0 : 18); if (w < best) { best = w; r = c + d; } } return r; };
  /* spread a chord upward from a bass note: wide at the bottom, closer above. loose: turn it about a bit, so the same chord is not always the same shape */
  const spread = (ch, n, base = -900, loose) => { const l = ch.c.slice(); if (loose) { if (random() < .25) l.push(l.shift()); for (let i = l.length - 1; i > 1; i--) { const j = 1 + floor(random() * i), x = l[i]; l[i] = l[j]; l[j] = x; } } let c = base + pc(l[0] - base); const o = [c]; for (let i = 1; i < n; i++) { const q = l[i % l.length]; c = q + 1200 * ceil((c + (i === 1 ? 480 : 240) - q) / 1200); o.push(c); } return o; };

  /* ---------- things worked out once and kept: struck notes, footsteps, hiss. A little at a time, so nothing ever waits for them ---------- */
  const kept = {}, jobs = [];
  const make = (key, gen) => { let s = kept[key]; if (!s) { s = kept[key] = { buf: null, gen: gen() }; jobs.push(s); } return s; };
  const step = s => { const r = s.gen.next(); if (r.done) { s.buf = r.value; s.gen = null; const i = jobs.indexOf(s); if (i >= 0) jobs.splice(i, 1); } };
  const now_ = s => { while (!s.buf) step(s); return s.buf; };
  const work = ms => { const t = performance.now(); while (jobs.length && performance.now() - t < ms) step(jobs[0]); };
  const buffer = (chans, rate = SR) => { const b = new AudioBuffer({ length: chans[0].length, sampleRate: rate, numberOfChannels: chans.length }); chans.forEach((d, i) => b.copyToChannel(d, i)); return b; };

  /* struck and plucked things, as the handful of ways each can ring: [ratio, strength, seconds to fade by 60 dB]. fixed: [hertz, strength, seconds] does not follow the note */
  const MAKE = {
    felt: { lo: -2100, hi: 3300, gap: 450, v: .62, m: f => { const m = [], T = 8.5 * (110/f) ** .42; for (let n = 1; n < 20; n++) { const r = n * sqrt(1 + .0003*n*n); if (f*r > 8000) break; const a = (.12 + abs(sin(n*PI*.127))) / n ** .8 * exp(-f*r/1750), t = T / (1 + .33*(n-1)); m.push([r*1.0003, a*.55, t], [r*.9997, a*.75, t*.4]); } return m; }, fixed: [[84, .10, .16], [131, .08, .12], [212, .05, .09]], len: f => 6.5 * (110/f) ** .36 },
    prep: { lo: -2100, hi: 2400, gap: 450, v: .60, m: f => { const m = [], T = 2.4 * (110/f) ** .4; for (let n = 1; n < 12; n++) { if (f*n > 7000) break; m.push([n, .8 / n ** 1.15 * exp(-f*n/1500), T / (1 + .5*(n-1))]); } return m.concat([[2.41, .16, T*.35], [3.73, .11, T*.45], [5.19, .07, T*.3], [6.83, .04, T*.2]]); }, fixed: [[96, .2, .12], [174, .16, .1], [331, .08, .06]], buzz: .2, len: f => 2.6 * (110/f) ** .3 },
    pluck: { lo: -1200, hi: 2400, gap: 450, v: .60, m: f => { const m = [], T = 4.2 * (196/f) ** .4; for (let n = 1; n < 28; n++) { if (f*n > 7500) break; const a = abs(sin(n*PI*.21)) / n ** .75 * exp(-f*n/3000), t = T / (1 + .17*(n-1)); m.push([n, a, t]); if (n > 4) m.push([n, -a*.85, .16]); } return m; }, fixed: [[118, .12, .14], [205, .1, .1], [390, .05, .05]], len: f => 3.6 * (196/f) ** .3 },
    bell: { lo: 1200, hi: 4000, gap: 550, v: .50, m: () => [[.5, .16, 2.6], [1, 1, 2.3], [11/9, .22, 1.7], [1.5, .14, 1.3], [2, .42, 1.2], [2.74, .12, .7], [3.76, .08, .4]], len: () => 2.4 },
    ping: { lo: 1200, hi: 4200, gap: 550, v: .46, m: () => [[1, 1, 2.6], [1.0012, .4, 2.1], [2.32, .2, 1.1], [4.25, .09, .45], [6.63, .04, .2]], len: () => 2.7 },
    wood: { lo: -700, hi: 2900, gap: 500, v: .60, m: f => { const T = 1.0 * (220/f) ** .5; return [[1, 1, T], [3.97, .2, T*.28], [9.3, .05, .06]]; }, fixed: [[128, .16, .07], [287, .1, .05]], len: f => 1.1 * (220/f) ** .4 },
    stone: { lo: -900, hi: 2600, gap: 550, v: .58, m: f => { const T = 1.9 * (220/f) ** .4; return [[1, 1, T], [1.004, .3, T*.8], [2.756, .34, T*.5], [5.404, .14, T*.22], [8.93, .05, .1]]; }, fixed: [[143, .14, .06], [720, .05, .03]], len: f => 2 * (220/f) ** .3 },
    toy: { lo: 700, hi: 3200, gap: 550, v: .40, m: () => [[1, .9, .9], [1.006, .3, .7], [2.01, .3, .5], [3.03, .16, .3], [6.27, .14, .2]], fixed: [[226, .3, .05], [640, .16, .03]], len: () => 1 },
    box: { lo: 1200, hi: 4000, gap: 550, v: .44, m: () => [[1, 1, 2.6], [2, .10, 1.2], [3, .05, .7], [6.27, .10, .3]], fixed: [[1650, .03, .02]], len: () => 2.6 },
  };
  const sample = (kind, c) => {
    const K = MAKE[kind], i = clamp(round((c - K.lo) / K.gap), 0, floor((K.hi - K.lo) / K.gap)), c0 = K.lo + i * K.gap, s = make(kind + i, function* () {
      const f = hz(c0), n = floor(K.len(f) * SR), d = new Float32Array(n);
      for (const [w0, a, T] of [...K.m(f).map(m => [m[0] * f, m[1], m[2]]), ...(K.fixed || [])]) {
        if (w0 > 12000) continue; const w = TAU * w0 / SR, k = .001 ** (1 / (T * SR)), cr = cos(w) * k, ci = sin(w) * k, m = min(n, floor(T * 1.7 * SR)); let x = a, y = 0;
        for (let j = 0; j < m; j++) { d[j] += y; const q = x * cr - y * ci; y = x * ci + y * cr; x = q; } yield;
      }
      if (K.buzz) { const w = TAU * f / SR, m = min(n, floor(.5 * SR)); let l = 0; for (let j = 0; j < m; j++) { l += ((random()*2-1) * max(0, sin(w*j) - .5) - l) * .35; d[j] += l * K.buzz * exp(-j / (.11 * SR)) * 3 * min(1, j / 200); } }     // a loose screw against the string
      let e = 0, p = 0; const m = min(n, floor(.4 * SR)); for (let j = 0; j < m; j++) { e += d[j] * d[j]; p = max(p, abs(d[j])); } const g = min(.19 / sqrt(e / m), .95 / p), soft = floor(.0016 * SR), tail = floor(n * .82);
      for (let j = 0; j < n; j++) d[j] *= g * (j < soft ? .5 - .5 * cos(PI * j / soft) : 1) * (j > tail ? .5 + .5 * cos(PI * (j - tail) / (n - tail)) : 1);
      return buffer([d]);
    }); s.c = c0; return s;
  };

  /* hiss of several kinds. 'pink' is the raw material of sea, wind and breath; 'slow' is a wandering line used to make other things wander */
  const hiss = kind => make('hiss-' + kind, function* () {
    const slow = kind === 'slow', rate = slow ? 8000 : SR, n = floor((slow ? 23 : 11) * rate), over = floor(rate * .7), out = [];
    for (let c = 0; c < 2; c++) {
      const d = new Float32Array(n + over); let a = 0, b = 0, e = 0, f = 0, p = 0;
      if (slow) { let from = 0, to = 0, left = 0, len = 1; for (let i = 0; i < d.length; i++) { if (left <= 0) { from = to; to = random() * 2 - 1; len = left = floor(rnd(.18, .9) * rate); } const t = 1 - left-- / len; d[i] = from + (to - from) * t * t * (3 - 2*t); } }
      else for (let i = 0; i < d.length; i++) { const w = random() * 2 - 1; a = .99765*a + w*.0990460; b = .96300*b + w*.2965164; e = .57000*e + w*1.0526913; d[i] = (a + b + e + w*.1848) * .17; if ((i & 65535) === 65535) yield; }
      for (let i = 0; i < over; i++) { const t = i / over; d[i] = d[i] * (slow ? t : sqrt(t)) + d[n + i] * (slow ? 1 - t : sqrt(1 - t)); } out.push(d.slice(0, n)); yield;
    }
    return buffer(out, rate);
  });

  /* the room everything rings in: about four seconds, darker as it goes. It has to be made at the machine's own rate */
  const hall = rate => make('hall' + rate, function* () {
    const n = floor(4.4 * rate), out = []; for (let c = 0; c < 2; c++) { const d = new Float32Array(n), pre = floor((.021 + c*.004) * rate); let l = 0, l2 = 0; for (let i = pre; i < n; i++) { const t = (i - pre) / rate, k = .06 + .55 * exp(-t * 1.5); l += ((random()*2-1) - l) * k; l2 += (l - l2) * min(1, k * 1.6); d[i] = l2 * exp(-t * 1.75) * (1 - exp(-t * 26)) / sqrt(k) * min(1, (n - i) / 9000); } for (const [ms, g] of [[31, .5], [47, .4], [68, .34], [89, .26], [121, .2]]) d[floor((ms + c * 5.3) * rate / 1000)] += g * .55 * (c ^ (ms & 1) ? 1 : -1); out.push(d); yield; }
    return buffer(out, rate);
  });

  /* crickets, in two keys that agree with the music. loops */
  const cricket = i => make('cricket' + i, function* () {
    const n = floor([7.3, 9.1][i] * SR), d = new Float32Array(n), f0 = [hz(702 + 4800), hz(969 + 4800)][i], gap = [.62, .87][i], k = floor(n / SR / gap);
    for (let q = 0; q < k; q++) { if (random() < .12) continue; const t0 = q * n / SR / k + rnd(0, .05), f = f0 * rnd(.997, 1.003), a = rnd(.5, 1); for (let p = 0; p < 3 + i; p++) { const s = floor((t0 + p * .036) * SR), m = floor(.022 * SR); for (let j = 0; j < m && s + j < n; j++) d[s + j] += a * sin(TAU * f * j / SR) * sin(PI * j / m) ** 2 * (.6 + .2 * p); } } yield;
    return buffer([d]);
  });

  /* feet, and other small handfuls of noise: many tiny knocks through a few resonances. hits per second, how it dies, [hertz, seconds, strength], hiss [low, high, strength, attack, fade], thud [hertz, seconds, strength] */
  const GRAIN = {
    grass: { len: .26, hits: 160, die: .07, res: [[2600, .004, .5], [4300, .003, .3]], air: [1100, 4600, 1, .03, .07], thud: [104, .045, .20] },
    dirt: { len: .20, hits: 420, die: .035, res: [[900, .005, .8], [2100, .003, .6]], air: [700, 2600, .6, .006, .035], thud: [112, .04, .30] },
    sand: { len: .28, hits: 1500, die: .07, res: [[1150, .003, .7], [2300, .002, .45]], air: [500, 2300, .8, .035, .07], thud: [90, .05, .16] },
    snow: { len: .30, hits: 260, die: .09, res: [[780, .010, .8], [1450, .007, .7], [2400, .003, .3]], air: [800, 2800, .5, .03, .08], thud: [96, .05, .18], creak: 74 },
    ice: { len: .34, hits: 90, die: .05, res: [[1720, .030, .5], [2870, .022, .35], [4300, .012, .12]], air: [2000, 5200, .25, .004, .05], thud: [150, .03, .16] },
    stone: { len: .18, hits: 90, die: .025, res: [[640, .014, .8], [1420, .009, .8], [2500, .005, .4]], air: [1100, 3800, .5, .005, .04], thud: [150, .03, .22] },
    wood: { len: .30, hits: 24, die: .012, res: [[176, .07, .9], [297, .055, 1.0], [530, .03, .9], [1080, .012, .7]], air: [800, 2600, .22, .004, .03], thud: [104, .05, .30] },
    leaves: { len: .34, hits: 130, die: .10, res: [[2700, .003, .8], [4200, .002, .5], [1500, .004, .6]], air: [1300, 4600, .8, .04, .09], thud: [98, .05, .14] },
    water: { len: .42, hits: 0, die: .1, res: [[600, .01, .1]], air: [420, 1900, 1, .03, .11], thud: [108, .05, .16], drops: 6 },
    cloth: { len: .30, hits: 300, die: .09, res: [[700, .004, .5], [1500, .003, .4]], air: [380, 2400, .9, .02, .10], thud: [60, .02, 0] },
    paper: { len: .36, hits: 420, die: .12, res: [[2100, .003, .5], [3500, .002, .4]], air: [1300, 4800, .8, .07, .10], thud: [150, .02, .06] },
    seeds: { len: .42, hits: 70, die: .16, res: [[1900, .006, .8], [3000, .005, .5]], air: [1800, 4600, .06, .02, .1], thud: [90, .02, 0] },
    crackle: { len: .12, hits: 90, die: .02, res: [[1100, .006, .8], [2300, .004, .5]], air: [700, 3000, .3, .003, .02], thud: [120, .02, .1] },
  };
  const grain = (kind, i) => make('grain-' + kind + i, function* () {
    const K = GRAIN[kind], n = floor(K.len * SR), d = new Float32Array(n), x = new Float32Array(n);
    for (let t = 0; K.hits && t < K.len; t += -Math.log(1 - random()) / (K.hits * exp(-t / K.die / 1.4) + 1)) { const p = floor(t * SR); if (p < n) x[p] += (random() < .5 ? -1 : 1) * random() ** 2 * exp(-t / K.die) * (K.creak ? .3 + .7 * max(0, sin(TAU * K.creak * t * (1 + t))) : 1); } x[0] += K.hits ? .5 : 0;
    for (const [f0, T, a] of K.res) { const f = f0 * rnd(.9, 1.1), r = .001 ** (1 / (T * 4 * SR)), c1 = 2 * r * cos(TAU * f / SR), c2 = -r * r; let y1 = 0, y2 = 0; for (let j = 0; j < n; j++) { const y = x[j] + c1 * y1 + c2 * y2; d[j] += y * a * .4; y2 = y1; y1 = y; } } yield;
    { const [lo, hi, a, at, die] = K.air, kl = 1 - exp(-TAU * hi / SR), kh = 1 - exp(-TAU * lo / SR); let l = 0, l2 = 0, h = 0; for (let j = 0; j < n; j++) { const t = j / SR; l += (random()*2-1 - l) * kl; l2 += (l - l2) * kl; h += (l2 - h) * kh; d[j] += (l2 - h) * a * min(1, t / at) ** 1.5 * exp(-max(0, t - at) / die); } }
    { const [f, T, a] = K.thud; for (let j = 0, ph = 0; j < n; j++) { const t = j / SR; ph += TAU * f * (1 + .7 * exp(-t / .012)) / SR; d[j] += sin(ph) * a * exp(-t / T) * min(1, t / .004); } }
    for (let q = 0; q < (K.drops || 0); q++) { const s = floor(rnd(.02, .3) * SR), f = rnd(420, 1300), a = rnd(.1, .4); for (let j = 0, ph = 0; j < .06 * SR && s + j < n; j++) { const t = j / SR; ph += TAU * f * (1 + 9 * t) / SR; d[s + j] += a * sin(ph) * exp(-t / .013) * min(1, t / .002); } }
    let p = 0, l = 0; for (let j = 0; j < n; j++) { l += (d[j] - l) * .62; d[j] = l * min(1, j / 40) * min(1, (n - j) / 900); p = max(p, abs(d[j])); } for (let j = 0; j < n; j++) d[j] *= .9 / p;
    return buffer([d]);
  });

  /* ---------- voices ----------
     c: usual pitch (cents above D3). r: how far it wanders, in steps of the scale. w: kind of throat. fs: size of the mouth (big number, small person).
     br: breath. a, z: how quickly a syllable opens and shuts. n: how long it lasts. gap: least time between syllables. v: loudness */
  const VO = {
    watchet: { c: 1500, r: 3.2, w: 'reed', fs: 1.30, br: .05, a: .008, z: .030, n: .050, gap: .098, v: 0.41, up: 1 },
    bice: { c: 500, r: 1.6, w: 'soft', fs: 1.05, br: .07, a: .016, z: .050, n: .085, gap: .135, v: 0.57 },
    plunket: { c: -300, r: .9, w: 'chest', fs: .90, br: .04, a: .012, z: .040, n: .075, gap: .150, v: 0.77, nose: 1 },
    perse: { c: 204, r: 1.1, w: 'soft', fs: .94, br: .30, a: .010, z: .034, n: .060, gap: .120, v: 0.62 },
    zaffre: { c: 702, r: 1.8, w: 'chest', fs: 1.12, br: .06, a: .012, z: .050, n: .085, gap: .135, v: 0.41 },
    smalt: { c: 2169, r: 1.7, w: 'glass', fs: 1.45, br: .02, a: .010, z: .110, n: .040, gap: .160, v: 0.15, miss: .1, wet: .5 },
    bent: { c: 347, r: 2.2, w: 'reed', fs: .92, br: .05, a: .014, z: .060, n: .090, gap: .150, v: 0.50, scoop: -170 },
    satin: { c: 2604, r: 5, w: 'hum', fs: 1.6, br: .10, a: .005, z: .018, n: .030, gap: .076, v: 0.18, chirp: 520 },
    tuesday: { c: -498, r: .8, w: 'reed', fs: .80, br: .16, a: .020, z: .060, n: .100, gap: .200, v: 0.47, rough: 23 },
    folk: { c: 702, r: 1.6, w: 'soft', fs: 1.0, br: .08, a: .012, z: .040, n: .070, gap: .125, v: 0.49 },
    near: { c: 1088, r: 1.4, w: 'soft', fs: 1.1, br: .05, a: .012, z: .05, n: .080, gap: .130, v: 0.37 },
    nothing: { c: 702, r: 1.5, w: 'hum', fs: 1.0, br: 1.5, a: .050, z: .130, n: .120, gap: .190, v: 0.39, mute: .10, wet: 1 },
    overseas: { c: -1194, r: .7, w: 'chest', fs: .62, br: .05, a: .030, z: .100, n: .150, gap: .230, v: 0.68, wet: .5 },
    vat: { c: -214, r: 1.4, w: 'chest', fs: .80, br: .05, a: .014, z: .055, n: .085, gap: .140, v: 0.54, scoop: 150 },
    slant: { c: 969, r: 2.4, w: 'reed', fs: 1.18, br: .06, a: .012, z: .060, n: .070, gap: .120, v: 0.44, twin: 9, wander: 1, wet: .3 },
    metres: { c: 1404, r: 2.0, w: 'hum', fs: 1.1, br: .10, a: .010, z: .060, n: .060, gap: .130, v: 0.32, twin: 14, drop: 1, wet: .55 },
    mistook: { c: 883, r: 4.2, w: 'reed', fs: 1.05, br: .06, a: .007, z: .030, n: .060, gap: .105, v: 0.46, crack: .2 },
    hour: { c: -204, r: 1.3, w: 'bowed', fs: .84, br: .10, a: .045, z: .120, n: .140, gap: .190, v: 0.53, fall: -110, wet: .5 },
    once: { c: 1902, r: 1.5, w: 'hum', fs: .9, br: .12, a: .030, z: .100, n: .090, gap: .165, v: 0.23, wet: .6, scoop: -60 },
    blue: { c: 702, r: 0, w: 'hum', fs: .95, br: .34, a: .050, z: .170, n: .130, gap: .150, v: 0.68, tune: 1, wet: .9 },
  };
  const GOD = ['nothing', 'overseas', 'vat', 'slant', 'metres', 'mistook', 'hour', 'once'];
  const THROAT = { reed: [1, .12, .62, .10, .34, .06, .2, .03, .12, .02, .06], soft: [1, .5, .24, .12, .07, .04, .02], chest: [.9, 1, .72, .5, .4, .3, .22, .16, .11, .08, .05, .03], glass: [1, .05, .22, .02, .05], hum: [1, .22, .07, .02], bowed: [1, .7, .52, .42, .3, .26, .18, .13, .1, .07, .05, .03] };
  const MOUTH = { a: [730, 1090, 2440], e: [500, 1750, 2450], i: [330, 2050, 2800], o: [540, 860, 2350], u: [340, 800, 2200], y: [340, 1900, 2650] };

  /* ---------- what each part of the world plays ----------
     ch: chords. lead, pad, low, top: instruments. w: how often [fragment, chord, high notes, low note, the blue note, pattern, the whole theme]. rest: seconds of nothing afterwards. b: length of a beat */
  const PAL = {
    meadow: { ch: ['empty', 'four', 'low', 'seven'], lead: ['felt', 'felt', 'glass'], pad: 'glass', low: 'felt', top: 'ping', w: [4, 3, 2, 2, 1, 0, .7], rest: [8, 20], b: 1.1 },
    village: { ch: ['four', 'three', 'seven', 'empty'], lead: ['felt', 'prep', 'wood'], pad: 'glass', low: 'prep', top: 'box', w: [3, 2, 1, 2, 1, 4, .7], rest: [6, 15], b: .92 },
    shore: { ch: ['seven', 'empty', 'four'], lead: ['glass', 'felt'], pad: 'breath', low: 'felt', top: 'ping', w: [3, 3, 2, 1, 1, 0, .6], rest: [10, 24], b: 1.25 },
    lake: { ch: ['empty', 'empty', 'flat'], lead: ['glass', 'felt'], pad: 'glass', low: 'bow', top: 'ping', w: [3, 4, 1, 1, 3, 0, .6], rest: [6, 14], b: 1.2 },
    sky: { ch: ['two', 'seven', 'low'], lead: ['glass', 'breath'], pad: 'breath', low: 'glass', top: 'ping', w: [4, 4, 3, 0, 1, 0, .9], rest: [7, 18], b: 1.45, up: 1200, base: 0 },
    deep: { ch: ['empty', 'flat', 'six'], lead: ['felt', 'felt', 'bell'], pad: 'bow', low: 'bow', top: 'ping', w: [3, 4, 1, 3, 2, 0, .4], rest: [6, 16], b: 1.7, up: -1200 },
    ice: { ch: ['low', 'two', 'empty'], lead: ['ping', 'glass'], pad: 'glass', low: 'bow', top: 'ping', w: [3, 3, 4, 1, 1, 0, .5], rest: [11, 26], b: 1.5, up: 1200, base: -200 },
    slant: { ch: ['flat', 'empty', 'six'], lead: ['wood', 'box'], pad: 'glass', low: 'prep', top: 'wood', w: [5, 1, 1, 1, 1, 2, .5], rest: [7, 16], b: .8, canon: 1 },
    vat: { ch: ['four', 'empty', 'low'], lead: ['wood', 'felt'], pad: 'bow', low: 'prep', top: 'wood', w: [2, 1, 1, 1, 1, 6, .5], rest: [6, 14], b: .84 },
    mountain: { ch: ['six', 'low', 'three'], lead: ['bow', 'stone'], pad: 'bow', low: 'bow', top: 'stone', w: [3, 4, 1, 3, 1, 0, .6], rest: [10, 24], b: 1.4 },
    slip: { ch: ['five', 'flat', 'four'], lead: ['toy', 'prep'], pad: 'glass', low: 'prep', top: 'toy', w: [5, 1, 2, 2, 1, 2, .4], rest: [5, 13], b: .74, wrong: .3 },
    perse: { ch: ['two', 'low', 'three'], lead: ['box', 'felt'], pad: 'glass', low: 'felt', top: 'box', w: [3, 2, 2, 1, 1, 2, .5], rest: [8, 18], b: 1 },
    kiln: { ch: ['four', 'three', 'empty'], lead: ['ping', 'felt'], pad: 'bow', low: 'prep', top: 'ping', w: [3, 3, 2, 2, 1, 1, .5], rest: [7, 16], b: 1 },
    hour: { ch: ['flat', 'empty', 'six', 'low'], lead: ['bow', 'glass'], pad: 'bow', low: 'felt', top: 'ping', w: [4, 3, 0, 2, 3, 0, 2], rest: [4, 10], b: 1.3 },
    once: { ch: ['empty', 'seven'], lead: ['box'], pad: 'glass', low: 'glass', top: 'box', w: [4, 2, 3, 0, 1, 1, 1.5], rest: [4, 10], b: 1.2, up: 1200, base: 0 },
    nothing: { ch: ['two', 'low'], lead: ['breath'], pad: 'breath', low: 'breath', top: 'glass', w: [3, 3, 1, 0, 1, 0, .8], rest: [8, 18], b: 1.8, up: 1200, base: 0 },
    title: { ch: ['empty', 'low'], lead: ['felt'], pad: 'glass', low: 'felt', top: 'ping', w: [1, 1, 1, 1, 0, 0, 5], rest: [5, 9], b: 1.25 },
    blue: { ch: ['empty'], lead: ['glass'], pad: 'glass', low: 'glass', top: 'glass', w: [0, 0, 0, 0, 0, 0, 0], rest: [7, 12], b: 2 },
    home: { ch: ['home', 'four', 'homely', 'five'], lead: ['felt', 'pluck', 'glass'], pad: 'glass', low: 'felt', top: 'bell', w: [4, 3, 2, 2, 0, 4, .7], rest: [2.5, 6], b: 1.1 },
  };
  const OF = { nothing: 'nothing', overseas: 'mountain', vat: 'vat', slant: 'slant', metres: 'deep', mistook: 'slip', hour: 'hour', once: 'once' };       // whose music is whose

  /* the loudness curve at the very end: straight up to about -10 dB, then it bends, and never passes -6 */
  const KNEE = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = i / 2048 - 1, a = abs(x); KNEE[i] = a < .3 ? x : Math.sign(x) * (.3 + .2 * Math.tanh((a - .3) / .2)); }
  const MAKEUP = .615;                                                               // undoes the boost browsers build into their compressors (measured)

  /* ==================================================================================================================
     Everything that needs an audio context, so that it can be built on a real one or on an offline one for measuring. */
  A.rig = ctx => {
    const G = { ctx, live: 0, log: null }, now = () => ctx.currentTime;
    const to = (n, d) => { if (d) n.connect(d); return n; };
    const gain = (v, d) => { const g = ctx.createGain(); g.gain.value = v; return to(g, d); };
    const filt = (type, f, q, d) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return to(b, d); };
    const pan = (p, d) => { if (!ctx.createStereoPanner) return gain(1, d); const s = ctx.createStereoPanner(); s.pan.value = clamp(p, -1, 1); return to(s, d); };
    const loop = (b, d, at = 0, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = now_(b); s.loop = true; s.playbackRate.value = rate; to(s, d); s.start(0, at); return s; };
    /* a knob: only bothers the browser when the value has really moved */
    const knob = (p, tau) => { let was = p.value; return v => { if (abs(v - was) > max(3e-4, abs(was) * .02) || (v === 0 && was !== 0)) { was = v; p.setTargetAtTime(v, now(), tau); } }; };
    const forget = (src, l) => { G.live++; src.onended = () => { G.live--; src.disconnect(); for (const n of l) n.disconnect(); }; };

    /* the desk */
    const clip = ctx.createWaveShaper(); clip.curve = KNEE; clip.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 10; comp.attack.value = .004; comp.release.value = .25; comp.connect(gain(MAKEUP, clip));
    const all = gain(0, filt('highpass', 28, -3, gain(1.4, comp))); G.vol = knob(all.gain, .25);
    const room = ctx.createConvolver(); room.buffer = now_(hall(ctx.sampleRate)); room.connect(gain(.55, all)); const send = filt('highpass', 190, -3, filt('lowpass', 5200, -3, room));
    const bus = (v, wet) => { const duck = gain(v, all), lp = filt('lowpass', 18000, -3, duck); if (wet) to(duck, gain(wet, send)); return { in: lp, lp: knob(lp.frequency, .25), vol: knob(duck.gain, .5), v }; };
    const world = bus(1, .10), fx = bus(1, .16), talk = bus(1, .10), music = bus(1, .55), far = gain(.8, send); G.bus = { world, fx, talk, music }; G.all = all;

    const waves = {}, wave = k => waves[k] || (waves[k] = ctx.createPeriodicWave(new Float32Array(THROAT[k].length + 1), Float32Array.from([0, ...THROAT[k]])));
    THROAT.bowlglass = [1, .10, .035, .012]; THROAT.lowglass = [1, .34, .17, .08, .04, .02]; THROAT.sine = [1];
    const shake = (f, d) => { const o = ctx.createOscillator(), g = gain(d); o.frequency.value = f; o.connect(g); o.start(); return g; }, sway = shake(4.3, .10), vib = shake(5.1, 7);

    /* ---------- instruments: (cents, start, length, strength, options) ----------
       options: pan, bus, wet (extra, straight to the room), bend: [[after, cents, how slowly], ...] */
    const bends = (p, f, t, l) => { if (l) for (const [dt, c, tau] of l) p.setTargetAtTime(f * 2 ** (c / 1200), t + dt, tau); };
    const I = G.play = {};
    for (const k in MAKE) I[k] = (c, t, d, v, o = {}) => {
      const s = sample(k, c), K = MAKE[k], src = ctx.createBufferSource(), rate = 2 ** ((c - s.c) / 1200), life = K.len(hz(s.c)) / rate; src.buffer = now_(s); src.playbackRate.value = rate; bends(src.playbackRate, rate, t, o.bend);
      const p = pan(o.pan || 0, o.bus || music.in), g = gain(v * K.v, p), lp = filt('lowpass', min(15000, 700 + hz(c) * (1.6 + 9 * v)), -3, g), l = [p, g, lp]; to(src, lp); if (o.wet) l.push(to(g, gain(o.wet, far)));
      src.start(t); let end = life; if (d && d < life) { g.gain.setTargetAtTime(0, t + d, .16); end = min(life, d + 1.4); } src.stop(t + end + .02); forget(src, l); return t + end;
    };
    /* bowed glass: hardly a sound at all, then there, then gone */
    I.glass = (c, t, d, v, o = {}) => {
      const f = hz(c), a = o.a || .7, r = o.r || 1.1, p = pan(o.pan || 0, o.bus || music.in), e = gain(0, p), tr = gain(1, e), q = ctx.createOscillator(), q2 = ctx.createOscillator(), g2 = gain(.45, tr); sway.connect(tr.gain);
      q.setPeriodicWave(wave(f < 200 ? 'lowglass' : 'bowlglass')); q2.setPeriodicWave(wave('sine')); q.frequency.value = f; const df = .42 * min(1.2, f / 330); q2.frequency.value = f + df; bends(q.frequency, f, t, o.bend); bends(q2.frequency, f + df, t, o.bend); to(q, tr); to(q2, g2);
      e.gain.setTargetAtTime(v * .125, t, a); e.gain.setTargetAtTime(0, t + d, r); const end = t + d + r * 7.5; q.start(t); q2.start(t); q.stop(end); q2.stop(end); forget(q, [p, e, tr, g2, q2]); q2.onended = null; const off = q.onended; q.onended = () => { sway.disconnect(tr.gain); off(); }; return end;
    };
    /* a low bowed string, some way off */
    I.bow = (c, t, d, v, o = {}) => {
      const f = hz(c), a = o.a || .8, r = o.r || .9, p = pan(o.pan || 0, o.bus || music.in), e = gain(0, p), lp = filt('lowpass', 260 + f, 1, e), body = filt('peaking', 270, 1.4, lp), q = ctx.createOscillator(), q2 = ctx.createOscillator(); body.gain.value = 5;
      q.setPeriodicWave(wave('bowed')); q2.setPeriodicWave(wave('bowed')); q.frequency.value = f; q2.frequency.value = f - .22; bends(q.frequency, f, t, o.bend); bends(q2.frequency, f - .22, t, o.bend); vib.connect(q.detune); to(q, body); const second = gain(.42, body); to(q2, second);
      lp.frequency.setTargetAtTime(420 + f * 2.6, t, a * 1.6); lp.frequency.setTargetAtTime(240 + f, t + d, r); e.gain.setTargetAtTime(v * .105, t, a); e.gain.setTargetAtTime(0, t + d, r); const end = t + d + r * 7.5; q.start(t); q2.start(t); q.stop(end); q2.stop(end);
      forget(q, [p, e, lp, body, q2, second]); const off = q.onended; q.onended = () => { vib.disconnect(q.detune); off(); }; return end;
    };
    /* wind that has found a note */
    I.breath = (c, t, d, v, o = {}) => {
      const f = hz(c), a = o.a || .9, r = o.r || 1, p = pan(o.pan || 0, o.bus || music.in), e = gain(0, p), n = ctx.createBufferSource(), b1 = filt('bandpass', f, 55, e), h = gain(.5, e), b2 = filt('bandpass', f * 2, 60, h), q = ctx.createOscillator(), s = gain(.022, e); n.buffer = now_(hiss('pink')); n.loop = true; bends(b1.frequency, f, t, o.bend); bends(b2.frequency, f * 2, t, o.bend); bends(q.frequency, f, t, o.bend);
      const lift = gain(9 * (440 / f) ** -.35); to(n, lift); to(lift, b1); to(lift, b2); q.frequency.value = f; to(q, s); e.gain.setTargetAtTime(v * .26, t, a); e.gain.setTargetAtTime(0, t + d, r); const end = t + d + r * 7.5; n.start(t, rnd(0, 9)); n.stop(end); q.start(t); q.stop(end); forget(n, [p, e, b1, h, b2, q, s, lift]); return end;
    };

    /* smaller building blocks, for noises */
    const puff = (t, o) => {                                                        // a burst of air through one moving filter
      const n = ctx.createBufferSource(), p = pan(o.pan || 0, o.bus || fx.in), e = gain(0, p), f = filt(o.type || 'bandpass', o.f, o.q === undefined ? .9 : o.q, e); n.buffer = now_(hiss('pink')); n.loop = true; to(n, f); const a = o.a || .01, d = o.d || .1;
      if (o.f2) f.frequency.setTargetAtTime(o.f2, t, o.s || (a + d) * .5); e.gain.setTargetAtTime(o.v, t, a * .5); e.gain.setTargetAtTime(0, t + a, d * .5); const end = t + a + d * 4.5; n.start(t, rnd(0, 9)); n.stop(end); forget(n, [p, e, f]);
    };
    const tone = (t, o) => {                                                        // one simple note that may slide
      const q = ctx.createOscillator(), p = pan(o.pan || 0, o.bus || fx.in), e = gain(0, p), a = o.a || .008, d = o.d || .15, l = [p, e]; q.setPeriodicWave(wave(o.w || 'sine')); q.frequency.value = o.f; to(q, e); if (o.f2) q.frequency.setTargetAtTime(o.f2, t + (o.at || 0), o.s || d * .4); if (o.wet) l.push(to(e, gain(o.wet, far)));
      e.gain.setTargetAtTime(o.v, t, a * .5); e.gain.setTargetAtTime(0, t + a, d * .4); const end = t + a + d * 3.4; q.start(t); q.stop(end); forget(q, l);
    };
    let turn_ = 0; const bit = (kind, t, v, o = {}) => {                            // one of four small handfuls of noise, never the same twice running
      turn_ = (turn_ + 1 + floor(random() * 2)) % 4; const s = ctx.createBufferSource(), p = pan(o.pan || 0, o.bus || fx.in), g = gain(v, p), l = [p, g]; s.buffer = now_(grain(kind, turn_)); s.playbackRate.value = (o.rate || 1) * rnd(.92, 1.08); if (o.lp) { const f = filt('lowpass', o.lp, -3, g); l.push(f); to(s, f); } else to(s, g); if (o.wet) l.push(to(g, gain(o.wet, far))); s.start(t); forget(s, l);
    };
    const drip = (t, c, v, p = 0, wet = .6) => { const f = hz(c); tone(t, { f: f * .82, f2: f * 1.02, s: .018, a: .003, d: .09, v, pan: p, wet }); tone(t + .012, { f: f * 2.1, f2: f * 2.6, s: .02, a: .002, d: .03, v: v * .2, pan: p }); };

    /* ---------- the world that never stops: sea, wind, insects, fire, the weight of water ---------- */
    const pink = [0, 1, 2].map(i => { const g = gain(1); loop(hiss('pink'), g, i * 3.7, [1, .93, 1.05][i]); return g; }), slow = gain(1); loop(hiss('slow'), slow, 2);
    const sea = gain(0, world.in), seaK = knob(sea.gain, .8);
    const breakers = [0, 1].map(i => { const p = pan(0, sea), g = () => gain(0, p), lo = g(), mid = g(), hi = g(), bp = filt('bandpass', 520, .5, mid), top = filt('lowpass', 5200, -3, hi); to(pink[i], filt('lowpass', 170, -3, lo)); to(pink[i], bp); to(pink[i], filt('highpass', 1500, -3, top)); return { p, lo, mid, hi, bp, top }; });
    to(pink[2], filt('lowpass', 420, -3, gain(.22, sea)));
    const SET = [.34, .46, .72, 1, .9, .58, .40, .28]; let nextWave = .2, waveN = 0;
    const wash = t => {                                                             // one wave: it gathers, falls over, and is sorry about it for some time
      const w = breakers[waveN & 1], s = SET[waveN++ % 8] * rnd(.85, 1.12), T = (p, v, at, tau) => p.setTargetAtTime(v, t + at, tau), f = rnd(.85, 1.2), h = rnd(1.5, 2.2), k = rnd(.8, 1.4);      // h: when it breaks. k: how untidily
      T(w.p.pan, rnd(-.55, .55), 0, 1.2); T(w.lo.gain, s * .9, 0, 1.0); T(w.lo.gain, 0, h + 1, 1.2); T(w.bp.frequency, 360, 0, .25); T(w.bp.frequency, 1150 * f, h - .3, .5); T(w.bp.frequency, 480, h + 1.1, 1.3); T(w.top.frequency, 4200, 0, .3); T(w.top.frequency, 7000, h, .4); T(w.top.frequency, 2600, h + 1.4, 1.6);
      T(w.mid.gain, s * .2, .4, .7); T(w.mid.gain, s, h - .25, .34 * k); T(w.mid.gain, s * .42, h + .8, .6); T(w.mid.gain, 0, h + 1.9, 1.2); T(w.hi.gain, s * .16, h - .5, .4); T(w.hi.gain, s * .55, h, .30 * k); T(w.hi.gain, s * .34, h + .9, .7); T(w.hi.gain, 0, h + 2.2, 1.7); nextWave = t + rnd(6.2, 9) - s;
    };
    const gust = gain(1), wander = gain(.7, gust.gain); to(slow, wander); to(gust, world.in);
    const wLow = gain(0, gust), wMid = gain(0, gust), wHi = gain(0, gust), wSing = gain(0, gust), wFlap = gain(0, world.in), beat = gain(.5, wFlap);
    const lowF = filt('lowpass', 150, 1, wLow), midF = filt('bandpass', 300, .8, wMid), s1 = filt('bandpass', 440, 32, wSing), s2 = filt('bandpass', 660, 36, wSing), wag = ctx.createOscillator(), wagG = gain(.42, beat.gain); wag.type = 'sine'; wag.frequency.value = 9; to(wag, wagG); wag.start();
    to(pink[0], lowF); to(pink[1], midF); to(pink[2], filt('highpass', 2300, -3, filt('lowpass', 6000, -3, wHi))); to(pink[1], s1); to(pink[0], s2); to(pink[2], filt('bandpass', 820, .8, beat));
    const K = { wLow: knob(wLow.gain, .3), wMid: knob(wMid.gain, .14), wHi: knob(wHi.gain, .16), sing: knob(wSing.gain, .5), flap: knob(wFlap.gain, .12), wag: knob(wag.frequency, .2), midF: knob(midF.frequency, .14), lowF: knob(lowF.frequency, .2), s1: knob(s1.frequency, .6), s2: knob(s2.frequency, .6) };
    const bugs = [0, 1].map(i => { const g = gain(0, pan(i ? .6 : -.55, world.in)); loop(cricket(i), filt('lowpass', 6500, -3, g), i * 2); return knob(g.gain, 2); });
    const fire = gain(0, world.in), fireW = gain(.7, fire); { const w = gain(.5, fireW.gain); loop(hiss('slow'), w, 7, 5); to(pink[1], filt('bandpass', 210, .6, fireW)); } const fireK = knob(fire.gain, .8);
    const humP = pan(0, fx.in), humE = gain(0, humP), hum = [0, 1].map(i => { const o = ctx.createOscillator(); o.setPeriodicWave(wave(i ? 'sine' : 'hum')); o.frequency.value = 440 + i; to(o, i ? gain(.5, humE) : humE); o.start(); return knob(o.frequency, .5); }), humK = knob(humE.gain, .35), humS = knob(humP.pan, .3); to(humE, gain(.5, far));
    const press = gain(0, all), pressK = knob(press.gain, .4); to(pink[0], filt('lowpass', 130, 2, press));

    /* now and then, somebody else: [when, least and most seconds between, what] */
    const L = [
      { on: S => S.under, e: [1.2, 4.5], go: t => { const p = rnd(-.6, .6); for (let i = 0, n = 2 + floor(random() * 5); i < n; i++) tone(t + i * rnd(.05, .11), { f: 180 + i * 40 + rnd(0, 120), f2: 420 + i * 60, s: .05, a: .006, d: .06, v: .035, pan: p, bus: all }); } },
      { on: S => !S.under && S.lake > .2 && (S.night || S.blueHour), e: [2, 10], go: (t, S) => { const p = rnd(-.8, .8); I.pluck(-853 + (random() < .3 ? 151 : 0), t, .16, .20 * S.lake * rnd(.5, 1), { pan: p, bus: world.in, wet: .25 }); if (random() < .4) I.pluck(-702, t + rnd(.5, .9), .15, .12 * S.lake, { pan: -p, bus: world.in, wet: .3 }); } },                // banjo frogs. they really do sound like that
      { on: S => !S.under && S.region === 'slant' && !S.night, e: [3, 11], go: t => { const c = pick([4504, 4504, 4369]), p = rnd(-.9, .9); for (let i = 0, n = 1 + floor(random() * 3); i < n; i++) tone(t + i * .62, { f: hz(c), a: .002, d: .10, v: .022, pan: p, wet: .7, bus: world.in }); } },                  // bellbirds
      { on: S => !S.under && !S.night && S.alt < 40 && (S.region === 'meadow' || S.region === 'village' || S.region === 'lake'), e: [20, 60], go: t => { const p = rnd(-.8, .8), f0 = rnd(5200, 6200), n = 10 + floor(random() * 12); for (let i = 0; i < n; i++) tone(t + i * .052, { f: f0 * (1 - .28 * i / n) * (i & 1 ? 1 : 1.12), f2: f0 * (.86 - .28 * i / n), s: .02, a: .004, d: .035, v: .010 * sin(PI * (i + 1) / (n + 1)), pan: p, wet: .3, bus: world.in }); } },   // a wren, winding itself up
      { on: S => S.region === 'ice', e: [9, 30], go: t => { const p = rnd(-.8, .8), v = rnd(.02, .045); if (random() < .6) tone(t, { f: rnd(1800, 2600), f2: rnd(130, 190), s: .055, a: .003, d: .34, v, pan: p, wet: 1.4, bus: world.in }); else I.bow(snap(-1900, C.ch), t, 1.2, .22, { a: .5, r: .8, pan: p, bus: world.in, wet: .8, bend: [[0, -120, .8]] }); } },                      // ice, thinking
      { on: S => !S.under && S.region === 'vat', e: [1.5, 7], go: t => drip(t, snap(rnd(1500, 2900), C.ch), .02, rnd(-.7, .7), .7) },
      { on: S => S.kiln > .15, e: [.15, 1.6], go: (t, S) => bit('crackle', t, .05 * S.kiln * random(), { pan: rnd(-.3, .3), bus: world.in }) },
      { on: S => S.region === 'mountain' && !S.under, e: [14, 45], go: t => { const p = rnd(-.8, .8); for (let i = 0, a = 0; i < 5; i++) { bit('stone', t + a, .05 * rnd(.4, 1), { pan: p, rate: rnd(1.1, 1.6), wet: .7, bus: world.in }); a += rnd(.12, .5) / (1 + i * .3); } } },
      { on: S => S.lake > .4 && !S.under, e: [1.4, 4.6], go: (t, S) => puff(t, { f: 420, f2: 700, q: 1.2, a: .09, d: .16, v: .05 * S.lake, pan: rnd(-.5, .5), bus: world.in }) },
    ]; for (const l of L) l.next = rnd(1, l.e[1]);

    /* ---------- voices: one throat at a time, built for whoever is speaking and taken away when they stop ---------- */
    let who_ = null, T = null, cries = 0; const folk = {};
    const throat = (who, v) => {
      const o = ctx.createOscillator(), n = ctx.createBufferSource(), p = pan(0, talk.in), lp = filt('lowpass', 4600, -3, p), e = gain(0, lp), body = gain(v.mute || 1), br = gain((v.br || 0) * 1.6), l = [p, lp, e, body, br], f = [];
      o.setPeriodicWave(wave(v.w)); o.frequency.value = hz(v.c); n.buffer = now_(hiss('pink')); n.loop = true; to(o, body); to(n, br); const amp = v.nose ? [.8, 1, .6] : [1, .8, .42];
      for (let i = 0; i < 3; i++) { const g = gain(amp[i] * 1.5, e), b = filt('bandpass', MOUTH.o[i] * v.fs, [4.5, 7, 8][i], g); to(body, b); to(br, b); f.push(b); l.push(g, b); }
      const low = gain(.34, e), lowF = filt('lowpass', max(300, hz(v.c) * 1.6), -3, low); to(body, lowF); l.push(low, lowF); const more = [o, n];
      if (v.twin) { const o2 = ctx.createOscillator(); o2.setPeriodicWave(wave(v.w)); o2.frequency.value = hz(v.c); o2.detune.value = v.twin; o.detune.value = -v.twin; to(o2, body); more.push(o2); body.gain.value *= .6; }
      if (v.rough) { const r = ctx.createOscillator(), rg = gain(.45, e.gain); r.frequency.value = v.rough; l.push(rg); const m = gain(1); e.disconnect(); to(e, m); to(m, lp); rg.disconnect(); to(rg, m.gain); to(r, rg); l.push(m); more.push(r); }
      if (v.wet) l.push(to(e, gain(v.wet, far))); for (const s of more) { s.start(); G.live++; }
      const me = { who, v, o: more.filter(s => s.frequency && s !== n && !(v.rough && s === more[more.length - 1])), e, f, p, step: 0, last: 0, next: 0, run: 0, hard: '', fresh: true, note: -1, at: 0,
        shut: t => { e.gain.cancelScheduledValues(t); e.gain.setTargetAtTime(0, t, .04); for (const s of more) { s.stop(t + .5); s.onended = () => { G.live--; s.disconnect(); }; } o.onended = () => { G.live--; o.disconnect(); for (const x of l) x.disconnect(); }; } };
      return me;
    };
    const syllable = (t, v, vowel, up, loud) => {
      const P = T.o; let c;
      if (v.tune) { if (T.fresh) { T.note = (T.note + 1) % 6; } c = THEME[T.note] - 1200 + (THEME[T.note] < 1000 ? 1200 : 0); }      // Blue talks its own tune, a word to a note, and always starts again before the end
      else { T.step += rnd(-1, 1) * v.r * .75 - (T.step - (T.fresh ? .8 : 0)) * .35; if (up) T.step += 1.6; c = snap(v.c + T.step * 171, C.ch); }
      if (v.crack && random() < v.crack) c = random() < .7 ? c + 1200 : snap(c - 500, C.ch); if (loud) c = snap(c + 200, C.ch); const f = hz(c), m = MOUTH[vowel], e = T.e.gain, a = 'ptkbdgc'.includes(T.hard) && T.hard ? v.a * .6 : 'mnlrw'.includes(T.hard) && T.hard ? v.a * 1.6 : v.a, n = v.n * (T.fresh ? 1.25 : 1) * rnd(.9, 1.15);
      for (const o of P) { const q = o.frequency; q.cancelScheduledValues(t); if (v.scoop || v.chirp) { q.setTargetAtTime(f * 2 ** ((v.chirp ? v.chirp * rnd(-1, 1) : v.scoop) / 1200), t, .005); q.setTargetAtTime(f, t + .022, v.chirp ? .012 : .035); } else q.setTargetAtTime(f, t, v.tune ? .05 : .009); if (v.fall) q.setTargetAtTime(f * 2 ** (v.fall / 1200), t + n * .6, .09); }
      for (let i = 0; i < 3; i++) T.f[i].frequency.setTargetAtTime(m[i] * v.fs * rnd(.97, 1.03), t, .018);
      e.cancelScheduledValues(t); e.setTargetAtTime(v.v * .30 * (T.fresh ? 1 : .8) * (loud ? 1.35 : 1) * rnd(.88, 1.05), t, a); e.setTargetAtTime(0, t + n, v.z);
      if (v.wander && T.fresh) T.p.pan.setTargetAtTime(rnd(-.7, .7), t, .03); if (v.drop && random() < .5) drip(t, c + 1200, .02, rnd(-.6, .6), .5);
      T.sung = T.fresh ? 1 : (T.sung || 0) + 1; T.fresh = false; T.hard = ''; T.run = 0; T.next = t + v.gap * rnd(.9, 1.12); T.at = t; T.c = c;
    };
    G.say = (who, ch, t) => {
      if (!ch) return; G.said = t; const q = ch.toLowerCase();
      if (!who) { if (/[a-z]/.test(q) && t > cries) { cries = t + rnd(.11, .19); puff(t, { f: rnd(2300, 3100), q: 1.6, a: .010, d: rnd(.018, .035), v: .075, pan: rnd(-.06, .06), bus: talk.in }); } return; }          // nobody is speaking: a pen, on paper
      let v = VO[who]; if (!v) { v = folk[who]; if (!v) { let h = 7; for (const x of String(who)) h = h * 31 + x.charCodeAt(0) >>> 0; v = folk[who] = Object.assign({}, VO.folk, { c: -200 + h % 13 * 100, fs: .88 + h % 7 * .05, w: ['soft', 'reed', 'chest'][h % 3] }); } }
      if (!T || who_ !== who) { if (T) T.shut(t); T = throat(who, v); who_ = who; } const gap = t - T.last; T.last = t; if (gap > .041 || T.sung > (v.tune ? 1 : 3)) T.fresh = true;      // only letters are reported, so a small gap has to do for a space
      if (MOUTH[q]) { if (t < T.next || (v.miss && random() < v.miss)) return; syllable(t, v, q, 0, ch !== q && T.shout); T.shout = ch !== q; }
      else if (q >= 'a' && q <= 'z') { T.hard = q; if (ch !== q) T.shout = true; if ((++T.run > 3 || gap > .4) && t > T.next) syllable(t, v, 'u', 0, 0); if ('szfhx'.includes(q) && t > T.at + .05 && !v.mute) { T.at = t; puff(t, { f: q === 's' || q === 'z' || q === 'x' ? 4300 * min(1.1, v.fs) : 2400, q: 1.1, a: .010, d: .030, v: .016 * v.v, bus: talk.in }); } }
      else if (ch === ' ') { T.fresh = true; T.shout = false; } else if (q === '?') { const f = hz(snap((T.c || v.c) + 330, C.ch)); for (const o of T.o) o.frequency.setTargetAtTime(f, t, .05); T.e.gain.cancelScheduledValues(t); T.e.gain.setTargetAtTime(v.v * .22, t, .02); T.e.gain.setTargetAtTime(0, t + .09, v.z * 1.4); T.step = 1.4; }
      else if ('.!,;:…—'.includes(q)) { T.step = q === ',' ? .8 : 1.6; T.fresh = true; T.next = t + .06; if (v.tune && q !== ',') T.note = -1; }
    };

    /* ---------- the composer ---------- */
    const Q = [], C = G.music = { mood: '', god: '', ch: CH.empty, home: false, next: 2.5, turns: 0, region: 'meadow', since: 0, hold: 0, bent: false, word: '' };
    const put = (ins, c, t, d, v, o) => { if (!C.home && !(o && o.last) && apart(c, 0) < 45) return; const K = MAKE[ins]; if (K) { while (c < K.lo - 300) c += 1200; while (c > K.hi + 500) c -= 1200; sample(ins, c); } Q.push({ ins, c, t, d, v, o }); };          // the one rule: not home. not yet
    C.clear = t => { for (let i = Q.length; i--;) if (Q[i].t > t + .15) Q.splice(i, 1); };
    const palette = S => PAL[C.mood === 'god' ? OF[C.god] || 'meadow' : C.mood === 'village' || C.mood === 'sky' || C.mood === 'deep' || C.mood === 'title' || C.mood === 'blue' ? C.mood : C.mood === 'end' ? 'home' : PAL[S.region] ? S.region : 'meadow'];
    const X = {                                                                     // each returns how many seconds it took
      frag: (t, P, b, S) => {                                                       // a piece of the theme, as itself, upside down, slower, or answered
        const n = 3 + (random() < .3 ? 1 : 0), i0 = pick([0, 0, 2, 3, 1].filter(i => i + n <= 6)), ins = P.lead_, up = P.up || 0, slow = random() < .22 ? 1.6 : 1, flip = random() < .24, v = rnd(.34, .5), p = rnd(-.35, .35); let a = 0, last = 0;
        for (let i = i0; i < i0 + n; i++) { let c = THEME[i]; if (flip) c = 2 * THEME[i0] - c + (i0 > 1 ? -200 : 700); c = snap(c, C.ch) + up; const d = BEATS[i] * b * slow * (i === i0 + n - 1 ? 1.5 : 1), long = ins === 'glass' || ins === 'bow' || ins === 'breath'; let tt = t + a + (long ? 0 : rnd(-.012, .012));
          if (P.wrong && random() < P.wrong && i < i0 + n - 1) { put(ins, snap(c + pick([-240, 260]), C.ch) + pick([-60, 70]), tt, .22, v * .9, { pan: p }); tt += b * .42; a += b * .42; }           // no. … there
          if (abs(c - last) > 20) put(ins, c, tt, long ? d * .85 : 0, v * (i === i0 ? .9 : 1), { pan: p, a: .35, r: .8 }); if (P.canon) put('box', c + 1200, tt + b * (.72 + i * .05), 0, v * .5, { pan: -p * 1.6 }); last = c; a += d; }
        if (random() < .28 && !P.canon) { const c = snap(THEME[i0 + n - 1], C.ch) + up + 1200; if (c < 3500) put(P.top, c, t + a + b, 2, .2, { pan: -p }); } if (random() < .4) X.chord(t + rnd(0, .4), P, b, S, .55); return a;
      },
      chord: (t, P, b, S, k = 1) => {                                              // three or four notes arriving separately and leaving together, more or less
        const struck = k === 1 && random() < .4 && MAKE[P.lead_], ns = spread(C.ch, 3 + (random() < .5 ? 1 : 0), P.base === undefined ? pick([-900, -900, -500, -1300]) : P.base, 1), d = rnd(4.5, 7.5); let a = 0;
        ns.forEach((c, i) => { if (struck) put(P.lead_, c < -2000 ? c + 1200 : c, t + a, 0, .34 - i * .03, { pan: -.3 + i * .22 }); else put(P.pad, c, t + a, d - a * .5, (i ? .42 : .5) * k, { pan: (i & 1 ? -1 : 1) * i * .18 }); a += struck ? rnd(.09, .2) : rnd(.4, 1.1); });
        for (let i = 0, n = min(4, floor((S.strays || 0) / 11)); i < n; i++) put('glass', snap(1500 + i * 420, C.ch), t + 1.5 + i * .7, 4, .11 * k, { pan: rnd(-.8, .8) });          // the strays you have found, joining in
        return struck ? 3.5 : d;
      },
      high: (t, P, b) => { const n = 2 + floor(random() * 2); let a = 0; for (let i = 0; i < n; i++) { put(P.top, snap(rnd(2300, 3300), C.ch), t + a, 1.5, rnd(.18, .28), { pan: rnd(-.7, .7) }); a += b * pick([1, 1.67, 2, 2.67]); } return a + 1; },
      low: (t, P, b) => { const c = spread(C.ch, 1, -1500)[0]; put(P.low, max(-2100, c), t, 5, .5, {}); const i = pick([0, 3, 4]); put(P.lead_, snap(THEME[i], C.ch) + (P.up || 0), t + b * 2, 1.4, .34, { pan: .2 }); put(P.lead_, snap(THEME[i + 1], C.ch) + (P.up || 0), t + b * 2.67, 2.4, .38, { pan: .2 }); return b * 6; },
      blue: (t, P, b) => { const up = P.up || 0; C.ch = CH.empty; put(P.pad, -498, t, 7, .4, { pan: -.2 }); put(P.pad, 969 + (up > 0 ? 1200 : 0), t + .8, 6, .26, { pan: .3 }); put('glass', FLAT3 + 1200 + max(0, up), t + 1.6, 6, .42, { a: .5, bend: [[1.5, SHARP3 - FLAT3, .3], [3.3, BLUE3 - FLAT3, .55]] }); return 8.5; },       // this one; the one next door; the one in the crack
      osti: (t, P, b) => { let ns = spread(C.ch, 4, -300, 1); const pat = pick([[0, 2, 1, 3, 1, 2], [0, 1, 2, 1, 3, 1], [0, 3, 1, 2, 3, 1]]), bars = 3 + floor(random() * 3), ins = P.lead_ === 'glass' || P.lead_ === 'bow' || P.lead_ === 'breath' ? 'prep' : P.lead_ === 'felt' && random() < .5 ? 'prep' : P.lead_, N = bars * 6; let a = 0; for (let i = 0; i < N; i++) { const s = i & 1 ? .33 : .67; if (i === floor(bars / 2) * 6 && random() < .6) { C.ch = CH[pick(P.ch)]; ns = spread(C.ch, 4, -300, 1); } if (random() > .12) put(ins, ns[pat[i % 6]], t + a + rnd(-.008, .008), .7, (.14 + .16 * sin(PI * (i + 1) / (N + 1))) * (i % 6 ? .85 : 1.15), { pan: -.25 + pat[i % 6] * .13 }); a += s * b; }
        if (random() < .6) { let q = b * 3; const i0 = pick([0, 3]); for (let i = i0; i < i0 + 3; i++) { put(ins === 'felt' ? 'glass' : 'felt', snap(THEME[i], C.ch), t + q, 2.4, .42, { a: .3, pan: .25 }); q += BEATS[i] * b; } } return a + 1.5; },            // the long-short of a slow blues, very quietly
      whole: (t, P, b, S) => {                                                         // all of it but the end
        C.wholeAt = t + (S.blueHour ? 80 : 200); const ins = P.lead_, up = P.up > 0 ? P.up : 0, long = !MAKE[ins], pads = [[0, 'low'], [2, 'empty'], [3, 'flat'], [5, 'empty']]; let a = .3; const at = [];
        for (let i = 0; i < 6; i++) { at.push(a); put(ins, THEME[i] + up, t + a, long ? BEATS[i] * b * .9 : 0, i === 2 ? .52 : .45, { a: .3, r: i === 5 ? 1.8 : .8, pan: .05 }); a += BEATS[i] * b; }
        pads.forEach(([i, k], j) => { const d = ((at[pads[j + 1] ? pads[j + 1][0] : 5] || 0) - at[i]) || 5 * b; spread(CH[k], 3, -900).forEach((c, q) => put(P.pad === 'breath' ? 'glass' : P.pad, c, t + at[i] + q * .12, max(1.2, d - .4), .28, { a: .5, r: .9, pan: (q - 1) * .4 })); });
        if (C.home) { spread(CH.home, 4, -1200).forEach((c, q) => put('glass', c, t + a + q * .2, 5, .3, { a: .7, r: 1.4, pan: (q - 1.5) * .3 })); C.ch = CH.home; return a + 7; } C.ch = CH.empty; return a + 4 * b;            // and the bar where it isn't
      },
      word: (t, P, b) => { let a = 0; for (const [c, d] of tuneOf(C.word)) { put(P.lead_ === 'felt' ? 'pluck' : 'felt', c, t + a, 0, .4, { pan: .1 }); a += d * b * .6; } return a + 2; },
    };
    const NAMES = ['frag', 'chord', 'high', 'low', 'blue', 'osti', 'whole'];
    const turn = (t, S) => {
      const P = palette(S), quiet = C.mood === 'blue'; P.lead_ = pick(P.lead); if (C.first) { C.first = false; P.lead_ = 'felt'; C.turns++; return X.whole(t, Object.assign({}, P, { up: 0 }), 1.25, S) + 6; }                                    // falling out of the sky: hear all of it once, as far as it goes
      if ((S.night || S.once) && random() < .35 && MAKE[P.lead_]) P.lead_ = pick(['box', 'glass']);
      if (quiet) { const i = C.turns++ % 7; if (i === 6) return 11; put('glass', THEME[i], t, 4.5, .34, { a: 1.2, r: 1.8, pan: 0 }); if (i % 2 === 0) put('breath', THEME[i] - 1200, t + .5, 4, .22, { a: 1.4, r: 1.6 }); return 7.5; }        // one note at a time, a long way apart
      if (random() < .6 || !P.ch.includes(C.ch.id)) { const l = P.ch.filter(k => k !== C.ch.id); C.ch = CH[pick(l.length ? l : P.ch)]; } if (C.home && C.mood === '' && random() < .3) C.ch = CH.home;
      const w = P.w.slice(); if (S.blueHour) { w[6] *= 3; w[4] += 2; w[5] *= .4; } if (C.turns === 0 && C.mood === 'title') { w.fill(0); w[6] = 1; } if (S.fly) { w[5] *= .3; w[0] += 2; } C.turns++; if (C.mood !== 'title') { if (t < (C.wholeAt || 0)) w[6] = 0; } let q = random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < 6 && (q -= w[i]) > 0) i++;
      const name = C.word && (C.mood === 'end' || random() < .07) && random() < .5 ? 'word' : NAMES[i], len = X[name](t, P, P.b * rnd(.95, 1.08), S); C.last = name;
      const ease = C.mood === 'god' || S.talking ? .55 : (S.night ? 1.35 : 1) * (S.blueHour ? .7 : 1); if (!C.mood && C.turns % 9 === 8) return len + rnd(34, 62); return len + rnd(...P.rest) * ease;                               // and every so often a long time with no music in it at all
    };
    const tuneOf = w => { const N = [204, 386, 702, 884, 1088, 1404, 1586, 1902], o = []; for (const ch of (w || '').toLowerCase().slice(0, 14)) { const k = ch.charCodeAt(0) - 97; if (k >= 0 && k < 26) { const vow = !!MOUTH[ch]; o.push([N[k % 8], vow ? 1.6 : .7]); } else if (o.length) o[o.length - 1][1] += .8; } if (o.length) o[o.length - 1][1] += 2; return o; };

    C.tick = (t, S) => {
      for (let i = Q.length; i--;) { const n = Q[i]; if (n.t < t + .3) { Q[i] = Q[Q.length - 1]; Q.pop(); if (n.t > t - .3) { const at = max(n.t, t + .004); I[n.ins](n.c, at, n.d, n.v, n.o); if (G.log) G.log.push([n.ins, n.c, at, n.d, n.v]); } } }
      if (S.region !== C.region) { if (!C.since) C.since = t; if (t - C.since > 5) { C.region = S.region; C.since = 0; } } else C.since = 0;
      if (t > C.next - 1 && t > C.hold) { const t0 = max(C.next, t + .12); C.next = t0 + turn(t0, S); }
      bentLine(t, S);
    };
    /* story moods. an empty mood means: whatever suits where you are */
    C.set = (m, god) => { m = !m || m === 'calm' ? '' : m; if (m === C.mood && (god || '') === C.god) return; const t = now(); if (C.mood !== '' || m === 'blue' || m === 'god' || m === 'title') C.clear(t); if (C.mood === 'title' && m === '' && !(C.wholeAt > 0)) C.first = true; C.mood = m; C.god = god || ''; C.turns = 0; C.next = max(C.hold, t + ({ title: 1.7, blue: 3.5, god: 1.5 }[m] || 3)); };
    C.stir = t => { if (C.next - t > 5 && t > C.hold && t > (C.stirred || 0)) { C.stirred = t + 45; C.next = t + .5; return true; } };                             // something happened worth a phrase

    /* Bent, at the lake: this one, and the one right next door to it */
    let bentNext = 0; const bentLine = (t, S) => {
      if (!(S.bent > .04) || t < bentNext - .5) return; const t0 = max(bentNext, t + .2), v = .42 * S.bent, p = { pan: S.bentPan || 0 }, n = (c, a, d, o) => put('pluck', c, t0 + a, d, v, Object.assign({}, p, o)); let L = 0;
      if (!C.bent) { const a = FLAT3, b = SHARP3; for (const [c, d] of pick([[[702, .5], [a, 1.5], [b, 2.4]], [[a, 1.2], [b, 1.2], [a, .6], [b, 2.2]], [[969, .45], [702, .9], [b, 1.3], [a, 2.6]], [[498, .4], [a, 2], [b, .7], [a, .7], [b, 2.4]]])) { n(c, L, d * .95, c === a || c === b ? { bend: [[.25, rnd(-18, 18), .2]] } : 0); L += d; } bentNext = t0 + L + rnd(3, 7); }
      else { for (const [c, d] of [[702, .5], [969, .9], [702, .45], [498, .45]]) { n(c, L, d * 1.1); L += d; } n(FLAT3, L, 0, { bend: [[.12, BLUE3 - FLAT3, .16], [2.6, pick([FLAT3 - 150, SHARP3 + 60]) - FLAT3, .5]] }); put('bell', BLUE3 + 1200, t0 + L + .5, 0, .16 * S.bent, { pan: -.4 }); put('bell', 702 + 1200, t0 + L + 1.0, 0, .12 * S.bent, { pan: .5 }); bentNext = t0 + L + rnd(8, 14); }          // there. he can go; he can't stay
    };

    /* the end of the tune. returns how long until the last note */
    C.finish = (t, secs = 17.2) => {
      C.clear(t); C.mood = 'blue'; C.hold = t + secs + 24; C.next = C.hold; const b = (secs - .8) / 13.6; let a = .8; const at = BEATS.map(d => { const x = a; a += d * b; return x; }), D = secs, g = (c, s, d, v, o) => put('glass', c, t + s, d, v, o);
      THEME.forEach((c, i) => { put('felt', c, t + at[i], 0, [.40, .44, .54, .46, .5, .5][i], { pan: .04 }); if (i !== 5) g(c, at[i], BEATS[i] * b * .9, .20, { a: .3, r: .9 }); });
      g(-498, at[0], at[3] - at[0], .30, { pan: -.2 }); g(204, at[1], at[3] - at[1] - .5, .24, { pan: .25 }); g(969, at[2], at[3] - at[2], .24, { pan: .1 }); g(583 - 1200, at[3] + .5, at[5] - at[3] - .8, .28, { pan: -.2 }); g(969, at[3] + .5, at[5] - at[3], .22, { pan: .2 });
      const turnAt = (D - at[5]) * .5;                                              // the third makes up its mind, and the seventh leans upward
      g(-498, at[5], D - at[5] - .4, .34, { pan: -.2, r: .5 }); g(BLUE3 + 1200, at[5], D - at[5] - .3, .34, { a: .4, r: .6, bend: [[turnAt, SHARP3 - BLUE3, .5]] }); g(969, at[5] + .4, D - at[5] - .8, .26, { pan: .3, r: .45, bend: [[turnAt, ct(15/8) - 969, .6]] });
      const L = { last: 1 }, h = (ins, c, s, d, v, o) => put(ins, c, t + D + s, d, v, Object.assign({ last: 1 }, o));
      h('felt', LAST, 0, 0, .66, { pan: 0, wet: .25 }); h('felt', 0, .012, 0, .52, {}); h('felt', -1200, .02, 0, .56, {}); h('bow', -1200, 0, 13, .46, { a: .9, r: 2.6 }); h('bell', LAST + 1200, .03, 0, .16, {});
      [[0, .4], [702, 1.4], [1200, 2.0], [1586, 3.1], [1902, 4.3], [2169, 5.6], [2400, 6.6], [2604, 7.8], [2786, 9.0]].forEach(([c, s], i) => h('glass', c, s, 15 - s, .36 - i * .027, { a: 1.3, r: 2.6, pan: (i & 1 ? 1 : -1) * i * .09 }));       // every note of the tune was an overtone of the one that was missing
      [[1902, 11], [2604, 12.1], [3288, 13.2], [3600, 16.4]].forEach(([c, s]) => h('box', c, s, 0, .2, { pan: .2 })); C.homeAt = t + D; return D;
    };
    C.settle = t => { if (C.homeAt && t > C.homeAt + .1) { C.homeAt = 0; C.home = true; C.mood = 'end'; C.ch = CH.home; C.turns = 1; C.wholeAt = t + 150; } };

    /* ---------- one-off sounds. each is (time, options, how loud, where) ---------- */
    const lim = {}, soon = (k, t, s) => { if (lim[k] > t) return true; lim[k] = t + s; return false; };
    const GROUND = { grass: ['grass', .09], meadow: ['grass', .09], vat: ['grass', .09], dirt: ['dirt', .16], path: ['dirt', .16], road: ['dirt', .16], sand: ['sand', .12], slip: ['sand', .11], snow: ['snow', .16], ice: ['ice', .11], rock: ['stone', .17], stone: ['stone', .17], mountain: ['stone', .16], wood: ['wood', .28], roof: ['wood', .26], slant: ['leaves', .13], leaves: ['leaves', .13], water: ['water', .11], sea: ['water', .11], lake: ['water', .11], whale: ['sand', .08] };
    let climb = 0;
    const FX = G.fx = {
      step: (t, o, g, p) => { const [k, v] = GROUND[o.kind] || GROUND.grass; climb = 0; bit(k, t, v * g * rnd(.75, 1.1), { pan: p + rnd(-.07, .07), rate: o.rate || 1, wet: k === 'ice' || k === 'stone' ? .35 : .12 }); },
      jump: (t, o, g, p) => { bit('cloth', t, .10 * g, { pan: p }); tone(t, { f: 130, f2: 200, a: .02, d: .08, v: .04 * g, pan: p }); },
      flap: (t, o, g, p) => { puff(t, { f: 260, f2: 900, q: .8, a: .07, d: .11, v: .30 * g, s: .05, pan: p }); puff(t + .11, { f: 700, f2: 190, q: .7, a: .03, d: .20, v: .24 * g, pan: p }); tone(t + .06, { f: 92, f2: 55, a: .02, d: .13, v: .10 * g, pan: p }); I.breath(snap(702 + 260 * min(8, climb++), C.ch) + 1200, t + .04, .16, .26 * g, { a: .05, r: .22, pan: p, bus: fx.in, wet: .3 }); },
      open: (t, o, g, p) => { bit('cloth', t, .20 * g, { pan: p, rate: .9 }); puff(t + .02, { f: 500, f2: 1500, q: .7, a: .05, d: .07, v: .34 * g, s: .04, pan: p }); puff(t + .09, { f: 240, f2: 520, q: .6, a: .25, d: .5, v: .30 * g, pan: p }); I.breath(snap(702, C.ch), t + .05, .5, .26 * g, { a: .12, r: .45, bus: fx.in, wet: .4 }); I.breath(snap(1404, C.ch), t + .16, .6, .22 * g, { a: .16, r: .5, bus: fx.in, wet: .4 }); },
      land: (t, o, g, p) => { const v = clamp((o.v || 6) / 30, .12, 1), h = o.h || 0; climb = 0; const [k, a] = GROUND[o.kind] || GROUND.grass; bit(k, t, a * g * (.9 + v), { pan: p, rate: 1 - .2 * v, wet: .2 }); if (v > .16) tone(t, { f: 120, f2: 46, s: .035, a: .004, d: .12 + .2 * v, v: .10 + .24 * v, pan: p }); if (v > .3) bit('cloth', t + .05, .12 * g * v, { pan: p, rate: .8 }); if (h > 14 && v > .35) { puff(t + .01, { type: 'lowpass', f: 900, f2: 160, q: -3, a: .02, d: .6, v: .26 * v, pan: p }); for (const c of spread(C.ch, 3, -1700)) I.prep(c, t + .02, 0, .16 + .16 * v, { bus: fx.in, wet: .5 }); for (let i = 0; i < 5; i++) bit('dirt', t + .15 + i * rnd(.07, .13), .06 * random(), { pan: rnd(-.5, .5), rate: rnd(1, 1.4) }); } },
      splash: (t, o, g, p) => { const a = clamp(o.amount === undefined ? .6 : o.amount, .2, 1.5); puff(t, { f: 1500, f2: 420, q: .5, a: .015, d: .22 + .22 * a, v: .42 * a * g, s: .14, pan: p }); puff(t + .03, { type: 'highpass', f: 2600, q: -3, a: .03, d: .3 * a + .1, v: .12 * a * g, pan: p }); tone(t, { f: 140, f2: 52, s: .05, a: .006, d: .2, v: .16 * a * g, pan: p }); for (let i = 0, n = 4 + floor(7 * a); i < n; i++) { const q = t + .12 + random() * .7 * a, f = rnd(480, 1500); tone(q, { f, f2: f * 1.7, s: .03, a: .003, d: .04, v: .035 * g * random(), pan: p + rnd(-.4, .4), wet: .2 }); } },
      sink: (t, o, g, p) => { for (let i = 0; i < 12; i++) { const f = 620 - i * 36 + rnd(-50, 50); tone(t + i * .075 + rnd(0, .03), { f, f2: f * 1.5, s: .03, a: .005, d: .06, v: .06 * g * (1 - i / 16), pan: p + rnd(-.3, .3), bus: all }); } puff(t, { type: 'lowpass', f: 1400, f2: 130, q: -3, a: .06, d: .8, v: .34 * g, s: .3, pan: p, bus: all }); },
      drip: (t, o, g, p) => drip(t, snap(o.c || 2100, C.ch), .07 * g, p),
      sit: (t, o, g, p) => { bit('cloth', t, .10 * g, { pan: p, rate: .75 }); bit('grass', t + .14, .06 * g, { pan: p, rate: .8 }); if (!soon('sit', t, 8) && !C.stir(t + 1)) I.felt(snap(-498, C.ch), t + .5, 0, .22, { bus: music.in }); },
      stand: (t, o, g, p) => bit('cloth', t, .09 * g, { pan: p, rate: 1.1 }),
      edge: t => { if (soon('edge', t, 9)) return; I.bow(-498, t, 1.6, .34, { a: .5, bus: fx.in, wet: .8 }); I.bow(583 - 1200, t + 1.7, 1.8, .30, { a: .5, bus: fx.in, wet: .8 }); },                                  // a ship's horn, a very long way off, a flat fifth down
      nobreath: (t, o, g, p) => { if (soon('nob', t, .3)) return; bit('cloth', t, .10 * g, { pan: p, rate: 1.25 }); I.prep(snap(-498, C.ch), t, .10, .22, { bus: fx.in }); },
      plant: (t, o, g, p) => { if (soon('plant', t, .12)) return; bit('dirt', t, .14 * g, { pan: p, rate: .8 }); bit('dirt', t + .13, .11 * g, { pan: p, rate: .95 }); bit('seeds', t + .2, .04 * g, { pan: p }); [0, 1, 2].forEach(i => I.wood(snap(THEME[i], C.ch), t + .34 + i * .12, 0, (.16 + i * .04) * g, { pan: p, bus: fx.in, wet: .3 })); },
      grow: (t, o, g, p) => { puff(t, { f: 700, f2: 1900, q: 1.4, a: .3, d: .3, v: .05 * g, s: .3, pan: p }); for (let i = 0; i < 3; i++) I.breath(snap(1200 + i * 380, C.ch), t + i * .1, .25, .16 * g, { a: .1, r: .3, pan: p, bus: fx.in }); },
      bloom: (t, o, g, p) => { if (soon('bloom', t, .05)) return; const n = 3; for (let i = 0; i < n; i++) I.ping(snap(2100 + i * 430 + (o.c || 0), C.ch), t + i * .09, 0, (.20 - i * .03) * g, { pan: p, bus: fx.in, wet: .5 }); },
      seed: (t, o, g, p) => { bit('seeds', t, .11 * g, { pan: p }); I.wood(snap(1404, C.ch), t + .06, 0, .22 * g, { pan: p, bus: fx.in, wet: .2 }); if ((o.n || 1) > 3) I.wood(snap(1902, C.ch), t + .19, 0, .20 * g, { pan: p, bus: fx.in, wet: .2 }); },
      thing: (t, o) => { let h = 5; for (const x of String(o.id || '')) h = h * 33 + x.charCodeAt(0) >>> 0; bit(pick(['wood', 'stone']), t, .05, { rate: 1.7 }); const i = h % 5, ins = ['toy', 'box', 'ping', 'toy', 'wood'][h % 5]; [THEME[i], THEME[i + 1], THEME[i] + 1200].forEach((c, q) => I[ins](snap(c + 1200 * (THEME[i] < 1500 ? 1 : 0), C.ch), t + .05 + q * .17, 0, .36 - q * .06, { bus: fx.in, wet: .4, pan: -.1 + q * .1 })); },
      stray: (t, o, g, p) => {                                                      // fifty of them. in the order you find them they make one long tune
        const n = max(1, o.n || 1) - 1, i = n % 6, k = floor(n / 6) % 4, c = snap(THEME[k & 1 ? 5 - i : i] + (k > 1 ? 1200 : 0) + (k === 3 ? -170 : 0), C.ch); I.glass(c, t, .5, .62 * g, { a: .05, r: .6, pan: p, bus: fx.in, wet: .6 }); I.bell(c + 1200, t + .03, 0, .24 * g, { pan: p, bus: fx.in, wet: .5 }); if ((n + 1) % 5 === 0) [0, 1, 2].forEach(q => I.bell(snap(THEME[q] + 1200, C.ch), t + .28 + q * .13, 0, .22, { pan: -.2 + q * .2, bus: fx.in, wet: .5 })); },
      stone: (t, o) => { const i = (parseInt(String(o.id || '1').replace(/\D/g, '')) || 1) % 5; bit('stone', t, .10, { rate: .6, wet: .5 }); I.stone(THEME[i] - 1200, t + .02, 0, .50, { bus: fx.in, wet: .7 }); I.stone(THEME[i + 1] - 1200 + (i === 0 ? 0 : 0), t + .62, 0, .44, { bus: fx.in, wet: .7, pan: .15 }); I.bow(-498, t + .1, 2.2, .26, { a: .7, r: 1.2, bus: fx.in, wet: .6 }); C.next = max(C.next, t + 6); },
      bell: (t, o, g, p) => { if (soon('bell', t, .03)) return; const c = pc_scale(o.note === undefined ? .5 : o.note); I.bell(c, t, 0, .28 * g * rnd(.85, 1), { pan: p, bus: fx.in, wet: .45 }); },
      page: (t, o, g) => { bit('paper', t, .11 * g, { rate: rnd(.9, 1.1) }); bit('paper', t + .13, .06 * g, { rate: 1.3 }); },
      book: (t, o) => { if (o.open === false) { bit('wood', t + .05, .08, { rate: .9, lp: 900 }); bit('paper', t, .07, { rate: 1.2 }); } else { bit('wood', t, .05, { rate: 1.2, lp: 1200 }); bit('paper', t + .06, .075, { rate: .8 }); bit('paper', t + .24, .05, {}); } },
      tick: (t, o, g) => bit('crackle', t, .13 * g, { rate: 1.2, lp: 2600 }), choose: (t, o, g) => { bit('paper', t, .035 * g, { rate: 1.5 }); I.wood(snap(1404, C.ch), t, 0, .10 * g, { bus: fx.in, wet: .1 }); }, key: (t, o, g) => bit('wood', t, .13 * g, { rate: 1.9, lp: 2200 }),
      toast: (t, o, g) => { bit('paper', t, .05 * g, { rate: 1.2 }); }, place: t => { if (soon('place', t, 20)) return; I.glass(snap(702, C.ch), t, 1.4, .26, { a: .4, bus: fx.in, wet: .5 }); I.glass(snap(1404, C.ch), t + .5, 1.6, .24, { a: .4, bus: fx.in, wet: .5 }); },
      word: (t, o) => { let a = 0; for (const [c, d] of tuneOf(o.w)) { I.felt(c, t + a, 0, .42, { bus: fx.in, wet: .4 }); I.glass(c, t + a, d * .32, .20, { a: .1, r: .6, bus: fx.in, wet: .5 }); a += d * .34; } C.next = max(C.next, t + a + 5); },
      drop: (t, o, g) => { const n = clamp(o.n || 1, 1, 12); drip(t, 1902, .09 * g); const c = snap(500 + n * 172, C.ch); I.glass(c, t + .06, 1.4, .46, { a: .12, r: .9, bus: fx.in, wet: .7 }); I.bell(c + 1200, t + .08, 0, .20, { bus: fx.in, wet: .7 }); if (n === 12) for (let i = 0; i < 6; i++) { drip(t + .4 + i * .11, 1500 + i * 210, .05, rnd(-.7, .7)); I.glass(snap(400 + i * 380, C.ch), t + 1 + i * .12, 3, .30, { a: .5, bus: fx.in, wet: .6, pan: -.5 + i * .2 }); } },
      given: (t, o, g) => FX.seed(t, { n: 9 }, g, 0),
      gift: (t, o) => {                                                             // one more note of the theme for every god. there are seven gods, and seven notes, and the seventh god does not have it either
        const n = clamp(o.n || 1, 1, 6), ins = { nothing: 'breath', overseas: 'stone', vat: 'wood', slant: 'box', metres: 'bell', mistook: 'toy', hour: 'bow', once: 'box' }[o.id] || 'felt', up = ins === 'box' || ins === 'bell' || ins === 'toy' ? 1200 : 0, long = !MAKE[ins]; let a = 0; C.clear(t); C.ch = CH.empty;
        for (let i = 0; i < n; i++) { const d = BEATS[i] * .72, c = THEME[i] + up; I[ins](c, t + a, long ? d * .9 : 0, long ? .55 : .42, { a: .12, r: .6, wet: .5 }); I.felt(THEME[i], t + a, 0, .40, { wet: .3 }); a += d; } for (const c of spread(CH.empty, 4, -900)) I.glass(c, t + .3, a + 1.4, .30, { a: 1, r: 1.6 }); [2169, 2604, 2747, 3102].forEach((c, i) => I.ping(c, t + a * .5 + i * .16, 0, .13, { pan: -.5 + i * .33, wet: .6 })); C.next = max(C.next, t + a + 9);
      },
      'god-ready': (t, o) => { C.next = max(C.next, t + 5); const m = { bus: fx.in, wet: .7 }, g = (k, c, s, d, v, x) => I[k](c, t + s, d, v, Object.assign({}, m, x));
        ({ nothing: () => [702, 1404, 2106].forEach((c, i) => g('breath', c, i * .5, 2.4, .5, { a: .9, r: .15, pan: (i - 1) * .6 })),                                                                 // swells, and is not there
          overseas: () => { g('bow', -1698, 0, 3.5, .7, { a: 1.3, r: 1.4 }); g('stone', -498, .1, 0, .6); g('stone', 204, 1.3, 0, .5); for (let i = 0; i < 7; i++) bit('stone', t + .3 + i * rnd(.1, .3), .06 * random(), { rate: rnd(.7, 1.3), pan: rnd(-.6, .6), wet: .6 }); },
          vat: () => { [498, 702, 498, 884, 702].forEach((c, i) => g('wood', c, i * .21, 0, .4, { pan: -.2 + i * .1 })); for (let i = 0; i < 6; i++) drip(t + i * .17, 700 + i * 130, .05, rnd(-.4, .4)); g('bow', -702, .2, 2.4, .4, { a: .6 }); },
          slant: () => { for (let i = 0; i < 14; i++) g('box', snap(rnd(1400, 3300), CH.flat), i * .075 * rnd(.8, 1.2), 0, .16, { pan: rnd(-1, 1) }); for (const c of [1783, 2169, 2786]) g('box', c, 1.7, 0, .34, { pan: 0 }); },                    // bits, bits, bits, moth
          metres: () => { for (let i = 0; i < 12; i++) drip(t + 1.6 * (1 - (1 - i / 12) ** 1.8), 1100 + i * 140, .06, rnd(-.8, .8) * (1 - i / 12)); [702, 1404, 1902].forEach((c, i) => g('glass', c, 1.6 + i * .06, 2.6, .4, { a: .25 })); },
          mistook: () => { tone(t, { f: 1250, f2: 170, s: .32, a: .03, d: .8, v: .09, w: 'glass', wet: .4 }); for (const c of [-702, -617, -204]) g('prep', c, .95, 0, .46); g('toy', 1902, 1.5, 0, .5); g('toy', 1783, 1.75, 0, .46); },
          hour: () => { [[1547, 0], [1404, 1.5], [702, 3]].forEach(([c, s]) => g('bow', c - 1200, s, 1.4, .6, { a: .45, r: .8, bend: [[1.1, -70, .5]] })); g('glass', 969, .4, 4, .3); },
          once: () => [1404, 1902, 2169, 2604, 2747].forEach((c, i) => g('box', c + (i === 4 ? 0 : 0), i * .33 + (i === 4 ? .4 : 0), 0, .36, { pan: -.3 + i * .15 })) }[o.id] || (() => g('glass', 702, 0, 2, .4)))(); },
      firework: (t, o, g, p) => { puff(t, { f: 900, f2: 2600, q: .6, a: .12, d: .7, v: .045 * g, s: .5, pan: p }); I.ping(snap(rnd(2400, 3300), C.ch), t + .1, 0, .10 * g, { pan: p, bus: fx.in, wet: .9 }); },
      whale: (t, o, g, p) => { if (soon('whale', t, 9)) return; const c = snap(rnd(-1500, -700), C.ch), d = rnd(2.4, 4), up = snap(c + rnd(320, 720), C.ch) - c; I.bow(c, t, d, .55 * g, { a: .7, r: 1.4, pan: p, bus: world.in, wet: 1.1, bend: [[d * .35, up, .7], [d * .9, snap(c + up - 200, C.ch) - c, .9]] }); I.glass(c + 1200, t + .3, d, .20 * g, { pan: p, bus: world.in, wet: 1, bend: [[d * .35, up, .7]] }); if (random() < .5) for (let i = 0; i < 7; i++) tone(t + d + 1.6 + i * .15, { f: 74, f2: 58, a: .02, d: .07, v: .06 * g, pan: p, wet: .5, w: 'soft' }); },
      penguin: (t, o, g, p) => { for (let i = 0, n = 2 + floor(random() * 2); i < n; i++) { const f = rnd(330, 420); tone(t + i * .24, { f, f2: f * .72, s: .07, a: .02, d: .13, v: .035 * g, w: 'reed', pan: p, wet: .2 }); } },
      bird: (t, o, g, p) => { for (let i = 0; i < 7; i++) tone(t + i * .06, { f: rnd(3600, 4600), f2: rnd(3000, 5000), s: .02, a: .004, d: .04, v: .014 * g, pan: p, wet: .25 }); },
      wren: (t, o, g, p) => { const f0 = rnd(5000, 6000); for (let i = 0; i < 16; i++) tone(t + i * .05, { f: f0 * (1 - .24 * i / 16) * (i & 1 ? 1 : 1.12), f2: f0 * (.86 - .24 * i / 16), s: .02, a: .004, d: .034, v: .020 * g * sin(PI * (i + 1) / 17), pan: p, wet: .25 }); },
      croak: (t, o, g, p) => { for (let i = 0; i < 9; i++) tone(t + i * .034, { f: 210 - i * 6, a: .004, d: .03, v: .07 * g * sin(PI * (i + 1) / 10), w: 'reed', pan: p, wet: .3 }); },
      blow: (t, o, g, p) => { puff(t, { f: 900, f2: 380, q: .5, a: .12, d: 1.1, v: .5 * g, s: .5, pan: p }); puff(t + .05, { type: 'highpass', f: 2400, q: -3, a: .2, d: 1.2, v: .12 * g, pan: p }); I.breath(snap(-498, C.ch), t, .8, .5 * g, { a: .2, r: .6, pan: p, bus: fx.in, wet: .6 }); },
      hiss: (t, o, g, p) => puff(t, { type: 'highpass', f: 2200, q: -3, a: .08, d: .3, v: .05 * g, pan: p }), churr: (t, o, g, p) => { for (let i = 0; i < 11; i++) tone(t + i * .042, { f: 1500 + 500 * sin(i * 1.7), f2: 1200, s: .02, a: .004, d: .03, v: .035 * g, w: 'reed', pan: p, wet: .15 }); },
      rings: (t, o, g, p) => [0, 1, 2].forEach(i => I.glass(snap(1404 + i * 340, C.ch), t + i * .3, .3, .28 * g, { a: .1, r: .5, pan: p, bus: fx.in, wet: .5 })), sting: (t, o, g, p) => { I.ping(3288, t, 0, .2 * g, { pan: p, bus: fx.in, wet: .4 }); I.ping(3288 - 119, t + .05, 0, .16 * g, { pan: p, bus: fx.in, wet: .4 }); }, hum: (t, o, g, p) => I.bow(snap(-1698, C.ch), t, 1.6, .5 * g, { a: .5, r: 1, pan: p, bus: fx.in, wet: .5, bend: [[.7, 204, .5]] }),
      thrown: (t, o, g, p) => { puff(t, { f: 300, f2: 1700, q: .7, a: .12, d: .5, v: .5 * g, s: .25, pan: p }); [0, 1, 2, 3].forEach(i => I.glass(snap(702 + i * 480, C.ch), t + i * .07, .25, .4 * g, { a: .06, r: .5, pan: p, bus: fx.in, wet: .5 })); }, burst: (t, o, g, p) => { for (let i = 0; i < 9; i++) I.box(snap(rnd(1700, 3600), C.ch), t + .1 + i * rnd(.05, .09), 0, .13 * g, { pan: clamp(p + rnd(-.6, .6), -1, 1), bus: fx.in, wet: .5 }); },
      eyes: (t, o, g, p) => { puff(t, { type: 'lowpass', f: 300, f2: 140, q: 2, a: .5, d: 1.6, v: .30 * g, pan: p }); for (let i = 0; i < 9; i++) bit('stone', t + i * rnd(.12, .22), .09 * g * random(), { rate: rnd(.45, .8), pan: p + rnd(-.3, .3), wet: .5 }); I.bow(-1698, t + .2, 2.4, .5 * g, { a: 1, r: 1.2, bus: fx.in, wet: .5 }); },
      pour: (t, o, g, p) => { if (soon('pour', t, 2.5)) return; for (let i = 0; i < 6; i++) drip(t + i * rnd(.06, .16), rnd(900, 1900), .035 * g * rnd(.4, 1), clamp(p + rnd(-.2, .2), -1, 1), .4); puff(t, { f: 900, f2: 1500, q: .8, a: .08, d: .35, v: .06 * g, pan: p }); },
      join: (t, o, g, p) => { const n = clamp(o.n || 1, 1, 12); drip(t, 900 + n * 110, .07 * g, p); I.glass(snap(100 + n * 200, C.ch), t + .04, 2.6 - n * .08, .34, { a: .15, r: 1.1, pan: clamp(rnd(-.5, .5), -1, 1), bus: fx.in, wet: .7 }); },
      wings: (t, o, g, p) => { for (let i = 0; i < 6; i++) puff(t + i * .055, { f: 900 + i * 90, q: 1, a: .012, d: .03, v: .07 * g * (1 - i / 8), pan: p }); },
      gull: (t, o, g, p) => { for (let i = 0; i < 3; i++) tone(t + i * .33, { f: 1150, f2: 820, at: .05, s: .07, a: .03, d: .2, v: .022 * g, w: 'reed', pan: p, wet: .5 }); },
      glassblow: (t, o, g, p) => I.breath(snap(702, C.ch), t, 1.2, .3 * g, { a: .4, r: .4, pan: p, bus: fx.in }), chink: (t, o, g, p) => I.ping(snap(rnd(2600, 3700), C.ch), t, 0, .24 * g, { pan: p, bus: fx.in, wet: .4 }), knock: (t, o, g, p) => { bit('wood', t, .2 * g, { pan: p }); bit('wood', t + .17, .17 * g, { pan: p }); },
      lift: (t, o, g, p) => { bit('stone', t, .16 * g, { rate: .5, pan: p }); I.stone(-498, t + .05, 0, .4 * g, { bus: fx.in, wet: .4, pan: p }); }, chime: (t, o, g, p) => I.bell(snap(o.c || 1902, C.ch), t, 0, .3 * g, { pan: p, bus: fx.in, wet: .5 }),
    };
    const BELLS = [1404, 1547, 1698, 1902, 2084, 2169, 2604, 2747, 2898, 3102], pc_scale = n => BELLS[clamp(floor(n * 10), 0, 9)];
    const SAME = { planted: 'plant', bloomed: 'bloom', footstep: 'step', click: 'tick', hover: 'tick', select: 'choose', type: 'key', shut: 'book', pickup: 'thing', gather: 'seed', whoosh: 'flap', waterdrop: 'drip', pop: 'choose', close: 'page' };
    G.sfx = (name, o, t, g = 1, p = 0) => { const f = FX[name] || FX[SAME[name]]; if (f && g > .004) f(max(t, now()), o || {}, g * ((o && o.gain) || 1), clamp(p, -1, 1)); };

    /* ---------- a few times a second: listen to where we are ---------- */
    G.tick = (t, S) => {
      if (t > nextWave - .4) wash(max(nextWave, t)); const spoken = G.said !== undefined && t - G.said < 1.1, under = S.under ? 1 : 0; S.talking = spoken;
      const hush = C.mood === 'blue' ? .5 : 1; world.vol((spoken ? .62 : 1) * hush); music.vol((spoken ? .60 : 1)); world.lp(under ? 330 : 18000); fx.lp(under ? 900 : 18000); music.lp(under ? 1500 : 18000); pressK(under * .15);
      seaK(.088 * S.sea); const v = S.fly ? S.speed : S.speed * .15, r = clamp((v - 3) / 41), calm = S.wind * (.35 + .65 * S.open);
      K.wLow((.040 * calm + .12 * r * r) * (1 - under)); K.lowF(130 + 130 * r); K.wMid((.014 * calm + .088 * r ** 1.6) * (1 - under)); K.midF(260 + 34 * v + 120 * calm); K.wHi((.0032 * calm + .042 * r ** 2.4) * (1 - under));
      K.flap(S.fly === 2 ? .05 * smooth(8, 26, v) : 0); K.wag(7 + v * .32); const c = C.ch.c; K.s1(hz(c[1 % c.length] + 1200)); K.s2(hz(c[2 % c.length] + 1200)); K.sing((.20 * smooth(13, 34, v) + .05 * S.open * smooth(120, 330, S.y)) * (1 - under));
      const bug = S.night * S.land * (1 - under); bugs[0](.0052 * bug); bugs[1](.0042 * bug); fireK(.16 * (S.kiln || 0) * (1 - under));
      if (S.stray > .01) { const f = hz(snap(1200 + THEME[S.strayN % 6] % 1200, C.ch)); hum[0](f); hum[1](f * 1.0021); humS(S.strayPan); } humK(.030 * S.stray * (.8 + .2 * sin(t * 1.9)));
      for (const l of L) { if (t > l.next) { if (l.on(S)) l.go(t + .02, S); l.next = t + rnd(l.e[0], l.e[1]); } }
      if (T && t - T.last > 2.2) { T.shut(t); T = null; who_ = null; } C.settle(t); C.tick(t, S);
    };
    G.up = v => { all.gain.setTargetAtTime(v, now(), .5); };
    return G;
  };

  /* ==================================================================================================================
     The live one. */
  const S = A.scene = { x: 0, y: 0, z: 0, speed: 0, fly: 0, under: false, alt: 0, sea: 0, lake: 0, kiln: 0, bent: 0, bentPan: 0, open: .5, wind: 1, night: 0, blueHour: false, once: 0, land: 1, region: 'meadow', strays: 0, stray: 0, strayN: 0, strayPan: 0, talking: false };
  const KEEP = { mood: '', god: '', bent: false };                                  // things asked for before there was any sound
  let ctx = null, R = null, dead = false, asleep = false, heavy = 0, clock = 0, stride = 0, lastStep = -9, wg = 1, wp = 0;
  let nap = 0; const loudness = () => { if (!R) return; const q = B.s.quiet || asleep; R.vol(q ? 0 : 1); clearTimeout(nap); if (q) nap = setTimeout(() => { if (B.s.quiet || document.hidden) ctx.suspend(); }, 1500); else if (ctx.state !== 'running') ctx.resume().catch(() => {}); }, ok = () => R && ctx.state === 'running' && !B.s.quiet;

  A.start = () => {
    if (dead) return; if (!ctx) { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) { dead = true; return; } try { ctx = new Ctx({ latencyHint: 'interactive' }); R = A.rig(ctx); } catch (e) { console.warn('no sound:', e); dead = true; R = null; return; } A.ctx = ctx; A.live = R; A.on = true; const f = B.s.flags; R.music.home = !!f.ended || !!KEEP.home; R.music.word = f.ended ? B.s.word : ''; R.music.bent = KEEP.bent || !!f.bent; if (KEEP.mood) R.music.set(KEEP.mood, KEEP.god); loudness(); }
    if (ctx.state !== 'running' && !document.hidden && !B.s.quiet) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  };
  A.mute = on => { B.s.quiet = on === undefined ? !B.s.quiet : !!on; if (!B.s.quiet) A.start(); loudness(); };
  /* how loud and which side, for something at x, y, z */
  const where = (x, z, y, ref = 9) => { const P = B.player, dx = x - P.x, dz = z - P.z, d = hypot(dx, dz), D = hypot(d, (y === undefined ? P.y : y) - P.y), k = B.cam.yaw; wg = 1 / (1 + (D / ref) ** 2); wp = d < .5 ? 0 : clamp((-cos(k) * dx + sin(k) * dz) / d * min(1, d / 6) * .8, -.8, .8); };
  A.sfx = (name, o) => { if (!ok()) return; o = o || {}; let g = 1, p = o.pan || 0; if (o.x !== undefined && o.z !== undefined) { where(o.x, o.z, o.y, o.ref || 9); g = wg; p = wp; } R.sfx(name, o, ctx.currentTime + .004, g, p); };
  A.voice = (who, ch) => { if (ok()) R.say(who, ch, ctx.currentTime + .004); };
  A.music = {
    mood: (m, god) => { KEEP.mood = m === 'calm' ? '' : m || ''; KEEP.god = god || ''; if (R) R.music.set(KEEP.mood, KEEP.god); },
    bent: on => { KEEP.bent = on !== false; if (R) R.music.bent = KEEP.bent; },
    /* plays the theme with its last note. The promise is kept when that note sounds, whether or not anybody can hear it */
    finish: () => {
      let secs = 17.2; const h = B.sky ? B.sky.hour : 0, left = (6.12 - h) / (24 / 1000 * ((B.sky && B.sky.speed) || 1)); if (B.sky && B.sky.hold === null && h > 5 && left > 13 && left < 23) secs = left;                    // if there is a sunrise coming, arrive with it
      if (ok()) R.music.finish(ctx.currentTime, secs); else { KEEP.home = true; if (R) { R.music.homeAt = 0; R.music.mood = 'end'; setTimeout(() => { R.music.home = true; }, secs * 1000); } } A.music.length = secs; KEEP.mood = 'end'; return new Promise(r => setTimeout(r, secs * 1000));
    },
  };

  /* what is under a foot. built things do not say what they are made of, so: trees rustle, islands are grass, people build in wood and gods in stone */
  const ground = (x, z) => {
    const P = B.player, o = P.on, at = B.at, near = (p, r) => hypot(x - p.x, z - p.z) < r; if (P.mode === 'sink') return 'sand'; if (P.wet > .12) return 'water';
    if (o) return o.kind || (o.tree ? 'leaves' : o.moving ? (o.w && o.w < 2 ? 'wood' : 'whale') : o.r > 3 && P.y > 45 ? 'grass' : near(at.hither, 110) || near(at.jetty, 60) || near(at.bice, 50) || near(at.perse, 45) || near(at.bower, 24) ? 'wood' : 'stone');
    const k = B.land.kind(x, z); return k === 'meadow' && B.land.road(x, z) < 2.3 ? 'dirt' : k;
  };
  const listen = () => {                                                            // the slow part: where are we, and what is it like here
    const P = B.player, at = B.at, Ld = B.land, x = P.x, z = P.z, y = P.y, d = p => hypot(x - p.x, z - p.z), K = B.sky, c = Ld.coast(x, z), gy = Ld.h(x, z), lv = Ld.water(x, z); S.alt = y - max(gy, lv);
    S.sea = lv > 1 ? 0 : max(.05, exp(-(c > 0 ? c : -c * .30) / 80)) * (.10 + .90 * exp(-max(0, y - 4) / 75)); S.lake = exp(-max(0, abs(d(at.lake) - 100) - 4) / 26) * exp(-max(0, S.alt) / 25); S.kiln = clamp(1.25 - d(at.kiln) / 34) * exp(-max(0, S.alt) / 20);
    S.open = clamp(max((y - 20) / 160, c < 60 ? .45 : 0, S.alt / 60)); S.wind = clamp((B.gl.env.uWind || 1) * .8, .2, 2); S.night = smooth(19.6, 21.2, K.hour) + smooth(5.6, 4.6, K.hour); S.blueHour = K.isBlueHour(); S.once = K.isOnce(); S.land = clamp((gy - 1) / 3) * exp(-max(0, S.alt) / 30) * (gy > 70 ? .15 : 1); S.strays = countOf(B.s.strays);
    const bn = (B.actors && B.actors.people && B.actors.people.bent) || at.bent; where(bn.x, bn.z, undefined, 14); S.bent = hypot(bn.x - x, bn.z - z) < 75 ? wg * 1.05 : 0; S.bentPan = wp; const sp = B.things && B.things.strayPlaces; S.stray = 0; if (sp) { let bd = 15; for (let i = 0; i < sp.length; i++) { if (B.s.strays[i]) continue; const q = sp[i], e = hypot(q[0] - x, q[1] - y - 1, q[2] - z); if (e < bd) { bd = e; S.strayN = i; } } if (bd < 15) { const q = sp[S.strayN]; where(q[0], q[2]); S.strayPan = wp; S.stray = (1 - bd / 15) ** 2; } }
    S.region = S.under ? 'deep' : S.alt > 75 || y > 200 ? 'sky' : S.once && d(at.once) < 60 ? 'once' : d(at.ice) < 205 ? 'ice' : d(at.slip) < 48 ? 'slip' : d(at.slant) < 190 ? 'slant' : d(at.vat) < 130 ? 'vat' : d(at.peak) < 300 && gy > 60 ? 'mountain' : d(at.perse) < 60 ? 'perse' : d(at.kiln) < 60 ? 'kiln' : d(at.hither) < 100 ? 'village' : d(at.lake) < 165 ? 'lake' : S.blueHour && d(at.spit) < 330 ? 'hour' : c < 45 ? 'shore' : 'meadow';
  };
  const countOf = o => { let n = 0; for (const k in o) n++; return n; };

  A.init = () => {
    const go = () => A.start(); for (const e of ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, go, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { asleep = document.hidden; loudness(); });
    /* prepare the common things now, while nobody is listening */
    hiss('pink'); hall(48000); hiss('slow'); cricket(0); cricket(1); for (const k of ['grass', 'dirt', 'sand', 'cloth', 'wood', 'paper', 'stone', 'water', 'seeds']) for (let i = 0; i < 4; i++) grain(k, i); for (const c of THEME) { sample('felt', c); sample('wood', c); sample('bell', c + 1200); }
    const on = (n, f) => B.on(n, f), fx = (n, k = n, o) => on(n, (...a) => A.sfx(k, o ? o(...a) : undefined));
    for (const n of ['jump', 'flap', 'sink', 'sit', 'stand', 'edge', 'nobreath']) fx(n); on('open', () => { A.sfx('open'); if (ok()) R.music.stir(ctx.currentTime + .4); });
    on('land', o => { A.sfx('land', { v: o.v, h: o.h, kind: ground(B.player.x, B.player.z) }); }); fx('splash', 'splash', a => ({ amount: +a || .6 }));
    on('step', o => { o = o || {}; const P = B.player, mine = o.x === undefined || hypot(o.x - P.x, o.z - P.z) < 1.2; if (mine) { lastStep = clock; A.sfx('step', { kind: ground(P.x, P.z), gain: footing() * (o.soft ? .55 : 1) }); } else A.sfx('step', { x: o.x, z: o.z, y: o.y, ref: 5, kind: o.kind && o.kind !== 'built' ? o.kind : B.land.kind(o.x, o.z), gain: .5 }); });
    fx('planted', 'plant', (id, x, z) => ({ x, z })); fx('bloomed', 'bloom', (id, x, z) => ({ x, z, ref: 14 })); fx('seed', 'seed', (id, n) => ({ n })); fx('thing', 'thing', id => ({ id })); fx('stray', 'stray', n => ({ n })); fx('stone', 'stone', id => ({ id })); fx('god-ready', 'god-ready', id => ({ id })); fx('drop', 'drop', n => ({ n }));
    fx('bell', 'bell', o => o); fx('book', 'book', o => ({ open: o })); fx('word', 'word', w => ({ w })); on('word', w => { if (R) R.music.word = w; }); fx('gift', 'gift', id => { const g = Object.assign({}, B.s.gods); g[id] = 1; delete g.once; return { id, n: id === 'once' ? 4 : countOf(g) }; });
    fx('burst', 'burst', (x, z) => ({ x, z, ref: 20 })); fx('thrown', 'thrown');
    const CRY = { wren: { song: 'wren', alarm: 'wings' }, penguin: { arrive: 'penguin', bray: 'penguin', fright: 'wings' }, tern: { splash: 'splash' }, gull: { cry: 'gull' }, heron: { croak: 'croak' }, groper: { meet: 'hum' }, octopus: { rings: 'rings' }, bluebottle: { touch: 'sting' }, satin: { dance: 'churr' }, tuesday: { gape: 'hiss' } };
    on('creature', o => { const k = o && CRY[o.kind] && CRY[o.kind][o.what]; if (k) A.sfx(k, { x: o.x, y: o.y, z: o.z, ref: 12, amount: .3 }); }); on('whale', (what, x, y, z) => { const o = x === undefined ? {} : { x, y, z, ref: 80 }; if (what === 'song') A.sfx('whale', o); else if (what === 'blow') A.sfx('blow', Object.assign(o, { ref: 26 })); else if (what === 'ride') A.sfx('hum', o); });
    on('god-move', (id, what, n) => { const k = { eyes: 'eyes', lift: 'pour', gather: 'grow', join: 'join' }[what]; if (k) A.sfx(k, { n }); });
    /* a god brings their own music with them, and takes it away again */
    let before = null; on('talk', id => { if (GOD.includes(id) && R && KEEP.mood === '') { before = ''; R.music.set('god', id); } }); on('hush', () => { if (before !== null) { before = null; if (R && KEEP.mood === '') R.music.set(''); } });
  };
  const footing = () => clamp(.55 + B.player.pace * .055, .5, 1.1);

  let quiet = false;
  A.update = dt => {
    clock += dt; work(R ? 1.6 : 4); if (!R) return; if (quiet !== B.s.quiet) { quiet = B.s.quiet; loudness(); } if (ctx.state !== 'running') return;
    const P = B.player; S.x = P.x; S.y = P.y; S.z = P.z; S.speed = hypot(P.vx, P.vy, P.vz); S.fly = P.mode === 'glide' ? 2 : P.mode === 'air' || P.mode === 'ride' ? 1 : 0; const u = P.mode === 'sink' || (B.gl.env.uUnder ? true : false); if (u !== S.under) { S.under = u; heavy = 0; }
    if ((heavy -= dt) <= 0) { heavy = .31; listen(); }
    if ((tickIn -= dt) <= 0) { tickIn = .06; R.tick(ctx.currentTime, S); }
    /* if nobody is reporting footsteps, count them ourselves */
    if (P.mode === 'walk' && P.pace > .8 && clock - lastStep > 1.2) { stride += P.pace * dt; if (stride > .72 + P.pace * .13) { stride = 0; A.sfx('step', { kind: ground(P.x, P.z), gain: footing() }); } } else stride = .3;
  };
  let tickIn = 0;
  A.lab = { MAKE, THEME, LAST, CH, SCALE, VO, PAL, GRAIN, snap, spread, hz, work, jobs, kept, all: () => { while (jobs.length) step(jobs[0]); } };
})();
