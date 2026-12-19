# JUICED

[Play it](https://suyaji.github.io/juiced/)

A small musical puzzle game on a handheld console I had as a kid. You write an eight-step melody with four notes, and the melody moves a juice drop around the screen. The goal is to get it across all three pieces of fruit in one run.

It starts with a 3D version of my yellow soft lunchbox from 1997, rebuilt from photos. Unzip it, pick up the purple handheld, switch it on, and play. When you win and put it back, the lunchbox zips itself shut. Add `#handheld` to the address to go straight to the handheld, or `#flat` for the 2D game on its own.

## Controls

| Handheld | Keyboard | Action |
|---|---|---|
| D-pad left/right | Left/Right arrows | Choose a step |
| D-pad up/down | Up/Down arrows | Choose a note (G, E, D, C from top to bottom) |
| A | Z | Place or remove a note |
| B | X | Clear the step |
| Start | Enter | Play or stop the loop |
| Select | Shift | Reset the puzzle |

You can also click or tap the buttons on the handheld itself. The power switch is on the top edge (P also works). F turns the handheld over, and from the back you can pull the cartridge out, which cuts the power, and push it back in. Drag to tilt it and scroll or pinch to zoom a little.

In the lunchbox, Enter opens it and picks up the handheld, Esc puts it back. After your first visit there's a link to skip straight to the handheld.

## Sound

The music runs on Tone.js. Each part of the handheld also has its own quieter sound: the D-pad clicks, the A and B buttons thud, the power switch slides, the cartridge scrapes out and clicks in, and the lunchbox zipper rattles.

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

## Code layout

- `src/game` : the puzzle rules, level, and controller
- `src/audio` : the Tone.js sound engine
- `src/render` : the 2D screen (canvas renderer, pixel font, sprites)
- `src/handheld` : the 3D handheld, built to measurements taken from photos
- `src/lunchbox` : the 3D lunchbox and its soft, zippered shape
- `src/experience` : moving between the lunchbox, the hand, and play
- `src/scene` : the React Three Fiber scene, lights, and camera

`window.JUICED` exposes the game state and a few actions for testing.
