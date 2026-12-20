# JUICED

[Play it](https://suyaji.github.io/juiced/)

A little music game on a handheld console I had as a kid. The cartridge is PIP'S JUICE PARTY, a made-up Game Boy Color game: a little Japanese studio, TSUBU SOFT, made it in 1999, and PICNIC INTERACTIVE brought it to the US in 2000. Neither company is real. Fruit bubbles float out of the pipes on the beat, and you move Pip, the juice drop, onto each one's row to pop it. There are two rounds, a title screen, menus, a sound test, and records saved in the browser.

It starts with a 3D version of my yellow soft lunchbox from 1997, rebuilt from photos, sitting on a 90s school cafeteria table. Unzip it, pick up the purple handheld, switch it on, and play. When you clear a round and put it back, the lunchbox zips itself shut. Add `#handheld` to the address to go straight to the handheld, or `#flat` for the 2D game on its own.

## How to play

Fruit bubbles float in on the beat. Move Pip up and down with the D-pad so he's on each bubble's row when it reaches him, and it pops. Purple berry bubbles in round 2 are worth double. Pop 60% of the bubbles to clear the round, and clearing round 1 opens round 2. If the bubbles and the music feel out of step, change Timing in the Option menu.

## Controls

| Handheld | Keyboard | Action |
|---|---|---|
| D-pad up/down | Up/Down arrows | Move Pip in a round, move in menus |
| D-pad left/right | Left/Right arrows | Change a setting or page |
| A | Z | Choose |
| B | X | Go back |
| Start | Enter | Start, pause |
| Select | Shift | Not used |

You can also click or tap the buttons on the handheld itself. The power switch is on the top edge (P also works). F turns the handheld over, and from the back you can pull the cartridge out, which cuts the power, and push it back in. Drag to tilt it and scroll or pinch to zoom a little.

In the lunchbox, Enter opens it and picks up the handheld, Esc puts it back. After your first visit there's a link to skip straight to the handheld.

## Sound

The music is by Juhani Junkala, from his CC0 packs [5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action) and [4 Chiptunes (Adventure)](https://opengameart.org/content/4-chiptunes-adventure), renamed in the Sound Test to fit the game. Each round is one play of its track, and the bubbles arrive on its beat. The menu blips, the pops, and the short stings on the logo screens are made in the browser with Tone.js. Each part of the handheld also has its own quieter sound: the D-pad clicks, the A and B buttons thud, the power switch slides, the cartridge scrapes out and clicks in, and the lunchbox zipper rattles.

## Running it

```sh
npm install
npm run dev
npm test
npm run build
```

Every push to `main` runs the tests, builds, and deploys to GitHub Pages.

The lunchbox textures are made from the photos in `assets-src/lunchbox/photos` with two Python scripts:

```sh
python3 tools/extract_lunchbox_decals.py
python3 tools/bake_lunchbox_textures.py
```

The music is packed into `public/music` from source files that aren't kept in the repo:

```sh
python3 tools/pack_music.py
```

## Code layout

- `src/game` : the songs, bubble charts, scoring, saved records, and controller
- `src/audio` : the chip music player, the recorded title and menu tracks, the volume setting, and the handheld's physical sounds
- `src/render` : the 2D screen (screens, the stage, pixel fonts, sprites)
- `src/handheld` : the 3D handheld, built to measurements taken from photos
- `src/lunchbox` : the 3D lunchbox and its soft, zippered shape
- `src/experience` : moving between the lunchbox, the hand, and play
- `src/scene` : the React Three Fiber scene, the cafeteria, and the low-resolution room pass

`window.JUICED` exposes the game state and a few actions for testing.
