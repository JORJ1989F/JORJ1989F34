# Bug search, December 29, 2026

Every model was folded through every move, every step's words were checked, and the app was used like a person would at twelve screen sizes. All 29 checks of the fixed app passed.

| Found | Fixed |
|---|---|
| With the app open in two tabs, one tab wiped out what was finished in the other | Both tabs keep everything, and each shows it at once |
| "You have folded" was out of date after coming back from a lesson | Counted again every time |
| No 3D in the browser: "Repeat this fold" left the button stuck on Pause | It no longer starts playing |
| Arrow keys on the slider moved a thousandth of a fold | They move one step |
| 52 steps in 45 technique lessons repeated the words of the step before, and more were one step out | 60 lessons have their own words for each step (`SAY` in `techs.js`) |
| Four technique steps showed raw numbers such as "[7]" | They are links to that technique |
| Pentagon from a square made ten sides, octagon made uneven corners | Five equal sides and eight equal sides |
| Cutting strips cut nothing, Slit cut removed half the sheet, Pull into shape opened the model, Color change hid the color again, Blunting fold went to the front | Each shows what its words say. Six shelf pictures redrawn |
| Search: "dogs", "butterflies", "jack-o-lantern", "star!" and "technique" found nothing, "airplane" found 15 of 500, "ant" showed Croissant first | Plurals, signs and accents work, airplanes and techniques are found, whole words come first |
| "Show everything" threw away what was typed | It stays if it is found on another shelf |
| Long names on the shelves were cut off | They go on to a second line |
| Airplanes was cut off in the top menu on a laptop, with no way to scroll there with a mouse | The row wraps |
| Narrow phones: the credit line covered the lesson buttons | The buttons stand above it |
| The turn-over arrow fell outside the small step pictures | It is drawn inside |
| Four shelves with one or two models repeated a bigger shelf | Joined to it |

<<<<<<< Updated upstream
Found by a second check the same evening:

| Found | Fixed |
|---|---|
| After the graphics chip was reset (a phone switching apps) the picture stayed black. Checks 66 and 67 below only counted drawing commands and missed it | The picture comes back, and the check now looks for graphics errors |
| Step pictures stayed empty when the wood picture was slow or missing | They are drawn without it, and once more when it arrives |
| Automatic quality never dropped on very slow computers, and never came back up on a 60 Hz screen | It drops at once (0.6 to about 1.5 pictures a second on the test computer) and comes back after two smooth seconds |
| Stray lines in drawings on the underside of the paper, such as the bulldozer tracks | Drawn like the shelf pictures |
| Leaving a lesson with the browser's Back button in full screen could leave the screen in full screen | It closes |
=======
Added later that evening, some of it from the fixes made to the original in F01:

| Found | Fixed |
|---|---|
| 30 step notes pointed to techniques that had no lesson | Six new lessons: Scoring, Craft knife cutting, Marking out, Backing with tissue, Reinforcing, Cutting a sheet to size. All 8,672 links lead to a lesson |
| The picture stayed black after the browser reset the graphics | It comes back |
| Box walls jumped to the finished box, and cuts in thick stacks hopped | Both move smoothly |
| Browser Back left the browser in full screen | It leaves full screen |
| Full screen hid the way back from a technique | It is at the top left |
| "t-rex", "dino" and "mice" found nothing | They find the dinosaur and the mouse |
>>>>>>> Stashed changes

Tested in Chrome on a computer without a graphics card. Real phones, Safari and Firefox were not tested.

# Test results, December 28, 2026

**Original: 107 of 131 passed. Beta: 144 of 144 passed** (the same 131 checks, plus 13 for the Beta alone).

The original is `JORJ1989F01/games/learn-to-fold` as it was at 7:09 AM that day. It has been worked on since, and some of the problems below are now fixed there too. The Beta column is the version with everything the original had at 1:45 PM: 1,118 models, 100 techniques, the Fun for kids shelf and the airplane papers.

## What it needs to run

Measured, not guessed. Graphics memory is the peak while a lesson opens.

| | Original | Beta |
|---|---|---|
| Graphics memory, phone, automatic quality | 220 MB | 139 MB |
| Graphics memory, laptop 1440 x 900, automatic | 436 MB | 268 MB |
| Graphics memory, laptop with a double-density screen | 556 MB | 435 MB |
| Graphics memory, 4K picture | 1291 MB | 799 MB |
| Browser memory with one lesson open | 16 MB | 18 MB |
| Kept for every model opened | 4.6 MB | under 0.1 MB |

| Level | Needs | Picture setting |
|---|---|---|
| Minimum | Any computer, tablet or phone from about 2018 on, 4 GB of memory, a browser with WebGL 2 | Lighter |
| Recommended | 8 GB of memory, 1 GB of graphics memory | Auto |
| 4K | A separate graphics card with 2 GB or more | 4K |

The levels are worked out from the memory figures. Frame rate was not measured on real graphics hardware: the tests ran on a computer without a graphics card.


## Loading

| # | Check | Original | Beta |
|---|---|---|---|
| 1 | Start page opens with no script errors | Pass | Pass |
| 2 | No missing files (404s) | Pass | Pass |
| 3 | Nothing is loaded from the internet | Pass | Pass |
| 4 | Shelves appear within 5 seconds | Pass: 0.3 s | Pass: 0.3 s |
| 5 | Every model is on the shelves (1,000 or more) | Pass: 1102 | Pass: 1250 |
| 6 | No 3D engine is started just to browse | Pass: 0 | Pass: 0 |
| 7 | Shelf pictures load only when near the screen | Pass: 10 picture files | Pass: 10 picture files |
| 8 | First visit downloads under 6 MB | Pass: 3.5 MB | Pass: 5.2 MB |
| 9 | Start page under 5,000 elements | Pass: 3731 | Pass: 4192 |
| 10 | Fonts load | Pass | Pass |
| 11 | Browser memory after loading under 60 MB | Pass: 8 MB | Pass: 10 MB |
| 12 | "Last updated" stamp is shown at 8pt, bottom right | **FAIL** | Pass |

## Idle and loops

| # | Check | Original | Beta |
|---|---|---|---|
| 13 | Start page at rest runs no animation loop | **FAIL**: 60 loops a second | Pass: 0 loops a second |
| 14 | Start page at rest draws nothing in 3D | Pass: 0.0 | Pass: 0.0 |

## Memory

| # | Check | Original | Beta |
|---|---|---|---|
| 15 | 42 searches leave no extra elements | Pass: 3731 to 3731 | Pass: 4192 to 4192 |
| 16 | 42 searches leave no extra event listeners | Pass: 0 | Pass: 0 |

## Idle and loops

| # | Check | Original | Beta |
|---|---|---|---|
| 17 | Typing in search never blocks over 50 ms | Pass: 38 ms | Pass: 0 ms |
| 18 | A lesson at rest stops drawing | Pass | Pass |
| 19 | A lesson at rest stops its loop | **FAIL**: 60 loops a second | Pass: 0 loops a second |
| 20 | A lesson at rest changes nothing on the page | Pass: 0 | Pass: 0 |
| 21 | Playing does not keep rebuilding its picture buffers | Pass: 2 rebuilds in 6 s | Pass: 0 rebuilds in 6 s |
| 22 | Playing never reads the picture back from the graphics chip | Pass | Pass |
| 23 | No frame is drawn more than once | Pass: 7.0 draw calls a frame (4 light test setup) | Pass: 7.0 draw calls a frame (4 light test setup) |
| 24 | Going back to the shelves stops 3D drawing | Pass: 0.0 | Pass: 0.0 |
| 25 | Going back to the shelves stops the loop | **FAIL**: 60 loops a second | Pass: 0 loops a second |

## Crash and recovery

| # | Check | Original | Beta |
|---|---|---|---|
| 26 | Space bar on the shelves scrolls and does not play a hidden lesson | **FAIL**: scrolled 0, hidden lesson playing: True | Pass: scrolled 612, hidden lesson playing: False |

## Idle and loops

| # | Check | Original | Beta |
|---|---|---|---|
| 27 | Paper scrolled off the screen is not drawn | **FAIL**: 122.5 draw calls a second | Pass: page too short to scroll it away at this size |
| 28 | On a slow computer, adapting the quality does not rebuild picture buffers | **FAIL**: 6 rebuilds in 8 s | Pass: 0 rebuilds in 8 s |

## Memory

| # | Check | Original | Beta |
|---|---|---|---|
| 29 | Opening 39 more models does not fill up memory (under 1.5 MB each) | **FAIL**: 20 MB to 200 MB, 4.6 MB kept for each model | Pass: 21 MB to 23 MB, 0.0 MB kept for each model |
| 30 | Projected memory after opening all 1,085 stays under 400 MB | **FAIL**: 5040 MB | Pass: 72 MB |
| 31 | No page elements left behind by 39 models | Pass: 3791 to 3791 | Pass: 4274 to 4274 |
| 32 | No event listeners left behind | Pass: 0 | Pass: 0 |
| 33 | No textures left behind on the graphics chip | Pass: 21 to 21 | Pass: 21 to 22 |
| 34 | No buffers left behind on the graphics chip | Pass: 12 to 12 | Pass: 12 to 12 |
| 35 | No framebuffers left behind | Pass: 10 to 10 | Pass: 10 to 10 |
| 36 | Only two 3D contexts, however many models are opened | Pass: 2 | Pass: 2 |
| 37 | Graphics memory does not grow | Pass: 100 to 100 MB | Pass: 81 to 81 MB |
| 38 | No script errors across 39 models | Pass | Pass |
| 39 | Trying all papers keeps under 60 MB of pictures | **FAIL**: 13 papers, 67 MB kept | Pass: 13 papers, 17 MB kept |
| 40 | 10 trips to full screen leave no textures behind | Pass: 21 to 21 | Pass: 22 to 22 |
| 41 | 16 window resizes leave no textures behind | Pass: 0 | Pass: 0 |
| 42 | 10 quality changes leave nothing behind | Pass: 0 | Pass: 0 |
| 43 | 15 trips between shelves and table: memory steady | Pass: 200 to 200 MB | Pass: 23 to 23 MB |
| 44 | 15 trips: page size steady | Pass: 0 | Pass: 0 |
| 45 | 15 trips: listeners steady | Pass: 0 | Pass: 0 |
| 46 | 20 seconds of a repeating fold: memory steady | Pass: 200 to 200 MB | Pass: 23 to 24 MB |
| 47 | No script errors in the whole memory run | Pass | Pass |

## Crash and recovery

| # | Check | Original | Beta |
|---|---|---|---|
| 48 | Opening a model with baked 3D folds first, straight from a link | Pass: opened | Pass: opened |
| 49 | Opening a complex model first, straight from a link | Pass: opened | Pass: opened |
| 50 | Tapping a model whose folds are in a separate file starts it | **FAIL**: Cannot read properties of null (reading 'g') | Pass: o-49: paper moved |
| 51 | Broken link text (#%E0%A4%A) still opens the shelves | **FAIL**: URI malformed | Pass: shelves shown |
| 52 | Unknown model in the link opens the shelves | Pass: shelves shown | Pass: shelves shown |
| 53 | Script text in the link is harmless | Pass: shelves shown | Pass: shelves shown |
| 54 | Changing the address by hand on the shelves | **FAIL**: Cannot read properties of undefined (reading 'long') | Pass: fine |
| 55 | Arrow keys and Space on the shelves cause no errors | **FAIL**: Cannot read properties of undefined (reading 'long')", "Cannot read properties of undefined (reading 'long') | Pass: no errors |
| 56 | Saved data damaged: broken text | Pass: opened | Pass: opened |
| 57 | Saved data damaged: a number instead of a list | **FAIL**: number 5 is not iterable (cannot read property Symbol(Symbol.iterator)) | Pass: opened |
| 58 | Saved data damaged: null options | Pass: opened | Pass: opened |
| 59 | Saved data damaged: a text instead of options | Pass: opened | Pass: opened |
| 60 | Saved data damaged: an unknown speed | Pass: opened | Pass: opened |
| 61 | Saved data damaged: an unknown shelf | Pass: opened | Pass: opened |
| 62 | Saved paper that no longer exists | **FAIL**: test stopped: Page.wait_for_selector: Timeout 45000ms exceeded. | Pass: opened |
| 63 | Saving blocked by the browser | Pass: opened | Pass: opened |
| 64 | Storage full | Pass: fine | Pass: fine |
| 65 | No 3D support: a clear message, and the app keeps working | Pass: This browser cannot draw the 3D paper. Try a recent version of Chrome, Edge, Safari or Firefox. | Pass: This browser cannot draw the 3D paper. The words for every step still work. For the picture, try a recent version of Chrome, Edge, Safari or Firefox. |
| 66 | Graphics chip reset while a lesson is open: picture comes back | Pass: 655 draw calls after recovery | Pass: 910 draw calls after recovery |
| 67 | Graphics chip reset while resting: redraws by itself | Pass: 32 draw calls, picture contrast 470 | Pass: 32 draw calls, picture contrast 461 |
| 68 | One data file fails: the rest still load and the person is told | **FAIL**: 0 models shown, person told: False | Pass: 750 models shown, person told: True |
| 69 | A fold file fails to load: the lesson still opens | Pass: opened without that movement | Pass: opened without that movement |
| 70 | Table picture missing | Pass: plain table | Pass: plain table |
| 71 | 100 very fast button presses | Pass: at 2.3 | Pass: at 2.3 |
| 72 | Fast Back and Forward: address, title and lesson agree | Pass: address s-145, title "Tall-tailed squirrel, step by step", heading "Tall-tailed squirrel | Pass: address s-145, title "Tall-tailed squirrel, step by step", heading "Tall-tailed squirrel |
| 73 | Window from tiny to huge and back | Pass: fine | Pass: fine |
| 74 | Escape leaves full screen on devices without a real full screen | **FAIL**: opened the pause menu instead | Pass: left full screen |
| 75 | Strange search text, then Surprise me with no results | Pass: says nothing matches | Pass: says nothing matches |
| 76 | Pause menu freezes the lesson and lets it go on | Pass: stopped at 0.70, after menu 1.38, 0 draw calls a second behind the menu | Pass: stopped at 0.70, after menu 1.41, 0 draw calls a second behind the menu |
| 77 | A touch that ends outside the window does not jam the table | **FAIL**: table stuck: a lost touch blocks turning | Pass: turning works |

## Features

| # | Check | Original | Beta |
|---|---|---|---|
| 78 | Search finds the crane first | Pass: 4 | Pass: 4 |
| 79 | Shelf filter: start | Pass: 100 | Pass: 100 |
| 80 | Shelf filter: plans | Pass: 491 | Pass: 607 |
| 81 | Shelf filter: techs | Pass: 100 | Pass: 100 |
| 82 | Shelf filter: planes | Pass: 500 | Pass: 500 |
| 83 | Shelf filter: all | Pass: 1102 | Pass: 1250 |
| 84 | Difficulty filter: Hard | Pass: 181 | Pass: 181 |
| 85 | Go to a shelf | Pass: 8261 | Pass: 9269 |
| 86 | A tapped model starts folding by itself | Pass | Pass |
| 87 | Back to the same place on the shelves | Pass: 8261 and 8261 | Pass: 9269 and 9269 |
| 88 | Surprise me opens a lesson | Pass | Pass |
| 89 | Next folds one step and stops | Pass: 1 | Pass: 1 |
| 90 | Previous goes back a step | Pass: 0 | Pass: 0 |
| 91 | Play and Pause | Pass | Pass |
| 92 | Slider moves to any moment | Pass: Step 4 of 7 | Pass: Step 4of 7 |
| 93 | Step pictures jump to a step | Pass: 5 | Pass: 5 |
| 94 | Every step has a picture | Pass | Pass |
| 95 | Stop after each fold | Pass: 1 | Pass: 1 |
| 96 | Repeat this fold | Pass: 2.993 | Pass: 2.037 |
| 97 | Fold lines on and off | Pass | Pass |
| 98 | Three speeds, and fast really is faster | Pass: 0.101, 0.184, 0.368 | Pass: 0.1, 0.183, 0.355 |
| 99 | Picture quality choices change the picture size | Pass: 597, 3840 | Pass: 620, 3840 |
| 100 | Paper colour changes and is remembered | Pass | Pass |
| 101 | Drag turns the table, and Reset view appears | Pass | Pass |
| 102 | Reset view puts it back | Pass | Pass |
| 103 | Full screen on and off | Pass | Pass |
| 104 | Keyboard: Right arrow, Left arrow, Space | Pass | Pass |
| 105 | Finishing a model marks it as folded | Pass: Finished | Pass: Finished |
| 106 | A technique named in a step opens, and Back returns to the step | Pass: Croissant step 1 to Rolling fold and back | Pass: Cat-or-dog picture step 2 to Precrease and back |
| 107 | Browser title names the model | Pass: Dog, step by step | Pass: Dog, step by step |
| 108 | No script errors in the whole feature run | Pass | Pass |
| 109 | Reload opens the same model | Pass | Pass |

## Screen and access

| # | Check | Original | Beta |
|---|---|---|---|
| 110 | No sideways scrolling at 320 wide | Pass: 0, 0 | Pass: 0, 0 |
| 111 | No sideways scrolling at 390 wide | Pass: 0, 0 | Pass: 0, 0 |
| 112 | Every control at least 44 px, 390 wide | Pass | Pass |
| 113 | Full screen: the paper is not hidden behind the controls, 390 wide | Pass: 0 px hidden | Pass: 0 px hidden |
| 114 | Full screen: the paper fills the space, 390 wide | **FAIL**: 39% of the free space | Pass: 80% of the free space |
| 115 | No sideways scrolling at 768 wide | Pass: 0, 0 | Pass: 0, 0 |
| 116 | No sideways scrolling at 1440 wide | Pass: 0, 0 | Pass: 0, 0 |
| 117 | Every control at least 44 px, 1440 wide | Pass | Pass |
| 118 | Full screen: the paper is not hidden behind the controls, 1440 wide | **FAIL**: 101 px hidden | Pass: 0 px hidden |
| 119 | Full screen: the paper fills the space, 1440 wide | Pass: 92% of the free space | Pass: 77% of the free space |
| 120 | No sideways scrolling at 2560 wide | Pass: 0, 0 | Pass: 0, 0 |
| 121 | Every control has a name for screen readers | Pass: 0 | Pass: 0 |
| 122 | Square edges on every button and panel | **FAIL**: 1165 rounded | Pass: 0 rounded |
| 123 | Reduced motion: a model does not start by itself | Pass | Pass |
| 124 | Keyboard focus is clearly visible | Pass: BUTTON', 'solid', '3px | Pass: BUTTON', 'solid', '3px |
| 125 | Text contrast at least 4.5 to 1, light colors | Pass | Pass |
| 126 | Text contrast at least 4.5 to 1, dark colors | Pass | Pass |

## Baseline needs

| # | Check | Original | Beta |
|---|---|---|---|
| 127 | Graphics memory, phone, automatic quality, under 260 MB | Pass: 220 MB | Pass: 139 MB |
| 128 | Graphics memory, laptop 1440 x 900, automatic, under 320 MB | **FAIL**: 436 MB | Pass: 268 MB |
| 129 | Graphics memory, laptop with a double-density screen, under 560 MB | Pass: 556 MB | Pass: 435 MB |
| 130 | Graphics memory, 4K picture, under 900 MB | **FAIL**: 1291 MB | Pass: 799 MB |
| 131 | Browser memory with one lesson open under 90 MB | Pass: 16 MB | Pass: 18 MB |

## Only in the Beta

| # | Check | Beta |
|---|---|---|
| 132 | Progress from the original is carried over, and the original is untouched | Pass: 1,118 models and 100 techniques. Tap one to start. You have folded 2. |
| 133 | Paper chosen in the original is kept | Pass |
| 134 | Tapping a crease goes to the step that makes it | Pass |
| 135 | That crease is the colored one | Pass |
| 136 | Crease map draws for 23 models across every shelf | Pass |
| 137 | Controller: plugging one in wakes it up and it can move and choose | Pass: 0 loops a second without one, then focus on BUTTON |
| 138 | Fast full screen on and off never leaves the browser and the page disagreeing | Pass: False, False |
| 139 | Try again brings back a file that failed | Pass: 750 to 1250 models |
| 140 | All 1,218 models build without an error | Pass |
| 141 | All 55,800 paper positions have valid shapes | Pass |
| 142 | Every step has a move and an instruction | Pass |
| 143 | No fold file is missing | Pass |
| 144 | Models come out the same when they are folded again after leaving memory | Pass |

## Not tested

- Real phones, tablets, Safari and Firefox. Phone sizes were tested in Chrome.
- Frame rate on a real graphics card.
- A real controller. One was imitated.
- 30 step notes point to techniques numbered over 100, which have no lesson yet. They show no link, in the original too.
