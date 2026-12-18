# Tiger Rush | Three-map playtest

Headless Chrome, real-time inputs through the visible buttons, no teleportation or clock changes during matches. Runs used the standalone HTML.

- Easy, Garden, 1250 × 740 mouse. Three stars and successful escape.
- Medium, Lake, 412 × 850 emulated touch. Six stars and successful escape.
- Hard, Trail, 844 × 390 emulated touch. Nine stars and successful escape. Earlier tests also produced safe captures. A boost was added before the grassland crossing after two losses there.

The Easy and Medium wins preceded a small adjustment to searchlight sweep width. The final Hard win used the adjusted lights. These runs check playability and do not predict player win rates.

## Additional checks

- Switched Garden, Lake, Trail and Garden again in one browser session. Each had a single visible background and reset the timer display, zoom, score, patrols and pickups.
- The first Garden bolt accelerated the tiger to about 199 world units per second. Both Garden responders had pursuit paths after the first star.
- Tested the shared routing algorithm from every station to all collectible, searchlight and exit positions for each map. All reached their targets on the walkable mask. The three connected masks contain 23,701, 11,479 and 51,701 cells.
- A 5.1-second 1280 × 720 Chrome sample during development rendered 295 frames before and 300 after separating the map layer. Worst frame intervals were 183 ms and 151 ms respectively. These short samples on the trail are indicative only. They do not establish a sustained performance improvement. The finished game also limits simulation substeps and shares pursuit searches.

## Limitations

Physical phones, slower GPUs and Safari were not tested. Occasional long frames are still possible. Character anchors follow the paths but the outer edges of sprites can overlap nearby scenery. The three-minute limit uses the existing wall-clock deadline. Background browser suspension can delay the result display.
