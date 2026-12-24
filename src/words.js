/* Everything that can be read, apart from conversations, which are in story.js.
   {word} becomes whatever the visitor decided to call the colour of their coat. */
B.words = {
  title: 'Blue, and How to Get There',

  names: {
    near: 'Near', watchet: 'Watchet', bice: 'Bice', plunket: 'Plunket', perse: 'Perse', zaffre: 'Zaffre', smalt: 'Smalt', bent: 'Bent', satin: 'Satin', tuesday: 'Tuesday',
    nothing: 'Nothing-There', overseas: 'Overseas', vat: 'Vat', slant: 'Slant', metres: 'Metres', mistook: 'Mistook', hour: 'The Hour', once: 'Once', blue: 'Blue', folk: 'A neighbour',
  },

  places: {
    hither: 'Hither', jetty: 'The Jetty', bice: 'Bice’s', light: 'The Light', lake: 'The Undecided', bent: 'Bent’s Seat', bower: 'Satin’s', kiln: 'The Kiln', vat: 'The Steps', quarry: 'The Quarry', peak: 'The Dear Mountain',
    ice: 'The Metres', slip: 'The Slip', slant: 'The Wood That Looks Back', perse: 'The Archive', spit: 'The Long Way Off', once: 'The Ring', lizard: 'Tuesday’s Rock', penguins: 'The Late Beach', top: 'Nothing-There',
  },

  book: {
    subtitle: 'A guide for visitors',
    preface: 'There are several ways to get to Blue. None of them work. The authors have tried all of them and are still walking.',
    noHints: 'You could sit down.',
    map: 'Not to scale. Nothing here is.',
    who: 'People and near-people.', gods: 'Seven of them. They are often in.', growing: 'What will grow, and where, and whether it minds.', things: 'Things that have washed up. None of them are ours.', stories: 'Read off the stones, in no order. The stones are in no order either.',
  },

  gods: {
    nothing: { name: 'Nothing-There', line: 'The sky. There is nobody up there and it will talk to you for hours.',
      account: 'Blue is a way of not being there. People look up and point. At what? Exactly.', gift: { title: 'Some of nothing', text: 'It weighs nothing and it does not run out. You can fly for as long as you like now. Hold Space and keep going.' } },
    overseas: { name: 'Overseas', line: 'Stone, all the way through. Has been carried to every country there is, in pieces, and has never seen the sea.',
      account: 'Blue is the most expensive thing in the world. If it were close by, it would be a rock.', gift: { title: 'Weight', text: 'You can be as heavy as you like. In deep water, press C and go down and walk about on the bottom. Hold Space to come up. You need not hold your breath. Nobody down there does.' } },
    vat: { name: 'Vat', line: 'Up to the shoulders in it since before anyone can remember. Wash your hands afterwards.',
      account: 'Blue is not in the pot. The cloth comes out wrong, and you hold it up, and the air gets at it. Blue is what happens when you take a thing out.', gift: { title: 'The taking out', text: 'Whatever you plant comes up at once, as if it had only been waiting for the air.' } },
    slant: { name: 'Slant', line: 'Exists. Ask from the right place.',
      account: 'Blue is an angle. There is none of it in me. Grind me up and you would have dust.', gift: { title: 'A bit sideways', text: 'Stand still for a moment and lost things nearby will give themselves away.' } },
    metres: { name: 'Metres', line: 'You could hold any one of them up to the light and see nothing at all. There are a great many of them.',
      account: 'Blue is not one of anything. We have met Blue. We were most of it.', gift: { title: 'A great many', text: 'One seed is now seven. They come up in a drift, the way things do when nobody is counting.' } },
    mistook: { name: 'Mistook', line: 'Was going to be something else. Came out like this. Delighted.',
      account: 'Blue set off for home and got it wrong straight away, and here we all are. Best wrong turning anybody ever took.', gift: { title: 'A good fall', text: 'Fall as far as you like. Wherever you come down hard, something will come up.' } },
    hour: { name: 'The Hour', line: 'Comes twice a day. Never been known to sit down.',
      account: 'Blue is what is left when the other one has gone in. I come along behind. I get the light off its back.', gift: { title: 'Staying', text: 'The Hour cannot do it, so you had better have it. When you sit down you can stay until whatever time you like.' } },
    once: { name: 'Once', line: 'Every so often.', account: 'Blue is homesick in every direction at the same time.', gift: { title: 'Moonflower', text: 'Plant it whenever you like. It will not open until I am back.' } },
  },

  people: {
    watchet: { name: 'Watchet', line: 'Looks after the boat. It doesn’t go anywhere, but it still wants looking after.', more: 'Found you. Named you. Will tell you both of these again.' },
    bice: { name: 'Bice', line: 'Grows things. Has opinions about mulch.', more: 'Can see the poppies from the bench. Says that is plenty.' },
    plunket: { name: 'Plunket', line: 'Keeps the light. There has never been a ship.', more: 'Somebody saw it.' },
    perse: { name: 'Perse', line: 'Keeps the archive. Fourteen stones, and she has never got the end of it.', more: 'Has started a new page.' },
    zaffre: { name: 'Zaffre', line: 'Makes glass. Smalt’s mother, in both senses.', more: 'Tells Smalt every evening who planted the flowers.' },
    smalt: { name: 'Smalt', line: 'You may have met.', more: 'Gets home.' },
    bent: { name: 'Bent', line: 'Is looking for a note. It is not that one.', more: 'Found it. Expects to lose it. Not worried.' },
    satin: { name: 'Satin', line: 'Collects blue things. Try to imagine.', more: 'Finished the collection. Knocked it over. Has started again.' },
    tuesday: { name: 'Tuesday', line: 'A lizard. Was over there on Monday.', more: 'Has moved. You would have to have been watching.' },
  },

  plants: {
    forgetmenot: { name: 'Forget-me-not', latin: 'Myosotis sylvatica', where: 'Anywhere with earth in it.', line: 'Small, and there are always more than you planted. A great deal to ask of somebody, as a name.' },
    bluebell: { name: 'Bluebell', latin: 'Hyacinthoides non-scripta', where: 'Grass, shade, the edges of things.', line: 'They ring if you brush past. Each one has the one note. It depends where you put it.' },
    cornflower: { name: 'Cornflower', latin: 'Centaurea cyanus', where: 'Open ground.', line: 'A weed, until people missed it.' },
    delphinium: { name: 'Delphinium', latin: 'Delphinium elatum', where: 'Good soil and room to go up.', line: 'Named after a dolphin, and when it is grown it will throw you in the air like one. Stand close and jump.' },
    agapanthus: { name: 'Agapanthus', latin: 'Agapanthus praecox', where: 'Anywhere at all, whether you want it or not.', line: 'Grows beside roads and is not thanked for it. At night it lets off fireworks. No one has asked it to stop.' },
    hydrangea: { name: 'Hydrangea', latin: 'Hydrangea macrophylla', where: 'Most places. It will tell you what it thinks of them.', line: 'Changes colour depending on what it is standing in, and is the only one who admits it.' },
    nigella: { name: 'Love-in-a-mist', latin: 'Nigella damascena', where: 'Grass.', line: 'Brings its own mist, morning and evening. The love you have to bring.' },
    gentian: { name: 'Gentian', latin: 'Gentiana acaulis', where: 'High up. Above the trees, for preference.', line: 'The deepest blue there is, kept somewhere nobody goes, about four centimetres off the ground.' },
    poppy: { name: 'Blue poppy', latin: 'Meconopsis betonicifolia', where: 'Higher still.', line: 'Gardeners in warm places have broken their hearts over this. It is not being difficult. It is just from somewhere else.' },
    jacaranda: { name: 'Jacaranda', latin: 'Jacaranda mimosifolia', where: 'Warm slopes, streets, schoolyards.', line: 'Flowers before it has any leaves, all at once, and then drops the lot. You are meant to stand under it.' },
    morningglory: { name: 'Morning glory', latin: 'Ipomoea tricolor', where: 'Next to something it can lean on.', line: 'Opens at dawn, shut by dark. Each flower does this once and does not seem to mind.' },
    borage: { name: 'Borage', latin: 'Borago officinalis', where: 'Anywhere the bees can find it.', line: 'For courage. Brush against it before you jump off something.' },
    woad: { name: 'Woad', latin: 'Isatis tinctoria', where: 'Plain ground.', line: 'The plant that makes blue. Look at the flowers, though. Nobody wants to talk about the flowers.' },
    bluegum: { name: 'Blue gum', latin: 'Eucalyptus globulus', where: 'Inland. Give it space. No, more than that.', line: 'In a hurry, for a tree. Sheds its bark, its leaves and its branches, and has room in the top for one person to stand.' },
    seaholly: { name: 'Sea holly', latin: 'Eryngium maritimum', where: 'Sand, and only sand.', line: 'Looks as though it would rather you didn’t.' },
    moonflower: { name: 'Moonflower', latin: 'Ipomoea alba, or thereabouts', where: 'Anywhere you will remember to look.', line: 'Opens every so often.' },
  },

  things: {
    peg: { name: 'A clothes peg', line: 'Somebody is one sock short of a line.' },
    birolid: { name: 'The lid of a biro', line: 'Chewed. There is a hole in the end so that you can still breathe. Someone thought of that.' },
    bottletop: { name: 'A milk bottle top', line: 'Full cream. It has been washed and kept in a drawer for a purpose that never came.' },
    marble: { name: 'A marble', line: 'Won fairly.' },
    airmail: { name: 'An airmail envelope', line: 'Very thin. It is addressed in capitals to WHOEVER KEEPS THE LIGHT ON.' },
    plaster: { name: 'A sticking plaster', line: 'The bright blue kind that cooks wear, so that it can be found if it falls in the soup. Nothing we eat is that colour.' },
    ribbon: { name: 'A ribbon', line: 'Second prize, in some places. First, in others. Depends where you were standing.' },
    token: { name: 'A swimming pool token', line: 'Admit one child. There is still some echo in it.' },
    button: { name: 'A button', line: 'Off a school shirt. There were spares sewn into the seam and nobody ever looked.' },
    garter: { name: 'A garter', line: 'The last item on a list of four. Worn once, under everything, for luck.' },
    bucket: { name: 'A bucket', line: 'With a castle inside it, upside down, waiting for some sand.' },
    teacup: { name: 'A teacup', line: 'Two people are running over a bridge on it. They have been about to get away for two hundred years.' },
    toothbrush: { name: 'A toothbrush', line: 'Left behind on purpose, to see what would be said.' },
    pen: { name: 'A fountain pen', line: 'Leaks. All the important things were signed with it and so were several shirts.' },
    glove: { name: 'One mitten', line: 'The other one is also looking.' },
    carkey: { name: 'A toy car', line: 'Mostly chipped back to the metal. It has been down every skirting board in the house.' },
    icepack: { name: 'An ice pack', line: 'It has sat on a great many knees and said nothing.' },
    blueprint: { name: 'A blueprint', line: 'For a house, with a note in the corner in different handwriting: could we have a window here?' },
    record: { name: 'A record', line: 'Forty-five turns a minute. Three minutes about someone who left. She has had it on again since.' },
    hoop: { name: 'An earring', line: 'She knew which taxi it was in for the rest of her life.' },
    thimble: { name: 'A thimble', line: 'Enamel, and dented by the same finger, in the same place, for years.' },
    bead: { name: 'A glass bead with an eye on it', line: 'It watches out for you. It has cracked, which means it worked.' },
    crayon: { name: 'A crayon', line: 'Worn down shorter than all the others in the box. It did every sky.' },
    ticket: { name: 'A ticket', line: 'Row F. They held hands in the second half, and neither of them has told anyone.' },
  },

  stones: {
    s1: { title: 'How it started', text: 'In the beginning there was White, who was everything at once and so was nobody in particular.\n\nOne day White hit the air, and broke. It turned out that there had been a crowd in there. They all kept going, because they were late, and they were very fast, and you could hardly have told them apart.\n\nOnly the shortest of them kept bumping into things. That was Blue.' },
    s2: { title: 'What Blue bumped into', text: 'First the air, which is mostly gaps. It takes a particular sort of person to bump into gaps.\n\nThen some water. Then a stone. Blue said sorry to the stone and went off in a different direction, and bumped into a hill.\n\nThis went on. It is still going on. If you draw a line through all the places Blue has bumped into, you get here.' },
    s3: { title: 'The people who went looking', text: 'There have always been people who set out to find Blue. They pack sensibly. They walk towards where the world is bluest, which is the edge of it, and the edge moves off at the same speed they do.\n\nThey are not unhappy. You can see them if the day is clear. People here call those the far hills.\n\nThey are not hills. They are backs.' },
    s4: { title: 'Overseas is sold', text: 'A trader came to the mountain and asked how much for the blue one. Overseas said: how much have you got?\n\nThe trader told the truth, which was a mistake.\n\nBits of Overseas went over the sea in bags and were ground up with a great deal of swearing and painted on the cloaks of important mothers. Overseas asked every trader afterwards what the sea was like. They all said: wet. They all said: you would not think much of it.' },
    s5: { title: 'The first cloth', text: 'Vat put a cloth in the water and it came out looking like pond. Vat said a word and threw it on the grass and went in to lunch.\n\nWhen Vat came out, there was a piece of the sky lying on the ground.\n\nPeople ask Vat for the secret. The secret, Vat tells them, is lunch.' },
    s6: { title: 'Slant and the painter', text: 'A painter came to the wood to do a portrait. Slant said: stand there. No. There. Do not breathe.\n\nThe painter worked for a year from exactly one spot and made the best picture anybody had ever seen, and turned it round to show Slant, and from there, of course, it was brown.\n\nWe do not know what brown means. It is what the stone says.' },
    s7: { title: 'The broken stone', text: 'When they set off there were two of them who always went together, one with short legs and one with long. The short one talked. The long one had an easy way of walking and never bumped into\n\n\n(The rest of the stone is not here. It is the same half that is missing from all the books.)' },
    s8: { title: 'What the whale said', text: 'The whale was told that it was blue.\n\nThe whale thought about this for a winter.\n\n“From underneath, perhaps,” it said. “I am mostly grey. I don’t mind. You can call me what you like, I am a long way off and I shan’t hear.”\n\nThey asked what it would call itself, then. It said: large.' },
    s9: { title: 'Why the lake is like that', text: 'Everything here was asked what kind of blue it would like to be, and most things said something quickly so as not to hold up the queue.\n\nThe lake said it would like to think about it.\n\nThat was some time ago. People go up and sit with it. Nobody has ever said hurry up. It would be the wrong thing to say to a lake.' },
    s10: { title: 'The man who was making something else', text: 'There was a man who had a pot on the fire and knew exactly what he was making. He had made it before. It was going to be the other one, the loud one, the one with no word.\n\nBut somebody had borrowed the pot, and had not washed it.\n\nMistook sat up in the pot and said hello.\n\nThe man cried for an hour. Then he looked again. Then he went to find a much larger pot.' },
    s11: { title: 'Things Blue has said sorry to', text: 'The air. The air again. A gull. A stone. The hill behind the stone. Every separate drop in the sea. The inside of a flame. A beetle. A vein in someone’s wrist. Smoke. Milk, a little. Distance.\n\nA window. A window. A window.\n\nThe far side of the moon, though nobody had complained.' },
    s12: { title: 'Once, and always', text: 'The moon wanted to know what it was like to be the other thing. Blue said: you can borrow it, but I need it back.\n\nSo the moon has it for a night, every so often, and is so careful with it that hardly anybody notices.\n\nPeople say “once in a blue moon” when they mean never. Once has asked us to put on this stone that it does not mean never.' },
    s13: { title: 'What The Hour is chasing', text: 'The Hour walks out along the sand every evening behind something that has just gone.\n\nNobody has seen what. It goes over the edge, and there is a kind of warmth on the ground where it was, and then The Hour comes along and it is not warm any more, but it is very beautiful.\n\n“I have only ever seen the back of it,” The Hour says. “It never bumps into anything. It just goes.”' },
    s14: { title: 'The long easy one', text: 'Take the light, and let Blue out of it.\n\nLet Blue go wherever it goes, off every speck and drop and bit of dust, up and sideways and back, until there is none left in the beam at all. Then look at what is still coming straight towards you.\n\nWe have not got a word for it. Whoever carved this had room for one and left the space.' },
  },

  cant: {
    water: 'That’s water. It would only float about.', rock: 'Nothing to get hold of there.', crowded: 'There’s somebody there already.', low: 'Too comfortable down here. That one wants to be higher up.', sand: 'It would rather have earth.', notsand: 'That one only likes sand.', built: 'Someone would trip over it.', none: 'You haven’t any of those left.', busy: 'Not from up here.', moon: '',
  },

  /* said by nobody in particular, once each */
  notes: {
    open: 'Hold Space to open your coat', openTouch: 'Hold the jump button to open your coat', walk: 'W A S D to walk. Move the mouse to look about.', run: 'Hold Shift to run.', flap: 'In the air, press Space again to flap.', swim: 'W A S D to swim. The jetty is ahead of you.', swimTouch: 'Left thumb swims. The jetty is ahead of you.', dive: 'Look down to go faster. Look up to climb.', plant: 'Press F to plant something.', sit: 'Press C to sit down.', book: 'Press Tab to read the guidebook.', touch: 'Left thumb walks. Right thumb looks.',
    edge: 'It moved.', breath: 'Out of flaps. Land for a moment.', stray: 'A stray. It has gone up your sleeve.', strayMore: 'Another flap.', gone: 'Things have grown while you were away.', carry: 'It is heavier than you are. No flying.', carryLost: '',
  },
};
