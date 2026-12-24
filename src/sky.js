/* The hours. B.sky.hour 0..24. One day is about sixteen minutes, and the blue hour is given a little longer than its share. */
(() => {
  const K = B.sky = { hour: 6.4, speed: 1, hold: null };
  const l = B.lin, m = (c, k) => l(c).map(v => v * k);
  /*          hour   zenith     middle     horizon    light        amb           shade      fog     line */
  const KEY = [
    [0,    '#040922', '#0a1a50', '#1a3680', ['#8fb0ff', .34], ['#2a48a8', .62], '#8fa0ff', .00105, '#030824'],
    [4.6,  '#060d30', '#10246a', '#2a4ca4', ['#8fb0ff', .30], ['#2f50b8', .66], '#8fa0ff', .00110, '#040a2c'],
    [5.5,  '#142c86', '#3a62cc', '#8fb0ec', ['#a9c4ff', .30], ['#4a72dc', .82], '#8c9cff', .00125, '#081446'],
    [6.4,  '#2f5fb8', '#86b0e6', '#e2ecf4', ['#ffffff', .78], ['#7ba4e4', .62], '#8ea6ff', .00115, '#0c1c56'],
    [9,    '#2c6cc6', '#86bcec', '#e6f0f5', ['#ffffff', 1.02], ['#86b0ea', .56], '#93a8ff', .00088, '#0e2060'],
    [12.5, '#2468c4', '#7fbaec', '#e8f1f5', ['#ffffff', 1.10], ['#8ab4ec', .58], '#97acff', .00080, '#0e2060'],
    [16,   '#2a64c0', '#86b6ea', '#e8f0f5', ['#ffffff', 1.00], ['#84acea', .56], '#93a8ff', .00088, '#0e2060'],
    [18.0, '#2a4fac', '#7a9fe0', '#e0e9f5', ['#f2f6ff', .74], ['#7698e4', .62], '#8a9cff', .00115, '#0b1a54'],
    [18.9, '#1530a0', '#3f66dc', '#9db8f2', ['#a8c0ff', .30], ['#4468ee', .86], '#8090ff', .00130, '#07124a'],
    [20.0, '#0a1c78', '#1f40c0', '#4a70e4', ['#88a4ff', .22], ['#3052ea', .86], '#8090ff', .00130, '#050e40'],
    [21.2, '#050c30', '#0c2064', '#214296', ['#8fb0ff', .32], ['#2a48b0', .66], '#8fa0ff', .00108, '#030826'],
    [24,   '#040922', '#0a1a50', '#1a3680', ['#8fb0ff', .34], ['#2a48a8', .62], '#8fa0ff', .00105, '#030824'],
  ].map(k => [k[0], l(k[1]), l(k[2]), l(k[3]), m(...k[4]), m(...k[5]), l(k[6]), k[7], B.rgb(k[8])]);
  const mix = (a, b, t) => a.length ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  K.isBlueHour = () => K.hour > 18.55 && K.hour < 20.6;
  K.isNight = () => K.hour > 20.4 || K.hour < 5.2;
  K.isOnce = () => (B.s.day % 5 === 0 && K.hour > 20) || (B.s.day % 5 === 1 && B.s.day > 1 && K.hour < 5) ? 1 : 0;       // a blue moon, every fifth night
  K.pass = h => { while (h > 0) { const s = Math.min(h, 24 - K.hour); K.hour += s; h -= s; if (K.hour >= 23.9999) { K.hour = 0; B.s.day++; B.emit('day', B.s.day); } } };
  K.update = dt => {
    const rate = (K.hour > 18.5 && K.hour < 20.6 ? 24 / 1700 : K.hour > 21.5 || K.hour < 4.6 ? 24 / 700 : 24 / 1000) * K.speed; if (K.hold === null) K.pass(dt * rate); else K.hour = K.hold; B.s.hour = K.hour;
    const h = K.hour, E = B.gl.env; let i = 0; while (i < KEY.length - 2 && KEY[i+1][0] <= h) i++; const a = KEY[i], b = KEY[i+1], t = B.smooth(0, 1, (h - a[0]) / (b[0] - a[0])), v = j => mix(a[j], b[j], t);
    E.uZen = v(1); E.uMid = v(2); E.uHor = v(3); E.uLight = v(4); E.uAmb = v(5); E.uShade = v(6); E.uFog = v(7) * (K.fog || 1); B.gl.post.uLine = v(8);
    const an = (h - 6) / 12.7 * Math.PI, el = Math.sin(an), s = [Math.cos(an), el * .86 + (el < 0 ? 0 : .02), -.42]; let n = Math.hypot(...s); E.uSun = s.map(q => q / n);
    const mn = ((h + 24 - 18.2) % 24) / 12.4 * Math.PI, e2 = Math.sin(mn), mo = [Math.cos(mn), e2 * .8 + .02, .38]; n = Math.hypot(...mo); const moon = mo.map(q => q / n), ph = ((B.s.day + 1) % 10) / 10; E.uMoon = [...moon, K.isOnce() ? .5 : .12 + .76 * ph];
    const day = B.smooth(-.03, .12, E.uSun[1]), src = day > .5 ? E.uSun : moon, dim = Math.abs(day - .5) * 2; let L = [src[0], Math.max(src[1], .16), src[2]]; n = Math.hypot(...L); E.uLightDir = L.map(q => q / n); E.uLight = E.uLight.map(q => q * (.12 + .88 * dim));
    const once = K.isOnce(); E.uOnce = K.once = B.damp(K.once || 0, once, .5, dt); if (K.once > .01) { E.uLight = E.uLight.map((q, i) => q * (1 + K.once * [.0, .5, 1.6][i])); E.uAmb = E.uAmb.map((q, i) => q * (1 + K.once * [-.1, .25, .5][i])); }
    E.uStars = B.smooth(.02, -.16, E.uSun[1]); E.uNight = 1 - day; E.uHour = h; E.uWarm = K.warm = B.damp(K.warm || 0, B.s.flags.warm ? 1 : 0, .4, dt);
    if (E.uWarm > .01) { const k = B.smooth(.30, .02, Math.abs(E.uSun[1] - .06)) * E.uWarm; E.uLight = mix(E.uLight, [E.uLight[0] * 1.25, E.uLight[1] * .80, E.uLight[2] * .56], k * .8); }
    E.uWind = B.damp(E.uWind === undefined ? 1 : E.uWind, .8 + .6 * B.noise(B.t * .03, 4) + (K.gust || 0), 1, dt); E.uFar = K.far || 0;
  };
})();
