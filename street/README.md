# Last Light

Serve the repository root with `python -m http.server 8000` and open http://localhost:8000. The street uses WebGL 2, local Three.js and generated assets. Classic launches the original game separately and still needs its CDNs.

## Controls

- Hold **FIRE** and slide in any direction, even outside the button. Drag to the left or right screen edge and hold to keep turning. Swipe back or lift to stop.
- You can also hold **FIRE** still and aim by dragging the street with a different finger. The left stick moves independently.
- Tap **AIM** for the reflex sight and lower sensitivity. Tap the ammo count to reload.
- On desktop use WASD, mouse look, left click or Space to shoot, right click to aim, R to reload and P to pause. If pointer lock is unavailable, drag to turn.
- Film Grade is always on. The renderer uses a procedural sky, wet specular reflections, wrap lighting for skin, reduced-resolution volumetric mist and turn and damage blur.

## Survival upgrades

Kills unlock upgrades immediately. The next unlock appears below the kill count. Starting a new run resets the loadout. Pausing preserves it.

| Kills | Upgrade | Effect |
| ---: | --- | --- |
| 3 | Extended mag | Fill a 36-round magazine |
| 6 | Quick reload | Reload in 0.88 seconds |
| 10 | Armor plates | Absorb 45 damage |
| 15 | Heavy rounds | Double body damage |
| 20 | Field medic | Gain 4 HP per kill, up to 100 HP |
| 26 | Rapid fire | Fire 10 rounds per second |
| 33 | Piercing rounds | Hit up to two zombies in a line, stopping at solid surfaces |
| 41 | Drum mag | Fill a 60-round magazine |

Run `node --test tests/last-light.test.mjs` with Node 22.7 or newer.
