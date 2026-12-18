# 🐯 TIGER RUSH — Vandalur Zoo Escape

Built for **MVP-Rush** (December 2026 Chennai Zoo Escape challenge).  
Combines custom Vandalur Zoo artwork, directional stride animation, raycast flashlight cones, and spatial footsteps with an original **Reverse-Dots Scent Trail & Environmental Stealth** core mechanic.

- **Live Game:** https://tiger-rush.vercel.app
- **Local Play:** Open `index.html` (via a static server or browser) — zero build step required.

---

## 🎮 Controls & Rules
- **Tap / Click any tile** or use **`WASD` / `Arrow Keys`** to navigate Vandalur Park.
- **Hold `Shift` (or click `🥷 PROWL`)**: Move quietly without leaving glowing pugmark scent dots.
- **`Space` (Pounce Dash)**: Quick speed burst (5.5s cooldown).
- **`Esc` / `⏸`**: Pause & resume cleanly.
- **`M`:** Mute / unmute audio (`growl.mp3` + spatial stereo footsteps).

### Core Mechanics
1. **Reverse Dots (Scent Trail):** Running leaves glowing amber pugmarks (`scentMap`). Guards crossing your trail lock on (`🐾`) and follow your freshest footsteps forward.
2. **Monsoon Puddles (`💧`):** Step through rainwater puddles to wash away your active scent trail and break tracking.
3. **Park Fuse Box (`⚡`):** Trip the fuse box for a **7s Park Blackout**—halving all guard vision cones and blinding the Hard-mode Drone.
4. **Decoy Bush (`🐕`):** Trigger a fake sighting ping on the opposite side of the park to lure patrols away.
5. **Escalation:** Rain washes scent in 5.5s early → 10s mid-game → **Final 30s:** rain stops, scent becomes permanent, and patrols speed up (`1.22×`).
6. **Win Condition:** Collect all stars (**Easy: 3 / Medium: 6 / Hard: 9**) and reach the green **EXIT** at top-right before time runs out.
