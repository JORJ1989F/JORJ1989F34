# Force Majeure

A natural disaster simulator with 500 disasters in six places, played in the browser at up to 4K.

- **Unleash**: pick any disaster from the field guide, set its power, and click the ground.
- **Just watch**: disasters play by themselves while the camera cuts between the street, rooftops, a helicopter, boats, traffic cameras and drones.
- **Survive**: ten rounds on foot. Red shelters keep out wind and debris, blue towers keep you above water.
- **Challenges**: ten goals with limited launches.

Places: Port Halvard (volcanic island), Cutler Flats (Great Plains farm town), San Calder (fault-line desert city), Hochstein (alpine village), Marais Bay (low hurricane coast) and Nordvik Sound (arctic harbor). The field guide marks which disasters are common in each.

The game opens in a window a little bigger than a third of the screen to go easy on the graphics card. Click outside it, or press F, to fill the browser.

It needs a web server (GitHub Pages works) and WebGL 2. Nothing is downloaded from other sites.

| File | What it does |
| --- | --- |
| `js/catalog.js` | The 500 disasters, one line each: name, then settings |
| `js/disasters.js` | The behaviors those lines switch on and tune |
| `js/maps.js` | The six places: land, town, weather, and what happens there |
| `js/director.js` | The camera views in Just watch |
| `js/city.js`, `js/facade.js` | The towns, and how buildings break |
| `js/water.js` | Floods and tsunamis, and the sea |
| `js/spread.js` | Fire, lava, mud, snow and rock |
| `js/terrain.js`, `js/flora.js`, `js/sky.js` | The land, its trees and its weather |
| `js/post.js` | Funnels, ash columns, light and film look |
| `js/modes.js` | Survive and Challenges |

To add a disaster, add a line to `js/catalog.js`.

3D graphics by three.js (MIT). Lettering: Overpass, under the SIL Open Font License.

Produced by Jack Orville Rose Jr
