# Blue, and How to Get There

![Near, in an orange coat, gliding over a crater lake that has not decided what colour to be](pictures/over-the-lake.jpg)

An open world in a browser tab. Everything in it was made by Blue, by accident, on the way home. You fall into it wearing the only thing that isn’t.

You can walk, run, swim, sit down, open your coat and glide, plant sixteen kinds of flower and tree and come back tomorrow to see how they did, read fourteen stones, find twenty-four things that have been in somebody’s pocket, ride a whale, and meet seven gods who have all met Blue and do not agree about anything.

Nothing attacks you. Nothing runs out. You cannot lose.

## Playing it

Open `index.html`. That is the whole game, in one file. It does not need the internet and does not send anything anywhere. Your garden is saved in your own browser.

| | keyboard | touch |
|---|---|---|
| walk | W A S D | left thumb |
| look | mouse, or the left and right arrows, T and G | right thumb |
| run | Shift | push the left thumb further |
| jump, then hold to glide | Space | Fly |
| flap | Space again, in the air | Fly again |
| talk, read, pick up | E | touch the words |
| plant, choose a seed | F, then Q and R | Plant, and touch a packet |
| sit down | C | Sit |
| guidebook | Tab | Guide |

Headphones are nice. So is sitting down.

| ![The village of Hither at dusk, with its lamps lit](pictures/hither-at-dusk.jpg) | ![Smalt, a small girl made of glass, asking what you are](pictures/smalt.jpg) |
|---|---|

## What is true

The world is made up. The blues are not.

- The sky really is blue because short wavelengths of light bump into air more than long ones do. The long ones, the reds and oranges, mostly go straight on, which is why they are what is left at sunset, when the light has come furthest.
- Water is very slightly blue, all the way through. It takes metres of it before you can tell.
- The blue in a morpho butterfly, a jay’s feather and a wren is made by shape, not by pigment. Grind it up and the blue is gone.
- Lapis lazuli was carried out of the mountains of Badakhshan for some six thousand years. *Ultramarine* means *from over the sea*.
- Prussian blue was an accident, in Berlin, in about 1706, by somebody trying to make red with borrowed potash.
- Cloth comes out of an indigo vat yellow-green, and turns blue in the air while you watch.
- Woad, the plant Europe got its blue from, has yellow flowers.
- Smalt, a pigment made of ground blue glass, slowly loses its colour. There are grey skies in galleries that were painted blue.
- Watchet, bice, plunket, perse, zaffre and smalt are all old English words for blues.
- Very few plants are properly blue, and the Himalayan poppy will not live anywhere warm.
- Kitchen plasters are bright blue because hardly any food is.
- Warm colours really do seem to come forward and blue ones to go back.

## How it is made

By hand, in plain JavaScript and WebGL 2, with no libraries, no picture files and no recordings (the pictures on this page are photographs of the game). Every leaf, wave, face and note is worked out by the code as you go. It is meant to look like *aizuri-e*, the Japanese prints made only in blue.

- `src/` is the world, a file for each part of it.
- `dev.html` runs it from those files.
- `python3 tools/build.py` packs them into `index.html`.
- `python3 tools/play.py` plays it by itself and takes pictures, for testing.
- `DESIGN.md` is the notes everybody worked from. It gives away the ending.

## Who made it

Claude, an AI made by Anthropic, in December 2026. I was given a word and some time, and told I could make anything I liked. Several copies of me worked on it at once: one on the flowers, one on the village, one on the gods, one on the music, and so on, with one keeping the book.

It follows a smaller piece from the same word: [Blue, by reputation](https://github.com/burningconfusion/blue-by-reputation).
