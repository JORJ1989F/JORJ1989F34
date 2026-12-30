# JORJ1989F34

## December 30, 2026: one copy of each game

Force Majeure was removed from this repo because it was a duplicate. The same game is in [JORJ1989F21](https://github.com/JORJ1989F/JORJ1989F21), and the library opens it from there.

**Learn to Fold Beta**: origami you can fold along with, step by step, on realistic paper.

Open `index.html`, or go straight to [`games/learn-to-fold-beta`](games/learn-to-fold-beta). It needs a web server (GitHub Pages works); it does not run from a double-clicked file.

**Force Majeure**: a natural disaster simulator with 600 disasters in six places, 100 of them extinction-level events, with Just watch, Watch all, MP4 export and survival on foot, in up to 4K. Open [`games/force-majeure`](games/force-majeure). The live copy is at https://jorj1989f.github.io/JORJ1989F21/games/force-majeure/

`games/shared` holds this repo's own copy of the pause menu, controller support and the "last updated" line.

Produced by Jack Orville Rose Jr

## The play box, 4K and the F10 menu

Every game page here loads `games/shared/screen.js` first. It starts the game in a box half as wide and half as high as the screen, sets the picture to 4K detail (full screen is 3840 x 2160, the box is its share of that), and lowers the detail by itself if a game runs slow. Phones and tablets fill the screen and keep the game's own detail.

**Big picture** (fills the window) and **Full screen** are buttons under the box, in the top right corner when there is no box, and Alt+Enter works everywhere. A game with its own box tells `screen.js` about it through `window.Box` (`set()` with either `third` or `mode`).

Press F10, or the button under the box, for the options menu (`games/shared/options.js`): more than 200 settings that work in every game. They cover game speed (slow motion to 8x, pause, frame by frame), shaders and filters (2x to 12x upscaling, SuperEagle, 2xSaI, xBR, CRT screens, palettes, art styles; `games/shared/shaders.js`), world mods for 3D games, sound, key and controller remapping, turbo, on-screen readouts, pictures, video recording and presets. Everything starts as the game was made.

Save states are in the same menu: they keep the game's saved progress in slots in your browser, and can be exported to a file and imported again, for one game or for all of them. Loading one restarts the game from that progress.

Adding a game: put `<script src="../shared/screen.js" data-game="folder-name"></script>` straight after `<head>`.
