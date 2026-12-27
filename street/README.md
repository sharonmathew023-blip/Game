# Last Light

Serve the repository root with `python -m http.server 8000` and open http://localhost:8000. The street uses WebGL 2, local Three.js and generated assets. Classic launches the original game separately and still needs its CDNs.

The scene starts at stage 12. Choose stage 00 for the simple street and step up through the cumulative effects. Press P to release the mouse and compare stages during play. WASD moves, mouse looks, left click or Space shoots, right click aims and R reloads. On touchscreens drag to turn, move with the stick and tap the ammo count to reload.

The renderer bakes a procedural HDR panorama on devices with floating-point colour targets, with an 8-bit fallback. Wet specular reflections sample the sky and nearby lights. Skin uses a wrap and transmission approximation. Mist integrates 16 samples per ray at reduced resolution. Camera blur uses turn speed and a radial damage pulse.
