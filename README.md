# Dead Zone

[Play Dead Zone](https://sharonmathew023-blip.github.io/Game/) or [launch Classic](https://sharonmathew023-blip.github.io/Game/classic.html).

## Nightfall survival

Survive a storm on a ruined city street. Track walkers, runners and tanks by sound. Fire in short bursts and collect the amber-marked ammo boxes. Hold and drag **FIRE** on your phone to track targets while shooting. Kills unlock eight automatic upgrades per run. See [controls and upgrades](street/README.md).

Dead Zone uses the local copy of Three.js and needs a WebGL 2 browser. Classic still loads its dependencies from CDNs.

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

Serve the repository over HTTP.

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

The original game code has no specified license. Third-party [models, animation and textures](assets/README.md) and [Three.js](vendor/THREE-LICENSE.txt) retain their respective licenses.
