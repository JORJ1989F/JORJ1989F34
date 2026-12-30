# Force Majeure

A natural disaster simulator with 600 disasters in six places, 100 of them extinction-level events, played in the browser at up to 4K.

- **Unleash**: pick any disaster from the field guide, set its power, and click the ground.
- **Just watch**: disasters play by themselves while the camera cuts between the street, rooftops, a helicopter, boats, traffic cameras and drones.
- **Watch all**: every disaster from No. 1 to No. 600, in order, each in a place where it can happen. It remembers where you stopped, and can start at any chapter.
- **Survive**: ten rounds on foot. Red shelters keep out wind and debris, blue towers keep you above water.
- **Challenges**: ten goals with limited launches.

**Export to MP4** films a disaster from start to finish, or as many minutes of a show as you like, in 720p, 1080p or 4K, wide, tall or square, with sound and names. One of the choices is **All 600, a short clip of each**: the whole field guide in one narrated film of about 40 minutes. Every frame is finished before the next one starts, so the film is smooth on a slow computer too. **Record live instead** films the game as you play it. Films are made on your own computer; nothing is uploaded. It needs a current Chrome, Edge or Safari.

The **Narrator** says a line about each disaster in Just watch, Watch all and films. Turn it off in Settings.

Places: Port Halvard (volcanic island), Cutler Flats (Great Plains farm town), San Calder (fault-line desert city), Hochstein (alpine village), Marais Bay (low hurricane coast) and Nordvik Sound (arctic harbor). The field guide marks which disasters are common in each.

The game opens in a window a little bigger than a third of the screen to go easy on the graphics card. Click outside it, or press F, to fill the browser.

**Keep play smooth** (in Settings, on by default) watches how long the graphics card takes. In busy moments the scene is drawn a little smaller and enlarged with its edges kept sharp. Turn it off to always draw at full size.

It needs a web server (GitHub Pages works) and WebGL 2. Nothing is downloaded from other sites.

| File | What it does |
| --- | --- |
| `js/catalog.js` | The 600 disasters, one line each: name, then settings |
| `js/disasters.js` | The behaviors those lines switch on and tune |
| `js/maps.js` | The six places: land, town, weather, and what happens there |
| `js/director.js` | The camera views in Just watch and Watch all |
| `js/city.js`, `js/facade.js` | The towns, and how buildings break |
| `js/water.js` | Floods and tsunamis, and the sea |
| `js/spread.js` | Fire, lava, mud, snow and rock |
| `js/terrain.js`, `js/flora.js`, `js/sky.js` | The land, its trees and its weather |
| `js/cull.js` | Leaves out what cannot be seen, and draws far-away things more simply |
| `js/post.js` | Funnels, ash columns, light and film look |
| `js/modes.js` | Survive and Challenges |
| `js/audio.js` | Every sound, for the speakers and for films |
| `js/film.js` | Writes the MP4 files |
| `js/voice.js`, `voice/` | The narrator: one recorded line for each disaster |

To add a disaster, add a line to `js/catalog.js`.

The code, pictures and letters it uses from others are listed in `LICENSES.txt`.

Produced by Jack Orville Rose Jr
