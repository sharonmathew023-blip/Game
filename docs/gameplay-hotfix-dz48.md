# dz48 gameplay hotfix

Scope: collision, crowd control, damage, melee/torch response and Kerala vehicle art. Existing story, checkpoint keys, companion, report, weather and optional offline assets are unchanged.

| Report | Cause in dz47 | Change |
| --- | --- | --- |
| Stuck | Movement required its origin to be clear. A loaded position inside a padded collider could never move, and world-axis-only sliding could stall at diagonal corners. | Recover invalid positions through the existing baked navigation grid; sweep oriented colliders, project travel onto their faces; after two seconds of unsuccessful movement, make a short, reachable side/back step. Tall debris, walls, trunks, vehicles and fallen bikes retain collision; the flat town sign does not. |
| Swarm | Every alerted walker chased the same point, with separation only inside successful chase movement. The area's population target limited new spawns but did not remove surplus actors from a previous area. | Four close attack slots; waiting radius 3.5 m; continuous body separation, camera exclusion, distance/line-of-sight slot preference and area cap. RUN + moving near a zombie spends 22% stamina and shoves/staggers nearby infected. |
| HP | A movement branch excluded bites while an infected was trying unsuccessfully to close the final distance. A player inside invalid geometry also failed line-of-sight. | Independently check current range, line of sight, cooldown, slot and safety. Existing health/armor, red wound flash, hurt audio, attack direction, shake, animated HP bar and death report are invoked on damage. The intentional home safe zone remains. |
| Iron rod/torch | Melee applied damage immediately and blocked the next activation for .65 s, while the visual swing ran separately. Torch toggled its flickering shader uniform, not its persistent state; touch could generate two events. | Immediate swing state and whoosh on tap, one impact at .10 s rod / .085 s knife, short recovery and no stale queued attack; flinch, impact sound and shake. Torch toggles its persistent state and suppresses duplicate compatibility clicks. |
| Vehicles | Cuboid shells, oversimplified silhouettes and missing jeep. | Batched bevelled panels, wheel/hub details, KL plates, more distinct silhouettes, Kerala bus paint/lettering, dark reflective glass, seams, lights, rust and a separate jeep. Existing car loot, alarm, doors and trapped actors retain their interaction positions. |

## Automated results

- Node regression suite: 76 passing.
- Mobile and desktop HUD geometry/fullscreen regression suite passed.
- Mobile-size Chromium (844×390 and 390×844), touch and throttled connection, forced WebGL 1, WebGL 2 and intentional shader-failure fallback passed.
- Real touch test: melee activation and one registered impact; torch toggles; sprint through six-actor encounter with at most four attack slots; player collision is clear.
- Real frame hit lowered HP 100 → 85. Fixed-timestep test of the same production attack routine reduced remaining HP to zero in about 7.2 simulated seconds and opened the report. The separate report regression confirmed retry and guest best score.
- The script uses controlled encounter/camera positions only in tests. No testing hook is shipped in the game.

## Screenshots

- [Crowd before](screenshots/dz48-crowd-before.jpg) · [Sprint escape](screenshots/dz48-crowd-escape.jpg)
- [HP drops](screenshots/dz48-hp-dropping.jpg) · [Death report](screenshots/dz48-death.jpg) · [Iron rod](screenshots/dz48-iron-rod-swing.jpg)
- [Bus](screenshots/dz48-vehicle-bus.jpg) · [Auto](screenshots/dz48-vehicle-auto.jpg) · [Lorry](screenshots/dz48-vehicle-lorry.jpg) · [Jeep](screenshots/dz48-vehicle-jeep.jpg) · [Hatchback](screenshots/dz48-vehicle-car.jpg) · [Bike](screenshots/dz48-vehicle-bike.jpg)

These are browser-emulated mobile screenshots, not captures from a physical Android/iPhone. Actual device frame timing, FPS and all possible collision combinations still need on-device testing.
