# Tiger Rush | Scrolling map test report

## Completed playthroughs

Headless Chrome ran the actual game clock, movement and encounter logic. Playwright selected levels and clicked or tapped the orange target button after each pickup. It read the score to time inputs. No character positions, timers, difficulty settings or scores were changed during these runs.

| Mode | Browser viewport | Result |
| --- | --- | --- |
| Easy | 1250 × 740, mouse | Three stars and exit on the rocky loop. Last star at about 8 s. |
| Medium | 412 × 850, touch | Six stars and exit beyond the lake. Last star at about 19 s. |
| Hard | 844 × 390, touch | Nine stars and sanctuary exit. Last star at about 34 s. |

Hard was completed from index.html. The offline file was used for Easy, Medium and a separate Hard capture run. Stopping after star three on Hard produced safe capture by the drone. Timing depends on input cadence and device performance. These runs demonstrate feasibility, not human success rates.

## Additional checks

- The merged WebP measures 7494 × 1024. Its SHA-256 is 8377A9760D5959E80B5115323C7E12D2A3C95155E97D9EAEA586FBCC337A1C63.
- Inspected a navigation overlay across all six sections. Adjusted the woodland plaza and sanctuary around vegetation. The final entrance component has 51,701 reachable cells.
- Ran 5,160 movement increments on trail, patrol and objective routes. Checked unobstructed route segments, valid actor anchors and bounded step lengths. Six blocked destinations, including the lake, snapped to accessible cells.
- Checked line of sight on open ground and across the lake. During the browser runs, ground patrol anchors remained on the mask at sampled frames.
- Tested camera clamping at all four corners and damped convergence. Mouse and touch coordinates matched the intended world target at both zoom levels in 1200 × 780, 420 × 850, 840 × 390 and 768 × 1024 viewports.
- Verified keyboard movement, navigation overlay toggle, mute and unmute, restart and return to menu. Separate tests advanced the browser clock to verify the 120, 150 and 180 second timeouts. These clock tests were separate from the playthroughs.

## Limitations

Testing used desktop Chrome and emulated touch viewports. Physical phones, Safari and sustained 60 FPS on lower-end hardware were not measured. Path boundaries are hand-traced approximations. Collision uses ground anchors, so some sprite edges can overlap foliage. Timers may display their result late if a browser suspends a background tab. The old garden-map difficulty estimates do not apply to this layout.
