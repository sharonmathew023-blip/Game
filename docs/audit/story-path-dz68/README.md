# dz68 — minimal complete story, mobile browser regression

The end-to-end route begins with a fresh guest and the existing opening (skipped
by the player). It uses the production controls, movement, collision, weapon
pickups, damage, clock and loot search; no item grants, teleports or debug-mode
story transitions. The browser harness feeds normal movement/look/fire samples
and accelerates 50 ms simulation frames, suspending drawing between screenshots.
The seven-minute night is simulated, not skipped.

Red on dz67: after physically walking 5.47 m to the iron rod and collecting it,
the new test failed: `AssertionError: Chapter 2 checkpoint missing`. Only
checkpoint 1 existed; there was no complete story progression.

Green on dz68: the same route walked to the house, defended the gate, survived
the night, searched Panchayat and Boat Shed containers, fought the engine
defence and received STORY COMPLETE. Checkpoints 1–5 and the completed state
are persisted. This is a minimal route; the full night objectives, escort and
alternate ending remain deferred.

Mobile Chromium (844×390, Low quality), captured from that actual gameplay:

- [Arrival](01-arrival.jpg)
- [Reunion](02-reunion.jpg)
- [Night defence](03-night-defence.jpg)
- [Sunrise](04-sunrise.jpg)
- [All boat parts](05-parts.jpg)
- [Victory](06-victory.jpg)
