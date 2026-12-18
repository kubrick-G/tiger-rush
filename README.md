# Tiger Rush

Open index.html in a browser. No installation or network needed. Keep assets beside the source files.

Tap a star or path to steer. Hold arrow keys or WASD to move continuously. Collect one point per star and reach the green exit in the bottom center before time runs out. Each star sends patrols after you for 6, 7 or 8 seconds on Easy, Medium or Hard. A brief shield gives you time to turn. Watch the red cones and move behind hedges to break sight. Contact also counts as exposure.

| Level | Stars | Hearts | Patrols | Seconds |
| --- | --- | --- | --- | --- |
| Easy | 3 | 1 | 2 | 120 |
| Medium | 6 | 1 | 3 | 105 |
| Hard | 9 | 1 | 4 | 90 |

A frightened visitor calls both officers to nearby paths. Blue flags mark responding officers. On Hard, a drone flies over hedges toward you during each chase.

One sustained detection ends the run in safe capture. Patrols move 22% faster in the last 30 seconds. The speaker toggles synthesized effects.

The menu uses the supplied Vandalur Zoo photograph. The supplied park illustration defines the route network, with the tiger starting by its enclosure and the exit under the main arch. The moving characters and vehicles use generated artwork.

[Live demo](DEMO.md)

## Animation and sound

The stride cycles follow distance traveled. The tiger runs during a chase. Officers run during pursuit and tourist calls. Paw and boot sounds are synthesized with Web Audio.

[Tiger Growling](https://soundbible.com/1485-Tiger-Growling.html) by Mike Koenig, used under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). The MP3 is unchanged. The game adjusts playback volume.

## Version history

| Git tag | Contents |
| --- | --- |
| keerthi/v1.0.0 | Original garden grid with directional animation and sound |
| keerthi/v1.1.0 | Illustrated zoo, curved routes, bridge, gate and perspective |

Run node build.cjs from v1.1.0 to produce a self-contained Tiger-Rush.html. Both versions can also run directly from index.html.

To inspect the old map without changing your current branch, run git archive -o garden.zip keerthi/v1.0.0 and extract the ZIP. For a history-preserving rollback on a clean branch, run git revert keerthi/v1.1.0 to reverse the map commit. Review conflicts if newer commits changed the same files.
