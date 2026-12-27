# DEAD ZONE: OUTBREAK 3D

[Play Last Light](https://sharonmathew023-blip.github.io/Game/) or [launch Classic](https://sharonmathew023-blip.github.io/Game/classic.html).

## Last Light

Survive a procedural city street with permanent Film Grade graphics. Hold and drag **FIRE** on mobile to track targets while shooting. Kills unlock eight automatic upgrades per run. See [controls and upgrades](street/README.md).

Last Light uses the local copy of Three.js and needs a WebGL 2 browser. Classic still loads its dependencies from CDNs.

## Classic

- 3D arena rendered in the browser.
- First-person movement, combat, and weapon handling.
- Zombie enemies and wave-based survival.
- Player health, score, and streak HUD.
- Supply drops, hit feedback, and combat effects.
- Touch and pointer input for mobile play.
- Static frontend with no project build step.

### Classic dependencies

- HTML, CSS, and vanilla JavaScript.
- [Three.js](https://threejs.org/) for 3D rendering.
- Tailwind CSS CDN for utility styling.
- Google Fonts for the game interface.

## Run locally

Serve the repository over HTTP instead of opening the file directly:

```bash
python -m http.server 8000
```

Open http://localhost:8000.

## Classic browser notes

- Use a modern browser with WebGL enabled.
- Allow pointer lock and fullscreen when prompted on desktop.
- Performance depends on the device GPU and browser.
- External libraries and fonts load from CDNs, so the first load needs an internet connection.

## Deployment

The static game is published through GitHub Pages from the `main` branch.

## License

No license is currently specified. All rights remain with the repository owner unless a license is added.
