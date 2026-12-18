# Tiger Rush | Monsoon playtest

## Live controls

Chrome ran the standalone HTML using Playwright to press ordinary player controls. No position changes, clock shortcuts or score edits were used in the playthroughs.

- Garden, 1250 × 740 mouse. Collected three stars and escaped.
- Lake, 412 × 850 emulated touch. Collected six stars and escaped.
- Trail, 844 × 390 emulated touch with keyboard Pounce. Collected all nine stars and escaped after using Pounce during three police encounters. Other runs ended in safe capture. Early testing exposed narrow stretches with insufficient escape room. Some boost positions on Trail were adjusted before the winning run.

The level tests show that escape is possible. They are not player difficulty statistics.

## Focused checks

- Keyboard Shift suppressed new scent while walking. Normal motion deposited tracks after release. The PROWL toggle also worked.
- Space triggered the 0.4 s Pounce with a 5.5 s cooldown. Escape froze the timer, tiger location, scent count and cooldown for a 1.2 s observation. The resume button restarted the timer.
- Isolated game-state tests checked the 5.5 / 10 / 9999 s lifetime thresholds, strictly fresher tracking with no reversal, puddle clearing, decoy assignment, post activation cooldown, blackout duration, half guard range, drone return and safe invalid route fallback.
- Environmental positions were checked against walkability, spawn, exit and stars in each layout.
- The A* fallback checks generation-stamped visited entries before reconstructing a path. Route and pursuit use separate shared tables.

## Performance and limitations

A short 1280 × 720 headless Chrome sample produced 300 animation frames in 5.1 seconds. Its 95th percentile frame interval was 21.8 ms, with one interval of 112.6 ms. This does not guarantee uninterrupted 60 FPS. Physical phones and Safari were not tested. Ground collision uses the character anchor, so sprite edges may overlap foliage. The realistic props are generated artwork rather than documentary photos.
