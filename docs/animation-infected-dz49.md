# dz49 — Motion, infected variety, Kuttan

## What the dz48 audit found

The actual Open World picker in `street/main.js` used one random expression for every area. Before pool availability, quiet play selected Walker 59.28%, Runner 24%, Brute 16.72%; noise selected Walker 42.12%, Runner 46%, Brute 11.88%. A full species pool could silently replace the requested species with any unused actor. Runner was implemented (speed and HP differed), but reused the Walker mesh and was hard to recognize. Brute used the large tank rig. Crawler was a leg-shot injury pose, not a naturally spawned species. Spitter and Screamer had no gameplay implementation. The Boss was reserved for the older wave flow; it had zero Open World spawn chance. Dog following included periodic trips toward the objective, even when the player had stopped.

## First encounters and ongoing spawns

The first encounter in each area has a required roster (in order). If the player leaves before all members have spawned, the remaining roster resumes on return. Low/Medium/High global active limits remain 6/10/14; each area also has its lower population target. New encounters use only free, reachable positions in the current area, outside the front camera view and the safe compound. The first Town trio preferentially uses a clear sightline behind the player: look around and let the enemies approach rather than expecting them to appear directly in front of the camera.

| Area | First roster |
|---|---|
| Bus stand | Walker, Runner, Brute, Crawler, Walker |
| Town | Walker, Runner, Brute, Spitter, Screamer, Crawler |
| Pharmacy road | Spitter, Walker, Crawler, Runner, Screamer |
| Village | Walker, Crawler, Runner, Brute, Walker, Crawler |
| School | Screamer, Walker, Runner, Crawler, Brute, Walker |
| Petrol pump | Spitter, Brute, Runner, Walker, Crawler |
| Paddy road | Crawler, Walker, Runner, Spitter, Brute, Walker |
| Temple/church junction | Screamer, Walker, Runner, Brute, Crawler, Walker |

After the required roster, reinforcements use the following nominal weights, renormalized over the available exact-species pool. No silent cross-species substitution.

| Area | Walker | Runner | Brute | Spitter | Screamer | Crawler |
|---|---:|---:|---:|---:|---:|---:|
| Bus stand | 45% | 23% | 14% | 0% | 0% | 18% |
| Town | 25% | 20% | 15% | 15% | 13% | 12% |
| Pharmacy road | 23% | 17% | 8% | 30% | 10% | 12% |
| Village | 40% | 20% | 12% | 5% | 0% | 23% |
| School | 25% | 19% | 12% | 0% | 27% | 17% |
| Petrol pump | 25% | 18% | 20% | 25% | 0% | 12% |
| Paddy road | 25% | 18% | 10% | 13% | 0% | 34% |
| Temple/church junction | 30% | 20% | 14% | 0% | 24% | 12% |

| Infected | HP | Base speed (m/s) | Damage | Attack |
|---|---:|---:|---:|---|
| Walker | 3 | 0.85 | 15 | Bite; 0.43 s wind-up |
| Runner | 2 | 2.25 | 10 | Quick lunge; torn red clothing, faster when noisy |
| Brute | 10 | 0.59 | 27 | Heavy wind-up, knockback |
| Spitter | 3 | 0.72 | 13 | Green acid projectile towards locked location, stand-off at 6 m |
| Screamer | 4 | 0.82 | 9 | Shriek at short range, alerts nearby existing enemies |
| Crawler | 2 | 0.65 | 8 | Ground-level bite, orange clothing, alternating arm pulls |

Actual speed includes small random variation and progression. All attacks have a visible warning, pre-contact delay, recovery and collision/line-of-sight checks. The projectiles are pooled; close attacker cap is still four. Audio remains positional and obeys mute. Survival reports include all six species plus the older boss.

## Motion and companion

Two world-space stance anchors per humanoid and four per dog; analytic two-bone leg posing only, no iterative rig solver, hand IK or active ragdoll. Distance-driven phase, speed-dependent stride length, eased upper-body counter-rotation and overlap; small hop with anticipation, airborne arc and landing compression, using the existing collision system throughout. The rod has separate shoulder/elbow/wrist pivots and a timed wind-up, contact and follow-through. The existing melee hit timing is retained. Kuttan has a turquoise collar and gold tag, follows beside/behind the player, stops and waits, warns visually and with barks, and recalls on H or the whistle button. If separated or stuck, recovery searches a clear spot behind the camera; Kuttan never participates in damage or body collision.

## Controls

- Touch: JUMP next to RUN/DUCK; whistle icon in top bar.
- Keyboard: J jump; H call Kuttan. Existing input remains unchanged.

The proof images use a browser-sized mobile viewport and the live renderer. Species labels and staged poses exist only in the test harness; they do not ship in gameplay. The route rehearsal advances the actual movement/navigation/spawn/companion/combat systems at fixed simulation steps. It is not a physical phone FPS benchmark.

## Browser route rehearsal (Low graphics, 844 × 390)

- Start: actual Bus Stand checkpoint (0, -154); finish: Town near (0.61, -104.72).
- Travelled 49.79 m, no blocked cells; dog stayed visible, maximum distance 1.86 m.
- Bus Stand spawned Walker, Runner, Brute and Crawler. Town spawned all six required species; in one run four (Walker, Runner, Screamer and Crawler) entered the forward clear camera cone. The Brute and Spitter also spawned, but did not enter that cone during that particular route. A player can turn towards radar contacts instead of walking directly past them.
- The actual mobile whistle button produced the recall status. All six species were separately rendered and captured using the test harness.
- Node regression tests: 79/79. Mobile HUD, fullscreen, WebGL 2, WebGL 1 and forced shader-fallback regression passed in software Chromium. Real-device GPU/FPS and sound remain to be checked on a physical phone.

## Screenshot proof

[Walker](screenshots/dz49-walker.jpg) · [Runner](screenshots/dz49-runner.jpg) · [Brute](screenshots/dz49-tank.jpg) · [Spitter](screenshots/dz49-spitter.jpg) · [Screamer](screenshots/dz49-screamer.jpg) · [Crawler](screenshots/dz49-crawler.jpg)

[Kuttan in Town](screenshots/dz49-kuttan.jpg)

[Walk](screenshots/dz49-walk-pose.jpg) · [Sprint](screenshots/dz49-sprint-pose.jpg) · [Jump](screenshots/dz49-jump-pose.jpg) · [Rod contact](screenshots/dz49-rod-pose.jpg)
