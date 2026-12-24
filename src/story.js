/* Conversations, errands, the beginning and the end. */
(() => {
  const S = B.story = { talking: null }, P = B.player, F = () => B.s.flags, wait = s => new Promise(r => { const t = B.t + s; waits.push([t, r]); }), waits = [];
  const GODS = ['nothing', 'overseas', 'vat', 'slant', 'metres', 'mistook', 'hour'];
  const word = () => { const w = B.s.word || 'that'; return /^\p{Lu}\P{Lu}*$/u.test(w) ? w[0].toLowerCase() + w.slice(1) : w; }, cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  S.fill = t => (t || '').replace(/\{word\}/g, word()).replace(/\{Word\}/g, cap(word()));
  const count = o => Object.keys(o).length, met = () => GODS.filter(g => B.s.gods[g]).length, all = () => met() === 7;
  const give = (id, n) => B.flora && B.flora.give ? B.flora.give(id, n) : (B.s.seeds[id] = (B.s.seeds[id] || 0) + n);
  const near = (id, x, z, r) => B.flora && B.flora.near ? B.flora.near(id, x, z, r) : 0;
  const ui = (f, ...a) => B.ui && B.ui[f] ? B.ui[f](...a) : Promise.resolve();

  /* ---------- how a conversation is staged ---------- */
  const body = id => (B.actors && B.actors.people && B.actors.people[id]) || (B.fauna && B.fauna[id]) || null, god = id => B.gods && B.gods.list && B.gods.list[id];
  function framing(a, tall = 1.15) {                                          // stand to one side of the two of them, wherever there is room
    const dx = a.x - P.x, dz = a.z - P.z, d = Math.max(.8, Math.hypot(dx, dz)), ux = dx/d, uz = dz/d, mx = P.x + dx*.56, mz = P.z + dz*.56, my = (a.y + P.y)/2, tallscreen = innerWidth < innerHeight; let best = null;
    for (const side of [1, -1]) for (const [out, back] of tallscreen ? [[1.7, 3.3 + d*.3], [1.3, 3.8 + d*.3], [2.4, 2.8 + d*.3], [1.9, 4.6]] : [[2.3 + d*.75, .9], [2.1 + d*.6, 1.7], [1.7 + d*.45, 2.2], [2.4 + d*.7, -.6], [1.5, 3.2]]) {
      const o = out, e = [mx - uz*side*o - ux*back, 0, mz + ux*side*o - uz*back], g = B.land.ground(e[0], e[2], my + 2.5).y; e[1] = Math.max(my + tall + .3, g + .75); const q = [e[0], e[2]]; B.land.bump(q, e[1] - .4, .45, .8);
      let blocked = 0; for (const [tx, tz, ty] of [[P.x, P.z, P.y + 1.45], [a.x, a.z, a.y + tall * 1.2]]) for (let k = .03; k < .9; k += .08) { const x = e[0] + (tx - e[0])*k, z = e[2] + (tz - e[2])*k, y = e[1] + (ty - e[1])*k, w = [x, z]; B.land.bump(w, y - .1, .12, .2); if (w[0] !== x || w[1] !== z || B.land.h(x, z) > y - .1 || B.land.solid(x, y, z)) blocked += 1; }
      const cost = Math.hypot(q[0]-e[0], q[1]-e[2]) * 3 + Math.max(0, g + .75 - my - tall - .3) + blocked * 1.5 + back * .15 + (B.turn(B.cam.yaw, Math.atan2(mx - e[0], mz - e[2])) ** 2) * .1; if (!best || cost < best.cost) best = { cost, eye: e }; }
    return { eye: best.eye, at: [mx, my + tall * (tallscreen ? .55 : .74), mz], fov: tallscreen ? .92 : .74 };
  }
  async function talk(id, fn, o = {}) {
    if (S.talking) return; S.talking = id; P.busy++; B.before = JSON.stringify(B.s); ui('prompt', null); const a = body(id), g = god(id); let shot = null;
    if (a) { const y = Math.atan2(a.x - P.x, a.z - P.z); P.yaw = y; a.look = [P.x, P.y + 1.3, P.z]; if (a.stop) a.stop(); a.held = true; shot = framing(a, o.tall || (id === 'tuesday' ? .45 : id === 'satin' ? .7 : 1.15)); } else if (g && g.shot && o.shot !== false) shot = g.shot();
    if (shot) B.cam.hold = shot; B.emit('talk', id); const who = a || g;
    const c = {
      say: async (t, w = id) => { const b = w === id ? who : body(w) || god(w); if (b) b.talking = 1; if (g && g.shot && o.shot !== false) B.cam.hold = g.shot(); await ui('line', w, S.fill(t)); if (b) b.talking = 0; },
      tell: t => ui('line', null, S.fill(t)), pick: (...l) => ui('choose', l.map(S.fill)), ask: (t, q) => ui('ask', t, q),
      give: (s, n) => { give(s, n); B.emit('given', s, n); ui('toast', `${n} × ${B.words.plants[s].name.toLowerCase()}`); }, wait,
    };
    try { await fn(c); } finally { if (who) { who.talking = 0; who.held = false; if (a) a.look = null; } B.cam.hold = null; B.s.met[id] = (B.s.met[id] || 0) + 1; S.talking = null; B.before = null; S.quietUntil = B.t + .4; P.busy = Math.max(0, P.busy - 1); B.emit('hush', id); B.keep(); }
  }
  let turn2 = 0; const nth2 = l => l[turn2++ % l.length];
  const murmur = (w, t, s) => ui('murmur', w, S.fill(t), s);
  const nth = (id, l) => l[((B.s.met[id] || 0)) % l.length], pickOne = l => l[Math.random() * l.length | 0];

  /* ---------- the people ---------- */
  const T = {
    watchet: async ({ say, pick, give, tell }) => {
      const f = F();
      if (!B.s.met.watchet) {
        await say('You came out of the blue!');
        await say('I saw you. I was looking at the sky, which is my job, sort of, and there was a dot, and it got bigger. Things don’t get bigger here. Things get further away.');
        await say('What’s that? That. That you’re wearing.');
        const a = await pick('It’s a coat.', 'What’s what?');
        await say(a === 0 ? 'I know it’s a coat. I’ve got a coat. Mine’s blue. Everybody’s coat is blue. Everybody’s everything is blue.' : 'That! All down you! I’m blue. The boat’s blue. My tea was blue. And you’re…');
        await say('Yours is a sort of… it’s like when you… no.'); await say('There isn’t a word. I’m good at words, and there isn’t one.');
        await say('I’m going to call you Near. Because you don’t go off when I look at you.');
        await say('I’m Watchet. I look after the boat. It doesn’t go anywhere, but it still wants looking after.');
        const b = await pick('Where is this?', 'What was I doing up there?');
        await say(b === 0 ? 'Here! Blue made it. Well. Blue bumped into it. You want Perse for that, she’s got it all written down.' : 'I don’t know! Falling! You were quite good at it.');
        await say('Nobody’s ever met Blue except the gods. There’s seven of those and they all tell you something different. Bice says that’s how you can tell they’re gods.');
        await say('Everybody who goes looking for Blue just keeps walking. But you’re near. Maybe you could get near it.');
        await say('Here. These are forget-me-nots. You put them in the ground and wait. That’s all there is to it.'); give('forgetmenot', 12);
        await say('And you can have this. It’s the guidebook. It’s not very good.'); f.book = 1; ui('toast', B.words.notes[B.touch ? 'touch' : 'book']); if (!B.touch) setTimeout(() => B.s.plants.length || ui('toast', B.words.notes.plant), 5200);
        return;
      }
      if (B.s.word && !f.wWord) { f.wWord = 1; await say('SAY IT AGAIN.'); await pick('{Word}.'); await say('{Word}!'); await say('…{word}. It’s good, isn’t it? It’s got a good front on it.'); await say('I’ve told everybody. I’ve told everybody three times.'); return; }
      if (B.s.word) { await say(nth('watchet', ['I looked at the sun this morning. You’re not supposed to. It was {word}!', 'I’m painting the boat. I’m going to do a stripe. Guess what sort of stripe.', 'You know when you’ve got a word and then you see it everywhere? It’s just you, though. And the mornings.', 'The boat went somewhere yesterday. Only round the jetty. I think it’s a start.'])); return; }
      const m = met();
      if (all()) { await say('All seven? And they all said something different?'); await say('So where is it? Where do you go?'); const a = await pick('I don’t know.', 'I think I’ve been everywhere.'); await say(a ? 'Everywhere? That’s what Blue did.' : 'Well, you could stop here for a bit. You look like you’ve been running about.'); await say('That’s what Bice does when she loses her glasses. She doesn’t look for them. She sits down.'); return; }
      if ((B.s.seeds.forgetmenot || 0) < 4 && f.wDay !== B.s.day) { f.wDay = B.s.day; await say('Have you used them all? Already? Good. That’s what they’re for.'); give('forgetmenot', 8); }
      if (m && f.wGods !== m) { f.wGods = m; await say(['', 'You met a god? An actual one? Which? What did it smell of?', 'Two gods. I’ve met none and I’ve lived here my whole life.', 'Three. You’re not even from here!', 'Four gods. Do they know about each other? Do they TALK about each other?', 'Five. I’ve started telling people I know you.', 'Six! There’s only one left. Don’t rush it.'][m]); return; }
      await say(nth('watchet', [
        'That stone I just skimmed? It did nine. You didn’t see. It was nine.', 'If you climb something and jump off it and open your coat, you go for miles. I’d do it, only I haven’t got the coat.', 'There’s a whale that goes over. You’ll think it’s weather. It isn’t weather.',
        'Have you met Smalt? She’s my friend. You have to tell her again every time. I don’t mind. I get to be interesting every time.', 'The little lights are strays. They’re bits of Blue that got left behind. They’re not dangerous, they’re just embarrassed.', 'Mister Plunket says there’s never been a ship. I think there’s never been a ship YET.', 'I asked Mum what was on the other side of the far hills and she said, more of the same. That’s not what I heard.']));
    },

    bice: async ({ say, pick, give, tell }) => {
      const f = F(), planted = B.s.plants.length;
      if (!B.s.met.bice) {
        await say('Mind the bed. No, the other foot.'); await say('There. You’re the one who fell. I’m Bice. What does it want, that coat? Sun? Shade?'); const a = await pick('It doesn’t want anything.', 'A wash, probably.');
        await say(a ? 'I’ve got rain at the back that’ll do for that.' : 'Everything wants something, my love. You find out what and you give it a bit less than that.');
        await say('Take these. Bluebells for the shade, cornflowers for the open, borage for the bees. If something won’t go in, it’s not being rude, it’s telling you where it’s from.'); give('bluebell', 6); give('cornflower', 6); give('borage', 4);
        await say('It’ll grow whether you’re watching or not. Most people find that upsetting. I’ve always found it a great relief.'); return;
      }
      if (B.s.word && !f.bWord) { f.bWord = 1; await say('{Word}. So that’s what you are.'); await say('And here’s me thinking the seed was off. All those flowers of yours, with that dot in the middle.'); await say('It’s not quite the same, though, is it, in the flowers? It’s more of a…'); await tell('She holds a petal up beside your sleeve, and looks from one to the other for some time.'); await say('Oh, don’t tell me there are two of them.'); return; }
      if (f.poppy && !f.poppySeen) {
        const up = B.s.plants.some(p => p[0] === 'poppy'), grown = B.at && near('poppy', B.at.peak.x, B.at.peak.z, 420) + near('poppy', B.at.ice.x, B.at.ice.z, 260) + B.s.plants.filter(p => p[0] === 'poppy' && p[5] > 90 && near('poppy', p[1], p[2], 1)).length;
        if (up && grown) {
          f.poppySeen = 1; await tell('She has the telescope on the mountain already. She does not look round.'); await say('There you are. Look at that.'); await say('Look at that.'); const a = await pick('Do you want me to take you up there?', '(Say nothing.)');
          await say(a === 0 ? 'No, no. I’ve had flowers I was a good deal closer to and liked less.' : 'I’d always pictured it bigger. I’m glad it isn’t.'); await say('Forty years I’ve been trying to get that to live down here with me. It never once crossed my mind that I could just know where it was.');
          await say('Here. The good drawer. Don’t plant that last one anywhere you’re fond of the view.'); give('gentian', 5); give('delphinium', 5); give('jacaranda', 2); give('bluegum', 2); return;
        }
        if (!up && !B.s.seeds.poppy) { await say('Would you believe it. There were three more, down the back of the drawer.'); give('poppy', 3); }
        await say(up ? 'It’s in, then? Good. Don’t tell me where. I’ll find it.' : 'Up high, mind. Where it’s all wind. Put them where I can see them from the bench and I’ll not ask you for another thing.'); return;
      }
      if (!f.poppy && planted >= 5) {
        f.poppy = 1; await say('I’ve seen what you’ve been putting in. There’s a dot in the middle of every one of them that’s not right. Same as your coat.'); await say('I’m not complaining. The bees have gone off their heads.');
        await say('Can I ask you something? There’s a poppy. A blue one. It grows up the mountain, right up, where it’s all wind.'); await say('I’ve grown everything there is, and I’ve never grown that. I’ve had nine goes. It comes up, it has a look round, and it dies. It doesn’t make a fuss. That’s the worst of it.');
        await say('And I can’t get up there. Not on these knees.'); await say('That’s the last of my seed. Don’t bring one down to me, it’ll only die to be polite. Put them where they want to be. Somewhere I can see from the bench.'); give('poppy', 3); return;
      }
      if (f.bDay !== B.s.day) { f.bDay = B.s.day; const any = pickOne([['bluebell', 5], ['cornflower', 6], ['hydrangea', 3], ['nigella', 5], ['borage', 4]]), [t, g] = nth('bice', [['Back again. Hold your hands out.', any], ['I split the agapanthus. Nobody’s ever split an agapanthus and had nowhere to put it and been happy.', ['agapanthus', 4]], ['These want a home. I’ve run out of garden and I’ve started on the road.', any]]); await say(t); give(...g); return; }
      await say(nth('bice', ['People say talk to them. I don’t talk to them. I listen, and I’m usually told off.', 'You can’t hurry a garden. You can annoy it.', 'If you brush the bluebells they’ll give you a note. Put them in a row and walk along it. I had a go at a hymn.', 'Get a delphinium up to its full height, stand next to it and jump. I shan’t tell you what happens. I’ll only say I was a younger woman.', 'That’s bindweed. We don’t say its name.', 'I lost a trowel, years ago. It’ll turn up when I stop needing it.']));
    },

    plunket: async ({ say, pick, give, tell }) => {
      const f = F();
      if (!B.s.met.plunket) {
        await say('State your business.'); const a = await pick('I fell.', 'I saw the light.');
        if (a === 0) { await say('That is not a business. That is an accident.'); await say('I will put it in the log under “weather”.'); } else { await say('…Did you.'); await say('From how far?'); await pick('A long way.'); await say('I see. I shall enter that in the log.'); }
        await say('Plunket. I keep the light.'); await say('You will now tell me that there are no ships. Everyone does. There are no ships. There has never been a ship.'); await say('It is not for ships. It is so that if there were one.'); return;
      }
      if (B.s.word && !f.pWord) { f.pWord = 1; await say('There was something in the east this morning. I entered it in the log.'); await say('Under “weather” I have written {word}. I trust that is how one uses it.'); await say('It was visible, I should estimate, from everywhere.'); return; }
      if (B.s.things.airmail && !f.letter) {
        await pick('This washed up. I think it’s for you.'); f.letter = 1; await tell('He turns it over twice. He has not had one before. He opens it along the top with a very small knife.'); await say('“To whoever keeps the light on.”'); await say('“We saw it. We did not need to stop. We only wanted to say that we saw it.”');
        await tell('He folds it up, and puts it in his breast pocket, and polishes the lens, which is clean.'); await say('Well.'); await say('One will have to keep it up, now.'); give('agapanthus', 5); give('seaholly', 5); return;
      }
      if (f.letter) { await say(nth('plunket', ['Did I mention that somebody saw it?', 'I have been thinking about who they were. I have decided not to decide.', 'I did the brass twice today. One never knows.', 'Good evening. It is all in order. It has always been all in order, but now it is in order for someone.'])); return; }
      await say(nth('plunket', ['It has been lit every night since I came. I could not tell you how many nights. I could tell you exactly, but it would sound like a complaint.', 'A gull landed on Thursday. I logged it.', 'Young Watchet thinks a ship will come. I have not said that I also think so.', 'Mind the third step. It is a perfectly good step. I simply like people to be careful.', 'Things wash up. If you should find anything addressed to me, I would be surprised. That is all. I would be surprised.']));
    },

    perse: async ({ say, pick, give, tell }) => {
      const f = F(), n = count(B.s.stones || B.s.stories), told = f.perse || 0;
      if (!B.s.met.perse) {
        await say('Don’t touch that. Or that. You may touch that one, it’s mostly damp.'); await say('I am Perse. I keep what is known. It is not a heavy job.'); await say('There are fourteen stones on this island with things written on them, and whoever put them up had no idea of filing.');
        await say('I have been to eleven. I’m not good with heights. Or boats. This desk is as far outside as I go.'); const a = await pick('I’ll read them for you.', 'What do they say?'); await say(a ? 'How it all came about. Who said what to whom. And never, not once, the end of it.' : 'Would you? Properly? People skim.'); await say('Come and tell me when you have. I pay in seeds. People used to leave them in the books to keep their place.'); return;
      }
      if (B.s.word && !f.eWord) { f.eWord = 1; await say('I’ve put it in. The word. I had to give it a line to itself.'); await say('I tried to define it, and I couldn’t. I went through every book in the building.'); await say('So it just says, “{word}: see Near.”'); await tell('She shows you the page. It is the last one. She has drawn a small careful box where the colour ought to go.'); return; }
      if (n > told) {
        const from = told; f.perse = n; const broke = B.s.stories.s7 && !f.broke;
        if (n >= 14) { await say('That’s the last of them. That’s everything there is to know, in there, in order. I put them in order.'); await say('…I don’t know what I’ll do in the morning.'); const a = await pick('There’s a page left.', 'You could go outside.'); await say(a ? 'Let’s not be hasty.' : 'There is, isn’t there? I always leave one. I have never known who for.'); give('jacaranda', 2); give('hydrangea', 5); give('delphinium', 3); return; }
        if (broke) { f.broke = 1; await say('Ah. You found the broken one. Yes.'); await say('There were two of them, you see. When they set out. And everything we have is about the one.'); await say('I used to think it was damp. But it’s the same half every time. You don’t lose the same half of a thing by accident.'); const a = await pick('Who was the other one?', 'Maybe nobody had a word for it.'); await say(a ? 'I hadn’t thought of that. You couldn’t write it down, could you? You’d just have to leave a gap.' : 'If I knew that, I’d have a very different sort of library.'); }
        else await say(['Go on. Slowly. I’m writing.', 'Is that how it goes? I had that the wrong way round.', 'Yes. Yes, that fits. That fits with the damp one.', 'I shall need a new shelf. I’ve been hoping to need a new shelf.'][n % 4]);
        const k = n - from; give(pickOne(['nigella', 'hydrangea', 'morningglory', 'cornflower']), 2 + k * 2); if (n >= 6 && !f.pTree) { f.pTree = 1; give('jacaranda', 1); } return;
      }
      await say(nth('perse', [`That’s ${n || 'none'} of the fourteen. I’m not hurrying you. I am standing here with a pen, that’s all.`, 'People come in and ask for the book about Blue. I say, which? They say, the right one.', 'It smells like this because of the sea. It is reading the bottom shelf.', 'I did go outside, on a Wednesday. It was all right. There was a lot of it.', 'The guidebook? I wrote the guidebook. What’s wrong with it?']));
    },

    zaffre: async ({ say, pick, give, tell }) => {
      const f = F(), K = B.at.kiln;
      if (!B.s.met.zaffre) {
        await say('Mind the heat. It’s blue in the middle. That’s the bit that bites.'); await say('You’re the one who fell. Watchet’s told me. Watchet’s told me three times.'); { const g = body('smalt'); await say((g && Math.hypot(g.x - P.x, g.z - P.z) < 25 ? 'That’s my girl, over there. Small.' : 'You’ll have seen my girl, out on the road. Small.') + ' You can see the road through her, a bit.'); }
        await say('She’s glass. I made her. It was the best blue I ever had, that batch, and I thought, I’m not wasting this on a jug.'); await say('Nobody told me it doesn’t keep, that sort. It goes. From the edges. She was like the middle of the sky when she was new.');
        const a = await pick('Can it be mended?', 'Does she know?'); await say(a ? 'Some days. Those are the hard ones. Not for her.' : 'No. There’s nothing you could think of that I haven’t thought of at four in the morning.'); await say('What I’d like is for her to get home of an evening. That’s the size of it, now. She can’t hold the way in her head.'); await say('She’ll stop for a flower, though. She’s always stopped for a flower.');
        await say('If there were some along the last bit of the road, by here. Seven, or eight. She’d come along them like stepping stones.'); f.zAsk = 1; give('forgetmenot', 8); return;
      }
      if (B.s.word && f.smalt && !f.zWord) { f.zWord = 1; await say('She came in last night and said a word. I’d never heard it. She said, that’s what Near is.'); await say('Every word that’s gone out of that girl, I’ve watched it go. I know the list.'); await say('That’s the first one I ever saw come in.'); return; }
      if (!f.smalt && f.zAsk && near('forgetmenot', K.x, K.z, 75) >= 7) { f.smalt = 1; await say('She came home by herself.'); await say('I was at the door with my coat on, to go and look. And she came up the road stopping at every one, and in past me, and asked what was for tea.'); await say('She wanted to know who planted them. I told her. She was so pleased.'); await say('I’ll tell her again tomorrow, and she’ll be so pleased again. I used to mind that sort of thing.'); give('delphinium', 3); give('nigella', 5); return; }
      if (f.smalt) { await say(nth('zaffre', ['She asked who planted them. I told her.', 'She’s in. She’s been in since dusk. She counted them on the way and got nine. There are more than nine. I didn’t say.', 'I’ve started a new batch. Just jugs.', 'You learn to have the same conversation as if it was a good one. It is a good one. That’s the thing I hadn’t noticed.'])); return; }
      const have = near('forgetmenot', K.x, K.z, 75); await say(have ? `I see you’ve put some in. She found ${have === 1 ? 'the first one' : 'the first few'}. She sat down by it and forgot to go on. A few more, close enough to see one from the last.` : nth('zaffre', ['Forget-me-nots. Along the road, near here. She likes the small ones.', 'She was out till the stars last night. She said she’d been talking to a gate.']));
    },

    smalt: async ({ say, pick, tell }) => {
      const f = F(), n = B.s.met.smalt || 0, a0 = body('smalt'), by = a0 ? near('forgetmenot', a0.x, a0.z, 14) : 0;
      if (!n) { await say('Hello. You’re very… what are you?'); const a = await pick('I’m Near.', 'What are you?'); await say(a ? 'I’m glass. You can knock on me if you like. Not hard.' : 'Yes. I can see that.'); await say('I’m going home. I know where I live. I just don’t know where it is.'); await say('It’s warm, and there’s somebody there who’s cross with a fire.'); const b = await pick('It’s that way.', 'What do you remember?'); await say(b ? 'The last bit. I always remember the last bit. This is the last bit.' : 'Is it? Thank you. I’ll remember that.'); if (!b) await tell('She sets off the other way.'); return; }
      if (B.s.word && !f.sWord) { f.sWord = 1; await tell('She stops. She looks at your coat for a while with her head on one side.'); await say('{Word}.'); await pick('You remembered.'); await say('Is that what that was?'); await say('There’s a lot more room in here than there used to be. I think it found somewhere to sit.'); return; }
      if (B.s.word) { await say(nth('smalt', ['Hello, {word}.', 'I don’t know your name. But I know what you are.', 'My mum tells me things, in the evenings. I can’t tell you what. They’re nice.'])); return; }
      if (by && !f.sFlower) { f.sFlower = 1; await say('What are these called?'); await pick('Forget-me-nots.'); await say('That’s a lot to ask of somebody.'); await say('They’ve got a bit in the middle that’s like you. Did you know that?'); return; }
      if (f.smalt) { await say(nth('smalt', ['I just follow the small ones. I don’t know who put them there. Somebody who knew me, I should think.', 'I got home yesterday. I must have, because I was there this morning.', 'Do you ever go in a room and forget what you came in for? It’s like that, but it’s all rooms. Some of them are lovely.'])); return; }
      await say('Have we met?'); const a = await pick('Yes.', 'No.');
      if (a) { await say('Well, we have now.'); return; }
      await say('Was it nice?'); const b = await pick('Very.', 'You told me you were glass.'); await say(b ? 'I tell everybody that. It saves them being surprised.' : 'Oh, good. I do wonder what I’m like.');
    },

    bent: async ({ say, pick, give, tell }) => {
      const f = F(), b = body('bent') || B.at.bent;
      if (!B.s.met.bent) { await say('No.'); await say('…No.'); await say('Hello. No.'); await say('There’s this one, and there’s this one, right next door to it. And there’s one in the crack between them. I had it once. Somebody shut a gate.'); const a = await pick('What does it sound like?', 'What’s wrong with the other two?'); await say(a ? 'Nothing. Nothing’s wrong with them. They’re very sure of themselves.' : 'If I could tell you that I could go home.'); await say('What I want is something that rings and doesn’t agree with itself. Bluebells would do it. Five or so, round here, where I can hear them argue.'); f.bentAsk = 1; give('bluebell', 6); return; }
      if (B.s.word && !f.nWord) { f.nWord = 1; await say('I heard something come up this morning. It was like a note, but it was the whole sky.'); await say('What do you call it?'); await pick('{Word}.'); await say('{Word}. Hm.'); await say(/orange$/i.test(word()) ? 'That’ll be a devil to rhyme.' : 'I can do something with that.'); return; }
      if (!f.bent && near('bluebell', b.x, b.z, 16) >= 5) { f.bent = 1; if (B.audio && B.audio.music && B.audio.music.bent) B.audio.music.bent(true); await tell('He plays the one, and then the other. The bluebells lean in. For about as long as a breath, there is something between them.'); await say('There.'); await say('No, don’t clap. You’ll frighten it.'); await say('People will tell you it’s a sad note. It’s not sad. It just isn’t going to pretend.'); give('morningglory', 5); give('hydrangea', 3); return; }
      if (f.bent) { await say(nth('bent', ['Lost it again.', 'I can go there whenever I like now. I just can’t stay. That’s all right. You couldn’t live in it.', 'Do you hear the lake? It’s been holding the same chord since I got here. It can’t decide which way to go. I play it both ways, to help.'])); return; }
      await say(nth('bent', ['Not that one.', 'Five bluebells. Round here. They don’t have to be in tune. I’d rather they weren’t.', 'That was nearly it. That was your boots.']));
    },

    satin: async ({ say, pick, give, tell }) => {
      const f = F(), have = Object.keys(B.s.things).filter(k => B.s.things[k]), gave = f.satin || 0, n = have.length;
      if (!B.s.met.satin) { await say('Don’t touch that. That’s arranged.'); await say('I collect blue things. That’s what we do, in my family. One peg. One bottle top. You put them out on the lawn, and you stand back, and they sing.'); await say('And then I came here.'); await say('Look at it. LOOK at it. Where do I START?'); await say('I did the beach. I did it a grain at a time. I got as far as my foot.'); await tell('He walks round you, once, with one eye and then with the other.'); await say('You’re not one. You’re not one at ALL. Don’t go anywhere. I can rest my eyes on you.'); await say('I’ll tell you what I’m after. Things that aren’t from here. You’ll know them when you see them. They’ve been in somebody’s pocket.'); await say('Bring me those. I’ve got seeds. I only eat round them.'); if (!n) return; }
      if (B.s.word && !f.tWord) { f.tWord = 1; await say('I’ve gone off blue.'); await say('There is ONE {word} thing in the whole world, and you are WEARING it.'); await say('I’m not sleeping.'); return; }
      if (n > gave) {
        const fresh = have.slice(gave); f.satin = n; f.satinList = have; await say(`${B.words.things[fresh[0]].name}!`); await say(pickOne(['Oh, that’s been somebody’s. That’s been somebody’s for YEARS.', 'Look at the wear on that. You can’t fake that.', 'Somebody has turned their whole house over looking for this.', 'That goes there. No. There. No. I need to lie down.'])); if (fresh.length > 1) await say(`And ${fresh.length === 2 ? 'another' : (fresh.length - 1) + ' more'}! Don’t rush me. Don’t RUSH me.`);
        const at = k => gave < k && n >= k; if (at(3)) give('agapanthus', 4); if (at(6)) give('delphinium', 4); if (at(10)) give('hydrangea', 5); if (at(14)) give('jacaranda', 2); if (at(18)) give('bluegum', 3); give(pickOne(['cornflower', 'nigella', 'borage', 'bluebell']), 2 + fresh.length);
        if (n >= 24) { await say('That’s all of them. That’s every one there is.'); await tell('He looks at it for a long time.'); await say('It’s finished.'); await say('I hate it.'); await say('Stand back, I’m going to knock it all over and start again. This is the best bit.'); } return;
      }
      if (n >= 24) { await say(nth('satin', ['I’ve put the peg first this time. It’s a completely different piece.', 'I had it finished again on Tuesday. I got out of there fast.', 'You were right about the teacup. You didn’t say anything, but you were right.', 'Hold your sleeve up. Just for a minute. Thank you. That’s better.'])); return; }
      await say(nth('satin', [`${n} of them. Out of, I should say, twenty-four. You get a feel for it.`, 'They turn up in wet places and high places and places somebody was happy.', 'Is that a cloud? It’s arranged all WRONG.', 'I shut my eyes and it’s still blue in there. How is it still blue in there?', 'Hold your sleeve up. Just for a minute. Thank you. That’s better.']));
    },

    tuesday: async ({ say, pick }) => {
      if (B.s.word && !F().uWord) { F().uWord = 1; await say('{Word}. Yes. I know.'); await say('I’ve been lying here with my eyes shut in the sun my whole life. What did you think I was looking at?'); return; }
      const l = ['You’re standing in my sun.', 'I was over there on Monday.', 'I’d put my tongue out at you, but you’d only enjoy it.', 'In other places I’m the only blue thing for miles, and it’s inside my mouth. Here I’m just a lizard. It’s been a rest.', 'People come through here asking what Blue is like. It’s like this.', 'You’ve been up, have you? Don’t tell me what’s there. I’ll be up myself by spring.', 'I’ve seen you flying. Very nice. Have you tried being warm?', 'The trick with gods is to let them finish.', 'Everyone wants to get there. I got here. Nobody’s ever written a guidebook to that.'];
      if (all() && !F().uSit) { F().uSit = 1; await say('All seven.'); await say('And now you’re going to go and look somewhere else, I expect.'); await say('You could sit down. I’ve been saying so for years. Not out loud.'); return; }
      await say(l[(B.s.met.tuesday || 0) % l.length]);
    },
  };
  const FOLK = ['Lovely blue day.', 'We had a bit of cloud. It was blue.', 'Have you been up to the lake? Has it said anything?', 'My cousin went looking for Blue. That’s her, just left of the big hill. She’s doing well.', 'There’s a smell before the whale comes over. Like a cupboard.', 'Don’t go near the Slip. My brother went near the Slip. He had a marvellous time.', 'I don’t want to be rude, but you’re very easy to see.', 'I painted my door blue. Then I couldn’t find it for a week.', 'The gods? I don’t bother with them. They’ve never been any trouble.', 'It gets very blue about seven. You’ll want a coat. Oh, you’ve got one.', 'If you’re going up the mountain, take something to sit on.', 'The penguins come up at dusk down at the Late Beach. You’re not to help them.'];
  const FOLK2 = ['Did you see it? This morning? I got the children up.', '{Word}! That’s right, isn’t it? I’ve been practising.', 'I always thought morning was just a lighter sort of night.', 'My cousin’s turned round. You can see her face. She’s coming home.', 'I opened the shutters and the whole kitchen was {word}. I just stood there with the kettle.', 'I’ve looked at my hands in it. They looked like yours.', 'You’d think it would have clashed.'];
  let fk = 0; T.folk = async ({ say }) => { const l = B.s.word ? FOLK2 : FOLK; await say(l[fk++ % l.length], 'folk'); };

  /* ---------- the gods ---------- */
  const gift = async id => { const g = B.words.gods[id].gift; B.s.gods[id] = 1; B.s.gifts[id] = 1; B.emit('gift', id); await ui('card', { kicker: 'You have been given', title: g.title, text: S.fill(B.touch ? g.text.replace('press C', 'press the sitting-down button').replace('Hold Space', 'Hold the jump button') : g.text) }); if (all() && !F().sat7) { F().sat7 = 1; F().toldSit = B.t; } };
  const G = {
    nothing: async ({ say, pick, tell }) => {
      if (B.s.gods.nothing) { await say(nth('nothing', ['Oh, you’ve come back. Or I have. One of us was never away.', 'People keep putting things up here. Kites. Hopes. I give them back.', 'It’s very quiet, isn’t it? I do it myself.'])); return; }
      await say('Hello.'); await tell('There is nobody there.'); await say('No, there isn’t, is there? Do sit down. Or don’t. I shan’t see.'); const a = await pick('Who said that?', 'Where are you?'); await say(a ? 'Where you’re looking. Keep looking. No, past that. That’s it, that’s me, you’ve got me exactly.' : 'Nobody. I’m Nothing-There. It’s a description.');
      await say('People look up and say, isn’t the sky blue. And there’s no sky. You could go up and up with a jar and never fill it. But they’re quite right. It is blue.'); await pick('Have you met Blue?');
      await say('Oh, yes. Blue came through first thing. You’d expect to go straight through me. Everyone does. Blue bumped into me. I was so flattered.'); await say('So I can tell you what Blue is. Blue is a way of not being there. You get it by adding up a great deal of nothing. You can’t find it because it’s doing it properly.');
      await say('There was somebody with it, that first morning. They went past me like I wasn’t here. Which is fair.'); await say('It was warm, though. I do remember it was warm. I looked round, and it had gone.'); await say('I’d like to give you something, and I’ve only got nothing. Have some of that. It doesn’t weigh much, and it goes on for ever.'); await gift('nothing');
    },
    overseas: async ({ say, pick, tell }) => {
      const f = F();
      if (B.s.gods.overseas) { await say(nth('overseas', ['I have a piece of me by the sea. It writes. It has nothing to say. I am very pleased for it.', 'You may lean on me. There is a charge. No. There is no charge.', 'What am I worth today? No. Do not tell me. I have stopped asking.'])); return; }
      if (f.carry === 'carrying') { await say('You are still here. With me on your back. I had understood there was to be a sea.'); return; }
      await say('How much have you got?'); const a = await pick('Nothing, really.', 'I’m not buying.'); await say(a ? 'Everyone is buying.' : 'Then you may look. Looking is free. It did not use to be.'); await say('I am Overseas. I am stone all the way through, and I am this colour all the way through, and people have died of wanting me.');
      await say('You will ask me about Blue. Blue is the most expensive thing in the world. It comes from very far away and it costs a year of someone’s life. If it were close by, it would not be Blue. It would be a rock.'); await pick('You’re quite close by.'); await tell('There is a long silence. Some gravel falls.'); await say('Yes.');
      await say('They call me Overseas, because I was carried there. In bags. For six thousand years. Every ceiling, every cloak. And do you know what I have never seen?'); await pick('The sea.'); await say('The sea.'); await say('I ask, and they say, it is wet. They say, you would not think much of it. I should like to be the judge of that.');
      await say('You are the only one who has ever come up here without a bag. Carry me down. A piece of me. I will know. It is all one stone.'); const b = await pick('All right.', 'Is it heavy?'); if (b) await say('It is the heaviest thing you will ever carry, and you will not be able to fly. It is also a compliment.'); await tell('It is about the size of a loaf, and it weighs what a church weighs.'); f.carry = 'carrying'; B.gods.carry(true); ui('toast', 'Carry it down to the jetty, on foot.');
    },
    vat: async ({ say, pick, tell, give }) => {
      const f = F(), v = B.at.vat;
      if (B.s.gods.vat) { await say(nth('vat', ['Hold that. No, by the corners.', 'I’ve done nine hundred of these today. I couldn’t tell you which is the first and I couldn’t tell you which is the best. That’s how you know you’re working.', 'Look at your nails. That’s an honest day, that is.'])); return; }
      if (!f.vatAsk) {
        await say('Can’t shake hands. You’d never get it off. Sit on something you don’t like.'); await say('I’m Vat. This is the work. It goes in, it comes out, you hang it up. I’ve been in since before there was an in.'); await tell('The hands come up out of the pool holding a cloth. They are not blue. Then the wind gets to them, and they are.'); await pick('How do you do that?');
        await say('I don’t. Everybody thinks it’s in the pot. It’s not in the pot. It comes out of there looking like something you’d scrape off a boat. It’s the air does it. It’s the taking out.'); await say('So if you’ve come up here to ask me what Blue is: it’s what happens when you stop. When you lift a thing out and hold it up and leave it be a minute.');
        await say('I met Blue the once. Came through sideways, knocked into every line of washing I had, said sorry to each one. And there they all were. Finished.'); await say('Now then. I’m running low. Woad. It’s a plant, about so high, nothing to look at. You put me three in, round the pool here, and see them grown, and I’ll see you right.'); f.vatAsk = 1; give('woad', 5); return;
      }
      if (near('woad', v.x, v.z, 34) >= 3) {
        await say('There, now. That’s a good strong…'); await say('Hang on. What’s that on the top of it?'); await pick('It’s flowering.'); await say('I know it’s flowering. That’s not one of ours. That’s not blue. I’ve had my arms in this plant since the world began and I’ve never seen it do that.'); await say('Mind you. I’ve never had one left long enough to flower.');
        await say('So that’s what’s been in it. All this time. The thing you make blue out of isn’t blue.'); await say('There was another one with Blue, you know. That day. Went straight down the middle of the yard and didn’t touch a thing. I thought, well, there’s somebody who doesn’t need anything doing to them.'); await say('Here. It’s only a knack. You put a thing in the ground, and then you take your hand away as if you meant it.'); await gift('vat'); return;
      }
      if ((B.s.seeds.woad || 0) + near('woad', v.x, v.z, 34) < 3) give('woad', 4); await say(B.s.plants.some(p => p[0] === 'woad' && Math.hypot(p[1] - v.x, p[2] - v.z) < 34) ? 'Coming along. Three, I said. Let them get their height.' : 'Three woad, round the pool. I’m not going anywhere.');
    },
    slant: async ({ say, pick, tell }) => {
      if (B.s.gods.slant) { await say(nth('slant', ['Better. You’ve been practising standing.', 'Do you like it? It’s the same as last time. You’ve moved.', 'Left a bit. I’m not telling you why.'])); return; }
      await say('Stop.'); await say('There. Don’t move. Don’t lean. I exist.'); await pick('(Don’t move.)'); await say('Oh, that’s much better than it usually goes. People walk straight through me and say, what a lot of old leaves.'); await say('I want one thing understood. There is no blue in me. None. If you took me to pieces, and people have, you would have a spoonful of dust.');
      const a = await pick('Then what am I looking at?', 'You look blue to me.'); await say(a ? 'Of course I do, from there. You should see me from there. I never have.' : 'An arrangement. I’m very small shelves. The light comes in and gets confused, and the only one who comes out again is Blue.');
      await say('So: Blue is an angle. I’ve met it, and that is all it is. It is somebody standing in the right place, looking at something that isn’t there, and being quite correct.'); await say('It told me it was a relief. It said, nobody ever looks at me from the right place. They always look from here.');
      await pick('Was anyone with it?'); await say('What? Oh. The other one. You couldn’t do anything with the other one. It looked exactly the same from everywhere. It came at you head on, no mystery at all.'); await say('I found it terribly attractive.'); await say('Take this. If you stop still, and look at a thing a bit sideways, it tends to give itself away. You can go now. Everything will fall apart when you do, it’s quite all right, I’m used to it.'); await gift('slant');
    },
    metres: async ({ say, tell, pick }) => {
      if (B.s.gods.metres) { await say(nth('metres', ['We are all still here. We counted. Then we lost count. Then we were the sea for a bit.', 'One of us says hello. The rest of us agree.', 'You are about two thirds us. Did you know?'])); return; }
      await say('One of us is nothing. You could look right through us and say, there is no blue in that. But there are a great many of us, and we add up.'); await tell('It is the first time they have got to the end of the sentence. There is some splashing.'); await pick('I couldn’t see any blue in you, one at a time.'); await say('No. Nobody can. It is there. It is so faint that each of us thought we were the only one who hadn’t got any.');
      await say('That is a thing people do. Drops do it as well.'); await say('We have met Blue. It bumped into us, every one, and said sorry to every one, it took years. We were most of it, by the end.'); await say('So Blue is not one of anything. You will not find it by looking for it. It is what you get when none of you go home.');
      await pick('And the other one?'); await say('It came in with Blue, and it did not get far. It is very easily tired, in us. A few metres. It went dimmer, and dimmer, and it was very polite about it.'); await say('We think about that. We do not think we were kind.'); await say('Take this. When you put one down, there will be more than one. It is the only thing we know how to do.'); await gift('metres');
    },
    mistook: async ({ say, pick, tell }) => {
      if (B.s.gods.mistook) { await say(nth('mistook', ['You fell in AGAIN? On purpose? You’re a natural.', 'I’ve built you a chair! It’s a ladder. I’ve built you a ladder!', 'I had an idea. It got out.'])); return; }
      await say('Oh, WELL DONE! You fell off!'); await say('Nobody ever falls off properly! They climb down. With ropes! And they say, hello, we’ve come to see the god. And I say, well, you’ve come the wrong way. That’s not how you get here.'); const a = await pick('It was an accident.', 'I did it on purpose.'); await say(a ? 'Even BETTER! A mistake you meant!' : 'YES. Me too!');
      await say('I’m Mistook! I was going to be something else. There was a man, and he was making the OTHER one. You know. The loud one. And somebody’d borrowed his pot! And he put it on the fire and out I came, and he looked in, and oh, his FACE.'); await say('He cried for an hour. Then he sold me to absolutely everybody.');
      await pick('Have you met Blue?'); await say('Met it? We’re the same thing! Blue’s a mistake! It set off for home and got it wrong straight AWAY, and it kept on getting it wrong, over and over, and look!'); await tell('Several arms are flung out, at the walls, and the stairs that go nowhere, and the small round piece of sky.'); await say('Best wrong turning anybody ever took.');
      await say('Do you know what I think about, though? At night. What he was TRYING to make.'); await say('He wanted it so much. It must have been wonderful. I look at the pot sometimes, and I think, sorry.'); await tell('It looks at your coat for rather a long time, with most of its eyes.'); await say('I bet it was something like that.'); await say('Here! Have this! I don’t know what it does! It’s something to do with landing!'); await gift('mistook');
    },
    hour: async ({ say, pick, tell }) => {
      if (B.s.gods.hour) { await say(nth('hour', ['You again. Good. I can’t stop.', 'I saw your garden, from the end of the light. It looked well. Everything does, at this time.', 'Walk with me a bit. You needn’t say anything. Nobody ever does, at this time of day.'])); return; }
      await say('This is as far as it goes.'); await pick('You could sit down for a minute.'); await say('I couldn’t, you know. I’ve looked into it.'); await say('I’ve been coming along behind since there was a behind. Something goes over the edge there, just before I get here. I’ve never caught up with it. I’ve never seen its face.'); await say('But the light I’ve got on is the light off its back.');
      await say('So when they ask me what Blue is, I say, it’s what’s left. It’s late. It’s when the other one has gone in, and nobody has put a lamp on yet, and for a few minutes everything looks the way you’ll remember it.'); const a = await pick('Doesn’t it make you sad?', 'What was the other one like?'); await say(a ? 'The ground’s still warm where it’s been. Take your boots off. There. That.' : 'It makes everybody sad. They come out on their steps specially.');
      await say('I’m nearly gone. Take this, I’ve never been able to use it. It’s staying. You just sit down, and let it be whatever time you want.'); await say('Look after your…'); await tell('It is quite dark.'); await gift('hour');
    },
    once: async ({ say, pick, give }) => {
      if (B.s.gods.once) { await say('Oh! Is it tonight? It’s tonight. You came back. People don’t, you know. They say they will, once in a while, and then it turns out that’s me.'); give('moonflower', 3); return; }
      await say('Oh! Is somebody… is it tonight? It is, isn’t it? I always forget how seldom I am.'); await say('I’m not one of the seven. They did ask. I missed the meeting.'); await say('You can ask me something. I save up for it.'); const a = await pick('Is Blue lonely?', 'What am I?', 'Do you mind, only being here now and then?');
      await say(a === 0 ? 'I don’t think it’s ever been in one place for long enough. It’s more that it’s homesick in every direction at once.' : a === 1 ? 'You’re what’s left over. I don’t mean it badly. Somebody took Blue out of the light, and there you were.' : 'People say it as if it means never. It doesn’t. It means every so often. I’ve built my whole life in there.'); await say('Would you put these in for me? They won’t do anything. And then one night they will.'); give('moonflower', 5); B.s.gifts.once = 1; B.s.gods.once = 1; B.emit('gift', 'once');
    },
  };

  /* ---------- the end ---------- */
  function outlook() {                                                          // which way anybody sitting here would end up facing: far off, and preferably water
    let best = 1e9, yaw = P.yaw; const L = B.land;
    for (let i = 0; i < 32; i++) { const a = i/32 * Math.PI*2, s = Math.sin(a), c = Math.cos(a); let up = -.05, sea = 0; for (const r of [2.5, 5, 9, 16, 30, 60, 120, 240]) { const x = P.x + s*r, z = P.z + c*r, h = Math.max(L.h(x, z), L.water(x, z)); up = Math.max(up, (h - P.y - .9) / r); if (r < 20 && L.solid(x, P.y + 1, z)) up = Math.max(up, .6); if (r > 40 && L.h(x, z) < 0) sea += .07; }
      if (L.solid(P.x - s*4.2, P.y + 1.4, P.z - c*4.2) || L.h(P.x - s*4.2, P.z - c*4.2) > P.y + 1) up += .5; const cost = up * 3 - sea + Math.abs(B.turn(P.yaw, a)) * .06; if (cost < best) { best = cost; yaw = a; } } return yaw;
  }
  async function ending() {
    const f = F(), blue = B.gods && B.gods.blue; if (S.ending || !blue) return; S.ending = true; S.goal = undefined; B.sky.speed = 1; P.busy++; ui('hud', false); ui('bars', true); const music = B.audio && B.audio.music; if (music) music.mood('blue');
    const L = async t => { blue.talking = 1; await ui('line', 'blue', S.fill(t)); blue.talking = 0; }, shot = k => { const h = blue.shot(k), low = innerWidth < innerHeight; h.at = h.at.slice(); h.at[1] -= k === 'behind' ? .55 : 0; if (k !== 'behind') for (const i of [0, 1, 2]) h.eye[i] = h.at[i] + (h.eye[i] - h.at[i]) * 1.18; if (low) { for (const i of [0, 1, 2]) h.eye[i] = h.at[i] + (h.eye[i] - h.at[i]) * 1.35; h.eye[1] = Math.max(h.eye[1], B.land.h(h.eye[0], h.eye[2]) + .5); } B.cam.hold = h; };
    B.cam.hold = { eye: B.cam.eye.slice(), at: B.cam.at.slice(), fov: .8 }; const face = outlook(), t0 = B.t; while (Math.abs(B.turn(P.yaw, face)) > .02 && B.t - t0 < 4) { P.yaw = B.dampAngle(P.yaw, face, 1.8, 1/60); await wait(.016); } await wait(1); shot('behind'); await blue.arrive(); await wait(1.2);
    await L('Is this anyone’s?'); await ui('choose', ['No.', 'It’s yours, if you like.']); await wait(.8);
    await L('I’ve been past here. I’ve been past everywhere. I’ve never stopped.'); shot('side'); await L('You’re easy to find. Everything I look at gets further off. And there you were, not doing it.'); await L('They’ll have told you about me, I expect.');
    const a = await ui('choose', ['They said you were nothing.', 'They said you were a mistake.', 'They all said something different.']); await L(a === 0 ? 'That’s Nothing-There. Lovely manners. Yes, that’s true.' : a === 1 ? 'That’ll be Mistook. Yes. That’s true.' : 'Yes. That’s all true.');
    shot('behind'); await L('I was only going home. That was all it was. We set off together, the lot of us, all at once, very fast.'); await L('And I kept bumping into things. And I’d say sorry. And by the time I’d said sorry, the others were miles ahead.');
    await L('There was one with a long easy way of walking. It never bumped into anything. I used to hear it, up in front. And then I didn’t.'); await L('I thought, if I went far enough, in every direction, I’d be bound to end up where it was.'); await wait(1.6);
    shot('close'); await L('Can I ask you something?'); await L('What is that, that you’re wearing?'); const b = await ui('choose', ['It’s a coat.', 'Nobody knows. There isn’t a word.']); if (b === 0) await L('I know coats. I mean what it is. What it’s like. We haven’t got one.');
    await L('I’ve listened everywhere, and nobody’s got a word for it. You’d better have one. You can’t go about the place being called “that”.'); let w = ''; while (!w) w = ((await ui('ask', 'What is it called?', { max: 24, button: 'Say it' })) || '').replace(/\s+/g, ' ').trim(); B.s.word = w; B.emit('word', w); await wait(.9);
    await L('{Word}.'); await L('…{word}.'); await L('It’s warm. When you say it.'); await wait(1); shot('behind'); await L('That was the one up in front. That was the colour of its back.'); await wait(1.2);
    await L('When I’ve gone everywhere. When I’ve bumped into every single thing there is, and there’s none of me left to go any further. What’s still there is you.'); await L('Every evening. And I never knew, because I was always off being the sky.'); await L('You weren’t ahead of me at all. You were what was left when I’d gone.');
    const c = await ui('choose', ['I came back.', 'I wasn’t going anywhere.', '(Sit there.)']); await L(c === 0 ? 'So I see.' : c === 1 ? 'No. That was me.' : '…'); await wait(1.2);
    await L('I don’t think I’m going to get home, you know.'); await L('I think I might have done it by accident. I think this might be it. I’ve been here ages.'); await L('It’s got a lake.'); await wait(.8); await L('Stay a bit. It’s nearly morning.');
    /* the world goes flat blue, and when it comes back it is just before sunrise, by the sea, facing east */
    await flat(1, 3.2); const at = S.dawnAt; B.sky.hold = null; B.sky.hour = 5.15; if (blue.leave) await blue.leave(true); P.mode = 'walk'; P.put(at[0], at[1], undefined, at[2]); P.mode = 'sit'; P.sat = 0; await blue.arrive(true); f.warm = 1; B.sky.warm = 1; B.sky.speed = 1.5; B.cam.snap = true; shot('behind'); await wait(.6); await flat(0, 4); await wait(5);
    if (music && music.finish) music.finish(); await until(() => B.sky.hour > 6.12); await wait(2.5); await L('Oh.'); await wait(4); await L('Look at that.'); await wait(3); await L('{Word}.'); await wait(9); shot('side'); await L('I’d better get on. I’m the sky in a minute.'); await ui('choose', ['Where will you be?']); await L('Well.'); await L('Everywhere.'); shot('behind'); await blue.leave(); B.sky.speed = 1; f.ended = 1; B.keep(); await wait(3);
    await ui('credits', [B.words.title, 'You can’t.', 'You sit down, and it comes.', '', 'Made by Claude, an AI, in December 2026.', 'It was given a word, and some time, and told it could make anything it liked.', '', 'The world is still here. So is the lake. It has made up its mind.']);
    ui('bars', false); ui('hud', true); B.cam.hold = null; B.cam.yaw = P.yaw; B.cam.pitch = .2; B.cam.snap = true; P.busy = Math.max(0, P.busy - 1); S.ending = false; if (music) music.mood('calm'); B.keep();
  }
  S.dawnAt = [676, 160, 1.93]; S.end = ending;
  const until = fn => new Promise(r => untils.push([fn, r])), untils = [];
  const flat = (to, secs) => { const from = B.gl.post.uFlat, t0 = B.t; return until(() => { const k = B.clamp((B.t - t0) / secs); B.gl.post.uFlat = from + (to - from) * B.smooth(0, 1, k); return k >= 1; }); };

  /* ---------- what the guidebook suggests ---------- */
  S.hints = () => {
    const s = B.s, f = s.flags, h = [];
    if (!s.met.watchet) return ['Somebody small is waving at you from the jetty.'];
    if (f.ended) { h.push('You have got there. You can stay as long as you like.'); if (!s.gods.once) h.push('Every so often the moon is blue. There is a ring of stones on an islet in the east, and somebody shy.'); }
    else if (all()) return ['You have met all seven. None of them agree. There is nowhere left to go.', 'You could sit down.'];
    else {
      h.push(`Seven gods have met Blue. You have met ${['none', 'one', 'two', 'three', 'four', 'five', 'six', 'all'][GODS.filter(g => s.gods[g] || s.met[g]).length]} of them.`);
      const g = {
        vat: f.vatAsk ? 'Vat wants three woad plants grown beside the top pool.' : 'East: a hill cut into steps, with water on it that gets darker as you climb.', mistook: 'North-west of the lake there is a hole. Falling into it is said to be the only way in. Flying does not count, and nor does climbing.',
        overseas: f.carry === 'carrying' ? 'You are carrying a piece of a god to the sea. The jetty would do. It talks.' : 'There is a road up the mountain to a quarry. Something in it is larger than a quarry ought to have.', slant: 'In the west wood there is a worn place on the ground, as if a great many people had stood in exactly one spot.',
        metres: S.drops ? `Up on the ice, something is trying to finish a sentence. You have ${S.drops} of its twelve words.` : 'Up on the ice, something keeps starting a sentence.', hour: 'At dusk, somebody very tall walks out along the western sandbar. They do not wait.', nothing: 'Islands have come loose above the lake. The top one is said to be empty. People say it as if it were a warning.' };
      for (const k of ['vat', 'mistook', 'overseas', 'slant', 'hour', 'metres', 'nothing']) if (!s.gods[k]) h.push(g[k]);
    }
    if (f.poppy && !f.poppySeen) h.push('Bice would like to see a blue poppy, up where it is all wind.'); if (f.zAsk && !f.smalt) h.push('Zaffre would like forget-me-nots along the last of the road to the kiln. Seven, or eight.'); if (f.bentAsk && !f.bent) h.push('Bent would like five bluebells to argue round his seat by the lake.'); if (s.things.airmail && !f.letter) h.push('You have a letter for whoever keeps the light on.');
    if (s.met.perse && count(s.stories) < 14) h.push(`Perse has a pen ready. You have read ${count(s.stories)} of the fourteen stones.`); if (s.met.satin && count(s.things) < 24) h.push(`Satin is after things that have been in somebody’s pocket. You have found ${count(s.things)} of twenty-four.`); return h;
  };

  /* ---------- beginning ---------- */
  S.begin = async () => {
    const s = B.s; let fresh = !s.met.watchet; const hour = s.hour; let jumped = null; try { jumped = sessionStorage.getItem('blue-new'); sessionStorage.removeItem('blue-new'); } catch (e) {} P.busy++; S.titling = !jumped; ui('hud', false); B.audio && B.audio.music && B.audio.music.mood('title');
    if (!jumped) { const r = await ui('title'); if (r === 'new' && s.last) { B.forget(); B.noSave = true; try { sessionStorage.setItem('blue-new', '1'); } catch (e) {} location.reload(); return; } if (r === 'new') fresh = true; }
    await ui('fade', 1, .9, '#e8f0f5'); S.titling = false; B.view = null; P.busy = Math.max(0, P.busy - 1); ui('hud', true); B.audio && B.audio.music && B.audio.music.mood('calm');
    if (fresh || !s.at) { B.sky.hour = 8.2; P.x = 70; P.z = 790; P.y = 400; P.vx = 0; P.vy = -4; P.vz = -4; P.yaw = Math.PI; B.cam.yaw = Math.PI; B.cam.pitch = .9; P.mode = 'air'; P.top = 400; B.cam.snap = true; ui('fade', 0, 2.5, '#e8f0f5'); B.cam.settle = 1; await wait(1.6); const T = B.touch ? 'Touch' : ''; for (let i = 0; i < 40 && P.mode === 'air' && P.y > 6; i++) { if (i % 5 === 0) ui('toast', B.words.notes['open' + T]); await wait(1); } await wait(3); if (P.mode === 'glide') ui('toast', B.words.notes.dive); S.tips = ['walk', 'flap', 'run', 'sit']; if (B.touch) S.tips = ['touch']; if (B.fauna && B.fauna.whale && B.fauna.whale.cue) B.fauna.whale.cue(40); }
    else { B.sky.hold = null; B.sky.hour = hour; B.cam.snap = true; ui('fade', 0, 1.6, '#e8f0f5'); if (s.plants.length && Date.now() - s.last > 6e5) { await wait(2); ui('toast', B.words.notes.gone); } }
  };

  const level = b => (P.mode === 'walk' || P.mode === 'sit') && Math.abs(P.y - b.y) < 1.6;
  S.init = () => {
    if (B.at.beach) { B.at.penguins.x = B.at.beach.x; B.at.penguins.z = B.at.beach.z; B.at.penguins.y = B.land.h(B.at.beach.x, B.at.beach.z); }      // fauna.js found them a better beach
    const ids = Object.keys(T).filter(k => k !== 'folk');
    for (const id of ids) B.act.add({ at: () => { const b = body(id); return b ? [b.x, b.y + .5, b.z] : null; }, r: id === 'tuesday' || id === 'satin' ? 2.8 : 2.9, label: () => B.s.met[id] ? 'Talk to ' + B.words.names[id] : 'Say hello', when: () => { const b = body(id); return b && !b.hidden && !S.talking && !S.ending && level(b) && B.t > (S.quietUntil || 0) && (B.s.met.watchet || id === 'watchet'); }, go: () => talk(id, T[id]) });
    if (B.actors && B.actors.people) for (const id in B.actors.people) if (!ids.includes(id) && id !== 'near') { const b = B.actors.people[id]; B.act.add({ at: () => [b.x, b.y + .5, b.z], r: 2.5, label: 'Say hello', when: () => !S.talking && !S.ending && level(b) && B.t > (S.quietUntil || 0) && B.s.met.watchet, go: () => talk(id, T.folk) }); }
    for (const id in G) B.act.add({ at: () => { const g = god(id); if (!g) return null; const a = g.at(); return a && g.near() ? [P.x + (a[0]-P.x)*.01, P.y + .5, P.z + (a[2]-P.z)*.01] : null; }, r: 3, label: () => id === 'nothing' && !B.s.gods.nothing ? 'Say hello to nobody' : (B.s.gods[id] || B.s.met[id] ? 'Talk to ' + B.words.names[id] : 'Say hello'), when: () => { const g = god(id); return g && g.near() && g.ready() && !S.talking && !S.ending && B.t > (S.quietUntil || 0); }, go: () => talk(id, G[id]) });
    B.act.add({ at: () => P.mode === 'sit' && B.s.gifts.hour && !S.ending && P.sat > 1 ? [P.x, P.y + .4, P.z] : null, r: 2, label: 'Stay until…', go: async () => { P.busy++; const i = await ui('choose', ['Early', 'The middle of the day', 'The blue hour', 'The middle of the night', 'I’m all right here.']); P.busy = Math.max(0, P.busy - 1); if (i < 4) S.goal = [6, 12, 18.7, 23][i]; } });
    if (F().carry === 'carrying' && B.gods && B.gods.carry) B.gods.carry(true); if (F().bent && B.audio && B.audio.music && B.audio.music.bent) B.audio.music.bent(true);
  };
  const CARRY = ['Is this it?', 'That is a path. I see. It has been walked on. So have I.', 'What is that smell? Salt. I approve of salt.', 'You are going round the puddles. I noticed. Thank you.', 'I have been told it is wet.', 'Stop a moment. No. Go on.'];
  const HOUR = ['Keep up. I’m not stopping. I don’t.', 'I’m here twice a day, and nobody is ever ready.', 'Don’t look at your feet. Look at that. That’s what I’m for.', 'You’ve got something of it about you. In the cloth. No, don’t tell me. I’m only here for the evening.', 'Nearly there. I’m always nearly there.'];
  B.on('drop', n => { S.drops = n; const W = ['one of us…', '…is nothing…', '…you could look…', '…right through us…', '…and say…', '…there is no…', '…blue in that…', '…but there are…', '…a great many…', '…of us…', '…and we…', '…add up.']; if (n >= 1 && n <= 12) murmur('metres', W[n-1], 4); });
  B.on('stone', id => { const t = B.words.stones[id]; if (!t) return; const first = !B.s.stories[id]; B.s.stories[id] = 1; P.busy++; ui('card', { kicker: first ? `Read off a stone. ${count(B.s.stories)} of fourteen` : 'Read off a stone', title: t.title, text: t.text }).then(() => { P.busy = Math.max(0, P.busy - 1); S.quietUntil = B.t + .4; }); B.keep(); });
  B.on('thing', id => { const t = B.words.things[id]; if (!t) return; P.busy++; ui('card', { kicker: `Washed up. ${count(B.s.things)} of twenty-four`, title: t.name, text: t.line, mesh: B.things && B.things.mesh ? B.things.mesh(id) : null }).then(() => { P.busy = Math.max(0, P.busy - 1); S.quietUntil = B.t + .4; }); B.keep(); });
  B.on('stray', n => { if (n === 1) ui('toast', B.words.notes.stray); else if (n % 5 === 0) ui('toast', B.words.notes.strayMore); });
  let edge = -99; B.on('edge', () => { if (B.t - edge > 25) { edge = B.t; ui('toast', B.words.notes.edge); } }); B.on('nobreath', () => { if (!F().tipBreath) { F().tipBreath = 1; ui('toast', B.words.notes.breath); } });

  let swam = 0, wrong = 0, been = null, hourSaid = 0, tip = 0, carried = 0;
  S.update = dt => {
    for (let i = waits.length - 1; i >= 0; i--) if (B.t >= waits[i][0]) { const r = waits[i][1]; waits.splice(i, 1); r(); } for (let i = untils.length - 1; i >= 0; i--) if (untils[i][0]()) { const r = untils[i][1]; untils.splice(i, 1); r(); }
    const f = F(), A = B.at;
    if (S.titling) { const a = .35 + Math.sin(B.t * .02) * .35, r = 150; const x = 60 + Math.sin(a) * r, z = 560 + Math.cos(a) * r * .9; B.view = { eye: [x, 34 + Math.sin(B.t * .05) * 4, z], at: [60, 30, 300], fov: .82 }; if (B.sky.hold === null) B.sky.hold = 7.2; return; } if (B.sky.hold === 7.2 && !B.dev) B.sky.hold = null;
    /* arriving somewhere */
    let here = null; for (const k in B.words.places) { const p = A[k]; if (!p) continue; const r = k === 'lake' ? 118 : k === 'peak' ? 90 : (p.r || 24) * 1.15; if (Math.hypot(P.x - p.x, P.z - p.z) < r) { const y = p.y === undefined ? B.land.h(p.x, p.z) : p.y; if (P.y > y + 60 || P.y < y - 40) continue; here = k; break; } } if (here !== been) { if (here && !P.busy) { been = here; if (!S.lastSaid || S.lastSaid[here] === undefined || B.t - S.lastSaid[here] > 150) { (S.lastSaid = S.lastSaid || {})[here] = B.t; ui('place', B.words.places[here]); } f['been_' + here] = 1; } else if (!here) been = null; }
    if (P.mode === 'swim' && !B.s.met.watchet && !B.dev && !P.busy && B.t > swam) { swam = B.t + 14; ui('toast', B.words.notes[B.touch ? 'swimTouch' : 'swim']); }
    /* Watchet comes running, once */
    if (!B.s.met.watchet && !B.dev && !P.busy && P.mode === 'walk' && !P.on && P.y > 0) { const w = body('watchet'); S.down = (S.down || 0) + dt;
      if (w && S.down > 2.2 && !S.talking) { let d = Math.hypot(w.x - P.x, w.z - P.z);
        if (!S.ran) { S.ran = true; if (d > 46) { const a = Math.atan2(A.jetty.x - P.x, A.jetty.z - P.z); let best = null; for (let i = 0; i < 9; i++) for (const r of [40, 28]) { const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, x = P.x + Math.sin(q) * r, z = P.z + Math.cos(q) * r, h = B.land.h(x, z), sc = Math.abs(h - P.y) * .4 + i * .5 + (h < 1 ? 99 : 0) + (B.land.normal(x, z)[1] < .75 ? 9 : 0); if (!best || sc < best[0]) best = [sc, x, z, h]; } w.x = best[1]; w.z = best[2]; w.y = best[3]; d = Math.hypot(w.x - P.x, w.z - P.z); } }      // saw you coming down, and was already on the way
        if (d < 3.4) talk('watchet', T.watchet); else if (w.goto && B.t > (S.chase || 0)) { S.chase = B.t + .8; w.goto(P.x + (w.x - P.x) / d * 1.9, P.z + (w.z - P.z) / d * 1.9, true); } } }
    if (S.tips && S.tips.length && B.s.met.watchet && !P.busy && P.mode === 'walk' && B.t > tip) { tip = B.t + 26; ui('toast', B.words.notes[S.tips.shift()]); }
    /* a stone, being carried */
    if (f.carry === 'carrying') { const q = A.quarry, j = A.jetty, tot = Math.hypot(q.x - j.x, q.z - j.z), left = Math.hypot(P.x - j.x, P.z - j.z), k = Math.min(CARRY.length, Math.floor((1 - left / tot) * (CARRY.length + 1.2))); if (k > (f.carrySaid || 0) && !P.busy) { murmur('overseas', CARRY[f.carrySaid || 0], 5); f.carrySaid = (f.carrySaid || 0) + 1; }
      if (left < 26 && !P.busy && (P.mode === 'walk' || P.mode === 'swim')) talk('overseas', async ({ say, pick, tell }) => { f.carry = 'done'; await say('Is that it?'); await pick('That’s it.'); await tell('It says nothing for some time. A wave comes in, and goes out again.'); await say('It is bluer than I am.'); await pick('It’s only water.'); await say('Is it expensive?'); await pick('No. It’s just lying there.'); await say('Just lying there.'); await say('For anybody.'); await tell('You feel it get lighter. Not much.'); await say('I had bright places in me, once. Flecks. When Blue came to me there was another one with it, and it went through and left those behind, and then they went out. I put the price up, to make up for it.'); await say('Put me down. Near it. No, nearer than that. There.'); await say('You had better have the weight. I shan’t be needing it. I am going to lie here for nothing.'); B.gods.carry(false); await gift('overseas'); }, { shot: false }); }
    { const m = god('mistook'); if (m && !B.s.gods.mistook && !m.ready() && m.near() && P.mode === 'walk' && P.y < A.slip.y + 30 && !P.busy) { wrong += dt; if (wrong > 1.6 && B.t > (S.wrongAt || 0)) { S.wrongAt = B.t + 30; murmur('mistook', nth2(['No, no, no. You came in the RIGHT way. Go back up and FALL.', 'I’m not looking. I’m not looking until you’ve fallen in properly.', 'All the way from the top! Coat shut! Whoops, and in you go!']), 7); } } else wrong = 0; }
    /* a walk at dusk */
    const h = god('hour'); if (h && !B.s.gods.hour && h.near() && B.sky.isBlueHour() && !P.busy && B.t > hourSaid) { const i = S.hourLine || 0; if (i < HOUR.length) { murmur('hour', HOUR[i], 6); S.hourLine = i + 1; hourSaid = B.t + 13; } } if (!B.sky.isBlueHour()) S.hourLine = 0;
    /* staying until */
    if (S.goal !== undefined) { const left = (S.goal - B.sky.hour + 24) % 24; if (left < .12 || P.mode !== 'sit') { S.goal = undefined; B.sky.speed = 1; } else B.sky.speed = 60 + 260 * Math.min(1, left / 3); }
    /* a bit sideways: lost things give themselves away if you stop */
    S.stillFor = P.mode === 'walk' && P.pace < .3 && !P.busy ? (S.stillFor || 0) + dt : 0; if (B.s.gifts.slant && S.stillFor > 1.3 && B.things) { if (!S.glint || S.stillFor - dt <= 1.3) { let b = null, bd = 150; const look = (o, got) => { for (const k in o) if (!got[k]) { const p = o[k], d = Math.hypot(p[0]-P.x, p[1]-P.y, p[2]-P.z); if (d < bd && d > 1.5) { bd = d; b = p; } } }; look(B.things.places || {}, B.s.things); if (!b) look(B.things.strayPlaces || {}, B.s.strays); S.glint = b; S.glintD = bd; } if (S.glint) for (let i = 0; i < 9; i++) { const t = ((B.t * .22 + i / 9) % 1), d = Math.min(S.glintD, 16) / S.glintD, k = t * d, p = S.glint; B.spark(P.x + (p[0]-P.x)*k, P.y + 1 + (p[1]-P.y-1)*k + Math.sin(t*9+i)*.15, P.z + (p[2]-P.z)*k, .22, '#cfe6ff', Math.sin(t*Math.PI)*.8); } } else S.glint = null;
    /* what Smalt has left of herself, and what the lake has decided */
    if (B.actors) B.actors.smaltGrey = B.damp(B.actors.smaltGrey === undefined ? .2 : B.actors.smaltGrey, Math.min(.72, .18 + met() * .07 + Math.min(.12, B.s.day * .01)), .5, dt);
    if (B.land.lake) { const to = B.lin(f.ended ? '#0c4bff' : all() ? '#5f8fd0' : '#8fa3b8'), l = B.land.lake.deep; for (let i = 0; i < 3; i++) l[i] = B.damp(l[i], to[i], .3, dt); }
    /* sit down, when there is nowhere left to go */
    if (all() && !f.ended && !S.ending && P.mode === 'sit' && P.sat > 8 && !P.busy && !(P.on && P.on.moving) && B.land.water(P.x, P.z) < P.y) ending();
  };
  S.draw = () => { const l = F().satinList; if (l && B.things && B.things.mesh && Math.hypot(P.x - B.at.bower.x, P.z - B.at.bower.z) < 90) l.forEach((id, i) => { const ring = i < 9 ? 0 : i < 17 ? 1 : 2, n = [9, 8, 7][ring], a = (i - [0, 9, 17][ring]) / n * 2.6 - 1.3 + .5, r = 2.6 + ring * .75, x = B.at.bower.x + Math.sin(a) * r, z = B.at.bower.z + Math.cos(a) * r, m = B.things.mesh(id); if (m) B.draw(m, B.m4.trs(x, B.land.h(x, z) + .26, z, a + i, 0, 0, .75)); }); };
})();
