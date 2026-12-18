# 🐯 TIGER RUSH — Chennai Night Escape

A 2-minute reverse-Pac-Man stealth-runner built for **MVP-Rush**.

- **Live Game:** https://tiger-rush.vercel.app
- **Local Play:** Open `index.html` directly in any modern browser (zero build step or dependencies).

---

## 🎮 Controls & Rules (20-Second Guide)
- **`WASD` / `Arrow Keys`:** Move through Chennai's streets and dark green alleys.
- **Hold `Shift` (Shadow Prowl):** Move quietly without leaving a scent trail.
- **`Space` (Pounce Dash):** Short speed burst (6s cooldown).
- **`M`:** Mute/unmute Web Audio synth SFX.
- **`Esc` / `?`:** Pause & Field Guide.

### Core Mechanics
- **Reverse Dots (Scent Trail):** Running leaves glowing pugmarks (`scentMap`). Police Jeeps lock onto your trail and sprint along it.
- **Monsoon Puddles (`~`):** Step through storm drains to wash your active scent trail clean.
- **Fuse Boxes (`⚡`):** Black out a quadrant for 12s—hiding you from the Drone and calming Residents.
- **Decoys (`🐕`):** Trigger a fake WhatsApp sighting ping across the map to pull Police & Drone away.
- **Win Condition:** Collect all **3 Sanctuary Clues** (`💧`, `🌿`, `🐾`) and enter the glowing **Guindy Forest Gate (`🌲`)** before sunrise!

---

## 📁 Project Structure
- `index.html` — Game stage, HUD, Start/End/Help modals
- `style.css` — Layout, responsive canvas sizing, dark night-grid theme
- `game.js` — 25×17 grid engine, BFS AI (`Police`, `Vet`, `Drone`, `Residents`, `Chopper`), Web Audio synth
