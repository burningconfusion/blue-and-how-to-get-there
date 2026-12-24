# Blue, and How to Get There

An open world in a browser tab. No libraries, no downloads, no network. Everything is drawn by code. It must still work in twenty years.

It should feel like walking about inside a Japanese woodblock print made only in blue (aizuri-e), looked after by somebody with a dry sense of humour. Quiet, funny, a bit sad, never cute for its own sake. A calm place. Nothing attacks you, nothing times out, you cannot fail.

## The story (know this; everything you make should agree with it)

White hit the air and broke. Most of it went straight on and was never seen again. Blue, being short, bumped into everything. Blue bumped into so much, for so long, that all the bumps together became a world: this one. (This is how a real sky works. Blue light scatters.) Blue has been trying to get home ever since and has never arrived. Everything here is something Blue ran into on the way.

So **everything in this world is blue**. There is no other colour, and nobody here has a word for one. Fire is blue. Skin is blue. The sun is white.

You are **Near**. You fall out of the sky in an orange coat. You are the only thing in the world that is not blue. The people cannot name what you are; there is no word. They call you Near, because everything here gets further away when you look at it and you do not.

Seven gods have met Blue, and each describes Blue as being exactly like themselves. They cannot all be right. Each gives you something. Blue cannot be reached by going (the far hills stay far). When you have met all seven and then sit still, Blue comes to you, and asks what you are wearing, and you get to give it a word. You are the part that went straight on. You are what is left of the light when Blue has gone everywhere. After that, for the first time, the sunrise has some orange in it.

**Colour rule, strict:** blues only: indigo, ultramarine, cobalt, Prussian, cerulean, pale ice, blue-white paper, slate and blue-greys, teal-leaning or violet-leaning blues for variety. No greens, browns, yellows, pinks, neutral greys. The only exceptions: Near (coat `#e8762c`, warm skin, brown boots) and the small yellow eye (`#f2b632`) in flowers that Near has planted. If you break this rule the ending does not work.

### The gods
| id | name | where | what they are | how you meet them |
|---|---|---|---|---|
| `nothing` | Nothing-There | top of the sky islands, y about 432 | the sky: there is nobody there, and it talks | stand on the top island and look up |
| `overseas` | Overseas | the quarry on the mountain, `B.at.quarry` | lapis lazuli: a huge seated stone figure, flecked with pale stars where something bright went out of it. Proud, heavy, expensive | asks to be carried to the sea. You carry a piece on your back, on foot, no flying, to the jetty |
| `vat` | Vat | top of the terraces, `B.at.vat` | indigo dye: up to the shoulders in a pool, enormous stained hands. Practical, kind, busy | wants three woad plants grown by the pool |
| `slant` | Slant | the wood in the west, `B.at.slant` | structural colour: scattered shards that only make a great moth from one exact spot. Vain, evasive, funny | find the place to stand |
| `metres` | Metres | the ice, `B.at.ice` | deep water: only a god in quantity. Twelve drops, each says part of a sentence | gather all twelve |
| `mistook` | Mistook | bottom of the pit, `B.at.slip` | Prussian blue: made by accident by a man trying to make red. Clumsy, delighted, wrong about most things | fall in, properly, without flying |
| `hour` | The Hour | the sandbar at dusk, `B.at.spit` to `B.at.spitEnd` | the blue hour: tall, long-striding, always leaving | at dusk (hour 18.6 to 20.6), walk beside them to the end |
| `once` | Once | the ring on the islet, `B.at.once` | the blue moon. Secret | be there on a blue-moon night (`B.sky.isOnce()`) |

### The people (named after old words for blues; they are made of blue and proud of it)
- `watchet` **Watchet**, about eleven, minds the jetty and a boat that does not go anywhere. Pale blue, all elbows, talks too much. Meets you first.
- `bice` **Bice**, gardener, large hat, large hands, earthy. Knows every plant. Wants to see a blue poppy, which only grows high up, and her knees are no good.
- `plunket` **Plunket**, keeps the lighthouse on the islet. Grey-blue, buttoned up, long moustache. No ship has ever come.
- `perse` **Perse**, keeps the archive: a tall narrow person in very dark blue, spectacles, stoops. Half the books are blueprints.
- `zaffre` **Zaffre**, glassblower at the kiln. Strong forearms, apron, goggles pushed up. Smalt's mother.
- `smalt` **Smalt**, a small girl made of blue glass, slowly going grey. (Real smalt does this.) She forgets things. She wanders off.
- `bent` **Bent**, sits by the lake with a long-necked instrument looking for the note between two notes.
- `satin` **Satin**, a bowerbird. Collects blue things. Everything here is blue. Satin is not coping.
- `tuesday` **Tuesday**, a blue-tongue lizard on a warm rock. Has opinions. Moves a few centimetres a day.
- six or so unnamed villagers in Hither.

### Places
Coordinates are in `src/land.js` (`B.at`). x is east, z is south, metres. The village is **Hither**. The lake is **the Undecided** (grey most of the time; in the last stretch of the story it makes up its mind).

## The machine

Classic scripts sharing one global, `B`. Files load in this order: core geo shaders gl land sky player | words flora places wilds things actors fauna gods story ui audio | main.
Every module after `player` is one file that sets `B.<name> = { init(), update(dt), draw() }` (all optional). `main.js` calls `init` once, in this order: flora places wilds things actors fauna gods ui audio story; then `update` and `draw` every frame.

**Read these first:** `src/core.js`, `src/geo.js`, the comments in `src/gl.js` (`B.draw`, `B.batch`, `B.gl.pool`, `B.spark`), the bottom half of `src/land.js`, `src/player.js`.

Things worth knowing:
- Models face **+z**. `yaw` 0 looks along +z; forward is `(sin yaw, 0, cos yaw)`. Positive pitch tips the nose down.
- `B.draw(mesh, matrix, opts)` every frame for things that move. `B.batch(mesh, opts)` for things there are many of, or that stand still. **Anything that stands still should be a batch** (even one copy) or be merged into one big mesh, because batches are culled and cheap.
- `opts.mode`: 0 plain, 1 slant (blue only when seen square-on), 2 glass, 3 ghostly (use with alpha), 4 made of distance (shows the horizon through its own shape; reserved for Blue).
- Colours are written as you want them to look; the light does the rest. Second argument of `g.color(c, glow)` makes a part shine by itself (0..1): windows, lamps, fire.
- Every separate thing gets a dark key line round it automatically. Folds sharper than about 60 degrees get one too. Design for that: clear silhouettes, few tiny bumps.
- `B.spark(x,y,z,size,colour,alpha)` every frame for lights and drifting bits. At most 6000 in the whole world, so use dozens, not hundreds.
- `B.land.h(x,z)` is the ground. `B.land.platform({...})` is something you can stand on; `B.land.wall({...})` is something you bump into. `B.updrafts.push({x,z,r,y0,y1,v})` is air that lifts you.
- `B.act.add({at:()=>[x,y,z], r:2.4, label:'Talk to Watchet', go(){}, when(){}})` makes something that answers to the E key.
- `B.s` is the saved game: plain data only. `B.on(name, fn)` and `B.emit(name, ...)` are the news.
- Use `B.rng(seed)` for placement so that the world is the same for everybody. `Math.random` only for passing effects.
- `B.player` has x, y, z, yaw, mode (`walk air glide swim sink sit ride`), pace, speed, vy, pitch, roll, busy (more than 0 while someone is talking), carry.

News that is already sent: `jump`, `flap`, `open` (coat opens to glide), `land` {v: speed, h: metres fallen, plain: true if you never flew}, `splash` amount, `sink`, `sit`, `stand`, `edge` (tried to leave the world), `nobreath`, `day` n, `press` action.
News other modules send: `step` {x,z,kind} (actors), `seed` id n, `planted` id x z, `bloomed` id x z (flora), `thing` id, `stray` total (things), `stone` id (wilds), `god-ready` id (gods), `gift` id, `talk` id, `hush`, `word` w (story), `bell` {x,y,z,note 0..1} (flora bluebells), `book` open? (ui).

### Budgets
60 frames a second on an ordinary laptop. For the whole world in one view: under 1.6 million triangles, under 350 draw calls. So: a person under 2,500 triangles, a tree 150 to 500, a flower 40 to 250, a house under 1,500, a god up to 12,000. `init` for a module should take well under a second. Do not allocate much in `update`/`draw`.

### Testing
```
python3 tools/play.py --url 'dev.html?only=flora&at=30,480,0,3.14&hour=10&cam=3.14,0.25,1' until:B.ready wait:1 'js:JSON.stringify(B.gl.stats)' shot:flora-1
```
`only=` loads just the modules you name, so other people's half-finished files cannot break your test. `at=x,z,y,yaw` puts the player down (y 0 = on the ground). `cam=yaw,pitch,zoom`. `view=ex,ey,ez,tx,ty,tz` is a free camera. `hour=` holds the time of day; add `&run` to let it run. `gifts` turns on all abilities. Steps can press keys, wait, run code and take pictures (see the top of `tools/play.py`). Then **look at your pictures** with the Read tool and be hard on them. Most first tries look like programmer art. Go round again until it looks like something out of a print: strong shapes, considered proportions, confident flat colour, a few good details. Check day (10), the blue hour (19.4) and night (23).

### House rules
- Edit only your own file(s). If you need something from the engine or another module, work round it and say so in your report.
- Start names of pictures in `shots/` with your module's name.
- No git. No network. No new dependencies. Do not open windows or other apps; `tools/play.py` is the only way to run things.
- Plain JavaScript in the style of the files that are there: compact, readable, a short plain comment where the reason is not obvious.
- Words the player reads live in `src/words.js`, which the lead writes. Use ids, and `B.words` if it is there. Do not write dialogue.
- `B.calm` is true for people who asked for less motion: no camera shake, no flashing. Nothing in the game may flash quickly in any case.

## Who makes what

### flora.js
Sixteen plants, trees, wild growth. Real plants, drawn well enough that a gardener would recognise them.
`B.flora.species`: object keyed by id, each `{ id, grow: seconds to full size, ... }`. Ids: `forgetmenot bluebell cornflower delphinium agapanthus hydrangea nigella gentian poppy jacaranda morningglory borage woad bluegum seaholly moonflower`.
- `B.flora.can(id, x, z)` returns `''` if it can be planted there or a short reason key: `water`, `rock`, `crowded`, `low` (gentian needs height over 60, poppy over 110), `sand` (most things) / `notsand` (seaholly likes only sand), `built`, `moon` (moonflower only opens on a blue-moon night but can be planted any time).
- `B.flora.plant(id, x, z)` takes one from `B.s.seeds[id]`, saves `[id, x, z, bornAtMillis, variation]` in `B.s.plants`, emits `planted`. Growth runs on real time (`Date.now()`), so gardens grow while you are away. If `B.s.gifts.vat` things grow almost at once. If `B.s.gifts.metres` one seed plants a drift of seven (one saved entry each). `B.flora.give(id, n)` adds seeds and emits `seed`.
- `B.flora.near(id, x, z, r)` counts grown plants. `B.flora.burst(x, z)` scatters a ring of quick small flowers (for hard landings, with the `mistook` gift); listen for `land` with h > 14 and do it yourself.
- Planted flowers have a yellow eye (`#f2b632`, small). Wild ones do not: theirs are white or pale blue. This matters: it is how you can see where Near has been.
- What they do: bluebells ring when brushed past (emit `bell`; pitch from position so that a row makes a tune). Cornflowers and borage draw sparks that behave like bees. Borage gives courage: `B.player.courage = 20` when touched. A grown delphinium throws you upward when you jump beside it, or flies you up if you glide over (`B.updrafts`, about 40 m). Agapanthus let off slow silent fireworks at night. Hydrangea colour depends on where it is planted. Love-in-a-mist (`nigella`) makes ground mist at dawn and dusk. Morning glory opens by day and shuts at night. Jacaranda is a real tree and sheds petals; there is a carpet of them underneath. Blue gum is a tall smooth-barked eucalypt, peeling, with sickle leaves; you can land in its top (platform). Sea holly on sand. Moonflower opens only under a blue moon and glows. Woad planted by Near flowers yellow: the plant that makes blue is not blue.
- Wild world: trees and undergrowth suited to each region (dark tall trees with big moth-wing leaves in mode 1 in Slant's wood; windswept pines like the ones in Hiroshige on the coast and hills; blue gums inland; low shrubs; reeds round the lake; sea grass and kelp on the sea floor; tufts and stones). Around 2,500 to 4,000 instances in all, thinned with distance, keeping clear of roads and buildings (`B.land.road`, `B.at.*.r`). Trees need walls. Wild patches of about nine of the species, where you can `Gather seed` (use `B.act`, 2 to 4 seeds, each patch again the next game day).
- `B.flora.mesh(id)` returns a grown mesh (for the seed picker or anywhere else).

### places.js
Where people live. Hither (`B.at.hither`): seven or so small houses round a green with a well, steep roofs, shutters, washing on a line, stacked things, a noticeboard, lamps that come on at night. A jetty at `B.at.jetty` with a boat tied up. Bice's garden (`B.at.bice`): cottage, beds, bean poles, greenhouse, watering cans, a bench facing the mountain with a telescope. Plunket's lighthouse (`B.at.light`) you can climb by outside stairs, with a turning beam at night, and a small jetty. Zaffre's kiln (`B.at.kiln`): bottle kiln with blue fire, shelves of glass, cullet heaps. Perse's archive (`B.at.perse`): a tall thin library partly sunk, with books in stacks outside, reading desk, a stair to the roof. Satin's bower (`B.at.bower`): an arch of twigs with a sorted display of blue objects. Bent's spot (`B.at.bent`): a bent tree or post, a stool. Tuesday's rock (`B.at.lizard`). Signposts at the road forks, with arms (`B.places.signs = [{x,z,arms:[{yaw,to}]}]`). Fences, bridges and steps where roads want them. Everything solid needs walls or platforms that match what you see. `B.places.spots = { watchet:{x,z,yaw}, ... }`: where each named person stands, plus `bench`, `well`, and six `folk` spots.

### wilds.js
The big strange places. The **sky islands**: a climbing trail of floating islands from above the lake (first one reachable from the rim with a glide and three flaps; about fourteen of them, gaps suited to a glider, updrafts between some) up to the top island at `B.at.top`, which is almost bare: grass, one gate or chair or step, sky. Each island has its own character, waterfalls that fall into mist, roots underneath, one with a tiny jacaranda-like tree, one with a bath. The **quarry**: cut benches of lapis, abandoned tackle, blocks (the god sits there; leave the middle clear). **Vat's pools** on the terraces: round stone vats from almost clear at the bottom to nearly black at the top, dyed cloth on poles flapping, a big pool (radius about 9) on the summit for the god (`B.gl.pool`). The **slip**: broken stairs that go nowhere, wrongly built things (a door in the air, a ladder with one rung, a bridge that misses) round the rim and on the walls; a soft floor, a way out (an updraft). The **ice**: seracs, blue crevasses, an ice arch, a frozen wave. **Once's ring** of standing stones. A ruined causeway and a drowned street on the sea floor between the jetty and the light, worth walking when you can sink. A way up each big thing on foot where possible.
Also the **fourteen story stones**: standing stones with a carved mark that glows a little until read. `B.wilds.stones = [{id:'s1'..'s14', x, z, y, yaw}]`, spread over the whole island, some hidden, some obvious; the first by the road out of Hither, one on a sky island, one under the sea, one on the lighthouse islet. Reading: `B.act` label `Read the stone`, emit `stone` id.

### things.js
Small lost blue objects from **our** world that have washed up here, and the strays.
Twenty-four things (`B.things.ids`): `peg` clothes peg, `birolid` biro lid, `bottletop` milk bottle top, `marble`, `airmail` airmail envelope, `plaster` sticking plaster (the bright blue kitchen kind), `ribbon` second-prize ribbon, `token` swimming pool token, `button`, `garter` something borrowed, `bucket` child's seaside bucket, `teacup` willow pattern, `toothbrush`, `pen` leaky fountain pen, `glove` one mitten, `carkey` toy car, `icepack`, `blueprint` folded, `record` a 45 single, `hoop` earring, `thimble`, `bead` evil-eye bead, `crayon`, `ticket`. Each a small lovingly made mesh, larger than life (30 to 60 cm) so it reads, slowly turning, with a glint so it can be spotted. Hidden with wit: the bucket on the beach, the token at the bottom of the lake edge, the airmail envelope near the light, one on top of a tree, one on the sea floor, one on a sky island, and so on. `B.act` `Pick it up`, set `B.s.things[id]=1`, emit `thing` id. `B.things.mesh(id)` for the guidebook and for Satin's display. Read the ground from `B.land`; do not depend on other modules' geometry being present.
Fifty **strays**: small lost bits of Blue, like slow fireflies made of light with a short tail, humming, a little shy (they drift off, then give in). You collect one by touching it. Some in rings and lines in the air that teach you where gliding is good, some on roofs, cliffs, islands, under water. `B.s.strays[n]=1`, emit `stray` total. Every five gives one more flap (already handled).

### actors.js
Bodies. `B.actors.make(kind, {seed})` returns an actor: `{ kind, x, y, z, yaw, scale, act, pace, look: [x,y,z]|null, talking: 0..1, update(dt), draw() }`; `act` is one of `idle walk run air glide swim sink sit talk plant wave carry sleep work`. Procedural animation from a skeleton of rigid or gently squashed parts, blended so that nothing snaps, with weight, follow-through, blinks, breathing. Set `B.actors.drawsPlayer = true` and draw Near from `B.player` every frame: orange duffel coat with a hood and toggles that spreads into wings when gliding (this is the image of the whole game: a small orange shape against all that blue; make it beautiful from behind, above and below), scarf tail with real follow-through, brown boots, dark hair. Near's age, sex and origin are unreadable. Emits `step` when a foot lands.
All the people above (not Satin or Tuesday), each recognisable by outline alone at 60 metres. Smalt is glass (mode 2) with colour draining by `B.actors.smaltGrey` 0..1. Villagers from a seed. `B.actors.people[id]`: create all named people and place them at `B.places.spots[id]` if it exists, otherwise at sensible fallback positions near `B.at`; give each their own idle business (Plunket polishes, Bice digs, Zaffre blows glass, Perse reads, Bent plays, Watchet skims stones and cannot keep still, Smalt drifts along the road between the kiln and Hither and stops as though she has forgotten why). They turn to you when you come close. `B.actors.people[id].home`, `.goto(x,z)` returns a promise. Add nothing to `B.act`; story.js does that.

### fauna.js
Animals, mostly from the south coast of Australia, because that is where Blue bumped into some of them. Superb fairy-wrens that hop, flick their tails and burst away. Little penguins that come out of the sea at dusk near `B.at.penguins` and walk up the beach in a nervous line to burrows. A great whale, grey-blue, very long, which swims through the **air** in a slow circuit round the island at 60 to 140 m, sometimes passing low over Hither or through cloud; you can land on its back and ride (`B.land.platform` with `moving: true`; each frame set `dx`, `dz`, `dyaw` to how far it moved) and it has barnacles, a scar, a small tree growing on it. Bluebottles (the jellyfish) that float up off the sea at night like lanterns and trail light. Butterflies and moths, big ones in Slant's wood (mode 1). Fish in the shallows and shoals at depth. A blue-ringed octopus somewhere that flashes its rings slowly if you come near. Swallows or terns round the light. A heron at the lake. Satin the bowerbird (`B.fauna.satin`, an actor-like object with x y z yaw talking) fussing about the bower, rearranging, dancing. Tuesday the blue-tongue lizard (`B.fauna.tuesday`) on its rock, tongue out now and then. Everything reacts to Near a little.

### gods.js
The seven, Once, and Blue. The spectacle. Up to 12,000 triangles each, their own movement, their own weather of sparks. `B.gods.list[id] = { id, at(): [x,y,z] to talk to, near(): close enough to matter, ready(): conditions met so talking is possible, shot(): {eye,at,fov} a good camera for the conversation, talking: 0..1 set by story, mood }`. Emit `god-ready` id once when a god first becomes ready. Conditions as in the table; the god's own staging does the work:
- `nothing`: no body. When you are on the top island and look up, the clouds and strays of light arrange themselves around an absence; wind; things lean towards where nobody is. Make emptiness feel occupied.
- `overseas`: 14 m tall seated in the quarry, eyes shut, opens them. `B.gods.carry(true)` puts a lump of lapis on Near's back and sets `B.player.carry`; it glows faintly near the sea. `ready()` always when near.
- `vat`: shoulders, head and arms out of the summit pool, slow washing gestures, cloth. Hands come out pale and turn blue in the air, every time.
- `slant`: 90 or so shards hung through the trees so that from one spot (choose it; mark it only with something subtle, like a worn patch) they line up into a great moth with a face. `ready()` when the eye is within about 1.2 m and roughly facing it. Then it holds together and moves.
- `metres`: twelve large drops round the ice, each with a faint face; touch one and it follows you; when all twelve are together they pool into something tall and made of water. Emit `drop` n.
- `mistook`: lives at the bottom of the slip. Put together wrong: parts in the wrong places, one too many arms, very pleased. `ready()` when Near has landed on the floor from the rim or higher with `plain` true (listen for `land`), and afterwards always.
- `hour`: from hour 18.6 walks from `B.at.spit` out to `B.at.spitEnd`, four metres tall, long coat full of evening, and is gone by 20.6. Reaches the end at about 19.9. `ready()` when Near has walked beside them for a good part of it.
- `once`: only when `B.sky.isOnce()`, in the ring: something round and shy.
- `blue`: `B.gods.blue.arrive()` returns a promise; Near is sitting; Blue comes from behind and to one side and sits down next to Near, facing the same way. A person-shaped opening full of distance (mode 4), no face, a little larger than Near. `leave()` promise. `shot(kind)` for `behind` (both seen from the back, looking at the horizon), `side`, `close`. Tasteful and very simple. This is the most important thing in the game.
Do not write any words; story.js runs the conversations.

### ui.js
Everything on the glass, built in the DOM with its own `<style>` (put it in `src/style.css`). Type: `"Iowan Old Style","Palatino Nova","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif`. Looks like a printed guidebook: paper `#eef4f8`, ink `#0f2360`, one orange (`#e8762c`) reserved for Near (the you-are-here dot, the focus ring, the flap marks). No rounded glassy panels, no gradients, no icon fonts, no emoji. Small, quiet, and out of the way during play. At least 16 px text; works at 360x640 and 1920x1080; keyboard, mouse and touch.
- `line(who, text)` promise, shown a letter at a time, any of E/Space/Enter/click/tap finishes then advances; `who` is an id in `B.words.names` or null for narration. Calls `B.audio && B.audio.voice(who, ch)` per letter. Raise `B.player.busy` while anything is open and lower it after.
- `choose([strings])` promise of index; `ask(prompt, {max, button})` promise of a string (a text field); `toast(text)`; `card({kicker, title, text, mesh})` promise, for stones, things, plants; `place(name)` a place name that fades in and out; `prompt(text|null)` the "E  Talk to Watchet" hint, driven by `B.act.now` in update; `title()` promise of `'new'` or `'go'`, over the live world; `credits(lines)` promise; `hud(on)`; `fade(to 0..1, seconds, colour)` promise using `B.gl.post.uFade`/`uFadeC`; `bars(on)` letterbox using `uBar`.
- HUD: flap marks (small brush strokes, `B.player.breath`/`most`) shown only in the air or when not full; the chosen seed with count when carrying seeds (Q/R or number keys or wheel to change, F to plant: ui owns the choice in `B.ui.seed` and calls `B.flora.plant` in front of Near, with `B.words.cant[reason]` as a toast when it fails).
- **The guidebook** (Tab, M, or a corner button): pages How to Get There (current hints from `B.story.hints()`: array of strings), Map (drawn from `B.land` heights in the same print style, with names from `B.words.places` appearing once visited `B.s.flags['been_'+id]`, orange dot), Who, Gods, Growing, Things, Stories, and Settings (sound, look speed, invert, less motion, start again with a confirm). Unknown entries are blank lines, not question marks. A small turning 3D picture of a thing or plant is welcome (a second tiny canvas is not allowed; render to the page some other way or do without).
- Touch: a thumb stick appears where the left thumb lands; the right side looks; buttons for jump/fly (hold to glide), do, plant, sit, book. Use `B.input.stick`, `B.input.look`, `B.input.press/lift`. Run when the stick is pushed fully (`B.input.runStick`).
- While choosing, asking, or in the book, leave pointer lock; clicking the world takes it back.

### audio.js
All synthesised with WebAudio. `start()` on the first gesture, `mute(on)`, `sfx(name, opts)`, `voice(who, ch)` (a short soft syllable per letter or two, a different instrument-like voice for each character and god), `music`. Sea (louder near the shore), wind (from height and speed; it should make gliding feel like something), night insects, footsteps by ground kind, coat opening, flap, landing, splash, underwater muffling, planting, growth, seeds, strays (each hum joins the harmony), stones, bluebells (`bell`), pages turning. Music: sparse and generative, somewhere between a prepared piano, a bowed glass and a slow blues; different colours for region and hour; the harmony turns on the blue note (flat third and flat fifth against major). `music.mood(name)` for `title calm village sky deep god blue end`; `music.bent(on)` adds Bent's plucked line, which resolves when five bluebells grow near Bent (`B.s.flags.bent`). A theme of six or seven notes that belongs to Blue, hinted at everywhere, only ever completed at the end (`music.finish()`). Must never click, clip or grate, and be quiet enough to live with for an hour.

### words.js and story.js (the lead)
All the writing, conversations, quests, hints, beginning and ending. `B.words = { names, places, gods, people, plants, things, stones, cant, book }`.
