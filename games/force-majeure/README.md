# Force Majeure

A natural disaster simulator with 500 disasters, played in the browser at up to 4K.

- **Unleash**: pick any disaster from the field guide, set its power, and click the island.
- **Survive**: ten rounds on foot. Red shelters keep out wind and debris, blue towers keep you above water.
- **Challenges**: ten goals with limited launches.

It needs a web server (GitHub Pages works) and WebGL 2. Nothing is downloaded from other sites.

| File | What it does |
| --- | --- |
| `js/catalog.js` | The 500 disasters, one line each: name, then settings |
| `js/disasters.js` | The behaviors those lines switch on and tune |
| `js/city.js`, `js/facade.js` | Port Halvard, and how its buildings break |
| `js/water.js` | Floods and tsunamis, and the sea |
| `js/spread.js` | Fire, lava, mud, snow and rock |
| `js/terrain.js`, `js/flora.js`, `js/sky.js` | The island, its forest and its weather |
| `js/post.js` | Funnels, ash columns, light and film look |
| `js/modes.js` | Survive and Challenges |

To add a disaster, add a line to `js/catalog.js`.

3D graphics by three.js (MIT). Lettering: Overpass, under the SIL Open Font License.

Produced by Jack Orville Rose Jr
