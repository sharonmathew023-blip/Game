# Dead Zone

Serve the repository root with `python -m http.server 8000` and open http://localhost:8000. The street uses WebGL 2 or a compatibility renderer, local Three.js, procedural geometry and [bundled assets](../assets/README.md). Classic launches the original game separately and still needs its CDNs.

## Controls

- Hold **FIRE** and slide in any direction, even outside the button. Drag to the left or right screen edge and hold to keep turning. Swipe back or lift to stop.
- You can also hold **FIRE** still and aim by dragging the street with a different finger. The left stick moves independently.
- Tap **AIM** for the reflex sight and lower sensitivity. Tap the ammo count to reload.
- Tap **RUN** to sprint or **DUCK** to crouch. Tap again to return to walking. The lower bar under HP shows stamina. The flashlight and sound controls sit by the pause button.
- On desktop use WASD, mouse look, left click or Space to shoot, right click to aim, R to reload and P to pause. Hold Shift to sprint. Toggle crouch with C or hold Ctrl. Press F for the flashlight. If pointer lock is unavailable, drag to turn.
- Film Grade is always on. The renderer uses a procedural sky, wet specular reflections, wrap lighting for skin, reduced-resolution volumetric mist and turn and damage blur.

## Combat

- Start with 24 rounds and 72 in reserve. Refill the magazine manually or fire to empty. Walk over a marked ammo box to collect up to 36 rounds. A box returns after 24 seconds.
- Continuous fire pushes the camera up. Sprinting increases spread. Aim and crouch for tighter shots.
- A leg hit slows a surviving enemy to a crawl. Headshots deal three damage. Shots can shatter individual car windows. Metal hits throw sparks.
- Runners wear red, tanks have a larger build, and walkers advance more slowly. Check alleys and parked cars. Look behind you when you hear a groan. A red arrow points toward the latest attacker.
- Audio starts on entry. Headphones help with spatial sound. The game synthesizes every sound locally.

## Graphics

Pick Low, Medium or High before playing or while paused. The browser saves your choice. Medium is the phone default. Low reduces rain, fog samples, shadow updates, debris and screen-space effects. All three preserve the film grade. Resolution adapts during play. Hardware, screen size and browser affect frame rate.

The GLBs use gzip compression. Serve the files from the same origin. The loader accepts raw gzip files and responses decompressed by the browser. A procedural zombie is available if loading fails. The last ten bodies persist and stop simulating once settled.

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

Run `node --test tests/dead-zone.test.mjs` with Node 22.7 or newer.
