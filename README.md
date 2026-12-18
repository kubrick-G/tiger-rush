# Tiger Rush | Three zoo routes

Open index.html in a modern browser with the assets folder beside it. No server, account or install is required. To produce the single-file edition, run `node build.cjs` from the project folder. An optional first argument selects the output path.

## Play

Tap a sandy path or a star. The orange arrow guides the tiger to the next star, then to the green exit. Tap elsewhere at any time to change course. Hold arrows or WASD to steer, including diagonals. Use + and − to change the view. The speaker controls all game audio.

Pick up every star and enter the exit before the countdown reaches zero. Avoid the red light. Each star alerts every active officer, vehicle and drone for 7, 8 or 9 seconds. The alert takes priority over visitor calls. A brief shield protects you at pickup. Touch a turquoise lightning bolt to accelerate for 3.5 seconds. Red searchlights call the patrols and can capture you if you linger. A frightened tourist calls nearby officers. A continuous sighting costs a heart. Losing the last heart or running out of time ends the match in safe containment. Losing a spare heart grants three seconds of protection. Patrols speed up by 18% for the last 30 seconds.

| Mode | Stars | Hearts | Limit | Exit |
| --- | ---: | ---: | ---: | --- |
| Easy | 3 | 3 | 120 s | Garden · upper right |
| Medium | 6 | 2 | 150 s | Lake · main entrance at bottom |
| Hard | 9 | 1 | 180 s | Sanctuary clearing |

The highlighted star on Easy is a suggestion. Stars can be collected in any order. Take a longer curve to break a patrol's view. The Hard drone can cross water and vegetation.

## Map and routing

Easy uses the original garden paths, Medium loops around the zoo pond and Hard crosses the long sanctuary trail. Each has its own walkable geometry, stations and items. The supplied 7494 × 1024 WebP is a fictional Vandalur-inspired panorama. No resampling is applied to the stored file. The renderer crops the current viewport and uses one uniform scale. A damped camera follows the tiger with a small dead zone. The maps are decoded before level selection. An image layer scrolls beneath the animated canvas. A shared reverse search routes all responding patrols without repeating an A* search per officer.

In navigation.js each trail consists of [x, y, radius] knots in logical coordinates. Multiply by two on the long trail and pond maps. The garden uses a 600 by 466 reference. Interpolated circular footprints make a 2-unit grid (4 source pixels on the trail). A flood fill keeps only the entrance-connected region. The walkable mask is deliberately conservative near fences and dense growth. Solid areas are the complement of the mask.

A* uses an octile heuristic, a binary heap, generation-stamped cost arrays and a bounded cache. Diagonal movement requires both adjacent cells. The line traversal used to simplify each route checks grid crossings and both sides of a corner. The same mask controls patrol sight and movement. Ground collisions use the actor's anchor point. Sprite edges, shadows and artwork above the feet can overlap scenery.

During play press **N** to toggle navigation debugging. Cyan marks accessible ground, red marks blocked ground, white dots show control points. Debugging defaults to off. Route dots show the current destination. Visitor positions, star locations, patrol stations and exit coordinates live in game.js.

## Files and credits

- index.html and style.css define the interface.
- game.js provides the camera, patrols, animation, input, sound and outcomes.
- navigation.js includes the trail data and pathfinder.
- DEMO.md contains a two-minute presentation.
- The menu photo and panorama were supplied for this project. The moving tiger, people and vehicles use generated artwork.
- [Tiger Growling](https://soundbible.com/1485-Tiger-Growling.html) by Mike Koenig, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Unmodified MP3 with volume controlled in the game. Footfalls and interaction sounds use Web Audio.

The prior garden layout remains available at the local Git tag keerthi/v1.0.0. This scrolling edition is an uncommitted working copy.
