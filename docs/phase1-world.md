# Dead Zone — Phase 1: connected world (dz45)

The original story remains the only mode. Night/weather, scorecard and multiplayer are unchanged.

- Map: 96 × 260 m (24,960 m²), retaining the original positions of the bus stand, town, pharmacy and village. Outer roads connect five thodu crossings, school, petrol pump, temple/church junction and paddy fields.
- Backyards include rear and side windows, sheds, wells, laundry lines and trees. The collision boundary follows the wooded embankments and blocked road ends; ground extends outside the playable bounds.
- Local infected populations target five at the bus stand, nine in town, six in the village, five on Pharmacy Road, with quality caps of 6/10/14. Spawn outside the forward view only, on reachable unobstructed ground. Home compound remains safe. Kills trigger a slower replacement interval. Radar and directional groans remain available; noise attracts more runners.
- The cutscene's infected dog is distinct from the healthy, invulnerable gameplay companion (a story-consistent decision). The companion follows the same collision-aware routes, may lead toward the next pickup, and warns the player visually and with a bark.
- Start unarmed; near the bus stand collect an iron rod, then vettukathi, rifle, and shotgun at marked points. Walk close to equip, or tap PICK UP / press E. The next weapon has a distance/heading HUD and a floating hologram. Checkpoints include collected weapons and ammo. Older checkpoints far from the bus stand get an iron rod rather than needing to backtrack.
- Navigation uses a bounded local flow field, 0.4 m samples, exact swept obstacle collision, and sector/lateral tree LOD. The full map remains accessible separately. Fog-of-war progress migrates from the old map.

## Mobile screenshot evidence

These are captures of the running browser game in a simulated phone viewport (not physical-device photos). The tour positions the camera at landmarks for documentation; connectivity is independently tested using the actual collision grid.

- [Bus stand, companion and weapon hologram](screenshots/phase1-busstand.jpg)
- [Opening infected dog](screenshots/phase1-cutscene-dog.jpg)
- [Iron rod and nearby zombie](screenshots/phase1-rod.jpg)
- [Behind houses](screenshots/phase1-backyard.jpg)
- [Wooded map edge](screenshots/phase1-edge.jpg)
- [School](screenshots/phase1-school.jpg)
- [Petrol pump](screenshots/phase1-petrol.jpg)
- [Temple/church junction](screenshots/phase1-junction.jpg)
- [Paddy road](screenshots/phase1-paddy.jpg)
- [Outer thodu bridge](screenshots/phase1-bridge.jpg)
- [Map with new markers and objective distance](screenshots/phase1-map.jpg)

## Verification

- Node regression suite: bounds, all five new destination zones, both outer routes, obstruction-aware spawn locations, all weapon locations.
- Mobile HUD: armed, melee, unarmed, safe-area/short-height, fullscreen fallback.
- Throttled Chromium GPU tests: WebGL 2, forced WebGL 1 and simulated shader failure; framebuffer visibility of street, opening dog and zombies.
- Physical Android/iPhone Safari performance and audio still require on-device verification.
