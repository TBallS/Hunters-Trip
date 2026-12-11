# Hunters Trip

A realistic low-poly 3D hunting simulator built with Three.js & Vite.

## Play Online (GitHub Pages)
Play directly in Chrome or Edge at:
**https://tballs.github.io/Hunters-Trip/**

*(Tip: In Chrome or Edge, open the menu `⋮` → **Cast, save, and share** → **Install page as app...** to put a fullscreen desktop shortcut on your PC!)*

## What's New in v2.0
- **3 Switchable Maps:**
  - **Summer Valley:** Pine forests, Bison, Moose, Black Bears, Crystal Lake Ducks & Geese, and Swamp Crocodiles.
  - **African Safari:** Golden savannas, flat-top Acacia trees, Wildebeest, Cape Buffalo, Lions, Bengal Tigers, and River Crocodiles.
  - **Canadian Wilderness:** Snow-capped granite peaks, spruce timberlands, Bull Moose, Black Bears, Bison, and Canada Geese.
- **10 Realistic Sculpted Animals + Golden Retriever Buster:** Smooth anatomical 3D models with procedural fur, scale, feather, and tiger-stripe coats.
- **Camo Hunting Boats:** Board at the Lake or Swamp Boat Docks (`E`), drive onto the water, shoot from the boat, and press `E` near downed Crocodiles or birds in the water to retrieve & harvest them!
- **Flyable Hunting Helicopter:** Parked on the Helipad beside the Lodge (`E` to board, `Space` to climb, `Shift` to descend, `W/A/S/D` to fly, `E` to land when low over dry ground).
- **Upgraded Realistic Rifle & Shotgun + 51 Mods:** Walnut woodgrain & brushed gunmetal stocks/barrels plus all 51 realistic & silly mods (`G` for Gunsmith Workbench).

## Quick Controls
- **Move / Drive / Steer / Fly:** `W A S D`
- **Aim & Look:** Mouse (click canvas) or Arrow Keys
- **Shoot:** `Left Click` or `Space` (on foot or in Camo Boat) &nbsp;|&nbsp; **Aim / Scope:** `Right Click` &nbsp;|&nbsp; **Reload:** `R`
- **Crouch:** `C` &nbsp;|&nbsp; **Prone:** `Z` / `X` &nbsp;|&nbsp; **Sprint / Breath:** `Shift`
- **Weapons:** `1` Rifle, `2` Shotgun, `3` / `B` Binoculars
- **Interact / Harvest / Board Vehicles / Ladder:** `E`
- **Camo Boat Ashore:** `E` or `F` &nbsp;|&nbsp; **ATV Horn:** `F` &nbsp;|&nbsp; **Vehicle View Toggle:** `V`
- **Helicopter Ascend / Descend:** `Space` / `Shift`
- **Animal Call:** `Q` &nbsp;|&nbsp; **Whistle Buster:** `T` &nbsp;|&nbsp; **Gunsmith:** `G` &nbsp;|&nbsp; **Maps & Fast Travel:** `M`

## Rebuild or Host Locally
- **Offline Play:** Open `docs/index.html` directly in Chrome or Edge.
- **Home Wi-Fi Server:** Run `play-on-lan.bat` (Windows) or `./play-on-lan.sh` (Mac/Linux).
- **Build:**
  ```bash
  npm install
  npm run build && cp dist/index.html docs/index.html
  ```