# Dead Zone

[Play Dead Zone](https://sharonmathew023-blip.github.io/Game/) or [launch Classic](https://sharonmathew023-blip.github.io/Game/classic.html).

## Installable offline game

Open the page in a phone browser and use **Add to home screen**. The app then runs
offline from a service worker. A small status bar shows when the device is offline
or a new version is ready. `manifest.webmanifest`, `sw.js` and the icons in
`assets/pwa/` are the install files. Tests check the manifest, the cached file
list and the registration.

## Nightfall survival

Survive a storm on a ruined city street. Track walkers, runners and tanks by sound. Fire in short bursts and collect the amber-marked ammo boxes. Hold and drag **FIRE** on your phone to track targets while shooting. Kills unlock eight automatic upgrades per run. See [controls and upgrades](street/README.md).

Dead Zone uses local Three.js. WebGL 2 enables full graphics. A compatible WebGL 1 device, or a WebGL 2 device that rejects the full shader, uses the simpler compatibility renderer automatically. Classic still loads its dependencies from CDNs. See [the mobile rendering audit](docs/mobile-render-audit.md).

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


## Optional Google login, cloud save and leaderboards (Firebase)

The game works fully as a guest. Cloud save and leaderboards turn on only after
you paste your own Firebase web config into `street/firebase-config.js`.

Phone-friendly setup steps:

1. Open [console.firebase.google.com](https://console.firebase.google.com) in your phone browser and create a project. Turn Google Analytics off if you do not need it.
2. Open **Build > Authentication > Get started > Sign-in method**. Enable **Google** and save.
3. In **Authentication > Settings > Authorized domains**, add the domain where you host the game (for example `sharonmathew023-blip.github.io` and your preview domain).
4. Open **Build > Firestore Database > Create database**. Pick **Production mode** and a region near you.
5. Open **Project settings** (gear icon) and add a **Web app**. Copy the `firebaseConfig` object.
6. Open `street/firebase-config.js` and paste the object after `export const FIREBASE_CONFIG=`. It replaces `null`.
7. Open Firestore **Rules**, paste the full text of `firestore.rules`, and press **Publish**.
8. Upload or publish the site again. Open **ACCOUNT**, save a nickname, and press **SIGN IN WITH GOOGLE**.
9. Your friend code appears in **ACCOUNT**. Friends paste it under **LEADERBOARD > FRIENDS ONLY > ADD**.

What is stored: nickname, best scores, stars, XP, achievements and skins. Email
addresses are never saved and never shown. `firestore.rules` rejects scores that
are impossible for the kills and waves, and only a better score can replace an
older board entry.

## Deployment

The static game is published through GitHub Pages from the `main` branch.

## License

The original game code has no specified license. Third-party [models, animation and textures](assets/README.md) and [Three.js](vendor/THREE-LICENSE.txt) retain their respective licenses.
