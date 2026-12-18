# Tiger Rush | Monsoon escape

Open index.html in a modern browser with the assets folder beside it. No server, account or install required. Run `node build.cjs` to create a standalone Tiger-Rush.html or pass an output file as the first argument.

## Play

Tap a path, pickup or star. The gold arrow takes you toward the next objective. Collect all the stars and reach EXIT before time runs out. Red cones, moving searchlights and close encounters can lead to safe capture. Lose the last heart or run out of time and the rescue team wins.

| Map | Stars | Hearts | Ground units | Active play |
| --- | ---: | ---: | ---: | ---: |
| Easy · Garden | 3 | 3 | 4 | 120 s |
| Medium · Lake | 6 | 2 | 7 | 150 s |
| Hard · Trail | 9 | 1 | 13 plus a drone | 180 s |

- **Arrow keys / WASD** steer continuously. Tap a different path to redirect. Use + or − for zoom.
- **Shift / PROWL** moves at 65% speed without leaving new tracks. The emerald ring indicates stealth. Existing prints can still give you away.
- **Space / Pounce** multiplies speed by 1.65 for 0.4 seconds with a 5.5-second cooldown. Aim before dashing. Turquoise bolts grant 1.85 seconds of faster travel.
- **Esc / pause** freezes the clock and opens the photo guide. The speaker mutes audio.

## Leave a trail or disappear

Each new scent cell leaves an amber pugmark. The wanted meter climbs when patrols are alerted. Units close on the tiger and some move to block the route. An amber paw marks a guard pursuing fresher tracks. A tourist sighting takes priority over scent. Step into water to break the chase.

| Object | Garden tile | Effect |
| --- | --- | --- |
| Puddles | 25 and 38 | Wash tracks and send patrols back to their routes |
| Fuse cabinet | 20 | 7 seconds of darkness, half sight range, quieter visitors and blinded drone. Recharges in 22 seconds |
| Dog in foliage | 60 | Draw guards to the opposite lane for 6 seconds. Recharges in 18 seconds |

Garden uses the original landmark numbering, with start 54 and exit 8. The Lake and Trail maps place equivalent props on paths in their own coordinate systems. The game uses an independent 14-unit scent lattice so stamps remain readable on continuous routes. A print lasts 5.5 seconds when more than a minute remains, 10 seconds in the next phase and effectively forever in the last 30 seconds. At that point rain stops and patrols move 22% faster.

## Implementation

The map layer scrolls below a transparent gameplay canvas. navigation.js rasterizes variable-width path data, checks connectivity, and uses cached A* routes with line-of-sight smoothing. A reverse search shares pursuit directions across all responders. Press N to inspect walkable areas and blocked ground. The tiger and patrols use directional animation and spatial footfalls.

The Vandalur menu photograph and panoramic trail were supplied for the project. The maps are fictional game layouts. The photographic-style sprites and environmental objects are generated artwork. [Tiger Growling](https://soundbible.com/1485-Tiger-Growling.html) by Mike Koenig is used unchanged with adjusted playback volume under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

See DEMO.md for the presentation and TEST-REPORT.md for checks and limitations.
