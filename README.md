# Hunters Trip

A stylized, fast low-poly 3D summer morning hunting simulator built with Three.js & Vite.

## Play Online (GitHub Pages)
Once GitHub Pages is active on `main` → `/docs`, play right in Chrome or Edge at:
**https://tballs.github.io/Hunters-Trip/**

*(Tip: In Chrome or Edge, open the menu `⋮` → **Cast, save, and share** → **Install page as app...** to create a fullscreen desktop shortcut on your PC!)*

## What's Inside
- **Hunting Lodge & 12-Slot 3D Trophy Wall:** Walk inside the cozy lodge to view mounted Bison, Crocodile, Duck, and Goose trophies, check Challenges in the Journal, or use the Gunsmith Workbench.
- **Drivable Red Trail ATV:** Parked right outside the Lodge (`E` to ride, `W/S` drive, `A/D` steer, `F` horn, `V` camera toggle).
- **Three Hunting Areas:**
  - **Bison Plains & Pine Forest:** Stalk herds, crouch (`C`) or lie prone (`Z` / `X`) for vital heart/chest shots.
  - **Croc Swamp Stand:** Climb the ladder (`E`) into the elevated stand overlooking swamp crocodiles.
  - **Lake Duck Blind & Buster the Dog:** Step into the blind with your Shotgun, press `Q` to call Ducks and Geese closer, and watch Buster swim/run out to fetch every bird you drop.
- **51 Gun Mods (Realistic + Silly):** Customize both your **Trailblazer Bolt Rifle** and **Marshland Pump Shotgun** across 8 slots (`G` for Gunsmith)—from 4x/8x/Thermal scopes, suppressors, chokes, and green lasers to Googly-Eyes Sight, Pirate Spyglass, Rubber Duck Suppressor, Blunderbuss Trumpet Horn, Literal Banana Mag, Rainbow Laser Bolts, Confetti Shells, Plunger Rounds, Boing Spring Stock, and Mini Disco Ball!

## Quick Controls
- **Move:** `W A S D` &nbsp;|&nbsp; **Sprint:** `Shift` &nbsp;|&nbsp; **Crouch:** `C` &nbsp;|&nbsp; **Prone:** `Z` or `X`
- **Aim / Scope:** `Right Click` (Hold `Shift` while aiming to steady breath)
- **Shoot:** `Left Click` or `Space` &nbsp;|&nbsp; **Reload:** `R`
- **Weapons:** `1` Rifle, `2` Shotgun, `3` or `B` Binoculars
- **Interact (Lodge / Harvest / ATV / Ladder / Blind):** `E`
- **Animal Call:** `Q` &nbsp;|&nbsp; **Dog Whistle (Follow / Stay / Fetch):** `T`
- **Gunsmith Workbench:** `G` &nbsp;|&nbsp; **Field Map & Fast Travel:** `M` &nbsp;|&nbsp; **Controls:** `H`

## Run Locally or Host on Home Wi-Fi
- **Single-File Offline Play:** Double-click `docs/index.html` directly in Chrome or Edge.
- **Home Wi-Fi Server:** Double-click `play-on-lan.bat` (Windows) or run `./play-on-lan.sh` (Mac/Linux).
- **Rebuild from Source:**
  ```bash
  npm install
  npm run dev     # Live dev server
  npm run build   # Builds dist/index.html (copy to docs/index.html for Pages)
  ```