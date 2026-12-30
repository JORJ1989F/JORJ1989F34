# Learn to Fold Beta

The Beta of Learn to Fold (the original is in `JORJ1989F01/games/learn-to-fold`): a new look, crash and memory fixes, and "Your sheet, opened out", which shows every crease your own paper should have at each step. It keeps its own save. The first time it opens, it copies over what you had finished in the original and leaves the original alone. See `DESIGN.md` for the look and `TESTS.md` for the test results.

Origami you can fold along with, step by step, on realistic paper. The start page is a bookcase of finished models. Pick one and it opens on an oak table: a dashed line shows where to fold, an arrow shows which way, and then the paper folds itself. Creases from earlier folds stay in the paper.

- Origami models that each fold in their own way: animals, flowers, boxes, hats, letters, ornaments and more
- 100 folding techniques, each with its own lesson
- 500 paper airplanes, at the bottom of the bookcase
- Play, back, next, repeat a fold, slow it down, turn the table, full screen, and 2K or 4K drawing

## What is what

- `fold.js`: paper geometry. Every fold is worked out from the shape of the sheet
- `paper.js`: turns folds into moving 3D paper
- `stage.js`: light, shadows, paper and table (WebGL 2)
- `prints.js`: paper colours, patterns and pens
- `models.js`, `origami.js`, `sheets.js`, `planes.js`, `techs.js`: the models, airplanes and techniques. `dsl.js` is the short notation most of them are written in
- `sims.js` and `sims/`: worked-out shapes for folds that move in 3D
- `data/`: the words for every step
- `img/`: the bookcase and the cut-out pictures on it, fifty to a sheet. `cuts.js` says which models have one
- `app.js`, `index.html`, `style.css`: the bookcase and the lesson player

Finished models are remembered in this browser.

Font: Zen Kaku Gothic New, under the SIL Open Font License (`fonts/`). The oak table picture is public domain (CC0).

Produced by Jack Orville Rose Jr

## Before every push

Run `python3 tools/stamp.py`. It marks every file with its contents, so that browsers fetch what changed, and sets the "last updated" time.
